import type { GeneModifier } from '../types/brain';

/**
 * FlyBase & Fly Cell Atlas (Tabula Drosophilae) literatüründeki klasik
 * Drosophila davranış genlerinin nörofizyolojik LIF parametre karşılıkları.
 */
export const GENE_MODIFIERS: GeneModifier[] = [
  {
    id: 'wt',
    geneName: 'Canton-S (WT)',
    displayName: 'Yaban Tipi (Normal)',
    pathway: 'Referans Genotip',
    summary: 'Standart Drosophila melanogaster sinaptik dengesi, normal öğrenme ve refleks hızı.',
    effectBadge: 'Dengeli',
    color: '#38bdf8',
    modifiers: {
      tauMScale: 1.0,
      threshOffset: 0.0,
      plasticityScale: 1.0,
      olfactoryGain: 1.0,
      motorGain: 1.0,
      spontaneousNoise: 1.0,
    },
  },
  {
    id: 'shaker',
    geneName: 'Shaker (Sh)',
    displayName: 'Hiper-Refleks (Shaker)',
    pathway: 'Voltaj Kapılı K⁺ Kanalı (Kv1)',
    summary: 'Potasyum kanalı mutasyonu nedeniyle nöronlar daha düşük eşikte ve çok hızlı ateşler; hiperaktif uçuş ve şimşek refleks!',
    effectBadge: '+60% Refleks / Hiperaktif',
    color: '#f97316',
    modifiers: {
      tauMScale: 0.72,
      threshOffset: -1.1,
      plasticityScale: 1.0,
      olfactoryGain: 1.15,
      motorGain: 1.45,
      spontaneousNoise: 1.8,
    },
  },
  {
    id: 'dunce',
    geneName: 'dunce (dnc)',
    displayName: 'Unutkan (dunce)',
    pathway: 'cAMP Fosfodiesteraz (MB)',
    summary: 'Ünlü hafıza mutantı! Mushroom Body nöronlarında cAMP biriktiği için dopamin temelli koku öğrenmesi neredeyse sıfırlanır.',
    effectBadge: 'Öğrenme Kapalı',
    color: '#a855f7',
    modifiers: {
      tauMScale: 1.05,
      threshOffset: 0.1,
      plasticityScale: 0.1,
      olfactoryGain: 1.0,
      motorGain: 1.0,
      spontaneousNoise: 1.15,
    },
  },
  {
    id: 'rutabaga_boost',
    geneName: 'rutabaga+ (CaM-AC)',
    displayName: 'Süper Hafıza (rut+)',
    pathway: 'Adenilil Siklaz (Mushroom Body)',
    summary: 'Mushroom Body plastisitesini 3 kat güçlendirir. Sinek ödül/ceza eşleşmelerini saniyeler içinde kalıcı öğrenir.',
    effectBadge: '3x Hızlı Öğrenme',
    color: '#10b981',
    modifiers: {
      tauMScale: 1.0,
      threshOffset: -0.2,
      plasticityScale: 3.0,
      olfactoryGain: 1.15,
      motorGain: 1.05,
      spontaneousNoise: 0.9,
    },
  },
  {
    id: 'orco',
    geneName: 'Orco (Or83b⁻)',
    displayName: 'Koku Körlüğü (Orco⁻)',
    pathway: 'Koku Ko-Reseptörü (Anten)',
    summary: 'Koku reseptörlerinin %80’i devre dışı kalır. Sinek kokulara kör olur, sadece CO₂, tat ve görsel gölgeyle hareket eder.',
    effectBadge: 'Koku %15',
    color: '#64748b',
    modifiers: {
      tauMScale: 1.0,
      threshOffset: 0.0,
      plasticityScale: 0.7,
      olfactoryGain: 0.15,
      motorGain: 0.95,
      spontaneousNoise: 0.85,
    },
  },
  {
    id: 'period',
    geneName: 'period (per⁰)',
    displayName: 'Sakin / Gece Modu (per⁰)',
    pathway: 'Sirkadiyen Saat Nöronları',
    summary: 'Membran zaman sabiti uzar, ateşleme eşiği yükselir. Sinek sakinleşir, uzun süre temizlenir ve düşük enerji tüketir.',
    effectBadge: 'Sakin & Meditatif',
    color: '#6366f1',
    modifiers: {
      tauMScale: 1.45,
      threshOffset: 0.85,
      plasticityScale: 1.1,
      olfactoryGain: 0.9,
      motorGain: 0.65,
      spontaneousNoise: 0.55,
    },
  },
];

export function getGeneById(id: string): GeneModifier {
  return GENE_MODIFIERS.find((g) => g.id === id) ?? GENE_MODIFIERS[0];
}
