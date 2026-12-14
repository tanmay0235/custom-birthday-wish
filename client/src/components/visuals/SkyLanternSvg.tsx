import { motion } from 'framer-motion';
import { useId, type RefObject } from 'react';
import './SkyLanternSvg.css';

export type LanternVisualState = 'closed' | 'fuse_burning' | 'blooming' | 'lifting';

export interface SkyLanternSvgProps {
  readonly state: LanternVisualState;
  /** Hitbox ref anchored strictly at the bottom tip of the hanging fuse-tail for MatchboxIgniter */
  readonly fuelCellRef?: RefObject<HTMLDivElement>;
  /** Pulses a warm target halo around the bottom fuse-tail tip while a lit match approaches */
  readonly highlightFuelCell?: boolean;
  readonly className?: string;
}

// Elegant curved lotus petal paths anchored around the base hinge (140, 206)
const OUTER_PETAL_PATH =
  'M 140 206 C 98 184, 94 112, 140 66 C 186 112, 182 184, 140 206 Z';
const MID_PETAL_PATH =
  'M 140 206 C 106 184, 104 118, 140 76 C 176 118, 174 184, 140 206 Z';
const INNER_PETAL_PATH =
  'M 140 206 C 114 184, 114 128, 140 88 C 166 128, 166 184, 140 206 Z';

/**
 * Interactive Blooming Lotus Sky Lantern with a burning fuse-tail:
 * 1. `closed`: Layered crimson-rose & saffron-gold silk petals folded tightly upward
 *    around a dark lacquered base, with a dangling braided fuse-tail below.
 * 2. `fuse_burning` (~1.8s): Bright glowing ember spark travels steadily upward along
 *    the fuse-tail as it consumes up to the dark lacquered brim.
 * 3. `blooming`: Layered lotus petals open smoothly outward (`rotate` GPU transforms),
 *    revealing a radiant golden inner flame burning at the heart of the open lotus.
 * 4. `lifting`: Open glowing lotus rises gracefully into the starry sky.
 */
export function SkyLanternSvg({
  state,
  fuelCellRef,
  highlightFuelCell = false,
  className = '',
}: SkyLanternSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isFuseBurning = state === 'fuse_burning';
  const isOpen = state === 'blooming' || state === 'lifting';
  const isLifting = state === 'lifting';

  const auraClass = isOpen
    ? 'lotus-lantern-aura lotus-lantern-aura--blooming'
    : isFuseBurning
      ? 'lotus-lantern-aura lotus-lantern-aura--fuse'
      : 'lotus-lantern-aura';

  const fuseCordClass = isOpen
    ? 'lotus-fuse-cord lotus-fuse-cord--consumed'
    : isFuseBurning
      ? 'lotus-fuse-cord lotus-fuse-cord--burning'
      : 'lotus-fuse-cord';

  return (
    <motion.div
      className={`lotus-lantern-root ${className}`}
      initial={{ opacity: 0, y: 26, scale: 0.92 }}
      animate={
        isLifting
          ? { opacity: 0, y: -190, scale: 0.72 }
          : { opacity: 1, y: 0, scale: isOpen ? 1.04 : 1 }
      }
      exit={{ opacity: 0, y: -24, scale: 0.9 }}
      transition={
        isLifting
          ? { duration: 1.15, ease: [0.22, 1, 0.36, 1] }
          : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
      }
    >
      {/* Expanding warm golden aura once the lotus blooms open */}
      <div aria-hidden="true" className={auraClass} />

      <div
        className={`lotus-lantern-stage ${
          state === 'blooming' ? 'lotus-lantern-stage--blooming' : ''
        }`}
      >
        {/* Hitbox anchored right at the bottom tip of the hanging fuse-tail */}
        <div ref={fuelCellRef} aria-hidden="true" className="lotus-fuse-tip-hitbox">
          {highlightFuelCell && state === 'closed' && (
            <div className="lotus-fuse-tip-ring" />
          )}
        </div>

        <svg
          viewBox="0 0 280 370"
          className="lotus-lantern-svg"
          role="img"
          aria-label={
            isOpen
              ? 'Open blooming crimson-rose and saffron-gold lotus sky lantern glowing with an inner golden flame'
              : isFuseBurning
                ? 'Closed lotus sky lantern with a glowing ember spark burning upward along its fuse-tail'
                : 'Closed crimson-rose and saffron-gold lotus bud sky lantern with a hanging fuse-tail ready to be lit'
          }
        >
          <defs>
            {/* Outer crimson-rose & dusk-saffron silk petal gradient */}
            <linearGradient id={`petal-outer-${uid}`} x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#6c1423" />
              <stop offset="38%" stopColor="#ad2238" />
              <stop offset="76%" stopColor="#d9534f" />
              <stop offset="100%" stopColor="#f3a668" />
            </linearGradient>

            {/* Mid crimson-amber silk petal gradient */}
            <linearGradient id={`petal-mid-${uid}`} x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#861a2c" />
              <stop offset="42%" stopColor="#c93644" />
              <stop offset="78%" stopColor="#eb7d44" />
              <stop offset="100%" stopColor="#fbd38d" />
            </linearGradient>

            {/* Inner warm rose-to-saffron-gold silk petal gradient */}
            <linearGradient id={`petal-inner-${uid}`} x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#a82636" />
              <stop offset="38%" stopColor="#e25d42" />
              <stop offset="74%" stopColor="#f6ad55" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>

            {/* Radiant backlit golden-silk overlay blooming when the center flame ignites */}
            <radialGradient id={`petal-lit-sheen-${uid}`} cx="50%" cy="84%" r="76%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.92" />
              <stop offset="34%" stopColor="#fde047" stopOpacity="0.58" />
              <stop offset="72%" stopColor="#fb923c" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>

            {/* Dark lacquered wooden lotus base */}
            <linearGradient id={`lotus-lacquer-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#170909" />
              <stop offset="30%" stopColor="#3f1a18" />
              <stop offset="56%" stopColor="#26100f" />
              <stop offset="82%" stopColor="#461d1a" />
              <stop offset="100%" stopColor="#140808" />
            </linearGradient>

            {/* Antique gold lotus collar trim */}
            <linearGradient id={`lotus-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8c6222" />
              <stop offset="30%" stopColor="#f0d18c" />
              <stop offset="52%" stopColor="#c8943c" />
              <stop offset="80%" stopColor="#f6dea2" />
              <stop offset="100%" stopColor="#7a511a" />
            </linearGradient>

            {/* Inner golden lotus heart flame gradient */}
            <radialGradient id={`lotus-heart-flame-${uid}`} cx="50%" cy="64%" r="58%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="38%" stopColor="#fef08a" />
              <stop offset="76%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
            </radialGradient>

            {/* Bright burning fuse spark radial glow */}
            <radialGradient id={`fuse-spark-glow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="32%" stopColor="#fef08a" />
              <stop offset="68%" stopColor="#f97316" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* === DANGLING BRAIDED FUSE-TAIL & BURNING EMBER SPARK (y: 224 -> 338) === */}
          <g className={fuseCordClass}>
            {/* Braided hemp-and-gold fuse-tail with delicate weave dashes */}
            <path
              d="M 140 224 Q 144 254, 138 282 Q 134 308, 140 338"
              fill="none"
              stroke="#9a7242"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M 140 224 Q 144 254, 138 282 Q 134 308, 140 338"
              fill="none"
              stroke="#e6c278"
              strokeWidth="2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            {/* Tiny crimson-gold braided end knot at the bottom fuse tip */}
            <circle cx="140" cy="338" r="4.5" fill="#b45309" stroke="#fde68a" strokeWidth="1" />
          </g>

          {/* Bright Sizzling Ember Spark Climbing Smoothly Upward Along the Fuse (1.8s) */}
          {isFuseBurning && (
            <g className="lotus-fuse-spark-rider">
              <g transform="translate(140 338)">
                <g className="lotus-fuse-spark-flicker">
                  <circle cx="0" cy="0" r="22" fill={`url(#fuse-spark-glow-${uid})`} />
                  <circle cx="0" cy="0" r="6.5" fill="#fffbeb" />
                  {/* Tiny sizzling spark needles bursting off the burning fuse tip */}
                  <line x1="-13" y1="-5" x2="-6" y2="-2" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="13" y1="-4" x2="6" y2="-1" stroke="#fb923c" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="-9" y1="9" x2="-4" y2="4" stroke="#facc15" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="10" y1="8" x2="4" y2="3" stroke="#fff7d6" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              </g>
            </g>
          )}

          {/* === LAYERED SILK LOTUS PETALS + RADIANT INNER GOLDEN FLAME === */}
          <g className={isOpen ? 'lotus-petals-open' : ''}>
            {/* 1. Back Central Crown Petal */}
            <g className="lotus-petal lotus-petal--back-center">
              <path
                d={OUTER_PETAL_PATH}
                fill={`url(#petal-outer-${uid})`}
                stroke="rgba(253, 218, 146, 0.45)"
                strokeWidth="1.1"
              />
              <path d={OUTER_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
            </g>

            {/* 2. Outer Left & Right Silk Petals (open wide to ±58deg) */}
            <g className="lotus-petal lotus-petal--outer-left">
              <path
                d={OUTER_PETAL_PATH}
                fill={`url(#petal-outer-${uid})`}
                stroke="rgba(253, 218, 146, 0.5)"
                strokeWidth="1.2"
              />
              <path d={OUTER_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
              <path d="M 140 202 Q 134 140 140 74" fill="none" stroke="rgba(254, 240, 138, 0.25)" strokeWidth="0.9" />
            </g>

            <g className="lotus-petal lotus-petal--outer-right">
              <path
                d={OUTER_PETAL_PATH}
                fill={`url(#petal-outer-${uid})`}
                stroke="rgba(253, 218, 146, 0.5)"
                strokeWidth="1.2"
              />
              <path d={OUTER_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
              <path d="M 140 202 Q 146 140 140 74" fill="none" stroke="rgba(254, 240, 138, 0.25)" strokeWidth="0.9" />
            </g>

            {/* 3. Mid Left & Right Silk Petals (open gracefully to ±36deg) */}
            <g className="lotus-petal lotus-petal--mid-left">
              <path
                d={MID_PETAL_PATH}
                fill={`url(#petal-mid-${uid})`}
                stroke="rgba(254, 226, 162, 0.55)"
                strokeWidth="1.2"
              />
              <path d={MID_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
            </g>

            <g className="lotus-petal lotus-petal--mid-right">
              <path
                d={MID_PETAL_PATH}
                fill={`url(#petal-mid-${uid})`}
                stroke="rgba(254, 226, 162, 0.55)"
                strokeWidth="1.2"
              />
              <path d={MID_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
            </g>

            {/* 4. Radiant Golden Inner Flame Revealed in the Center as Petals Bloom Open */}
            <g transform="translate(140 200)">
              <g
                className={`lotus-center-flame-wrap ${
                  isOpen ? 'lotus-center-flame-wrap--active' : ''
                }`}
              >
                <g className="lotus-center-flame">
                  <circle cx="0" cy="-26" r="46" fill={`url(#lotus-heart-flame-${uid})`} />
                  <path
                    d="M 0 4 C -18 -10, -17 -40, 0 -64 C 17 -40, 18 -10, 0 4 Z"
                    fill={`url(#lotus-heart-flame-${uid})`}
                  />
                  <path
                    d="M 0 0 C -9 -10, -8.5 -28, 0 -44 C 8.5 -28, 9 -10, 0 0 Z"
                    fill="#fef08a"
                  />
                  <path
                    d="M 0 -2 C -4.2 -9, -4 -19, 0 -28 C 4 -19, 4.2 -9, 0 -2 Z"
                    fill="#ffffff"
                  />
                </g>
              </g>
            </g>

            {/* 5. Inner Left & Right Translucent Front Petals (unfold to ±18deg framing the inner flame) */}
            <g className="lotus-petal lotus-petal--inner-left">
              <path
                d={INNER_PETAL_PATH}
                fill={`url(#petal-inner-${uid})`}
                fillOpacity={isOpen ? 0.86 : 0.98}
                stroke="rgba(255, 240, 198, 0.62)"
                strokeWidth="1.2"
              />
              <path d={INNER_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
            </g>

            <g className="lotus-petal lotus-petal--inner-right">
              <path
                d={INNER_PETAL_PATH}
                fill={`url(#petal-inner-${uid})`}
                fillOpacity={isOpen ? 0.86 : 0.98}
                stroke="rgba(255, 240, 198, 0.62)"
                strokeWidth="1.2"
              />
              <path d={INNER_PETAL_PATH} fill={`url(#petal-lit-sheen-${uid})`} className="lotus-petal-glow-overlay" />
            </g>
          </g>

          {/* === DARK LACQUERED WOODEN LOTUS BASE & ANTIQUE GOLD BRIM === */}
          <g>
            <path
              d="M 96 202 L 106 220 C 120 227, 160 227, 174 220 L 184 202 Z"
              fill={`url(#lotus-lacquer-${uid})`}
              stroke={`url(#lotus-gold-${uid})`}
              strokeWidth="1.5"
            />
            <ellipse
              cx="140"
              cy="203"
              rx="45"
              ry="7.5"
              fill={isOpen ? '#6a2410' : '#261010'}
              stroke={`url(#lotus-gold-${uid})`}
              strokeWidth="1.8"
            />
            {/* Delicate antique-gold calyx medallion at the center of the lacquered base */}
            <circle cx="140" cy="213" r="4.2" fill={`url(#lotus-gold-${uid})`} />
            <circle cx="140" cy="224" r="3" fill={`url(#lotus-gold-${uid})`} />
          </g>
        </svg>
      </div>
    </motion.div>
  );
}
