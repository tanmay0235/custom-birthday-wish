import { motion } from 'framer-motion';
import { useEffect } from 'react';
import './SmokeTransitionVeil.css';

export type SmokeVeilPhase = 'idle' | 'enveloping' | 'parting';

export interface SmokeTransitionVeilProps {
  readonly phase: SmokeVeilPhase;
  readonly onPartingComplete: () => void;
}

interface MistCloudSpec {
  readonly id: string;
  readonly variant: 'indigo' | 'silver' | 'gold' | 'violet';
  readonly startX: string;
  readonly startY: string;
  readonly peakX: string;
  readonly peakY: string;
  readonly exitX: string;
  readonly exitY: string;
  readonly startRotate: number;
  readonly peakRotate: number;
  readonly exitRotate: number;
  readonly delaySec: number;
  readonly isSvgMist: boolean;
}

const ENVELOP_DURATION_SEC = 0.7;
const PARTING_DURATION_SEC = 0.72;

// 6 overlapping radial + organic SVG mist clouds rolling inward from outer edges,
// converging at peak coverage, then parting outward to reveal Stage 2.
const MIST_CLOUDS: readonly MistCloudSpec[] = [
  {
    id: 'cloud-indigo-nw',
    variant: 'indigo',
    startX: '-28%',
    startY: '-24%',
    peakX: '-6%',
    peakY: '-4%',
    exitX: '-42%',
    exitY: '-34%',
    startRotate: -10,
    peakRotate: 4,
    exitRotate: 14,
    delaySec: 0,
    isSvgMist: false,
  },
  {
    id: 'cloud-indigo-se',
    variant: 'violet',
    startX: '28%',
    startY: '26%',
    peakX: '6%',
    peakY: '5%',
    exitX: '44%',
    exitY: '36%',
    startRotate: 12,
    peakRotate: -5,
    exitRotate: -16,
    delaySec: 0.03,
    isSvgMist: false,
  },
  {
    id: 'cloud-silver-left',
    variant: 'silver',
    startX: '-34%',
    startY: '12%',
    peakX: '-8%',
    peakY: '2%',
    exitX: '-48%',
    exitY: '18%',
    startRotate: 8,
    peakRotate: -6,
    exitRotate: -18,
    delaySec: 0.05,
    isSvgMist: true,
  },
  {
    id: 'cloud-silver-right',
    variant: 'silver',
    startX: '34%',
    startY: '-14%',
    peakX: '8%',
    peakY: '-2%',
    exitX: '48%',
    exitY: '-20%',
    startRotate: -9,
    peakRotate: 6,
    exitRotate: 18,
    delaySec: 0.06,
    isSvgMist: true,
  },
  {
    id: 'cloud-gold-crown',
    variant: 'gold',
    startX: '0%',
    startY: '-30%',
    peakX: '0%',
    peakY: '-4%',
    exitX: '0%',
    exitY: '-44%',
    startRotate: -6,
    peakRotate: 5,
    exitRotate: 14,
    delaySec: 0.08,
    isSvgMist: true,
  },
  {
    id: 'cloud-gold-base',
    variant: 'gold',
    startX: '4%',
    startY: '32%',
    peakX: '0%',
    peakY: '6%',
    exitX: '-6%',
    exitY: '46%',
    startRotate: 7,
    peakRotate: -4,
    exitRotate: -14,
    delaySec: 0.04,
    isSvgMist: false,
  },
];

/**
 * Full-viewport billowing twilight smoke/mist overlay mounted at root level so it
 * survives the stage transition from CountdownGate into ThreeQuestionLock cleanly.
 */
export function SmokeTransitionVeil({
  phase,
  onPartingComplete,
}: SmokeTransitionVeilProps) {
  useEffect(() => {
    if (phase !== 'parting') {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      onPartingComplete();
    }, Math.round((PARTING_DURATION_SEC + 0.12) * 1000));

    return () => {
      window.clearTimeout(timerId);
    };
  }, [onPartingComplete, phase]);

  if (phase === 'idle') {
    return null;
  }

  const isParting = phase === 'parting';

  return (
    <div className="smoke-veil-root" aria-hidden="true">
      {/* Dense central dusk shroud ensures zero flash during the underlying stage swap */}
      <motion.div
        className="smoke-veil-core"
        initial={{ opacity: 0 }}
        animate={{ opacity: isParting ? 0 : 0.96 }}
        transition={{
          duration: isParting ? PARTING_DURATION_SEC * 0.88 : ENVELOP_DURATION_SEC * 0.92,
          ease: isParting ? [0.22, 1, 0.36, 1] : [0.4, 0, 0.2, 1],
        }}
      />

      {MIST_CLOUDS.map((cloud) => (
        <motion.div
          key={cloud.id}
          className={`smoke-veil-cloud smoke-veil-cloud--${cloud.variant}`}
          initial={{
            opacity: 0,
            scale: 0.75,
            x: cloud.startX,
            y: cloud.startY,
            rotate: cloud.startRotate,
          }}
          animate={
            isParting
              ? {
                  opacity: 0,
                  scale: 1.65,
                  x: cloud.exitX,
                  y: cloud.exitY,
                  rotate: cloud.exitRotate,
                }
              : {
                  opacity: 1,
                  scale: 1.3,
                  x: cloud.peakX,
                  y: cloud.peakY,
                  rotate: cloud.peakRotate,
                }
          }
          transition={{
            duration: isParting ? PARTING_DURATION_SEC : ENVELOP_DURATION_SEC,
            delay: isParting ? cloud.delaySec * 0.6 : cloud.delaySec,
            ease: isParting ? [0.22, 1, 0.36, 1] : [0.32, 0.72, 0, 1],
          }}
        >
          {cloud.isSvgMist ? (
            <svg
              viewBox="0 0 600 420"
              className="smoke-veil-svg"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <radialGradient id={`${cloud.id}-grad`} cx="50%" cy="50%" r="50%">
                  {cloud.variant === 'gold' ? (
                    <>
                      <stop offset="0%" stopColor="#fde68a" stopOpacity="0.42" />
                      <stop offset="44%" stopColor="#f59e0b" stopOpacity="0.22" />
                      <stop offset="76%" stopColor="#2b193d" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#0b0f29" stopOpacity="0" />
                    </>
                  ) : (
                    <>
                      <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.38" />
                      <stop offset="46%" stopColor="#94a3b8" stopOpacity="0.24" />
                      <stop offset="78%" stopColor="#1b1440" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#0b0f29" stopOpacity="0" />
                    </>
                  )}
                </radialGradient>
              </defs>
              <path
                d="M118 286 C56 276 34 214 78 172 C74 118 134 78 196 96 C236 46 336 44 384 92 C448 76 522 118 518 182 C568 214 556 286 492 302 C454 352 362 366 298 338 C236 368 148 344 118 286 Z"
                fill={`url(#${cloud.id}-grad)`}
              />
            </svg>
          ) : (
            <div className="smoke-veil-radial" />
          )}
        </motion.div>
      ))}
    </div>
  );
}
