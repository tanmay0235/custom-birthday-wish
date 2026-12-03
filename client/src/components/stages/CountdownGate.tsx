import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import type { CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ApiError, createSession, fetchCountdownStatus } from '../../services/api';
import type { CountdownStatus } from '../../types/api';
import { ambientMusic } from '../../utils/ambientMusic';
import './CountdownGate.css';

export interface CountdownGateProps {
  readonly initialStatus: CountdownStatus;
  readonly onBeginSmokeTransition?: () => void;
  readonly onCancelSmokeTransition?: () => void;
  readonly onStartCelebration: (sessionToken: string) => Promise<void> | void;
}

interface CountdownParts {
  readonly days: string;
  readonly hours: string;
  readonly minutes: string;
  readonly seconds: string;
}

interface StarParticle {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly warmGold: boolean;
}

interface BokehOrb {
  readonly id: number;
  readonly leftPct: number;
  readonly sizePx: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly driftPx: number;
  readonly peakOpacity: number;
}

interface SparkleAccent {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly delaySec: number;
  readonly durationSec: number;
}

type JourneyStageId = 'seals' | 'wish' | 'sky';

interface JourneyStageNode {
  readonly id: JourneyStageId;
  readonly label: string;
}

const JOURNEY_STAGES: readonly JourneyStageNode[] = [
  { id: 'seals', label: 'The Seals' },
  { id: 'wish', label: 'The Wish' },
  { id: 'sky', label: 'The Sky' },
];

function JourneyStageIcon({ stage }: { readonly stage: JourneyStageId }) {
  if (stage === 'seals') {
    // Minimalist wax-seal & keyhole icon
    return (
      <svg
        viewBox="0 0 24 24"
        className="countdown-gate-journey-icon"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8.25" />
        <circle cx="12" cy="10.2" r="1.9" />
        <path d="M12 12.1v3.4" />
      </svg>
    );
  }

  if (stage === 'wish') {
    // Minimalist candle-flame icon
    return (
      <svg
        viewBox="0 0 24 24"
        className="countdown-gate-journey-icon"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3.8c1.6 2.1 2.7 3.7 2.7 5.3a2.7 2.7 0 0 1-5.4 0c0-1.6 1.1-3.2 2.7-5.3Z" />
        <rect x="9.25" y="13.2" width="5.5" height="6.8" rx="1.2" />
      </svg>
    );
  }

  // Minimalist sky-lantern icon
  return (
    <svg
      viewBox="0 0 24 24"
      className="countdown-gate-journey-icon"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7.5 6.8C7.5 5 9.5 4 12 4s4.5 1 4.5 2.8l-1.4 9.6c-.1.7-.7 1.2-1.4 1.2h-3.4c-.7 0-1.3-.5-1.4-1.2L7.5 6.8Z" />
      <path d="M9.6 17.6h4.8" />
      <path d="M12 17.6V20" />
      <path d="M10.4 12.6c.45-.9 1.05-1.4 1.6-1.9.55.5 1.15 1 1.6 1.9" />
    </svg>
  );
}

const EARLY_TAP_MESSAGES: readonly string[] = [
  "Have patience, dear — midnight hasn't struck yet! 🕰️",
  'Nice try! Even time refuses to rush for you today 😉',
  'Still locked! Go grab a snack and let the clock do its job 🍫',
  "Okay, okay, clicking faster won't speed up the universe ✨",
];

// Deterministic starlight coordinates for pure, flicker-free rendering
const STAR_PARTICLES: readonly StarParticle[] = [
  { id: 1, leftPct: 8, topPct: 12, sizePx: 2.5, delaySec: 0.2, durationSec: 3.4, warmGold: true },
  { id: 2, leftPct: 19, topPct: 24, sizePx: 2, delaySec: 1.4, durationSec: 4.1, warmGold: false },
  { id: 3, leftPct: 31, topPct: 9, sizePx: 3, delaySec: 0.8, durationSec: 3.8, warmGold: true },
  { id: 4, leftPct: 45, topPct: 16, sizePx: 2, delaySec: 2.1, durationSec: 4.5, warmGold: false },
  { id: 5, leftPct: 62, topPct: 11, sizePx: 2.5, delaySec: 0.5, durationSec: 3.2, warmGold: true },
  { id: 6, leftPct: 76, topPct: 20, sizePx: 3, delaySec: 1.7, durationSec: 4.0, warmGold: false },
  { id: 7, leftPct: 89, topPct: 14, sizePx: 2.5, delaySec: 0.9, durationSec: 3.6, warmGold: true },
  { id: 8, leftPct: 12, topPct: 44, sizePx: 2, delaySec: 2.4, durationSec: 4.3, warmGold: false },
  { id: 9, leftPct: 25, topPct: 68, sizePx: 2.5, delaySec: 1.1, durationSec: 3.7, warmGold: true },
  { id: 10, leftPct: 85, topPct: 42, sizePx: 2, delaySec: 0.3, durationSec: 4.6, warmGold: false },
  { id: 11, leftPct: 92, topPct: 63, sizePx: 3, delaySec: 1.9, durationSec: 3.5, warmGold: true },
  { id: 12, leftPct: 72, topPct: 78, sizePx: 2, delaySec: 2.6, durationSec: 4.2, warmGold: false },
  { id: 13, leftPct: 14, topPct: 84, sizePx: 2.5, delaySec: 0.6, durationSec: 3.9, warmGold: true },
  { id: 14, leftPct: 41, topPct: 88, sizePx: 2, delaySec: 1.5, durationSec: 4.4, warmGold: false },
  { id: 15, leftPct: 58, topPct: 84, sizePx: 2.5, delaySec: 2.2, durationSec: 3.3, warmGold: true },
  { id: 16, leftPct: 82, topPct: 89, sizePx: 2, delaySec: 0.4, durationSec: 4.1, warmGold: false },
  { id: 17, leftPct: 6, topPct: 62, sizePx: 2, delaySec: 1.8, durationSec: 3.9, warmGold: false },
  { id: 18, leftPct: 94, topPct: 31, sizePx: 2.5, delaySec: 2.9, durationSec: 3.6, warmGold: true },
];

const BOKEH_ORBS: readonly BokehOrb[] = [
  { id: 1, leftPct: 10, sizePx: 52, delaySec: 0, durationSec: 14, driftPx: 22, peakOpacity: 0.32 },
  { id: 2, leftPct: 24, sizePx: 28, delaySec: -4.2, durationSec: 11, driftPx: -18, peakOpacity: 0.42 },
  { id: 3, leftPct: 38, sizePx: 64, delaySec: -8.5, durationSec: 16, driftPx: 26, peakOpacity: 0.24 },
  { id: 4, leftPct: 54, sizePx: 34, delaySec: -2.1, durationSec: 12.5, driftPx: -20, peakOpacity: 0.38 },
  { id: 5, leftPct: 69, sizePx: 48, delaySec: -6.8, durationSec: 15, driftPx: 18, peakOpacity: 0.3 },
  { id: 6, leftPct: 83, sizePx: 24, delaySec: -1.4, durationSec: 10.5, driftPx: -24, peakOpacity: 0.46 },
  { id: 7, leftPct: 91, sizePx: 56, delaySec: -9.6, durationSec: 15.5, driftPx: -16, peakOpacity: 0.26 },
  { id: 8, leftPct: 17, sizePx: 20, delaySec: -5.3, durationSec: 9.8, driftPx: 15, peakOpacity: 0.44 },
  { id: 9, leftPct: 47, sizePx: 22, delaySec: -7.1, durationSec: 11.4, driftPx: 14, peakOpacity: 0.4 },
  { id: 10, leftPct: 76, sizePx: 38, delaySec: -3.5, durationSec: 13.2, driftPx: -19, peakOpacity: 0.34 },
];

const SPARKLE_ACCENTS: readonly SparkleAccent[] = [
  { id: 1, leftPct: 16, topPct: 28, sizePx: 14, delaySec: 0.4, durationSec: 4.2 },
  { id: 2, leftPct: 84, topPct: 24, sizePx: 16, delaySec: 1.6, durationSec: 4.8 },
  { id: 3, leftPct: 20, topPct: 74, sizePx: 12, delaySec: 2.3, durationSec: 4.5 },
  { id: 4, leftPct: 80, topPct: 72, sizePx: 15, delaySec: 0.9, durationSec: 5.0 },
];

function splitCountdown(ms: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (value: number): string => String(value).padStart(2, '0');
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

/**
 * Phase 1 Countdown Gate:
 * - Locked State ("The Quiet Vault"): minimalist #FAFAFC canvas, elevated white shadowed
 *   timer card (DAYS · HRS · MIN · SEC), and muted slate button with escalating wiggle.
 * - Unlocked State ("The Midnight Awakening"): dramatic 1.2s full-viewport morph into a
 *   luminous midnight-indigo & gold twilight sky with rising bokeh, starlight, dark-glass
 *   celebration card, and radiant shimmer CTA that starts /music/reveal.mp3.
 */
export function CountdownGate({
  initialStatus,
  onBeginSmokeTransition,
  onCancelSmokeTransition,
  onStartCelebration,
}: CountdownGateProps) {
  const [targetMs, setTargetMs] = useState<number>(initialStatus.targetMs);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(
    () => initialStatus.serverNowMs - Date.now(),
  );
  const [remainingMs, setRemainingMs] = useState<number>(initialStatus.remainingMs);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(initialStatus.unlocked);
  const [tapCount, setTapCount] = useState<number>(0);
  const [starting, setStarting] = useState<boolean>(false);
  const [startError, setStartError] = useState<string | null>(null);

  const wiggleControls = useAnimation();
  const verifyingUnlockRef = useRef<boolean>(false);

  // Sync live countdown against authoritative server clock offset
  useEffect(() => {
    if (isUnlocked) {
      setRemainingMs(0);
      setTapCount(0);
      return undefined;
    }

    const tick = (): void => {
      const estimatedServerNow = Date.now() + clockOffsetMs;
      const nextRemaining = Math.max(0, targetMs - estimatedServerNow);
      setRemainingMs(nextRemaining);

      if (nextRemaining === 0 && !verifyingUnlockRef.current) {
        verifyingUnlockRef.current = true;
        void fetchCountdownStatus()
          .then((fresh) => {
            setTargetMs(fresh.targetMs);
            setClockOffsetMs(fresh.serverNowMs - Date.now());
            setRemainingMs(fresh.remainingMs);
            if (fresh.unlocked) {
              setIsUnlocked(true);
              setTapCount(0);
            }
          })
          .catch(() => {
            // Keep ticking and retry on next interval cycle if network blipped
          })
          .finally(() => {
            verifyingUnlockRef.current = false;
          });
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 250);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [clockOffsetMs, isUnlocked, targetMs]);

  function handleLockedTap(): void {
    setStartError(null);
    const nextCount = tapCount + 1;
    setTapCount(nextCount);

    // Escalate horizontal wiggle amplitude gently across early taps (capped for smoothness)
    const amplitude = Math.min(1 + (nextCount - 1) * 0.25, 1.85);
    void wiggleControls.start({
      x: [
        -6 * amplitude,
        6 * amplitude,
        -4.5 * amplitude,
        4.5 * amplitude,
        -2 * amplitude,
        0,
      ],
      transition: { duration: 0.44, ease: 'easeInOut' },
    });
  }

  async function handleStartClick(): Promise<void> {
    if (starting) {
      return;
    }
    setStarting(true);
    setStartError(null);

    // Start /music/reveal.mp3 synchronously within the user tap gesture and roll in the smoke veil
    ambientMusic.primeOnGesture();
    ambientMusic.startMusic();
    onBeginSmokeTransition?.();

    try {
      const session = await createSession();
      await onStartCelebration(session.sessionToken);
    } catch (error: unknown) {
      onCancelSmokeTransition?.();
      if (error instanceof ApiError && error.code === 'COUNTDOWN_LOCKED') {
        ambientMusic.stopMusic();
        // Server clock hasn't quite crossed midnight yet — resync cleanly
        try {
          const fresh = await fetchCountdownStatus();
          setTargetMs(fresh.targetMs);
          setClockOffsetMs(fresh.serverNowMs - Date.now());
          setRemainingMs(fresh.remainingMs);
          setIsUnlocked(fresh.unlocked);
        } catch {
          // Ignore secondary sync failure
        }
        setStartError(error.message);
      } else {
        const message =
          error instanceof Error
            ? error.message
            : 'Could not start the celebration right now. Please try again.';
        setStartError(message);
      }
      setStarting(false);
    }
  }

  const parts = splitCountdown(isUnlocked ? 0 : remainingMs);
  const earlyMessage =
    !isUnlocked && tapCount > 0
      ? EARLY_TAP_MESSAGES[(tapCount - 1) % EARLY_TAP_MESSAGES.length]
      : null;

  const timerUnits: ReadonlyArray<{ readonly label: string; readonly value: string }> = [
    { label: 'DAYS', value: parts.days },
    { label: 'HRS', value: parts.hours },
    { label: 'MIN', value: parts.minutes },
    { label: 'SEC', value: parts.seconds },
  ];

  return (
    <div
      className={`countdown-gate-page ${
        isUnlocked ? 'countdown-gate-page--unlocked' : 'countdown-gate-page--locked'
      }`}
    >
      {/* Full-viewport twilight gradient + celestial particles fade smoothly in at midnight */}
      <div
        className={`countdown-gate-twilight-backdrop ${
          isUnlocked ? 'countdown-gate-twilight-backdrop--visible' : ''
        }`}
        aria-hidden="true"
      >
        <div className="countdown-gate-aurora-glow" />

        {isUnlocked && (
          <>
            <div className="countdown-gate-stars">
              {STAR_PARTICLES.map((star) => {
                const starStyle: CSSProperties = {
                  left: `${star.leftPct}%`,
                  top: `${star.topPct}%`,
                  width: `${star.sizePx}px`,
                  height: `${star.sizePx}px`,
                  animationDelay: `${star.delaySec}s`,
                  animationDuration: `${star.durationSec}s`,
                };
                return (
                  <span
                    key={star.id}
                    className={`countdown-gate-star ${
                      star.warmGold ? 'countdown-gate-star--gold' : ''
                    }`}
                    style={starStyle}
                  />
                );
              })}
            </div>

            <div className="countdown-gate-sparkles">
              {SPARKLE_ACCENTS.map((sparkle) => {
                const sparkleStyle: CSSProperties = {
                  left: `${sparkle.leftPct}%`,
                  top: `${sparkle.topPct}%`,
                  width: `${sparkle.sizePx}px`,
                  height: `${sparkle.sizePx}px`,
                  animationDelay: `${sparkle.delaySec}s`,
                  animationDuration: `${sparkle.durationSec}s`,
                };
                return (
                  <svg
                    key={sparkle.id}
                    viewBox="0 0 24 24"
                    className="countdown-gate-sparkle-svg"
                    style={sparkleStyle}
                    fill="currentColor"
                  >
                    <path d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z" />
                  </svg>
                );
              })}
            </div>

            <div className="countdown-gate-bokeh-field">
              {BOKEH_ORBS.map((orb) => {
                const orbStyle = {
                  left: `${orb.leftPct}%`,
                  width: `${orb.sizePx}px`,
                  height: `${orb.sizePx}px`,
                  animationDelay: `${orb.delaySec}s`,
                  animationDuration: `${orb.durationSec}s`,
                  '--bokeh-drift': `${orb.driftPx}px`,
                  '--bokeh-opacity': orb.peakOpacity,
                } as CSSProperties;
                return <span key={orb.id} className="countdown-gate-bokeh" style={orbStyle} />;
              })}
            </div>
          </>
        )}
      </div>

      {/* Distinct centerpiece swap between Quiet Vault and Midnight Awakening */}
      <AnimatePresence mode="wait">
        {!isUnlocked ? (
          <motion.main
            key="quiet-vault"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18, scale: 0.95 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="countdown-gate-card countdown-gate-card--vault"
          >
            <div className="countdown-gate-badge">
              <span className="countdown-gate-badge-dot" aria-hidden="true" />
              <span>Nepal Standard Time</span>
            </div>

            <h1 className="countdown-gate-target">
              Counting down to December 17 · Midnight
            </h1>

            <section
              className="countdown-gate-grid"
              aria-label="Countdown timer to December 17 midnight"
            >
              {timerUnits.map((unit) => (
                <div key={unit.label} className="countdown-gate-unit">
                  <span className="countdown-gate-digits">{unit.value}</span>
                  <span className="countdown-gate-label">{unit.label}</span>
                </div>
              ))}
            </section>

            <div className="countdown-gate-action-wrap">
              <motion.button
                type="button"
                onClick={handleLockedTap}
                animate={wiggleControls}
                whileTap={{ scale: 0.98 }}
                className="countdown-gate-btn countdown-gate-btn--locked"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="countdown-gate-lock-icon"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="4" y="11" width="16" height="10" rx="2.5" />
                  <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
                </svg>
                <span>Sealed Until Midnight</span>
              </motion.button>

              <div className="countdown-gate-feedback" role="status" aria-live="polite">
                <AnimatePresence mode="wait">
                  {startError ? (
                    <motion.p
                      key="vault-error"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="countdown-gate-error"
                    >
                      {startError}
                    </motion.p>
                  ) : earlyMessage ? (
                    <motion.p
                      key={`tap-${tapCount}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24 }}
                      className="countdown-gate-reaction"
                    >
                      {earlyMessage}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </motion.main>
        ) : (
          <motion.main
            key="midnight-awakening"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="countdown-gate-card countdown-gate-card--awakening"
          >
            <div className="countdown-gate-awakening-halo" aria-hidden="true" />
            <div className="countdown-gate-awakening-rim-shimmer" aria-hidden="true" />

            <h1 className="countdown-gate-awakening-headline">
              <motion.span
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="countdown-gate-awakening-line"
              >
                Finally, the wait is over.
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="countdown-gate-awakening-line"
              >
                Midnight has arrived.
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="countdown-gate-awakening-subline"
            >
              A special 3-stage journey awaits — are you ready?
            </motion.p>

            <motion.nav
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
              className="countdown-gate-journey"
              aria-label="Three-stage midnight journey"
            >
              {JOURNEY_STAGES.map((stage, index) => (
                <div key={stage.id} className="countdown-gate-journey-segment">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.5,
                      delay: 0.64 + index * 0.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="countdown-gate-journey-node-wrap"
                  >
                    <span className="countdown-gate-journey-node">
                      <JourneyStageIcon stage={stage.id} />
                    </span>
                    <span className="countdown-gate-journey-label">{stage.label}</span>
                  </motion.div>

                  {index < JOURNEY_STAGES.length - 1 && (
                    <motion.span
                      initial={{ opacity: 0, scaleX: 0.4 }}
                      animate={{ opacity: 1, scaleX: 1 }}
                      transition={{
                        duration: 0.45,
                        delay: 0.72 + index * 0.1,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="countdown-gate-journey-connector"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </motion.nav>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.88, ease: [0.22, 1, 0.36, 1] }}
              className="countdown-gate-action-wrap countdown-gate-action-wrap--awakening"
            >
              <motion.button
                type="button"
                disabled={starting}
                onClick={() => void handleStartClick()}
                whileHover={starting ? undefined : { scale: 1.02 }}
                whileTap={starting ? undefined : { scale: 0.98 }}
                className={`countdown-gate-btn countdown-gate-btn--unlocked ${
                  starting ? 'countdown-gate-btn--starting' : ''
                }`}
              >
                <span className="countdown-gate-btn-shimmer" aria-hidden="true" />
                <span className="countdown-gate-btn-label">
                  {starting ? 'Opening the Sanctuary…' : "Let's Start the Celebration 🎉"}
                </span>
              </motion.button>

              {startError && (
                <div className="countdown-gate-feedback" role="status" aria-live="polite">
                  <p className="countdown-gate-error countdown-gate-error--dark">
                    {startError}
                  </p>
                </div>
              )}
            </motion.div>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}
