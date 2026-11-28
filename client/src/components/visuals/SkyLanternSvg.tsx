import { motion } from 'framer-motion';
import { useId, type RefObject } from 'react';

export type LanternVisualState = 'unlit' | 'igniting' | 'lifting';

export interface SkyLanternSvgProps {
  readonly state: LanternVisualState;
  /** Hitbox ref anchored at the lantern's bottom fuel cell for MatchboxIgniter */
  readonly fuelCellRef?: RefObject<HTMLDivElement>;
  /** Pulses a warm target halo around the fuel cell while a lit match approaches */
  readonly highlightFuelCell?: boolean;
  readonly className?: string;
}

/**
 * Handcrafted mulberry-paper sky lantern resting on the twilight terrace table.
 * Transitions seamlessly from unlit moonlight paper -> warm saffron-gold ignition
 * -> buoyant upward lift as KathmanduSkyCanvas carries it into the stars.
 */
export function SkyLanternSvg({
  state,
  fuelCellRef,
  highlightFuelCell = false,
  className = '',
}: SkyLanternSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isLit = state === 'igniting' || state === 'lifting';
  const isLifting = state === 'lifting';

  return (
    <motion.div
      className={`relative flex items-center justify-center select-none ${className}`}
      initial={{ opacity: 0, y: 18, scale: 0.92 }}
      animate={
        isLifting
          ? { opacity: 0, y: -155, scale: 0.72 }
          : isLit
            ? { opacity: 1, y: [0, -8, -4], scale: 1.03 }
            : { opacity: 1, y: 0, scale: 1 }
      }
      exit={{ opacity: 0, y: -24, scale: 0.9 }}
      transition={
        isLifting
          ? { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
          : isLit
            ? { duration: 0.9, ease: 'easeOut' }
            : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
      }
    >
      {/* Invisible target hitbox anchored over the lantern's bottom fuel cell */}
      <div
        ref={fuelCellRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[14%] left-1/2 z-20 h-14 w-24 -translate-x-1/2 rounded-full"
      >
        {highlightFuelCell && !isLit && (
          <motion.div
            className="h-full w-full rounded-full border border-amber-300/75 bg-amber-400/20 blur-[2px]"
            animate={{ scale: [0.9, 1.16, 0.9], opacity: [0.45, 0.95, 0.45] }}
            transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
      </div>
      {/* Warm saffron-gold halo blooming outward when ignited */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl"
        animate={{
          opacity: isLit ? [0.65, 0.92, 0.78] : 0.14,
          scale: isLit ? [0.95, 1.22, 1.1] : 0.85,
          backgroundColor: isLit
            ? 'rgba(248, 178, 66, 0.52)'
            : 'rgba(170, 192, 238, 0.2)',
        }}
        transition={
          isLit
            ? { duration: 1.3, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.6 }
        }
      />

      <svg
        viewBox="0 0 260 310"
        className="relative z-10 h-auto w-full max-w-[235px] overflow-visible drop-shadow-[0_20px_36px_rgba(0,0,0,0.65)]"
        role="img"
        aria-label={
          isLit
            ? 'Glowing saffron-gold paper sky lantern rising into the twilight sky'
            : 'Unlit handmade paper sky lantern resting on the twilight terrace table'
        }
      >
        <defs>
          {/* Unlit moonlight rice-paper gradient */}
          <radialGradient id={`paper-unlit-${uid}`} cx="45%" cy="38%" r="72%">
            <stop offset="0%" stopColor="#efe8da" />
            <stop offset="58%" stopColor="#c7beae" />
            <stop offset="100%" stopColor="#7c756c" />
          </radialGradient>

          {/* Ignited saffron-gold inner radiance */}
          <radialGradient id={`paper-lit-${uid}`} cx="50%" cy="74%" r="76%">
            <stop offset="0%" stopColor="#fffdf0" />
            <stop offset="28%" stopColor="#ffdb78" />
            <stop offset="65%" stopColor="#eb8e34" />
            <stop offset="100%" stopColor="#a4421a" />
          </radialGradient>

          <radialGradient id={`inner-flame-${uid}`} cx="50%" cy="62%" r="55%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="42%" stopColor="#ffdc7a" />
            <stop offset="82%" stopColor="#f07224" />
            <stop offset="100%" stopColor="rgba(240, 114, 36, 0)" />
          </radialGradient>
        </defs>

        {/* Tabletop shadow beneath resting lantern */}
        <motion.ellipse
          cx="130"
          cy="282"
          rx="64"
          ry="10"
          fill="rgba(0, 0, 0, 0.48)"
          animate={{ opacity: isLifting ? 0 : isLit ? 0.28 : 0.55, scaleX: isLit ? 0.85 : 1 }}
          transition={{ duration: 0.6 }}
        />

        {/* Lantern paper silhouette (base unlit layer) */}
        <path
          d="M 86 244 C 52 198, 44 106, 80 56 Q 130 28 180 56 C 216 106, 208 198, 174 244 Z"
          fill={`url(#paper-unlit-${uid})`}
          stroke="rgba(245, 226, 184, 0.32)"
          strokeWidth="1.4"
        />

        {/* Illuminated saffron paper overlay that blooms smoothly on ignition */}
        <motion.path
          d="M 86 244 C 52 198, 44 106, 80 56 Q 130 28 180 56 C 216 106, 208 198, 174 244 Z"
          fill={`url(#paper-lit-${uid})`}
          stroke="#ffe5a3"
          strokeWidth="1.5"
          initial={false}
          animate={{ opacity: isLit ? 1 : 0 }}
          transition={{ duration: 0.72, ease: 'easeOut' }}
        />

        {/* Subtle arched bamboo ribs & horizontal paper creases */}
        <g
          fill="none"
          stroke={isLit ? 'rgba(136, 48, 14, 0.36)' : 'rgba(84, 72, 62, 0.34)'}
          strokeWidth="1.25"
        >
          <path d="M 105 246 C 84 190, 82 106, 104 48" />
          <path d="M 155 246 C 176 190, 178 106, 156 48" />
          <path d="M 130 248 L 130 42" strokeOpacity="0.45" />
          <path d="M 62 128 Q 130 140 198 128" strokeOpacity="0.4" />
          <path d="M 68 186 Q 130 198 192 186" strokeOpacity="0.4" />
        </g>

        {/* Subtle ornamental crescent & star watermark pressed on the paper */}
        <g opacity={isLit ? 0.65 : 0.25}>
          <path
            d="M 127 116 A 13 13 0 1 0 143 134 A 10 10 0 1 1 127 116 Z"
            fill={isLit ? '#fff7d6' : '#5e564e'}
          />
          <circle cx="141" cy="119" r="2.2" fill={isLit ? '#fff7d6' : '#5e564e'} />
        </g>

        {/* Bottom bamboo/brass aperture rim & cross wires */}
        <ellipse
          cx="130"
          cy="245"
          rx="44"
          ry="10.5"
          fill={isLit ? '#4e1d0d' : '#2a262c'}
          stroke={isLit ? '#e4b25c' : '#8a7a62'}
          strokeWidth="2.2"
        />
        <line
          x1="88"
          y1="245"
          x2="172"
          y2="245"
          stroke={isLit ? '#d6a04a' : '#6c6258'}
          strokeWidth="1.2"
        />

        {/* Fuel wax cell suspended at center of bottom rim */}
        <rect
          x="122"
          y="239"
          width="16"
          height="9"
          rx="2.5"
          fill={isLit ? '#8a3614' : '#4a433d'}
        />

        {/* Flickering inner ignition flame */}
        {isLit && (
          <motion.g
            style={{ originX: '130px', originY: '239px' }}
            initial={{ opacity: 0, scale: 0.25 }}
            animate={{
              opacity: 1,
              scale: [0.95, 1.12, 1.0, 1.08],
              rotate: [-2, 2.5, -1.5, 2],
            }}
            transition={{
              opacity: { duration: 0.35 },
              scale: { duration: 0.65, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: 0.55, repeat: Infinity, ease: 'easeInOut' },
            }}
          >
            <circle cx="130" cy="224" r="32" fill={`url(#inner-flame-${uid})`} />
            <path
              d="M 130 241 C 118 232, 118 210, 130 196 C 142 210, 142 232, 130 241 Z"
              fill={`url(#inner-flame-${uid})`}
            />
            <path
              d="M 130 238 C 125 232, 125 220, 130 212 C 135 220, 135 232, 130 238 Z"
              fill="#ffffff"
            />
          </motion.g>
        )}
      </svg>
    </motion.div>
  );
}
