import { motion } from 'framer-motion';
import { useId, type RefObject } from 'react';
import './SkyLanternSvg.css';

export type LanternVisualState = 'unlit' | 'burner_lit' | 'warming' | 'lifting';

export interface SkyLanternSvgProps {
  readonly state: LanternVisualState;
  /** Hitbox ref anchored at the lantern's bottom fuel wick for MatchboxIgniter */
  readonly fuelCellRef?: RefObject<HTMLDivElement>;
  /** Pulses a warm target halo around the fuel wick while a lit match approaches */
  readonly highlightFuelCell?: boolean;
  readonly className?: string;
}

const SILK_BODY_PATH =
  'M 82 204 C 38 176, 36 86, 84 48 Q 130 40 176 48 C 224 86, 222 176, 178 204 Z';

/**
 * Traditional Chinese sky lantern with rounded ribbed crimson-amber silk body,
 * dark lacquered top cap & bottom wooden ring, hanging decorative Chinese knot,
 * crimson-and-gold tassel, and softly undulating silk ribbon tail.
 *
 * Supports realistic two-phase warm-up:
 * 1. `burner_lit` (0.0s - 1.2s): Small burner flame catches at bottom wick first.
 * 2. `warming` (1.2s - 3.0s): Warm golden-amber light radiates upward through the
 *    silk panels over 1.8s with a gentle buoyant pre-launch sway.
 * 3. `lifting` (3.0s+): Lantern lifts gracefully as KathmanduSkyCanvas takes over.
 */
export function SkyLanternSvg({
  state,
  fuelCellRef,
  highlightFuelCell = false,
  className = '',
}: SkyLanternSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isBurnerActive = state === 'burner_lit' || state === 'warming' || state === 'lifting';
  const isWarmingOrLifting = state === 'warming' || state === 'lifting';
  const isLifting = state === 'lifting';

  return (
    <motion.div
      className={`chinese-lantern-root ${className}`}
      initial={{ opacity: 0, y: 18, scale: 0.92 }}
      animate={
        isLifting
          ? { opacity: 0, y: -165, scale: 0.72, rotate: 0 }
          : state === 'warming'
            ? {
                opacity: 1,
                y: [0, -7, -3, -10],
                rotate: [-1.4, 1.8, -1.1, 0.8],
                scale: 1.03,
              }
            : state === 'burner_lit'
              ? { opacity: 1, y: -1, rotate: 0, scale: 1.005 }
              : { opacity: 1, y: 0, rotate: 0, scale: 1 }
      }
      exit={{ opacity: 0, y: -24, scale: 0.9 }}
      transition={
        isLifting
          ? { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
          : state === 'warming'
            ? {
                y: { duration: 1.8, ease: 'easeInOut' },
                rotate: { duration: 1.8, ease: 'easeInOut' },
                scale: { duration: 1.6, ease: 'easeOut' },
                opacity: { duration: 0.3 },
              }
            : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
      }
    >
      {/* Ambient aura expanding slowly as warm air fills the silk */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 h-64 w-64 rounded-full blur-3xl"
        animate={{
          opacity: isWarmingOrLifting
            ? [0.45, 0.88, 0.78]
            : state === 'burner_lit'
              ? 0.28
              : 0.12,
          scale: isWarmingOrLifting ? [0.92, 1.18, 1.1] : state === 'burner_lit' ? 0.88 : 0.82,
          backgroundColor: isWarmingOrLifting
            ? 'rgba(244, 152, 54, 0.5)'
            : state === 'burner_lit'
              ? 'rgba(245, 168, 66, 0.34)'
              : 'rgba(154, 174, 224, 0.16)',
        }}
        transition={
          isWarmingOrLifting
            ? { duration: 1.8, ease: 'easeOut' }
            : { duration: 0.8, ease: 'easeOut' }
        }
      />

      {/* Aspect-locked stage keeps fuelCellRef pixel-aligned to the bottom burner wick */}
      <div className="chinese-lantern-stage">
        <div ref={fuelCellRef} aria-hidden="true" className="chinese-lantern-fuel-hitbox">
          {highlightFuelCell && !isBurnerActive && (
            <motion.div
              className="chinese-lantern-fuel-ring"
              animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.45, 0.95, 0.45] }}
              transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </div>

        <svg
          viewBox="0 0 260 370"
          className="chinese-lantern-svg"
          role="img"
          aria-label={
            isWarmingOrLifting
              ? 'Glowing traditional Chinese silk sky lantern with crimson-gold tassel rising into the night sky'
              : state === 'burner_lit'
                ? 'Traditional Chinese sky lantern with a freshly lit burner flame at the base'
                : 'Unlit traditional Chinese silk sky lantern resting on the twilight terrace'
          }
        >
          <defs>
            {/* Unlit twilight crimson-amber silk shading */}
            <radialGradient id={`silk-unlit-${uid}`} cx="44%" cy="38%" r="72%">
              <stop offset="0%" stopColor="#823434" />
              <stop offset="56%" stopColor="#5b1e24" />
              <stop offset="100%" stopColor="#310f16" />
            </radialGradient>

            {/* Phase 1 (0.0s - 1.2s): Subtle lower ember reflection near the newly lit wick */}
            <radialGradient id={`silk-base-ember-${uid}`} cx="50%" cy="94%" r="48%">
              <stop offset="0%" stopColor="#ffd77a" stopOpacity="0.72" />
              <stop offset="48%" stopColor="#df6a26" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#7c1d1d" stopOpacity="0" />
            </radialGradient>

            {/* Phase 2 (1.2s - 3.0s): Translucent glowing crimson-amber / golden-silk radiance */}
            <radialGradient id={`silk-lit-${uid}`} cx="50%" cy="76%" r="78%">
              <stop offset="0%" stopColor="#fff9df" />
              <stop offset="24%" stopColor="#ffd36e" />
              <stop offset="56%" stopColor="#eb7728" />
              <stop offset="84%" stopColor="#be2f24" />
              <stop offset="100%" stopColor="#7f181a" />
            </radialGradient>

            {/* Dark lacquered wood cap & ring gradient */}
            <linearGradient id={`lacquer-wood-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1b0b0a" />
              <stop offset="32%" stopColor="#411b17" />
              <stop offset="55%" stopColor="#2c110f" />
              <stop offset="82%" stopColor="#471d18" />
              <stop offset="100%" stopColor="#170808" />
            </linearGradient>

            {/* Antique gold bevel trim */}
            <linearGradient id={`antique-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8d6223" />
              <stop offset="30%" stopColor="#f0d18c" />
              <stop offset="52%" stopColor="#c9953b" />
              <stop offset="80%" stopColor="#f6dea2" />
              <stop offset="100%" stopColor="#7b521b" />
            </linearGradient>

            {/* Warm burner flame gradient */}
            <radialGradient id={`burner-flame-${uid}`} cx="50%" cy="66%" r="58%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="42%" stopColor="#ffe17d" />
              <stop offset="82%" stopColor="#f07224" />
              <stop offset="100%" stopColor="rgba(240, 114, 36, 0)" />
            </radialGradient>

            {/* Crimson silk ribbon gradient */}
            <linearGradient id={`ribbon-crimson-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#b91c1c" />
              <stop offset="55%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#6b1116" stopOpacity="0.88" />
            </linearGradient>

            {/* Upward-rising clip mask so warm-air illumination climbs from bottom wick to top cap over 1.8s */}
            <clipPath id={`warm-rise-clip-${uid}`}>
              <motion.rect
                x="30"
                width="200"
                initial={false}
                animate={
                  isWarmingOrLifting
                    ? { y: 36, height: 174 }
                    : state === 'burner_lit'
                      ? { y: 170, height: 40 }
                      : { y: 210, height: 0 }
                }
                transition={
                  state === 'warming'
                    ? { duration: 1.75, ease: [0.22, 0.85, 0.32, 1] }
                    : state === 'burner_lit'
                      ? { duration: 0.9, ease: 'easeOut' }
                      : { duration: 0.35 }
                }
              />
            </clipPath>
          </defs>

          {/* Hanging Chinese Knot, Silky Tassel & Swaying Ribbon Tail (anchored beneath wooden ring) */}
          <g
            className={`chinese-lantern-tail-group ${
              isWarmingOrLifting ? 'chinese-lantern-tail-group--buoyant' : ''
            }`}
          >
            {/* Braided gold cord dropping from bottom wooden ring */}
            <line
              x1="130"
              y1="216"
              x2="130"
              y2="236"
              stroke={`url(#antique-gold-${uid})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Traditional Chinese Decorative Knot (Pan Chang mystic diamond knot) */}
            <g transform="translate(130 245)">
              <path
                d="M 0 -10 L 10 0 L 0 10 L -10 0 Z"
                fill="#991b1b"
                stroke="#dc2626"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M 0 -6.5 L 6.5 0 L 0 6.5 L -6.5 0 Z"
                fill="none"
                stroke="#f0c86e"
                strokeWidth="1.2"
              />
              {/* Side knot loops */}
              <circle cx="-11.5" cy="0" r="2.6" fill="none" stroke="#b91c1c" strokeWidth="1.4" />
              <circle cx="11.5" cy="0" r="2.6" fill="none" stroke="#b91c1c" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="2.2" fill="#f3d285" />
            </g>

            {/* Antique-gold tassel crown bead & collar */}
            <circle cx="130" cy="257.5" r="3.4" fill={`url(#antique-gold-${uid})`} />
            <rect
              x="125.5"
              y="260"
              width="9"
              height="4.5"
              rx="1.8"
              fill={`url(#antique-gold-${uid})`}
            />

            {/* Softly undulating twin silk ribbon tail trailing beneath the tassel */}
            <g className="chinese-lantern-ribbon-primary">
              <path
                d="M 128 264 C 122 288, 136 312, 127 338 C 123 349, 125 358, 129 365 C 132 357, 133 348, 135 337 C 142 311, 130 288, 133 264 Z"
                fill={`url(#ribbon-crimson-${uid})`}
                stroke="rgba(244, 198, 108, 0.35)"
                strokeWidth="0.6"
              />
              {/* Delicate gold accent thread running down primary ribbon */}
              <path
                d="M 130 266 C 126 289, 137 313, 130 340 C 128 349, 128.5 356, 130 361"
                fill="none"
                stroke="#e8be6a"
                strokeWidth="0.8"
                strokeOpacity="0.65"
                strokeLinecap="round"
              />
            </g>

            <g className="chinese-lantern-ribbon-secondary">
              <path
                d="M 131.5 264 C 137 284, 126 306, 135 328 C 138 337, 137 345, 133.5 351 C 131.5 344, 131 337, 129 327 C 122 305, 132 284, 128.5 264 Z"
                fill="#b91c1c"
                fillOpacity="0.82"
              />
            </g>

            {/* Layered silky crimson-and-gold tassel strands */}
            <g strokeLinecap="round">
              <line x1="126.5" y1="264" x2="123.5" y2="296" stroke="#991b1b" strokeWidth="1.6" />
              <line x1="128.2" y1="264" x2="126.8" y2="299" stroke="#dc2626" strokeWidth="1.5" />
              <line x1="130" y1="264" x2="130" y2="301" stroke="#e5b85c" strokeWidth="1.3" />
              <line x1="131.8" y1="264" x2="133.2" y2="299" stroke="#dc2626" strokeWidth="1.5" />
              <line x1="133.5" y1="264" x2="136.5" y2="296" stroke="#991b1b" strokeWidth="1.6" />
            </g>
          </g>

          {/* Top Brass Hanging Ring & Dark Lacquered Top Cap */}
          <g>
            <circle
              cx="130"
              cy="24"
              r="7.5"
              fill="none"
              stroke={`url(#antique-gold-${uid})`}
              strokeWidth="2.4"
            />
            <rect
              x="125"
              y="30"
              width="10"
              height="6"
              rx="2"
              fill={`url(#antique-gold-${uid})`}
            />
            <path
              d="M 86 48 C 90 36, 108 33, 130 33 C 152 33, 170 36, 174 48 Z"
              fill={`url(#lacquer-wood-${uid})`}
              stroke={`url(#antique-gold-${uid})`}
              strokeWidth="1.3"
            />
            <ellipse
              cx="130"
              cy="48"
              rx="45"
              ry="5.5"
              fill={`url(#lacquer-wood-${uid})`}
              stroke={`url(#antique-gold-${uid})`}
              strokeWidth="1.4"
            />
          </g>

          {/* Rounded Traditional Chinese Lantern Silk Body (Unlit Base) */}
          <path
            d={SILK_BODY_PATH}
            fill={`url(#silk-unlit-${uid})`}
            stroke="rgba(218, 174, 102, 0.35)"
            strokeWidth="1.2"
          />

          {/* Phase 1 (0.0s - 1.2s): Focused low warm ember glow right above the fuel wick */}
          <motion.path
            d={SILK_BODY_PATH}
            fill={`url(#silk-base-ember-${uid})`}
            initial={false}
            animate={{ opacity: isBurnerActive ? 1 : 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
          />

          {/* Phase 2 (1.2s - 3.0s): Warm golden-amber glow radiating upward through the silk panels */}
          <g clipPath={`url(#warm-rise-clip-${uid})`}>
            <motion.path
              d={SILK_BODY_PATH}
              fill={`url(#silk-lit-${uid})`}
              stroke="#fbd38d"
              strokeWidth="1.3"
              initial={false}
              animate={{ opacity: isWarmingOrLifting ? 1 : state === 'burner_lit' ? 0.45 : 0 }}
              transition={{ duration: state === 'warming' ? 1.65 : 0.65, ease: 'easeOut' }}
            />
          </g>

          {/* Curved Vertical Silk Panel Seams & Delicate Horizontal Bamboo Rib Rings */}
          <g
            fill="none"
            stroke={isWarmingOrLifting ? 'rgba(116, 28, 14, 0.46)' : 'rgba(38, 12, 14, 0.55)'}
            strokeWidth="1.2"
          >
            {/* Vertical panel ribs */}
            <path d="M 102 204 C 72 162, 72 90, 102 48" />
            <path d="M 158 204 C 188 162, 188 90, 158 48" />
            <path d="M 130 205 L 130 47" strokeOpacity="0.48" />

            {/* Delicate horizontal bamboo rib rings curving naturally across the barrel */}
            <path d="M 60 82 Q 130 92 200 82" strokeOpacity="0.62" />
            <path d="M 52 116 Q 130 128 208 116" strokeOpacity="0.68" />
            <path d="M 54 150 Q 130 162 206 150" strokeOpacity="0.66" />
            <path d="M 66 182 Q 130 193 194 182" strokeOpacity="0.6" />
          </g>

          {/* Subtle antique-gold horizontal silk highlight sheen on the bamboo ribs when glowing */}
          {isWarmingOrLifting && (
            <motion.g
              fill="none"
              stroke="#fde68a"
              strokeWidth="0.7"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
            >
              <path d="M 54 115 Q 130 127 206 115" />
              <path d="M 56 149 Q 130 161 204 149" />
            </motion.g>
          )}

          {/* Dark Lacquered Bottom Wooden Ring, Aperture & Fuel Wick */}
          <g>
            {/* Bottom lacquered wooden collar */}
            <path
              d="M 82 202 L 85 215 C 102 222, 158 222, 175 215 L 178 202 Z"
              fill={`url(#lacquer-wood-${uid})`}
              stroke={`url(#antique-gold-${uid})`}
              strokeWidth="1.3"
            />
            <ellipse
              cx="130"
              cy="206"
              rx="47"
              ry="8.5"
              fill={isBurnerActive ? '#4a170c' : '#1d0e10'}
              stroke={`url(#antique-gold-${uid})`}
              strokeWidth="1.8"
            />
            {/* Crossed brass wire holding central fuel wax cell */}
            <line
              x1="85"
              y1="206"
              x2="175"
              y2="206"
              stroke={isBurnerActive ? '#d8a24a' : '#7a6348'}
              strokeWidth="1.2"
            />
            <rect
              x="123"
              y="201"
              width="14"
              height="8"
              rx="2.2"
              fill={isBurnerActive ? '#7c2d12' : '#423531'}
            />
            {/* Short fuel wick tip */}
            <line
              x1="130"
              y1="201"
              x2="130"
              y2="196"
              stroke={isBurnerActive ? '#f59e0b' : '#2a1d19'}
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>

          {/* Burner Flame: Small & focused during Phase 1 (0.0s - 1.2s), taller & warmer in Phase 2 */}
          {isBurnerActive && (
            <motion.g
              style={{ originX: '130px', originY: '198px' }}
              initial={{ opacity: 0, scale: 0.25 }}
              animate={
                isWarmingOrLifting
                  ? {
                      opacity: 1,
                      scale: [0.98, 1.06, 0.99, 1.04],
                      rotate: [-1.4, 1.4, -0.9, 0.8],
                    }
                  : {
                      opacity: 1,
                      scale: [0.58, 0.64, 0.6, 0.63],
                      rotate: [-1, 1, -0.6, 0],
                    }
              }
              transition={{
                opacity: { duration: 0.35 },
                scale: { duration: 0.95, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: 1.0, repeat: Infinity, ease: 'easeInOut' },
              }}
            >
              <circle
                cx="130"
                cy="185"
                r={isWarmingOrLifting ? 28 : 18}
                fill={`url(#burner-flame-${uid})`}
              />
              <path
                d="M 130 200 C 120 192, 120 174, 130 162 C 140 174, 140 192, 130 200 Z"
                fill={`url(#burner-flame-${uid})`}
              />
              <path
                d="M 130 197.5 C 126 192, 126 182, 130 175 C 134 182, 134 192, 130 197.5 Z"
                fill="#fffef7"
              />
            </motion.g>
          )}
        </svg>
      </div>
    </motion.div>
  );
}
