import type {
  BrainTelemetry,
  FlyEntity,
  HazardZone,
  OdorPlume,
  TasteDroplet,
} from '../types/brain';
import type { LifBrainEngine, SensoryDrive } from './LifBrainEngine';

export interface TerrariumWorld {
  fly: FlyEntity;
  plumes: OdorPlume[];
  droplets: TasteDroplet[];
  hazards: HazardZone[];
  windAngleRad: number;
  windStrength: number; // 0..1
  antennaTouch: number;
  customGlomeruli: Record<string, number> | null;
}

export function createInitialFly(x = 0.5, y = 0.5): FlyEntity {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 4,
    speed: 0,
    energy: 86,
    xp: 0,
    state: 'exploring',
    wingPhase: 0,
    legPhase: 0,
    proboscisExt: 0,
    groomTimer: 0,
    escapeTimer: 0,
    lastSensedOdor: null,
    lastOdorStrength: 0,
    shadowLoom: 0,
    shadowX: 0.5,
    shadowY: 0.5,
    trail: [],
  };
}

function samplePlumesAt(
  px: number,
  py: number,
  plumes: OdorPlume[],
  windAngle: number,
  windStrength: number
): { bestOdorId: string | null; bestStrength: number; totalByOdor: Record<string, number> } {
  let bestOdorId: string | null = null;
  let bestStrength = 0;
  const totalByOdor: Record<string, number> = {};

  const wx = Math.cos(windAngle) * windStrength * 0.14;
  const wy = Math.sin(windAngle) * windStrength * 0.14;

  for (const plume of plumes) {
    // Wind shifts effective scent cloud downwind
    const cx = plume.x + wx;
    const cy = plume.y + wy;
    const dx = px - cx;
    const dy = py - cy;
    const distSq = dx * dx + dy * dy;
    const sigma = Math.max(0.06, plume.radius * 0.72);
    const val = plume.intensity * Math.exp(-distSq / (2 * sigma * sigma));
    if (val > 0.015) {
      totalByOdor[plume.odorId] = Math.min(1, (totalByOdor[plume.odorId] ?? 0) + val);
      if (totalByOdor[plume.odorId] > bestStrength) {
        bestStrength = totalByOdor[plume.odorId];
        bestOdorId = plume.odorId;
      }
    }
  }

  return { bestOdorId, bestStrength, totalByOdor };
}

/**
 * Samples the terrarium environment with bilateral antennae, taste, and visual looming sensors.
 */
export function computeSensoryDrive(world: TerrariumWorld): {
  sensory: SensoryDrive;
  chemotaxisTurn: number;
  repulseX: number;
  repulseY: number;
  onSugar: TasteDroplet | null;
  onBitter: TasteDroplet | null;
} {
  const { fly, plumes, droplets, windAngleRad, windStrength } = world;
  const antDist = 0.032;
  const antSpread = 0.55;

  const leftX = fly.x + Math.cos(fly.angle - antSpread) * antDist;
  const leftY = fly.y + Math.sin(fly.angle - antSpread) * antDist;
  const rightX = fly.x + Math.cos(fly.angle + antSpread) * antDist;
  const rightY = fly.y + Math.sin(fly.angle + antSpread) * antDist;

  const leftSample = samplePlumesAt(leftX, leftY, plumes, windAngleRad, windStrength);
  const rightSample = samplePlumesAt(rightX, rightY, plumes, windAngleRad, windStrength);

  const bestOdorId =
    leftSample.bestStrength >= rightSample.bestStrength
      ? leftSample.bestOdorId
      : rightSample.bestOdorId;

  const leftStr = bestOdorId ? leftSample.totalByOdor[bestOdorId] ?? 0 : 0;
  const rightStr = bestOdorId ? rightSample.totalByOdor[bestOdorId] ?? 0 : 0;

  // Taste droplets under tarsi / proboscis
  let sugarTaste = 0;
  let bitterTaste = 0;
  let onSugar: TasteDroplet | null = null;
  let onBitter: TasteDroplet | null = null;

  for (const drop of droplets) {
    const d = Math.hypot(fly.x - drop.x, fly.y - drop.y);
    if (d < 0.055 && drop.amount > 0.05) {
      if (drop.kind === 'sugar') {
        sugarTaste = Math.max(sugarTaste, 0.95);
        onSugar = drop;
      } else {
        bitterTaste = Math.max(bitterTaste, 0.95);
        onBitter = drop;
      }
    }
  }

  // Compute gentle net scent gradient vector across all plumes for bilateral guidance
  const chemotaxisTurn = rightStr - leftStr;

  // Looming shadow decay
  const shadowLoom = fly.shadowLoom;

  return {
    sensory: {
      odorId: bestOdorId,
      leftOdorStrength: leftStr,
      rightOdorStrength: rightStr,
      customGlomeruli: world.customGlomeruli,
      sugarTaste,
      bitterTaste,
      shadowLoom,
      headingRad: fly.angle,
      antennaTouch: world.antennaTouch,
    },
    chemotaxisTurn,
    repulseX: fly.x - fly.shadowX,
    repulseY: fly.y - fly.shadowY,
    onSugar,
    onBitter,
  };
}

/**
 * Integrates one physics frame of the fruit fly using real-time LIF brain motor readouts.
 */
export function stepFlyWorld(
  world: TerrariumWorld,
  brain: LifBrainEngine,
  telemetry: BrainTelemetry,
  dtSec: number,
  chemotaxisTurn: number,
  onSugar: TasteDroplet | null,
  onBitter: TasteDroplet | null
) {
  const { fly } = world;
  const motor = telemetry.motorSignals;

  // Decay transient stimuli
  fly.shadowLoom = Math.max(0, fly.shadowLoom - dtSec * 1.1);
  world.antennaTouch = Math.max(0, world.antennaTouch - dtSec * 1.5);

  // Decay plumes slowly so petri dish stays lively and clean
  for (let i = world.plumes.length - 1; i >= 0; i--) {
    world.plumes[i].intensity = Math.max(0, world.plumes[i].intensity - dtSec * 0.012);
    if (world.plumes[i].intensity <= 0.04) {
      world.plumes.splice(i, 1);
    }
  }

  // Check odor presence & learned + innate valence
  const centerSample = samplePlumesAt(
    fly.x,
    fly.y,
    world.plumes,
    world.windAngleRad,
    world.windStrength
  );
  fly.lastSensedOdor = centerSample.bestOdorId;
  fly.lastOdorStrength = centerSample.bestStrength;

  const valence = centerSample.bestOdorId
    ? brain.getEffectiveOdorValence(centerSample.bestOdorId)
    : 0;

  // Decide behavioral state from descending neuron firing rates
  const gfRate = telemetry.regionRates.GF ?? 0;
  const escapeSignal = motor.escape + (gfRate > 120 ? 0.45 : 0);

  if (escapeSignal > 0.42 || fly.escapeTimer > 0) {
    if (escapeSignal > 0.42) {
      fly.escapeTimer = Math.max(fly.escapeTimer, 0.45);
    }
    fly.escapeTimer = Math.max(0, fly.escapeTimer - dtSec);
    fly.state = 'escaping';
  } else if ((onSugar || motor.feed > 0.34) && !onBitter) {
    fly.state = 'feeding';
    if (onSugar) {
      onSugar.amount = Math.max(0, onSugar.amount - dtSec * 0.14);
      fly.energy = Math.min(100, fly.energy + dtSec * 14);
      fly.xp = Math.min(100, fly.xp + dtSec * 8);
    }
  } else if (
    (motor.groom > 0.24 && brain.opto.octopamineGain < 1.15) ||
    fly.groomTimer > 0
  ) {
    if (motor.groom > 0.24) {
      fly.groomTimer = Math.max(fly.groomTimer, 0.6);
    }
    fly.groomTimer = Math.max(0, fly.groomTimer - dtSec);
    fly.state = 'grooming';
  } else if (centerSample.bestStrength > 0.12 && valence > 0.15) {
    fly.state = 'foraging';
  } else if (motor.forward > 0.08) {
    fly.state = 'exploring';
  } else {
    fly.state = 'idle';
  }

  // Clean depleted droplets
  for (let i = world.droplets.length - 1; i >= 0; i--) {
    if (world.droplets[i].amount <= 0.05) {
      world.droplets.splice(i, 1);
    }
  }

  // Steering & speed from neural signals + stereo chemotaxis
  let turnRate = (motor.turnRight - motor.turnLeft) * 3.4;

  // Add stereo olfactory gradient steering scaled by ACh & olfactory gain
  const olfScale = brain.getGene().modifiers.olfactoryGain * brain.opto.achGain;
  if (centerSample.bestOdorId && centerSample.bestStrength > 0.04) {
    // Also steer gently toward/away from strongest plume center using bilateral difference
    const sign = valence >= 0 ? 1 : -1.35;
    turnRate += chemotaxisTurn * 22.0 * sign * olfScale;

    // Subtle odor plume vector cue (represents temporal derivative dC/dt across steps)
    let bestPlume: OdorPlume | null = null;
    let bestVal = 0;
    for (const p of world.plumes) {
      if (p.odorId !== centerSample.bestOdorId) continue;
      const d = Math.hypot(fly.x - p.x, fly.y - p.y);
      const score = p.intensity / (0.1 + d);
      if (score > bestVal) {
        bestVal = score;
        bestPlume = p;
      }
    }
    if (bestPlume) {
      const targetAngle = Math.atan2(bestPlume.y - fly.y, bestPlume.x - fly.x);
      let deltaA = targetAngle - fly.angle;
      while (deltaA > Math.PI) deltaA -= Math.PI * 2;
      while (deltaA < -Math.PI) deltaA += Math.PI * 2;
      turnRate += deltaA * sign * 2.1 * Math.min(1, centerSample.bestStrength * 2.2) * olfScale;
    }
  } else {
    // Natural Lévy-flight exploratory meandering
    turnRate += (Math.random() - 0.5) * 2.6;
  }

  let targetSpeed = 0.055 + motor.forward * 0.16;

  if (fly.state === 'escaping') {
    // Dart away from shadow or aversive source!
    const awayAngle = Math.atan2(fly.y - fly.shadowY, fly.x - fly.shadowX);
    let deltaA = awayAngle - fly.angle;
    while (deltaA > Math.PI) deltaA -= Math.PI * 2;
    while (deltaA < -Math.PI) deltaA += Math.PI * 2;
    turnRate = deltaA * 7.5 + (Math.random() - 0.5) * 2.0;
    targetSpeed = 0.34;
    fly.xp = Math.min(100, fly.xp + dtSec * 4);
  } else if (fly.state === 'feeding') {
    targetSpeed = 0.012;
    turnRate *= 0.25;
  } else if (fly.state === 'grooming') {
    targetSpeed = 0.008;
    turnRate *= 0.2;
    fly.xp = Math.min(100, fly.xp + dtSec * 3);
  } else if (fly.state === 'idle') {
    targetSpeed = 0.018;
    turnRate *= 0.4;
  }

  // Hazard slowdown (spiderweb)
  for (const hz of world.hazards) {
    const d = Math.hypot(fly.x - hz.x, fly.y - hz.y);
    if (d < hz.radius) {
      targetSpeed *= 0.28;
      fly.energy = Math.max(5, fly.energy - dtSec * 8);
    }
  }

  fly.angle += turnRate * dtSec;
  fly.speed = fly.speed * 0.8 + targetSpeed * 0.2;
  fly.vx = Math.cos(fly.angle) * fly.speed;
  fly.vy = Math.sin(fly.angle) * fly.speed;

  // Apply slight wind drift
  const windPush = world.windStrength * 0.025;
  fly.x += (fly.vx + Math.cos(world.windAngleRad) * windPush) * dtSec;
  fly.y += (fly.vy + Math.sin(world.windAngleRad) * windPush) * dtSec;

  // Keep inside circular Petri dish (center 0.5, 0.5, radius 0.44)
  const dx = fly.x - 0.5;
  const dy = fly.y - 0.5;
  const dist = Math.hypot(dx, dy);
  const maxR = 0.43;
  if (dist > maxR) {
    const nx = dx / dist;
    const ny = dy / dist;
    fly.x = 0.5 + nx * maxR;
    fly.y = 0.5 + ny * maxR;
    // Reflect gently inward
    const inwardAngle = Math.atan2(-ny, -nx);
    fly.angle = inwardAngle + (Math.random() - 0.5) * 0.7;
  }

  // Articulated animations
  const wingSpeed = fly.state === 'escaping' ? 75 : fly.state === 'foraging' ? 32 : 12;
  fly.wingPhase += dtSec * wingSpeed;
  fly.legPhase += dtSec * (fly.state === 'grooming' ? 24 : fly.speed * 130);
  fly.proboscisExt =
    fly.state === 'feeding'
      ? Math.min(1, fly.proboscisExt + dtSec * 5)
      : Math.max(0, fly.proboscisExt - dtSec * 4);

  // Energy metabolism
  fly.energy = Math.max(10, fly.energy - dtSec * (fly.state === 'escaping' ? 2.5 : 0.35));

  // Trail breadcrumb
  if (
    fly.trail.length === 0 ||
    Math.hypot(
      fly.x - fly.trail[fly.trail.length - 1].x,
      fly.y - fly.trail[fly.trail.length - 1].y
    ) > 0.012
  ) {
    fly.trail.push({ x: fly.x, y: fly.y });
    if (fly.trail.length > 48) fly.trail.shift();
  }
}
