import React, { useState } from 'react';
import { CheckCircle2, Cpu, EyeOff, HelpCircle, RotateCcw, ThumbsUp, Zap } from 'lucide-react';
import type { BrainRegionId, HackerMission, OptogeneticState } from '../types/brain';
import { HACKER_MISSIONS } from '../data/missions';
import { GENE_MODIFIERS } from '../data/genetics';

interface HackerModePanelProps {
  activeMission: HackerMission;
  completedIds: string[];
  missionProgressText: string;
  missionWon: boolean;
  opto: OptogeneticState;
  activeGeneId: string;
  onSelectMission: (mission: HackerMission) => void;
  onRestartMission: () => void;
  onSetRegionOpto: (region: BrainRegionId, state: -1 | 0 | 1) => void;
  onUpdateOpto: (partial: Partial<OptogeneticState>) => void;
  onSelectGene: (geneId: string) => void;
  onTriggerShadow: () => void;
  onDopamineReward: () => void;
}

const OPTO_REGIONS: Array<{ id: BrainRegionId; name: string }> = [
  { id: 'ORN', name: 'Koku (ORN)' },
  { id: 'AL', name: 'İşleme (AL)' },
  { id: 'MB', name: 'Hafıza (MB)' },
  { id: 'GF', name: 'Kaçış (GF)' },
  { id: 'CX', name: 'Pusula (CX)' },
  { id: 'DN', name: 'Motor (DN)' },
];

export const HackerModePanel: React.FC<HackerModePanelProps> = ({
  activeMission,
  completedIds,
  missionProgressText,
  missionWon,
  opto,
  activeGeneId,
  onSelectMission,
  onRestartMission,
  onSetRegionOpto,
  onUpdateOpto,
  onSelectGene,
  onTriggerShadow,
  onDopamineReward,
}) => {
  const [showHint, setShowHint] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Cpu size={13} color="var(--violet)" /> Devre Görevleri
          </span>
          <span className="mono" style={{ color: 'var(--emerald)', fontSize: 11 }}>
            {completedIds.length}/{HACKER_MISSIONS.length} Tamamlandı
          </span>
        </div>

        <div className="chip-grid-3">
          {HACKER_MISSIONS.map((m) => {
            const done = completedIds.includes(m.id);
            const isCur = m.id === activeMission.id;
            return (
              <button
                key={m.id}
                type="button"
                className={`btn btn-sm ${isCur ? 'btn-active' : done ? 'btn-emerald' : ''}`}
                onClick={() => {
                  setShowHint(false);
                  onSelectMission(m);
                }}
                style={{ justifyContent: 'space-between' }}
              >
                <span className="mono" style={{ fontSize: 10 }}>
                  {m.code}
                </span>
                {done ? <CheckCircle2 size={12} color="var(--emerald)" /> : <span>{m.difficulty[0]}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="glass-card"
        style={{
          borderColor: missionWon ? 'var(--emerald)' : 'var(--border-glow)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 8,
            marginBottom: 6,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: missionWon ? 'var(--emerald)' : 'var(--text-main)',
              }}
            >
              {missionWon ? '✅ GÖREV BAŞARILDI: ' : ''}
              {activeMission.title}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{activeMission.subtitle}</div>
          </div>
          <button type="button" className="btn btn-sm" onClick={onRestartMission} title="Görevi Yeniden Başlat">
            <RotateCcw size={12} />
          </button>
        </div>

        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 8px', lineHeight: 1.48 }}>
          {activeMission.briefing}
        </p>

        <div
          className="mono"
          style={{
            fontSize: 11,
            padding: '6px 9px',
            borderRadius: 10,
            background: 'var(--bg-subcard)',
            border: '1px solid var(--border-subtle)',
            color: missionWon ? 'var(--emerald)' : 'var(--cyan)',
            marginBottom: 8,
          }}
        >
          DURUM: {missionProgressText}
        </div>

        {missionWon && (
          <div
            style={{
              fontSize: 11,
              color: 'var(--text-main)',
              padding: '7px 9px',
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.14)',
              marginBottom: 8,
              lineHeight: 1.45,
            }}
          >
            <strong>Bilimsel Not:</strong> {activeMission.scienceFact}
          </div>
        )}

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-coral" onClick={onTriggerShadow}>
            <EyeOff size={12} /> Gölge Düşür
          </button>
          <button type="button" className="btn btn-sm btn-emerald" onClick={onDopamineReward}>
            <ThumbsUp size={12} /> Ödül (+Dopamin)
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setShowHint((h) => !h)}>
            <HelpCircle size={12} /> İpucu
          </button>
        </div>

        {showHint && (
          <div style={{ marginTop: 7, fontSize: 11, color: 'var(--amber)' }}>
            💡 {activeMission.hint}
          </div>
        )}
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Zap size={13} color="var(--coral)" /> Optogenetik Lazer (Uyar + / Sustur -)
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {OPTO_REGIONS.map((reg) => {
            const cur = opto.regionControl[reg.id] ?? 0;
            return (
              <div
                key={reg.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--text-main)', fontWeight: 600 }}>
                  {reg.name}
                </span>
                <div className="seg-bar">
                  <button
                    type="button"
                    className={`seg-btn ${cur === -1 ? 'active' : ''}`}
                    style={
                      cur === -1
                        ? { background: 'rgba(16, 185, 129, 0.22)', color: 'var(--emerald)' }
                        : undefined
                    }
                    onClick={() => onSetRegionOpto(reg.id, -1)}
                  >
                    Sustur (-)
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${cur === 0 ? 'active' : ''}`}
                    onClick={() => onSetRegionOpto(reg.id, 0)}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${cur === 1 ? 'active' : ''}`}
                    style={
                      cur === 1
                        ? { background: 'rgba(244, 63, 94, 0.22)', color: 'var(--coral)' }
                        : undefined
                    }
                    onClick={() => onSetRegionOpto(reg.id, 1)}
                  >
                    Uyar (+)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span>⚗️ Nörotransmitter ve Gen Kontrolü</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 10 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
              <span>ACh (Ana Uyarıcı)</span>
              <span className="mono" style={{ color: 'var(--cyan)' }}>
                {opto.achGain.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={2.0}
              step={0.05}
              value={opto.achGain}
              onChange={(e) => onUpdateOpto({ achGain: Number(e.target.value) })}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
              <span>GABA (İnhibitör Fren)</span>
              <span className="mono" style={{ color: 'var(--emerald)' }}>
                {opto.gabaGain.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={2.2}
              step={0.05}
              value={opto.gabaGain}
              onChange={(e) => onUpdateOpto({ gabaGain: Number(e.target.value) })}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
              <span>Oktopamin (Uyanıklık / Uçuş)</span>
              <span className="mono" style={{ color: 'var(--amber)' }}>
                {opto.octopamineGain.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.0}
              step={0.05}
              value={opto.octopamineGain}
              onChange={(e) => onUpdateOpto({ octopamineGain: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="chip-grid-3">
          {GENE_MODIFIERS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`btn btn-sm ${activeGeneId === g.id ? 'btn-active' : ''}`}
              onClick={() => onSelectGene(g.id)}
              style={{ fontSize: 10 }}
            >
              {g.displayName.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
