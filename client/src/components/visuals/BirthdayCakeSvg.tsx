import { motion } from 'framer-motion';
import { useId, type RefObject } from 'react';

export interface BirthdayCakeSvgProps {
  /** Normalized 0..1 blow accumulation driving flame tilt, stretch, and dimming */
  readonly blowProgress: number;
  /** Whether the candles are currently lit (false before match ignition) */
  readonly lit?: boolean;
  readonly extinguished: boolean;
  readonly activeBlowing: boolean;
  /** Pulses a warm target halo around the wicks while a lit match approaches */
  readonly highlightWicks?: boolean;
  /** Ref anchored to the candle-wick hitbox for matchbox intersection detection */
  readonly wickZoneRef?: RefObject<HTMLDivElement>;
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

const CANDLES: readonly CandleSpec[] = [
  { id: 1, x: 142, baseY: 162, height: 50, phaseDelay: 0.0, windBias: 0.92 },
  { id: 2, x: 171, baseY: 158, height: 58, phaseDelay: 0.14, windBias: 1.05 },
  { id: 3, x: 200, baseY: 155, height: 64, phaseDelay: 0.06, windBias: 1.0 },
  { id: 4, x: 229, baseY: 158, height: 58, phaseDelay: 0.2, windBias: 1.08 },
  { id: 5, x: 258, baseY: 162, height: 50, phaseDelay: 0.1, windBias: 0.95 },
];

const LOWER_PEARLS: readonly number[] = Array.from({ length: 15 }, (_, idx) => 86 + idx * 16.3);
const UPPER_PEARLS: readonly number[] = Array.from({ length: 11 }, (_, idx) => 122 + idx * 15.6);

/**
 * Detailed twilight-and-gold layered birthday cake SVG with 5 dynamically
 * reactive candle flames (tilting, stretching, fluttering with blowProgress)
 * and curling rising smoke wisps once extinguished.
 */
export function BirthdayCakeSvg({
  blowProgress,
  lit = true,
  extinguished,
  activeBlowing,
  highlightWicks = false,
  wickZoneRef,
  className = '',
}: BirthdayCakeSvgProps) {
  const uid = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(1, blowProgress));
  const flamesActive = lit && !extinguished;

  // Warmth dims organically as breath pushes flames toward extinguishing
  const lightIntensity = flamesActive ? Math.max(0.18, 1 - clamped * 0.78) : 0;
  const gustStrength = activeBlowing ? Math.min(1, clamped + 0.32) : clamped * 0.72;

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Invisible hitbox over the 5 candle wicks for lit-match intersection detection */}
      <div
        ref={wickZoneRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[12%] z-20 h-[26%] w-[54%] -translate-x-1/2 rounded-full"
      >
        {highlightWicks && !flamesActive && !extinguished && (
          <motion.div
            className="h-full w-full rounded-full border border-amber-300/60 bg-amber-300/15 blur-[2px]"
            animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.45, 0.95, 0.45] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
      </div>

      {/* Dynamic candlelight room halo projected behind the cake */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 h-72 w-72 rounded-full blur-3xl sm:h-80 sm:w-80"
        animate={{
          opacity: !flamesActive
            ? 0.14
            : [lightIntensity * 0.65, lightIntensity * 0.85, lightIntensity * 0.68],
          scale: !flamesActive
            ? 0.85
            : activeBlowing
              ? [1, 0.94, 1.03, 0.96]
              : [0.98, 1.04, 0.99],
          backgroundColor: !flamesActive
            ? 'rgba(116, 148, 212, 0.24)'
            : 'rgba(248, 190, 92, 0.42)',
        }}
        transition={
          !flamesActive
            ? { duration: 0.9, ease: 'easeOut' }
            : { duration: activeBlowing ? 0.32 : 2.6, repeat: Infinity, ease: 'easeInOut' }
        }
      />

      <svg
        viewBox="0 0 400 360"
        className="relative z-10 h-auto w-full max-w-[390px] overflow-visible drop-shadow-[0_24px_45px_rgba(0,0,0,0.75)]"
        role="img"
        aria-label={
          extinguished
            ? 'Birthday cake with extinguished candles and rising smoke wisps'
            : flamesActive
              ? 'Birthday cake with five glowing candles'
              : 'Birthday cake with five unlit candles ready to be lit'
        }
      >
        <defs>
          {/* Brass cake pedestal metallic gradient */}
          <linearGradient id={`stand-brass-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#855a1c" />
            <stop offset="28%" stopColor="#f4dfb0" />
            <stop offset="52%" stopColor="#c5913c" />
            <stop offset="78%" stopColor="#fae7bc" />
            <stop offset="100%" stopColor="#6f4814" />
          </linearGradient>

          {/* Midnight velvet cake frosting gradients */}
          <linearGradient id={`tier-bottom-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#382042" />
            <stop offset="48%" stopColor="#231434" />
            <stop offset="100%" stopColor="#140c24" />
          </linearGradient>

          <linearGradient id={`tier-top-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#462852" />
            <stop offset="52%" stopColor="#2a183d" />
            <stop offset="100%" stopColor="#170e28" />
          </linearGradient>

          {/* Warm gold ganache drip gradient */}
          <linearGradient id={`gold-drip-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fae4b0" />
            <stop offset="55%" stopColor="#d6a34c" />
            <stop offset="100%" stopColor="#9c6a1e" />
          </linearGradient>

          {/* Candle wax body gradient */}
          <linearGradient id={`candle-body-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d6b479" />
            <stop offset="38%" stopColor="#fff6e0" />
            <stop offset="78%" stopColor="#e5c78f" />
            <stop offset="100%" stopColor="#9c7538" />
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

        {/* Ground shadow under pedestal */}
        <ellipse cx="200" cy="340" rx="126" ry="11" fill="rgba(0, 0, 0, 0.52)" />

        {/* Antique Brass Pedestal Stand */}
        <g>
          {/* Pedestal foot */}
          <path
            d="M 136 336 Q 200 324 264 336 Q 258 345 200 345 Q 142 345 136 336 Z"
            fill={`url(#stand-brass-${uid})`}
          />
          {/* Pedestal stem */}
          <path
            d="M 186 300 C 188 314 176 324 168 332 L 232 332 C 224 324 212 314 214 300 Z"
            fill={`url(#stand-brass-${uid})`}
          />
          {/* Pedestal platter */}
          <ellipse cx="200" cy="296" rx="142" ry="16" fill="#5e3e12" />
          <ellipse
            cx="200"
            cy="292"
            rx="142"
            ry="15"
            fill={`url(#stand-brass-${uid})`}
            stroke="#fae6b8"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </g>

        {/* Bottom Cake Tier */}
        <g>
          <path
            d="M 78 214 L 78 286 C 78 299 322 299 322 286 L 322 214 Z"
            fill={`url(#tier-bottom-${uid})`}
            stroke="rgba(245, 226, 184, 0.16)"
            strokeWidth="1"
          />
          <ellipse cx="200" cy="214" rx="122" ry="14" fill="#3f254a" />

          {/* Ornamental golden arc swags along bottom tier */}
          <path
            d="M 88 250 Q 116 268 144 250 Q 172 268 200 250 Q 228 268 256 250 Q 284 268 312 250"
            fill="none"
            stroke="#e4be70"
            strokeOpacity="0.48"
            strokeWidth="1.4"
          />
          {/* Tiny twilight stars along the bottom tier */}
          {[116, 172, 228, 284].map((sx) => (
            <circle key={sx} cx={sx} cy="264" r="2.2" fill="#f7e2b2" fillOpacity="0.72" />
          ))}

          {/* Gold ganache drips cascading from bottom tier rim */}
          <path
            d="M 78 214 C 78 226 92 224 96 236 C 100 247 110 246 112 231 C 115 220 126 221 130 239 C 134 252 146 250 148 232 C 151 221 168 221 174 236 C 178 245 189 244 192 230 C 196 220 212 221 218 240 C 222 254 234 251 236 232 C 240 221 255 220 261 235 C 266 247 278 245 280 231 C 283 221 296 220 301 234 C 306 245 316 242 322 222 L 322 214 C 322 227 78 227 78 214 Z"
            fill={`url(#gold-drip-${uid})`}
          />

          {/* Bottom golden pearl trim */}
          {LOWER_PEARLS.map((px) => (
            <circle
              key={px}
              cx={px}
              cy="288"
              r="3.2"
              fill="#f3d594"
              stroke="#8b5e1d"
              strokeWidth="0.6"
            />
          ))}
        </g>

        {/* Upper Cake Tier */}
        <g>
          <path
            d="M 114 156 L 114 212 C 114 223 286 223 286 212 L 286 156 Z"
            fill={`url(#tier-top-${uid})`}
            stroke="rgba(245, 226, 184, 0.2)"
            strokeWidth="1"
          />
          {/* Top icing surface with reactive warm candlelight reflection */}
          <ellipse cx="200" cy="156" rx="86" ry="12" fill="#522f5f" />
          <motion.ellipse
            cx="200"
            cy="156"
            rx="78"
            ry="9.5"
            fill="#ffd685"
            animate={{ opacity: !flamesActive ? 0 : lightIntensity * 0.28 }}
            transition={{ duration: 0.35 }}
          />

          {/* Delicate crescent moon emblem centered on upper tier */}
          <path
            d="M 197 183 A 10 10 0 1 0 209 197 A 7.8 7.8 0 1 1 197 183 Z"
            fill="#fae3af"
            fillOpacity="0.82"
          />
          <circle cx="207" cy="186" r="1.8" fill="#fff3cf" />

          {/* Gold ganache drips on upper tier */}
          <path
            d="M 114 156 C 114 166 125 166 128 178 C 131 188 140 187 142 174 C 145 164 157 165 162 180 C 166 191 176 189 179 173 C 183 163 196 164 201 174 C 206 183 215 182 219 171 C 224 163 236 165 241 181 C 245 192 256 190 259 175 C 263 165 274 164 278 175 C 281 182 285 178 286 164 L 286 156 C 286 167 114 167 114 156 Z"
            fill={`url(#gold-drip-${uid})`}
          />

          {/* Upper tier pearl border */}
          {UPPER_PEARLS.map((px) => (
            <circle
              key={px}
              cx={px}
              cy="214"
              r="2.7"
              fill="#f6dca2"
              stroke="#8b5e1d"
              strokeWidth="0.55"
            />
          ))}
        </g>

        {/* Five Tapered Candles, Dynamic Flames, and Extinguished Smoke Wisps */}
        {CANDLES.map((candle) => {
          const topY = candle.baseY - candle.height;
          const wickTopY = topY - 7;
          const tiltDeg = gustStrength * 46 * candle.windBias;
          const stretchY = 1 + gustStrength * 0.22 - clamped * 0.42;
          const squeezeX = Math.max(0.45, 1 - gustStrength * 0.28 - clamped * 0.25);

          return (
            <g key={candle.id}>
              {/* Candle wax cylinder */}
              <rect
                x={candle.x - 5}
                y={topY}
                width="10"
                height={candle.height}
                rx="3"
                fill={`url(#candle-body-${uid})`}
              />
              {/* Diagonal antique-gold spiral stripes */}
              <path
                d={`M ${candle.x - 5} ${topY + 12} L ${candle.x + 5} ${topY + 6} M ${candle.x - 5} ${topY + 26} L ${candle.x + 5} ${topY + 20} M ${candle.x - 5} ${topY + 40} L ${candle.x + 5} ${topY + 34}`}
                stroke="#b88431"
                strokeOpacity="0.62"
                strokeWidth="1.4"
              />
              {/* Melted candle crown */}
              <ellipse cx={candle.x} cy={topY} rx="5" ry="1.8" fill="#fff5d8" />

              {/* Candle wick */}
              <line
                x1={candle.x}
                y1={topY}
                x2={candle.x}
                y2={wickTopY}
                stroke={extinguished ? '#2a222b' : '#3d2414'}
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

              {/* Live Flame (flares in on ignition, then tilts & stretches dynamically with blowProgress) */}
              {flamesActive && (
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
                    scale: { type: 'spring', stiffness: 260, damping: 16, delay: candle.phaseDelay * 0.8 },
                    opacity: { duration: 0.25, delay: candle.phaseDelay * 0.6 },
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
                    r="24"
                    fill={`url(#flame-halo-${uid})`}
                    opacity={lightIntensity}
                  />
                  {/* Outer amber teardrop flame */}
                  <path
                    d={`M ${candle.x} ${wickTopY + 1} C ${candle.x - 8} ${wickTopY - 6}, ${candle.x - 7} ${wickTopY - 21}, ${candle.x} ${wickTopY - 30} C ${candle.x + 7} ${wickTopY - 21}, ${candle.x + 8} ${wickTopY - 6}, ${candle.x} ${wickTopY + 1} Z`}
                    fill={`url(#flame-outer-${uid})`}
                  />
                  {/* Luminous white-gold inner core */}
                  <path
                    d={`M ${candle.x} ${wickTopY - 1} C ${candle.x - 3.6} ${wickTopY - 5}, ${candle.x - 3.2} ${wickTopY - 13}, ${candle.x} ${wickTopY - 18} C ${candle.x + 3.2} ${wickTopY - 13}, ${candle.x + 3.6} ${wickTopY - 5}, ${candle.x} ${wickTopY - 1} Z`}
                    fill="#fffdf0"
                  />
                </motion.g>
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
  );
}
