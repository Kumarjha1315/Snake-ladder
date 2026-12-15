import { useEffect, useRef } from 'react';
import type { ParticleBurstEvent } from '../types/game';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
}

interface ParticleCanvasProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  cellRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
  burst: ParticleBurstEvent | null;
}

const PALETTES: Record<ParticleBurstEvent['kind'], string[]> = {
  climber: ['#10b981', '#34d399', '#fbbf24', '#fef08a'],
  hazard: ['#ef4444', '#f97316', '#f43f5e', '#fca5a5'],
  victory: ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'],
};

export function ParticleCanvas({ boardRef, cellRefs, burst }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!burst) return;
    const boardEl = boardRef.current;
    const canvas = canvasRef.current;
    const cellEl = cellRefs.current[burst.cell];
    if (!boardEl || !canvas || !cellEl) return;

    const boardRect = boardEl.getBoundingClientRect();
    const cellRect = cellEl.getBoundingClientRect();

    canvas.width = boardRect.width;
    canvas.height = boardRect.height;

    const cx = cellRect.left - boardRect.left + cellRect.width / 2;
    const cy = cellRect.top - boardRect.top + cellRect.height / 2;
    const colors = PALETTES[burst.kind];
    const count = burst.kind === 'victory' ? 56 : 28;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = (burst.kind === 'victory' ? 4.2 : 2.8) + Math.random() * 2.5;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst.kind === 'climber' ? 1 : 0),
        radius: 2.4 + Math.random() * 2.6,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.02 + Math.random() * 0.015,
      });
    }

    if (rafRef.current === null) {
      const tick = () => {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const alive: Particle[] = [];
        for (const p of particlesRef.current) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.06;
          p.alpha -= p.decay;
          if (p.alpha > 0.02) {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            alive.push(p);
          }
        }
        ctx.globalAlpha = 1;
        particlesRef.current = alive;

        if (alive.length > 0) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [burst, boardRef, cellRefs]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full z-30"
      aria-hidden="true"
    />
  );
}
