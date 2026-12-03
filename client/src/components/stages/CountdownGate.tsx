import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { ApiError, createSession, fetchCountdownStatus } from '../../services/api';
import type { CountdownStatus } from '../../types/api';
import { ambientMusic } from '../../utils/ambientMusic';
import './CountdownGate.css';

export interface CountdownGateProps {
  readonly initialStatus: CountdownStatus;
  readonly onStartCelebration: (sessionToken: string) => Promise<void> | void;
}

interface CountdownParts {
  readonly days: string;
  readonly hours: string;
  readonly minutes: string;
  readonly seconds: string;
}

const EARLY_TAP_MESSAGES: readonly string[] = [
  "Have patience, dear — midnight hasn't struck yet! 🕰️",
  'Nice try! Even time refuses to rush for you today 😉',
  'Still locked! Go grab a snack and let the clock do its job 🍫',
  "Okay, okay, clicking faster won't speed up the universe ✨",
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
 * - Clean off-white (#FAFAFC) viewport with floating shadowed white timer card
 * - Authoritative server-clock offset sync (resistant to client clock drift)
 * - Escalating playful wiggle + 4-message cycle when tapped before midnight
 * - Morphs into pulsing golden-amber CTA at midnight, calling POST /api/session
 */
export function CountdownGate({
  initialStatus,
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
    setTapCount((prev) => prev + 1);
    void wiggleControls.start({
      x: [-6, 6, -4, 4, 0],
      transition: { duration: 0.42, ease: 'easeInOut' },
    });
  }

  async function handleStartClick(): Promise<void> {
    if (starting) {
      return;
    }
    setStarting(true);
    setStartError(null);

    // Prime audio synchronously inside the user tap gesture for reliable mobile playback
    ambientMusic.primeOnGesture();

    try {
      const session = await createSession();
      // Start /music/reveal.mp3 right as she enters the Three-Seal Trivia stage
      ambientMusic.startMusic();
      await onStartCelebration(session.sessionToken);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.code === 'COUNTDOWN_LOCKED') {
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
    <div className="countdown-gate-page">
      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="countdown-gate-card"
      >
        <div className="countdown-gate-badge">
          <span
            className={`countdown-gate-badge-dot ${
              isUnlocked ? 'countdown-gate-badge-dot--unlocked' : ''
            }`}
            aria-hidden="true"
          />
          <span>{isUnlocked ? 'December 17 · Unlocked' : 'Nepal Standard Time'}</span>
        </div>

        <h1 className="countdown-gate-target">
          {isUnlocked
            ? 'The Wait Is Over · Happy Birthday! ✨'
            : 'Counting down to December 17 · Midnight'}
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
          {!isUnlocked ? (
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
          ) : (
            <motion.button
              type="button"
              disabled={starting}
              onClick={() => void handleStartClick()}
              animate={starting ? { scale: 1 } : { scale: [1, 1.03, 1] }}
              transition={
                starting
                  ? { duration: 0.2 }
                  : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
              }
              whileTap={starting ? undefined : { scale: 0.98 }}
              className="countdown-gate-btn countdown-gate-btn--unlocked"
            >
              <span>
                {starting ? 'Opening the Sanctuary…' : "Let's Start the Celebration 🎉"}
              </span>
            </motion.button>
          )}

          <div className="countdown-gate-feedback" role="status" aria-live="polite">
            <AnimatePresence mode="wait">
              {startError ? (
                <motion.p
                  key="start-error"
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
              ) : isUnlocked ? (
                <motion.p
                  key="unlocked-ready"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="countdown-gate-unlocked-note"
                >
                  The gates are open—tap above to enter the Three Seals.
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </motion.main>
    </div>
  );
}
