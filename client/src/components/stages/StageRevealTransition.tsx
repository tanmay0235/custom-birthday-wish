import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  isSoundMuted,
  playFestivePopSound,
  playGrandRevealChime,
  toggleSoundMuted,
} from '../../utils/soundEffects';

export interface StageRevealTransitionProps {
  readonly onProceedToCake: () => void;
}

type RevealStep = 'step_a' | 'step_b';

interface SparkleSpec {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly delaySec: number;
  readonly durationSec: number;
}

const SPARKLES: readonly SparkleSpec[] = [
  { id: 1, leftPct: 12, topPct: 22, sizePx: 5, delaySec: 0.4, durationSec: 3.4 },
  { id: 2, leftPct: 22, topPct: 68, sizePx: 4, delaySec: 1.1, durationSec: 4.1 },
  { id: 3, leftPct: 31, topPct: 18, sizePx: 6, delaySec: 0.8, durationSec: 3.8 },
  { id: 4, leftPct: 47, topPct: 14, sizePx: 4, delaySec: 1.5, durationSec: 4.3 },
  { id: 5, leftPct: 66, topPct: 20, sizePx: 6, delaySec: 0.6, durationSec: 3.6 },
  { id: 6, leftPct: 79, topPct: 32, sizePx: 5, delaySec: 1.2, durationSec: 4.0 },
  { id: 7, leftPct: 86, topPct: 70, sizePx: 4, delaySec: 0.9, durationSec: 3.5 },
  { id: 8, leftPct: 18, topPct: 44, sizePx: 3.5, delaySec: 1.8, durationSec: 4.4 },
  { id: 9, leftPct: 74, topPct: 80, sizePx: 5, delaySec: 0.3, durationSec: 3.9 },
  { id: 10, leftPct: 38, topPct: 82, sizePx: 4, delaySec: 1.4, durationSec: 4.2 },
];

const GOLD_PALETTE = ['#f5e2b8', '#d4a654', '#fff5d6', '#e6c580', '#f4b97c'];
const FESTIVE_PALETTE = [
  '#f5e2b8',
  '#d4a654',
  '#f472b6',
  '#a78bfa',
  '#fde047',
  '#38bdf8',
  '#fb923c',
];

function fireOpeningGoldBurst(): void {
  void confetti({
    particleCount: 75,
    spread: 88,
    startVelocity: 38,
    ticks: 210,
    gravity: 0.72,
    scalar: 0.95,
    origin: { x: 0.5, y: 0.48 },
    colors: GOLD_PALETTE,
  });

  window.setTimeout(() => {
    void confetti({
      particleCount: 38,
      angle: 60,
      spread: 62,
      startVelocity: 40,
      origin: { x: 0.12, y: 0.65 },
      colors: GOLD_PALETTE,
    });
    void confetti({
      particleCount: 38,
      angle: 120,
      spread: 62,
      startVelocity: 40,
      origin: { x: 0.88, y: 0.65 },
      colors: GOLD_PALETTE,
    });
  }, 260);
}

function fireSprinkleShower(): void {
  void confetti({
    particleCount: 95,
    spread: 110,
    startVelocity: 44,
    ticks: 240,
    gravity: 0.78,
    scalar: 1.02,
    origin: { x: 0.5, y: 0.62 },
    colors: FESTIVE_PALETTE,
  });

  window.setTimeout(() => {
    void confetti({
      particleCount: 45,
      angle: 65,
      spread: 70,
      startVelocity: 46,
      origin: { x: 0.08, y: 0.72 },
      colors: FESTIVE_PALETTE,
    });
    void confetti({
      particleCount: 45,
      angle: 115,
      spread: 70,
      startVelocity: 46,
      origin: { x: 0.92, y: 0.72 },
      colors: FESTIVE_PALETTE,
    });
  }, 200);
}

/**
 * Theatrical Grand Reveal transition between Stage 2 (Three Seals) and Stage 3 (Cake).
 * Features parting velvet-indigo curtains, radial golden light bloom, celebratory
 * confetti showers, ascending chime, and a playful two-step CTA flow.
 */
export function StageRevealTransition({ onProceedToCake }: StageRevealTransitionProps) {
  const [revealStep, setRevealStep] = useState<RevealStep>('step_a');
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());

  useEffect(() => {
    const burstTimer = window.setTimeout(() => {
      playGrandRevealChime();
      fireOpeningGoldBurst();
    }, 320);

    return () => {
      window.clearTimeout(burstTimer);
    };
  }, []);

  function handleToggleSound(): void {
    setMuted(toggleSoundMuted());
  }

  function handleStepAClick(): void {
    playFestivePopSound();
    fireSprinkleShower();
    setRevealStep('step_b');
  }

  return (
    <div className="sanctuary-backdrop relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      {/* Sound mute/unmute toggle */}
      <div className="fixed right-4 top-4 z-40 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={handleToggleSound}
          aria-pressed={!muted}
          aria-label={muted ? 'Unmute celebration sound effects' : 'Mute celebration sound effects'}
          className="flex items-center gap-2 rounded-full border border-brass-400/25 bg-twilight-900/75 px-3.5 py-2 text-xs font-medium tracking-wider text-brass-200/90 backdrop-blur-md transition hover:border-brass-300/50 hover:bg-twilight-850/90 focus:outline-none focus:ring-2 focus:ring-brass-400/50"
        >
          {muted ? (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-brass-300/65"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-brass-300"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
          <span className="uppercase">{muted ? 'Muted' : 'Sound'}</span>
        </button>
      </div>

      {/* Expanding radial golden light bloom behind the stage */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(248, 214, 130, 0.36) 0%, rgba(212, 166, 84, 0.14) 38%, transparent 70%)',
        }}
        initial={{ scale: 0.25, opacity: 0 }}
        animate={{ scale: [0.25, 1.35, 1.12], opacity: [0, 0.95, 0.72] }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Twinkling starlight sparkles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {SPARKLES.map((sparkle) => (
          <motion.svg
            key={sparkle.id}
            viewBox="0 0 24 24"
            className="absolute text-brass-200"
            style={{
              left: `${sparkle.leftPct}%`,
              top: `${sparkle.topPct}%`,
              width: `${sparkle.sizePx * 3}px`,
              height: `${sparkle.sizePx * 3}px`,
            }}
            animate={{
              opacity: [0.15, 0.95, 0.2],
              scale: [0.7, 1.25, 0.75],
              rotate: [0, 45, 90],
            }}
            transition={{
              duration: sparkle.durationSec,
              delay: sparkle.delaySec,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <path
              fill="currentColor"
              d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6 Z"
            />
          </motion.svg>
        ))}
      </div>

      {/* Left Velvet-Indigo Stage Curtain parting smoothly */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-30 w-1/2 border-r-2 border-brass-300/60 shadow-[24px_0_60px_rgba(0,0,0,0.85)]"
        style={{
          background:
            'repeating-linear-gradient(90deg, #0b1026 0px, #141c40 28px, #0a0f22 58px, #182148 86px)',
        }}
        initial={{ x: '0%' }}
        animate={{ x: '-102%' }}
        transition={{ duration: 1.35, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
      >
        <div className="absolute inset-y-0 right-1.5 w-px bg-brass-200/45" />
      </motion.div>

      {/* Right Velvet-Indigo Stage Curtain parting smoothly */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-0 z-30 w-1/2 border-l-2 border-brass-300/60 shadow-[-24px_0_60px_rgba(0,0,0,0.85)]"
        style={{
          background:
            'repeating-linear-gradient(90deg, #182148 0px, #0a0f22 28px, #141c40 58px, #0b1026 86px)',
        }}
        initial={{ x: '0%' }}
        animate={{ x: '102%' }}
        transition={{ duration: 1.35, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
      >
        <div className="absolute inset-y-0 left-1.5 w-px bg-brass-200/45" />
      </motion.div>

      {/* Center Grand Reveal Sanctuary Card */}
      <motion.main
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 flex w-full max-w-2xl flex-col items-center rounded-[2rem] border border-brass-300/30 bg-gradient-to-b from-twilight-900/80 via-twilight-900/70 to-twilight-950/88 px-7 py-12 text-center shadow-sanctuary backdrop-blur-2xl sm:px-12 sm:py-16"
      >
        {/* Inner hairline brass frame */}
        <div
          className="pointer-events-none absolute inset-3 rounded-[1.45rem] border border-brass-300/15"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-brass-200/80 to-transparent"
          aria-hidden="true"
        />

        {/* Radiant Star Crest */}
        <motion.div
          initial={{ scale: 0.6, opacity: 0, rotate: -25 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 170, damping: 16, delay: 0.75 }}
          className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-brass-300/50 bg-gradient-to-b from-brass-300/25 to-brass-500/10 shadow-goldGlow"
        >
          <svg
            viewBox="0 0 48 48"
            className="h-10 w-10 text-brass-200"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path
              fill="rgba(245, 226, 184, 0.25)"
              d="M24 4 L28.5 19.5 L44 24 L28.5 28.5 L24 44 L19.5 28.5 L4 24 L19.5 19.5 Z"
            />
            <circle cx="24" cy="24" r="5" fill="#fae5b0" stroke="none" />
          </svg>
        </motion.div>

        <p className="text-xs font-medium tracking-[0.28em] text-brass-300/90 uppercase">
          Great Job! · All Three Seals Broken
        </p>

        <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight tracking-wide text-brass-200 sm:text-5xl md:text-[3.4rem]">
          All Three Seals Unlocked —
          <span className="mt-1 block bg-gradient-to-r from-brass-200 via-[#fff5d6] to-brass-300 bg-clip-text italic text-transparent">
            Happy Birthday Dear
          </span>
        </h1>

        <p className="mt-5 max-w-lg font-serif text-xl leading-relaxed text-[#ece4d4]/90 sm:text-2xl">
          The midnight curtains have parted, and a warm table awaits you
          under the twilight stars.
        </p>

        {/* Ornamental brass divider */}
        <div className="my-8 flex w-48 items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brass-300/60" />
          <span className="h-2 w-2 rotate-45 bg-brass-200 shadow-[0_0_10px_rgba(245,226,184,0.9)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-brass-300/60" />
        </div>

        {/* Two-Step Interactive Button Flow */}
        <div className="min-h-[4.5rem] w-full max-w-sm">
          <AnimatePresence mode="wait">
            {revealStep === 'step_a' ? (
              <motion.div
                key="step-a"
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.94 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.button
                  type="button"
                  onClick={handleStepAClick}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border border-brass-200/60 bg-gradient-to-r from-brass-500/35 via-brass-400/30 to-rose-400/25 px-7 py-4 font-serif text-2xl font-semibold tracking-wide text-brass-200 shadow-[0_14px_38px_-10px_rgba(212,166,84,0.45)] backdrop-blur-md transition hover:border-brass-200 hover:shadow-goldGlow focus:outline-none focus:ring-2 focus:ring-brass-300/70"
                >
                  {/* Festive sprinkle accent dots */}
                  <span
                    className="pointer-events-none absolute left-4 top-3 h-1.5 w-1.5 rounded-full bg-pink-300/90"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute right-6 top-2.5 h-1.5 w-1.5 rounded-full bg-amber-200/95"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute bottom-2.5 left-9 h-1 w-1 rounded-full bg-sky-300/90"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute bottom-3 right-10 h-1.5 w-1.5 rounded-full bg-violet-300/90"
                    aria-hidden="true"
                  />
                  <span>Yay! Let&apos;s move ahead ✨</span>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="step-b"
                initial={{ opacity: 0, y: 18, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                className="flex flex-col items-center gap-3"
              >
                <motion.button
                  type="button"
                  onClick={onProceedToCake}
                  whileHover={{ scale: 1.035 }}
                  whileTap={{ scale: 0.975 }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-brass-200/80 bg-gradient-to-b from-brass-200 via-brass-400 to-brass-500 px-8 py-4 font-serif text-2xl font-bold tracking-wide text-twilight-950 shadow-[0_18px_48px_-10px_rgba(245,226,184,0.65)] transition hover:from-[#fff4d4] hover:via-brass-300 hover:to-brass-400 focus:outline-none focus:ring-2 focus:ring-brass-200"
                >
                  <span>Let&apos;s Celebrate 🎂</span>
                </motion.button>
                <p className="font-serif text-sm italic tracking-wide text-brass-200/80">
                  Your candles are already glowing on the next stage…
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.main>
    </div>
  );
}
