import React, { useEffect, useRef } from 'react';
import type { FlyStage, GoalZone } from '../types/brain';
import type { TerrariumWorld } from '../engine/FlyPhysics';
import { getOdorantById } from '../data/doorOdors';

interface TerrariumCanvasProps {
  worldRef: React.MutableRefObject<TerrariumWorld>;
  stage: FlyStage;
  theme: 'dark' | 'light';
  goal?: GoalZone | null;
  activeToolLabel: string;
  onDishTap: (normX: number, normY: number) => void;
}

const STATE_LABELS: Record<string, { text: string; colorDark: string; colorLight: string }> = {
  idle: { text: 'Dinleniyor', colorDark: '#94a3b8', colorLight: '#475569' },
  exploring: { text: 'Keşfediyor', colorDark: '#38bdf8', colorLight: '#0284c7' },
  foraging: { text: 'Koku Takibinde', colorDark: '#fbbf24', colorLight: '#b45309' },
  feeding: { text: 'Besleniyor', colorDark: '#34d399', colorLight: '#059669' },
  grooming: { text: 'Anten Temizliyor', colorDark: '#c084fc', colorLight: '#7c3aed' },
  escaping: { text: 'KAÇIŞ REFLEKSİ!', colorDark: '#fb7185', colorLight: '#e11d48' },
};

export const TerrariumCanvas: React.FC<TerrariumCanvasProps> = ({
  worldRef,
  stage,
  theme,
  goal,
  activeToolLabel,
  onDishTap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLight = theme === 'light';
    let rafId = 0;
    let time = 0;

    const render = () => {
      time += 0.016;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));

      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const dishR = Math.min(w, h) * 0.44;
      const world = worldRef.current;
      const { fly } = world;

      // 1. Backdrop (dark-field vs bright-field microscope)
      ctx.fillStyle = isLight ? '#e2e8f0' : '#030712';
      ctx.fillRect(0, 0, w, h);

      const bgGrad = ctx.createRadialGradient(cx, cy, dishR * 0.1, cx, cy, dishR * 1.08);
      if (isLight) {
        bgGrad.addColorStop(0, '#ffffff');
        bgGrad.addColorStop(0.72, '#f1f5f9');
        bgGrad.addColorStop(1, '#dbeafe');
      } else {
        bgGrad.addColorStop(0, '#0d1d38');
        bgGrad.addColorStop(0.7, '#071124');
        bgGrad.addColorStop(1, '#02050d');
      }
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, dishR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, dishR, 0, Math.PI * 2);
      ctx.clip();

      // Microscope reticle rings
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(56, 189, 248, 0.09)';
      ctx.lineWidth = 1;
      for (const frac of [0.33, 0.66, 0.94]) {
        ctx.beginPath();
        ctx.arc(cx, cy, dishR * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - dishR, cy);
      ctx.lineTo(cx + dishR, cy);
      ctx.moveTo(cx, cy - dishR);
      ctx.lineTo(cx, cy + dishR);
      ctx.stroke();

      // Wind streamlines
      if (world.windStrength > 0.05) {
        const wCos = Math.cos(world.windAngleRad);
        const wSin = Math.sin(world.windAngleRad);
        ctx.strokeStyle = isLight
          ? `rgba(8, 145, 178, ${0.18 + world.windStrength * 0.25})`
          : `rgba(56, 189, 248, ${0.12 + world.windStrength * 0.22})`;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 12; i++) {
          const offset = ((time * (45 + world.windStrength * 90) + i * 37) % (dishR * 2)) - dishR;
          const perp = ((i - 5.5) / 6) * dishR * 0.85;
          const sx = cx + wCos * offset - wSin * perp;
          const sy = cy + wSin * offset + wCos * perp;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + wCos * 26, sy + wSin * 26);
          ctx.stroke();
        }
      }

      const toX = (nx: number) => cx + (nx - 0.5) * dishR * 2.15;
      const toY = (ny: number) => cy + (ny - 0.5) * dishR * 2.15;

      // 2. Odor Plumes
      const windDx = Math.cos(world.windAngleRad) * world.windStrength * 0.14;
      const windDy = Math.sin(world.windAngleRad) * world.windStrength * 0.14;

      for (const plume of world.plumes) {
        const px = toX(plume.x + windDx);
        const py = toY(plume.y + windDy);
        const pr = plume.radius * dishR * 2.15 * (0.94 + Math.sin(time * 2.4 + plume.x * 10) * 0.06);
        const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
        grad.addColorStop(0, isLight ? `${plume.color}55` : `${plume.color}66`);
        grad.addColorStop(0.45, isLight ? `${plume.color}22` : `${plume.color}28`);
        grad.addColorStop(1, `${plume.color}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = plume.color;
        ctx.beginPath();
        ctx.arc(toX(plume.x), toY(plume.y), 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = isLight ? '#0f172a' : 'rgba(241, 245, 249, 0.85)';
        ctx.textAlign = 'center';
        ctx.fillText(plume.label, toX(plume.x), toY(plume.y) - 9);
      }

      // 3. Hazards (Spiderweb)
      for (const hz of world.hazards) {
        const hx = toX(hz.x);
        const hy = toY(hz.y);
        const hr = hz.radius * dishR * 2.15;
        ctx.strokeStyle = isLight ? 'rgba(225, 29, 72, 0.55)' : 'rgba(251, 113, 133, 0.45)';
        ctx.lineWidth = 1.1;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + Math.cos(ang) * hr, hy + Math.sin(ang) * hr);
          ctx.stroke();
        }
        for (const ring of [0.35, 0.65, 0.95]) {
          ctx.beginPath();
          ctx.arc(hx, hy, hr * ring, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.font = '600 9px "Space Grotesk", sans-serif';
        ctx.fillStyle = isLight ? '#be123c' : '#fda4af';
        ctx.textAlign = 'center';
        ctx.fillText(hz.label, hx, hy + hr + 12);
      }

      // 4. Mission Goal Beacon
      if (goal) {
        const gx = toX(goal.x);
        const gy = toY(goal.y);
        const gr = goal.radius * dishR * 2.15;
        const pulse = 1 + Math.sin(time * 4.2) * 0.1;

        ctx.strokeStyle = isLight ? 'rgba(5, 150, 105, 0.9)' : 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(gx, gy, gr * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const gGrad = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
        gGrad.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
        gGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 10px "Space Grotesk", sans-serif';
        ctx.fillStyle = isLight ? '#047857' : '#6ee7b7';
        ctx.textAlign = 'center';
        ctx.fillText(goal.label, gx, gy - gr - 6);
      }

      // 5. Taste Droplets
      for (const drop of world.droplets) {
        const dx = toX(drop.x);
        const dy = toY(drop.y);
        const dr = (6 + drop.amount * 9) * (w / 360);
        const color = drop.kind === 'sugar' ? '#f59e0b' : '#9333ea';
        const dGrad = ctx.createRadialGradient(dx - dr * 0.25, dy - dr * 0.25, 1, dx, dy, dr);
        dGrad.addColorStop(0, '#ffffff');
        dGrad.addColorStop(0.35, color);
        dGrad.addColorStop(1, `${color}28`);
        ctx.fillStyle = dGrad;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Fly trail
      if (fly.trail.length > 2) {
        ctx.beginPath();
        for (let i = 0; i < fly.trail.length; i++) {
          const tx = toX(fly.trail[i].x);
          const ty = toY(fly.trail[i].y);
          if (i === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle =
          fly.state === 'escaping'
            ? 'rgba(225, 29, 72, 0.5)'
            : isLight
            ? 'rgba(8, 145, 178, 0.35)'
            : 'rgba(34, 211, 238, 0.32)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // 7. Procedural Drosophila (Larva or Adult)
      const fx = toX(fly.x);
      const fy = toY(fly.y);
      const scale = Math.max(0.75, w / 350);

      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(fly.angle);
      ctx.scale(scale, scale);

      const stInfo = STATE_LABELS[fly.state] ?? STATE_LABELS.exploring;
      const auraColor = isLight ? stInfo.colorLight : stInfo.colorDark;
      const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
      auraGrad.addColorStop(0, `${auraColor}40`);
      auraGrad.addColorStop(1, `${auraColor}00`);
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      if (stage === 'larva') {
        for (let seg = 5; seg >= 0; seg--) {
          const sx = -seg * 4.4 + 8;
          const sy = Math.sin(fly.legPhase * 0.45 + seg * 0.9) * 2.2;
          const sr = seg === 0 ? 3.2 : seg === 5 ? 3.5 : 5.1 - Math.abs(seg - 2.5) * 0.4;
          ctx.fillStyle =
            seg === 0
              ? isLight
                ? '#0891b2'
                : '#67e8f9'
              : isLight
              ? 'rgba(203, 213, 225, 0.95)'
              : 'rgba(226, 232, 240, 0.88)';
          ctx.strokeStyle = isLight ? 'rgba(8, 145, 178, 0.7)' : 'rgba(34, 211, 238, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(sx, sy, sr * 1.15, sr * 0.88, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(8, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = isLight ? '#334155' : '#cbd5e1';
        ctx.lineWidth = 1.25;
        const legAngles = [
          [-0.75, 0.75],
          [-1.45, 1.45],
          [-2.25, 2.25],
        ];
        legAngles.forEach(([la, ra], idx) => {
          const wiggle = Math.sin(fly.legPhase + idx * 2.1) * 0.22;
          const frontGroom =
            fly.state === 'grooming' && idx === 0 ? Math.sin(time * 28) * 0.6 : 0;
          for (const side of [-1, 1]) {
            const baseA = side < 0 ? la + wiggle + frontGroom : ra - wiggle - frontGroom;
            const lx1 = Math.cos(baseA) * 7;
            const ly1 = Math.sin(baseA) * 7;
            const lx2 = Math.cos(baseA + side * 0.25) * 14.5;
            const ly2 = Math.sin(baseA + side * 0.25) * 14.5;
            ctx.beginPath();
            ctx.moveTo(idx === 0 ? 4 : idx === 1 ? 0 : -4, 0);
            ctx.lineTo(lx1, ly1);
            ctx.lineTo(lx2, ly2);
            ctx.stroke();
          }
        });

        const abdGrad = ctx.createLinearGradient(-15, 0, -2, 0);
        abdGrad.addColorStop(0, '#92400e');
        abdGrad.addColorStop(0.5, '#f59e0b');
        abdGrad.addColorStop(1, '#fbbf24');
        ctx.fillStyle = abdGrad;
        ctx.beginPath();
        ctx.ellipse(-9, 0, 7.5, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.lineWidth = 1.4;
        for (const sx of [-12, -9.5, -7]) {
          ctx.beginPath();
          ctx.moveTo(sx, -4.1);
          ctx.lineTo(sx, 4.1);
          ctx.stroke();
        }

        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.ellipse(1.5, 0, 5.4, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();

        const wingSpread =
          fly.state === 'escaping'
            ? 0.9 + Math.sin(fly.wingPhase) * 0.35
            : 0.24 + Math.sin(fly.wingPhase) * 0.08;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(1, side * 2);
          ctx.rotate(side * (Math.PI - 0.32 - wingSpread));
          ctx.fillStyle = isLight ? 'rgba(14, 116, 144, 0.22)' : 'rgba(165, 243, 252, 0.28)';
          ctx.strokeStyle = isLight ? 'rgba(8, 145, 178, 0.72)' : 'rgba(103, 232, 249, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(9, 0, 10.5, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(8.2, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.ellipse(8.8, -2.8, 2.2, 1.8, 0.3, 0, Math.PI * 2);
        ctx.ellipse(8.8, 2.8, 2.2, 1.8, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(8.2, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();

        const antTwitch = Math.sin(time * 14) * 0.14;
        ctx.strokeStyle = isLight ? '#0891b2' : '#67e8f9';
        ctx.lineWidth = 1.1;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(11, side * 1.2);
          ctx.lineTo(15.5, side * (4.2 + antTwitch * 5));
          ctx.stroke();
        }

        if (fly.proboscisExt > 0.08) {
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(11 + fly.proboscisExt * 6.5, 0);
          ctx.stroke();
        }
      }

      ctx.restore();

      // 8. Looming Predator Shadow
      if (fly.shadowLoom > 0.03) {
        const shx = toX(fly.shadowX);
        const shy = toY(fly.shadowY);
        const shR = dishR * (0.25 + fly.shadowLoom * 0.95);
        const shGrad = ctx.createRadialGradient(shx, shy, 5, shx, shy, shR);
        shGrad.addColorStop(0, `rgba(2, 6, 18, ${fly.shadowLoom * 0.85})`);
        shGrad.addColorStop(0.7, `rgba(15, 23, 42, ${fly.shadowLoom * 0.42})`);
        shGrad.addColorStop(1, 'rgba(2, 6, 18, 0)');
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.arc(shx, shy, shR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Glass Petri rim
      ctx.strokeStyle = isLight ? 'rgba(8, 145, 178, 0.45)' : 'rgba(103, 232, 249, 0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, dishR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, dishR + 4, -Math.PI * 0.78, -Math.PI * 0.15);
      ctx.stroke();

      if (fly.lastSensedOdor && fly.lastOdorStrength > 0.08) {
        const odor = getOdorantById(fly.lastSensedOdor);
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = isLight ? '#0f172a' : odor.color;
        ctx.textAlign = 'left';
        ctx.fillText(
          `ANTEN: ${odor.name} (%${Math.round(fly.lastOdorStrength * 100)})`,
          12,
          h - 12
        );
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef, stage, theme, goal]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    const dishR = Math.min(rect.width, rect.height) * 0.44;
    const nx = 0.5 + (px - cx) / (dishR * 2.15);
    const ny = 0.5 + (py - cy) / (dishR * 2.15);
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.45) {
      onDishTap(nx, ny);
    } else {
      onDishTap(0.5 + (dx / dist) * 0.42, 0.5 + (dy / dist) * 0.42);
    }
  };

  const flyState = worldRef.current.fly.state;
  const st = STATE_LABELS[flyState] ?? STATE_LABELS.exploring;
  const badgeColor = theme === 'light' ? st.colorLight : st.colorDark;

  return (
    <div className="viewport-box">
      <div className="viewport-overlay-top">
        <span className="pill pill-cyan">
          PETRİ KABI • {stage === 'larva' ? 'LARVA' : 'YETİŞKİN'}
        </span>
        <span className="pill" style={{ borderColor: `${badgeColor}66`, color: badgeColor }}>
          {st.text}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        style={{ width: '100%', height: '100%', display: 'block', cursor: 'crosshair', touchAction: 'none' }}
      />

      <div className="viewport-overlay-bottom">
        <span className="pill" style={{ fontSize: 10 }}>
          Dokun: {activeToolLabel}
        </span>
      </div>
    </div>
  );
};
