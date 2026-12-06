import { useEffect, useRef } from 'react';
import { ambientMusic } from '../../utils/ambientMusic';

export interface KathmanduSkyCanvasProps {
  /** Triggers the hero paper sky lantern to ascend and starts the continuous Firework Climax */
  readonly lanternReleased: boolean;
  /** Warms ambient floating embers when candles or lantern are lit */
  readonly warmGlow: boolean;
  readonly className?: string;
}

type FireworkPattern = 'peony_burst' | 'sparkler_trails' | 'willow_cascade';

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

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  pattern: FireworkPattern;
  trail: Array<{ x: number; y: number }>;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
  pattern: FireworkPattern;
  twinklePhase: number;
  trail: Array<{ x: number; y: number }>;
}

interface ValleyLight {
  xFrac: number;
  yOffsetPx: number;
  radius: number;
  phase: number;
}

const STAR_COLORS = ['#fff9ec', '#f6e2b8', '#dbeafe', '#fef3c7'];
const FIREWORK_PALETTE = [
  '#fde047', // radiant gold
  '#f59e0b', // warm saffron
  '#fb923c', // deep saffron-orange
  '#f43f5e', // vibrant crimson
  '#e11d48', // rich crimson
  '#10b981', // jewel emerald
  '#34d399', // bright emerald
  '#f5c26b', // antique gold
];
const PATTERNS: readonly FireworkPattern[] = [
  'peony_burst',
  'sparkler_trails',
  'willow_cascade',
];

const MAX_FIREWORK_PARTICLES = 420;

function createStars(count: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      xFrac: Math.random(),
      yFrac: Math.pow(Math.random(), 1.2) * 0.72,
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
    { xFrac: 0.16, yFrac: 0.66, speedFrac: 0.0085, scale: 0.24, phase: 0.4 },
    { xFrac: 0.29, yFrac: 0.56, speedFrac: 0.007, scale: 0.18, phase: 1.9 },
    { xFrac: 0.74, yFrac: 0.64, speedFrac: 0.009, scale: 0.22, phase: 3.1 },
    { xFrac: 0.86, yFrac: 0.54, speedFrac: 0.0065, scale: 0.16, phase: 4.5 },
  ];
}

function createValleyLights(count: number): ValleyLight[] {
  const lights: ValleyLight[] = [];
  for (let i = 0; i < count; i += 1) {
    lights.push({
      xFrac: 0.04 + Math.random() * 0.92,
      yOffsetPx: 4 + Math.random() * 24,
      radius: 0.8 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return lights;
}

/**
 * Draws layered Himalayan / Kathmandu Valley mountain silhouettes along the lower
 * sky horizon so fireworks burst cleanly above the peaks without obstructing
 * the foreground terrace, lantern, or birthday blessing.
 */
function drawKathmanduMountains(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  valleyLights: readonly ValleyLight[],
  timeSec: number,
): void {
  const horizonBase = height * 0.86;

  // Far Himalayan snow-dusted ridge silhouette
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.74);
  ctx.lineTo(width * 0.09, height * 0.68);
  ctx.lineTo(width * 0.18, height * 0.73);
  ctx.lineTo(width * 0.28, height * 0.64);
  ctx.lineTo(width * 0.37, height * 0.71);
  ctx.lineTo(width * 0.47, height * 0.66);
  ctx.lineTo(width * 0.58, height * 0.72);
  ctx.lineTo(width * 0.69, height * 0.63);
  ctx.lineTo(width * 0.79, height * 0.7);
  ctx.lineTo(width * 0.9, height * 0.65);
  ctx.lineTo(width, height * 0.72);
  ctx.lineTo(width, height);
  ctx.closePath();

  const farGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
  farGrad.addColorStop(0, 'rgba(26, 30, 62, 0.52)');
  farGrad.addColorStop(1, 'rgba(8, 10, 24, 0.88)');
  ctx.fillStyle = farGrad;
  ctx.fill();

  // Nearer Kathmandu valley foothills
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.79);
  ctx.lineTo(width * 0.14, height * 0.74);
  ctx.lineTo(width * 0.26, height * 0.78);
  ctx.lineTo(width * 0.4, height * 0.73);
  ctx.lineTo(width * 0.54, height * 0.79);
  ctx.lineTo(width * 0.66, height * 0.74);
  ctx.lineTo(width * 0.82, height * 0.78);
  ctx.lineTo(width * 0.94, height * 0.73);
  ctx.lineTo(width, height * 0.77);
  ctx.lineTo(width, height);
  ctx.closePath();

  const nearGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
  nearGrad.addColorStop(0, 'rgba(13, 15, 34, 0.76)');
  nearGrad.addColorStop(1, 'rgba(5, 7, 16, 0.96)');
  ctx.fillStyle = nearGrad;
  ctx.fill();

  // Warm twinkling distant Kathmandu valley lights nestled along the ridge foot
  for (const light of valleyLights) {
    const flicker = 0.45 + 0.55 * Math.sin(timeSec * 1.8 + light.phase);
    ctx.globalAlpha = 0.28 * flicker;
    ctx.fillStyle = '#fbd38d';
    ctx.beginPath();
    ctx.arc(light.xFrac * width, horizonBase - light.yOffsetPx, light.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChineseLantern(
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

  const flicker = 0.96 + Math.sin(timeSec * 6.5) * 0.04;
  const tailSway1 = Math.sin(timeSec * 2.1) * 7.5;
  const tailSway2 = Math.sin(timeSec * 2.1 - 1.15) * 12;
  const tailSway3 = Math.sin(timeSec * 2.1 - 2.2) * 15;

  // Wide atmospheric crimson-amber outer halo
  const outerHalo = ctx.createRadialGradient(0, 4, 4, 0, 4, 102 * flicker);
  outerHalo.addColorStop(0, 'rgba(255, 224, 142, 0.56)');
  outerHalo.addColorStop(0.38, 'rgba(236, 126, 44, 0.26)');
  outerHalo.addColorStop(0.72, 'rgba(185, 42, 34, 0.1)');
  outerHalo.addColorStop(1, 'rgba(185, 42, 34, 0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(0, 4, 102 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Hanging Chinese decorative knot, crimson-gold tassel & undulating ribbon tail
  ctx.save();
  // Braided gold hanging cord
  ctx.strokeStyle = '#e5b85c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 27);
  ctx.lineTo(tailSway1 * 0.2, 37);
  ctx.stroke();

  // Traditional diamond Chinese knot
  const knotX = tailSway1 * 0.25;
  const knotY = 41;
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#f0c86e';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(knotX, knotY - 4.5);
  ctx.lineTo(knotX + 4.5, knotY);
  ctx.lineTo(knotX, knotY + 4.5);
  ctx.lineTo(knotX - 4.5, knotY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Softly undulating twin silk ribbon tail trailing organically in the night breeze
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.88)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(knotX, knotY + 5);
  ctx.bezierCurveTo(
    knotX + tailSway1 * 0.65,
    knotY + 22,
    knotX + tailSway2 * 0.85,
    knotY + 40,
    knotX + tailSway3,
    knotY + 60,
  );
  ctx.stroke();

  // Delicate gold shimmer thread along the primary ribbon tail
  ctx.strokeStyle = 'rgba(244, 200, 112, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(knotX, knotY + 5);
  ctx.bezierCurveTo(
    knotX + tailSway1 * 0.65,
    knotY + 22,
    knotX + tailSway2 * 0.85,
    knotY + 40,
    knotX + tailSway3,
    knotY + 58,
  );
  ctx.stroke();

  // Secondary shorter crimson-gold tassel strands
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.82)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(knotX - 1.8, knotY + 5);
  ctx.quadraticCurveTo(knotX + tailSway1 * 0.45 - 3, knotY + 16, knotX + tailSway2 * 0.5 - 3, knotY + 26);
  ctx.moveTo(knotX + 1.8, knotY + 5);
  ctx.quadraticCurveTo(knotX + tailSway1 * 0.45 + 3, knotY + 16, knotX + tailSway2 * 0.5 + 3, knotY + 26);
  ctx.stroke();
  ctx.restore();

  // Top dark lacquered cap + antique-gold bevel
  ctx.fillStyle = '#29100f';
  ctx.strokeStyle = '#dca94e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, -31, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rounded traditional Chinese silk lantern body
  ctx.beginPath();
  ctx.moveTo(-17, 24);
  ctx.bezierCurveTo(-34, 12, -34, -18, -16, -31);
  ctx.quadraticCurveTo(0, -35, 16, -31);
  ctx.bezierCurveTo(34, -18, 34, 12, 17, 24);
  ctx.closePath();

  const silkGrad = ctx.createRadialGradient(0, 12, 3, 0, -2, 44);
  silkGrad.addColorStop(0, '#fff9df');
  silkGrad.addColorStop(0.24, '#ffd36e');
  silkGrad.addColorStop(0.56, '#eb7728');
  silkGrad.addColorStop(0.84, '#be2f24');
  silkGrad.addColorStop(1, '#7f181a');
  ctx.fillStyle = silkGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 218, 146, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Delicate horizontal bamboo rib rings & vertical silk seams
  ctx.strokeStyle = 'rgba(116, 26, 14, 0.42)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-8, 24);
  ctx.bezierCurveTo(-18, 8, -18, -16, -8, -31);
  ctx.moveTo(8, 24);
  ctx.bezierCurveTo(18, 8, 18, -16, 8, -31);
  ctx.moveTo(-26, -12);
  ctx.quadraticCurveTo(0, -7, 26, -12);
  ctx.moveTo(-28, 2);
  ctx.quadraticCurveTo(0, 7, 28, 2);
  ctx.moveTo(-24, 14);
  ctx.quadraticCurveTo(0, 19, 24, 14);
  ctx.stroke();

  // Bottom dark lacquered wooden ring & aperture
  ctx.fillStyle = '#29100f';
  ctx.strokeStyle = '#dca94e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 25, 17.5, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing inner burner flame at bottom aperture
  const flameGrad = ctx.createRadialGradient(0, 20, 1, 0, 20, 11 * flicker);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.45, '#ffe082');
  flameGrad.addColorStop(1, 'rgba(255, 160, 48, 0)');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.arc(0, 20, 11 * flicker, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function spawnFireworkRocket(
  width: number,
  height: number,
  patternIndex: number,
): FireworkRocket {
  // Frame the left & right outer sky corridors so bursts showcase the center lantern & blessing
  const useLeftSide = patternIndex % 2 === 0;
  const xFrac = useLeftSide
    ? 0.09 + Math.random() * 0.25
    : 0.66 + Math.random() * 0.25;

  const pattern = PATTERNS[patternIndex % PATTERNS.length] ?? 'peony_burst';
  const color =
    FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)] ?? '#fbbf24';

  const startX = xFrac * width;
  const startY = height * 0.76;
  const targetY = height * (0.12 + Math.random() * 0.26);

  return {
    x: startX,
    y: startY,
    vx: (Math.random() - 0.5) * 32,
    vy: -(290 + Math.random() * 110),
    targetY,
    color,
    pattern,
    trail: [],
  };
}

function explodeFireworkRocket(
  rocket: FireworkRocket,
  particles: FireworkParticle[],
): void {
  const secondaryColor =
    FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)] ?? '#ec4899';

  if (rocket.pattern === 'peony_burst') {
    const count = 46;
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_FIREWORK_PARTICLES) {
        break;
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = 72 + Math.random() * 115;
      particles.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.962,
        gravity: 54,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.7,
        radius: 1.6 + Math.random() * 1.4,
        color: i % 3 === 0 ? secondaryColor : rocket.color,
        pattern: 'peony_burst',
        twinklePhase: Math.random() * Math.PI * 2,
        trail: [{ x: rocket.x, y: rocket.y }],
      });
    }
    return;
  }

  if (rocket.pattern === 'sparkler_trails') {
    const count = 34;
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_FIREWORK_PARTICLES) {
        break;
      }
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const speed = 95 + Math.random() * 125;
      particles.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.955,
        gravity: 48,
        life: 0,
        maxLife: 1.5 + Math.random() * 0.75,
        radius: 1.8 + Math.random() * 1.1,
        color: i % 2 === 0 ? '#fde047' : rocket.color,
        pattern: 'sparkler_trails',
        twinklePhase: Math.random() * Math.PI * 2,
        trail: [{ x: rocket.x, y: rocket.y }],
      });
    }
    return;
  }

  // willow_cascade: graceful golden/amber weeping waterfall curtains
  const count = 40;
  for (let i = 0; i < count; i += 1) {
    if (particles.length >= MAX_FIREWORK_PARTICLES) {
      break;
    }
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
    const speed = 42 + Math.random() * 88;
    particles.push({
      x: rocket.x,
      y: rocket.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 22,
      drag: 0.972,
      gravity: 92,
      life: 0,
      maxLife: 2.1 + Math.random() * 0.85,
      radius: 1.5 + Math.random() * 1.1,
      color: i % 4 === 0 ? '#fb923c' : i % 2 === 0 ? '#fde047' : '#fbbf24',
      pattern: 'willow_cascade',
      twinklePhase: Math.random() * Math.PI * 2,
      trail: [{ x: rocket.x, y: rocket.y }],
    });
  }
}

/**
 * Full-viewport transparent HTML5 Canvas layered over the twilight sky photo.
 * Renders twinkling stars, Kathmandu Himalayan mountain silhouettes, drifting embers,
 * the rising hero paper sky lantern, and a continuous 3-pattern colorful Firework Climax.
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
    const valleyLights = createValleyLights(36);
    const trailSparks: LanternTrailSpark[] = [];
    const rockets: FireworkRocket[] = [];
    const fireworkParticles: FireworkParticle[] = [];

    let rafId = 0;
    let lastTime = performance.now();
    let sparkAccumulator = 0;
    let fireworkSpawnTimer = 0.25;
    let rocketCounter = 0;

    const render = (now: number): void => {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const timeSec = now / 1000;

      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling stars across the deep twilight dome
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

      // 2. Continuous Colorful Firework Climax (behind the hero lantern & blessing, above mountains)
      if (lanternReleasedRef.current) {
        fireworkSpawnTimer -= dtSec;
        if (fireworkSpawnTimer <= 0 && rockets.length < 4) {
          rockets.push(spawnFireworkRocket(width, height, rocketCounter));
          rocketCounter += 1;
          fireworkSpawnTimer = 0.78 + Math.random() * 0.75;
        }
      }

      // Update & draw rising firework rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const rocket = rockets[i];
        if (!rocket) {
          continue;
        }
        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 7) {
          rocket.trail.shift();
        }
        rocket.x += rocket.vx * dtSec;
        rocket.y += rocket.vy * dtSec;
        rocket.vy += 120 * dtSec;

        if (rocket.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = rocket.color;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          const first = rocket.trail[0];
          if (first) {
            ctx.moveTo(first.x, first.y);
            for (let t = 1; t < rocket.trail.length; t += 1) {
              const pt = rocket.trail[t];
              if (pt) {
                ctx.lineTo(pt.x, pt.y);
              }
            }
            ctx.lineTo(rocket.x, rocket.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (rocket.y <= rocket.targetY || rocket.vy >= -30) {
          explodeFireworkRocket(rocket, fireworkParticles);
          const boomIntensity =
            rocket.pattern === 'willow_cascade'
              ? 0.95
              : rocket.pattern === 'peony_burst'
                ? 0.85
                : 0.72;
          ambientMusic.playFireworkExplosion(boomIntensity);
          rockets.splice(i, 1);
        }
      }

      // Update & draw firework burst particles (peony_burst, sparkler_trails, willow_cascade)
      for (let i = fireworkParticles.length - 1; i >= 0; i -= 1) {
        const p = fireworkParticles[i];
        if (!p) {
          continue;
        }
        p.life += dtSec;
        if (p.life >= p.maxLife) {
          fireworkParticles.splice(i, 1);
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        const maxTrail = p.pattern === 'peony_burst' ? 4 : 8;
        if (p.trail.length > maxTrail) {
          p.trail.shift();
        }

        const dragFactor = Math.pow(p.drag, dtSec * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dtSec;
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;

        const lifeRatio = 1 - p.life / p.maxLife;
        const sparkleStrobe =
          p.pattern === 'sparkler_trails' || p.pattern === 'willow_cascade'
            ? 0.58 + 0.42 * Math.sin(timeSec * 22 + p.twinklePhase)
            : 1;
        const alpha = Math.max(0, lifeRatio * sparkleStrobe * 0.88);

        ctx.save();
        if (p.trail.length > 1) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.pattern === 'willow_cascade' ? p.radius * 0.85 : p.radius * 1.05;
          ctx.lineCap = 'round';
          ctx.globalAlpha = alpha * 0.65;
          ctx.beginPath();
          const startPt = p.trail[0];
          if (startPt) {
            ctx.moveTo(startPt.x, startPt.y);
            for (let t = 1; t < p.trail.length; t += 1) {
              const pt = p.trail[t];
              if (pt) {
                ctx.lineTo(pt.x, pt.y);
              }
            }
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.pattern === 'sparkler_trails' && lifeRatio > 0.4 ? '#fffdf2' : p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.7, p.radius * lifeRatio), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Kathmandu Himalayan mountain range silhouette along the lower horizon
      drawKathmanduMountains(ctx, width, height, valleyLights, timeSec);

      // 4. Subtle drifting embers / night-sky fireflies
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

      // 5. Released hero sky lantern + distant companion sky lanterns (always cleanly on top)
      if (lanternReleasedRef.current && releaseStartRef.current !== null) {
        const elapsed = (now - releaseStartRef.current) / 1000;

        const companionFade = Math.min(0.68, elapsed * 0.22);
        for (const dl of distantLanterns) {
          const lyFrac = (((dl.yFrac - elapsed * dl.speedFrac) % 0.78) + 0.78) % 0.78;
          const lx = dl.xFrac * width + Math.sin(timeSec * 0.55 + dl.phase) * 14;
          const ly = (0.06 + lyFrac) * height;
          drawChineseLantern(ctx, lx, ly, dl.scale, timeSec + dl.phase, companionFade);
        }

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

        drawChineseLantern(ctx, lanternX, lanternY, lanternScale, timeSec, fadeIn);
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
