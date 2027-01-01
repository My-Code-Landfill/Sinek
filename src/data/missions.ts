import type { HackerMission } from '../types/brain';

export const HACKER_MISSIONS: HackerMission[] = [
  {
    id: 'm1-larva-vinegar',
    code: 'DEVRE-01',
    title: 'İlk Koku İzinde',
    subtitle: 'Larva Konnektomu — Koku → Motor Yönelimi',
    difficulty: 'Kolay',
    briefing:
      'Larva sineğinin koku reseptörleri (ORN) zayıf sinyalle çalışıyor. Elma sirkesi hedef noktasına ulaşması için ACh kazancını artır veya ORN bölgesine kırmızı optogenetik (Chrimson) destek ver.',
    scienceFact:
      'Drosophila beyninde Asetilkolin (ACh) ana uyarıcı nörotransmitterdir; ORN → Antennal Lobe → Lateral Horn hattı doğuştan gelen çekici kokulara yönelimi sağlar.',
    stage: 'larva',
    goalType: 'reach_goal',
    targetOdorId: 'vinegar',
    setup: {
      flyStart: { x: 0.24, y: 0.52 },
      goal: { x: 0.76, y: 0.48, radius: 0.11, label: 'Sirke Hedefi', odorId: 'vinegar' },
      plumes: [{ odorId: 'vinegar', x: 0.76, y: 0.48, intensity: 0.95 }],
      initialOpto: { achGain: 0.55, gabaGain: 1.35 },
    },
    hint: 'ACh (Uyarıcı) sürgüsünü 1.2+ seviyesine çek veya GABA frenini azalt.',
  },
  {
    id: 'm2-giant-fiber',
    code: 'DEVRE-02',
    title: 'Şimşek Kaçışı',
    subtitle: 'Optik Lob → Dev Lif (Giant Fiber) Refleksi',
    difficulty: 'Kolay',
    briefing:
      'Petri kabına gölge (yırtıcı tehdit) düşecek! Ancak Dev Lif (GF) nöronları GABA ile baskılanmış. GF devresini serbest bırak ve tehlike gölgesini tetikleyerek sineğin kaçış refleksini ateşle.',
    scienceFact:
      'Giant Fiber (Dev Lif) nöronu, görsel yaklaşma (looming) sinyallerini doğrudan bacak ve kanat motorlarına milisaniyeler içinde ileten evrimsel acil çıkış hattıdır.',
    stage: 'adult',
    goalType: 'survive_shadow',
    setup: {
      flyStart: { x: 0.5, y: 0.5 },
      initialOpto: { regionControl: { GF: -1 }, gabaGain: 1.6 },
    },
    hint: 'GF (Dev Lif) susturmasını kapat (veya +Chrimson aç) ve ardından "Gölge Düşür" butonuna bas!',
  },
  {
    id: 'm3-pavlov-geosmin',
    code: 'DEVRE-03',
    title: 'Pavlov’un Sineği',
    subtitle: 'Mushroom Body Dopamin Plastisitesi',
    difficulty: 'Orta',
    briefing:
      'Sinek normalde Geosmin (küf) veya Nane kokusundan kaçar. Süper Hafıza (rut+) genini tak, ortamda Nane varken PAM Dopamin Ödülü ateşleyerek sineğe Nane kokusunu sevdir!',
    scienceFact:
      'Mushroom Body (Mantar Cisimciği) içindeki Kenyon Hücreleri ile MBON nöronları arasındaki sinapslar, PAM (ödül) ve PPL1 (ceza) dopamin nöronlarıyla anlık yeniden ağırlıklandırılır.',
    stage: 'adult',
    goalType: 'train_odor',
    targetOdorId: 'mint',
    setup: {
      flyStart: { x: 0.48, y: 0.52 },
      plumes: [{ odorId: 'mint', x: 0.55, y: 0.45, intensity: 0.9 }],
      initialGene: 'dunce',
    },
    hint: 'Önce "dunce" (unutkan) genini "rut+" (Süper Hafıza) ile değiştir, sonra Nane ortamındayken PAM Dopamin Ödülü uygula.',
  },
  {
    id: 'm4-antenna-groom',
    code: 'DEVRE-04',
    title: 'Anten Temizliği',
    subtitle: 'Mekanoduyusal & Koku Aşırı Yük Refleksi',
    difficulty: 'Orta',
    briefing:
      'Sineğin anteni tozlandı! Motor devrelerde temizlenme (grooming) davranışını tetiklemek için ORN’yi kırmızı ışıkla uyarırken kaçış devresini (GF) yeşil ışıkla sustur.',
    scienceFact:
      'Shiu et al. (2024) tüm-beyin LIF modeli, anten mekanoduyusal nöronları uyarıldığında sineğin adım adım temizlenme motor nöronlarını nasıl ateşlediğini doğruladı.',
    stage: 'adult',
    goalType: 'trigger_groom',
    setup: {
      flyStart: { x: 0.5, y: 0.5 },
      initialOpto: { octopamineGain: 1.5 },
    },
    hint: 'GF bölgesini Sustur (-), ORN bölgesini Uyar (+) ve Oktopamin sürgüsünü düşürerek sakin temizlenme başlat.',
  },
  {
    id: 'm5-spider-corridor',
    code: 'DEVRE-05',
    title: 'Örümcek Ağı Geçidi',
    subtitle: 'Geosmin İtici Bariyer ile Güvenli Rota',
    difficulty: 'Zor',
    briefing:
      'Sinek doğrudan Muzu koklayıp ortadaki tehlikeli örümcek ağına gidiyor! İtici koku (CO₂ veya Acı Badem) veya optogenetik ayar kullanarak sineği ağdan uzaklaştırıp üstteki Muz hedefine ulaştır.',
    scienceFact:
      'Lateral Horn (Yan Boynuz) çekici ve itici kokuları anlık olarak toplar; itici bir koku bulutu sineğin vektörel rotasını engelin etrafından bükebilir.',
    stage: 'adult',
    goalType: 'reach_goal',
    targetOdorId: 'banana',
    setup: {
      flyStart: { x: 0.2, y: 0.72 },
      goal: { x: 0.8, y: 0.28, radius: 0.11, label: 'Muz Hedefi', odorId: 'banana' },
      hazards: [{ id: 'web1', kind: 'spiderweb', x: 0.5, y: 0.5, radius: 0.13, label: 'Örümcek Ağı' }],
      plumes: [{ odorId: 'banana', x: 0.8, y: 0.28, intensity: 1.0 }],
    },
    hint: 'Örümcek ağı yakınına petri kabında dokunarak itici koku bırak ya da Oktopamin ile hareketi hızlandır.',
  },
  {
    id: 'm6-calm-shaker',
    code: 'DEVRE-06',
    title: 'Fırtınayı Dindir',
    subtitle: 'Shaker Mutasyonu & GABA Frenleme',
    difficulty: 'Zor',
    briefing:
      'Bu sinek Shaker (K⁺ kanalı) mutasyonu yüzünden nöral fırtına geçiriyor! Beyin toplam ateşleme hızını 180 Hz altına düşürerek nöral dengeyi (homeostaz) 3 saniye boyunca koru.',
    scienceFact:
      'İnhibitör GABA nöronları beynin fren sistemidir. Eksitatör (ACh) ve inhibitör (GABA) akımlar dengelenmezse nöral ağ epileptiform ateşlemeye sürüklenir.',
    stage: 'adult',
    goalType: 'calm_brain',
    setup: {
      flyStart: { x: 0.5, y: 0.5 },
      initialGene: 'shaker',
      initialOpto: { achGain: 1.65, gabaGain: 0.45, octopamineGain: 1.8 },
    },
    hint: 'Genetiği "period (per⁰)" yap, GABA frenini yükselt ve ACh/Oktopamin kazançlarını düşür.',
  },
];
