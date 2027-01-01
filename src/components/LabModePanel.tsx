import React from 'react';
import {
  Dna,
  Droplets,
  EyeOff,
  Flame,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import type { FlyStage } from '../types/brain';
import { DOOR_ODORANTS } from '../data/doorOdors';
import { GENE_MODIFIERS } from '../data/genetics';

export type DishTool = 'odor' | 'sugar' | 'bitter' | 'shadow' | 'poke';

interface LabModePanelProps {
  stage: FlyStage;
  onChangeStage: (stage: FlyStage) => void;
  activeTool: DishTool;
  onSelectTool: (tool: DishTool) => void;
  selectedOdorId: string;
  onSelectOdor: (odorId: string) => void;
  activeGeneId: string;
  onSelectGene: (geneId: string) => void;
  lastSensedOdorName: string | null;
  onDopamineReward: () => void;
  onDopaminePunish: () => void;
  onResetMemory: () => void;
  onTriggerShadowCenter: () => void;
  onClearDish: () => void;
}

export const LabModePanel: React.FC<LabModePanelProps> = ({
  stage,
  onChangeStage,
  activeTool,
  onSelectTool,
  selectedOdorId,
  onSelectOdor,
  activeGeneId,
  onSelectGene,
  lastSensedOdorName,
  onDopamineReward,
  onDopaminePunish,
  onResetMemory,
  onTriggerShadowCenter,
  onClearDish,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkles size={13} color="var(--cyan)" /> Evrim ve Beyin Ölçeği
          </span>
          <span className="mono" style={{ fontSize: 10, color: 'var(--cyan)' }}>
            {stage === 'larva' ? '300 Nöron' : '836 Nöron'}
          </span>
        </div>
        <div className="chip-grid">
          <button
            type="button"
            className={`btn ${stage === 'larva' ? 'btn-active' : ''}`}
            onClick={() => onChangeStage('larva')}
          >
            🐛 Larva Beyni
          </button>
          <button
            type="button"
            className={`btn ${stage === 'adult' ? 'btn-active' : ''}`}
            onClick={() => onChangeStage('adult')}
          >
            🪰 Yetişkin Sinek
          </button>
        </div>
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Droplets size={13} color="var(--amber)" /> Petri Kabı Araçları (Kaba dokun)
          </span>
          <button type="button" className="btn btn-sm" onClick={onClearDish}>
            Temizle
          </button>
        </div>

        <div className="chip-grid-3" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTool === 'odor' ? 'btn-active' : ''}`}
            onClick={() => onSelectTool('odor')}
          >
            🧪 Koku
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTool === 'sugar' ? 'btn-amber' : ''}`}
            onClick={() => onSelectTool('sugar')}
          >
            🍯 Şeker
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTool === 'bitter' ? 'btn-magenta' : ''}`}
            onClick={() => onSelectTool('bitter')}
          >
            🟣 Acı Tat
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTool === 'shadow' ? 'btn-coral' : ''}`}
            onClick={() => {
              onSelectTool('shadow');
              onTriggerShadowCenter();
            }}
          >
            <EyeOff size={12} /> Gölge
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTool === 'poke' ? 'btn-active' : ''}`}
            onClick={() => onSelectTool('poke')}
          >
            <Zap size={12} /> Anten
          </button>
          <button
            type="button"
            className="btn btn-sm btn-coral"
            onClick={onTriggerShadowCenter}
            title="Anında yırtıcı gölgesi düşür"
          >
            <Flame size={12} /> Alarm
          </button>
        </div>

        {activeTool === 'odor' && (
          <div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 6 }}>
              Kimyasal Koku Seçimi (DoOR):
            </div>
            <div className="chip-grid">
              {DOOR_ODORANTS.map((odor) => (
                <button
                  key={odor.id}
                  type="button"
                  className={`btn btn-sm ${selectedOdorId === odor.id ? 'btn-active' : ''}`}
                  onClick={() => onSelectOdor(odor.id)}
                  style={{
                    justifyContent: 'space-between',
                    borderColor: selectedOdorId === odor.id ? odor.color : undefined,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: odor.color,
                        display: 'inline-block',
                      }}
                    />
                    {odor.name}
                  </span>
                  <span className="mono" style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                    {odor.innateValence >= 0 ? '+' : ''}
                    {Math.round(odor.innateValence * 100)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span>🧠 Dopamin Öğrenme (Hafıza Merkezi)</span>
          <button type="button" className="btn btn-sm" onClick={onResetMemory}>
            <RotateCcw size={11} /> Sıfırla
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
          {lastSensedOdorName ? (
            <>
              Sinek şu an <strong style={{ color: 'var(--cyan)' }}>{lastSensedOdorName}</strong>{' '}
              kokluyor — ödül veya ceza vererek tepkisini yeniden eğit!
            </>
          ) : (
            'Önce Petri kabına bir koku bırak; sinek koklarken ödül veya ceza uygula.'
          )}
        </div>
        <div className="chip-grid">
          <button type="button" className="btn btn-emerald" onClick={onDopamineReward}>
            <ThumbsUp size={13} /> Ödül (+Dopamin)
          </button>
          <button type="button" className="btn btn-coral" onClick={onDopaminePunish}>
            <ThumbsDown size={13} /> Ceza (-Dopamin)
          </button>
        </div>
      </div>

      <div className="glass-card">
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Dna size={13} color="var(--emerald)" /> Davranış Genleri
          </span>
        </div>
        <div className="chip-grid">
          {GENE_MODIFIERS.map((g) => {
            const active = g.id === activeGeneId;
            return (
              <button
                key={g.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-active' : ''}`}
                onClick={() => onSelectGene(g.id)}
                style={{
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 2,
                  padding: '7px 9px',
                  borderColor: active ? g.color : undefined,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                  {g.displayName}
                </span>
                <span className="mono" style={{ fontSize: 9, color: g.color }}>
                  {g.effectBadge}
                </span>
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.45 }}>
          {GENE_MODIFIERS.find((g) => g.id === activeGeneId)?.summary}
        </div>
      </div>
    </div>
  );
};
