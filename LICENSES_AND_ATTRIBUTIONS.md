# Lisans ve Bilimsel Veri Atıf Defteri (Commercial-Safe CC BY 4.0)

**Sinek Lab**, ticari mobil uygulama (App Store / Google Play) yayınlamaya uygun olacak şekilde **yalnızca ticari kullanıma açık (CC BY 4.0 / MIT / BSD)** bilimsel veri kaynakları ve referans parametreleri üzerine inşa edilmiştir.

> **Önemli Not:** FlyWire FAFB v783 konnektomu `CC BY-NC 4.0` (ticari olmayan) lisansına sahip olduğu için bu projenin yerleşik paketlerine **dahil edilmemiştir**. Bunun yerine ticari kullanıma açık **Janelia `neuPrint` (CC BY 4.0)**, **Larva konnektom topolojisi** ve **DoOR** referans matrisi kullanılmaktadır.

## Atıf Verilen Açık Bilimsel Kaynaklar

1. **HHMI Janelia Research Campus — Hemibrain, MANC & Male CNS Connectomes (`neuPrint`)**
   - **Lisans:** CC BY 4.0 (Creative Commons Attribution 4.0 International)
   - **Kaynak:** Scheffer et al. (2020) *eLife* (Hemibrain); Takemura et al. (2024) (MANC); Janelia FlyEM & Cambridge Connectomics (Male CNS).
   - **Kullanım:** Yetişkin *Drosophila melanogaster* beyin alt-devre topolojisi, bölge hiyerarşisi (AL, MB, LH, CX, GF, GNG, DN) ve Python `data-pipeline/fetch_connectome.py` indiricisi.

2. **Drosophila Larval Brain Connectome**
   - **Kaynak:** Winding et al. (2023), *Science* — "The connectome of an insect brain" (3.016 nöron, ~548.000 sinaps).
   - **Kullanım:** Larva evresi kompakt bağlantı istatistikleri ve sensörimotor devre mimarisi.

3. **DoOR — Database of Odorant Responses (v2.0)**
   - **Lisans:** GPL-3 / Açık Akademik Veri (Münch & Galizia, 2016, *Scientific Reports*).
   - **Kullanım:** Gerçek kimyasal kokuların (izoamil asetat, asetik asit, CO2, geosmin, benzaldehit, cVA vb.) koku reseptör nöronları (ORNs / glomerüller) üzerindeki yayınlanmış fizyolojik tepki profilleri.

4. **FlyBase & Fly Cell Atlas (Kavramsal Gen/Fenotip Referansı)**
   - **Kaynak:** Li et al. (2022) *Science* (Fly Cell Atlas); FlyBase Consortium.
   - **Kullanım:** Bilimsel literatürde iyi bilinen *Drosophila* davranış genlerinin (*dunce*, *rutabaga*, *shaker*, *period*, *orco*, *fruitless*) nörofizyolojik etkilerinin (iyon kanalı dinamiği, plastisite, reseptör kazanımı) oyun mekaniği parametrelerine dönüştürülmesi.

5. **Leaky Integrate-and-Fire (LIF) Beyin Modeli Matematiği**
   - **Kaynak:** Standart hesaplamalı sinirbilim LIF denklemleri ve Shiu et al. (2024) *Nature* yayınında sunulan *Drosophila* tüm-beyin LIF parametre aralıkları (dinlenme potansiyeli -52 mV, eşik -45 mV, refrakter süre 2.2 ms, eksitatör/inhibitör sinaptik polarite).
