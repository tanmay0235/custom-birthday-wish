import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { ambientMusic } from '../../utils/ambientMusic';
import { playFestivePopSound } from '../../utils/soundEffects';
import { SoundToggleButton } from '../ui/SoundToggleButton';

export interface StageRevealTransitionProps {
  readonly onProceedToCake: () => void;
  /** Skips re-running closed curtains when curtains already parted during Stage 2 glass shatter */
  readonly skipCurtains?: boolean;
}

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

function fireGoldenShimmer(): void {
  void confetti({
    particleCount: 55,
    spread: 84,
    startVelocity: 32,
    ticks: 200,
    gravity: 0.68,
    scalar: 0.9,
    origin: { x: 0.5, y: 0.52 },
    colors: GOLD_PALETTE,
  });
}

/**
 * Staggered 4-beat curtain reveal between Stage 2 (Three Seals) and Stage 3 (Candle Ritual):
 * Starts the procedural ambient Web Audio score and reveals 4 deliberate beats:
 *  1. 0.4s: "Great job! All three seals are broken."
 *  2. 1.6s: "Are you ready for the next stage?"
 *  3. 2.8s: "The night is still, and a quiet wish awaits…"
 *  4. 3.8s: "Let's Move Ahead ✨" CTA to enter Stage 3.
 */
export function StageRevealTransition({
  onProceedToCake,
  skipCurtains = false,
}: StageRevealTransitionProps) {
  useEffect(() => {
    ambientMusic.startMusic();
    const sparkleTimer = window.setTimeout(() => {
      fireGoldenShimmer();
    }, 400);

    return () => {
      window.clearTimeout(sparkleTimer);
    };
  }, []);

  function handleMoveAhead(): void {
    ambientMusic.primeOnGesture();
    playFestivePopSound();
    fireGoldenShimmer();
    onProceedToCake();
  }

  return (
    <div className="sanctuary-backdrop relative flex min-h-[100vh] min-h-[100dvh] w-full flex-col items-center justify-start overflow-x-hidden overflow-y-auto px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6">
      {/* Discreet top-right icon-only audio & music toggle */}
      <SoundToggleButton />

      {/* Expanding soft radial twilight-gold light bloom */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(248, 214, 130, 0.28) 0%, rgba(212, 166, 84, 0.11) 40%, transparent 72%)',
        }}
        initial={{ scale: 0.35, opacity: 0 }}
        animate={{ scale: [0.35, 1.25, 1.08], opacity: [0, 0.9, 0.68] }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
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
              opacity: [0.15, 0.92, 0.2],
              scale: [0.7, 1.22, 0.75],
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

      {/* Optional velvet-indigo curtains when rendered standalone */}
      {!skipCurtains && (
        <>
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
        </>
      )}

      {/* Staggered 4-Beat Typographic Reveal */}
      <main className="relative z-20 my-auto flex w-full max-w-2xl flex-col items-center text-center">
        {/* Beat 1 — 0.4s */}
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="font-serif text-4xl font-semibold leading-tight tracking-wide text-[#fff6df] drop-shadow-[0_6px_28px_rgba(246,196,92,0.35)] sm:text-5xl md:text-[3.45rem]"
        >
          Great job! All three seals are broken.
        </motion.h1>

        {/* Beat 2 — 1.6s */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 1.6, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 font-serif text-2xl font-medium tracking-wide text-brass-200 sm:text-3xl md:text-4xl"
        >
          Are you ready for the next stage?
        </motion.p>

        {/* Subtle golden hairline divider */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.4 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.7, delay: 2.4, ease: 'easeOut' }}
          className="my-7 flex w-40 items-center justify-center gap-3"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brass-300/65" />
          <span className="h-1.5 w-1.5 rotate-45 bg-brass-200 shadow-[0_0_10px_rgba(245,226,184,0.9)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-brass-300/65" />
        </motion.div>

        {/* Beat 3 — 2.8s */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 2.8, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-lg font-serif text-xl italic leading-relaxed tracking-wide text-[#e5dfd0]/85 sm:text-2xl"
        >
          The night is still, and a quiet wish awaits You...
        </motion.p>

        {/* Beat 4 — 3.8s */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 3.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 w-full max-w-xs"
        >
          <motion.button
            type="button"
            onClick={handleMoveAhead}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-brass-200/80 bg-gradient-to-b from-brass-200 via-brass-400 to-brass-500 px-8 py-4 font-serif text-2xl font-bold tracking-wide text-twilight-950 shadow-[0_18px_46px_-10px_rgba(245,226,184,0.62)] transition hover:from-[#fff5d8] hover:via-brass-300 hover:to-brass-400 focus:outline-none focus:ring-2 focus:ring-brass-200"
          >
            <span>Let&apos;s Move Ahead ✨</span>
          </motion.button>
        </motion.div>
      </main>
    </div>
  );
}
