import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  FlaskConical,
  LayoutGrid,
  Moon,
  Music2,
  Pause,
  Play,
  Sparkles,
  Sun,
} from 'lucide-react';
import type {
  AppMode,
  BrainPackCSR,
  BrainRegionId,
  BrainTelemetry,
  FlyStage,
  GoalZone,
  HackerMission,
  OptogeneticState,
} from './types/brain';
import { DOOR_ODORANTS, GLOMERULI, getOdorantById } from './data/doorOdors';
import { HACKER_MISSIONS } from './data/missions';
import { ALL_REGIONS, LifBrainEngine } from './engine/LifBrainEngine';
import {
  computeSensoryDrive,
  createInitialFly,
  stepFlyWorld,
  type TerrariumWorld,
} from './engine/FlyPhysics';
import { NeuroSynthEngine, type SynthScaleId } from './engine/NeuroSynthEngine';
import { TerrariumCanvas } from './components/TerrariumCanvas';
import { BrainXRay3D } from './components/BrainXRay3D';
import { LiveTelemetryHUD } from './components/LiveTelemetryHUD';
import { LabModePanel, type DishTool } from './components/LabModePanel';
import { HackerModePanel } from './components/HackerModePanel';
import { AlchemistModePanel } from './components/AlchemistModePanel';
import { NeuroSynthPanel } from './components/NeuroSynthPanel';
import { DataPackModal } from './components/DataPackModal';

type ViewLayout = 'split' | 'terrarium' | 'xray';
type ThemeMode = 'dark' | 'light';

const APP_VERSION = '1.0.0';

function createEmptyTelemetry(): BrainTelemetry {
  return {
    simTimeMs: 0,
    totalSpikesPerSec: 0,
    regionRates: Object.fromEntries(ALL_REGIONS.map((r) => [r, 0])) as Record<BrainRegionId, number>,
    recentSpikeEvents: [],
    compassAngleRad: 0,
    motorSignals: { forward: 0, turnLeft: 0, turnRight: 0, escape: 0, groom: 0, feed: 0 },
    learnedValence: {},
    spikeRasterRow: new Array(24).fill(0),
  };
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('sinek-theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [mode, setMode] = useState<AppMode>('lab');
  const [stage, setStage] = useState<FlyStage>('adult');
  const [layout, setLayout] = useState<ViewLayout>('split');
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [packVersion, setPackVersion] = useState(0);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [activeTool, setActiveTool] = useState<DishTool>('odor');
  const [selectedOdorId, setSelectedOdorId] = useState<string>('vinegar');
  const [activeGeneId, setActiveGeneId] = useState<string>('wt');

  const [activeMission, setActiveMission] = useState<HackerMission>(HACKER_MISSIONS[0]);
  const [completedMissions, setCompletedMissions] = useState<string[]>([]);
  const [missionWon, setMissionWon] = useState(false);
  const [missionProgressText, setMissionProgressText] = useState('Devreyi ayarla ve gözlemle');
  const [goalZone, setGoalZone] = useState<GoalZone | null>(null);
  const calmSecondsRef = useRef(0);

  const [mixWeights, setMixWeights] = useState<Record<string, number>>({
    vinegar: 0.7,
    banana: 0.35,
    geosmin: 0,
    co2: 0,
    benzaldehyde: 0,
    mint: 0,
  });
  const [windAngleDeg, setWindAngleDeg] = useState(25);
  const [windStrength, setWindStrength] = useState(0.25);

  const synthRef = useRef<NeuroSynthEngine>(new NeuroSynthEngine());
  const [synthEnabled, setSynthEnabled] = useState(false);
  const [synthScale, setSynthScale] = useState<SynthScaleId>('pentatonic');
  const [synthVol, setSynthVol] = useState(0.45);
  const [waveform, setWaveform] = useState<number[]>(() => new Array(32).fill(0.5));

  const [optoState, setOptoState] = useState<OptogeneticState>({
    regionControl: {},
    achGain: 1.0,
    gabaGain: 1.0,
    dopamineBurst: 0,
    octopamineGain: 1.0,
  });

  const packsCacheRef = useRef<Partial<Record<FlyStage, BrainPackCSR>>>({});
  const brainRef = useRef<LifBrainEngine | null>(null);
  const worldRef = useRef<TerrariumWorld>({
    fly: createInitialFly(0.42, 0.54),
    plumes: [
      {
        id: 'init-vinegar',
        odorId: 'vinegar',
        x: 0.68,
        y: 0.42,
        radius: 0.24,
        intensity: 0.92,
        color: '#fbbf24',
        label: 'Elma Sirkesi',
      },
    ],
    droplets: [{ id: 'init-sugar', kind: 'sugar', x: 0.64, y: 0.58, amount: 0.9 }],
    hazards: [],
    windAngleRad: 0,
    windStrength: 0,
    antennaTouch: 0,
    customGlomeruli: null,
  });

  const [telemetry, setTelemetry] = useState<BrainTelemetry>(createEmptyTelemetry);
  const [flyMeta, setFlyMeta] = useState({ energy: 86, xp: 0, lastOdor: null as string | null });

  // Apply Dark / Light mode to document root and browser theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('sinek-theme', theme);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#f1f5f9' : '#040812');
    }
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const activatePack = useCallback((pack: BrainPackCSR, preserveGene?: string) => {
    const engine = new LifBrainEngine(pack);
    if (preserveGene) {
      engine.setGene(preserveGene);
    }
    brainRef.current = engine;
    setOptoState({ ...engine.opto });
    setPackVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPacks() {
      try {
        const [larvaRes, adultRes] = await Promise.all([
          fetch('/brain-packs/larva_brain_pack.json'),
          fetch('/brain-packs/adult_brain_pack.json'),
        ]);
        const larvaPack = (await larvaRes.json()) as BrainPackCSR;
        const adultPack = (await adultRes.json()) as BrainPackCSR;
        if (cancelled) return;
        packsCacheRef.current.larva = larvaPack;
        packsCacheRef.current.adult = adultPack;
        activatePack(adultPack, 'wt');
        setLoading(false);
      } catch (err) {
        console.error('Beyin paketi yüklenemedi:', err);
        setLoading(false);
      }
    }
    void loadPacks();
    return () => {
      cancelled = true;
    };
  }, [activatePack]);

  const handleChangeStage = useCallback(
    (nextStage: FlyStage) => {
      setStage(nextStage);
      const cached = packsCacheRef.current[nextStage];
      if (cached) {
        activatePack(cached, activeGeneId);
        showToast(
          nextStage === 'larva'
            ? 'Larva Beyni yüklendi (300 nöron)'
            : 'Yetişkin Sinek Beyni yüklendi (836 nöron)'
        );
      }
    },
    [activatePack, activeGeneId, showToast]
  );

  const loadMission = useCallback((mission: HackerMission) => {
    setActiveMission(mission);
    setMissionWon(false);
    calmSecondsRef.current = 0;
    setMissionProgressText('Görev başladı — devreyi ayarla');

    const pack = packsCacheRef.current[mission.stage];
    setStage(mission.stage);
    if (pack) {
      const eng = new LifBrainEngine(pack);
      const geneId = mission.setup.initialGene ?? 'wt';
      eng.setGene(geneId);
      setActiveGeneId(geneId);
      if (mission.setup.initialOpto) {
        eng.setOpto(mission.setup.initialOpto);
      }
      brainRef.current = eng;
      setOptoState({ ...eng.opto });
      setPackVersion((v) => v + 1);
    }

    const world = worldRef.current;
    world.fly = createInitialFly(mission.setup.flyStart.x, mission.setup.flyStart.y);
    world.plumes = (mission.setup.plumes ?? []).map((p, idx) => {
      const info = getOdorantById(p.odorId);
      return {
        id: `mp-${idx}-${Date.now()}`,
        odorId: p.odorId,
        x: p.x,
        y: p.y,
        radius: 0.28,
        intensity: p.intensity,
        color: info.color,
        label: info.name,
      };
    });
    world.droplets = (mission.setup.droplets ?? []).map((d, idx) => ({
      id: `md-${idx}`,
      kind: d.kind,
      x: d.x,
      y: d.y,
      amount: 1.0,
    }));
    world.hazards = mission.setup.hazards ? [...mission.setup.hazards] : [];
    world.windStrength = 0;
    world.customGlomeruli = null;
    setGoalZone(mission.setup.goal ?? null);
  }, []);

  const handleSwitchMode = (nextMode: AppMode) => {
    setMode(nextMode);
    if (nextMode === 'hacker') {
      loadMission(activeMission);
    } else if (nextMode === 'alchemist') {
      setGoalZone(null);
      worldRef.current.windAngleRad = (windAngleDeg * Math.PI) / 180;
      worldRef.current.windStrength = windStrength;
    } else {
      setGoalZone(null);
      worldRef.current.hazards = [];
      worldRef.current.windStrength = 0;
      worldRef.current.customGlomeruli = null;
    }
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiTick = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const engine = brainRef.current;
      if (engine && !paused) {
        const world = worldRef.current;
        const { sensory, chemotaxisTurn, onSugar, onBitter } = computeSensoryDrive(world);
        const tel = engine.step(sensory, 4);
        stepFlyWorld(world, engine, tel, dtSec, chemotaxisTurn, onSugar, onBitter);

        synthRef.current.updateFromBrain(tel);

        if (mode === 'hacker' && !missionWon) {
          const m = activeMission;
          const fly = world.fly;
          let won = false;
          let status = 'Devreyi gözlemle...';

          if (m.goalType === 'reach_goal' && m.setup.goal) {
            const d = Math.hypot(fly.x - m.setup.goal.x, fly.y - m.setup.goal.y);
            const pct = Math.max(0, Math.min(100, Math.round((1 - d / 0.65) * 100)));
            status = `Hedefe yaklaşım: %${pct}`;
            if (d <= m.setup.goal.radius) won = true;
          } else if (m.goalType === 'survive_shadow') {
            const gfHz = Math.round(tel.regionRates.GF ?? 0);
            status = `Kaçış Devresi (GF): ${gfHz} Hz | Durum: ${fly.state === 'escaping' ? 'KAÇIYOR!' : 'Bekliyor'}`;
            if (fly.state === 'escaping' && gfHz > 85) won = true;
          } else if (m.goalType === 'train_odor' && m.targetOdorId) {
            const effVal = engine.getEffectiveOdorValence(m.targetOdorId);
            status = `Nane Çekiciliği: ${effVal >= 0 ? '+' : ''}%${Math.round(effVal * 100)} (Hedef: +%15)`;
            if (effVal >= 0.15) won = true;
          } else if (m.goalType === 'trigger_groom') {
            status = `Sinek Durumu: ${fly.state === 'grooming' ? 'TEMİZLENİYOR' : 'Bekliyor'}`;
            if (fly.state === 'grooming') won = true;
          } else if (m.goalType === 'calm_brain') {
            if (tel.totalSpikesPerSec < 180) {
              calmSecondsRef.current += dtSec;
            } else {
              calmSecondsRef.current = Math.max(0, calmSecondsRef.current - dtSec * 0.5);
            }
            status = `Ateşleme: ${tel.totalSpikesPerSec} Hz (<180 Hz) • Süre: ${calmSecondsRef.current.toFixed(1)}s / 3.0s`;
            if (calmSecondsRef.current >= 3.0) won = true;
          }

          if (uiTick % 5 === 0) {
            setMissionProgressText(status);
          }

          if (won) {
            setMissionWon(true);
            setMissionProgressText('GÖREV TAMAMLANDI! Biyolojik devre başarıyla yönlendirildi.');
            setCompletedMissions((prev) => (prev.includes(m.id) ? prev : [...prev, m.id]));
            showToast(`✅ ${m.code} tamamlandı!`);
          }
        }

        uiTick++;
        if (uiTick % 4 === 0) {
          setTelemetry(tel);
          setFlyMeta({
            energy: world.fly.energy,
            xp: world.fly.xp,
            lastOdor: world.fly.lastSensedOdor,
          });
          if (synthRef.current.isEnabled()) {
            setWaveform(synthRef.current.getWaveform());
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, mode, activeMission, missionWon, showToast]);

  const handleDishTap = useCallback(
    (nx: number, ny: number) => {
      const world = worldRef.current;

      if (mode === 'hacker') {
        const co2 = getOdorantById('co2');
        world.plumes.push({
          id: `hp-${Date.now()}`,
          odorId: co2.id,
          x: nx,
          y: ny,
          radius: 0.17,
          intensity: 0.9,
          color: co2.color,
          label: 'CO₂ İtici',
        });
        showToast('CO₂ itici bulutu bırakıldı');
        return;
      }

      if (mode === 'alchemist') {
        let topId = 'vinegar';
        let topW = 0;
        for (const [id, w] of Object.entries(mixWeights)) {
          if (w > topW) {
            topW = w;
            topId = id;
          }
        }
        const info = getOdorantById(topId);
        world.plumes.push({
          id: `mix-${Date.now()}`,
          odorId: topId,
          x: nx,
          y: ny,
          radius: 0.24,
          intensity: Math.max(0.5, Math.min(1, topW + 0.3)),
          color: info.color,
          label: `Karışım (${info.name})`,
        });
        if (world.plumes.length > 7) world.plumes.shift();
        return;
      }

      if (activeTool === 'odor') {
        const info = getOdorantById(selectedOdorId);
        world.plumes.push({
          id: `od-${Date.now()}`,
          odorId: info.id,
          x: nx,
          y: ny,
          radius: 0.23,
          intensity: 0.95,
          color: info.color,
          label: info.name,
        });
        if (world.plumes.length > 6) world.plumes.shift();
      } else if (activeTool === 'sugar' || activeTool === 'bitter') {
        world.droplets.push({
          id: `dr-${Date.now()}`,
          kind: activeTool,
          x: nx,
          y: ny,
          amount: 1.0,
        });
        if (world.droplets.length > 6) world.droplets.shift();
      } else if (activeTool === 'shadow') {
        world.fly.shadowX = nx;
        world.fly.shadowY = ny;
        world.fly.shadowLoom = 1.0;
      } else if (activeTool === 'poke') {
        world.antennaTouch = 1.0;
        showToast('Anten dokunma uyarısı gönderildi!');
      }
    },
    [mode, activeTool, selectedOdorId, mixWeights, showToast]
  );

  const handlePulseRegion = useCallback(
    (region: BrainRegionId) => {
      const eng = brainRef.current;
      if (!eng) return;
      eng.setRegionOpto(region, 1);
      setOptoState({ ...eng.opto });
      showToast(`⚡ ${region} bölgesine lazer uyarısı gönderildi!`);
      window.setTimeout(() => {
        if (brainRef.current === eng) {
          eng.setRegionOpto(region, 0);
          setOptoState({ ...eng.opto });
        }
      }, 650);
    },
    [showToast]
  );

  const handleSelectGene = useCallback((geneId: string) => {
    setActiveGeneId(geneId);
    brainRef.current?.setGene(geneId);
  }, []);

  const handleDopamine = useCallback(
    (amount: number) => {
      const eng = brainRef.current;
      if (!eng) return;
      const odorId = worldRef.current.fly.lastSensedOdor ?? selectedOdorId;
      eng.triggerDopamineBurst(amount, odorId);
      setOptoState({ ...eng.opto });
      const odorName = getOdorantById(odorId).name;
      showToast(
        amount > 0
          ? `✨ Ödül (+Dopamin): "${odorName}" olumlu kodlandı!`
          : `⚡ Ceza (-Dopamin): "${odorName}" kaçınma kodlandı!`
      );
    },
    [selectedOdorId, showToast]
  );

  const handleTriggerShadowCenter = useCallback(() => {
    const fly = worldRef.current.fly;
    fly.shadowX = fly.x + (Math.random() - 0.5) * 0.08;
    fly.shadowY = fly.y + (Math.random() - 0.5) * 0.08;
    fly.shadowLoom = 1.0;
  }, []);

  const handleReleaseAlchemistMix = useCallback(() => {
    const glomOut: Record<string, number> = {};
    let topId = 'vinegar';
    let topW = 0;
    for (const o of DOOR_ODORANTS) {
      const w = mixWeights[o.id] ?? 0;
      if (w > topW) {
        topW = w;
        topId = o.id;
      }
      if (w > 0.01) {
        for (const g of GLOMERULI) {
          glomOut[g.id] = Math.min(1, (glomOut[g.id] ?? 0) + (o.responses[g.id] ?? 0) * w);
        }
      }
    }
    worldRef.current.customGlomeruli = glomOut;
    const info = getOdorantById(topId);
    worldRef.current.plumes.push({
      id: `alc-${Date.now()}`,
      odorId: topId,
      x: 0.5 + (Math.random() - 0.5) * 0.25,
      y: 0.5 + (Math.random() - 0.5) * 0.25,
      radius: 0.27,
      intensity: 0.95,
      color: info.color,
      label: `Karışım (${info.name})`,
    });
    showToast('Özel kimyasal koku karışımı kaba salındı!');
  }, [mixWeights, showToast]);

  const handleStartAlchemistMaze = useCallback(() => {
    const world = worldRef.current;
    world.fly = createInitialFly(0.22, 0.72);
    world.plumes = [
      {
        id: 'maze-goal-odor',
        odorId: 'vinegar',
        x: 0.78,
        y: 0.26,
        radius: 0.26,
        intensity: 1.0,
        color: '#fbbf24',
        label: 'Hedef Sirke',
      },
    ];
    world.hazards = [
      { id: 'mw1', kind: 'spiderweb', x: 0.48, y: 0.48, radius: 0.12, label: 'Örümcek Ağı' },
      { id: 'mw2', kind: 'spiderweb', x: 0.62, y: 0.66, radius: 0.1, label: 'Yapışkan Tuzak' },
    ];
    setGoalZone({ x: 0.78, y: 0.26, radius: 0.1, label: 'Koku Hedefi' });
    showToast('Koku Labirenti hazır! Rüzgar ve kokularla sineği yönlendir.');
  }, [showToast]);

  const handleRunMiniExperiment = useCallback(
    (expId: string) => {
      const world = worldRef.current;
      const eng = brainRef.current;
      if (!eng) return;

      world.plumes = [];
      world.droplets = [];
      world.hazards = [];
      eng.resetOpto();

      if (expId === 'exp_sweet_bitter') {
        handleSelectGene('wt');
        world.fly = createInitialFly(0.5, 0.52);
        world.droplets = [
          { id: 'e-sug', kind: 'sugar', x: 0.44, y: 0.46, amount: 1 },
          { id: 'e-bit', kind: 'bitter', x: 0.56, y: 0.46, amount: 1 },
        ];
        showToast('Deney: Tatlı ve Acı damlalar yan yana — karar nöronlarını izle!');
      } else if (expId === 'exp_caffeine') {
        handleSelectGene('shaker');
        eng.setOpto({ octopamineGain: 1.85, achGain: 1.45 });
        setOptoState({ ...eng.opto });
        world.plumes.push({
          id: 'e-cof',
          odorId: 'coffee',
          x: 0.5,
          y: 0.5,
          radius: 0.34,
          intensity: 0.95,
          color: '#f59e0b',
          label: 'Kavrulmuş Kahve',
        });
        showToast('Deney: Kafein ve Oktopamin patlaması — beyin hızlandı!');
      } else if (expId === 'exp_geosmin') {
        handleSelectGene('wt');
        world.fly = createInitialFly(0.32, 0.5);
        world.plumes = [
          { id: 'e-vin', odorId: 'vinegar', x: 0.65, y: 0.5, radius: 0.28, intensity: 0.95, color: '#fbbf24', label: 'Sirke' },
          { id: 'e-geo', odorId: 'geosmin', x: 0.58, y: 0.5, radius: 0.2, intensity: 0.98, color: '#a855f7', label: 'Küf (Geosmin)' },
        ];
        showToast('Deney: Küf kokusu sirkenin çekiciliğini anında bastırıyor!');
      } else if (expId === 'exp_night') {
        handleSelectGene('period');
        eng.setOpto({ gabaGain: 1.55, octopamineGain: 0.55 });
        setOptoState({ ...eng.opto });
        showToast('Deney: Gece Modu — sakin ve dengeli beyin dalgaları.');
      }
    },
    [handleSelectGene, showToast]
  );

  const activeToolLabel =
    mode === 'hacker'
      ? 'CO₂ İtici Bırak'
      : mode === 'alchemist'
      ? 'Karışım Damlat'
      : activeTool === 'odor'
      ? `${getOdorantById(selectedOdorId).name} Damlat`
      : activeTool === 'sugar'
      ? 'Şeker Damlat'
      : activeTool === 'bitter'
      ? 'Acı Tat Damlat'
      : activeTool === 'shadow'
      ? 'Gölge Düşür'
      : 'Antene Dokun';

  const modeTabs: Array<{ id: AppMode; label: string; icon: React.ReactNode }> = [
    { id: 'lab', label: 'Sinek', icon: <Sparkles size={15} /> },
    { id: 'hacker', label: 'Görevler', icon: <Cpu size={15} /> },
    { id: 'alchemist', label: 'Simyacı', icon: <FlaskConical size={15} /> },
    { id: 'synth', label: 'Beyin Sesi', icon: <Music2 size={15} /> },
  ];

  return (
    <div className="app-shell">
      {/* Üst Çubuk */}
      <header className="top-bar">
        <div className="brand">
          <img src="/icon-sinek.png" alt="Sinek" className="brand-icon" />
          <div>
            <div className="brand-title">
              Sinek
              <span className="pill pill-cyan mono" style={{ fontSize: 9, padding: '2px 6px' }}>
                v{APP_VERSION}
              </span>
            </div>
            <div className="brand-sub">Meyve Sineği Beyin Simülatörü</div>
          </div>
        </div>

        {/* Masaüstü Sekmeleri */}
        <nav className="desktop-mode-nav">
          {modeTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn ${mode === t.id ? 'btn-active' : ''}`}
              onClick={() => handleSwitchMode(t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            title={theme === 'dark' ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
            aria-label="Tema Değiştir"
          >
            {theme === 'dark' ? <Sun size={14} color="#fbbf24" /> : <Moon size={14} color="#0284c7" />}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Devam Et' : 'Duraklat'}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setDataModalOpen(true)}
            title="Bilimsel Veri Paketi ve Lisans"
          >
            <Database size={13} color="var(--cyan)" />
          </button>
        </div>
      </header>

      {toast && <div className="toast-banner">{toast}</div>}

      {loading ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
          <Activity size={28} color="var(--cyan)" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 14, fontWeight: 700 }}>Sinek Beyni Yükleniyor...</div>
        </div>
      ) : (
        <main className="workspace-grid">
          <section className="stage-column">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div className="seg-bar">
                <button
                  type="button"
                  className={`seg-btn ${layout === 'split' ? 'active' : ''}`}
                  onClick={() => setLayout('split')}
                >
                  <LayoutGrid size={12} /> Çift Ekran
                </button>
                <button
                  type="button"
                  className={`seg-btn ${layout === 'terrarium' ? 'active' : ''}`}
                  onClick={() => setLayout('terrarium')}
                >
                  Petri Kabı
                </button>
                <button
                  type="button"
                  className={`seg-btn ${layout === 'xray' ? 'active' : ''}`}
                  onClick={() => setLayout('xray')}
                >
                  3D Beyin
                </button>
              </div>

              <span className="pill pill-cyan mono" style={{ fontSize: 10 }}>
                {brainRef.current?.pack.neuronCount ?? 0} N • {brainRef.current?.pack.synapseCount ?? 0} S
              </span>
            </div>

            <div className={`viewport-grid ${layout === 'split' ? 'split' : ''}`}>
              {(layout === 'split' || layout === 'terrarium') && (
                <TerrariumCanvas
                  worldRef={worldRef}
                  stage={stage}
                  theme={theme}
                  goal={goalZone}
                  activeToolLabel={activeToolLabel}
                  onDishTap={handleDishTap}
                />
              )}
              {(layout === 'split' || layout === 'xray') && (
                <BrainXRay3D
                  brainRef={brainRef}
                  packVersion={packVersion}
                  theme={theme}
                  onPulseRegion={handlePulseRegion}
                />
              )}
            </div>

            <LiveTelemetryHUD
              telemetry={telemetry}
              energy={flyMeta.energy}
              xp={flyMeta.xp}
              theme={theme}
            />
          </section>

          <section className="control-column">
            {mode === 'lab' && (
              <LabModePanel
                stage={stage}
                onChangeStage={handleChangeStage}
                activeTool={activeTool}
                onSelectTool={setActiveTool}
                selectedOdorId={selectedOdorId}
                onSelectOdor={setSelectedOdorId}
                activeGeneId={activeGeneId}
                onSelectGene={handleSelectGene}
                lastSensedOdorName={flyMeta.lastOdor ? getOdorantById(flyMeta.lastOdor).name : null}
                onDopamineReward={() => handleDopamine(1.0)}
                onDopaminePunish={() => handleDopamine(-1.0)}
                onResetMemory={() => {
                  brainRef.current?.resetMemory();
                  showToast('Hafıza merkezi sıfırlandı');
                }}
                onTriggerShadowCenter={handleTriggerShadowCenter}
                onClearDish={() => {
                  worldRef.current.plumes = [];
                  worldRef.current.droplets = [];
                  showToast('Petri kabı temizlendi');
                }}
              />
            )}

            {mode === 'hacker' && (
              <HackerModePanel
                activeMission={activeMission}
                completedIds={completedMissions}
                missionProgressText={missionProgressText}
                missionWon={missionWon}
                opto={optoState}
                activeGeneId={activeGeneId}
                onSelectMission={loadMission}
                onRestartMission={() => loadMission(activeMission)}
                onSetRegionOpto={(reg, st) => {
                  brainRef.current?.setRegionOpto(reg, st);
                  if (brainRef.current) setOptoState({ ...brainRef.current.opto });
                }}
                onUpdateOpto={(partial) => {
                  brainRef.current?.setOpto(partial);
                  if (brainRef.current) setOptoState({ ...brainRef.current.opto });
                }}
                onSelectGene={handleSelectGene}
                onTriggerShadow={handleTriggerShadowCenter}
                onDopamineReward={() => handleDopamine(1.0)}
              />
            )}

            {mode === 'alchemist' && (
              <AlchemistModePanel
                mixWeights={mixWeights}
                onChangeMix={(id, w) => setMixWeights((prev) => ({ ...prev, [id]: w }))}
                windAngleDeg={windAngleDeg}
                windStrength={windStrength}
                onChangeWind={(ang, str) => {
                  setWindAngleDeg(ang);
                  setWindStrength(str);
                  worldRef.current.windAngleRad = (ang * Math.PI) / 180;
                  worldRef.current.windStrength = str;
                }}
                onReleaseMixture={handleReleaseAlchemistMix}
                onStartMazeChallenge={handleStartAlchemistMaze}
              />
            )}

            {mode === 'synth' && (
              <NeuroSynthPanel
                synthEnabled={synthEnabled}
                scale={synthScale}
                volume={synthVol}
                waveform={waveform}
                onToggleSynth={() => {
                  const next = synthRef.current.toggle();
                  setSynthEnabled(next);
                  showToast(next ? '🎵 Beyin Sesi başlatıldı!' : 'Beyin Sesi kapatıldı');
                }}
                onChangeScale={(sc) => {
                  setSynthScale(sc);
                  synthRef.current.setScale(sc);
                }}
                onChangeVolume={(vol) => {
                  setSynthVol(vol);
                  synthRef.current.setVolume(vol);
                }}
                onRunExperiment={handleRunMiniExperiment}
              />
            )}
          </section>
        </main>
      )}

      {/* Mobil Alt Gezinme Çubuğu */}
      <nav className="mobile-bottom-nav">
        {modeTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-item ${mode === t.id ? 'active' : ''}`}
            onClick={() => handleSwitchMode(t.id)}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <DataPackModal
        open={dataModalOpen}
        currentPack={brainRef.current?.pack ?? null}
        appVersion={APP_VERSION}
        onClose={() => setDataModalOpen(false)}
        onLoadCustomPack={(pack) => {
          packsCacheRef.current[pack.stage] = pack;
          setStage(pack.stage);
          activatePack(pack, activeGeneId);
          showToast(`Özel beyin paketi yüklendi: ${pack.neuronCount} nöron!`);
        }}
      />
    </div>
  );
}

export default App;
