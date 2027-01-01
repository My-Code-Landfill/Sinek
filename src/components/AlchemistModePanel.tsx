import React, { useMemo } from 'react';
import { FlaskConical, Wind } from 'lucide-react';
import { DOOR_ODORANTS, GLOMERULI } from '../data/doorOdors';

interface AlchemistModePanelProps {
  mixWeights: Record<string, number>;
  onChangeMix: (odorId: string, weight: number) => void;
  windAngleDeg: number;
  windStrength: number;
  onChangeWind: (angleDeg: number, strength: number) => void;
  onReleaseMixture: () => void;
  onStartMazeChallenge: () => void;
}

export const AlchemistModePanel: React.FC<AlchemistModePanelProps> = ({
  mixWeights,
  onChangeMix,
  windAngleDeg,
  windStrength,
  onChangeWind,
  onReleaseMixture,
  onStartMazeChallenge,
}) => {
  const { glomerulusMap, predictedValence, dominantOdor } = useMemo(() => {
    const out: Record<string, number> = {};
    let totalW = 0;
    let valenceSum = 0;
    let topId = 'vinegar';
    let topW = -1;

    for (const odor of DOOR_ODORANTS) {
      const w = mixWeights[odor.id] ?? 0;
      if (w <= 0.01) continue;
      totalW += w;
      valenceSum += odor.innateValence * w;
      if (w > topW) {
        topW = w;
        topId = odor.id;
      }
      for (const glom of GLOMERULI) {
        out[glom.id] = Math.min(1, (out[glom.id] ?? 0) + (odor.responses[glom.id] ?? 0) * w);
      }
    }

    return {
      glomerulusMap: out,
      predictedValence: totalW > 0 ? valenceSum / totalW : 0,
      dominantOdor: DOOR_ODORANTS.find((o) => o.id === topId) ?? DOOR_ODORANTS[0],
    };
  }, [mixWeights]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <FlaskConical size={13} color="var(--amber)" /> Koku Glomerül Haritası (DoOR)
          </span>
          <span
            className={`pill ${predictedValence >= 0 ? 'pill-emerald' : 'pill-coral'}`}
            style={{ fontSize: 10 }}
          >
            Çekicilik: {predictedValence >= 0 ? '+' : ''}
            {Math.round(predictedValence * 100)}%
          </span>
        </div>

        <div className="chip-grid" style={{ gap: 7, marginBottom: 10 }}>
          {GLOMERULI.map((g) => {
            const val = glomerulusMap[g.id] ?? 0;
            const barColor =
              g.valence === 'attractive'
                ? 'var(--emerald)'
                : g.valence === 'aversive'
                ? 'var(--coral)'
                : g.valence === 'social'
                ? 'var(--magenta)'
                : 'var(--cyan)';
            return (
              <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
                  <span className="mono" style={{ color: 'var(--text-main)' }}>
                    {g.id}{' '}
                    <span style={{ color: 'var(--text-dim)', fontSize: 9 }}>({g.receptor})</span>
                  </span>
                  <span className="mono" style={{ color: barColor }}>
                    %{Math.round(val * 100)}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, val * 100)}%`,
                      background: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="chip-grid">
          <button type="button" className="btn btn-active" onClick={onReleaseMixture}>
            🧪 Karışımı Kaba Sal
          </button>
          <button type="button" className="btn btn-emerald" onClick={onStartMazeChallenge}>
            🕸️ Labirent Kur
          </button>
        </div>
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span>🧬 Koku Karıştırıcı (Baskın: {dominantOdor.name})</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {DOOR_ODORANTS.slice(0, 6).map((odor) => {
            const val = mixWeights[odor.id] ?? 0;
            return (
              <div key={odor.id}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    marginBottom: 2,
                  }}
                >
                  <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: odor.color,
                        marginRight: 6,
                      }}
                    />
                    {odor.name}{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                      ({odor.chemical})
                    </span>
                  </span>
                  <span className="mono" style={{ fontSize: 10 }}>
                    %{Math.round(val * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={val}
                  onChange={(e) => onChangeMix(odor.id, Number(e.target.value))}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Wind size={13} color="var(--cyan)" /> Rüzgar Tüneli Akımı
          </span>
          <span className="mono" style={{ fontSize: 10, color: 'var(--cyan)' }}>
            {Math.round(windAngleDeg)}° • %{Math.round(windStrength * 100)}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 3 }}>
              Rüzgar Yönü (Derece)
            </div>
            <input
              type="range"
              min={0}
              max={360}
              step={5}
              value={windAngleDeg}
              onChange={(e) => onChangeWind(Number(e.target.value), windStrength)}
            />
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 3 }}>
              Akım Hızı (Koku Bulutu Kaydırma)
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={windStrength}
              onChange={(e) => onChangeWind(windAngleDeg, Number(e.target.value))}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
