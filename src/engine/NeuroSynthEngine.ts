import type { BrainTelemetry } from '../types/brain';

export type SynthScaleId = 'pentatonic' | 'lydian' | 'ambient_minor' | 'bio_pulse';

const SCALES: Record<SynthScaleId, number[]> = {
  pentatonic: [220, 261.63, 293.66, 329.63, 392.0, 440, 523.25, 587.33, 659.25, 783.99],
  lydian: [196.0, 220.0, 246.94, 277.18, 293.66, 329.63, 369.99, 392.0, 440.0, 554.37],
  ambient_minor: [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 349.23, 440.0, 523.25],
  bio_pulse: [130.81, 164.81, 196.0, 246.94, 293.66, 392.0, 493.88, 587.33],
};

/**
 * NeuroSynth: Converts live Drosophila brain region firing rates and compass phase
 * into polyphonic ambient bioluminescent audio via the Web Audio API.
 */
export class NeuroSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private enabled = false;
  private volume = 0.45;
  private scale: SynthScaleId = 'pentatonic';
  private lastNoteTime = 0;
  private lastPadTime = 0;
  private lastBassTime = 0;
  private waveBuffer = new Uint8Array(64);

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getScale(): SynthScaleId {
    return this.scale;
  }

  public setScale(scale: SynthScaleId) {
    this.scale = scale;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume * 0.4 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public toggle(forceState?: boolean): boolean {
    const next = forceState ?? !this.enabled;
    if (next) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.enabled = true;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.4, this.ctx.currentTime, 0.08);
      }
    } else {
      this.enabled = false;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
    }
    return this.enabled;
  }

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.waveBuffer = new Uint8Array(this.analyser.frequencyBinCount);

    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    panValue = 0
  ) {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panValue)), now);
      env.connect(panner);
      panner.connect(this.masterGain);
    } else {
      env.connect(this.masterGain);
    }

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public updateFromBrain(telemetry: BrainTelemetry) {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now();
    const notes = SCALES[this.scale];
    const rates = telemetry.regionRates;

    // 1. Mushroom Body & Olfactory crystalline plucks
    const mbActivity = (rates.MB ?? 0) + (rates.AL ?? 0) * 0.8;
    const minGap = Math.max(110, 420 - mbActivity * 0.35);
    if (mbActivity > 35 && now - this.lastNoteTime > minGap) {
      this.lastNoteTime = now;
      const idx = Math.floor(Math.abs(Math.sin(telemetry.simTimeMs * 0.013) * notes.length)) % notes.length;
      const pan = Math.sin(telemetry.compassAngleRad) * 0.7;
      this.playTone(notes[idx], 0.42, 'sine', 0.22, pan);
      if ((rates.DAN ?? 0) > 60) {
        // Dopamine harmonic fifth shimmer
        this.playTone(notes[idx] * 1.5, 0.55, 'triangle', 0.14, -pan);
      }
    }

    // 2. Central Complex orbital ambient pad
    const cxRate = rates.CX ?? 0;
    if (cxRate > 25 && now - this.lastPadTime > 950) {
      this.lastPadTime = now;
      const baseIdx = Math.floor((((telemetry.compassAngleRad % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2)) * 4) % 4;
      this.playTone(notes[baseIdx] * 0.5, 1.4, 'sine', 0.16, Math.cos(telemetry.compassAngleRad) * 0.5);
    }

    // 3. Giant Fiber Escape sub-bass pulse
    const gfRate = rates.GF ?? 0;
    if (gfRate > 110 && now - this.lastBassTime > 380) {
      this.lastBassTime = now;
      this.playTone(65.41, 0.5, 'sawtooth', 0.24, 0);
    }
  }

  public getWaveform(): number[] {
    if (!this.analyser || !this.enabled) {
      return new Array(32).fill(0.5);
    }
    this.analyser.getByteTimeDomainData(this.waveBuffer);
    const out: number[] = [];
    const stride = Math.max(1, Math.floor(this.waveBuffer.length / 32));
    for (let i = 0; i < 32; i++) {
      out.push(this.waveBuffer[i * stride] / 255);
    }
    return out;
  }
}
