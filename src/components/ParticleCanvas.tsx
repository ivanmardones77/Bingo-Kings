import { useEffect, useRef } from 'react';
import { ParticleBurstEvent } from '../types/game';
import { GAME_ASSETS } from '../utils/visualAssets';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  rotation: number;
  rotSpeed: number;
  shape: 'circle' | 'rect' | 'diamond';
}

interface SpriteBurst {
  x: number;
  y: number;
  scale: number;
  targetScale: number;
  alpha: number;
  decay: number;
  rotation: number;
  rotSpeed: number;
  spriteKey: 'bingo' | 'freeze' | 'cursed';
}

const PALETTES: Record<ParticleBurstEvent['type'], string[]> = {
  daub: ['#38BDF8', '#60A5FA', '#FFFFFF'],
  perfect: ['#FBBF24', '#F59E0B', '#FEF08A', '#10B981'],
  bingo: ['#F59E0B', '#F43F5E', '#3B82F6', '#10B981', '#A855F7', '#FDE047'],
  freeze: ['#67E8F9', '#22D3EE', '#E0F2FE', '#38BDF8'],
  skill: ['#34D399', '#FBBF24', '#FFFFFF', '#A7F3D0'],
  cursed: ['#F43F5E', '#E11D48', '#FBBF24', '#FCA5A5'],
  ink: ['#6366F1', '#1E1B4B', '#312E81', '#818CF8'],
};

interface ParticleCanvasProps {
  events: ParticleBurstEvent[];
}

export function ParticleCanvas({ events }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const burstsRef = useRef<SpriteBurst[]>([]);
  const processedIdsRef = useRef<Set<number>>(new Set());
  const spritesRef = useRef<Record<'bingo' | 'freeze' | 'cursed', HTMLImageElement | null>>({
    bingo: null,
    freeze: null,
    cursed: null,
  });

  useEffect(() => {
    const loadImg = (src: string, key: 'bingo' | 'freeze' | 'cursed') => {
      const img = new Image();
      img.onload = () => {
        spritesRef.current[key] = img;
      };
      img.src = src;
    };
    loadImg(GAME_ASSETS.fxBingoExplosion, 'bingo');
    loadImg(GAME_ASSETS.fxFreezeFrost, 'freeze');
    loadImg(GAME_ASSETS.fxCursedEmber, 'cursed');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    for (const evt of events) {
      if (processedIdsRef.current.has(evt.id)) continue;
      processedIdsRef.current.add(evt.id);

      // Spawn additive texture shockwave for high-impact events
      if (evt.type === 'bingo' || evt.type === 'perfect' || evt.type === 'skill') {
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: evt.type === 'bingo' ? 0.35 : 0.16,
          targetScale: evt.type === 'bingo' ? 1.05 : 0.42,
          alpha: 0.95,
          decay: evt.type === 'bingo' ? 0.022 : 0.045,
          rotation: Math.random() * Math.PI,
          rotSpeed: 0.02,
          spriteKey: 'bingo',
        });
      } else if (evt.type === 'freeze') {
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.2,
          targetScale: 0.6,
          alpha: 0.9,
          decay: 0.032,
          rotation: Math.random() * Math.PI,
          rotSpeed: -0.015,
          spriteKey: 'freeze',
        });
      } else if (evt.type === 'cursed') {
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.18,
          targetScale: 0.55,
          alpha: 0.95,
          decay: 0.034,
          rotation: 0,
          rotSpeed: 0.05,
          spriteKey: 'cursed',
        });
      }

      const colors = PALETTES[evt.type];
      const count =
        evt.type === 'bingo'
          ? 70
          : evt.type === 'cursed' || evt.type === 'perfect'
          ? 28
          : 16;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed =
          evt.type === 'bingo'
            ? 3.5 + Math.random() * 8.5
            : 2 + Math.random() * 4.5;
        particlesRef.current.push({
          x: evt.x,
          y: evt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (evt.type === 'bingo' ? 2.5 : 0.8),
          size: evt.type === 'bingo' ? 4 + Math.random() * 5 : 3 + Math.random() * 3.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          decay: evt.type === 'bingo' ? 0.014 : 0.028,
          gravity: evt.type === 'freeze' ? 0.06 : 0.16,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.25,
          shape:
            evt.type === 'bingo'
              ? 'rect'
              : evt.type === 'freeze' || evt.type === 'cursed'
              ? 'diamond'
              : 'circle',
        });
      }
    }
  }, [events]);

  useEffect(() => {
    let rafId = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Render additive texture bursts
          const bursts = burstsRef.current;
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.scale += (b.targetScale - b.scale) * 0.14;
            b.rotation += b.rotSpeed;
            b.alpha -= b.decay;

            if (b.alpha <= 0) {
              bursts.splice(i, 1);
              continue;
            }

            const img = spritesRef.current[b.spriteKey];
            if (img) {
              const size = 340 * b.scale;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = Math.max(0, b.alpha);
              ctx.translate(b.x, b.y);
              ctx.rotate(b.rotation);
              ctx.drawImage(img, -size / 2, -size / 2, size, size);
              ctx.restore();
            }
          }

          // Render physics particles
          const list = particlesRef.current;
          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.985;
            p.rotation += p.rotSpeed;
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
              list.splice(i, 1);
              continue;
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;

            if (p.shape === 'rect') {
              ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
            } else if (p.shape === 'diamond') {
              ctx.beginPath();
              ctx.moveTo(0, -p.size);
              ctx.lineTo(p.size * 0.7, 0);
              ctx.lineTo(0, p.size);
              ctx.lineTo(-p.size * 0.7, 0);
              ctx.closePath();
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50"
      aria-hidden="true"
    />
  );
}
