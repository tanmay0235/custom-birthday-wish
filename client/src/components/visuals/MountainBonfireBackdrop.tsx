import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { useId } from 'react';
import './MountainBonfireBackdrop.css';

interface ClearingStar {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly gold: boolean;
}

interface BonfireSpark {
  readonly id: number;
  readonly leftPct: number;
  readonly sizePx: number;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly dx1: number;
  readonly dx2: number;
}

interface CampfirePlacement {
  readonly id: string;
  readonly className: string;
  readonly phaseOffsetSec: number;
  readonly sparkCount: number;
}

const CLEARING_STARS: readonly ClearingStar[] = [
  { id: 1, leftPct: 7, topPct: 9, sizePx: 2, durationSec: 3.6, delaySec: -0.4, gold: true },
  { id: 2, leftPct: 16, topPct: 18, sizePx: 1.8, durationSec: 4.2, delaySec: -1.8, gold: false },
  { id: 3, leftPct: 26, topPct: 7, sizePx: 2.4, durationSec: 3.9, delaySec: -0.9, gold: true },
  { id: 4, leftPct: 37, topPct: 14, sizePx: 1.6, durationSec: 4.6, delaySec: -2.5, gold: false },
  { id: 5, leftPct: 49, topPct: 6, sizePx: 2.2, durationSec: 3.4, delaySec: -1.1, gold: false },
  { id: 6, leftPct: 61, topPct: 12, sizePx: 2.4, durationSec: 4.0, delaySec: -2.2, gold: true },
  { id: 7, leftPct: 73, topPct: 8, sizePx: 1.8, durationSec: 4.5, delaySec: -0.6, gold: false },
  { id: 8, leftPct: 85, topPct: 16, sizePx: 2.3, durationSec: 3.7, delaySec: -1.5, gold: true },
  { id: 9, leftPct: 93, topPct: 10, sizePx: 1.8, durationSec: 4.3, delaySec: -2.8, gold: false },
  { id: 10, leftPct: 12, topPct: 34, sizePx: 1.6, durationSec: 4.8, delaySec: -1.2, gold: false },
  { id: 11, leftPct: 31, topPct: 29, sizePx: 2, durationSec: 3.8, delaySec: -2.0, gold: true },
  { id: 12, leftPct: 68, topPct: 31, sizePx: 1.8, durationSec: 4.1, delaySec: -0.7, gold: false },
  { id: 13, leftPct: 88, topPct: 38, sizePx: 2, durationSec: 3.5, delaySec: -1.9, gold: true },
  { id: 14, leftPct: 44, topPct: 44, sizePx: 1.5, durationSec: 4.4, delaySec: -2.6, gold: false },
  { id: 15, leftPct: 79, topPct: 49, sizePx: 1.6, durationSec: 4.2, delaySec: -0.3, gold: false },
  { id: 16, leftPct: 21, topPct: 52, sizePx: 1.8, durationSec: 3.9, delaySec: -1.4, gold: true },
];

const BONFIRE_SPARKS: readonly BonfireSpark[] = [
  { id: 1, leftPct: 28, sizePx: 3, durationSec: 3.1, delaySec: -0.3, dx1: -10, dx2: 8 },
  { id: 2, leftPct: 42, sizePx: 3.5, durationSec: 3.6, delaySec: -1.2, dx1: 12, dx2: -6 },
  { id: 3, leftPct: 55, sizePx: 2.6, durationSec: 2.8, delaySec: -2.1, dx1: 16, dx2: 20 },
  { id: 4, leftPct: 68, sizePx: 3, durationSec: 3.9, delaySec: -0.8, dx1: -12, dx2: -18 },
  { id: 5, leftPct: 36, sizePx: 2.4, durationSec: 3.3, delaySec: -2.6, dx1: 8, dx2: 14 },
  { id: 6, leftPct: 50, sizePx: 3.2, durationSec: 4.1, delaySec: -1.7, dx1: -14, dx2: 6 },
  { id: 7, leftPct: 62, sizePx: 2.5, durationSec: 2.9, delaySec: -0.5, dx1: 10, dx2: -10 },
];

// 4 wood-burning campfires across the clearing & distant ridge, flanking the open center launch zone
const CLEARING_CAMPFIRES: readonly CampfirePlacement[] = [
  { id: 'fg-left', className: 'bonfire-hearth--fg-left', phaseOffsetSec: 0, sparkCount: 7 },
  { id: 'ridge-left', className: 'bonfire-hearth--ridge-left', phaseOffsetSec: -0.42, sparkCount: 3 },
  { id: 'ridge-right', className: 'bonfire-hearth--ridge-right', phaseOffsetSec: -0.78, sparkCount: 3 },
  { id: 'fg-right', className: 'bonfire-hearth--fg-right', phaseOffsetSec: -0.25, sparkCount: 6 },
];

function CampfireHearth({
  placement,
  uid,
}: {
  readonly placement: CampfirePlacement;
  readonly uid: string;
}) {
  const localId = `${uid}-${placement.id}`;
  const sparks = BONFIRE_SPARKS.slice(0, placement.sparkCount);

  return (
    <div className={`bonfire-hearth ${placement.className}`}>
      <div
        className="bonfire-ground-glow"
        style={{ animationDelay: `${placement.phaseOffsetSec}s` }}
      />

      <div className="bonfire-sparks-field">
        {sparks.map((sp) => {
          const style = {
            left: `${sp.leftPct}%`,
            width: `${sp.sizePx}px`,
            height: `${sp.sizePx}px`,
            '--sp-dur': `${sp.durationSec}s`,
            '--sp-delay': `${sp.delaySec + placement.phaseOffsetSec}s`,
            '--sp-dx1': `${sp.dx1}px`,
            '--sp-dx2': `${sp.dx2}px`,
          } as CSSProperties;

          return <span key={sp.id} className="bonfire-spark" style={style} />;
        })}
      </div>

      <svg viewBox="0 0 180 150" className="bonfire-svg">
        <defs>
          <radialGradient id={`bf-ember-bed-${localId}`} cx="50%" cy="55%" r="54%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="38%" stopColor="#f97316" />
            <stop offset="76%" stopColor="#9a2410" />
            <stop offset="100%" stopColor="rgba(120, 26, 12, 0)" />
          </radialGradient>

          <linearGradient id={`bf-flame-outer-${localId}`} x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="45%" stopColor="#f97316" />
            <stop offset="88%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>

          <linearGradient id={`bf-flame-mid-${localId}`} x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#fef9c3" />
          </linearGradient>

          <linearGradient id={`bf-log-wood-${localId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5c3624" />
            <stop offset="52%" stopColor="#3b2015" />
            <stop offset="100%" stopColor="#1e0f0b" />
          </linearGradient>
        </defs>

        {/* Back river stones */}
        <g fill="#2b2730" stroke="rgba(248, 166, 78, 0.25)" strokeWidth="1">
          <ellipse cx="52" cy="113" rx="14" ry="8" />
          <ellipse cx="78" cy="108" rx="15" ry="7.5" />
          <ellipse cx="106" cy="109" rx="15" ry="7.5" />
          <ellipse cx="131" cy="114" rx="13" ry="7.5" />
        </g>

        {/* Glowing charcoal ember bed */}
        <ellipse
          cx="90"
          cy="118"
          rx="42"
          ry="14"
          fill={`url(#bf-ember-bed-${localId})`}
          className="bonfire-ember-bed"
          style={{ animationDelay: `${placement.phaseOffsetSec}s` }}
        />

        {/* Stacked split firewood logs */}
        <g stroke="#1b0d09" strokeWidth="1">
          <path d="M 46 116 L 128 128 L 132 118 L 50 106 Z" fill={`url(#bf-log-wood-${localId})`} />
          <path d="M 134 115 L 54 128 L 50 118 L 130 105 Z" fill={`url(#bf-log-wood-${localId})`} />
          <path d="M 62 126 L 124 124 L 122 114 L 60 116 Z" fill={`url(#bf-log-wood-${localId})`} />
          <line
            x1="68"
            y1="115"
            x2="114"
            y2="115"
            stroke="#fb923c"
            strokeWidth="1.6"
            strokeOpacity="0.72"
            strokeLinecap="round"
          />
        </g>

        {/* Pure CSS 60fps Dancing Fire Tongues */}
        <g>
          <path
            d="M 74 114 C 54 102, 54 78, 70 58 C 76 74, 86 92, 82 114 Z"
            fill={`url(#bf-flame-outer-${localId})`}
            opacity="0.88"
            className="bonfire-flame-tongue bonfire-flame-tongue--outer-left"
            style={{ animationDelay: `${placement.phaseOffsetSec}s` }}
          />
          <path
            d="M 106 114 C 126 102, 124 80, 110 62 C 104 76, 94 94, 98 114 Z"
            fill={`url(#bf-flame-outer-${localId})`}
            opacity="0.88"
            className="bonfire-flame-tongue bonfire-flame-tongue--outer-right"
            style={{ animationDelay: `${placement.phaseOffsetSec - 0.24}s` }}
          />
          <path
            d="M 90 116 C 64 102, 66 66, 90 32 C 114 66, 116 102, 90 116 Z"
            fill={`url(#bf-flame-outer-${localId})`}
            className="bonfire-flame-tongue bonfire-flame-tongue--main"
            style={{ animationDelay: `${placement.phaseOffsetSec - 0.12}s` }}
          />
          <path
            d="M 90 115 C 72 103, 74 76, 90 50 C 106 76, 108 103, 90 115 Z"
            fill={`url(#bf-flame-mid-${localId})`}
            className="bonfire-flame-tongue bonfire-flame-tongue--mid"
            style={{ animationDelay: `${placement.phaseOffsetSec - 0.35}s` }}
          />
          <path
            d="M 90 114 C 80 105, 81 88, 90 72 C 99 88, 100 105, 90 114 Z"
            fill="#fffbeb"
            className="bonfire-flame-tongue bonfire-flame-tongue--core"
            style={{ animationDelay: `${placement.phaseOffsetSec - 0.18}s` }}
          />
        </g>

        {/* Front river stones framing the fire-ring */}
        <g fill="#231f28" stroke="rgba(251, 178, 86, 0.36)" strokeWidth="1.1">
          <ellipse cx="44" cy="123" rx="15" ry="8.5" />
          <ellipse cx="68" cy="130" rx="17" ry="9" />
          <ellipse cx="96" cy="132" rx="18" ry="9" />
          <ellipse cx="124" cy="128" rx="16" ry="8.5" />
          <ellipse cx="142" cy="120" rx="13" ry="8" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Open Starry Mountain Bonfire Clearing backdrop for Stage 4:
 * - Deep indigo-obsidian cosmos (#050816) keeping the upper 75% wide open for lotus lantern ascent & fireworks
 * - Low layered dark mountain ridges and gentle silver-indigo valley mist
 * - 4 depth-varied wood-burning campfires flanking the clearing (2 foreground corners, 2 distant ridge fires)
 *   all running on pure GPU-composited CSS 60fps animations
 */
export function MountainBonfireBackdrop() {
  const uid = useId().replace(/:/g, '');

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
      className="bonfire-clearing-backdrop"
    >
      {/* Crisp twinkling stars across the open upper 75% cosmos */}
      <div className="bonfire-clearing-stars">
        {CLEARING_STARS.map((star) => {
          const style = {
            left: `${star.leftPct}%`,
            top: `${star.topPct}%`,
            width: `${star.sizePx}px`,
            height: `${star.sizePx}px`,
            '--st-dur': `${star.durationSec}s`,
            '--st-delay': `${star.delaySec}s`,
          } as CSSProperties;

          return (
            <span
              key={star.id}
              className={`bonfire-clearing-star ${
                star.gold ? 'bonfire-clearing-star--gold' : ''
              }`}
              style={style}
            />
          );
        })}
      </div>

      {/* Subtle valley mist drifting lazily across the lower foothills */}
      <div className="bonfire-valley-mist" />

      {/* Low layered dark mountain silhouettes & open clearing floor */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="bonfire-ridges-svg"
      >
        <defs>
          <linearGradient id={`bf-far-ridge-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#171d3d" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0a0d20" stopOpacity="0.98" />
          </linearGradient>

          <linearGradient id={`bf-near-ridge-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0e1226" />
            <stop offset="100%" stopColor="#060812" />
          </linearGradient>

          <linearGradient id={`bf-clearing-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0c0f1d" />
            <stop offset="58%" stopColor="#070811" />
            <stop offset="100%" stopColor="#04050a" />
          </linearGradient>
        </defs>

        <path
          d="M 0 740 L 0 676 L 135 628 L 280 668 L 430 612 L 595 662 L 755 618 L 930 666 L 1110 608 L 1285 658 L 1440 626 L 1440 900 L 0 900 Z"
          fill={`url(#bf-far-ridge-${uid})`}
        />

        <path
          d="M 0 780 L 0 722 L 190 688 L 365 724 L 560 684 L 740 728 L 940 692 L 1150 726 L 1320 686 L 1440 714 L 1440 900 L 0 900 Z"
          fill={`url(#bf-near-ridge-${uid})`}
        />

        <path
          d="M 0 778 Q 380 756 760 776 Q 1120 794 1440 768 L 1440 900 L 0 900 Z"
          fill={`url(#bf-clearing-${uid})`}
        />
      </svg>

      {/* 4 Depth-Varied Wood-Burning Campfires Along the Clearing & Ridge */}
      {CLEARING_CAMPFIRES.map((placement) => (
        <CampfireHearth key={placement.id} placement={placement} uid={uid} />
      ))}
    </motion.div>
  );
}
