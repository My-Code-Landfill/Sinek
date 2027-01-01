import React, { useEffect, useRef } from 'react';
import type { BrainRegionId, BrainTelemetry } from '../types/brain';
import { DOOR_ODORANTS } from '../data/doorOdors';

interface LiveTelemetryHUDProps {
  telemetry: BrainTelemetry;
  energy: number;
  xp: number;
  theme: 'dark' | 'light';
}

const REGION_META: Array<{ id: BrainRegionId; label: string; colorDark: string; colorLight: string }> = [
  { id: 'ORN', label: 'Koku (ORN)', colorDark: '#22d3ee', colorLight: '#0891b2' },
  { id: 'MB', label: 'Hafıza (MB)', colorDark: '#c084fc', colorLight: '#7c3aed' },
  { id: 'DAN', label: 'Dopamin', colorDark: '#fbbf24', colorLight: '#d97706' },
  { id: 'CX', label: 'Pusula (CX)', colorDark: '#38bdf8', colorLight: '#0284c7' },
  { id: 'GF', label: 'Kaçış (GF)', colorDark: '#fb7185', colorLight: '#e11d48' },
  { id: 'DN', label: 'Motor (DN)', colorDark: '#34d399', colorLight: '#059669' },
];

export const LiveTelemetryHUD: React.FC<LiveTelemetryHUDProps> = ({
  telemetry,
  energy,
  xp,
  theme,
}) => {
  const rasterRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<number[][]>([]);
  const isLight = theme === 'light';

  useEffect(() => {
    const hist = historyRef.current;
    hist.push(telemetry.spikeRasterRow);
    if (hist.length > 72) hist.shift();

    const canvas = rasterRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = isLight ? '#f1f5f9' : '#040916';
    ctx.fillRect(0, 0, w, h);

    const cols = hist.length;
    const colW = w / 72;
    const rows = 24;
    const rowH = h / rows;

    for (let c = 0; c < cols; c++) {
      const col = hist[c];
      for (let r = 0; r < rows; r++) {
        const v = col[r] ?? 0;
        if (v > 0.08) {
          if (isLight) {
            ctx.fillStyle =
              r < 6
                ? `rgba(8, 145, 178, ${Math.min(1, v)})`
                : r < 15
                ? `rgba(124, 58, 237, ${Math.min(1, v)})`
                : `rgba(5, 150, 105, ${Math.min(1, v)})`;
          } else {
            ctx.fillStyle =
              r < 6
                ? `rgba(34, 211, 238, ${Math.min(1, v)})`
                : r < 15
                ? `rgba(192, 132, 252, ${Math.min(1, v)})`
                : `rgba(52, 211, 153, ${Math.min(1, v)})`;
          }
          ctx.fillRect(c * colW, r * rowH, Math.max(1.5, colW - 0.5), Math.max(1.5, rowH - 0.5));
        }
      }
    }
  }, [telemetry, isLight]);

  const learnedEntries = DOOR_ODORANTS.filter(
    (o) => Math.abs(telemetry.learnedValence[o.id] ?? 0) > 0.08
  );

  return (
    <div className="glass-card" style={{ padding: 10 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--cyan)' }}>
            {telemetry.totalSpikesPerSec} Hz
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Canlı Nöral Ateşleme</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
          <span className="mono" style={{ color: 'var(--emerald)' }}>
            Enerji %{Math.round(energy)}
          </span>
          <span className="mono" style={{ color: 'var(--amber)' }}>
            Evrim %{Math.round(xp)}
          </span>
        </div>
      </div>

      <canvas
        ref={rasterRef}
        width={360}
        height={54}
        style={{
          width: '100%',
          height: 50,
          borderRadius: 10,
          border: '1px solid var(--border-subtle)',
          display: 'block',
          marginBottom: 8,
        }}
      />

      <div className="chip-grid-3">
        {REGION_META.map((reg) => {
          const hz = Math.round(telemetry.regionRates[reg.id] ?? 0);
          const pct = Math.min(100, (hz / 320) * 100);
          const color = isLight ? reg.colorLight : reg.colorDark;
          return (
            <div key={reg.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 10,
                  color: 'var(--text-secondary)',
                }}
              >
                <span>{reg.label}</span>
                <span className="mono" style={{ color }}>
                  {hz}
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${pct}%`,
                    background: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {learnedEntries.length > 0 && (
        <div
          style={{
            marginTop: 8,
            paddingTop: 7,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 5,
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Hafıza:</span>
          {learnedEntries.map((o) => {
            const val = telemetry.learnedValence[o.id] ?? 0;
            const pos = val >= 0;
            return (
              <span
                key={o.id}
                className={`pill ${pos ? 'pill-emerald' : 'pill-coral'}`}
                style={{ fontSize: 10, padding: '2px 7px' }}
              >
                {o.name}: {pos ? '+' : ''}
                {Math.round(val * 100)}%
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
