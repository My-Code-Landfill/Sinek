<p align="center">
  <img src="assets/icon-sinek-1024.png" alt="Sinek Uygulama İkonu" width="140" />
</p>

# Sinek (v1.0.0)

**Sinek**, meyve sineği (*Drosophila melanogaster*) gerçek beyin bağlantı haritası (**konnektom**), **Leaky Integrate-and-Fire (LIF)** nöron simülasyonu, **DoOR** koku reseptör matrisi ve **FlyBase / Fly Cell Atlas** davranış genleri üzerine kurulmuş, **%100 Türkçe**, Karanlık/Aydınlık mod destekli mobil oyun ve etkileşimli nöro-simülatördür.

> **Ticari Lisans Güvenliği (CC BY 4.0):** Yerleşik beyin paketleri ve Python veri hattı ticari kullanıma açık **Janelia `neuPrint` (CC BY 4.0)**, Larva konnektomu ve DoOR referans matrisi üzerine kurulmuştur. Ayrıntılar: [LICENSES_AND_ATTRIBUTIONS.md](./LICENSES_AND_ATTRIBUTIONS.md)

---

## İndir (Android APK)

- Doğrudan Android telefonuna kurmak için: **[apk/Sinek-v1.0.0.apk](./apk/Sinek-v1.0.0.apk)** (`v1.0.0`, `com.sinek.app`)

---

## Özellikler

- **Sinek (Yaşayan Dijital Sinek & Evrim):** Larva (`300 nöron`) ve Yetişkin (`836 nöron`) beyinleri arasında anlık geçiş, gerçek DoOR kokuları (Elma Sirkesi, Olgun Muz, Küf/Geosmin, CO₂, Acı Badem, Nane, Kahve, cVA Feromonu), şeker/acı tat damlaları, yırtıcı gölgesi kaçış refleksi ve **Mushroom Body dopamin öğrenmesi**.
- **Görevler (6 Bilimsel Devre Bulmacası):** Optogenetik lazer (`Chrimson +` / `GtACR1 -`), nörotransmitter kazanç sürgüleri (`ACh`, `GABA`, `Oktopamin`) ve davranış genleriyle (*Shaker*, *dunce*, *rutabaga+*, *Orco⁻*, *period*) gerçek devreleri yönet.
- **Koku Simyacısı:** Kimyasalları karıştır, 10 Antennal Lobe glomerülünün canlı tepkisini izle ve rüzgar tüneliyle sineği labirentte yönlendir.
- **Beyin Sesi (NeuroSynth) & Cep Laboratuvarı:** Canlı nöron ateşleme dalgalarından Web Audio API ile polifonik müzik üretimi ve tek dokunuşluk mini sinirbilim deneyleri.
- **3D Biyo-Neon Beyin Görüntüleyici (Three.js):** Etkileşimli 3D nöron bulutu, canlı aksiyon potansiyeli parlamaları ve sinaptik atım yayları.
- **Karanlık & Aydınlık Mod:** Hem arayüz hem de Petri kabı, 3D beyin ve elektrofizyoloji grafiği temaya otomatik uyum sağlar.

---

## Geliştirme ve Derleme

```bash
# 1. Bağımlılıkları kur
npm install

# 2. (Opsiyonel) Python bilimsel veri hattıyla CSR beyin paketlerini derle ve doğrula
python data-pipeline/compile_brain_pack.py
python data-pipeline/verify_pack.py

# 3. Web / Mobil önizleme sunucusunu başlat
npm run dev

# 4. Üretim derlemesi + Android senkronizasyonu
npm run build
npx cap sync android
```

### Android APK Derleme

```powershell
Set-Location android
.\gradlew.bat assembleDebug
# Çıktı: android/app/build/outputs/apk/debug/Sinek-v1.0.0.apk
```
