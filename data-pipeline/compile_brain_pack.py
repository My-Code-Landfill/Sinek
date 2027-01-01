"""
Sinek Lab — Mobil CSR (Compressed Sparse Row) Beyin Paketi Derleyicisi

Ham nöron/sinaps grafını mobil GPU / TypedArray için optimize edilmiş
CSR (rowPtr, colIdx, weights) formatına derler ve hem `data-pipeline/output/`
hem de uygulamanın doğrudan yükleyebileceği `public/brain-packs/` dizinine yazar.
"""

from __future__ import annotations
import json
from pathlib import Path
from fetch_connectome import synthesize_biological_connectome
from fetch_door import build_door_matrix

NT_SIGN = {
    "ACh": 1.0,    # Drosophila CNS'de ana eksitatör nörotransmitter
    "GABA": -1.0,  # Ana inhibitör nörotransmitter
    "Glut": -1.0,  # Drosophila CNS'de çoğunlukla inhibitör (GluClα)
    "DA": 0.65,    # Dopamin (ödül/ceza + modülasyon)
    "OA": 0.80,    # Oktopamin (uçuş / uyanıklık artışı)
    "5HT": 0.40,   # Serotonin (ruh hali / beslenme modülasyonu)
}


def compile_to_csr(raw: dict) -> dict:
    n = raw["neuronCount"]
    neurons = raw["neurons"]
    adj = [[] for _ in range(n)]

    for pre, post, weight in raw["edges"]:
        sign = NT_SIGN.get(neurons[pre]["nt"], 1.0)
        adj[pre].append((post, round(weight * sign, 4)))

    row_ptr = [0] * (n + 1)
    col_idx = []
    weights = []

    cursor = 0
    for i in range(n):
        row_ptr[i] = cursor
        for post, signed_w in sorted(adj[i], key=lambda item: item[0]):
            col_idx.append(post)
            weights.append(signed_w)
            cursor += 1
    row_ptr[n] = cursor

    return {
        "schema": "sinek-lab.brainpack.csr.v1",
        "stage": raw["stage"],
        "source": raw["source"],
        "license": raw["license"],
        "lifParams": {
            "vRest": -52.0,
            "vReset": -52.0,
            "vThresh": -45.0,
            "tauM": 20.0,
            "tRef": 2.2,
            "dtMs": 1.0,
        },
        "neuronCount": n,
        "synapseCount": len(col_idx),
        "neurons": neurons,
        "csr": {
            "rowPtr": row_ptr,
            "colIdx": col_idx,
            "weights": weights,
        },
    }


def run_pipeline() -> None:
    root = Path(__file__).resolve().parent.parent
    out_dir = Path(__file__).resolve().parent / "output"
    public_dir = root / "public" / "brain-packs"
    out_dir.mkdir(parents=True, exist_ok=True)
    public_dir.mkdir(parents=True, exist_ok=True)

    # 1. DoOR koku matrisi
    door = build_door_matrix(out_dir / "door_matrix.json")
    (public_dir / "door_matrix.json").write_text(
        json.dumps(door, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # 2. Larva ve Yetişkin CSR beyin paketleri
    for stage in ("larva", "adult"):
        raw = synthesize_biological_connectome(stage=stage)
        compiled = compile_to_csr(raw)
        serialized = json.dumps(compiled, separators=(",", ":"))
        for target_dir in (out_dir, public_dir):
            dest = target_dir / f"{stage}_brain_pack.json"
            dest.write_text(serialized, encoding="utf-8")
        size_kb = len(serialized.encode("utf-8")) / 1024.0
        print(
            f"[Compile] {stage}_brain_pack.json -> "
            f"{compiled['neuronCount']} nöron, {compiled['synapseCount']} sinaps ({size_kb:.1f} KB)"
        )


if __name__ == "__main__":
    run_pipeline()
