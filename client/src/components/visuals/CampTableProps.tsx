import { useId } from 'react';
import './CampTableProps.css';

export interface CeramicFlowerStandProps {
  /** Mirrors the eucalyptus sprig and rose lean for symmetrical left/right table placement */
  readonly mirrored?: boolean;
  readonly className?: string;
}

/**
 * Glazed cream stoneware bud vase / flower stand holding a blush rose and
 * muted-sage eucalyptus sprig — placed symmetrically on both outer table edges.
 */
export function CeramicFlowerStand({
  mirrored = false,
  className = '',
}: CeramicFlowerStandProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <div aria-hidden="true" className={`camp-flower-stand ${className}`}>
      <svg
        viewBox="0 0 64 116"
        className="camp-flower-stand-svg"
        style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
      >
        <defs>
          <linearGradient id={`stand-vase-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#cbbfb0" />
            <stop offset="32%" stopColor="#fbf6ee" />
            <stop offset="68%" stopColor="#e8ded0" />
            <stop offset="100%" stopColor="#bfb19f" />
          </linearGradient>
        </defs>

        {/* Grounded tabletop contact shadow */}
        <ellipse cx="32" cy="108" rx="19" ry="4.5" fill="rgba(8, 5, 4, 0.65)" />

        {/* Arching muted-sage eucalyptus sprig */}
        <path
          d="M 33 66 C 35 48, 43 34, 52 20"
          fill="none"
          stroke="#6a8064"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse cx="38" cy="47" rx="4.6" ry="2.8" transform="rotate(-38 38 47)" fill="#7d9476" />
        <ellipse cx="44" cy="40" rx="4.3" ry="2.6" transform="rotate(24 44 40)" fill="#8ea687" />
        <ellipse cx="43" cy="31" rx="4" ry="2.4" transform="rotate(-42 43 31)" fill="#7d9476" />
        <ellipse cx="50" cy="26" rx="3.6" ry="2.2" transform="rotate(28 50 26)" fill="#98b091" />
        <ellipse cx="52" cy="18" rx="3" ry="2" transform="rotate(-12 52 18)" fill="#a5bca0" />

        {/* Secondary eucalyptus leaf balancing left side */}
        <path
          d="M 30 66 C 24 54, 18 46, 13 38"
          fill="none"
          stroke="#62785c"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <ellipse cx="19" cy="48" rx="3.8" ry="2.3" transform="rotate(34 19 48)" fill="#7d9476" />
        <ellipse cx="13" cy="39" rx="3.2" ry="2" transform="rotate(-24 13 39)" fill="#8fa789" />

        {/* Blush rose stem & sepal leaf */}
        <path
          d="M 31 66 C 29 54, 27 44, 26 36"
          fill="none"
          stroke="#5d7258"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path d="M 29 52 C 22 50, 19 46, 22 42 C 26 44, 28 48, 29 52 Z" fill="#748a6f" />

        {/* Layered blush-rose bloom */}
        <g transform="translate(26 34)">
          <circle cx="-4" cy="-2.2" r="5" fill="#cf868c" />
          <circle cx="4" cy="-2.2" r="4.9" fill="#d99499" />
          <circle cx="0" cy="2.8" r="5" fill="#dfa0a5" />
          <circle cx="0" cy="-1" r="4.5" fill="#f0c1c3" />
          <path
            d="M -2.8 -1 C -2.2 -3.6, 2.2 -3.6, 2.8 -0.8 C 3 1.5, 0.2 2.6, -1.8 1.3 C -3 0.4, -2.4 -1.8, -0.4 -2"
            fill="none"
            stroke="#fae2e1"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
        </g>

        {/* Cream stoneware bud vase with delicate antique-gold collar rim */}
        <path
          d="M 25 62 C 25 67, 23 71, 19 77 C 14 86, 15 99, 21 106 L 43 106 C 49 99, 50 86, 45 77 C 41 71, 39 67, 39 62 Z"
          fill={`url(#stand-vase-${uid})`}
          stroke="rgba(160, 142, 122, 0.55)"
          strokeWidth="0.85"
        />
        <ellipse
          cx="32"
          cy="62"
          rx="7"
          ry="2.2"
          fill="#faf4ea"
          stroke="#cca052"
          strokeWidth="0.95"
        />
      </svg>
    </div>
  );
}

export interface MiniDiscoProjectorProps {
  readonly className?: string;
}

/**
 * Actively lit miniature tabletop disco projector with a sleek dark metallic
 * base, vibrant multi-color LED core (warm gold, magenta & cyan), illuminated
 * faceted crystal dome highlights, and 6 feathered volumetric light rays.
 */
export function MiniDiscoProjector({ className = '' }: MiniDiscoProjectorProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <div aria-hidden="true" className={`camp-disco-projector ${className}`}>
      {/* 6 feathered volumetric light rays fanning outward (mix-blend-mode: screen) */}
      <div className="camp-disco-rays-fan">
        <span className="camp-disco-ray camp-disco-ray--1" />
        <span className="camp-disco-ray camp-disco-ray--2" />
        <span className="camp-disco-ray camp-disco-ray--3" />
        <span className="camp-disco-ray camp-disco-ray--4" />
        <span className="camp-disco-ray camp-disco-ray--5" />
        <span className="camp-disco-ray camp-disco-ray--6" />
      </div>

      {/* Luminous multi-color halo hugging the actively glowing glass dome */}
      <div className="camp-disco-dome-halo" />

      <svg viewBox="0 0 84 86" className="camp-disco-svg">
        <defs>
          <clipPath id={`disco-dome-clip-${uid}`}>
            <path d="M 14 54 A 28 30 0 0 1 70 54 Z" />
          </clipPath>

          <linearGradient id={`disco-metal-base-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#12111a" />
            <stop offset="28%" stopColor="#4c485e" />
            <stop offset="56%" stopColor="#262434" />
            <stop offset="82%" stopColor="#58546d" />
            <stop offset="100%" stopColor="#100f18" />
          </linearGradient>

          {/* Vibrant actively lit multi-color LED core inside the faceted dome */}
          <radialGradient id={`disco-led-core-${uid}`} cx="50%" cy="76%" r="68%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="26%" stopColor="#fef08a" stopOpacity="0.96" />
            <stop offset="56%" stopColor="#f472b6" stopOpacity="0.82" />
            <stop offset="82%" stopColor="#22d3ee" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.45" />
          </radialGradient>

          <linearGradient id={`disco-glass-shell-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.48)" />
            <stop offset="50%" stopColor="rgba(253, 224, 128, 0.22)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.28)" />
          </linearGradient>
        </defs>

        {/* Grounded tabletop contact shadow */}
        <ellipse cx="42" cy="79" rx="30" ry="5.5" fill="rgba(8, 5, 4, 0.72)" />

        {/* Faceted Crystal Glass Dome */}
        <path
          d="M 14 54 A 28 30 0 0 1 70 54 Z"
          fill={`url(#disco-glass-shell-${uid})`}
          stroke="rgba(255, 248, 224, 0.62)"
          strokeWidth="1.1"
        />

        {/* Actively Glowing Multi-Color LED Core & Illuminated Facet Highlights */}
        <g clipPath={`url(#disco-dome-clip-${uid})`}>
          <circle
            cx="42"
            cy="52"
            r="30"
            fill={`url(#disco-led-core-${uid})`}
            className="camp-disco-led-core"
          />

          {/* Bright illuminated pastel-gold, magenta & cyan crystal facets */}
          <polygon
            points="42,25 33,34 42,38 51,34"
            fill="#fffef5"
            fillOpacity="0.78"
            className="camp-disco-facet-spark"
          />
          <polygon
            points="24,41 33,34 36,44 22,47"
            fill="#f9a8d4"
            fillOpacity="0.72"
            className="camp-disco-facet-spark camp-disco-facet-spark--b"
          />
          <polygon
            points="60,41 51,34 48,44 62,47"
            fill="#a5f3fc"
            fillOpacity="0.74"
            className="camp-disco-facet-spark camp-disco-facet-spark--c"
          />
          <polygon
            points="36,44 42,38 48,44 42,51"
            fill="#fef08a"
            fillOpacity="0.82"
            className="camp-disco-facet-spark"
          />
          <polygon
            points="18,48 26,46 28,54 15,54"
            fill="#fde68a"
            fillOpacity="0.62"
            className="camp-disco-facet-spark camp-disco-facet-spark--c"
          />
          <polygon
            points="66,48 58,46 56,54 69,54"
            fill="#f472b6"
            fillOpacity="0.64"
            className="camp-disco-facet-spark camp-disco-facet-spark--b"
          />

          {/* Crisp luminous facet grid lines */}
          <g stroke="rgba(255, 253, 240, 0.55)" strokeWidth="0.85" fill="none">
            <path d="M 42 24 L 42 54" />
            <path d="M 42 24 L 26 39 L 22 54" />
            <path d="M 42 24 L 58 39 L 62 54" />
            <path d="M 19 42 Q 42 49 65 42" />
            <path d="M 26 33 Q 42 38 58 33" />
          </g>
        </g>

        {/* Sleek Dark Metallic Cylindrical Projector Base */}
        <ellipse
          cx="42"
          cy="54"
          rx="29"
          ry="4.5"
          fill="#2a283a"
          stroke="rgba(253, 224, 128, 0.45)"
          strokeWidth="0.9"
        />
        <path
          d="M 12 54 L 10 73 C 10 78, 74 78, 74 73 L 72 54 C 72 58.5, 12 58.5, 12 54 Z"
          fill={`url(#disco-metal-base-${uid})`}
          stroke="rgba(226, 232, 240, 0.2)"
          strokeWidth="0.75"
        />
        <path
          d="M 12 58.5 C 26 63, 58 63, 72 58.5"
          fill="none"
          stroke="rgba(253, 224, 128, 0.48)"
          strokeWidth="1"
        />
        <circle cx="42" cy="67" r="1.7" fill="#fef08a" />
      </svg>
    </div>
  );
}
