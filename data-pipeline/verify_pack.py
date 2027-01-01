"""
Sinek Lab — Derlenmiş CSR Beyin Paketi Doğrulayıcı & Python LIF Duman Testi

Derlenen `larva_brain_pack.json` ve `adult_brain_pack.json` paketlerinin:
1) CSR dizi bütünlüğünü,
2) Eksitatör / İnhibitör sinaps dengesini,
3) Gerçek LIF nöron simülasyonunda koku ve görsel uyaranların
   motor nöronlara (DN) sinyal ulaştırdığını test eder.
"""

from __future__ import annotations
import json
import math
from pathlib import Path


def run_lif_smoke_test(pack: dict, stim_region: str = "ORN", steps: int = 80) -> dict:
    n = pack["neuronCount"]
    p = pack["lifParams"]
    row_ptr = pack["csr"]["rowPtr"]
    col_idx = pack["csr"]["colIdx"]
    weights = pack["csr"]["weights"]
    neurons = pack["neurons"]

    v = [p["vRest"]] * n
    ref = [0.0] * n
    syn_in = [0.0] * n
    decay = math.exp(-p["dtMs"] / p["tauM"])

    region_spikes = {}
    stim_ids = {neu["id"] for neu in neurons if neu["region"] == stim_region}

    for _ in range(steps):
        next_in = [0.0] * n
        for i in range(n):
            if ref[i] > 0:
                ref[i] -= p["dtMs"]
                v[i] = p["vReset"]
                continue
            ext = 2.8 if i in stim_ids else 0.0
            v[i] = p["vRest"] + (v[i] - p["vRest"]) * decay + syn_in[i] + ext
            if v[i] >= p["vThresh"]:
                v[i] = p["vReset"]
                ref[i] = p["tRef"]
                reg = neurons[i]["region"]
                region_spikes[reg] = region_spikes.get(reg, 0) + 1
                for edge_i in range(row_ptr[i], row_ptr[i + 1]):
                    next_in[col_idx[edge_i]] += weights[edge_i] * 1.45
        syn_in = next_in

    return region_spikes


def verify_all() -> None:
    public_dir = Path(__file__).resolve().parent.parent / "public" / "brain-packs"
    for stage in ("larva", "adult"):
        path = public_dir / f"{stage}_brain_pack.json"
        assert path.exists(), f"Paket bulunamadı: {path}"
        pack = json.loads(path.read_text(encoding="utf-8"))
        n = pack["neuronCount"]
        csr = pack["csr"]
        assert len(csr["rowPtr"]) == n + 1
        assert len(csr["colIdx"]) == len(csr["weights"]) == csr["rowPtr"][-1]

        exc = sum(1 for w in csr["weights"] if w > 0)
        inh = sum(1 for w in csr["weights"] if w < 0)
        odor_spikes = run_lif_smoke_test(pack, "ORN", steps=80)
        loom_spikes = run_lif_smoke_test(pack, "OL", steps=60)

        assert odor_spikes.get("AL", 0) > 0, f"{stage}: ORN -> AL yayılımı başarısız!"
        assert odor_spikes.get("MB", 0) > 0, f"{stage}: AL -> MB yayılımı başarısız!"
        assert odor_spikes.get("DN", 0) > 0, f"{stage}: Koku -> Motor (DN) yayılımı başarısız!"
        assert loom_spikes.get("GF", 0) > 0 and loom_spikes.get("DN", 0) > 0, f"{stage}: Görsel kaçış (OL->GF->DN) başarısız!"

        print(
            f"[OK] {stage}: {n} nöron, {exc} eksitatör / {inh} inhibitör sinaps | "
            f"Koku->DN ateşleme: {odor_spikes.get('DN', 0)} | Gölge->GF->DN ateşleme: {loom_spikes.get('DN', 0)}"
        )


if __name__ == "__main__":
    verify_all()
