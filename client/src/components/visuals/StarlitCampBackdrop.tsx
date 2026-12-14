import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { useId } from 'react';
import './StarlitCampBackdrop.css';

export interface StarlitCampBackdropProps {
  /** Softens the camp midground if needed */
  readonly subdued?: boolean;
  /** Pans the camp ridges, tent, fairy lights, and clearing downward out of view (upward sky tilt) */
  readonly panningDown?: boolean;
}

interface JugnuSpec {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly pulseDurationSec: number;
  readonly pulseDelaySec: number;
  readonly dx1: number;
  readonly dy1: number;
  readonly dx2: number;
  readonly dy2: number;
  readonly peakOpacity: number;
}

interface FairyBulbSpec {
  readonly id: number;
  readonly cx: number;
  readonly cy: number;
  readonly alt: boolean;
}

// 16 realistic chartreuse-gold jugnu (fireflies) floating across the clearing, near the tent, and around the table edges
const CAMP_JUGNU: readonly JugnuSpec[] = [
  { id: 1, leftPct: 6, topPct: 72, sizePx: 5.5, durationSec: 11.4, delaySec: -1.2, pulseDurationSec: 3.1, pulseDelaySec: -0.4, dx1: 22, dy1: -28, dx2: -10, dy2: -54, peakOpacity: 0.94 },
  { id: 2, leftPct: 14, topPct: 62, sizePx: 4.5, durationSec: 12.8, delaySec: -4.5, pulseDurationSec: 3.9, pulseDelaySec: -1.7, dx1: -18, dy1: -22, dx2: 16, dy2: -44, peakOpacity: 0.88 },
  { id: 3, leftPct: 21, topPct: 77, sizePx: 6, durationSec: 10.2, delaySec: -2.8, pulseDurationSec: 2.8, pulseDelaySec: -2.1, dx1: 26, dy1: -30, dx2: 8, dy2: -56, peakOpacity: 0.95 },
  { id: 4, leftPct: 28, topPct: 58, sizePx: 4.5, durationSec: 13.5, delaySec: -6.1, pulseDurationSec: 4.3, pulseDelaySec: -0.9, dx1: -16, dy1: -24, dx2: 18, dy2: -48, peakOpacity: 0.84 },
  { id: 5, leftPct: 36, topPct: 71, sizePx: 5, durationSec: 9.8, delaySec: -0.9, pulseDurationSec: 3.3, pulseDelaySec: -2.8, dx1: 18, dy1: -20, dx2: -14, dy2: -46, peakOpacity: 0.9 },
  { id: 6, leftPct: 48, topPct: 60, sizePx: 4.2, durationSec: 12.2, delaySec: -5.4, pulseDurationSec: 4.1, pulseDelaySec: -1.2, dx1: -20, dy1: -26, dx2: 14, dy2: -48, peakOpacity: 0.82 },
  { id: 7, leftPct: 61, topPct: 68, sizePx: 5.5, durationSec: 10.8, delaySec: -3.1, pulseDurationSec: 3.0, pulseDelaySec: -0.6, dx1: 22, dy1: -24, dx2: -10, dy2: -52, peakOpacity: 0.92 },
  { id: 8, leftPct: 71, topPct: 57, sizePx: 4.8, durationSec: 14.0, delaySec: -7.2, pulseDurationSec: 4.5, pulseDelaySec: -2.4, dx1: -22, dy1: -28, dx2: 12, dy2: -48, peakOpacity: 0.88 },
  { id: 9, leftPct: 80, topPct: 74, sizePx: 6, durationSec: 9.6, delaySec: -2.0, pulseDurationSec: 2.7, pulseDelaySec: -1.5, dx1: -16, dy1: -30, dx2: -26, dy2: -54, peakOpacity: 0.95 },
  { id: 10, leftPct: 89, topPct: 63, sizePx: 4.5, durationSec: 11.8, delaySec: -4.8, pulseDurationSec: 3.7, pulseDelaySec: -0.3, dx1: -20, dy1: -22, dx2: 10, dy2: -44, peakOpacity: 0.86 },
  { id: 11, leftPct: 94, topPct: 78, sizePx: 5.2, durationSec: 10.6, delaySec: -8.3, pulseDurationSec: 3.2, pulseDelaySec: -2.6, dx1: -24, dy1: -26, dx2: -8, dy2: -50, peakOpacity: 0.92 },
  { id: 12, leftPct: 18, topPct: 49, sizePx: 4, durationSec: 13.0, delaySec: -3.9, pulseDurationSec: 4.2, pulseDelaySec: -1.1, dx1: 16, dy1: -18, dx2: -14, dy2: -38, peakOpacity: 0.78 },
  { id: 13, leftPct: 84, topPct: 48, sizePx: 4, durationSec: 12.4, delaySec: -6.4, pulseDurationSec: 3.8, pulseDelaySec: -2.9, dx1: -14, dy1: -20, dx2: 14, dy2: -40, peakOpacity: 0.8 },
  { id: 14, leftPct: 11, topPct: 84, sizePx: 5, durationSec: 10.4, delaySec: -1.8, pulseDurationSec: 2.9, pulseDelaySec: -0.8, dx1: 20, dy1: -22, dx2: 6, dy2: -42, peakOpacity: 0.9 },
  { id: 15, leftPct: 74, topPct: 83, sizePx: 5, durationSec: 11.2, delaySec: -5.1, pulseDurationSec: 3.5, pulseDelaySec: -1.9, dx1: -18, dy1: -24, dx2: 12, dy2: -44, peakOpacity: 0.88 },
  { id: 16, leftPct: 39, topPct: 82, sizePx: 4.5, durationSec: 12.6, delaySec: -7.7, pulseDurationSec: 4.0, pulseDelaySec: -2.3, dx1: 14, dy1: -18, dx2: -16, dy2: -36, peakOpacity: 0.84 },
];

// Delicate string of warm fairy bulbs draped from the A-frame tent peak to the left pine
const FAIRY_BULBS: readonly FairyBulbSpec[] = [
  { id: 1, cx: 108, cy: 560, alt: false },
  { id: 2, cx: 132, cy: 578, alt: true },
  { id: 3, cx: 158, cy: 589, alt: false },
  { id: 4, cx: 186, cy: 593, alt: true },
  { id: 5, cx: 214, cy: 588, alt: false },
  { id: 6, cx: 240, cy: 577, alt: true },
  { id: 7, cx: 263, cy: 562, alt: false },
];

/**
 * Cozy Starlit Mountain Camp environment for Stage 3:
 * - Deep twilight indigo-violet sky fading into a warm amber dusk glow along mountain ridges
 * - Layered dark pine silhouettes flanking an elevated mountain clearing
 * - Off-center left pitched canvas A-frame tent with tied-back flap, glowing warm amber interior,
 *   and a delicate fairy-light string stretched toward a nearby pine
 * - 12 softly drifting golden fireflies animated purely with CSS transform & opacity
 */
export function StarlitCampBackdrop({
  subdued = false,
  panningDown = false,
}: StarlitCampBackdropProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: panningDown ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: panningDown ? 1.4 : 1.0, ease: 'easeInOut' }}
      className={`starlit-camp-backdrop ${subdued ? 'starlit-camp-backdrop--subdued' : ''}`}
    >
      <div className="starlit-camp-dusk-glow" />

      {/* Camera-tilt layer: mountain ridges, pines, glowing A-frame tent & fairy bulbs glide down out of viewport */}
      <motion.div
        className="absolute inset-0"
        initial={{ y: 0 }}
        animate={{ y: panningDown ? '100vh' : 0 }}
        transition={{ duration: 1.4, ease: 'easeInOut' }}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
          className="starlit-camp-scene-svg"
        >
        <defs>
          <linearGradient id={`ridge-far-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#262047" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#12112a" stopOpacity="0.98" />
          </linearGradient>

          <linearGradient id={`ridge-mid-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#181533" />
            <stop offset="100%" stopColor="#0c0c1f" />
          </linearGradient>

          <linearGradient id={`camp-ground-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#121322" />
            <stop offset="55%" stopColor="#0a0b15" />
            <stop offset="100%" stopColor="#06070d" />
          </linearGradient>

          <linearGradient id={`tent-canvas-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4c3834" />
            <stop offset="48%" stopColor="#352527" />
            <stop offset="100%" stopColor="#20161d" />
          </linearGradient>

          <radialGradient id={`tent-interior-${uid}`} cx="50%" cy="62%" r="62%">
            <stop offset="0%" stopColor="#fff7d6" />
            <stop offset="32%" stopColor="#ffca64" />
            <stop offset="68%" stopColor="#df7c2a" />
            <stop offset="100%" stopColor="#6c2d17" />
          </radialGradient>

          <radialGradient id={`tent-spill-${uid}`} cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="rgba(255, 198, 92, 0.42)" />
            <stop offset="55%" stopColor="rgba(232, 134, 48, 0.16)" />
            <stop offset="100%" stopColor="rgba(232, 134, 48, 0)" />
          </radialGradient>

          <radialGradient id={`bulb-halo-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff9db" stopOpacity="0.98" />
            <stop offset="38%" stopColor="#fbbf24" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Far twilight mountain silhouettes */}
        <path
          d="M 0 650 L 0 530 L 140 462 L 285 512 L 435 426 L 590 494 L 745 438 L 910 502 L 1085 422 L 1255 486 L 1380 448 L 1440 482 L 1440 900 L 0 900 Z"
          fill={`url(#ridge-far-${uid})`}
        />

        {/* Mid mountain ridge catching a faint warm amber rim */}
        <path
          d="M 0 700 L 0 594 L 185 546 L 340 584 L 520 534 L 700 586 L 880 542 L 1060 588 L 1240 532 L 1440 578 L 1440 900 L 0 900 Z"
          fill={`url(#ridge-mid-${uid})`}
          stroke="rgba(244, 166, 98, 0.16)"
          strokeWidth="1.5"
        />

        {/* Camp hillside clearing */}
        <path
          d="M 0 682 Q 360 650 740 676 Q 1120 702 1440 664 L 1440 900 L 0 900 Z"
          fill={`url(#camp-ground-${uid})`}
        />

        {/* Distant & Midground Dark Pine Tree Silhouettes (left & right framing) */}
        <g fill="#0c0e1c">
          {/* Left tall pine anchoring the fairy lights */}
          <path d="M 96 688 L 96 520 L 66 572 L 82 572 L 54 620 L 76 620 L 44 676 L 148 676 L 116 620 L 138 620 L 110 572 L 126 572 L 96 520 Z" />
          <path d="M 38 692 L 38 564 L 16 606 L 28 606 L 6 648 L 24 648 L 0 692 L 76 692 L 52 648 L 68 648 L 48 606 L 60 606 L 38 564 Z" opacity="0.88" />
          <path d="M 162 678 L 162 592 L 144 624 L 154 624 L 136 654 L 148 654 L 130 684 L 194 684 L 176 654 L 188 654 L 170 624 L 180 624 L 162 592 Z" opacity="0.72" />

          {/* Right flank pine cluster */}
          <path d="M 1344 686 L 1344 516 L 1314 568 L 1330 568 L 1302 618 L 1322 618 L 1290 678 L 1398 678 L 1366 618 L 1386 618 L 1358 568 L 1374 568 L 1344 516 Z" />
          <path d="M 1272 688 L 1272 566 L 1248 608 L 1260 608 L 1236 648 L 1252 648 L 1228 688 L 1316 688 L 1292 648 L 1308 648 L 1284 608 L 1296 608 L 1272 566 Z" opacity="0.86" />
          <path d="M 1208 688 L 1208 602 L 1190 632 L 1200 632 L 1182 662 L 1194 662 L 1178 690 L 1238 690 L 1222 662 L 1234 662 L 1216 632 L 1226 632 L 1208 602 Z" opacity="0.68" />
        </g>

        {/* Warm Ambient Ground Spill Radiating From the Open A-Frame Tent */}
        <ellipse
          cx="322"
          cy="684"
          rx="148"
          ry="34"
          fill={`url(#tent-spill-${uid})`}
          className="starlit-camp-tent-glow"
        />

        {/* Delicate String of Warm Fairy Bulbs from Left Pine (96, 550) to Tent Peak (286, 554) */}
        <g>
          <path
            d="M 96 548 Q 188 612 286 554"
            fill="none"
            stroke="rgba(186, 168, 148, 0.42)"
            strokeWidth="1.25"
          />
          {FAIRY_BULBS.map((bulb) => (
            <g
              key={bulb.id}
              className={`starlit-camp-fairy-bulb ${
                bulb.alt ? 'starlit-camp-fairy-bulb--alt' : ''
              }`}
            >
              <circle cx={bulb.cx} cy={bulb.cy + 3} r="12" fill={`url(#bulb-halo-${uid})`} />
              <circle cx={bulb.cx} cy={bulb.cy + 3} r="2.7" fill="#fffbeb" />
            </g>
          ))}
        </g>

        {/* Cozy Midground Pitched A-Frame Canvas Tent (off-center left so cake remains unobstructed) */}
        <g>
          {/* Tent guy-lines staked into the hillside */}
          <line x1="286" y1="554" x2="210" y2="674" stroke="rgba(196, 174, 146, 0.3)" strokeWidth="1" />
          <line x1="396" y1="566" x2="462" y2="672" stroke="rgba(196, 174, 146, 0.28)" strokeWidth="1" />

          {/* Back pitched canvas roof slope */}
          <path
            d="M 286 554 L 396 566 L 444 672 L 354 678 Z"
            fill={`url(#tent-canvas-${uid})`}
            stroke="rgba(244, 198, 128, 0.22)"
            strokeWidth="1.1"
          />

          {/* Subtle warm lantern light shining softly through the stretched side canvas */}
          <path
            d="M 288 558 L 390 568 L 430 668 L 352 674 Z"
            fill="rgba(246, 162, 62, 0.14)"
            className="starlit-camp-tent-glow"
          />

          {/* Front A-frame triangle facade */}
          <path
            d="M 286 554 L 222 676 L 354 678 Z"
            fill="#281a21"
            stroke="rgba(235, 194, 134, 0.34)"
            strokeWidth="1.2"
          />

          {/* Warm Glowing Open Tent Interior (flap tied back) */}
          <path
            d="M 286 565 L 244 676 L 332 677 Z"
            fill={`url(#tent-interior-${uid})`}
            className="starlit-camp-tent-glow"
          />

          {/* Tied-back canvas entry flaps framing the glowing interior */}
          <path
            d="M 286 562 C 272 598, 256 626, 232 648 L 244 676 L 222 676 Z"
            fill="#432f2e"
            stroke="rgba(245, 206, 148, 0.32)"
            strokeWidth="1"
          />
          <path
            d="M 286 562 C 302 598, 318 626, 344 648 L 332 677 L 354 678 Z"
            fill="#3a2729"
            stroke="rgba(245, 206, 148, 0.28)"
            strokeWidth="1"
          />

          {/* Hanging interior camp lantern silhouette & incandescent bulb */}
          <line x1="286" y1="564" x2="286" y2="594" stroke="#5b321b" strokeWidth="1.4" />
          <circle
            cx="286"
            cy="600"
            r="14"
            fill={`url(#bulb-halo-${uid})`}
            className="starlit-camp-tent-glow"
          />
          <rect x="282" y="594" width="8" height="11" rx="3" fill="#fffbeb" />

          {/* Wooden ridge pole tip & front pole */}
          <line x1="286" y1="548" x2="286" y2="564" stroke="#7c5638" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="286" y1="554" x2="398" y2="566" stroke="#6f4c34" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        </svg>
      </motion.div>

      {/* 16 Pure-CSS 60fps Chartreuse-Gold Jugnu (Fireflies) */}
      <div className="starlit-camp-fireflies">
        {CAMP_JUGNU.map((ff) => {
          const orbitStyle = {
            left: `${ff.leftPct}%`,
            top: `${ff.topPct}%`,
            width: `${ff.sizePx}px`,
            height: `${ff.sizePx}px`,
            '--ff-duration': `${ff.durationSec}s`,
            '--ff-delay': `${ff.delaySec}s`,
            '--ff-dx1': `${ff.dx1}px`,
            '--ff-dy1': `${ff.dy1}px`,
            '--ff-dx2': `${ff.dx2}px`,
            '--ff-dy2': `${ff.dy2}px`,
          } as CSSProperties;

          const coreStyle = {
            '--ff-pulse-dur': `${ff.pulseDurationSec}s`,
            '--ff-pulse-delay': `${ff.pulseDelaySec}s`,
            '--ff-opacity': ff.peakOpacity,
          } as CSSProperties;

          return (
            <span key={ff.id} className="starlit-camp-jugnu-orbit" style={orbitStyle}>
              <span className="starlit-camp-jugnu-core" style={coreStyle} />
            </span>
          );
        })}
      </div>
    </motion.div>
  );
}
