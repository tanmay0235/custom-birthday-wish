import { motion } from 'framer-motion';
import { useId } from 'react';
import birthdayGirlPhoto from '../../assets/birthday-girl.jpg';
import './CloudPortraitShowcase.css';

interface SparkleOrb {
  readonly id: number;
  readonly leftPct: number;
  readonly bottomPct: number;
  readonly sizePx: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly color: string;
}

interface ConfettiRibbon {
  readonly id: number;
  readonly leftPct: number;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly color: string;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly swayPx: number;
  readonly spinDeg: number;
}

/**
 * Floating golden sparkles placed strictly around the perimeter of the portrait
 * medallion so her face remains completely unobstructed.
 */
const PERIMETER_SPARKLES: readonly SparkleOrb[] = [
  { id: 1, leftPct: 16, bottomPct: 26, sizePx: 5, delaySec: 0.4, durationSec: 4.8, color: '#fff3c4' },
  { id: 2, leftPct: 23, bottomPct: 58, sizePx: 4, delaySec: 1.2, durationSec: 5.4, color: '#fbbf24' },
  { id: 3, leftPct: 12, bottomPct: 42, sizePx: 6, delaySec: 2.1, durationSec: 5.9, color: '#fde68a' },
  { id: 4, leftPct: 27, bottomPct: 18, sizePx: 3.5, delaySec: 0.9, durationSec: 4.4, color: '#fb923c' },
  { id: 5, leftPct: 73, bottomPct: 20, sizePx: 4, delaySec: 0.6, durationSec: 5.1, color: '#fff3c4' },
  { id: 6, leftPct: 82, bottomPct: 38, sizePx: 5.5, delaySec: 1.5, durationSec: 4.9, color: '#fde047' },
  { id: 7, leftPct: 78, bottomPct: 62, sizePx: 4, delaySec: 2.3, durationSec: 5.6, color: '#fbbf24' },
  { id: 8, leftPct: 88, bottomPct: 28, sizePx: 4.5, delaySec: 1.0, durationSec: 5.2, color: '#f59e0b' },
  { id: 9, leftPct: 32, bottomPct: 80, sizePx: 3.5, delaySec: 1.8, durationSec: 4.7, color: '#fff7d6' },
  { id: 10, leftPct: 68, bottomPct: 82, sizePx: 4, delaySec: 0.8, durationSec: 5.0, color: '#fde68a' },
];

/**
 * Slow-falling gold & saffron celebration ribbons restricted strictly to the
 * left (3%–21%) and right (79%–97%) outer edges of the viewport.
 */
const EDGE_RIBBONS: readonly ConfettiRibbon[] = [
  { id: 1, leftPct: 4, widthPx: 5, heightPx: 14, color: '#fde047', delaySec: 0.2, durationSec: 8.5, swayPx: 16, spinDeg: 280 },
  { id: 2, leftPct: 9, widthPx: 4, heightPx: 12, color: '#f59e0b', delaySec: 2.1, durationSec: 9.4, swayPx: -18, spinDeg: -320 },
  { id: 3, leftPct: 14, widthPx: 5, heightPx: 15, color: '#fb923c', delaySec: 4.0, durationSec: 8.8, swayPx: 14, spinDeg: 240 },
  { id: 4, leftPct: 19, widthPx: 4, heightPx: 11, color: '#fef08a', delaySec: 1.3, durationSec: 10.2, swayPx: -12, spinDeg: -260 },
  { id: 5, leftPct: 7, widthPx: 4, heightPx: 13, color: '#f5c26b', delaySec: 5.6, durationSec: 9.1, swayPx: 15, spinDeg: 300 },
  { id: 6, leftPct: 81, widthPx: 4, heightPx: 12, color: '#fde047', delaySec: 0.8, durationSec: 9.6, swayPx: -14, spinDeg: -290 },
  { id: 7, leftPct: 86, widthPx: 5, heightPx: 15, color: '#fb923c', delaySec: 2.8, durationSec: 8.4, swayPx: 18, spinDeg: 260 },
  { id: 8, leftPct: 91, widthPx: 4, heightPx: 13, color: '#f59e0b', delaySec: 4.7, durationSec: 9.9, swayPx: -16, spinDeg: -310 },
  { id: 9, leftPct: 95, widthPx: 5, heightPx: 14, color: '#fef08a', delaySec: 1.7, durationSec: 8.9, swayPx: 12, spinDeg: 270 },
  { id: 10, leftPct: 83, widthPx: 4, heightPx: 11, color: '#f5c26b', delaySec: 6.1, durationSec: 10.4, swayPx: -15, spinDeg: 250 },
];

interface BalloonSpec {
  readonly id: string;
  readonly className: string;
  readonly topColor: string;
  readonly midColor: string;
  readonly bottomColor: string;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly swayDir: 1 | -1;
}

const FLOATING_BALLOONS: readonly BalloonSpec[] = [
  {
    id: 'gold-l1',
    className: 'cloud-balloon--l1',
    topColor: '#fff4c9',
    midColor: '#eab854',
    bottomColor: '#9b6416',
    durationSec: 4.8,
    delaySec: 0,
    swayDir: 1,
  },
  {
    id: 'rose-l2',
    className: 'cloud-balloon--l2',
    topColor: '#ffe0ea',
    midColor: '#e288a4',
    bottomColor: '#923a58',
    durationSec: 5.4,
    delaySec: 0.7,
    swayDir: -1,
  },
  {
    id: 'ivory-l3',
    className: 'cloud-balloon--l3',
    topColor: '#ffffff',
    midColor: '#f2e6ce',
    bottomColor: '#b59f79',
    durationSec: 5.9,
    delaySec: 1.2,
    swayDir: 1,
  },
  {
    id: 'amber-r1',
    className: 'cloud-balloon--r1',
    topColor: '#ffebc2',
    midColor: '#f09b42',
    bottomColor: '#9e4714',
    durationSec: 5.0,
    delaySec: 0.4,
    swayDir: -1,
  },
  {
    id: 'rose-r2',
    className: 'cloud-balloon--r2',
    topColor: '#ffe7dc',
    midColor: '#e89b8d',
    bottomColor: '#9c4b42',
    durationSec: 5.6,
    delaySec: 1.0,
    swayDir: 1,
  },
];

function StylizedBalloonSvg({
  uid,
  balloon,
}: {
  readonly uid: string;
  readonly balloon: BalloonSpec;
}) {
  const gradId = `balloon-${balloon.id}-${uid}`;
  return (
    <svg viewBox="0 0 64 136" className="h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor={balloon.topColor} />
          <stop offset="52%" stopColor={balloon.midColor} />
          <stop offset="100%" stopColor={balloon.bottomColor} />
        </radialGradient>
      </defs>
      {/* Delicate drifting balloon string */}
      <path
        d="M 32 74 Q 26 92 34 108 T 30 134"
        fill="none"
        stroke="rgba(245, 226, 184, 0.55)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Tied knot */}
      <polygon points="29,73 35,73 32,68" fill={balloon.bottomColor} />
      {/* Glossy teardrop balloon body */}
      <path
        d="M 32 6 C 14 6, 4 21, 4 38 C 4 56, 18 67, 32 70 C 46 67, 60 56, 60 38 C 60 21, 50 6, 32 6 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(255, 248, 224, 0.35)"
        strokeWidth="0.9"
      />
      {/* Soft glass highlight oval */}
      <ellipse
        cx="21"
        cy="25"
        rx="5.5"
        ry="10"
        transform="rotate(-20 21 25)"
        fill="rgba(255, 255, 255, 0.42)"
      />
    </svg>
  );
}

function TwilightCloudSvg({
  gradientId,
  rimId,
  variant,
}: {
  readonly gradientId: string;
  readonly rimId: string;
  readonly variant: 'wide' | 'billow';
}) {
  const pathD =
    variant === 'wide'
      ? 'M 22 92 C 8 92, 2 80, 10 68 C 16 58, 30 56, 38 60 C 44 40, 68 28, 92 36 C 106 18, 140 16, 160 32 C 178 24, 206 32, 214 52 C 228 50, 244 60, 246 74 C 248 86, 238 92, 224 92 Z'
      : 'M 18 94 C 6 94, 2 80, 12 68 C 20 58, 34 58, 44 62 C 52 38, 82 26, 108 38 C 126 22, 162 24, 178 44 C 194 40, 216 48, 224 64 C 236 66, 244 76, 240 86 C 236 92, 228 94, 218 94 Z';

  return (
    <svg viewBox="0 0 256 104" className="h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="rgba(246, 198, 114, 0.34)" />
          <stop offset="32%" stopColor="rgba(54, 48, 98, 0.72)" />
          <stop offset="72%" stopColor="rgba(24, 26, 62, 0.86)" />
          <stop offset="100%" stopColor="rgba(10, 12, 32, 0.94)" />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255, 222, 148, 0.05)" />
          <stop offset="50%" stopColor="rgba(255, 226, 154, 0.55)" />
          <stop offset="100%" stopColor="rgba(255, 222, 148, 0.05)" />
        </linearGradient>
      </defs>
      <path d={pathD} fill={`url(#${gradientId})`} stroke={`url(#${rimId})`} strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Final Stage 4 floating cloud-nestled birthday portrait showcase:
 * - Rises smoothly upward from below (y: 120 -> 0, scale: 0.82 -> 1, blur: 8px -> 0)
 * - Ornate circular glass-and-gold medallion with breathing golden halo
 * - 4 layered translucent twilight clouds drifting gently on alternating 10–14s loops
 * - Outer-edge slow-falling gold & saffron ribbons + floating golden perimeter sparkles
 */
export function CloudPortraitShowcase() {
  const uid = useId().replace(/:/g, '');

  return (
    <>
      {/* Delicate slow-falling gold & saffron ribbons strictly along outer viewport edges */}
      <div className="cloud-ribbon-field" aria-hidden="true">
        {EDGE_RIBBONS.map((ribbon) => (
          <motion.span
            key={ribbon.id}
            className="cloud-ribbon"
            style={{
              left: `${ribbon.leftPct}%`,
              width: `${ribbon.widthPx}px`,
              height: `${ribbon.heightPx}px`,
              backgroundColor: ribbon.color,
              boxShadow: `0 0 8px ${ribbon.color}`,
            }}
            initial={{ y: -24, x: 0, rotate: 0, opacity: 0 }}
            animate={{
              y: ['0vh', '108vh'],
              x: [0, ribbon.swayPx, -ribbon.swayPx * 0.6, ribbon.swayPx * 0.4],
              rotate: [0, ribbon.spinDeg],
              opacity: [0, 0.82, 0.72, 0],
            }}
            transition={{
              duration: ribbon.durationSec,
              delay: ribbon.delaySec,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
      </div>

      {/* Rising cloud-nestled portrait medallion showcase */}
      <motion.div
        className="cloud-showcase-root"
        initial={{ y: 120, scale: 0.82, opacity: 0, filter: 'blur(8px)' }}
        animate={{ y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' }}
        transition={{ duration: 1.35, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="cloud-showcase-stage">
          {/* Warm breathing golden halo behind the medallion */}
          <div className="cloud-medallion-halo" aria-hidden="true" />

          {/* 5 Floating Stylized Birthday Balloons flanking left & right edges */}
          {FLOATING_BALLOONS.map((balloon) => (
            <motion.div
              key={balloon.id}
              className={`cloud-balloon ${balloon.className}`}
              animate={{
                y: [-6, 6, -6],
                rotate:
                  balloon.swayDir === 1 ? [-3, 3, -3] : [3, -3, 3],
              }}
              transition={{
                duration: balloon.durationSec,
                delay: balloon.delaySec,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <StylizedBalloonSvg uid={uid} balloon={balloon} />
            </motion.div>
          ))}

          {/* Back Cloud Layer 1 — Parts softly leftward on entrance to unveil the medallion */}
          <motion.div
            className="cloud-layer cloud-layer--back-left"
            initial={{ x: 46, opacity: 0 }}
            animate={{ x: [-16, 16, -16], opacity: 1 }}
            transition={{
              opacity: { duration: 1.1, ease: 'easeOut' },
              x: { duration: 13.5, repeat: Infinity, ease: 'easeInOut' },
            }}
          >
            <TwilightCloudSvg
              gradientId={`cloud-bg-l-${uid}`}
              rimId={`cloud-rim-l-${uid}`}
              variant="wide"
            />
          </motion.div>

          {/* Back Cloud Layer 2 — Parts softly rightward on entrance to unveil the medallion */}
          <motion.div
            className="cloud-layer cloud-layer--back-right"
            initial={{ x: -46, opacity: 0 }}
            animate={{ x: [16, -16, 16], opacity: 1 }}
            transition={{
              opacity: { duration: 1.1, ease: 'easeOut' },
              x: { duration: 11.8, repeat: Infinity, ease: 'easeInOut' },
            }}
          >
            <TwilightCloudSvg
              gradientId={`cloud-bg-r-${uid}`}
              rimId={`cloud-rim-r-${uid}`}
              variant="billow"
            />
          </motion.div>

          {/* Ornate Circular Glass-and-Gold Medallion + Top Semicircle "HAPPY BIRTHDAY" Arc */}
          <motion.div
            className="relative z-20 flex items-center justify-center"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Top Semicircle Curved "HAPPY BIRTHDAY" SVG TextPath crowning the medallion */}
            <svg
              viewBox="0 0 320 320"
              className="cloud-medallion-arc-svg"
              aria-hidden="true"
            >
              <defs>
                <path
                  id={`hb-top-arc-${uid}`}
                  d="M 32,160 A 128,128 0 0,1 288,160"
                />
                <filter
                  id={`hb-arc-glow-${uid}`}
                  x="-20%"
                  y="-20%"
                  width="140%"
                  height="140%"
                >
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <text
                className="cloud-medallion-arc-text"
                filter={`url(#hb-arc-glow-${uid})`}
              >
                <textPath
                  href={`#hb-top-arc-${uid}`}
                  startOffset="50%"
                  textAnchor="middle"
                >
                  ✦ HAPPY BIRTHDAY ✦
                </textPath>
              </text>
            </svg>

            <div className="cloud-medallion-frame">
              <div className="cloud-medallion-filigree" aria-hidden="true" />
              <div className="cloud-medallion-glass-ring">
                <div className="cloud-medallion-photo-wrap">
                  <img
                    src={birthdayGirlPhoto}
                    alt="Birthday celebration portrait nestled in twilight clouds"
                    className="cloud-medallion-photo"
                  />
                  <div className="cloud-medallion-sheen" aria-hidden="true" />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Front Cloud Layer 3 (Lower-Left Cushion Cloud cradling medallion base) */}
          <motion.div
            className="cloud-layer cloud-layer--front-left"
            animate={{ x: [-14, 14, -14] }}
            transition={{ duration: 10.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <TwilightCloudSvg
              gradientId={`cloud-fg-l-${uid}`}
              rimId={`cloud-fg-rim-l-${uid}`}
              variant="billow"
            />
          </motion.div>

          {/* Front Cloud Layer 4 (Lower-Right Cushion Cloud cradling medallion base) */}
          <motion.div
            className="cloud-layer cloud-layer--front-right"
            animate={{ x: [15, -15, 15] }}
            transition={{ duration: 13.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <TwilightCloudSvg
              gradientId={`cloud-fg-r-${uid}`}
              rimId={`cloud-fg-rim-r-${uid}`}
              variant="wide"
            />
          </motion.div>

          {/* Gentle rising golden sparkles / bokeh motes around the portrait perimeter */}
          {PERIMETER_SPARKLES.map((orb) => (
            <motion.span
              key={orb.id}
              aria-hidden="true"
              className="cloud-sparkle"
              style={{
                left: `${orb.leftPct}%`,
                bottom: `${orb.bottomPct}%`,
                width: `${orb.sizePx}px`,
                height: `${orb.sizePx}px`,
                backgroundColor: orb.color,
                boxShadow: `0 0 12px ${orb.color}`,
              }}
              animate={{
                y: [0, -44, -76],
                opacity: [0, 0.92, 0],
                scale: [0.6, 1.25, 0.4],
              }}
              transition={{
                duration: orb.durationSec,
                delay: orb.delaySec,
                repeat: Infinity,
                ease: 'easeOut',
              }}
            />
          ))}
        </div>
      </motion.div>
    </>
  );
}
