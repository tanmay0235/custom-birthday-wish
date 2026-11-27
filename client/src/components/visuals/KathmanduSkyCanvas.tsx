import { useEffect, useRef } from 'react';

export interface KathmanduSkyCanvasProps {
  /** Triggers the hero paper sky lantern to ascend smoothly from the terrace into the stars */
  readonly lanternReleased: boolean;
  /** Warms ambient floating embers when candles or lantern are lit */
  readonly warmGlow: boolean;
  readonly className?: string;
}

interface Star {
  xFrac: number;
  yFrac: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

interface FloatingEmber {
  x: number;
  y: number;
  vy: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  radius: number;
  alpha: number;
}

interface LanternTrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
}

interface DistantLantern {
  xFrac: number;
  yFrac: number;
  speedFrac: number;
  scale: number;
  phase: number;
}

const STAR_COLORS = ['#fff9ec', '#f6e2b8', '#dbeafe', '#fef3c7'];

function createStars(count: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      xFrac: Math.random(),
      // Concentrate stars mostly in the upper 74% sky dome
      yFrac: Math.pow(Math.random(), 1.2) * 0.74,
      radius: 0.65 + Math.random() * 1.55,
      baseAlpha: 0.25 + Math.random() * 0.65,
      twinkleSpeed: 0.8 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      color: STAR_COLORS[i % STAR_COLORS.length] ?? '#fff9ec',
    });
  }
  return stars;
}

function createEmbers(width: number, height: number, count: number): FloatingEmber[] {
  const embers: FloatingEmber[] = [];
  for (let i = 0; i < count; i += 1) {
    embers.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 8 + Math.random() * 18,
      swayAmp: 8 + Math.random() * 18,
      swaySpeed: 0.4 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      radius: 1 + Math.random() * 2.1,
      alpha: 0.16 + Math.random() * 0.42,
    });
  }
  return embers;
}

function createDistantLanterns(): DistantLantern[] {
  return [
    { xFrac: 0.16, yFrac: 0.68, speedFrac: 0.0085, scale: 0.24, phase: 0.4 },
    { xFrac: 0.29, yFrac: 0.56, speedFrac: 0.007, scale: 0.18, phase: 1.9 },
    { xFrac: 0.74, yFrac: 0.64, speedFrac: 0.009, scale: 0.22, phase: 3.1 },
    { xFrac: 0.86, yFrac: 0.54, speedFrac: 0.0065, scale: 0.16, phase: 4.5 },
  ];
}

function drawPaperLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  timeSec: number,
  opacity: number,
): void {
  if (opacity <= 0.01) {
    return;
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const flicker = 0.94 + Math.sin(timeSec * 9.5) * 0.06;

  // Wide atmospheric saffron-gold outer halo
  const outerHalo = ctx.createRadialGradient(0, 6, 4, 0, 6, 98 * flicker);
  outerHalo.addColorStop(0, 'rgba(255, 226, 146, 0.58)');
  outerHalo.addColorStop(0.38, 'rgba(244, 158, 52, 0.24)');
  outerHalo.addColorStop(0.72, 'rgba(218, 108, 34, 0.08)');
  outerHalo.addColorStop(1, 'rgba(218, 108, 34, 0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(0, 6, 98 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Translucent warm paper lantern body path (tapered dome)
  ctx.beginPath();
  ctx.moveTo(-16, 26);
  ctx.bezierCurveTo(-29, 10, -31, -18, -18, -32);
  ctx.quadraticCurveTo(0, -40, 18, -32);
  ctx.bezierCurveTo(31, -18, 29, 10, 16, 26);
  ctx.closePath();

  const paperGrad = ctx.createRadialGradient(0, 14, 3, 0, -4, 46);
  paperGrad.addColorStop(0, '#fffce6');
  paperGrad.addColorStop(0.28, '#ffd470');
  paperGrad.addColorStop(0.68, '#e88b32');
  paperGrad.addColorStop(1, '#a9481e');
  ctx.fillStyle = paperGrad;
  ctx.fill();

  // Subtle rim highlight
  ctx.strokeStyle = 'rgba(255, 236, 179, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Vertical curved bamboo frame ribs
  ctx.strokeStyle = 'rgba(138, 54, 18, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-8, 26);
  ctx.bezierCurveTo(-15, 6, -15, -18, -8, -34);
  ctx.moveTo(8, 26);
  ctx.bezierCurveTo(15, 6, 15, -18, 8, -34);
  ctx.stroke();

  // Bottom dark wire aperture ring
  ctx.fillStyle = '#471a0e';
  ctx.beginPath();
  ctx.ellipse(0, 26, 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing inner fuel flame at aperture
  const flameGrad = ctx.createRadialGradient(0, 22, 1, 0, 22, 11 * flicker);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.45, '#ffe082');
  flameGrad.addColorStop(1, 'rgba(255, 160, 48, 0)');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.arc(0, 22, 11 * flicker, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Full-viewport transparent HTML5 Canvas layered over the twilight sky photo.
 * Renders twinkling stars, gentle drifting embers, distant companion lanterns,
 * and the hero sky lantern rising smoothly into the night sky on release.
 */
export function KathmanduSkyCanvas({
  lanternReleased,
  warmGlow,
  className = '',
}: KathmanduSkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lanternReleasedRef = useRef<boolean>(lanternReleased);
  const warmGlowRef = useRef<boolean>(warmGlow);
  const releaseStartRef = useRef<number | null>(null);

  lanternReleasedRef.current = lanternReleased;
  warmGlowRef.current = warmGlow;

  useEffect(() => {
    if (lanternReleased && releaseStartRef.current === null) {
      releaseStartRef.current = performance.now();
    } else if (!lanternReleased) {
      releaseStartRef.current = null;
    }
  }, [lanternReleased]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return undefined;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = (): void => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const stars = createStars(96);
    const embers = createEmbers(width, height, 26);
    const distantLanterns = createDistantLanterns();
    const trailSparks: LanternTrailSpark[] = [];

    let rafId = 0;
    let lastTime = performance.now();
    let sparkAccumulator = 0;

    const render = (now: number): void => {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const timeSec = now / 1000;

      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling stars
      for (const star of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(timeSec * star.twinkleSpeed + star.phase);
        const alpha = star.baseAlpha * twinkle;
        const sx = star.xFrac * width;
        const sy = star.yFrac * height;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(sx, sy, star.radius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle 4-point star glint on the brightest stars
        if (star.radius > 1.75 && twinkle > 0.78) {
          ctx.strokeStyle = star.color;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(sx - 4.5, sy);
          ctx.lineTo(sx + 4.5, sy);
          ctx.moveTo(sx, sy - 4.5);
          ctx.lineTo(sx, sy + 4.5);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Subtle drifting embers / night-sky fireflies
      const emberWarm = warmGlowRef.current || lanternReleasedRef.current;
      for (const ember of embers) {
        ember.y -= ember.vy * dtSec;
        if (ember.y < -20) {
          ember.y = height + 16;
          ember.x = Math.random() * width;
        }
        const ex = ember.x + Math.sin(timeSec * ember.swaySpeed + ember.phase) * ember.swayAmp;
        const pulse = 0.6 + 0.4 * Math.sin(timeSec * 2.2 + ember.phase);

        ctx.save();
        ctx.globalAlpha = ember.alpha * pulse;
        ctx.fillStyle = emberWarm ? '#f9d484' : '#cbd5f5';
        ctx.shadowColor = emberWarm ? 'rgba(246, 184, 72, 0.85)' : 'rgba(180, 200, 240, 0.55)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(ex, ember.y, ember.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Released hero sky lantern + distant companion sky lanterns
      if (lanternReleasedRef.current && releaseStartRef.current !== null) {
        const elapsed = (now - releaseStartRef.current) / 1000;

        // Distant tiny companion lanterns gently rising along the horizon
        const companionFade = Math.min(0.68, elapsed * 0.22);
        for (const dl of distantLanterns) {
          const lyFrac = ((dl.yFrac - elapsed * dl.speedFrac) % 0.8 + 0.8) % 0.8;
          const lx = dl.xFrac * width + Math.sin(timeSec * 0.55 + dl.phase) * 14;
          const ly = (0.06 + lyFrac) * height;
          drawPaperLantern(ctx, lx, ly, dl.scale, timeSec + dl.phase, companionFade);
        }

        // Smooth ease-out ascent from terrace center (y=0.58) to upper starfield (y=0.20)
        const ascentProgress = Math.min(1, elapsed / 6.5);
        const easedAscent = 1 - Math.pow(1 - ascentProgress, 3);

        const startY = height * 0.58;
        const targetY = height * 0.19;
        const hoverBob = Math.sin(elapsed * 1.15) * 6.5 * easedAscent;
        const swayX = Math.sin(elapsed * 0.72) * (16 + easedAscent * 18);

        const lanternX = width * 0.5 + swayX;
        const lanternY = startY + (targetY - startY) * easedAscent + hoverBob;
        const lanternScale = 1.05 - easedAscent * 0.44;
        const fadeIn = Math.min(1, elapsed / 0.55);

        // Emit soft golden sparks trailing beneath the rising lantern
        sparkAccumulator += dtSec;
        if (sparkAccumulator > 0.085 && trailSparks.length < 36) {
          sparkAccumulator = 0;
          trailSparks.push({
            x: lanternX + (Math.random() - 0.5) * 14 * lanternScale,
            y: lanternY + 24 * lanternScale,
            vx: (Math.random() - 0.5) * 14,
            vy: 14 + Math.random() * 18,
            life: 0,
            maxLife: 1.1 + Math.random() * 0.9,
            radius: 1.1 + Math.random() * 1.6,
          });
        }

        for (let i = trailSparks.length - 1; i >= 0; i -= 1) {
          const sp = trailSparks[i];
          if (!sp) {
            continue;
          }
          sp.life += dtSec;
          if (sp.life >= sp.maxLife) {
            trailSparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dtSec;
          sp.y += sp.vy * dtSec;
          const remaining = 1 - sp.life / sp.maxLife;
          ctx.save();
          ctx.globalAlpha = remaining * 0.75;
          ctx.fillStyle = '#ffe4a0';
          ctx.shadowColor = 'rgba(255, 198, 88, 0.9)';
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.radius * remaining, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        drawPaperLantern(ctx, lanternX, lanternY, lanternScale, timeSec, fadeIn);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-10 h-full w-full ${className}`}
    />
  );
}
