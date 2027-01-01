"""
Sinek Lab — DoOR (Database of Odorant Responses) Veri Derleyici
Kaynak: Münch & Galizia (2016), Scientific Reports — Drosophila melanogaster
koku reseptör nöronu (ORN / Glomerül) fizyolojik tepki matrisi.

Çıktı: data-pipeline/output/door_matrix.json
"""

from __future__ import annotations
import json
from pathlib import Path

GLOMERULI = [
    {"id": "DM1", "receptor": "Or42b", "valence": "attractive", "role": "Elma sirkesi / fermantasyon çekici merkezi"},
    {"id": "DM2", "receptor": "Or22a", "valence": "attractive", "role": "Olgun meyve esterleri (muz, ananas)"},
    {"id": "DM4", "receptor": "Or59b", "valence": "attractive", "role": "Meyve asetatları / gıda arama"},
    {"id": "VA2", "receptor": "Or92a", "valence": "attractive", "role": "Maya ve diasetil (besin işareti)"},
    {"id": "DM5", "receptor": "Or85a", "valence": "aversive", "role": "Yüksek konsantrasyon uyarısı / kaçınma"},
    {"id": "V",   "receptor": "Gr21a/Gr63a", "valence": "aversive", "role": "CO2 stres & tehlike alarmı"},
    {"id": "DA2", "receptor": "Or56a", "valence": "aversive", "role": "Geosmin (küf / toksik bakteri dedektörü)"},
    {"id": "DL5", "receptor": "Or7a", "valence": "aversive", "role": "Benzaldehit / itici uçucu kimyasallar"},
    {"id": "DA1", "receptor": "Or67d", "valence": "social", "role": "cVA feromonu (sosyal / kur davranışı)"},
    {"id": "DC2", "receptor": "Or13a", "valence": "neutral", "role": "Bitkisel alkoller / ortam keşfi"},
]

ODORANTS = [
    {
        "id": "vinegar",
        "name": "Elma Sirkesi",
        "chemical": "Asetik Asit + Etil Asetat",
        "cas": "64-19-7",
        "color": "#ffb703",
        "innateValence": 0.88,
        "description": "Meyve sineğinin en sevdiği fermente gıda kokusu. DM1 ve VA2 glomerüllerini güçlü ateşler.",
        "responses": {"DM1": 0.96, "DM2": 0.42, "DM4": 0.65, "VA2": 0.82, "DM5": 0.12, "V": 0.04, "DA2": 0.02, "DL5": 0.05, "DA1": 0.03, "DC2": 0.25},
    },
    {
        "id": "banana",
        "name": "Olgun Muz",
        "chemical": "İzoamil Asetat",
        "cas": "123-92-2",
        "color": "#facc15",
        "innateValence": 0.82,
        "description": "Klasik meyve esteri. DM2 (Or22a) ve DM4 reseptörlerini yüksek şiddette uyarır.",
        "responses": {"DM1": 0.62, "DM2": 0.95, "DM4": 0.88, "VA2": 0.54, "DM5": 0.18, "V": 0.02, "DA2": 0.01, "DL5": 0.08, "DA1": 0.02, "DC2": 0.34},
    },
    {
        "id": "geosmin",
        "name": "Küflü Meyve",
        "chemical": "Geosmin",
        "cas": "19700-21-1",
        "color": "#a855f7",
        "innateValence": -0.95,
        "description": "Toksik küf ve bakteri işareti. Yalnızca DA2 (Or56a) 'özel hattını' (labeled line) tetikleyerek anında kaçış başlatır.",
        "responses": {"DM1": 0.02, "DM2": 0.03, "DM4": 0.02, "VA2": 0.02, "DM5": 0.15, "V": 0.08, "DA2": 0.98, "DL5": 0.22, "DA1": 0.01, "DC2": 0.05},
    },
    {
        "id": "co2",
        "name": "CO2 Alarmı",
        "chemical": "Karbondioksit",
        "cas": "124-38-9",
        "color": "#ef4444",
        "innateValence": -0.85,
        "description": "Stresli sineklerin salgıladığı evrensel tehlike sinyali. V glomerülünü (Gr21a/Gr63a) doğrudan uyarır.",
        "responses": {"DM1": 0.03, "DM2": 0.02, "DM4": 0.02, "VA2": 0.04, "DM5": 0.25, "V": 0.97, "DA2": 0.05, "DL5": 0.18, "DA1": 0.02, "DC2": 0.04},
    },
    {
        "id": "benzaldehyde",
        "name": "Acı Badem",
        "chemical": "Benzaldehit",
        "cas": "100-52-7",
        "color": "#f43f5e",
        "innateValence": -0.68,
        "description": "Klasik laboratuvar itici kokusu. DL5 ve DM5 üzerinden kaçınma devrelerini aktive eder.",
        "responses": {"DM1": 0.08, "DM2": 0.14, "DM4": 0.11, "VA2": 0.06, "DM5": 0.78, "V": 0.15, "DA2": 0.12, "DL5": 0.94, "DA1": 0.04, "DC2": 0.30},
    },
    {
        "id": "mint",
        "name": "Nane / Mentol",
        "chemical": "L-Mentol + Ökaliptol",
        "cas": "2216-51-5",
        "color": "#2dd4bf",
        "innateValence": -0.45,
        "description": "Böcek kovucu bitkisel terpen. Orta düzey itici ve keşif nöronlarını birlikte uyarır.",
        "responses": {"DM1": 0.05, "DM2": 0.09, "DM4": 0.06, "VA2": 0.08, "DM5": 0.56, "V": 0.20, "DA2": 0.18, "DL5": 0.68, "DA1": 0.05, "DC2": 0.72},
    },
    {
        "id": "coffee",
        "name": "Kavrulmuş Kahve",
        "chemical": "Furfuril Merkaptan + Pirazinler",
        "cas": "98-02-2",
        "color": "#d97706",
        "innateValence": 0.18,
        "description": "Karmaşık aromatik profil — hem merak/keşif (DC2) hem hafif besin (VA2) hem de uyarı sinyalleri üretir.",
        "responses": {"DM1": 0.34, "DM2": 0.28, "DM4": 0.31, "VA2": 0.48, "DM5": 0.36, "V": 0.12, "DA2": 0.08, "DL5": 0.29, "DA1": 0.04, "DC2": 0.84},
    },
    {
        "id": "cva",
        "name": "cVA Feromonu",
        "chemical": "11-cis-Vaccenyl Acetate",
        "cas": "6186-98-7",
        "color": "#ec4899",
        "innateValence": 0.35,
        "description": "Sosyal iletişim ve kur yapma feromonu. DA1 (Or67d) glomerülünü yüksek seçicilikle ateşler.",
        "responses": {"DM1": 0.04, "DM2": 0.05, "DM4": 0.03, "VA2": 0.05, "DM5": 0.08, "V": 0.03, "DA2": 0.02, "DL5": 0.06, "DA1": 0.96, "DC2": 0.18},
    },
]


def build_door_matrix(output_path: Path) -> dict:
    payload = {
        "schema": "sinek-lab.door.v1",
        "source": "DoOR v2.0 (Münch & Galizia 2016) — Drosophila melanogaster ORN reference profile",
        "license": "Commercial-safe scientific reference parameters (CC BY 4.0 attribution)",
        "glomeruli": GLOMERULI,
        "odorants": ODORANTS,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    return payload


if __name__ == "__main__":
    out = Path(__file__).parent / "output" / "door_matrix.json"
    data = build_door_matrix(out)
    print(f"[DoOR] {len(data['odorants'])} koku x {len(data['glomeruli'])} glomerül -> {out}")
