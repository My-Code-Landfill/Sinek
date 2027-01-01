import type {
  BrainPackCSR,
  BrainRegionId,
  BrainTelemetry,
  GeneModifier,
  Neurotransmitter,
  OptogeneticState,
} from '../types/brain';
import { DOOR_ODORANTS, getOdorantById } from '../data/doorOdors';
import { getGeneById } from '../data/genetics';

export const ALL_REGIONS: BrainRegionId[] = [
  'ORN',
  'AL',
  'GNG',
  'OL',
  'MB',
  'MBON',
  'DAN',
  'LH',
  'CX',
  'GF',
  'DN',
];

export interface SensoryDrive {
  /** Active odorant ID and intensity (0..1) on left & right antennae */
  odorId: string | null;
  leftOdorStrength: number;
  rightOdorStrength: number;
  /** Custom glomerulus activation vector (used in Alchemist mixer) */
  customGlomeruli?: Record<string, number> | null;
  /** Taste intensity (0..1) */
  sugarTaste: number;
  bitterTaste: number;
  /** Visual looming threat (0..1) */
  shadowLoom: number;
  /** Current body heading in radians (feeds Central Complex compass) */
  headingRad: number;
  /** Antenna touch / dust irritation (0..1) */
  antennaTouch: number;
}

export class LifBrainEngine {
  public pack: BrainPackCSR;
  public v: Float32Array;
  public ref: Float32Array;
  public synIn: Float32Array;
  public nextSynIn: Float32Array;
  public spiked: Uint8Array;
  public spikeGlow: Float32Array; // 0..1 smooth decay for 3D bioluminescent rendering

  private rowPtr: Int32Array;
  private colIdx: Int32Array;
  private baseWeights: Float32Array;
  private liveWeights: Float32Array;
  private neuronNt: Neurotransmitter[];
  private neuronRegion: BrainRegionId[];
  private neuronSubtype: string[];
  private neuronHemi: Array<'L' | 'R'>;

  private simTimeMs = 0;
  private gene: GeneModifier = getGeneById('wt');
  public opto: OptogeneticState = {
    regionControl: {},
    achGain: 1.0,
    gabaGain: 1.0,
    dopamineBurst: 0.0,
    octopamineGain: 1.0,
  };

  // Associative memory (odorId -> learned valence delta in [-1, +1])
  private learnedValence: Record<string, number> = {};
  private regionRateEMA: Record<BrainRegionId, number>;
  private motorEMA = {
    forward: 0,
    turnLeft: 0,
    turnRight: 0,
    escape: 0,
    groom: 0,
    feed: 0,
  };
  private recentEdges: Array<{ pre: number; post: number; nt: Neurotransmitter; age: number }> = [];
  private rasterBins: number[] = new Array(24).fill(0);
  private totalRateEMA = 0;
  private compassAngle = 0;

  constructor(pack: BrainPackCSR) {
    this.pack = pack;
    const n = pack.neuronCount;
    this.v = new Float32Array(n).fill(pack.lifParams.vRest);
    this.ref = new Float32Array(n);
    this.synIn = new Float32Array(n);
    this.nextSynIn = new Float32Array(n);
    this.spiked = new Uint8Array(n);
    this.spikeGlow = new Float32Array(n);

    this.rowPtr = new Int32Array(pack.csr.rowPtr);
    this.colIdx = new Int32Array(pack.csr.colIdx);
    this.baseWeights = new Float32Array(pack.csr.weights);
    this.liveWeights = new Float32Array(pack.csr.weights);

    this.neuronNt = pack.neurons.map((neu) => neu.nt);
    this.neuronRegion = pack.neurons.map((neu) => neu.region);
    this.neuronSubtype = pack.neurons.map((neu) => neu.subtype);
    this.neuronHemi = pack.neurons.map((neu) => neu.hemi);

    this.regionRateEMA = Object.fromEntries(ALL_REGIONS.map((r) => [r, 0])) as Record<
      BrainRegionId,
      number
    >;
    for (const o of DOOR_ODORANTS) {
      this.learnedValence[o.id] = 0;
    }
  }

  public setGene(geneId: string) {
    this.gene = getGeneById(geneId);
  }

  public getGene(): GeneModifier {
    return this.gene;
  }

  public setOpto(partial: Partial<OptogeneticState>) {
    this.opto = {
      ...this.opto,
      ...partial,
      regionControl: partial.regionControl
        ? { ...this.opto.regionControl, ...partial.regionControl }
        : this.opto.regionControl,
    };
  }

  public resetOpto() {
    this.opto = {
      regionControl: {},
      achGain: 1.0,
      gabaGain: 1.0,
      dopamineBurst: 0.0,
      octopamineGain: 1.0,
    };
  }

  public setRegionOpto(region: BrainRegionId, state: -1 | 0 | 1) {
    this.opto = {
      ...this.opto,
      regionControl: { ...this.opto.regionControl, [region]: state },
    };
  }

  public triggerDopamineBurst(amount: number, activeOdorId: string | null) {
    this.opto.dopamineBurst = Math.max(-1, Math.min(1, amount));
    if (activeOdorId) {
      const lr = 0.24 * this.gene.modifiers.plasticityScale;
      const prev = this.learnedValence[activeOdorId] ?? 0;
      this.learnedValence[activeOdorId] = Math.max(-1, Math.min(1, prev + amount * lr));
      this.applyMushroomBodyPlasticity(amount * lr);
    }
  }

  public getEffectiveOdorValence(odorId: string): number {
    const base = getOdorantById(odorId).innateValence;
    const learned = this.learnedValence[odorId] ?? 0;
    return Math.max(-1, Math.min(1, base + learned * 1.35));
  }

  public resetMemory() {
    for (const o of DOOR_ODORANTS) {
      this.learnedValence[o.id] = 0;
    }
    this.liveWeights.set(this.baseWeights);
  }

  private applyMushroomBodyPlasticity(delta: number) {
    const n = this.pack.neuronCount;
    for (let i = 0; i < n; i++) {
      if (this.neuronRegion[i] !== 'MB') continue;
      if (this.spikeGlow[i] < 0.12) continue;
      const start = this.rowPtr[i];
      const end = this.rowPtr[i + 1];
      for (let e = start; e < end; e++) {
        const post = this.colIdx[e];
        if (this.neuronRegion[post] !== 'MBON') continue;
        const isApproach = this.neuronSubtype[post] === 'mbon_approach';
        const direction = isApproach ? delta : -delta;
        const updated = this.liveWeights[e] + direction * 0.35;
        this.liveWeights[e] = Math.max(-3.0, Math.min(3.5, updated));
      }
    }
  }

  /**
   * Advances the LIF spiking neural network by `subSteps` milliseconds (default 4 ms per animation frame).
   */
  public step(sensory: SensoryDrive, subSteps = 4): BrainTelemetry {
    const n = this.pack.neuronCount;
    const p = this.pack.lifParams;
    const mod = this.gene.modifiers;
    const tau = Math.max(4, p.tauM * mod.tauMScale);
    const decay = Math.exp(-p.dtMs / tau);
    const vThresh = p.vThresh + mod.threshOffset;
    const vRest = p.vRest;
    const vReset = p.vReset;

    // Resolve DoOR glomerulus response map for current odor
    let glomMap: Record<string, number> | null = sensory.customGlomeruli ?? null;
    if (!glomMap && sensory.odorId) {
      glomMap = getOdorantById(sensory.odorId).responses;
    }

    const avgOdor = (sensory.leftOdorStrength + sensory.rightOdorStrength) * 0.5;
    const odorValence = sensory.odorId ? this.getEffectiveOdorValence(sensory.odorId) : 0;

    // Age existing visual spike arcs
    for (let k = this.recentEdges.length - 1; k >= 0; k--) {
      this.recentEdges[k].age += 1;
      if (this.recentEdges[k].age > 14) {
        this.recentEdges.splice(k, 1);
      }
    }

    // Decay dopamine burst smoothly
    if (Math.abs(this.opto.dopamineBurst) > 0.005) {
      if (sensory.odorId && avgOdor > 0.15) {
        const lr = 0.004 * mod.plasticityScale * avgOdor;
        const prev = this.learnedValence[sensory.odorId] ?? 0;
        this.learnedValence[sensory.odorId] = Math.max(
          -1,
          Math.min(1, prev + this.opto.dopamineBurst * lr)
        );
      }
      this.opto.dopamineBurst *= 0.94;
    } else {
      this.opto.dopamineBurst = 0;
    }

    // Passive sugar/bitter dopamine associative conditioning
    if (sensory.odorId && avgOdor > 0.2 && (sensory.sugarTaste > 0.2 || sensory.bitterTaste > 0.2)) {
      const reward = sensory.sugarTaste - sensory.bitterTaste;
      const lr = 0.012 * mod.plasticityScale;
      const prev = this.learnedValence[sensory.odorId] ?? 0;
      this.learnedValence[sensory.odorId] = Math.max(-1, Math.min(1, prev + reward * lr));
      this.applyMushroomBodyPlasticity(reward * lr);
    }

    const regionSpikes: Record<BrainRegionId, number> = Object.fromEntries(
      ALL_REGIONS.map((r) => [r, 0])
    ) as Record<BrainRegionId, number>;

    let totalSpikes = 0;
    let mForward = 0;
    let mTurnL = 0;
    let mTurnR = 0;
    let mEscape = 0;
    let mGroom = 0;
    let mFeed = 0;

    // Bin activity for raster HUD
    this.rasterBins.fill(0);
    const binSize = Math.max(1, Math.ceil(n / 24));

    // Precompute CX compass target column
    this.compassAngle = sensory.headingRad;
    const normHeading = ((sensory.headingRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    // Count CX neurons once per call (lightweight)
    let cxTotal = 0;
    let cxCursor = 0;
    for (let i = 0; i < n; i++) {
      if (this.neuronRegion[i] === 'CX') cxTotal++;
    }

    for (let s = 0; s < subSteps; s++) {
      this.simTimeMs += p.dtMs;
      this.nextSynIn.fill(0);
      cxCursor = 0;

      for (let i = 0; i < n; i++) {
        this.spiked[i] = 0;
        this.spikeGlow[i] *= 0.88;

        if (this.ref[i] > 0) {
          this.ref[i] -= p.dtMs;
          this.v[i] = vReset;
          continue;
        }

        const reg = this.neuronRegion[i];
        const sub = this.neuronSubtype[i];
        const hemi = this.neuronHemi[i];
        const optoCtrl = this.opto.regionControl[reg] ?? 0;

        // Spontaneous biological background current
        let ext = (Math.random() - 0.42) * 0.65 * mod.spontaneousNoise * this.opto.octopamineGain;

        // Optogenetic Chrimson (+) or GtACR1 (-)
        if (optoCtrl === 1) ext += 3.1;
        else if (optoCtrl === -1) ext -= 6.5;

        // Sensory current injection per anatomical region
        if (reg === 'ORN' && glomMap && avgOdor > 0.01) {
          const glomResp = glomMap[sub] ?? 0.05;
          const sideStrength = hemi === 'L' ? sensory.leftOdorStrength : sensory.rightOdorStrength;
          ext += glomResp * sideStrength * 3.8 * mod.olfactoryGain;
        } else if (reg === 'ORN' && sensory.antennaTouch > 0.05) {
          ext += sensory.antennaTouch * 2.9;
        } else if (reg === 'GNG') {
          if (sub === 'sugar_gr5a' && sensory.sugarTaste > 0.01) {
            ext += sensory.sugarTaste * 3.9;
          } else if (sub === 'bitter_gr66a' && sensory.bitterTaste > 0.01) {
            ext += sensory.bitterTaste * 3.9;
          }
        } else if (reg === 'OL' && sensory.shadowLoom > 0.02) {
          ext += sensory.shadowLoom * 4.2;
        } else if (reg === 'DAN') {
          if (sub === 'dan_pam_reward' && this.opto.dopamineBurst > 0.05) {
            ext += this.opto.dopamineBurst * 3.6;
          } else if (sub === 'dan_ppl1_punish' && this.opto.dopamineBurst < -0.05) {
            ext += Math.abs(this.opto.dopamineBurst) * 3.6;
          }
        } else if (reg === 'CX' && cxTotal > 0) {
          // Ring attractor bump aligned with body heading
          const colAngle = (cxCursor / cxTotal) * Math.PI * 2;
          const diff = Math.cos(colAngle - normHeading);
          if (diff > 0.55) {
            ext += (diff - 0.55) * 4.2;
          }
          cxCursor++;
        } else if (reg === 'LH' && avgOdor > 0.08) {
          // Innate valence modulation in Lateral Horn
          if (sub === 'lh_approach' && odorValence > 0) ext += odorValence * avgOdor * 1.4;
          if (sub === 'lh_avoid' && odorValence < 0) ext += Math.abs(odorValence) * avgOdor * 1.6;
        } else if (reg === 'MBON' && avgOdor > 0.08 && sensory.odorId) {
          const learned = this.learnedValence[sensory.odorId] ?? 0;
          if (sub === 'mbon_approach' && learned > 0) ext += learned * avgOdor * 2.2;
          if (sub === 'mbon_avoid' && learned < 0) ext += Math.abs(learned) * avgOdor * 2.2;
        }

        // LIF membrane potential update
        const nextV = vRest + (this.v[i] - vRest) * decay + this.synIn[i] + ext;
        this.v[i] = Math.max(-72, Math.min(-38, nextV));

        if (this.v[i] >= vThresh) {
          this.v[i] = vReset;
          this.ref[i] = p.tRef;
          this.spiked[i] = 1;
          this.spikeGlow[i] = 1.0;

          totalSpikes++;
          regionSpikes[reg]++;
          const bin = Math.min(23, Math.floor(i / binSize));
          this.rasterBins[bin] = Math.min(1, this.rasterBins[bin] + 0.35);

          // Motor readout from Descending Neurons (DN)
          if (reg === 'DN') {
            if (sub === 'dn_forward') mForward++;
            else if (sub === 'dn_turn_left') mTurnL++;
            else if (sub === 'dn_turn_right') mTurnR++;
            else if (sub === 'dn_escape') mEscape++;
            else if (sub === 'dn_groom') mGroom++;
            else if (sub === 'dn_feed') mFeed++;
          }

          // Sparse CSR synaptic spike propagation
          const nt = this.neuronNt[i];
          const ntGain =
            nt === 'GABA' || nt === 'Glut'
              ? this.opto.gabaGain
              : nt === 'ACh'
              ? this.opto.achGain
              : 1.0;

          const start = this.rowPtr[i];
          const end = this.rowPtr[i + 1];
          for (let e = start; e < end; e++) {
            const post = this.colIdx[e];
            this.nextSynIn[post] += this.liveWeights[e] * ntGain * 1.18;

            // Sample up to 32 live visual spike arcs for 3D X-Ray rendering
            if (this.recentEdges.length < 38 && Math.random() < 0.08) {
              this.recentEdges.push({ pre: i, post, nt, age: 0 });
            }
          }
        }
      }

      // Swap synaptic buffers
      const tmp = this.synIn;
      this.synIn = this.nextSynIn;
      this.nextSynIn = tmp;
    }

    // Smooth firing rates (Hz)
    const secWindow = (subSteps * p.dtMs) / 1000;
    const instantTotalHz = totalSpikes / Math.max(0.001, secWindow) / Math.max(1, n / 10);
    this.totalRateEMA = this.totalRateEMA * 0.85 + instantTotalHz * 0.15;

    for (const r of ALL_REGIONS) {
      const rate = regionSpikes[r] / Math.max(0.001, secWindow);
      this.regionRateEMA[r] = this.regionRateEMA[r] * 0.82 + rate * 0.18;
    }

    const mg = mod.motorGain * this.opto.octopamineGain;
    this.motorEMA.forward = this.motorEMA.forward * 0.8 + Math.min(1, mForward * 0.08 * mg) * 0.2;
    this.motorEMA.turnLeft = this.motorEMA.turnLeft * 0.8 + Math.min(1, mTurnL * 0.12 * mg) * 0.2;
    this.motorEMA.turnRight = this.motorEMA.turnRight * 0.8 + Math.min(1, mTurnR * 0.12 * mg) * 0.2;
    this.motorEMA.escape = this.motorEMA.escape * 0.72 + Math.min(1, mEscape * 0.12 * mg) * 0.28;
    this.motorEMA.groom = this.motorEMA.groom * 0.85 + Math.min(1, mGroom * 0.15) * 0.15;
    this.motorEMA.feed = this.motorEMA.feed * 0.8 + Math.min(1, mFeed * 0.14) * 0.2;

    return {
      simTimeMs: this.simTimeMs,
      totalSpikesPerSec: Math.round(this.totalRateEMA),
      regionRates: { ...this.regionRateEMA },
      recentSpikeEvents: this.recentEdges,
      compassAngleRad: this.compassAngle,
      motorSignals: { ...this.motorEMA },
      learnedValence: { ...this.learnedValence },
      spikeRasterRow: [...this.rasterBins],
    };
  }
}
