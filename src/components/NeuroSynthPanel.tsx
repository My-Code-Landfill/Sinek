import React from 'react';
import { BookOpen, Music2, Volume2, VolumeX } from 'lucide-react';
import type { SynthScaleId } from '../engine/NeuroSynthEngine';

interface MiniExperiment {
  id: string;
  title: string;
  tag: string;
  desc: string;
}

const MINI_EXPERIMENTS: MiniExperiment[] = [
  {
    id: 'exp_sweet_bitter',
    title: 'Tatlı ve Acı Çatışması',
    tag: 'Tat + Dopamin',
    desc: 'Petri kabına yan yana şeker ve acı damla bırakır. Tat nöronlarının beslenme ve kaçınma arasında nasıl karar verdiğini izle!',
  },
  {
    id: 'exp_caffeine',
    title: 'Kafein ve Uyanıklık Patlaması',
    tag: 'Oktopamin + Hiperaktif',
    desc: 'Oktopamin artışı ve düşük ateşleme eşiğiyle sinek beynini yüksek hız moduna sokar; canlı beyin müziği anında hızlanır.',
  },
  {
    id: 'exp_geosmin',
    title: 'Küf (Geosmin) Kaçış Hattı',
    tag: 'DA2 Özel Hattı',
    desc: 'Tek bir küf molekülü elma sirkesi kadar çekici bir kokuyu bile nasıl anında bastırır? Canlı gözlemle!',
  },
  {
    id: 'exp_night',
    title: 'Gece Meditasyonu',
    tag: 'Sirkadiyen + GABA',
    desc: 'Gece genini aktif edip GABA frenini yükselterek sakin, yavaş nefes alan rahatlatıcı beyin sesleri oluşturur.',
  },
];

interface NeuroSynthPanelProps {
  synthEnabled: boolean;
  scale: SynthScaleId;
  volume: number;
  waveform: number[];
  onToggleSynth: () => void;
  onChangeScale: (scale: SynthScaleId) => void;
  onChangeVolume: (vol: number) => void;
  onRunExperiment: (expId: string) => void;
}

const SCALE_LIST: Array<{ id: SynthScaleId; label: string }> = [
  { id: 'pentatonic', label: 'Biyo-Pentatonik' },
  { id: 'lydian', label: 'Uzay Tınısı' },
  { id: 'ambient_minor', label: 'Derin Ambient' },
  { id: 'bio_pulse', label: 'Kuvars Ritmik' },
];

export const NeuroSynthPanel: React.FC<NeuroSynthPanelProps> = ({
  synthEnabled,
  scale,
  volume,
  waveform,
  onToggleSynth,
  onChangeScale,
  onChangeVolume,
  onRunExperiment,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Music2 size={13} color="var(--magenta)" /> Beyin Sesi: Canlı Müzik Üreteci
          </span>
          <span className={`pill ${synthEnabled ? 'pill-magenta' : ''}`} style={{ fontSize: 10 }}>
            {synthEnabled ? 'SES AÇIK' : 'SESSİZ'}
          </span>
        </div>

        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 10px', lineHeight: 1.45 }}>
          Hafıza merkezi (çan), koku lobu (parıltı), pusula halkası (uzamsal pad) ve kaçış refleksi
          (derin bas) gerçek zamanlı polifonik müziğe dönüşür.
        </p>

        <button
          type="button"
          className={`btn ${synthEnabled ? 'btn-magenta' : 'btn-active'}`}
          onClick={onToggleSynth}
          style={{ width: '100%', padding: '10px 14px', fontSize: 13, marginBottom: 10 }}
        >
          {synthEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          {synthEnabled ? 'Beyin Sesini Kapat' : 'Sinek Beynini Dinle (Başlat)'}
        </button>

        <div
          style={{
            height: 46,
            borderRadius: 12,
            background: 'var(--bg-code)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            gap: 2,
            marginBottom: 10,
          }}
        >
          {waveform.map((val, idx) => {
            const amp = synthEnabled ? Math.max(8, Math.abs(val - 0.5) * 180) : 6;
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: `${Math.min(92, amp)}%`,
                  borderRadius: 99,
                  background:
                    idx % 2 === 0
                      ? 'linear-gradient(180deg, #ec4899, #22d3ee)'
                      : 'linear-gradient(180deg, #c084fc, #38bdf8)',
                  opacity: synthEnabled ? 0.9 : 0.3,
                  transition: 'height 0.08s linear',
                }}
              />
            );
          })}
        </div>

        <div className="chip-grid" style={{ marginBottom: 10 }}>
          {SCALE_LIST.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={`btn btn-sm ${scale === sc.id ? 'btn-active' : ''}`}
              onClick={() => onChangeScale(sc.id)}
            >
              {sc.label}
            </button>
          ))}
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
            <span>Ses Seviyesi</span>
            <span className="mono">%{Math.round(volume * 100)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <BookOpen size={13} color="var(--emerald)" /> Cep Laboratuvarı (Hızlı Deneyler)
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {MINI_EXPERIMENTS.map((exp) => (
            <div key={exp.id} className="sub-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                  {exp.title}
                </span>
                <span className="pill pill-emerald" style={{ fontSize: 9 }}>
                  {exp.tag}
                </span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 }}>{exp.desc}</div>
              <button
                type="button"
                className="btn btn-sm btn-active"
                onClick={() => onRunExperiment(exp.id)}
                style={{ alignSelf: 'flex-start', marginTop: 2 }}
              >
                ▶ Deneyi Çalıştır
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
