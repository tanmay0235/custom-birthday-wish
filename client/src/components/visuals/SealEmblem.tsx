import { motion } from 'framer-motion';
import { useId } from 'react';

export type SealVisualState =
  | 'locked'
  | 'verifying'
  | 'follow_up_pulse'
  | 'unlocked'
  | 'shake_error';

export interface SealEmblemProps {
  readonly sealOrder: 1 | 2 | 3;
  readonly state: SealVisualState;
  readonly size?: 'sm' | 'lg';
  readonly className?: string;
}

interface WaxShardSpec {
  readonly id: string;
  readonly clipPolygon: string;
  readonly dx: number;
  readonly dy: number;
  readonly rotate: number;
  readonly delay: number;
}

interface ShatterDebrisSpec {
  readonly id: number;
  readonly angleDeg: number;
  readonly distance: number;
  readonly size: number;
  readonly kind: 'wax' | 'gold';
  readonly delay: number;
  readonly spin: number;
}

const ROMAN_NUMERALS: Record<1 | 2 | 3, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

const COMPASS_TICKS: readonly number[] = Array.from({ length: 36 }, (_, idx) => idx * 10);
const BURST_RAYS: readonly number[] = Array.from({ length: 16 }, (_, idx) => idx * 22.5);

/**
 * Hand-sculpted organic melted wax silhouette (slightly irregular pooled edges
 * like real hot sealing wax pressed with a brass signet).
 */
const ORGANIC_WAX_PATH =
  'M 100 31 C 114 30, 129 34, 141 42 C 154 50, 162 63, 167 77 C 172 91, 171 107, 166 121 C 161 136, 152 149, 139 158 C 127 166, 113 170, 98 169 C 83 169, 68 164, 56 155 C 44 146, 36 132, 32 117 C 29 102, 30 86, 36 72 C 42 58, 52 46, 65 39 C 76 33, 88 31, 100 31 Z';

/**
 * Six jagged radial fracture paths radiating from the center signet out to the
 * pooled wax edge. These align directly with the 6 polygon shard clips below.
 */
const FRACTURE_VEINS: readonly string[] = [
  'M 100 100 L 95 79 L 103 58 L 98 28',
  'M 100 100 L 122 89 L 144 74 L 170 62',
  'M 100 100 L 126 112 L 146 128 L 169 144',
  'M 100 100 L 105 126 L 96 149 L 102 173',
  'M 100 100 L 76 116 L 54 134 L 33 148',
  'M 100 100 L 74 87 L 52 72 L 31 58',
];

/**
 * Secondary branching micro-cracks for heightened realism during the pre-shatter beat.
 */
const MICRO_CRACKS: readonly string[] = [
  'M 95 79 L 82 69',
  'M 122 89 L 134 98',
  'M 126 112 L 118 129',
  'M 76 116 L 84 135',
  'M 74 87 L 66 99',
];

/**
 * Six interlocking jagged shards whose seams match FRACTURE_VEINS so the wax
 * visibly splits along the glowing molten cracks and flies apart on unlock.
 */
const WAX_SHARDS: readonly WaxShardSpec[] = [
  {
    id: 'top-right',
    clipPolygon: 'M 100 100 L 95 79 L 103 58 L 98 24 L 176 24 L 176 62 L 144 74 L 122 89 Z',
    dx: 32,
    dy: -40,
    rotate: 26,
    delay: 0.32,
  },
  {
    id: 'mid-right',
    clipPolygon: 'M 100 100 L 122 89 L 144 74 L 176 62 L 176 144 L 146 128 L 126 112 Z',
    dx: 54,
    dy: 6,
    rotate: 38,
    delay: 0.35,
  },
  {
    id: 'bottom-right',
    clipPolygon: 'M 100 100 L 126 112 L 146 128 L 176 144 L 176 178 L 102 178 L 96 149 L 105 126 Z',
    dx: 34,
    dy: 46,
    rotate: 44,
    delay: 0.34,
  },
  {
    id: 'bottom-left',
    clipPolygon: 'M 100 100 L 105 126 L 96 149 L 102 178 L 24 178 L 24 148 L 54 134 L 76 116 Z',
    dx: -36,
    dy: 48,
    rotate: -42,
    delay: 0.36,
  },
  {
    id: 'mid-left',
    clipPolygon: 'M 100 100 L 76 116 L 54 134 L 24 148 L 24 58 L 52 72 L 74 87 Z',
    dx: -54,
    dy: 4,
    rotate: -34,
    delay: 0.33,
  },
  {
    id: 'top-left',
    clipPolygon: 'M 100 100 L 74 87 L 52 72 L 24 58 L 24 24 L 98 24 L 103 58 L 95 79 Z',
    dx: -34,
    dy: -38,
    rotate: -28,
    delay: 0.31,
  },
];

const SHATTER_DEBRIS: readonly ShatterDebrisSpec[] = [
  { id: 1, angleDeg: 18, distance: 108, size: 5, kind: 'wax', delay: 0.31, spin: 120 },
  { id: 2, angleDeg: 42, distance: 124, size: 3.5, kind: 'gold', delay: 0.34, spin: -90 },
  { id: 3, angleDeg: 74, distance: 96, size: 6, kind: 'wax', delay: 0.33, spin: 150 },
  { id: 4, angleDeg: 108, distance: 118, size: 3, kind: 'gold', delay: 0.36, spin: -110 },
  { id: 5, angleDeg: 136, distance: 102, size: 5.5, kind: 'wax', delay: 0.32, spin: 135 },
  { id: 6, angleDeg: 165, distance: 126, size: 4, kind: 'gold', delay: 0.35, spin: -140 },
  { id: 7, angleDeg: 198, distance: 106, size: 5, kind: 'wax', delay: 0.34, spin: 95 },
  { id: 8, angleDeg: 226, distance: 122, size: 3.5, kind: 'gold', delay: 0.32, spin: -120 },
  { id: 9, angleDeg: 258, distance: 98, size: 6, kind: 'wax', delay: 0.36, spin: 160 },
  { id: 10, angleDeg: 288, distance: 120, size: 3, kind: 'gold', delay: 0.33, spin: -80 },
  { id: 11, angleDeg: 318, distance: 104, size: 5, kind: 'wax', delay: 0.35, spin: 145 },
  { id: 12, angleDeg: 346, distance: 116, size: 3.5, kind: 'gold', delay: 0.31, spin: -130 },
];

function InnerSigilGeometry({ sealOrder }: { readonly sealOrder: 1 | 2 | 3 }) {
  if (sealOrder === 1) {
    // Seal I: Sacred leaf & river-star emblem
    return (
      <g stroke="currentColor" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="100" cy="100" r="34" strokeOpacity="0.45" strokeDasharray="3 4" />
        <polygon points="100,64 108,92 136,100 108,108 100,136 92,108 64,100 92,92" strokeOpacity="0.88" />
        <path d="M 88 86 A 16 16 0 1 0 112 114 A 12 12 0 1 1 88 86 Z" strokeOpacity="0.62" />
      </g>
    );
  }

  if (sealOrder === 2) {
    // Seal II: Cinema star & twin-diamond filigree
    return (
      <g stroke="currentColor" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="100,62 138,100 100,138 62,100" strokeOpacity="0.85" />
        <polygon points="100,73 127,100 100,127 73,100" strokeOpacity="0.48" />
        <circle cx="100" cy="100" r="26" strokeOpacity="0.35" strokeDasharray="2 4" />
        <path d="M 74 112 L 91 88 L 100 101 L 111 85 L 126 112" strokeOpacity="0.9" />
      </g>
    );
  }

  // Seal III: Celestial astrolabe & midnight crown
  return (
    <g stroke="currentColor" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="100" cy="100" r="36" strokeOpacity="0.72" />
      <circle cx="100" cy="100" r="23" strokeOpacity="0.45" strokeDasharray="2 3" />
      <polygon points="100,60 110,90 140,100 110,110 100,140 90,110 60,100 90,90" strokeOpacity="0.9" />
      <polygon points="100,72 128,100 100,128 72,100" strokeOpacity="0.58" />
    </g>
  );
}

/**
 * Renders the stamped crimson sealing wax body (reused inside each of the 6
 * shatter clip paths so the embossed relief fractures seamlessly along real seams).
 */
function WaxBodyArtwork({
  uid,
  sealOrder,
}: {
  readonly uid: string;
  readonly sealOrder: 1 | 2 | 3;
}) {
  return (
    <>
      {/* Pooled organic wax outer body */}
      <path
        d={ORGANIC_WAX_PATH}
        fill={`url(#wax-core-${uid})`}
        stroke="#4f0f17"
        strokeWidth="2.4"
      />
      {/* Raised melted wax rim highlight */}
      <path
        d={ORGANIC_WAX_PATH}
        fill="none"
        stroke="rgba(255, 198, 178, 0.24)"
        strokeWidth="1.6"
        transform="translate(100 100) scale(0.92) translate(-100 -100)"
      />
      {/* Recessed brass-stamped inner well */}
      <circle
        cx="100"
        cy="100"
        r="54"
        fill={`url(#wax-basin-${uid})`}
        stroke={`url(#brass-inner-${uid})`}
        strokeWidth="1.7"
        strokeOpacity="0.62"
      />
      <circle
        cx="100"
        cy="100"
        r="48"
        fill="none"
        stroke="#f4d597"
        strokeOpacity="0.34"
        strokeWidth="1"
        strokeDasharray="2 3"
      />
      <g className="text-[#f3d495]">
        <InnerSigilGeometry sealOrder={sealOrder} />
      </g>
      <text
        x="100"
        y="109"
        textAnchor="middle"
        className="font-serif"
        fontSize="30"
        fontWeight="600"
        fill="#fae6ba"
        letterSpacing="2"
      >
        {ROMAN_NUMERALS[sealOrder]}
      </text>
    </>
  );
}

/**
 * Handcrafted brass-and-wax geometric SVG seal with 5 distinct states:
 * locked, verifying, follow_up_pulse, shake_error, and a multi-beat physical
 * 6-shard wax-shattering unlock animation.
 */
export function SealEmblem({
  sealOrder,
  state,
  size = 'lg',
  className = '',
}: SealEmblemProps) {
  const uid = useId().replace(/:/g, '');
  const isUnlocked = state === 'unlocked';
  const isVerifying = state === 'verifying';
  const isFollowUpPulse = state === 'follow_up_pulse';
  const isError = state === 'shake_error';

  const dimensionsClass = size === 'sm' ? 'h-12 w-12' : 'h-48 w-48 sm:h-52 sm:w-52';

  const rimGlowColor = isError
    ? 'rgba(226, 70, 78, 0.56)'
    : isUnlocked
      ? 'rgba(249, 212, 124, 0.72)'
      : isFollowUpPulse
        ? 'rgba(248, 214, 128, 0.62)'
        : isVerifying
          ? 'rgba(232, 184, 92, 0.48)'
          : 'rgba(212, 166, 84, 0.24)';

  return (
    <motion.div
      className={`relative flex items-center justify-center select-none ${dimensionsClass} ${className}`}
      animate={
        isError
          ? { x: [0, -11, 11, -8, 8, -4, 4, 0], rotate: [0, -2.5, 2.5, -1.5, 1.5, 0] }
          : isFollowUpPulse
            ? { scale: [1, 1.1, 0.97, 1.05, 1], rotate: [0, -4, 4, -2, 0], x: 0 }
            : isUnlocked
              ? {
                  // Pre-shatter micro-tremor -> sudden break recoil -> steady proud glow
                  x: [0, -2.5, 2.5, -2, 2, 0, 0],
                  scale: [1, 1.03, 0.97, 1.11, 1.03],
                  rotate: 0,
                }
              : isVerifying
                ? { scale: [1, 1.028, 1], x: 0, rotate: 0 }
                : { scale: 1, x: 0, rotate: 0 }
      }
      transition={
        isError
          ? { duration: 0.48, ease: 'easeInOut' }
          : isFollowUpPulse
            ? { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            : isUnlocked
              ? { duration: 0.75, times: [0, 0.14, 0.32, 0.58, 1], ease: 'easeOut' }
              : isVerifying
                ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
                : { type: 'spring', stiffness: 260, damping: 24 }
      }
      aria-label={`Seal ${ROMAN_NUMERALS[sealOrder]} — ${state.replace(/_/g, ' ')}`}
      role="img"
    >
      {/* Dynamic glowing sanctuary aura behind the seal */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl"
        animate={{
          backgroundColor: rimGlowColor,
          scale: isUnlocked
            ? [0.95, 1.55, 1.24]
            : isFollowUpPulse
              ? [1, 1.36, 1.06]
              : isVerifying
                ? [0.95, 1.16, 0.95]
                : isError
                  ? [1, 1.26, 1]
                  : [0.9, 0.98, 0.9],
          opacity: isUnlocked
            ? [0.7, 1, 0.92]
            : isFollowUpPulse || isError
              ? 0.95
              : isVerifying
                ? 0.85
                : [0.55, 0.72, 0.55],
        }}
        transition={
          isVerifying
            ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
            : isUnlocked
              ? { duration: 0.95, delay: 0.25, ease: 'easeOut' }
              : state === 'locked'
                ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.55, ease: 'easeOut' }
        }
      />

      <svg
        viewBox="0 0 200 200"
        className="relative z-10 h-full w-full overflow-visible drop-shadow-[0_16px_30px_rgba(0,0,0,0.72)]"
      >
        <defs>
          <linearGradient id={`brass-outer-${uid}`} x1="12%" y1="10%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#fbf0ce" />
            <stop offset="30%" stopColor="#d9aa56" />
            <stop offset="68%" stopColor="#855818" />
            <stop offset="100%" stopColor="#ebd08c" />
          </linearGradient>

          <linearGradient id={`brass-inner-${uid}`} x1="85%" y1="12%" x2="15%" y2="88%">
            <stop offset="0%" stopColor="#f6e3b6" />
            <stop offset="48%" stopColor="#b88431" />
            <stop offset="100%" stopColor="#654010" />
          </linearGradient>

          <radialGradient id={`wax-core-${uid}`} cx="35%" cy="32%" r="72%">
            <stop offset="0%" stopColor={isError ? '#d4454e' : '#b2343d'} />
            <stop offset="52%" stopColor={isError ? '#911f2a' : '#781b24'} />
            <stop offset="100%" stopColor="#3a0a11" />
          </radialGradient>

          <radialGradient id={`wax-basin-${uid}`} cx="62%" cy="64%" r="68%">
            <stop offset="0%" stopColor={isError ? '#a62632' : '#89212a'} />
            <stop offset="70%" stopColor="#5b121b" />
            <stop offset="100%" stopColor="#3c0a10" />
          </radialGradient>

          <radialGradient id={`unlocked-core-${uid}`} cx="48%" cy="44%" r="58%">
            <stop offset="0%" stopColor="#fffbe8" />
            <stop offset="38%" stopColor="#f5ca72" />
            <stop offset="78%" stopColor="#aa7122" />
            <stop offset="100%" stopColor="#2e1d0a" />
          </radialGradient>

          <filter id={`molten-glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {WAX_SHARDS.map((shard) => (
            <clipPath key={shard.id} id={`shard-${shard.id}-${uid}`}>
              <path d={shard.clipPolygon} />
            </clipPath>
          ))}
        </defs>

        {/* Dual golden shockwave rings when the seal shatters open */}
        {isUnlocked && size === 'lg' && (
          <g>
            <motion.circle
              cx="100"
              cy="100"
              r="72"
              fill="none"
              stroke="#fff0c2"
              strokeWidth="2.8"
              style={{ originX: '100px', originY: '100px' }}
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: [0.72, 1.56], opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.85, delay: 0.3, ease: 'easeOut' }}
            />
            <motion.circle
              cx="100"
              cy="100"
              r="72"
              fill="none"
              stroke="#e6b75e"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              style={{ originX: '100px', originY: '100px' }}
              initial={{ scale: 0.82, opacity: 0, rotate: 0 }}
              animate={{ scale: [0.82, 1.78], opacity: [0, 0.7, 0], rotate: 45 }}
              transition={{ duration: 1.05, delay: 0.36, ease: 'easeOut' }}
            />
          </g>
        )}

        {/* Radiant starburst crown rays on unlock */}
        {isUnlocked && size === 'lg' && (
          <motion.g
            initial={{ opacity: 0, scale: 0.65, rotate: -15 }}
            animate={{ opacity: [0, 1, 0.52], scale: [0.65, 1.24, 1.1], rotate: 15 }}
            transition={{ duration: 1.1, delay: 0.32, ease: 'easeOut' }}
            style={{ originX: '100px', originY: '100px' }}
          >
            {BURST_RAYS.map((angle, idx) => (
              <line
                key={angle}
                x1="100"
                y1={idx % 2 === 0 ? 4 : 11}
                x2="100"
                y2="23"
                stroke="#fae2a4"
                strokeWidth={idx % 2 === 0 ? 2 : 1.2}
                strokeLinecap="round"
                transform={`rotate(${angle} 100 100)`}
              />
            ))}
          </motion.g>
        )}

        {/* Outer rotating engraved brass astrolabe bezel (unlatches & expands on unlock) */}
        <motion.g
          style={{ originX: '100px', originY: '100px' }}
          animate={{
            rotate: isVerifying ? 360 : isUnlocked ? 60 : isFollowUpPulse ? [0, 24, 12] : 0,
            scale: isUnlocked ? [1, 1.09, 1.04] : 1,
          }}
          transition={
            isVerifying
              ? { duration: 4.5, repeat: Infinity, ease: 'linear' }
              : isFollowUpPulse
                ? { duration: 0.7, ease: 'easeOut' }
                : isUnlocked
                  ? { duration: 0.95, delay: 0.28, ease: [0.22, 1, 0.36, 1] }
                  : { type: 'spring', stiffness: 120, damping: 18 }
          }
        >
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="rgba(9, 13, 28, 0.78)"
            stroke={isError ? '#e05860' : `url(#brass-outer-${uid})`}
            strokeWidth="3.4"
          />
          <circle
            cx="100"
            cy="100"
            r="81"
            fill="none"
            stroke={`url(#brass-inner-${uid})`}
            strokeWidth="1.2"
            strokeOpacity="0.75"
          />

          {COMPASS_TICKS.map((angle, idx) => {
            const isCardinal = idx % 9 === 0;
            const isMajor = idx % 3 === 0;
            return (
              <line
                key={angle}
                x1="100"
                y1={isCardinal ? 11 : isMajor ? 14 : 16.5}
                x2="100"
                y2="21.5"
                stroke={isUnlocked ? '#fce5ab' : '#d6a958'}
                strokeWidth={isCardinal ? 2.1 : isMajor ? 1.3 : 0.85}
                strokeOpacity={isCardinal ? 0.96 : isMajor ? 0.68 : 0.42}
                transform={`rotate(${angle} 100 100)`}
              />
            );
          })}

          {/* Four cardinal brass diamonds */}
          {[0, 90, 180, 270].map((angle) => (
            <polygon
              key={angle}
              points="100,6 104.5,11.5 100,17 95.5,11.5"
              fill={isError ? '#f28b90' : '#faebc0'}
              transform={`rotate(${angle} 100 100)`}
            />
          ))}
        </motion.g>

        {/* Counter-rotating inner brass lock ring revealed when wax shatters */}
        <motion.circle
          cx="100"
          cy="100"
          r="73"
          fill="none"
          stroke="#f0c878"
          strokeWidth="1.2"
          strokeDasharray="10 6 2 6"
          strokeOpacity={isUnlocked ? 0.85 : 0.25}
          style={{ originX: '100px', originY: '100px' }}
          animate={{ rotate: isUnlocked ? -90 : isVerifying ? -180 : 0 }}
          transition={
            isVerifying
              ? { duration: 6, repeat: Infinity, ease: 'linear' }
              : { duration: 1.1, delay: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
        />

        {/* Radiant golden core revealed beneath the shattering wax */}
        <motion.g
          initial={false}
          animate={{
            opacity: isUnlocked ? 1 : 0,
            scale: isUnlocked ? 1 : 0.58,
          }}
          transition={{
            type: 'spring',
            stiffness: 185,
            damping: 16,
            delay: isUnlocked ? 0.34 : 0,
          }}
          style={{ originX: '100px', originY: '100px' }}
        >
          <circle
            cx="100"
            cy="100"
            r="64"
            fill={`url(#unlocked-core-${uid})`}
            stroke="#fff0c2"
            strokeWidth="2.2"
          />
          <circle
            cx="100"
            cy="100"
            r="53"
            fill="none"
            stroke="#fff6d8"
            strokeOpacity="0.72"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <g className="text-[#2f1c07]">
            <InnerSigilGeometry sealOrder={sealOrder} />
          </g>
          <motion.path
            d="M 84 101 L 96 113 L 118 88"
            fill="none"
            stroke="#261605"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            initial={false}
            animate={{ strokeDashoffset: isUnlocked ? 0 : 1 }}
            transition={{ duration: 0.42, delay: isUnlocked ? 0.56 : 0, ease: 'easeOut' }}
          />
        </motion.g>

        {/* 6 interlocking jagged wax shards: seamless whole seal until unlocked, then fracture & shatter outward */}
        <g>
          {WAX_SHARDS.map((shard) => (
            <motion.g
              key={shard.id}
              clipPath={`url(#shard-${shard.id}-${uid})`}
              initial={false}
              animate={
                isUnlocked
                  ? {
                      x: [0, shard.dx * 0.14, shard.dx],
                      y: [0, shard.dy * 0.14, shard.dy + 16],
                      rotate: [0, shard.rotate * 0.18, shard.rotate],
                      scale: [1, 1.02, 0.78],
                      opacity: [1, 1, 0],
                    }
                  : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
              }
              transition={
                isUnlocked
                  ? {
                      duration: 0.88,
                      delay: shard.delay,
                      times: [0, 0.18, 1],
                      ease: [0.16, 0.84, 0.32, 1],
                    }
                  : { type: 'spring', stiffness: 220, damping: 22 }
              }
              style={{ originX: '100px', originY: '100px' }}
            >
              <WaxBodyArtwork uid={uid} sealOrder={sealOrder} />
            </motion.g>
          ))}
        </g>

        {/* Beat 1: Blazing molten golden fracture veins racing across the wax right before it shatters */}
        {isUnlocked && (
          <g filter={`url(#molten-glow-${uid})`}>
            {FRACTURE_VEINS.map((d, index) => (
              <motion.path
                key={d}
                d={d}
                fill="none"
                stroke="#fff7d6"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray="1"
                initial={{ strokeDashoffset: 1, opacity: 0.95 }}
                animate={{ strokeDashoffset: 0, opacity: [0.95, 1, 1, 0] }}
                transition={{
                  duration: 0.62,
                  delay: index * 0.022,
                  times: [0, 0.45, 0.68, 1],
                  ease: 'easeOut',
                }}
              />
            ))}
            {MICRO_CRACKS.map((d, index) => (
              <motion.path
                key={d}
                d={d}
                fill="none"
                stroke="#ffd878"
                strokeWidth="1.5"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                initial={{ strokeDashoffset: 1, opacity: 0 }}
                animate={{ strokeDashoffset: 0, opacity: [0, 0.9, 0] }}
                transition={{
                  duration: 0.45,
                  delay: 0.1 + index * 0.025,
                  ease: 'easeOut',
                }}
              />
            ))}
          </g>
        )}

        {/* Beat 2: Flying crimson wax chips & golden ember debris spraying out of the fracture seams */}
        {isUnlocked && size === 'lg' && (
          <g>
            {SHATTER_DEBRIS.map((chip) => {
              const rad = (chip.angleDeg * Math.PI) / 180;
              const tx = Math.cos(rad) * chip.distance;
              const ty = Math.sin(rad) * chip.distance + 22;
              return (
                <motion.polygon
                  key={chip.id}
                  points={`100,${100 - chip.size} ${100 + chip.size * 0.9},${100 + chip.size * 0.5} ${100 - chip.size * 0.8},${100 + chip.size * 0.8}`}
                  fill={chip.kind === 'wax' ? '#9e2a33' : '#fce3a2'}
                  stroke={chip.kind === 'wax' ? '#4a0d14' : '#f5b942'}
                  strokeWidth="0.6"
                  style={{ originX: '100px', originY: '100px' }}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 0, rotate: 0 }}
                  animate={{
                    x: tx,
                    y: ty,
                    scale: [0.4, 1.15, 0.25],
                    opacity: [0, 1, 0],
                    rotate: chip.spin,
                  }}
                  transition={{
                    duration: 0.92,
                    delay: chip.delay,
                    ease: [0.18, 0.82, 0.28, 1],
                  }}
                />
              );
            })}
          </g>
        )}

        {/* Playful golden pulse ring when Seal 3 reveals its follow-up twist */}
        {isFollowUpPulse && (
          <motion.circle
            cx="100"
            cy="100"
            r="72"
            fill="none"
            stroke="#fae2a6"
            strokeWidth="2.4"
            style={{ originX: '100px', originY: '100px' }}
            initial={{ scale: 0.92, opacity: 0.95 }}
            animate={{ scale: 1.32, opacity: 0 }}
            transition={{ duration: 0.78, ease: 'easeOut' }}
          />
        )}

        {/* Verifying orbital shimmer arc */}
        {isVerifying && (
          <motion.circle
            cx="100"
            cy="100"
            r="73"
            fill="none"
            stroke="#f8dfa0"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="48 180"
            style={{ originX: '100px', originY: '100px' }}
            animate={{ rotate: -360 }}
            transition={{ duration: 1.35, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </svg>
    </motion.div>
  );
}
