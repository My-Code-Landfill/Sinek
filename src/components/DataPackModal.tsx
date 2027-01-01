import React, { useRef, useState } from 'react';
import { Database, ShieldCheck, Upload, X } from 'lucide-react';
import type { BrainPackCSR } from '../types/brain';

interface DataPackModalProps {
  open: boolean;
  currentPack: BrainPackCSR | null;
  appVersion: string;
  onClose: () => void;
  onLoadCustomPack: (pack: BrainPackCSR) => void;
}

export const DataPackModal: React.FC<DataPackModalProps> = ({
  open,
  currentPack,
  appVersion,
  onClose,
  onLoadCustomPack,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BrainPackCSR;
      if (!parsed.csr || !Array.isArray(parsed.neurons) || !parsed.neuronCount) {
        throw new Error('Geçerli beyin paketi (CSR) formatı değil.');
      }
      onLoadCustomPack(parsed);
      setStatusMsg(`Yüklendi: ${parsed.neuronCount} nöron, ${parsed.synapseCount} sinaps!`);
    } catch (err) {
      setStatusMsg(`Hata: ${err instanceof Error ? err.message : 'Dosya okunamadı'}`);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={18} color="var(--cyan)" />
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
              Sinek v{appVersion} • Bilimsel Veri ve Lisans
            </span>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        {currentPack && (
          <div className="sub-card" style={{ marginBottom: 12, fontSize: 12, gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--emerald)', fontWeight: 700 }}>
              <ShieldCheck size={15} /> Ticari Kullanıma Uygun ({currentPack.license})
            </div>
            <div>
              <strong>Aktif Paket:</strong>{' '}
              <span className="mono">
                {currentPack.stage === 'larva' ? 'LARVA' : 'YETİŞKİN'} • {currentPack.neuronCount} nöron •{' '}
                {currentPack.synapseCount} sinaps
              </span>
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
              <strong>Bilimsel Kaynak:</strong> {currentPack.source}
            </div>
          </div>
        )}

        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12 }}>
          <p style={{ margin: '0 0 8px' }}>
            Sinek uygulaması, Python veri hattı (<span className="mono">data-pipeline/</span>) ile
            derlenen sıkıştırılmış CSR beyin paketlerini cihaz üzerinde gerçek zamanlı çalıştırır.
          </p>
          <div
            className="mono"
            style={{
              fontSize: 11,
              padding: 10,
              borderRadius: 10,
              background: 'var(--bg-code)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--cyan)',
            }}
          >
            python data-pipeline/compile_brain_pack.py
            <br />
            python data-pipeline/verify_pack.py
          </div>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={handleFile}
        />

        <button
          type="button"
          className="btn btn-active"
          style={{ width: '100%', padding: 10 }}
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={14} /> Özel Beyin Paketi (.json) Yükle
        </button>

        {statusMsg && (
          <div style={{ marginTop: 8, fontSize: 11, color: 'var(--emerald)' }}>{statusMsg}</div>
        )}
      </div>
    </div>
  );
};
