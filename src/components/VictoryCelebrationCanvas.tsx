import { useEffect, useRef } from 'react';
import { GAME_ASSETS } from '../utils/visualAssets';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  depth: number; // 0 = background layer, 1 = foreground parallax layer
  baseColor: [number, number, number];
  tiltX: number;
  tiltY: number;
  spinZ: number;
  vTiltX: number;
  vTiltY: number;
  vSpinZ: number;
  swayPhase: number;
  swaySpeed: number;
  isStreamer: boolean;
  alpha: number;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  hueColor: string;
  secondaryColor: string;
  style: 'chrysanthemum' | 'ring' | 'willow';
  trail: Array<{ x: number; y: number }>;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  size: number;
  twinkle: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface FireworkFlash {
  x: number;
  y: number;
  scale: number;
  targetScale: number;
  alpha: number;
  color: string;
}

const CONFETTI_RGB: Array<[number, number, number]> = [
  [251, 191, 36],  // Gold
  [244, 63, 94],   // Ruby Rose
  [52, 211, 153],  // Emerald
  [56, 189, 248],  // Sky Cyan
  [168, 85, 247],  // Royal Violet
  [253, 224, 71],  // Champagne
  [248, 250, 252], // Pearl Silver
];

const FIREWORK_THEMES = [
  { primary: '#FBBF24', secondary: '#FEF08A', style: 'willow' as const },
  { primary: '#34D399', secondary: '#FDE047', style: 'ring' as const },
  { primary: '#F43F5E', secondary: '#FDBA74', style: 'chrysanthemum' as const },
  { primary: '#38BDF8', secondary: '#C084FC', style: 'chrysanthemum' as const },
  { primary: '#A855F7', secondary: '#67E8F9', style: 'ring' as const },
];

interface VictoryCelebrationCanvasProps {
  active: boolean;
}

export function VictoryCelebrationCanvas({ active }: VictoryCelebrationCanvasProps) {
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const backCanvas = backCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      backCanvas.width = width;
      backCanvas.height = height;
      frontCanvas.width = width;
      frontCanvas.height = height;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    let burstImg: HTMLImageElement | null = null;
    const img = new Image();
    img.onload = () => {
      burstImg = img;
    };
    img.src = GAME_ASSETS.fxBingoExplosion;

    const confetti: ConfettiPiece[] = [];
    const rockets: FireworkRocket[] = [];
    const sparks: FireworkSpark[] = [];
    const flashes: FireworkFlash[] = [];

    const createConfetti = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      depth: number
    ): ConfettiPiece => {
      const baseColor =
        CONFETTI_RGB[Math.floor(Math.random() * CONFETTI_RGB.length)];
      const isStreamer = Math.random() > 0.72;
      const scale = depth > 0.5 ? 1.18 : 0.85;
      return {
        x,
        y,
        vx,
        vy,
        w: (isStreamer ? 16 : 10 + Math.random() * 6) * scale,
        h: (isStreamer ? 5.5 : 7 + Math.random() * 5) * scale,
        depth,
        baseColor,
        tiltX: Math.random() * Math.PI * 2,
        tiltY: Math.random() * Math.PI * 2,
        spinZ: Math.random() * Math.PI * 2,
        vTiltX: (Math.random() - 0.5) * 0.19,
        vTiltY: (Math.random() - 0.5) * 0.16,
        vSpinZ: (Math.random() - 0.5) * 0.1,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.03 + Math.random() * 0.04,
        isStreamer,
        alpha: 0.96,
      };
    };

    // Dual celebratory side-cannons launching 3D confetti fountains
    const fireCannonVolley = () => {
      const perSide = 55;
      for (let i = 0; i < perSide; i++) {
        const depth = i % 3 === 0 ? 1 : 0; // ~33% foreground parallax, ~67% background
        // Left cannon
        const angleL = -Math.PI * (0.24 + Math.random() * 0.2);
        const speedL = 10 + Math.random() * 14;
        confetti.push(
          createConfetti(
            width * 0.04,
            height * 0.92,
            Math.cos(angleL) * speedL,
            Math.sin(angleL) * speedL,
            depth
          )
        );
        // Right cannon
        const angleR = -Math.PI * (0.56 + Math.random() * 0.2);
        const speedR = 10 + Math.random() * 14;
        confetti.push(
          createConfetti(
            width * 0.96,
            height * 0.92,
            Math.cos(angleR) * speedR,
            Math.sin(angleR) * speedR,
            depth
          )
        );
      }
    };

    // Seed gentle falling 3D foil ribbons across the top
    for (let i = 0; i < 42; i++) {
      const depth = i % 4 === 0 ? 1 : 0;
      confetti.push(
        createConfetti(
          Math.random() * width,
          -Math.random() * height * 0.4,
          (Math.random() - 0.5) * 2.2,
          1.6 + Math.random() * 2.4,
          depth
        )
      );
    }
    fireCannonVolley();

    const spawnRocket = (preferredSide?: 'left' | 'right' | 'center') => {
      const theme =
        FIREWORK_THEMES[Math.floor(Math.random() * FIREWORK_THEMES.length)];
      let x = width * (0.12 + Math.random() * 0.76);
      if (preferredSide === 'left') {
        x = width * (0.08 + Math.random() * 0.22);
      } else if (preferredSide === 'right') {
        x = width * (0.7 + Math.random() * 0.22);
      } else if (preferredSide === 'center') {
        x = width * (0.36 + Math.random() * 0.28);
      }

      const targetY =
        preferredSide === 'center'
          ? height * (0.1 + Math.random() * 0.14)
          : height * (0.12 + Math.random() * 0.28);

      const distY = Math.max(120, height - targetY);
      const gravity = 0.22;
      const initialVy = -Math.sqrt(2 * gravity * distY);

      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 2.2,
        vy: initialVy,
        targetY,
        hueColor: theme.primary,
        secondaryColor: theme.secondary,
        style: theme.style,
        trail: [],
      });
    };

    const detonateRocket = (r: FireworkRocket) => {
      flashes.push({
        x: r.x,
        y: r.y,
        scale: 0.2,
        targetScale: r.style === 'willow' ? 0.92 : 0.78,
        alpha: 0.9,
        color: r.hueColor,
      });

      const count = r.style === 'ring' ? 64 : r.style === 'willow' ? 54 : 68;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
        const speed =
          r.style === 'ring'
            ? 5.8 + (Math.random() - 0.5) * 0.5
            : r.style === 'willow'
            ? 2.2 + Math.random() * 4.4
            : 2.8 + Math.random() * 5.2;

        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? r.secondaryColor : r.hueColor,
          alpha: 1,
          decay: r.style === 'willow' ? 0.011 : 0.016 + Math.random() * 0.008,
          gravity: r.style === 'willow' ? 0.1 : 0.075,
          drag: r.style === 'willow' ? 0.968 : 0.96,
          size: r.style === 'willow' ? 2.6 : 2.2 + Math.random() * 1.4,
          twinkle: r.style === 'willow' || Math.random() > 0.65,
          trail: [],
        });

        // Inner contrasting ring shell
        if (r.style === 'ring' && i % 2 === 0) {
          const innerSpeed = 3.1 + (Math.random() - 0.5) * 0.4;
          sparks.push({
            x: r.x,
            y: r.y,
            vx: Math.cos(angle) * innerSpeed,
            vy: Math.sin(angle) * innerSpeed,
            color: r.secondaryColor,
            alpha: 1,
            decay: 0.02,
            gravity: 0.06,
            drag: 0.955,
            size: 2,
            twinkle: true,
            trail: [],
          });
        }
      }
    };

    // Launch an immediate celebratory triple-salvo
    spawnRocket('left');
    spawnRocket('right');
    const centerTimer = window.setTimeout(() => spawnRocket('center'), 240);

    let lastRocketAt = performance.now();
    let lastCannonAt = performance.now();
    let rafId = 0;

    const drawConfettiPiece = (ctx: CanvasRenderingContext2D, p: ConfettiPiece) => {
      const cosX = Math.cos(p.tiltX);
      const cosY = Math.cos(p.tiltY);
      // 3D surface lighting factor: positive catches bright overhead light, negative shows shaded back
      const facing = cosX * cosY;
      const [r, g, b] = p.baseColor;
      let fillR = r;
      let fillG = g;
      let fillB = b;
      if (facing > 0.35) {
        const boost = (facing - 0.35) * 0.72;
        fillR = Math.round(r + (255 - r) * boost);
        fillG = Math.round(g + (255 - g) * boost);
        fillB = Math.round(b + (255 - b) * boost);
      } else if (facing < -0.2) {
        const shade = 0.62;
        fillR = Math.round(r * shade);
        fillG = Math.round(g * shade);
        fillB = Math.round(b * shade);
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spinZ);
      ctx.scale(Math.max(0.14, Math.abs(cosY)), Math.max(0.14, Math.abs(cosX)));
      ctx.fillStyle = `rgb(${fillR}, ${fillG}, ${fillB})`;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);

      // Crisp specular metallic foil edge
      if (facing > 0.45) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * 0.28);
      }
      ctx.restore();
    };

    const frame = (now: number) => {
      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);

      // Rhythmic aerial fireworks during victory screen
      if (now - lastRocketAt > 780) {
        lastRocketAt = now;
        const sideRoll = Math.random();
        spawnRocket(sideRoll < 0.42 ? 'left' : sideRoll < 0.84 ? 'right' : 'center');
      }

      // Secondary celebratory cannon puff at 2.6s for sustained excitement
      if (now - lastCannonAt > 3600 && confetti.length < 180) {
        lastCannonAt = now;
        fireCannonVolley();
      }

      // 1. Update & Draw Firework Flashes (Back Layer)
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.scale += (f.targetScale - f.scale) * 0.18;
        f.alpha -= 0.032;
        if (f.alpha <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        if (burstImg) {
          const size = 280 * f.scale;
          backCtx.save();
          backCtx.globalCompositeOperation = 'lighter';
          backCtx.globalAlpha = Math.max(0, f.alpha * 0.75);
          backCtx.drawImage(burstImg, f.x - size / 2, f.y - size / 2, size, size);
          backCtx.restore();
        }
      }

      // 2. Update & Draw Rockets (Back Layer)
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.22;

        backCtx.save();
        backCtx.globalCompositeOperation = 'lighter';
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const ratio = (t + 1) / r.trail.length;
          backCtx.globalAlpha = ratio * 0.75;
          backCtx.fillStyle = r.hueColor;
          backCtx.beginPath();
          backCtx.arc(pt.x, pt.y, 1.5 + ratio * 2, 0, Math.PI * 2);
          backCtx.fill();
        }
        backCtx.globalAlpha = 1;
        backCtx.fillStyle = '#FFFFFF';
        backCtx.beginPath();
        backCtx.arc(r.x, r.y, 3, 0, Math.PI * 2);
        backCtx.fill();
        backCtx.restore();

        if (r.vy >= -1.2 || r.y <= r.targetY) {
          detonateRocket(r);
          rockets.splice(i, 1);
        }
      }

      // 3. Update & Draw Firework Sparks (Back Layer)
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 7) s.trail.shift();

        s.x += s.vx;
        s.y += s.vy;
        s.vx *= s.drag;
        s.vy = s.vy * s.drag + s.gravity;
        s.alpha -= s.decay;

        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle && Math.random() > 0.78 ? 0.35 : 1;
        backCtx.save();
        backCtx.globalCompositeOperation = 'lighter';
        if (s.trail.length > 1) {
          backCtx.strokeStyle = s.color;
          backCtx.lineWidth = s.size * 0.85;
          backCtx.globalAlpha = Math.max(0, s.alpha * 0.6 * flicker);
          backCtx.beginPath();
          backCtx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let t = 1; t < s.trail.length; t++) {
            backCtx.lineTo(s.trail[t].x, s.trail[t].y);
          }
          backCtx.lineTo(s.x, s.y);
          backCtx.stroke();
        }
        backCtx.globalAlpha = Math.max(0, s.alpha * flicker);
        backCtx.fillStyle = s.color;
        backCtx.beginPath();
        backCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        backCtx.fill();
        backCtx.restore();
      }

      // 4. Update & Draw 3D Tumbling Confetti (Split across Back & Foreground Parallax)
      for (let i = confetti.length - 1; i >= 0; i--) {
        const p = confetti[i];
        p.swayPhase += p.swaySpeed;
        p.vx *= 0.986;
        p.vy = Math.min(3.8, p.vy + 0.22); // Gravity settles into gentle flutter terminal velocity
        p.x += p.vx + Math.sin(p.swayPhase) * (p.depth > 0.5 ? 1.4 : 0.95);
        p.y += p.vy;
        p.tiltX += p.vTiltX;
        p.tiltY += p.vTiltY;
        p.spinZ += p.vSpinZ;

        if (p.y > height + 30) {
          // Keep a clean continuous celebratory snowfall of ~65 ribbons, discard excess cannon burst
          if (confetti.length <= 72) {
            p.y = -20;
            p.x = Math.random() * width;
            p.vx = (Math.random() - 0.5) * 1.8;
            p.vy = 1.4 + Math.random() * 2.1;
          } else {
            confetti.splice(i, 1);
            continue;
          }
        }

        const targetCtx = p.depth > 0.5 ? frontCtx : backCtx;
        drawConfettiPiece(targetCtx, p);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      window.clearTimeout(centerTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      <canvas
        ref={backCanvasRef}
        className="pointer-events-none fixed inset-0 z-[5]"
        aria-hidden="true"
      />
      <canvas
        ref={frontCanvasRef}
        className="pointer-events-none fixed inset-0 z-40"
        aria-hidden="true"
      />
    </>
  );
}
