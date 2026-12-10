import { useEffect, useRef } from 'react';
import { ParticleBurstEvent } from '../types/game';
import { GAME_ASSETS } from '../utils/visualAssets';

type ParticleShape = 'circle' | 'rect' | 'diamond' | 'parchment' | 'runeSpark' | 'runeGlyph';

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
  tilt: number;
  tiltSpeed: number;
  flutterPhase: number;
  age: number;
  swirl?: number;
  glyph?: string;
  shape: ParticleShape;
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
  spriteKey: 'bingo' | 'freeze' | 'cursed' | 'runeSparkle' | 'parchment' | 'ink';
  baseSize: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
  dashed?: boolean;
  rotation: number;
  rotSpeed: number;
}

const ELDER_RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᛉ', 'ᛟ'];
const PARCHMENT_TONES = ['#F6E6C2', '#E8CE96', '#FBF1D6', '#DFBA74'];

const PALETTES: Record<ParticleBurstEvent['type'], string[]> = {
  daub: ['#FCD34D', '#60A5FA', '#FEF3C7', '#38BDF8'],
  perfect: ['#FBBF24', '#F59E0B', '#FEF08A', '#34D399'],
  bingo: ['#F59E0B', '#F43F5E', '#3B82F6', '#10B981', '#A855F7', '#FDE047'],
  freeze: ['#67E8F9', '#22D3EE', '#E0F2FE', '#38BDF8'],
  skill: ['#34D399', '#FBBF24', '#FFFFFF', '#A7F3D0'],
  cursed: ['#F43F5E', '#E11D48', '#FBBF24', '#FCA5A5'],
  ink: ['#818CF8', '#4F46E5', '#C084FC', '#312E81'],
  wild: ['#FDE047', '#F59E0B', '#FEF3C7', '#FBBF24'],
  scan: ['#38BDF8', '#7DD3FC', '#E0F2FE', '#FCD34D'],
  magnet: ['#C084FC', '#A855F7', '#E879F9', '#FCD34D'],
  double: ['#34D399', '#FBBF24', '#10B981', '#FEF08A'],
  shield: ['#2DD4BF', '#67E8F9', '#E2E8F0', '#99F6E4'],
  overdrive: ['#FB7185', '#F59E0B', '#FDE047', '#F43F5E'],
};

const SPELL_TYPES = new Set<ParticleBurstEvent['type']>([
  'wild',
  'scan',
  'magnet',
  'double',
  'freeze',
  'ink',
  'shield',
  'overdrive',
]);

interface ParticleCanvasProps {
  events: ParticleBurstEvent[];
}

export function ParticleCanvas({ events }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const burstsRef = useRef<SpriteBurst[]>([]);
  const ringsRef = useRef<ShockwaveRing[]>([]);
  const processedIdsRef = useRef<Set<number>>(new Set());
  const spritesRef = useRef<
    Record<
      'bingo' | 'freeze' | 'cursed' | 'runeSparkle' | 'parchment' | 'ink',
      HTMLImageElement | null
    >
  >({
    bingo: null,
    freeze: null,
    cursed: null,
    runeSparkle: null,
    parchment: null,
    ink: null,
  });

  useEffect(() => {
    const loadImg = (
      src: string,
      key: 'bingo' | 'freeze' | 'cursed' | 'runeSparkle' | 'parchment' | 'ink'
    ) => {
      const img = new Image();
      img.onload = () => {
        spritesRef.current[key] = img;
      };
      img.src = src;
    };
    loadImg(GAME_ASSETS.fxBingoExplosion, 'bingo');
    loadImg(GAME_ASSETS.fxFreezeFrost, 'freeze');
    loadImg(GAME_ASSETS.fxCursedEmber, 'cursed');
    loadImg(GAME_ASSETS.fxRunicSparkle, 'runeSparkle');
    loadImg(GAME_ASSETS.fxParchmentGlyphs, 'parchment');
    loadImg(GAME_ASSETS.fxInkSplatter, 'ink');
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

      const isCellMarkEvent =
        evt.type === 'daub' ||
        evt.type === 'perfect' ||
        evt.type === 'skill' ||
        evt.type === 'cursed';
      const isSpellEvent = SPELL_TYPES.has(evt.type);
      const colors = PALETTES[evt.type];

      // 1. Expanding Runic & Parchment Texture Bursts
      if (evt.type === 'bingo') {
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.35,
          targetScale: 1.08,
          alpha: 0.96,
          decay: 0.022,
          rotation: Math.random() * Math.PI,
          rotSpeed: 0.02,
          spriteKey: 'bingo',
          baseSize: 340,
        });
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.25,
          targetScale: 0.95,
          alpha: 0.9,
          decay: 0.024,
          rotation: 0,
          rotSpeed: -0.025,
          spriteKey: 'runeSparkle',
          baseSize: 300,
        });
      } else if (isSpellEvent) {
        // Primary Arcane Rune Seal Flash for Grimoire Spell
        const primarySprite: SpriteBurst['spriteKey'] =
          evt.type === 'freeze'
            ? 'freeze'
            : evt.type === 'ink'
            ? 'ink'
            : evt.type === 'overdrive'
            ? 'bingo'
            : 'runeSparkle';

        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.2,
          targetScale: evt.type === 'overdrive' ? 0.85 : 0.72,
          alpha: 0.95,
          decay: 0.026,
          rotation: Math.random() * Math.PI,
          rotSpeed: evt.type === 'magnet' ? -0.05 : 0.032,
          spriteKey: primarySprite,
          baseSize: 290,
        });

        // Counter-rotating secondary parchment/rune burst
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.16,
          targetScale: 0.62,
          alpha: 0.86,
          decay: 0.03,
          rotation: (Math.random() - 0.5) * 0.8,
          rotSpeed: -0.035,
          spriteKey:
            evt.type === 'wild' || evt.type === 'double' || evt.type === 'overdrive'
              ? 'parchment'
              : 'runeSparkle',
          baseSize: 250,
        });

        // Dual concentric runic shockwave rings (solid inner + dashed rotating outer seal)
        ringsRef.current.push({
          x: evt.x,
          y: evt.y,
          radius: 14,
          maxRadius: 92,
          color: colors[0],
          alpha: 0.95,
          lineWidth: 3,
          dashed: false,
          rotation: 0,
          rotSpeed: 0,
        });
        ringsRef.current.push({
          x: evt.x,
          y: evt.y,
          radius: 8,
          maxRadius: 122,
          color: colors[1],
          alpha: 0.88,
          lineWidth: 2.2,
          dashed: true,
          rotation: Math.random() * Math.PI,
          rotSpeed: evt.type === 'magnet' ? -0.08 : 0.055,
        });
      } else if (isCellMarkEvent) {
        // Runic Circle Sparkle Flash
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: evt.type === 'perfect' ? 0.24 : 0.18,
          targetScale: evt.type === 'perfect' ? 0.62 : 0.44,
          alpha: evt.type === 'perfect' ? 0.98 : 0.85,
          decay: evt.type === 'perfect' ? 0.036 : 0.044,
          rotation: Math.random() * Math.PI,
          rotSpeed: 0.03,
          spriteKey: evt.type === 'cursed' ? 'cursed' : 'runeSparkle',
          baseSize: 220,
        });
        // Magical Parchment Scrolls Burst
        burstsRef.current.push({
          x: evt.x,
          y: evt.y,
          scale: 0.2,
          targetScale: evt.type === 'perfect' ? 0.56 : 0.42,
          alpha: 0.88,
          decay: 0.034,
          rotation: (Math.random() - 0.5) * 0.7,
          rotSpeed: (Math.random() - 0.5) * 0.035,
          spriteKey: 'parchment',
          baseSize: 210,
        });
        // Crisp Runic Shockwave Ring
        ringsRef.current.push({
          x: evt.x,
          y: evt.y,
          radius: 10,
          maxRadius: evt.type === 'perfect' ? 76 : 56,
          color:
            evt.type === 'cursed'
              ? '#FB7185'
              : evt.type === 'skill'
              ? '#34D399'
              : evt.type === 'perfect'
              ? '#FCD34D'
              : '#7DD3FC',
          alpha: 0.9,
          lineWidth: evt.type === 'perfect' ? 3 : 2,
          rotation: 0,
          rotSpeed: 0,
        });
      }

      // 2. Spawn Fluttering Magical Parchment Scraps on Cell Marks, Spells & Bingo
      if (isCellMarkEvent || isSpellEvent || evt.type === 'bingo') {
        const scrapCount =
          evt.type === 'bingo'
            ? 22
            : isSpellEvent
            ? 14
            : evt.type === 'perfect'
            ? 12
            : 8;
        for (let i = 0; i < scrapCount; i++) {
          const angle = (Math.PI * 2 * i) / scrapCount + (Math.random() - 0.5) * 0.55;
          const speed =
            evt.type === 'bingo'
              ? 3.2 + Math.random() * 6
              : isSpellEvent
              ? 2.4 + Math.random() * 4.4
              : 1.8 + Math.random() * 3.6;
          particlesRef.current.push({
            x: evt.x + (Math.random() - 0.5) * 16,
            y: evt.y + (Math.random() - 0.5) * 16,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.4,
            size:
              evt.type === 'bingo'
                ? 9 + Math.random() * 6
                : isSpellEvent
                ? 8 + Math.random() * 5
                : 7 + Math.random() * 5,
            color: PARCHMENT_TONES[Math.floor(Math.random() * PARCHMENT_TONES.length)],
            alpha: 0.96,
            decay: evt.type === 'bingo' ? 0.013 : isSpellEvent ? 0.017 : 0.02,
            gravity: 0.052,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.16,
            tilt: Math.random() * Math.PI,
            tiltSpeed: 0.12 + Math.random() * 0.14,
            flutterPhase: Math.random() * Math.PI * 2,
            age: 0,
            shape: 'parchment',
          });
        }
      }

      // 3. Spawn Runic 4-Point Sparkles, Swirling Runes & Floating Elder Glyphs
      const sparkleCount =
        evt.type === 'bingo'
          ? 56
          : isSpellEvent
          ? 34
          : evt.type === 'perfect' || evt.type === 'cursed'
          ? 24
          : 15;

      for (let i = 0; i < sparkleCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkleCount + (Math.random() - 0.5) * 0.45;
        const speed =
          evt.type === 'bingo'
            ? 3.6 + Math.random() * 8.2
            : isSpellEvent
            ? 2.4 + Math.random() * 5.6
            : 1.9 + Math.random() * 4.4;
        const useRuneGlyph =
          (isCellMarkEvent || isSpellEvent || evt.type === 'bingo') &&
          (isSpellEvent ? i % 3 === 0 : i % 4 === 0);

        particlesRef.current.push({
          x: evt.x,
          y: evt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (evt.type === 'bingo' ? 2.4 : 1.0),
          size: useRuneGlyph
            ? isSpellEvent
              ? 14 + Math.random() * 6
              : 12 + Math.random() * 5
            : evt.type === 'bingo' || isSpellEvent
            ? 5 + Math.random() * 5
            : 4 + Math.random() * 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          decay:
            evt.type === 'bingo'
              ? 0.015
              : isSpellEvent
              ? useRuneGlyph
                ? 0.018
                : 0.022
              : useRuneGlyph
              ? 0.021
              : 0.028,
          gravity: useRuneGlyph
            ? -0.025
            : evt.type === 'freeze'
            ? 0.05
            : 0.1,
          rotation: useRuneGlyph ? (Math.random() - 0.5) * 0.4 : Math.random() * Math.PI * 2,
          rotSpeed: useRuneGlyph
            ? (Math.random() - 0.5) * 0.05
            : (Math.random() - 0.5) * 0.24,
          tilt: 0,
          tiltSpeed: 0,
          flutterPhase: Math.random() * Math.PI * 2,
          age: 0,
          swirl:
            evt.type === 'magnet'
              ? 0.065
              : evt.type === 'scan' || evt.type === 'shield'
              ? 0.032
              : 0,
          glyph: useRuneGlyph
            ? ELDER_RUNES[Math.floor(Math.random() * ELDER_RUNES.length)]
            : undefined,
          shape: useRuneGlyph
            ? 'runeGlyph'
            : evt.type === 'freeze'
            ? 'diamond'
            : isCellMarkEvent || isSpellEvent
            ? 'runeSpark'
            : evt.type === 'bingo'
            ? 'rect'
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

          // Render expanding runic shockwave rings
          const rings = ringsRef.current;
          for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i];
            r.radius += (r.maxRadius - r.radius) * 0.16;
            r.rotation += r.rotSpeed;
            r.alpha -= 0.034;
            if (r.alpha <= 0) {
              rings.splice(i, 1);
              continue;
            }
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.max(0, r.alpha);
            ctx.translate(r.x, r.y);
            ctx.rotate(r.rotation);
            ctx.strokeStyle = r.color;
            ctx.lineWidth = r.lineWidth;
            if (r.dashed) {
              ctx.setLineDash([8, 6]);
            }
            ctx.beginPath();
            ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Render additive texture bursts
          const bursts = burstsRef.current;
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.scale += (b.targetScale - b.scale) * 0.15;
            b.rotation += b.rotSpeed;
            b.alpha -= b.decay;

            if (b.alpha <= 0) {
              bursts.splice(i, 1);
              continue;
            }

            const img = spritesRef.current[b.spriteKey];
            if (img) {
              const size = b.baseSize * b.scale;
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
            p.age += 1;

            if (p.swirl) {
              const cos = Math.cos(p.swirl);
              const sin = Math.sin(p.swirl);
              const nvx = p.vx * cos - p.vy * sin;
              const nvy = p.vx * sin + p.vy * cos;
              p.vx = nvx;
              p.vy = nvy;
            }

            if (p.shape === 'parchment') {
              p.vx += Math.sin(p.age * 0.16 + p.flutterPhase) * 0.09;
              p.vx *= 0.965;
              p.vy *= 0.975;
              p.tilt += p.tiltSpeed;
            } else {
              p.vx *= 0.982;
            }

            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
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

            if (p.shape === 'parchment') {
              const flipY = Math.max(0.28, Math.abs(Math.cos(p.tilt)));
              ctx.scale(1, flipY);
              const w = p.size * 1.35;
              const h = p.size * 0.95;

              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.moveTo(-w / 2, -h / 2);
              ctx.quadraticCurveTo(0, -h / 2 - 2.2, w / 2, -h / 2 + 1.5);
              ctx.lineTo(w / 2 - 1.5, h / 2);
              ctx.quadraticCurveTo(0, h / 2 + 2, -w / 2 + 1, h / 2 - 1);
              ctx.closePath();
              ctx.fill();

              ctx.strokeStyle = 'rgba(146, 64, 14, 0.72)';
              ctx.lineWidth = 1;
              ctx.stroke();

              ctx.strokeStyle = 'rgba(217, 119, 6, 0.85)';
              ctx.beginPath();
              ctx.moveTo(-w * 0.25, 0);
              ctx.lineTo(w * 0.25, -1);
              ctx.stroke();
            } else if (p.shape === 'runeSpark') {
              ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = p.color;
              const rOuter = p.size * 1.25;
              const rInner = p.size * 0.26;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? rOuter : rInner;
                const a = (Math.PI / 4) * k;
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
            } else if (p.shape === 'runeGlyph' && p.glyph) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.font = `700 ${Math.round(p.size)}px Cinzel, Georgia, serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.shadowColor = p.color;
              ctx.shadowBlur = 10;
              ctx.fillStyle = p.color;
              ctx.fillText(p.glyph, 0, 0);
            } else if (p.shape === 'rect') {
              ctx.fillStyle = p.color;
              ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
            } else if (p.shape === 'diamond') {
              ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.moveTo(0, -p.size);
              ctx.lineTo(p.size * 0.7, 0);
              ctx.lineTo(0, p.size);
              ctx.lineTo(-p.size * 0.7, 0);
              ctx.closePath();
              ctx.fill();
            } else {
              ctx.fillStyle = p.color;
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
