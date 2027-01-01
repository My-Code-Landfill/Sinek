import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { BrainRegionId } from '../types/brain';
import type { LifBrainEngine } from '../engine/LifBrainEngine';

interface BrainXRay3DProps {
  brainRef: React.MutableRefObject<LifBrainEngine | null>;
  packVersion: number;
  theme: 'dark' | 'light';
  onPulseRegion?: (region: BrainRegionId) => void;
}

const REGION_COLORS_DARK: Record<BrainRegionId, string> = {
  ORN: '#22d3ee',
  AL: '#06b6d4',
  GNG: '#a3e635',
  OL: '#fb7185',
  MB: '#c084fc',
  MBON: '#ec4899',
  DAN: '#fbbf24',
  LH: '#34d399',
  CX: '#38bdf8',
  GF: '#f43f5e',
  DN: '#4ade80',
};

const REGION_COLORS_LIGHT: Record<BrainRegionId, string> = {
  ORN: '#0891b2',
  AL: '#0e7490',
  GNG: '#4d7c0f',
  OL: '#e11d48',
  MB: '#7c3aed',
  MBON: '#db2777',
  DAN: '#d97706',
  LH: '#059669',
  CX: '#0284c7',
  GF: '#be123c',
  DN: '#15803d',
};

const QUICK_REGIONS: Array<{ id: BrainRegionId; label: string }> = [
  { id: 'ORN', label: 'Koku' },
  { id: 'MB', label: 'Hafıza' },
  { id: 'DAN', label: 'Dopamin' },
  { id: 'CX', label: 'Pusula' },
  { id: 'GF', label: 'Kaçış' },
  { id: 'DN', label: 'Motor' },
];

function createGlowTexture(isLight: boolean): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, isLight ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.68, isLight ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.2)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

export const BrainXRay3D: React.FC<BrainXRay3DProps> = ({
  brainRef,
  packVersion,
  theme,
  onPulseRegion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const autoSpinRef = useRef(true);
  autoSpinRef.current = autoSpin;

  const rotRef = useRef({ yaw: 0.25, pitch: 0.18, dragging: false, lastX: 0, lastY: 0 });
  const isLight = theme === 'light';
  const regionColors = isLight ? REGION_COLORS_LIGHT : REGION_COLORS_DARK;

  useEffect(() => {
    const container = mountRef.current;
    const engine = brainRef.current;
    if (!container || !engine) return;

    const width = Math.max(200, container.clientWidth);
    const height = Math.max(200, container.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.set(0, 0.1, 2.75);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const hullMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0x64748b : 0x1e3a5f,
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.18 : 0.16,
    });
    const centralHull = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 14), hullMat);
    centralHull.scale.set(1.08, 0.92, 0.72);
    rootGroup.add(centralHull);

    for (const side of [-1, 1]) {
      const opticHull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), hullMat);
      opticHull.position.set(side * 0.82, 0.05, 0.06);
      opticHull.scale.set(0.9, 1.15, 0.85);
      rootGroup.add(opticHull);
    }

    const neurons = engine.pack.neurons;
    const n = neurons.length;
    const positions = new Float32Array(n * 3);
    const baseColors = new Float32Array(n * 3);
    const liveColors = new Float32Array(n * 3);
    const tmpColor = new THREE.Color();
    const palette = isLight ? REGION_COLORS_LIGHT : REGION_COLORS_DARK;

    for (let i = 0; i < n; i++) {
      const [x, y, z] = neurons[i].pos;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      tmpColor.set(palette[neurons[i].region] ?? '#22d3ee');
      baseColors[i * 3] = tmpColor.r;
      baseColors[i * 3 + 1] = tmpColor.g;
      baseColors[i * 3 + 2] = tmpColor.b;
      liveColors[i * 3] = tmpColor.r * (isLight ? 0.75 : 0.45);
      liveColors[i * 3 + 1] = tmpColor.g * (isLight ? 0.75 : 0.45);
      liveColors[i * 3 + 2] = tmpColor.b * (isLight ? 0.75 : 0.45);
    }

    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const colorAttr = new THREE.BufferAttribute(liveColors, 3);
    pointsGeo.setAttribute('color', colorAttr);

    const glowTex = createGlowTexture(isLight);
    const pointsMat = new THREE.PointsMaterial({
      size: n > 500 ? 0.09 : 0.115,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const pointCloud = new THREE.Points(pointsGeo, pointsMat);
    rootGroup.add(pointCloud);

    const maxArcs = 40;
    const arcPositions = new Float32Array(maxArcs * 2 * 3);
    const arcColors = new Float32Array(maxArcs * 2 * 3);
    const arcGeo = new THREE.BufferGeometry();
    const arcPosAttr = new THREE.BufferAttribute(arcPositions, 3);
    const arcColAttr = new THREE.BufferAttribute(arcColors, 3);
    arcGeo.setAttribute('position', arcPosAttr);
    arcGeo.setAttribute('color', arcColAttr);

    const arcMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: isLight ? 0.55 : 0.72,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const arcLines = new THREE.LineSegments(arcGeo, arcMat);
    rootGroup.add(arcLines);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = Math.max(180, container.clientWidth);
      const nh = Math.max(180, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      const liveEngine = brainRef.current;
      if (liveEngine && liveEngine.pack.neuronCount === n) {
        const glow = liveEngine.spikeGlow;
        for (let i = 0; i < n; i++) {
          const g = glow[i];
          if (isLight) {
            const boost = 0.65 + g * 0.55;
            liveColors[i * 3] = Math.min(1, baseColors[i * 3] * boost + g * 0.25);
            liveColors[i * 3 + 1] = Math.min(1, baseColors[i * 3 + 1] * boost + g * 0.12);
            liveColors[i * 3 + 2] = Math.min(1, baseColors[i * 3 + 2] * boost + g * 0.2);
          } else {
            const boost = 0.34 + g * 1.15;
            liveColors[i * 3] = Math.min(1, baseColors[i * 3] * boost + g * 0.55);
            liveColors[i * 3 + 1] = Math.min(1, baseColors[i * 3 + 1] * boost + g * 0.55);
            liveColors[i * 3 + 2] = Math.min(1, baseColors[i * 3 + 2] * boost + g * 0.55);
          }
        }
        colorAttr.needsUpdate = true;

        arcPositions.fill(0);
        arcColors.fill(0);
        let cursor = 0;
        for (let i = 0; i < n && cursor < maxArcs; i++) {
          if (glow[i] > 0.75) {
            const j = (i * 17 + 13) % n;
            if (glow[j] > 0.25) {
              const pIdx = cursor * 6;
              arcPositions[pIdx] = positions[i * 3];
              arcPositions[pIdx + 1] = positions[i * 3 + 1];
              arcPositions[pIdx + 2] = positions[i * 3 + 2];
              arcPositions[pIdx + 3] = positions[j * 3];
              arcPositions[pIdx + 4] = positions[j * 3 + 1];
              arcPositions[pIdx + 5] = positions[j * 3 + 2];

              arcColors[pIdx] = baseColors[i * 3];
              arcColors[pIdx + 1] = baseColors[i * 3 + 1];
              arcColors[pIdx + 2] = baseColors[i * 3 + 2];
              arcColors[pIdx + 3] = isLight ? 0.05 : 0.13;
              arcColors[pIdx + 4] = isLight ? 0.55 : 0.85;
              arcColors[pIdx + 5] = isLight ? 0.72 : 0.98;
              cursor++;
            }
          }
        }
        arcPosAttr.needsUpdate = true;
        arcColAttr.needsUpdate = true;
      }

      if (autoSpinRef.current && !rotRef.current.dragging) {
        rotRef.current.yaw += 0.0055;
      }
      rootGroup.rotation.y = rotRef.current.yaw;
      rootGroup.rotation.x = rotRef.current.pitch;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      pointsGeo.dispose();
      pointsMat.dispose();
      arcGeo.dispose();
      arcMat.dispose();
      hullMat.dispose();
      glowTex.dispose();
      renderer.dispose();
    };
  }, [brainRef, packVersion, isLight]);

  const onPointerDown = (e: React.PointerEvent) => {
    rotRef.current.dragging = true;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!rotRef.current.dragging) return;
    const dx = e.clientX - rotRef.current.lastX;
    const dy = e.clientY - rotRef.current.lastY;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
    rotRef.current.yaw += dx * 0.012;
    rotRef.current.pitch = Math.max(-1.1, Math.min(1.1, rotRef.current.pitch + dy * 0.012));
  };

  const onPointerUp = () => {
    rotRef.current.dragging = false;
  };

  const pack = brainRef.current?.pack;

  return (
    <div className="viewport-box">
      <div className="viewport-overlay-top">
        <span className="pill pill-magenta">
          3D BEYİN • {pack ? `${pack.neuronCount} NÖRON` : '...'}
        </span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setAutoSpin((s) => !s)}
          style={{ padding: '4px 8px', fontSize: 10 }}
        >
          {autoSpin ? 'Dönüş: Açık' : 'Dönüş: Sabit'}
        </button>
      </div>

      <div
        ref={mountRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ width: '100%', height: '100%', cursor: 'grab', touchAction: 'none' }}
      />

      <div className="viewport-overlay-bottom" style={{ flexWrap: 'wrap', gap: 4 }}>
        {QUICK_REGIONS.map((reg) => (
          <button
            key={reg.id}
            type="button"
            className="btn btn-sm"
            onClick={() => onPulseRegion?.(reg.id)}
            style={{
              padding: '3px 7px',
              fontSize: 10,
              borderColor: `${regionColors[reg.id]}66`,
              color: regionColors[reg.id],
              background: 'var(--bg-panel)',
            }}
            title={`${reg.label} bölgesini optogenetik lazerle uyar`}
          >
            ⚡ {reg.label}
          </button>
        ))}
      </div>
    </div>
  );
};
