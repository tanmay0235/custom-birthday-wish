import { motion } from 'framer-motion';
import { useId, type RefObject } from 'react';
import './BirthdayCakeSvg.css';

export const CAKE_CANDLE_COUNT = 3;

export interface BirthdayCakeSvgProps {
  /** Normalized 0..1 blow accumulation driving flame tilt, stretch, and dimming */
  readonly blowProgress: number;
  /** Per-candle lit state (length 3), allowing each candle to ignite independently */
  readonly litCandles: readonly boolean[];
  readonly extinguished: boolean;
  readonly activeBlowing: boolean;
  /** Pulses a warm target halo around each remaining unlit wick while a lit match approaches */
  readonly highlightWicks?: boolean;
  /** Individual DOM refs anchored over each candle's wick tip for matchbox intersection */
  readonly wickRefs?: readonly RefObject<HTMLDivElement>[];
  readonly className?: string;
}

interface CandleSpec {
  readonly id: number;
  readonly x: number;
  readonly baseY: number;
  readonly height: number;
  readonly phaseDelay: number;
  readonly windBias: number;
}

type RosettePaletteKey = 'dustyRose' | 'warmPeach' | 'vanillaCream';

interface RosetteSpec {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly scale: number;
  readonly rotate: number;
  readonly palette: RosettePaletteKey;
}

interface LeafSpec {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly rotate: number;
  readonly scale: number;
}

interface BlossomSpec {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly scale: number;
  readonly rotate: number;
}

interface FallenPetalSpec {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly rotate: number;
  readonly scale: number;
  readonly fill: string;
}

interface RosetteColors {
  readonly shadow: string;
  readonly outer: string;
  readonly mid: string;
  readonly inner: string;
  readonly highlight: string;
}

const ROSETTE_PALETTES: Record<RosettePaletteKey, RosetteColors> = {
  dustyRose: {
    shadow: '#9e5d64',
    outer: '#c98289',
    mid: '#dfa2a6',
    inner: '#efc1c3',
    highlight: '#f9e0df',
  },
  warmPeach: {
    shadow: '#b17257',
    outer: '#d9987a',
    mid: '#eab597',
    inner: '#f6d2ba',
    highlight: '#fdf0e4',
  },
  vanillaCream: {
    shadow: '#bfa98e',
    outer: '#dfd0ba',
    mid: '#efe3d1',
    inner: '#f9f2e6',
    highlight: '#fffdf8',
  },
};

const CANDLES: readonly CandleSpec[] = [
  { id: 1, x: 148, baseY: 154, height: 52, phaseDelay: 0.0, windBias: 0.94 },
  { id: 2, x: 200, baseY: 150, height: 60, phaseDelay: 0.08, windBias: 1.0 },
  { id: 3, x: 252, baseY: 154, height: 52, phaseDelay: 0.16, windBias: 1.06 },
];

// Asymmetric hand-piped sage leaves tucked naturally behind the floral cascade
const BOTANICAL_LEAVES: readonly LeafSpec[] = [
  // Upper-left crown cluster foliage
  { id: 'leaf-1', x: 115, y: 162, rotate: -138, scale: 0.85 },
  { id: 'leaf-2', x: 136, y: 177, rotate: -32, scale: 0.92 },
  { id: 'leaf-3', x: 121, y: 185, rotate: 148, scale: 0.78 },
  // Mid-tier cascade seam foliage
  { id: 'leaf-4', x: 130, y: 215, rotate: -152, scale: 1.05 },
  { id: 'leaf-5', x: 168, y: 207, rotate: -22, scale: 0.96 },
  { id: 'leaf-6', x: 184, y: 229, rotate: 28, scale: 0.95 },
  { id: 'leaf-7', x: 142, y: 243, rotate: 135, scale: 0.9 },
  // Lower-right delicate accent spray
  { id: 'leaf-8', x: 252, y: 263, rotate: -36, scale: 0.86 },
  { id: 'leaf-9', x: 282, y: 271, rotate: 16, scale: 0.78 },
];

// Asymmetric cascading buttercream rosettes (left-to-center diagonal flow like a bespoke patisserie cake)
const BUTTERCREAM_ROSETTES: readonly RosetteSpec[] = [
  // Upper tier left shoulder
  { id: 'rose-1', cx: 126, cy: 171, scale: 0.72, rotate: -14, palette: 'dustyRose' },
  { id: 'rose-2', cx: 143, cy: 183, scale: 0.58, rotate: 22, palette: 'warmPeach' },
  // Tier seam main lush cluster
  { id: 'rose-3', cx: 144, cy: 218, scale: 1.04, rotate: -8, palette: 'dustyRose' },
  { id: 'rose-4', cx: 168, cy: 222, scale: 0.84, rotate: 34, palette: 'warmPeach' },
  { id: 'rose-5', cx: 126, cy: 229, scale: 0.72, rotate: -40, palette: 'vanillaCream' },
  { id: 'rose-6', cx: 156, cy: 238, scale: 0.74, rotate: 18, palette: 'dustyRose' },
  // Lower-right subtle balancing bloom near base
  { id: 'rose-7', cx: 266, cy: 268, scale: 0.66, rotate: 12, palette: 'warmPeach' },
  { id: 'rose-8', cx: 249, cy: 275, scale: 0.52, rotate: -25, palette: 'vanillaCream' },
];

// Delicate tiny white chamomile/jasmine blossoms accenting the cluster edges
const CHAMOMILE_BLOSSOMS: readonly BlossomSpec[] = [
  { id: 'blossom-1', cx: 114, cy: 179, scale: 0.74, rotate: 12 },
  { id: 'blossom-2', cx: 158, cy: 199, scale: 0.82, rotate: 28 },
  { id: 'blossom-3', cx: 187, cy: 218, scale: 0.86, rotate: -16 },
  { id: 'blossom-4', cx: 134, cy: 245, scale: 0.76, rotate: 42 },
  { id: 'blossom-5', cx: 175, cy: 246, scale: 0.7, rotate: 5 },
  { id: 'blossom-6', cx: 281, cy: 262, scale: 0.72, rotate: 18 },
];

// Scattered loose rose petals resting organically on the ceramic cake stand platter
const FALLEN_PETALS: readonly FallenPetalSpec[] = [
  { id: 'petal-1', x: 108, y: 299, rotate: -22, scale: 0.95, fill: '#d8969b' },
  { id: 'petal-2', x: 124, y: 304, rotate: 18, scale: 0.78, fill: '#ebb8a0' },
  { id: 'petal-3', x: 294, y: 298, rotate: 32, scale: 0.88, fill: '#dca0a5' },
];

// Scalloped buttercream shell piping positions along each tier rim
const BOTTOM_SCALLOPS: readonly number[] = Array.from({ length: 17 }, (_, i) => 84 + i * 14.5);
const LOWER_TOP_SCALLOPS: readonly number[] = Array.from({ length: 16 }, (_, i) => 86 + i * 15.2);
const UPPER_BASE_SCALLOPS: readonly number[] = Array.from({ length: 12 }, (_, i) => 122 + i * 14.2);
const UPPER_TOP_SCALLOPS: readonly number[] = Array.from({ length: 12 }, (_, i) => 122 + i * 14.2);

function SageLeaf({ x, y, rotate, scale }: LeafSpec) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path
        d="M 0 0 C 6 -7, 17 -8, 25 -1 C 17 7, 6 7, 0 0 Z"
        fill="#6e8266"
        stroke="#52644c"
        strokeWidth="0.6"
      />
      <path d="M 1 0 C 7 -5, 16 -5.5, 23 -1 C 15 1.5, 7 1, 1 0 Z" fill="#8fa485" fillOpacity="0.65" />
      <path
        d="M 2 0 Q 12 -1, 21 -0.8"
        fill="none"
        stroke="#b2c3a8"
        strokeWidth="0.7"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
    </g>
  );
}

function ButtercreamRosette({ cx, cy, scale, rotate, palette }: RosetteSpec) {
  const c = ROSETTE_PALETTES[palette];
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate}) scale(${scale})`}>
      {/* Soft shadow cast onto buttercream tier */}
      <ellipse cx="1.5" cy="3.5" rx="14.5" ry="12.5" fill="rgba(78, 48, 44, 0.2)" />
      {/* Outer lush piped petals */}
      <circle cx="-6" cy="-4.5" r="7.4" fill={c.outer} stroke={c.shadow} strokeWidth="0.45" />
      <circle cx="5.5" cy="-5" r="7.2" fill={c.outer} stroke={c.shadow} strokeWidth="0.45" />
      <circle cx="7.5" cy="3.5" r="7.0" fill={c.outer} stroke={c.shadow} strokeWidth="0.45" />
      <circle cx="-1" cy="6.8" r="7.2" fill={c.outer} stroke={c.shadow} strokeWidth="0.45" />
      <circle cx="-7.5" cy="2.8" r="6.8" fill={c.outer} stroke={c.shadow} strokeWidth="0.45" />
      {/* Mid-layer folded buttercream petals */}
      <path
        d="M -9 -2 C -8 -10, 4 -11, 9 -3 C 11 4, 4 10, -4 8 C -9 7, -10 2, -9 -2 Z"
        fill={c.mid}
      />
      {/* Inner spiral buttercream swirl */}
      <path
        d="M -5.5 -2 C -4.5 -7.5, 4 -7.5, 6 -1.5 C 7 3.5, 1.5 6.8, -3.2 4.6 C -6.5 3, -6.4 -1.8, -2.6 -3.4 C 0.8 -4.8, 3.8 -2, 2.5 1.2 C 1.5 3.4, -1.6 3.2, -2.2 0.8"
        fill={c.inner}
        stroke={c.shadow}
        strokeOpacity="0.45"
        strokeWidth="0.85"
        strokeLinecap="round"
      />
      {/* Delicate top petal highlight edge */}
      <path
        d="M -5 -4 C -2 -7, 3.5 -6.2, 5.2 -2.6"
        fill="none"
        stroke={c.highlight}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path
        d="M -3.5 3.2 C 0 5.4, 4.4 3.4, 4.8 0.2"
        fill="none"
        stroke={c.highlight}
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
    </g>
  );
}

function ChamomileBlossom({ cx, cy, scale, rotate }: BlossomSpec) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="0"
          cy="-5"
          rx="2.4"
          ry="4.3"
          fill="#fffdf7"
          stroke="#e5dac7"
          strokeWidth="0.4"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r="2.3" fill="#dfb053" />
      <circle cx="-0.6" cy="-0.6" r="0.8" fill="#fae29e" />
    </g>
  );
}

/**
 * Artisan two-tier floral buttercream birthday cake on a classic gold-rimmed ceramic
 * cake stand, with hand-piped buttercream rosettes, sage leaves, chamomile blossoms,
 * 3 independently ignitable candles with individual wickRefs, reactive flame physics,
 * and curling smoke wisps once extinguished.
 */
export function BirthdayCakeSvg({
  blowProgress,
  litCandles,
  extinguished,
  activeBlowing,
  highlightWicks = false,
  wickRefs,
  className = '',
}: BirthdayCakeSvgProps) {
  const uid = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(1, blowProgress));
  const litCount = extinguished
    ? 0
    : CANDLES.reduce((acc, _c, index) => acc + (litCandles[index] ? 1 : 0), 0);
  const anyFlameActive = litCount > 0;
  const litRatio = litCount / CANDLES.length;

  // Warm candlelight glow builds naturally as each individual candle is lit
  const lightIntensity = anyFlameActive
    ? Math.max(0.16, (0.35 + litRatio * 0.65) * (1 - clamped * 0.78))
    : 0;
  const gustStrength = activeBlowing ? Math.min(1, clamped + 0.32) : clamped * 0.72;

  return (
    <div className={`artisan-cake-wrap ${className}`}>
      {/* Dynamic candlelight room halo projected behind the cake */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 h-72 w-72 rounded-full blur-3xl sm:h-80 sm:w-80"
        animate={{
          opacity: !anyFlameActive
            ? 0.13
            : [lightIntensity * 0.62, lightIntensity * 0.84, lightIntensity * 0.66],
          scale: !anyFlameActive
            ? 0.85
            : activeBlowing
              ? [1, 0.94, 1.03, 0.96]
              : [0.98, 1.04, 0.99],
          backgroundColor: !anyFlameActive
            ? 'rgba(136, 152, 198, 0.22)'
            : 'rgba(248, 192, 98, 0.42)',
        }}
        transition={
          !anyFlameActive
            ? { duration: 0.9, ease: 'easeOut' }
            : { duration: activeBlowing ? 0.32 : 2.6, repeat: Infinity, ease: 'easeInOut' }
        }
      />

      {/* Aspect-locked container keeps each individual wickRef pixel-accurate over its SVG wick */}
      <div className="artisan-cake-stage">
        {CANDLES.map((candle, index) => {
          const topY = candle.baseY - candle.height;
          const wickTopY = topY - 7;
          const leftPct = (candle.x / 400) * 100;
          const topPct = (wickTopY / 360) * 100;
          const isCandleLit = Boolean(litCandles[index]) && !extinguished;

          return (
            <div
              key={`wick-hitbox-${candle.id}`}
              ref={wickRefs?.[index]}
              aria-hidden="true"
              className="artisan-cake-wick-hitbox"
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            >
              {highlightWicks && !isCandleLit && !extinguished && (
                <motion.div
                  className="artisan-cake-wick-ring"
                  animate={{ scale: [0.84, 1.18, 0.84], opacity: [0.45, 0.95, 0.45] }}
                  transition={{
                    duration: 1.35,
                    delay: index * 0.16,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              )}
            </div>
          );
        })}

        <svg
          viewBox="0 0 400 360"
          className="artisan-cake-svg"
          role="img"
          aria-label={
            extinguished
              ? 'Floral buttercream birthday cake with extinguished candles and rising smoke wisps'
              : anyFlameActive
                ? `Floral buttercream birthday cake with ${litCount} of ${CANDLES.length} glowing candles`
                : 'Floral buttercream birthday cake with three unlit candles ready to be lit'
          }
        >
          <defs>
            {/* Classic glazed cream ceramic pedestal gradients */}
            <linearGradient id={`ceramic-platter-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d7cab9" />
              <stop offset="22%" stopColor="#faf4eb" />
              <stop offset="52%" stopColor="#efe6d8" />
              <stop offset="82%" stopColor="#fcf8f0" />
              <stop offset="100%" stopColor="#cbbca9" />
            </linearGradient>

            <linearGradient id={`ceramic-stem-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c9baa6" />
              <stop offset="32%" stopColor="#f5ede1" />
              <stop offset="68%" stopColor="#e6dac9" />
              <stop offset="100%" stopColor="#bda993" />
            </linearGradient>

            <linearGradient id={`gold-trim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9c7432" />
              <stop offset="28%" stopColor="#ecd095" />
              <stop offset="52%" stopColor="#c79b4b" />
              <stop offset="78%" stopColor="#f2daa3" />
              <stop offset="100%" stopColor="#8c6427" />
            </linearGradient>

            {/* Bottom tier warm ivory-vanilla to soft blush-rose buttercream shading */}
            <linearGradient id={`buttercream-bottom-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e3c8bf" />
              <stop offset="22%" stopColor="#f8ebe1" />
              <stop offset="48%" stopColor="#fffaf2" />
              <stop offset="76%" stopColor="#f5e3d8" />
              <stop offset="100%" stopColor="#d9bbb2" />
            </linearGradient>

            <linearGradient id={`blush-ombre-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(235, 190, 184, 0)" />
              <stop offset="58%" stopColor="rgba(229, 178, 174, 0.16)" />
              <stop offset="100%" stopColor="rgba(212, 152, 152, 0.34)" />
            </linearGradient>

            {/* Upper tier plush ivory-vanilla buttercream shading */}
            <linearGradient id={`buttercream-top-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e6d6c7" />
              <stop offset="24%" stopColor="#fbf4ea" />
              <stop offset="50%" stopColor="#fffdf8" />
              <stop offset="78%" stopColor="#f5e9dc" />
              <stop offset="100%" stopColor="#dcc9b8" />
            </linearGradient>

            {/* Scallop buttercream puff gradient */}
            <radialGradient id={`piping-cream-${uid}`} cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#fffef9" />
              <stop offset="65%" stopColor="#f4e8d8" />
              <stop offset="100%" stopColor="#dccbb7" />
            </radialGradient>

            {/* Slender ivory & warm-gold tapered candle body */}
            <linearGradient id={`candle-body-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d8c6a8" />
              <stop offset="38%" stopColor="#fffaf0" />
              <stop offset="76%" stopColor="#efe0c6" />
              <stop offset="100%" stopColor="#b69d75" />
            </linearGradient>

            {/* Flame outer + inner core gradients */}
            <radialGradient id={`flame-outer-${uid}`} cx="50%" cy="68%" r="58%">
              <stop offset="0%" stopColor="#fff8d6" />
              <stop offset="42%" stopColor="#ffbe42" />
              <stop offset="82%" stopColor="#f06824" />
              <stop offset="100%" stopColor="rgba(240, 104, 36, 0)" />
            </radialGradient>

            <radialGradient id={`flame-halo-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255, 224, 140, 0.72)" />
              <stop offset="55%" stopColor="rgba(248, 174, 68, 0.24)" />
              <stop offset="100%" stopColor="rgba(248, 174, 68, 0)" />
            </radialGradient>

            <linearGradient id={`smoke-grad-${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="rgba(232, 236, 248, 0.65)" />
              <stop offset="55%" stopColor="rgba(210, 220, 240, 0.34)" />
              <stop offset="100%" stopColor="rgba(190, 204, 235, 0)" />
            </linearGradient>
          </defs>

          {/* Soft Ground Shadow Under Stand */}
          <ellipse cx="200" cy="342" rx="126" ry="10.5" fill="rgba(0, 0, 0, 0.48)" />

          {/* Classic Ceramic & Gold-Rimmed Cake Stand */}
          <g>
            {/* Pedestal base foot */}
            <path
              d="M 138 336 Q 200 324 262 336 Q 256 346 200 346 Q 144 346 138 336 Z"
              fill={`url(#ceramic-stem-${uid})`}
              stroke="rgba(182, 162, 140, 0.45)"
              strokeWidth="0.7"
            />
            <path
              d="M 142 339 Q 200 347 258 339"
              fill="none"
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            {/* Turned ceramic stem */}
            <path
              d="M 186 301 C 188 314 176 325 168 333 L 232 333 C 224 325 212 314 214 301 Z"
              fill={`url(#ceramic-stem-${uid})`}
            />
            <ellipse cx="200" cy="316" rx="16.5" ry="3.4" fill="#efe6d9" stroke="#d1c2af" strokeWidth="0.6" />
            {/* Platter underside shadow lip */}
            <ellipse cx="200" cy="298" rx="146" ry="17" fill="#c7b7a4" />
            {/* Ceramic platter top surface */}
            <ellipse
              cx="200"
              cy="293"
              rx="146"
              ry="16"
              fill={`url(#ceramic-platter-${uid})`}
              stroke={`url(#gold-trim-${uid})`}
              strokeWidth="1.8"
            />
            {/* Inner delicate gold accent ring on plate */}
            <ellipse
              cx="200"
              cy="293"
              rx="136"
              ry="13.5"
              fill="none"
              stroke="#d4af6a"
              strokeOpacity="0.45"
              strokeWidth="0.8"
            />
            {/* Soft contact shadow cast by bottom tier on ceramic stand */}
            <ellipse cx="200" cy="288" rx="125" ry="12.5" fill="rgba(104, 80, 68, 0.22)" />
          </g>

          {/* Bottom Cake Tier — Ivory-Vanilla to Soft Blush-Rose Buttercream */}
          <g>
            <path
              d="M 80 214 L 80 286 C 80 299 320 299 320 286 L 320 214 Z"
              fill={`url(#buttercream-bottom-${uid})`}
            />
            {/* Gentle blush-rose lower buttercream ombre */}
            <path
              d="M 80 214 L 80 286 C 80 299 320 299 320 286 L 320 214 Z"
              fill={`url(#blush-ombre-${uid})`}
            />
            {/* Top surface of bottom tier */}
            <ellipse cx="200" cy="214" rx="120" ry="13.5" fill="#fbf3e8" />
            {/* Subtle horizontal palette-knife buttercream texture bands */}
            <path
              d="M 82 232 Q 200 245 318 232"
              fill="none"
              stroke="#fffdf9"
              strokeOpacity="0.45"
              strokeWidth="2.1"
            />
            <path
              d="M 81 249 Q 200 262 319 249"
              fill="none"
              stroke="#d6b9ad"
              strokeOpacity="0.28"
              strokeWidth="1.5"
            />
            <path
              d="M 82 266 Q 200 279 318 266"
              fill="none"
              stroke="#fffcf7"
              strokeOpacity="0.38"
              strokeWidth="1.8"
            />
            <path
              d="M 84 277 Q 200 290 316 277"
              fill="none"
              stroke="#cfa9a2"
              strokeOpacity="0.24"
              strokeWidth="1.3"
            />

            {/* Delicate scalloped buttercream piping along top edge of bottom tier */}
            {LOWER_TOP_SCALLOPS.map((sx) => (
              <ellipse
                key={`lt-scallop-${sx}`}
                cx={sx}
                cy={217 + Math.sin(((sx - 86) / 228) * Math.PI) * 9.5}
                rx="7.8"
                ry="4.2"
                fill={`url(#piping-cream-${uid})`}
                stroke="#dbc8b5"
                strokeWidth="0.45"
              />
            ))}

            {/* Plush scalloped buttercream shell piping along base rim */}
            {BOTTOM_SCALLOPS.map((sx) => (
              <path
                key={`b-scallop-${sx}`}
                d={`M ${sx - 7.5} ${288 + Math.sin(((sx - 84) / 232) * Math.PI) * 9} C ${sx - 6} ${281 + Math.sin(((sx - 84) / 232) * Math.PI) * 9}, ${sx + 6} ${281 + Math.sin(((sx - 84) / 232) * Math.PI) * 9}, ${sx + 7.5} ${288 + Math.sin(((sx - 84) / 232) * Math.PI) * 9} C ${sx + 4} ${292 + Math.sin(((sx - 84) / 232) * Math.PI) * 9}, ${sx - 4} ${292 + Math.sin(((sx - 84) / 232) * Math.PI) * 9}, ${sx - 7.5} ${288 + Math.sin(((sx - 84) / 232) * Math.PI) * 9} Z`}
                fill={`url(#piping-cream-${uid})`}
                stroke="#d6c2ae"
                strokeWidth="0.5"
              />
            ))}
          </g>

          {/* Soft shadow cast by upper tier onto bottom tier */}
          <ellipse cx="200" cy="214" rx="88" ry="10.5" fill="rgba(128, 96, 84, 0.2)" />

          {/* Upper Cake Tier — Warm Ivory-Vanilla Buttercream */}
          <g>
            <path
              d="M 116 154 L 116 211 C 116 221 284 221 284 211 L 284 154 Z"
              fill={`url(#buttercream-top-${uid})`}
            />
            {/* Top icing surface */}
            <ellipse cx="200" cy="154" rx="84" ry="11.5" fill="#fffaf2" stroke="#ebdccb" strokeWidth="0.6" />
            {/* Reactive warm candlelight glow pooling on the top vanilla frosting */}
            <motion.ellipse
              cx="200"
              cy="154"
              rx="76"
              ry="9"
              fill="#ffd788"
              animate={{ opacity: !anyFlameActive ? 0 : lightIntensity * 0.34 }}
              transition={{ duration: 0.35 }}
            />

            {/* Subtle horizontal palette-knife frosting texture lines on upper tier */}
            <path
              d="M 118 171 Q 200 181 282 171"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.48"
              strokeWidth="1.8"
            />
            <path
              d="M 118 187 Q 200 197 282 187"
              fill="none"
              stroke="#dbc8b6"
              strokeOpacity="0.3"
              strokeWidth="1.4"
            />
            <path
              d="M 118 201 Q 200 211 282 201"
              fill="none"
              stroke="#fffdf8"
              strokeOpacity="0.42"
              strokeWidth="1.6"
            />

            {/* Scalloped buttercream border along top edge of upper tier */}
            {UPPER_TOP_SCALLOPS.map((sx) => (
              <ellipse
                key={`ut-scallop-${sx}`}
                cx={sx}
                cy={156 + Math.sin(((sx - 122) / 156) * Math.PI) * 7.8}
                rx="6.8"
                ry="3.4"
                fill={`url(#piping-cream-${uid})`}
                stroke="#decbb8"
                strokeWidth="0.4"
              />
            ))}

            {/* Scalloped buttercream border along upper tier base seam */}
            {UPPER_BASE_SCALLOPS.map((sx) => (
              <ellipse
                key={`ub-scallop-${sx}`}
                cx={sx}
                cy={212 + Math.sin(((sx - 122) / 156) * Math.PI) * 7.5}
                rx="6.6"
                ry="3.6"
                fill={`url(#piping-cream-${uid})`}
                stroke="#d9c5b2"
                strokeWidth="0.45"
              />
            ))}
          </g>

          {/* Organic Asymmetric Edible Floral Piping: Leaves -> Rosettes -> Chamomile Blossoms */}
          <g>
            {BOTANICAL_LEAVES.map((leaf) => (
              <SageLeaf key={leaf.id} {...leaf} />
            ))}
            {BUTTERCREAM_ROSETTES.map((rosette) => (
              <ButtercreamRosette key={rosette.id} {...rosette} />
            ))}
            {CHAMOMILE_BLOSSOMS.map((blossom) => (
              <ChamomileBlossom key={blossom.id} {...blossom} />
            ))}
          </g>

          {/* Scattered Rose Petals Resting Naturally on the Ceramic Stand Edge */}
          <g>
            {FALLEN_PETALS.map((petal) => (
              <g
                key={petal.id}
                transform={`translate(${petal.x} ${petal.y}) rotate(${petal.rotate}) scale(${petal.scale})`}
              >
                <ellipse cx="0.6" cy="1.6" rx="5.6" ry="2.6" fill="rgba(82, 54, 48, 0.16)" />
                <path
                  d="M -6 0 C -4 -4, 3 -4.5, 6.2 -0.5 C 4 3.5, -3.5 3.6, -6 0 Z"
                  fill={petal.fill}
                />
                <path
                  d="M -3.5 -0.8 C -1 -2.4, 2.4 -2.2, 4.2 -0.5"
                  fill="none"
                  stroke="#fae3e0"
                  strokeOpacity="0.65"
                  strokeWidth="0.7"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>

          {/* Three Slender Ivory/Gold Tapered Candles Seated in Tiny Piped Buttercream Rings */}
          {CANDLES.map((candle, index) => {
            const topY = candle.baseY - candle.height;
            const wickTopY = topY - 7;
            const isCandleLit = Boolean(litCandles[index]) && !extinguished;
            const tiltDeg = gustStrength * 46 * candle.windBias;
            const stretchY = 1 + gustStrength * 0.22 - clamped * 0.42;
            const squeezeX = Math.max(0.45, 1 - gustStrength * 0.28 - clamped * 0.25);

            return (
              <g key={candle.id}>
                {/* Tiny piped buttercream base ring seating each candle */}
                <ellipse
                  cx={candle.x}
                  cy={candle.baseY + 0.8}
                  rx="8.5"
                  ry="3.1"
                  fill="rgba(128, 98, 82, 0.18)"
                />
                {[-5.2, 0, 5.2].map((dx) => (
                  <circle
                    key={dx}
                    cx={candle.x + dx}
                    cy={candle.baseY - 0.5}
                    r="2.9"
                    fill={`url(#piping-cream-${uid})`}
                    stroke="#d9c6b2"
                    strokeWidth="0.4"
                  />
                ))}

                {/* Slender ivory-and-gold tapered candle body */}
                <path
                  d={`M ${candle.x - 4.4} ${topY + 1} L ${candle.x + 4.4} ${topY + 1} L ${candle.x + 5.1} ${candle.baseY - 1} L ${candle.x - 5.1} ${candle.baseY - 1} Z`}
                  fill={`url(#candle-body-${uid})`}
                  stroke="rgba(180, 148, 96, 0.35)"
                  strokeWidth="0.5"
                />
                {/* Delicate thin warm-gold spiral accent ribbon */}
                <path
                  d={`M ${candle.x - 4.5} ${topY + 13} L ${candle.x + 4.5} ${topY + 8} M ${candle.x - 4.7} ${topY + 27} L ${candle.x + 4.7} ${topY + 22} M ${candle.x - 4.9} ${topY + 41} L ${candle.x + 4.9} ${topY + 36}`}
                  stroke="#c89e52"
                  strokeOpacity="0.58"
                  strokeWidth="1.1"
                />
                {/* Soft melted ivory candle crown */}
                <ellipse cx={candle.x} cy={topY + 1} rx="4.4" ry="1.5" fill="#fffaf0" />

                {/* Candle wick */}
                <line
                  x1={candle.x}
                  y1={topY + 1}
                  x2={candle.x}
                  y2={wickTopY}
                  stroke={extinguished ? '#2a222b' : '#4a3121'}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />

                {/* Brief glowing ember tip right after extinguishing */}
                {extinguished && (
                  <motion.circle
                    cx={candle.x}
                    cy={wickTopY}
                    r="2.2"
                    fill="#ff7b3b"
                    initial={{ opacity: 0.95, scale: 1.2 }}
                    animate={{ opacity: 0, scale: 0.3 }}
                    transition={{ duration: 1.5, ease: 'easeOut' }}
                  />
                )}

                {/* Individual Ignition Flash Bloom + Live Flame */}
                {isCandleLit && (
                  <>
                    <motion.circle
                      cx={candle.x}
                      cy={wickTopY - 10}
                      r="26"
                      fill="#fde68a"
                      initial={{ scale: 0.3, opacity: 0.85 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      transition={{ duration: 0.55, ease: 'easeOut' }}
                      style={{ originX: `${candle.x}px`, originY: `${wickTopY - 10}px` }}
                    />
                    <motion.g
                      style={{ originX: `${candle.x}px`, originY: `${wickTopY}px` }}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{
                        rotate: activeBlowing
                          ? [tiltDeg - 6, tiltDeg + 9, tiltDeg - 3, tiltDeg + 6]
                          : [tiltDeg - 2.5, tiltDeg + 3.2, tiltDeg - 1.5],
                        scaleX: activeBlowing
                          ? [squeezeX, squeezeX * 0.86, squeezeX * 1.04]
                          : [squeezeX, squeezeX * 0.96, squeezeX],
                        scaleY: activeBlowing
                          ? [stretchY, stretchY * 1.12, stretchY * 0.88]
                          : [stretchY, stretchY * 1.05, stretchY * 0.97],
                        scale: 1,
                        opacity: Math.max(0.28, 1 - clamped * 0.65),
                      }}
                      transition={{
                        scale: { type: 'spring', stiffness: 280, damping: 15 },
                        opacity: { duration: 0.22 },
                        rotate: {
                          duration: activeBlowing ? 0.22 : 1.15,
                          delay: candle.phaseDelay,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        },
                        scaleX: {
                          duration: activeBlowing ? 0.22 : 1.15,
                          delay: candle.phaseDelay,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        },
                        scaleY: {
                          duration: activeBlowing ? 0.22 : 1.15,
                          delay: candle.phaseDelay,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        },
                      }}
                    >
                      {/* Soft radial flame halo */}
                      <circle
                        cx={candle.x}
                        cy={wickTopY - 12}
                        r="26"
                        fill={`url(#flame-halo-${uid})`}
                        opacity={Math.max(0.55, lightIntensity)}
                      />
                      {/* Outer amber teardrop flame */}
                      <path
                        d={`M ${candle.x} ${wickTopY + 1} C ${candle.x - 8.5} ${wickTopY - 6}, ${candle.x - 7.5} ${wickTopY - 22}, ${candle.x} ${wickTopY - 31} C ${candle.x + 7.5} ${wickTopY - 22}, ${candle.x + 8.5} ${wickTopY - 6}, ${candle.x} ${wickTopY + 1} Z`}
                        fill={`url(#flame-outer-${uid})`}
                      />
                      {/* Luminous white-gold inner core */}
                      <path
                        d={`M ${candle.x} ${wickTopY - 1} C ${candle.x - 3.8} ${wickTopY - 5}, ${candle.x - 3.4} ${wickTopY - 14}, ${candle.x} ${wickTopY - 19} C ${candle.x + 3.4} ${wickTopY - 14}, ${candle.x + 3.8} ${wickTopY - 5}, ${candle.x} ${wickTopY - 1} Z`}
                        fill="#fffdf0"
                      />
                    </motion.g>
                  </>
                )}

                {/* Rising curling SVG smoke wisps once extinguished */}
                {extinguished && (
                  <g>
                    <motion.path
                      d={`M ${candle.x} ${wickTopY - 2} C ${candle.x - 10} ${wickTopY - 22}, ${candle.x + 14} ${wickTopY - 46}, ${candle.x - 4} ${wickTopY - 76} C ${candle.x - 14} ${wickTopY - 94}, ${candle.x + 8} ${wickTopY - 110}, ${candle.x + 2} ${wickTopY - 126}`}
                      fill="none"
                      stroke={`url(#smoke-grad-${uid})`}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray="1"
                      initial={{ strokeDashoffset: 1, opacity: 0, y: 0 }}
                      animate={{
                        strokeDashoffset: [1, 0, 0],
                        opacity: [0, 0.8, 0],
                        y: [0, -14, -30],
                        x: [0, 4, -5],
                      }}
                      transition={{
                        duration: 3.4,
                        delay: candle.phaseDelay * 1.4,
                        repeat: Infinity,
                        repeatDelay: 0.4,
                        ease: 'easeOut',
                      }}
                    />
                    <motion.path
                      d={`M ${candle.x} ${wickTopY - 4} C ${candle.x + 9} ${wickTopY - 20}, ${candle.x - 10} ${wickTopY - 42}, ${candle.x + 8} ${wickTopY - 68}`}
                      fill="none"
                      stroke={`url(#smoke-grad-${uid})`}
                      strokeWidth="2"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray="1"
                      initial={{ strokeDashoffset: 1, opacity: 0, y: 0 }}
                      animate={{
                        strokeDashoffset: [1, 0, 0],
                        opacity: [0, 0.55, 0],
                        y: [0, -12, -24],
                      }}
                      transition={{
                        duration: 2.8,
                        delay: 0.55 + candle.phaseDelay,
                        repeat: Infinity,
                        repeatDelay: 0.6,
                        ease: 'easeOut',
                      }}
                    />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
