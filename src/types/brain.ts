export type BrainRegionId =
  | 'ORN'
  | 'AL'
  | 'GNG'
  | 'OL'
  | 'MB'
  | 'MBON'
  | 'DAN'
  | 'LH'
  | 'CX'
  | 'GF'
  | 'DN';

export type Neurotransmitter = 'ACh' | 'GABA' | 'Glut' | 'DA' | 'OA' | '5HT';

export type FlyStage = 'larva' | 'adult';

export type AppMode = 'lab' | 'hacker' | 'alchemist' | 'synth';

export interface NeuronMeta {
  id: number;
  region: BrainRegionId;
  subtype: string;
  nt: Neurotransmitter;
  hemi: 'L' | 'R';
  pos: [number, number, number];
}

export interface LifParams {
  vRest: number;
  vReset: number;
  vThresh: number;
  tauM: number;
  tRef: number;
  dtMs: number;
}

export interface BrainPackCSR {
  schema: string;
  stage: FlyStage;
  source: string;
  license: string;
  lifParams: LifParams;
  neuronCount: number;
  synapseCount: number;
  neurons: NeuronMeta[];
  csr: {
    rowPtr: number[];
    colIdx: number[];
    weights: number[];
  };
}

export interface GlomerulusInfo {
  id: string;
  receptor: string;
  valence: 'attractive' | 'aversive' | 'social' | 'neutral';
  role: string;
}

export interface OdorantProfile {
  id: string;
  name: string;
  chemical: string;
  cas: string;
  color: string;
  innateValence: number;
  description: string;
  responses: Record<string, number>;
}

export interface GeneModifier {
  id: string;
  geneName: string;
  displayName: string;
  pathway: string;
  summary: string;
  effectBadge: string;
  color: string;
  modifiers: {
    tauMScale: number;        // Membrane time constant multiplier
    threshOffset: number;     // mV shift on firing threshold
    plasticityScale: number;  // Mushroom body learning speed multiplier
    olfactoryGain: number;    // ORN sensitivity multiplier
    motorGain: number;        // Descending motor output multiplier
    spontaneousNoise: number; // Background spontaneous firing jitter
  };
}

export interface OptogeneticState {
  // Region -> -1 (GtACR1 green/blue silencing), 0 (off), +1 (Chrimson red activation)
  regionControl: Partial<Record<BrainRegionId, -1 | 0 | 1>>;
  // Neuromodulator sliders (0.2 .. 2.0, default 1.0)
  achGain: number;
  gabaGain: number;
  dopamineBurst: number; // -1 (PPL1 punishment) .. 0 .. +1 (PAM reward)
  octopamineGain: number; // Flight/arousal gain
}

export interface BrainTelemetry {
  simTimeMs: number;
  totalSpikesPerSec: number;
  regionRates: Record<BrainRegionId, number>;
  recentSpikeEvents: Array<{ pre: number; post: number; nt: Neurotransmitter; age: number }>;
  compassAngleRad: number;
  motorSignals: {
    forward: number;
    turnLeft: number;
    turnRight: number;
    escape: number;
    groom: number;
    feed: number;
  };
  learnedValence: Record<string, number>; // odorId -> learned delta (-1..+1)
  spikeRasterRow: number[]; // sampled 24-bin spike activity for HUD
}

export type FlyBehaviorState = 'idle' | 'exploring' | 'foraging' | 'feeding' | 'grooming' | 'escaping';

export interface OdorPlume {
  id: string;
  odorId: string;
  x: number; // normalized 0..1 inside Petri dish
  y: number;
  radius: number;
  intensity: number;
  color: string;
  label: string;
}

export interface TasteDroplet {
  id: string;
  kind: 'sugar' | 'bitter';
  x: number;
  y: number;
  amount: number;
}

export interface HazardZone {
  id: string;
  kind: 'spiderweb' | 'trap';
  x: number;
  y: number;
  radius: number;
  label: string;
}

export interface GoalZone {
  x: number;
  y: number;
  radius: number;
  label: string;
  odorId?: string;
}

export interface FlyEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  energy: number; // 0..100
  xp: number;     // Evolution XP towards Adult unlock
  state: FlyBehaviorState;
  wingPhase: number;
  legPhase: number;
  proboscisExt: number; // 0..1
  groomTimer: number;
  escapeTimer: number;
  lastSensedOdor: string | null;
  lastOdorStrength: number;
  shadowLoom: number; // 0..1 approaching shadow intensity
  shadowX: number;
  shadowY: number;
  trail: Array<{ x: number; y: number }>;
}

export interface HackerMission {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  difficulty: 'Kolay' | 'Orta' | 'Zor';
  briefing: string;
  scienceFact: string;
  stage: FlyStage;
  goalType: 'reach_goal' | 'survive_shadow' | 'train_odor' | 'trigger_groom' | 'calm_brain';
  targetOdorId?: string;
  setup: {
    flyStart: { x: number; y: number };
    goal?: GoalZone;
    hazards?: HazardZone[];
    plumes?: Array<{ odorId: string; x: number; y: number; intensity: number }>;
    droplets?: Array<{ kind: 'sugar' | 'bitter'; x: number; y: number }>;
    initialGene?: string;
    initialOpto?: Partial<OptogeneticState>;
  };
  hint: string;
}
