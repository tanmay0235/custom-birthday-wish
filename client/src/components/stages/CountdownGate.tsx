import { AnimatePresence, motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, createSession, fetchCountdownStatus } from '../../services/api';
import type { CountdownStatus } from '../../types/api';
import { ambientMusic } from '../../utils/ambientMusic';
import { SoundToggleButton } from '../ui/SoundToggleButton';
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
  readonly tint: 'white' | 'gold' | 'violet';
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

const DEFAULT_TEST_MIDNIGHT_SECONDS = 15;
const MIN_TEST_MIDNIGHT_SECONDS = 1;
const MAX_TEST_MIDNIGHT_SECONDS = 3_600;
const SINGULARITY_SWAP_DELAY_MS = 420;
const SINGULARITY_TOTAL_MS = 1_200;

const JOURNEY_STAGES: readonly JourneyStageNode[] = [
  { id: 'seals', label: 'The Seals' },
  { id: 'wish', label: 'The Wish' },
  { id: 'sky', label: 'The Sky' },
];

// Deterministic deep-space & twilight starfield coordinates for pure, flicker-free rendering
const STAR_PARTICLES: readonly StarParticle[] = [
  { id: 1, leftPct: 6, topPct: 10, sizePx: 2.5, delaySec: 0.2, durationSec: 3.4, tint: 'gold' },
  { id: 2, leftPct: 14, topPct: 22, sizePx: 2, delaySec: 1.4, durationSec: 4.1, tint: 'white' },
  { id: 3, leftPct: 23, topPct: 8, sizePx: 3, delaySec: 0.8, durationSec: 3.8, tint: 'gold' },
  { id: 4, leftPct: 36, topPct: 15, sizePx: 2, delaySec: 2.1, durationSec: 4.5, tint: 'violet' },
  { id: 5, leftPct: 48, topPct: 7, sizePx: 2.2, delaySec: 0.5, durationSec: 3.2, tint: 'white' },
  { id: 6, leftPct: 62, topPct: 11, sizePx: 2.5, delaySec: 1.7, durationSec: 4.0, tint: 'gold' },
  { id: 7, leftPct: 75, topPct: 18, sizePx: 3, delaySec: 0.9, durationSec: 3.6, tint: 'white' },
  { id: 8, leftPct: 88, topPct: 12, sizePx: 2.5, delaySec: 2.4, durationSec: 4.3, tint: 'gold' },
  { id: 9, leftPct: 94, topPct: 28, sizePx: 2, delaySec: 1.1, durationSec: 3.7, tint: 'violet' },
  { id: 10, leftPct: 9, topPct: 41, sizePx: 2, delaySec: 0.3, durationSec: 4.6, tint: 'white' },
  { id: 11, leftPct: 18, topPct: 67, sizePx: 2.5, delaySec: 1.9, durationSec: 3.5, tint: 'gold' },
  { id: 12, leftPct: 86, topPct: 43, sizePx: 2, delaySec: 2.6, durationSec: 4.2, tint: 'white' },
  { id: 13, leftPct: 92, topPct: 64, sizePx: 3, delaySec: 0.6, durationSec: 3.9, tint: 'gold' },
  { id: 14, leftPct: 78, topPct: 79, sizePx: 2, delaySec: 1.5, durationSec: 4.4, tint: 'violet' },
  { id: 15, leftPct: 11, topPct: 85, sizePx: 2.5, delaySec: 2.2, durationSec: 3.3, tint: 'gold' },
  { id: 16, leftPct: 29, topPct: 91, sizePx: 2, delaySec: 0.4, durationSec: 4.1, tint: 'white' },
  { id: 17, leftPct: 44, topPct: 87, sizePx: 2, delaySec: 1.8, durationSec: 3.9, tint: 'white' },
  { id: 18, leftPct: 60, topPct: 89, sizePx: 2.5, delaySec: 2.9, durationSec: 3.6, tint: 'gold' },
  { id: 19, leftPct: 83, topPct: 90, sizePx: 2, delaySec: 0.7, durationSec: 4.3, tint: 'white' },
  { id: 20, leftPct: 5, topPct: 62, sizePx: 2, delaySec: 2.0, durationSec: 3.8, tint: 'violet' },
  { id: 21, leftPct: 28, topPct: 27, sizePx: 1.8, delaySec: 1.2, durationSec: 3.5, tint: 'white' },
  { id: 22, leftPct: 70, topPct: 29, sizePx: 1.8, delaySec: 0.1, durationSec: 4.0, tint: 'gold' },
  { id: 23, leftPct: 33, topPct: 76, sizePx: 1.8, delaySec: 2.5, durationSec: 3.6, tint: 'violet' },
  { id: 24, leftPct: 67, topPct: 74, sizePx: 2.2, delaySec: 1.0, durationSec: 4.2, tint: 'white' },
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

/**
 * Dev-only `?testMidnight=true` and optional `?testSeconds=<number>` local override.
 * Stripped in production builds via `import.meta.env.DEV`.
 */
function parseTestMidnightDurationMs(): number | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('testMidnight') !== 'true') {
    return null;
  }

  const rawSeconds = params.get('testSeconds');
  if (rawSeconds !== null && rawSeconds.trim() !== '') {
    const parsed = Number(rawSeconds);
    if (Number.isFinite(parsed) && parsed > 0) {
      const clampedSeconds = Math.min(
        MAX_TEST_MIDNIGHT_SECONDS,
        Math.max(MIN_TEST_MIDNIGHT_SECONDS, Math.floor(parsed)),
      );
      return clampedSeconds * 1_000;
    }
  }

  return DEFAULT_TEST_MIDNIGHT_SECONDS * 1_000;
}

function splitSecondsToParts(totalSecondsInput: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor(totalSecondsInput));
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

function JourneyStageIcon({ stage }: { readonly stage: JourneyStageId }) {
  if (stage === 'seals') {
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

/**
 * Multi-arm spiral galaxy dust & stardust SVG feeding smoothly into the accretion disk.
 */
function SpiralGalaxySvg() {
  return (
    <svg viewBox="0 0 600 600" className="black-hole-galaxy-svg" aria-hidden="true">
      <defs>
        <radialGradient id="galaxy-nebula-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.34" />
          <stop offset="32%" stopColor="#9333ea" stopOpacity="0.22" />
          <stop offset="65%" stopColor="#1e1b4b" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#04050a" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="spiral-arm-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.65" />
          <stop offset="48%" stopColor="#d97706" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#6d28d9" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="spiral-arm-violet" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.52" />
          <stop offset="45%" stopColor="#7c3aed" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0b0f29" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="300" cy="300" r="290" fill="url(#galaxy-nebula-core)" />

      {/* Primary logarithmic spiral dust arms curving inward */}
      <g fill="none" strokeLinecap="round">
        <path
          d="M 300 300 C 345 258, 412 246, 466 286 C 524 328, 536 420, 474 484 C 414 544, 306 560, 214 522"
          stroke="url(#spiral-arm-gold)"
          strokeWidth="18"
          opacity="0.52"
        />
        <path
          d="M 300 300 C 255 342, 188 354, 134 314 C 76 272, 64 180, 126 116 C 186 56, 294 40, 386 78"
          stroke="url(#spiral-arm-gold)"
          strokeWidth="18"
          opacity="0.52"
        />
        <path
          d="M 300 300 C 258 256, 250 186, 294 134 C 338 82, 428 74, 492 134 C 546 184, 560 282, 526 368"
          stroke="url(#spiral-arm-violet)"
          strokeWidth="14"
          opacity="0.58"
        />
        <path
          d="M 300 300 C 342 344, 350 414, 306 466 C 262 518, 172 526, 108 466 C 54 416, 40 318, 74 232"
          stroke="url(#spiral-arm-violet)"
          strokeWidth="14"
          opacity="0.58"
        />

        {/* Fine inner filament dust trails */}
        <path
          d="M 300 300 C 338 274, 392 278, 434 316 C 478 356, 476 428, 422 468"
          stroke="#fde68a"
          strokeWidth="2.5"
          strokeOpacity="0.45"
        />
        <path
          d="M 300 300 C 262 326, 208 322, 166 284 C 122 244, 124 172, 178 132"
          stroke="#fde68a"
          strokeWidth="2.5"
          strokeOpacity="0.45"
        />
        <path
          d="M 300 300 C 276 262, 282 206, 322 164 C 362 122, 434 124, 472 178"
          stroke="#c4b5fd"
          strokeWidth="2"
          strokeOpacity="0.42"
        />
        <path
          d="M 300 300 C 324 338, 318 394, 278 436 C 238 478, 166 476, 128 422"
          stroke="#c4b5fd"
          strokeWidth="2"
          strokeOpacity="0.42"
        />
      </g>

      {/* Embedded stardust clusters orbiting within the spiral arms */}
      {[
        { cx: 446, cy: 278, r: 2.1, fill: '#fef3c7' },
        { cx: 492, cy: 360, r: 1.7, fill: '#ddd6fe' },
        { cx: 440, cy: 468, r: 2.2, fill: '#fde68a' },
        { cx: 332, cy: 526, r: 1.6, fill: '#f8fafc' },
        { cx: 156, cy: 322, r: 2.1, fill: '#fef3c7' },
        { cx: 108, cy: 238, r: 1.8, fill: '#ddd6fe' },
        { cx: 162, cy: 128, r: 2.2, fill: '#fde68a' },
        { cx: 274, cy: 76, r: 1.6, fill: '#f8fafc' },
        { cx: 392, cy: 118, r: 1.9, fill: '#c4b5fd' },
        { cx: 512, cy: 214, r: 1.7, fill: '#fef08a' },
        { cx: 204, cy: 482, r: 1.9, fill: '#c4b5fd' },
        { cx: 92, cy: 386, r: 1.7, fill: '#fef08a' },
      ].map((dot, idx) => (
        <circle
          key={idx}
          cx={dot.cx}
          cy={dot.cy}
          r={dot.r}
          fill={dot.fill}
          fillOpacity="0.82"
        />
      ))}
    </svg>
  );
}

/**
 * Phase 1 Countdown Gate:
 * - Locked State: Deep-space spinning galaxy & black hole (`#04050a`), zero entry
 *   buttons, central pitch-black singularity holding the Doomsday-ticking timer,
 *   5-4-3-2-1 dramatic climax, and a golden-white singularity flash at 00:00:00.
 * - Unlocked State: Luminous midnight-indigo & gold twilight awakening with equal-sized
 *   display headlines, 3-stage journey map, and burnished antique-gold CTA.
 * - Supports `?testMidnight=true` (and optional `?testSeconds=N`) in local dev mode.
 */
export function CountdownGate({
  initialStatus,
  onBeginSmokeTransition,
  onCancelSmokeTransition,
  onStartCelebration,
}: CountdownGateProps) {
  const testMidnightDurationMs = useMemo<number | null>(
    () => parseTestMidnightDurationMs(),
    [],
  );
  const isTestMidnightMode = testMidnightDurationMs !== null;

  const [targetMs, setTargetMs] = useState<number>(() =>
    testMidnightDurationMs !== null
      ? Date.now() + testMidnightDurationMs
      : initialStatus.targetMs,
  );
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(() =>
    isTestMidnightMode ? 0 : initialStatus.serverNowMs - Date.now(),
  );
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    testMidnightDurationMs !== null ? testMidnightDurationMs : initialStatus.remainingMs,
  );
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() =>
    isTestMidnightMode ? false : initialStatus.unlocked,
  );
  const [singularityFlashing, setSingularityFlashing] = useState<boolean>(false);
  const [starting, setStarting] = useState<boolean>(false);
  const [startError, setStartError] = useState<string | null>(null);

  const verifyingUnlockRef = useRef<boolean>(false);
  const flashTriggeredRef = useRef<boolean>(false);
  const lastTickSecondRef = useRef<number | null>(null);
  const flashTimersRef = useRef<number[]>([]);

  const clearFlashTimers = useCallback((): void => {
    for (const id of flashTimersRef.current) {
      window.clearTimeout(id);
    }
    flashTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearFlashTimers();
    };
  }, [clearFlashTimers]);

  const triggerSingularityUnlock = useCallback((): void => {
    if (flashTriggeredRef.current) {
      return;
    }
    flashTriggeredRef.current = true;
    setRemainingMs(0);
    setSingularityFlashing(true);

    ambientMusic.fadeOutCountdownMusic(650);
    ambientMusic.playSingularityFlash();

    clearFlashTimers();
    const swapTimer = window.setTimeout(() => {
      setIsUnlocked(true);
    }, SINGULARITY_SWAP_DELAY_MS);

    const endTimer = window.setTimeout(() => {
      setSingularityFlashing(false);
    }, SINGULARITY_TOTAL_MS);

    flashTimersRef.current.push(swapTimer, endTimer);
  }, [clearFlashTimers]);

  // Start /music/countdown.mp3 during locked state and unlock audio on first tap anywhere
  useEffect(() => {
    if (isUnlocked || singularityFlashing) {
      return undefined;
    }

    ambientMusic.startCountdownMusic();

    const unlockAudioOnFirstGesture = (): void => {
      if (ambientMusic.isMuted) {
        return;
      }
      ambientMusic.primeOnGesture();
      ambientMusic.startCountdownMusic();
    };

    window.addEventListener('pointerdown', unlockAudioOnFirstGesture, {
      passive: true,
      once: true,
    });
    window.addEventListener('keydown', unlockAudioOnFirstGesture, {
      passive: true,
      once: true,
    });

    return () => {
      window.removeEventListener('pointerdown', unlockAudioOnFirstGesture);
      window.removeEventListener('keydown', unlockAudioOnFirstGesture);
    };
  }, [isUnlocked, singularityFlashing]);

  // Live countdown loop synced against authoritative server offset (or local dev test mode)
  useEffect(() => {
    if (isUnlocked) {
      setRemainingMs(0);
      return undefined;
    }

    const tick = (): void => {
      if (flashTriggeredRef.current) {
        return;
      }

      const estimatedNow = Date.now() + clockOffsetMs;
      const nextRemaining = Math.max(0, targetMs - estimatedNow);
      setRemainingMs(nextRemaining);

      const nextSecondsLeft = Math.ceil(nextRemaining / 1000);
      if (nextSecondsLeft > 0 && nextSecondsLeft !== lastTickSecondRef.current) {
        lastTickSecondRef.current = nextSecondsLeft;
        ambientMusic.playClockTick(nextSecondsLeft <= 5);
      }

      if (nextRemaining === 0) {
        if (isTestMidnightMode) {
          triggerSingularityUnlock();
          return;
        }

        if (!verifyingUnlockRef.current) {
          verifyingUnlockRef.current = true;
          void fetchCountdownStatus()
            .then((fresh) => {
              setTargetMs(fresh.targetMs);
              setClockOffsetMs(fresh.serverNowMs - Date.now());
              setRemainingMs(fresh.remainingMs);
              if (fresh.unlocked) {
                triggerSingularityUnlock();
              }
            })
            .catch(() => {
              // Keep ticking and retry on next cycle if network blipped
            })
            .finally(() => {
              verifyingUnlockRef.current = false;
            });
        }
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 100);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [clockOffsetMs, isTestMidnightMode, isUnlocked, targetMs, triggerSingularityUnlock]);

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
        try {
          const fresh = await fetchCountdownStatus();
          setTargetMs(fresh.targetMs);
          setClockOffsetMs(fresh.serverNowMs - Date.now());
          setRemainingMs(fresh.remainingMs);
          if (!fresh.unlocked) {
            flashTriggeredRef.current = false;
            setIsUnlocked(false);
          }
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

  const secondsLeft = isUnlocked ? 0 : Math.ceil(remainingMs / 1000);
  const isFinalFive = !isUnlocked && secondsLeft > 0 && secondsLeft <= 5;
  const parts = splitSecondsToParts(secondsLeft);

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
      {/* Discreet corner audio mute/unmute icon (also unlocks mobile audio on tap) */}
      <SoundToggleButton />

      {/* Shared deep-space / twilight starfield */}
      <div className="countdown-gate-starfield" aria-hidden="true">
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
              className={`countdown-gate-star countdown-gate-star--${star.tint}`}
              style={starStyle}
            />
          );
        })}
      </div>

      {/* Full-viewport twilight celebration backdrop cross-fades in cleanly upon midnight unlock */}
      <div
        className={`countdown-gate-twilight-backdrop ${
          isUnlocked ? 'countdown-gate-twilight-backdrop--visible' : ''
        }`}
        aria-hidden="true"
      >
        <div className="countdown-gate-aurora-glow" />

        {isUnlocked && (
          <>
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

      {/* Golden-white singularity expansion flash erupting right at 00:00:00 */}
      <AnimatePresence>
        {singularityFlashing && (
          <motion.div
            key="singularity-flash"
            aria-hidden="true"
            className="countdown-singularity-flash-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.96, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.15, times: [0, 0.34, 0.48, 1], ease: 'easeInOut' }}
          >
            <motion.div
              className="countdown-singularity-flash-orb"
              initial={{ scale: 0.08, opacity: 0.4 }}
              animate={{ scale: [0.08, 1.4, 2.9], opacity: [0.5, 1, 0] }}
              transition={{ duration: 1.15, times: [0, 0.36, 1], ease: [0.16, 1, 0.3, 1] }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Viewport Content: Spinning Galaxy & Black Hole -> Midnight Awakening */}
      <AnimatePresence mode="wait">
        {!isUnlocked ? (
          <motion.main
            key="black-hole-vault"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.12 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="black-hole-stage"
            aria-label="Countdown to midnight suspended in a spinning galaxy"
          >
            <div
              className={`black-hole-system ${
                isFinalFive ? 'black-hole-system--final-five' : ''
              }`}
            >
              {/* Layer 1: Rotating spiral galaxy dust arms */}
              <div className="black-hole-galaxy-layer" aria-hidden="true">
                <SpiralGalaxySvg />
              </div>

              {/* Layer 2: Warped golden-amber & twilight-violet accretion disk */}
              <div className="black-hole-accretion-outer" aria-hidden="true" />
              <div className="black-hole-accretion-inner" aria-hidden="true" />

              {/* Layer 3: Gravitational lensing vertical halo */}
              <div className="black-hole-lensing-halo" aria-hidden="true" />

              {/* Layer 4: Luminous photon ring + pure pitch-black singularity core */}
              <div className="black-hole-photon-ring">
                <div className="black-hole-singularity">
                  <AnimatePresence mode="wait">
                    {isFinalFive ? (
                      <motion.div
                        key={`final-digit-${secondsLeft}`}
                        initial={{ scale: 1.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.72, opacity: 0 }}
                        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                        className="black-hole-final-digit"
                        aria-live="assertive"
                      >
                        {secondsLeft}
                      </motion.div>
                    ) : (
                      <motion.section
                        key="standard-clock"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.28 }}
                        className="black-hole-clock-grid"
                        aria-label="Countdown timer to midnight"
                      >
                        {timerUnits.map((unit) => (
                          <div key={unit.label} className="black-hole-clock-unit">
                            <span className="black-hole-clock-digits">{unit.value}</span>
                            <span className="black-hole-clock-label">{unit.label}</span>
                          </div>
                        ))}
                      </motion.section>
                    )}
                  </AnimatePresence>
                </div>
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
