import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMicBlow } from '../../hooks/useMicBlow';
import { ApiError, createWish, updateProgress } from '../../services/api';
import type { CandleBlowMethod } from '../../types/api';
import { ambientMusic } from '../../utils/ambientMusic';
import {
  playCandleExtinguishSound,
  playFestivePopSound,
  playLanternIgniteChime,
  playSingleCandleIgniteSound,
} from '../../utils/soundEffects';
import { MatchboxIgniter } from '../shared/MatchboxIgniter';
import { SoundToggleButton } from '../ui/SoundToggleButton';
import { BirthdayCakeSvg, CAKE_CANDLE_COUNT } from '../visuals/BirthdayCakeSvg';
import { CloudPortraitShowcase } from '../visuals/CloudPortraitShowcase';
import { FramedPortrait, type PortraitLightingMode } from '../visuals/FramedPortrait';
import { KathmanduSkyCanvas } from '../visuals/KathmanduSkyCanvas';
import { SkyLanternSvg, type LanternVisualState } from '../visuals/SkyLanternSvg';
import './TwilightCeremonyStage.css';

/**
 * Optional twilight night-sky backdrop imported via Vite glob so the build
 * remains clean even if twilight-sky.jpg is removed, falling back gracefully
 * to our deep indigo-to-amber twilight gradient.
 */
const optionalSkyAssets = import.meta.glob<string>(
  '../../assets/twilight-sky.{jpg,jpeg,png,webp}',
  { eager: true, import: 'default' },
);
const TWILIGHT_SKY_URL: string | undefined = Object.values(optionalSkyAssets)[0];

export interface TwilightCeremonyStageProps {
  readonly sessionToken: string;
  readonly onReplayFromSeals: () => void;
}

type CeremonyStep =
  | 'light_candles'
  | 'blow_candles'
  | 'candles_smoke'
  | 'cake_exiting'
  | 'wish_interlude'
  | 'lantern_unlit'
  | 'lantern_burner'
  | 'lantern_warming'
  | 'lantern_released';

const HOLD_FILL_SECONDS = 1.8;
const DECAY_PER_SECOND = 0.24;
const SMOKE_HOLD_MS = 1_800; // 0.0s -> 1.8s: rising smoke wisps + cheerful celebratory music begins
const CAKE_EXIT_MS = 1_200; // 1.8s -> 3.0s: birthday cake fades & lowers smoothly out of view
const READY_PROMPT_DELAY_MS = 3_400; // Let "send your wish into the sky" linger warmly for 3.4s before asking "Are you ready?"
const INTERLUDE_EXIT_MS = 480;
const FUEL_IGNITION_PHASE_MS = 1_200; // 0.0s -> 1.2s: small warm burner flame catches at bottom wick first
const WARM_AIR_GLOW_PHASE_MS = 1_800; // 1.2s -> 3.0s: warm golden-amber air radiates upward through silk panels before lift-off

const LANTERN_SPARKLE_COLORS = ['#fff5d6', '#f5e2b8', '#f5b942', '#fb923c', '#c4b5fd'];

function fireLanternReleaseSparkles(): void {
  void confetti({
    particleCount: 68,
    spread: 92,
    startVelocity: 32,
    gravity: 0.42,
    ticks: 260,
    scalar: 0.88,
    origin: { x: 0.5, y: 0.56 },
    colors: LANTERN_SPARKLE_COLORS,
  });

  window.setTimeout(() => {
    void confetti({
      particleCount: 36,
      angle: 65,
      spread: 64,
      startVelocity: 34,
      gravity: 0.44,
      origin: { x: 0.22, y: 0.52 },
      colors: LANTERN_SPARKLE_COLORS,
    });
    void confetti({
      particleCount: 36,
      angle: 115,
      spread: 64,
      startVelocity: 34,
      gravity: 0.44,
      origin: { x: 0.78, y: 0.52 },
      colors: LANTERN_SPARKLE_COLORS,
    });
  }, 320);
}

/**
 * Unified Stages 3 & 4 Twilight Terrace Ceremony:
 * - Real twilight sky backdrop + transparent KathmanduSkyCanvas
 * - Foreground terrace table with her framed birthday portrait beside the centerpiece
 * - Strict sequential choreography:
 *   A. Make a wish (blowing locked) -> "I've Made My Wish ✨"
 *   B. Blow out candles (mic + Press & Hold fallback) -> extinguish + PATCH /api/progress
 *   C. Blown-out cake exits, unlit paper lantern enters -> "Ignite the Lantern 🔥"
 *   D. Lantern ignites, lifts into <canvas> night sky + POST /api/wishes + final blessing
 */
export function TwilightCeremonyStage({
  sessionToken,
  onReplayFromSeals,
}: TwilightCeremonyStageProps) {
  const [step, setStep] = useState<CeremonyStep>('light_candles');
  const [litCandles, setLitCandles] = useState<readonly boolean[]>(() =>
    Array.from({ length: CAKE_CANDLE_COUNT }, () => false),
  );
  const [matchLit, setMatchLit] = useState<boolean>(false);
  const [showReadyQuestion, setShowReadyQuestion] = useState<boolean>(false);
  const [interludeFading, setInterludeFading] = useState<boolean>(false);
  const [skyImageFailed, setSkyImageFailed] = useState<boolean>(false);
  const [blowProgress, setBlowProgress] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [isMicBlowing, setIsMicBlowing] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const stageBoundsRef = useRef<HTMLDivElement | null>(null);
  const candleWickRef0 = useRef<HTMLDivElement | null>(null);
  const candleWickRef1 = useRef<HTMLDivElement | null>(null);
  const candleWickRef2 = useRef<HTMLDivElement | null>(null);
  const fuelCellRef = useRef<HTMLDivElement | null>(null);

  const candleWickRefs = useMemo(
    () => [candleWickRef0, candleWickRef1, candleWickRef2],
    [],
  );
  const lanternTargetRefs = useMemo(() => [fuelCellRef], []);

  const litCandlesRef = useRef<boolean[]>(
    Array.from({ length: CAKE_CANDLE_COUNT }, () => false),
  );
  const allCandlesTriggeredRef = useRef<boolean>(false);
  const progressRef = useRef<number>(0);
  const extinguishedRef = useRef<boolean>(false);
  const isHoldingRef = useRef<boolean>(false);
  const isMicBlowingRef = useRef<boolean>(false);
  const decayRafRef = useRef<number | null>(null);
  const phaseTimersRef = useRef<number[]>([]);

  const clearPhaseTimers = useCallback((): void => {
    for (const id of phaseTimersRef.current) {
      window.clearTimeout(id);
    }
    phaseTimersRef.current = [];
  }, []);

  const schedulePhaseTimer = useCallback((fn: () => void, delayMs: number): void => {
    const id = window.setTimeout(fn, delayMs);
    phaseTimersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => {
      clearPhaseTimers();
    };
  }, [clearPhaseTimers]);

  const persistCandleProgress = useCallback(
    async (method: CandleBlowMethod): Promise<void> => {
      try {
        await updateProgress(sessionToken, {
          stage: 'lantern',
          candleBlowMethod: method,
        });
      } catch (error: unknown) {
        if (error instanceof ApiError) {
          setSyncNotice(error.message);
        }
      }
    },
    [sessionToken],
  );

  const persistLanternWish = useCallback(async (): Promise<void> => {
    try {
      await createWish(sessionToken, {
        message: 'Silent birthday wish carried by the twilight lantern',
        lanternColor: 'saffron',
      });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setSyncNotice(error.message);
      }
    }
  }, [sessionToken]);

  const completeExtinguish = useCallback(
    (method: CandleBlowMethod): void => {
      if (extinguishedRef.current) {
        return;
      }
      extinguishedRef.current = true;
      progressRef.current = 1;
      setBlowProgress(1);
      setIsHolding(false);
      setIsMicBlowing(false);
      isHoldingRef.current = false;
      isMicBlowingRef.current = false;

      // 0.0s – 1.8s: Extinguish into rising smoke wisps & immediately start upbeat celebratory music
      setStep('candles_smoke');
      setShowReadyQuestion(false);
      setInterludeFading(false);
      playCandleExtinguishSound();
      ambientMusic.startCelebrationMusic();
      void persistCandleProgress(method);

      clearPhaseTimers();

      // 1.8s – 3.0s: Smoothly fade & lower the birthday cake out of view
      schedulePhaseTimer(() => {
        setStep('cake_exiting');
      }, SMOKE_HOLD_MS);

      // 3.0s+: Show "It's time to send your wish into the sky… ✨" and let it linger warmly
      schedulePhaseTimer(() => {
        setShowReadyQuestion(false);
        setInterludeFading(false);
        setStep('wish_interlude');
      }, SMOKE_HOLD_MS + CAKE_EXIT_MS);

      // After letting the sky-wish message stay for 3.4s, ask "Are you ready?" and wait for her Yes
      schedulePhaseTimer(() => {
        setShowReadyQuestion(true);
      }, SMOKE_HOLD_MS + CAKE_EXIT_MS + READY_PROMPT_DELAY_MS);
    },
    [clearPhaseTimers, persistCandleProgress, schedulePhaseTimer],
  );

  const handleMicProgressDelta = useCallback(
    (delta: number, active: boolean): void => {
      if (extinguishedRef.current || step !== 'blow_candles') {
        return;
      }
      isMicBlowingRef.current = active;
      setIsMicBlowing(active);

      if (delta > 0) {
        const next = Math.min(1, progressRef.current + delta);
        progressRef.current = next;
        setBlowProgress(next);
        if (next >= 1) {
          completeExtinguish('microphone');
        }
      }
    },
    [completeExtinguish, step],
  );

  // Microphone hook stays strictly disabled during Sub-step A (make_wish) and after candles go out
  const mic = useMicBlow({
    enabled: step === 'blow_candles',
    onProgressDelta: handleMicProgressDelta,
  });

  // Press & Hold accumulation + realistic flame recovery decay during Sub-step B
  useEffect(() => {
    if (step !== 'blow_candles') {
      return undefined;
    }

    let lastTime = performance.now();

    const tick = (now: number): void => {
      if (extinguishedRef.current) {
        return;
      }
      const dtSec = Math.min(0.1, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      if (isHoldingRef.current) {
        const next = Math.min(1, progressRef.current + dtSec / HOLD_FILL_SECONDS);
        progressRef.current = next;
        setBlowProgress(next);
        if (next >= 1) {
          completeExtinguish('manual_hold');
          return;
        }
      } else if (!isMicBlowingRef.current && progressRef.current > 0) {
        const next = Math.max(0, progressRef.current - dtSec * DECAY_PER_SECOND);
        progressRef.current = next;
        setBlowProgress(next);
      }

      decayRafRef.current = window.requestAnimationFrame(tick);
    };

    decayRafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (decayRafRef.current !== null) {
        window.cancelAnimationFrame(decayRafRef.current);
        decayRafRef.current = null;
      }
    };
  }, [step, completeExtinguish]);

  function handleIgniteCandle(index: number): void {
    if (
      step !== 'light_candles' ||
      index < 0 ||
      index >= CAKE_CANDLE_COUNT ||
      litCandlesRef.current[index]
    ) {
      return;
    }

    setSyncNotice(null);
    litCandlesRef.current[index] = true;
    const nextLit = [...litCandlesRef.current];
    setLitCandles(nextLit);

    const litCount = nextLit.filter(Boolean).length;
    playSingleCandleIgniteSound(litCount, CAKE_CANDLE_COUNT);

    // Once the final candle catches fire, pause music for mic listening, let the matchbox fade out, and reveal blow-out controls
    if (litCount >= CAKE_CANDLE_COUNT && !allCandlesTriggeredRef.current) {
      allCandlesTriggeredRef.current = true;
      setMatchLit(false);
      ambientMusic.pauseForBlowout();
      clearPhaseTimers();
      schedulePhaseTimer(() => {
        setStep('blow_candles');
      }, 480);
    }
  }

  function handleHoldStart(): void {
    if (step !== 'blow_candles' || extinguishedRef.current) {
      return;
    }
    isHoldingRef.current = true;
    setIsHolding(true);
  }

  function handleHoldEnd(): void {
    isHoldingRef.current = false;
    setIsHolding(false);
  }

  function handleReadyForLantern(): void {
    if (step !== 'wish_interlude' || interludeFading) {
      return;
    }
    playFestivePopSound();
    setInterludeFading(true);
    clearPhaseTimers();
    schedulePhaseTimer(() => {
      setShowReadyQuestion(false);
      setInterludeFading(false);
      setStep('lantern_unlit');
    }, INTERLUDE_EXIT_MS);
  }

  function handleIgniteLantern(): void {
    if (step !== 'lantern_unlit') {
      return;
    }

    setSyncNotice(null);
    setMatchLit(false);

    // Phase 1 (0.0s - 1.2s): Ignite small warm burner flame at the bottom fuel wick first
    setStep('lantern_burner');
    playSingleCandleIgniteSound(2, 3);

    clearPhaseTimers();

    // Phase 2 (1.2s - 3.0s): Radiate warm golden-amber glow upward through the silk with gentle pre-launch sway
    schedulePhaseTimer(() => {
      setStep('lantern_warming');
      playLanternIgniteChime();
    }, FUEL_IGNITION_PHASE_MS);

    // Phase 3 (3.0s+): Intensify music and smoothly launch lantern into the starry sky
    schedulePhaseTimer(() => {
      setStep('lantern_released');
      ambientMusic.intensifyCelebrationMusic();
      fireLanternReleaseSparkles();
      void persistLanternWish();
    }, FUEL_IGNITION_PHASE_MS + WARM_AIR_GLOW_PHASE_MS);
  }

  const showingCake =
    step === 'light_candles' ||
    step === 'blow_candles' ||
    step === 'candles_smoke' ||
    step === 'cake_exiting';
  const cakeExiting = step === 'cake_exiting';
  const litCandleCount = litCandles.filter(Boolean).length;
  const anyCandleLit = litCandleCount > 0;
  const candlesExtinguished =
    step === 'candles_smoke' ||
    step === 'cake_exiting' ||
    step === 'wish_interlude' ||
    step === 'lantern_unlit' ||
    step === 'lantern_burner' ||
    step === 'lantern_warming' ||
    step === 'lantern_released';
  const activeBlowing = step === 'blow_candles' && (isHolding || isMicBlowing);
  const progressPct = Math.round(blowProgress * 100);

  const lanternVisualState: LanternVisualState =
    step === 'lantern_released'
      ? 'lifting'
      : step === 'lantern_warming'
        ? 'warming'
        : step === 'lantern_burner'
          ? 'burner_lit'
          : 'unlit';

  const portraitLighting: PortraitLightingMode =
    step === 'blow_candles' || (step === 'light_candles' && (matchLit || anyCandleLit))
      ? 'candlelight'
      : step === 'lantern_burner' ||
          step === 'lantern_warming' ||
          step === 'lantern_released' ||
          (step === 'lantern_unlit' && matchLit)
        ? 'lantern'
        : 'moonlight';

  const warmGlowActive =
    (step === 'light_candles' && (matchLit || anyCandleLit)) ||
    step === 'blow_candles' ||
    (step === 'lantern_unlit' && matchLit) ||
    step === 'lantern_burner' ||
    step === 'lantern_warming' ||
    step === 'lantern_released';

  const remainingCandles = Math.max(0, CAKE_CANDLE_COUNT - litCandleCount);
  const candleLitPrompt =
    remainingCandles === CAKE_CANDLE_COUNT
      ? 'The match is lit! Touch the flame to each candle wick ↑'
      : remainingCandles === 1
        ? 'Almost there — light the final candle wick ↑'
        : `${remainingCandles} candles left — guide the flame across the wicks ↑`;

  return (
    <div
      ref={stageBoundsRef}
      className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #060a1c 0%, #0d1533 44%, #1e2144 74%, #3d2a34 91%, #57362b 100%)',
      }}
    >
      {/* Real Twilight Night-Sky Photograph (graceful gradient fallback if absent/failed) */}
      {TWILIGHT_SKY_URL && !skyImageFailed && (
        <img
          src={TWILIGHT_SKY_URL}
          alt=""
          aria-hidden="true"
          onError={() => setSkyImageFailed(true)}
          className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover object-center opacity-75"
        />
      )}

      {/* Atmospheric twilight veil for rich depth and high-contrast serif legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 9, 24, 0.52) 0%, rgba(10, 14, 34, 0.28) 46%, rgba(8, 10, 22, 0.72) 82%, rgba(5, 7, 15, 0.94) 100%)',
        }}
      />

      {/* Reactive warm terrace candlelight / saffron lantern glow pool */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[6]"
        animate={{
          opacity:
            (step === 'light_candles' && !matchLit && !anyCandleLit) ||
            step === 'candles_smoke' ||
            step === 'cake_exiting' ||
            step === 'wish_interlude' ||
            (step === 'lantern_unlit' && !matchLit)
              ? 0.18
              : step === 'lantern_burner'
                ? 0.42
                : step === 'lantern_warming'
                  ? 0.9
                  : step === 'lantern_released'
                    ? 0.55
                    : step === 'light_candles'
                      ? 0.34 + (litCandleCount / CAKE_CANDLE_COUNT) * 0.45
                      : Math.max(0.32, 0.85 - blowProgress * 0.5),
        }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        style={{
          background:
            'radial-gradient(ellipse 56% 44% at 50% 62%, rgba(246, 178, 72, 0.28) 0%, rgba(192, 104, 38, 0.1) 46%, transparent 74%)',
        }}
      />

      {/* Transparent Live Starfield, Drifting Embers & Rising Sky Lantern Canvas */}
      <KathmanduSkyCanvas
        lanternReleased={step === 'lantern_released'}
        warmGlow={warmGlowActive}
      />

      {/* Compact icon-only sound mute/unmute toggle */}
      <SoundToggleButton />

      {/* Upper Night-Sky Poetic Narrative & Final Blessing Layer */}
      <header className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center px-5 pt-6 text-center sm:pt-8">
        <AnimatePresence mode="wait">
          {step === 'lantern_released' ? (
            <div
              key="final-blessing"
              className="mt-2 flex flex-col items-center sm:mt-5"
            >
              {/* Step 1: Celebratory "Happy Birthday Dear" entrance */}
              <motion.p
                initial={{ opacity: 0, y: 20, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 1.0, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif text-4xl font-bold tracking-wide text-[#fff7df] drop-shadow-[0_4px_28px_rgba(246,196,92,0.8)] sm:text-5xl"
              >
                Happy Birthday Dear
              </motion.p>

              {/* Step 2 (~1.4s later): Personal blessing text rises smoothly underneath */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.15, delay: 1.85, ease: [0.22, 1, 0.36, 1] }}
                className="mt-3 flex flex-col items-center"
              >
                <h1 className="max-w-xl font-serif text-xl font-medium italic leading-snug tracking-wide text-[#fff7e2]/95 drop-shadow-[0_4px_20px_rgba(0,0,0,0.75)] sm:text-3xl sm:leading-snug">
                  &ldquo;May your wish come true, and may your life get filled with uncounted
                  number of joys.&rdquo;
                </h1>
                <div
                  className="mt-3.5 flex w-40 items-center justify-center gap-3"
                  aria-hidden="true"
                >
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brass-200/75" />
                  <span className="h-2 w-2 rotate-45 bg-brass-200 shadow-[0_0_12px_rgba(245,226,184,0.95)]" />
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-brass-200/75" />
                </div>
              </motion.div>
            </div>
          ) : step === 'wish_interlude' ? null : (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: cakeExiting ? 0 : 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <p className="terrace-ceremony-heading">Twilight Terrace Ceremony</p>

              <h1 className="terrace-ceremony-prompt">
                {step === 'light_candles' &&
                  (remainingCandles === 0
                    ? 'Every candle is aglow…'
                    : matchLit
                      ? remainingCandles === CAKE_CANDLE_COUNT
                        ? 'Bring the glowing flame to each candle wick…'
                        : remainingCandles === 1
                          ? 'One last candle left to light…'
                          : `${remainingCandles} candles left to light…`
                      : 'Strike a match to light the candles')}
                {step === 'blow_candles' && 'Make your wish and blow!'}
                {(step === 'candles_smoke' || step === 'cake_exiting') &&
                  'Your secret wish rises on the quiet smoke...'}
                {step === 'lantern_unlit' &&
                  (matchLit
                    ? "Touch the flame to the lantern's base to light the wick…"
                    : 'Strike a match to ignite your sky lantern')}
                {step === 'lantern_burner' && 'A warm flame catches at the lantern’s base…'}
                {step === 'lantern_warming' && 'Warm golden air fills the silk panels…'}
              </h1>

              {step === 'blow_candles' && (
                <p className="terrace-ceremony-subtitle">
                  Close your eyes, make your birthday wish, and blow out all three flames.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Centered Poetic Sky-Wish Interlude + Interactive "Are you ready?" Confirmation */}
      {step === 'wish_interlude' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={
              interludeFading
                ? { opacity: 0, y: -14, scale: 0.98 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-w-2xl flex-col items-center"
          >
            <p className="font-serif text-3xl font-semibold italic leading-snug tracking-wide text-[#fff7e2] drop-shadow-[0_4px_28px_rgba(246,196,92,0.68)] sm:text-5xl">
              It&apos;s time to send your wish into the sky… ✨
            </p>
            <div
              className="mt-6 h-px w-40 bg-gradient-to-r from-transparent via-brass-200/80 to-transparent"
              aria-hidden="true"
            />

            {showReadyQuestion && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="mt-7 flex w-full max-w-xs flex-col items-center gap-5"
              >
                <p className="font-serif text-2xl font-medium tracking-wide text-brass-200 sm:text-3xl">
                  Are you ready?
                </p>
                <motion.button
                  type="button"
                  onClick={handleReadyForLantern}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.55, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ scale: 1.035 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-brass-200/80 bg-gradient-to-b from-brass-200 via-brass-400 to-brass-500 px-8 py-4 font-serif text-2xl font-bold tracking-wide text-twilight-950 shadow-[0_18px_46px_-10px_rgba(245,226,184,0.68)] transition hover:from-[#fff5d8] hover:via-brass-300 hover:to-brass-400 focus:outline-none focus:ring-2 focus:ring-brass-200"
                >
                  <span>Yes, I&apos;m Ready! ✨</span>
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        </div>
      )}

      {/* Middle & Lower Foreground Terrace Scene — morphs into Cloud-Nestled Portrait Finale on lantern release */}
      <section className="relative z-20 mt-auto flex w-full flex-col items-center px-4 pb-6 pt-2 sm:px-6 sm:pb-8">
        {step === 'lantern_released' ? (
          <CloudPortraitShowcase />
        ) : step === 'wish_interlude' ? null : (
          /* Table Stage Container holding Framed Portrait beside Active Centerpiece */
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex w-full max-w-4xl flex-col items-center"
          >
            <div className="relative z-20 flex w-full flex-row items-end justify-center gap-3 sm:gap-10">
              {/* Her Framed Birthday Portrait resting on the left of the terrace table */}
              <div className="mb-2 shrink-0 sm:mb-3">
                <FramedPortrait lighting={portraitLighting} />
              </div>

              {/* Active Centerpiece Slot: Lit/Blown Cake (fades & lowers smoothly) -> Unlit/Ignited Sky Lantern */}
              <div className="flex min-h-[215px] w-full max-w-[235px] items-end justify-center sm:min-h-[295px] sm:max-w-[330px]">
                {showingCake ? (
                  <motion.div
                    key="terrace-cake"
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={
                      cakeExiting
                        ? { opacity: 0, y: 24, scale: 0.96 }
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    transition={
                      cakeExiting
                        ? { duration: 1.15, ease: [0.22, 1, 0.36, 1] }
                        : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="w-full"
                  >
                    <BirthdayCakeSvg
                      blowProgress={blowProgress}
                      litCandles={litCandles}
                      extinguished={candlesExtinguished}
                      activeBlowing={activeBlowing}
                      highlightWicks={step === 'light_candles' && matchLit}
                      wickRefs={candleWickRefs}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="terrace-lantern"
                    initial={{ opacity: 0, y: 22, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="flex w-full items-end justify-center pb-2"
                  >
                    <SkyLanternSvg
                      state={lanternVisualState}
                      fuelCellRef={fuelCellRef}
                      highlightFuelCell={step === 'lantern_unlit' && matchLit}
                    />
                  </motion.div>
                )}
              </div>
            </div>

            {/* Foreground Warm Twilight Terrace Table Surface */}
            <div
              aria-hidden="true"
              className="relative -mt-6 h-12 w-full max-w-3xl rounded-t-[50%] border-t border-brass-300/35 shadow-[0_-10px_40px_rgba(0,0,0,0.65)]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(46, 30, 26, 0.94) 0%, rgba(22, 15, 19, 0.98) 58%, rgba(10, 8, 14, 0.98) 100%)',
              }}
            >
              {/* Warm candlelight / lantern sheen pooling across the table wood */}
              <motion.div
                className="mx-auto h-full w-3/4 rounded-t-[50%] blur-md"
                animate={{
                  opacity: warmGlowActive ? 0.55 : 0.14,
                }}
                transition={{ duration: 0.8 }}
                style={{
                  background:
                    'radial-gradient(ellipse 70% 80% at 50% 10%, rgba(246, 194, 96, 0.48), transparent 72%)',
                }}
              />
            </div>
          </motion.div>
        )}

        {/* Sequential Ceremony Controls Tray (no mode="wait" so infinite child animations can never block transitions) */}
        <div className="relative z-30 mt-4 w-full max-w-md">
          {/* SUB-STEP A: Shared MatchboxIgniter for Individual Birthday Candle Wicks */}
          {step === 'light_candles' && (
            <MatchboxIgniter
              key="matchbox-candles"
              targetRefs={candleWickRefs}
              dragBoundsRef={stageBoundsRef}
              onMatchLitChange={setMatchLit}
              onIgniteTarget={handleIgniteCandle}
              unlitPrompt="Swipe the match across the full friction strip to strike it"
              litPrompt={candleLitPrompt}
            />
          )}

          {/* SUB-STEP B: Blow Out the Candles (Mic + Press & Hold Fallback) */}
          {step === 'blow_candles' && (
            <motion.div
              key="controls-blow-candles"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-3 rounded-2xl border border-brass-400/25 bg-twilight-950/75 p-4 backdrop-blur-xl"
            >
                {/* Live Breath Progress Meter */}
                <div className="w-full">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium tracking-[0.18em] text-brass-200/80 uppercase">
                    <span>
                      {activeBlowing ? 'Blowing out the flames…' : 'Steady breath progress'}
                    </span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full border border-brass-400/20 bg-twilight-900/90">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-brass-300 to-[#fff4cf]"
                      style={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.08 }}
                    />
                  </div>
                </div>

                {/* Primary Mic Control */}
                <div className="w-full">
                  {mic.status === 'listening' ? (
                    <div className="flex items-center justify-between rounded-xl border border-brass-300/40 bg-twilight-900/80 px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <motion.span
                          className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.9)]"
                          animate={{
                            scale: [1, 1.15 + mic.breathLevel * 0.75, 1],
                            opacity: [0.75, 1, 0.75],
                          }}
                          transition={{ duration: 0.45, repeat: Infinity }}
                        />
                        <div className="text-left">
                          <p className="text-xs font-semibold tracking-wider text-brass-200 uppercase">
                            Microphone Listening
                          </p>
                          <p className="font-serif text-sm italic text-slate-300">
                            Blow steadily toward your mic…
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={mic.stopMic}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-medium tracking-wider text-slate-300 uppercase transition hover:border-brass-300/50 hover:text-brass-200"
                      >
                        Pause
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void mic.startMic()}
                      disabled={mic.status === 'requesting' || mic.status === 'calibrating'}
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-brass-300/45 bg-brass-500/20 px-5 py-3 text-xs font-semibold tracking-[0.18em] text-brass-200 uppercase transition hover:border-brass-200/75 hover:bg-brass-500/30 focus:outline-none focus:ring-2 focus:ring-brass-300/60 disabled:opacity-65"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4 text-brass-200"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="9" y="2" width="6" height="12" rx="3" />
                        <path d="M5 10a7 7 0 0 0 14 0" />
                        <line x1="12" y1="17" x2="12" y2="21" />
                        <line x1="8" y1="21" x2="16" y2="21" />
                      </svg>
                      <span>
                        {mic.status === 'requesting'
                          ? 'Requesting Microphone…'
                          : mic.status === 'calibrating'
                            ? 'Calibrating Room Quiet…'
                            : 'Use Microphone to Blow'}
                      </span>
                    </button>
                  )}

                  {mic.errorMessage && (
                    <p className="mt-1.5 text-center text-xs leading-relaxed text-amber-200/90">
                      {mic.errorMessage}
                    </p>
                  )}
                </div>

                {/* Always-Visible Press & Hold Fallback */}
                <motion.button
                  type="button"
                  onPointerDown={handleHoldStart}
                  onPointerUp={handleHoldEnd}
                  onPointerLeave={handleHoldEnd}
                  onPointerCancel={handleHoldEnd}
                  onKeyDown={(event) => {
                    if (event.key === ' ' || event.key === 'Enter') {
                      event.preventDefault();
                      handleHoldStart();
                    }
                  }}
                  onKeyUp={(event) => {
                    if (event.key === ' ' || event.key === 'Enter') {
                      event.preventDefault();
                      handleHoldEnd();
                    }
                  }}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full select-none rounded-xl border px-5 py-3 text-xs font-semibold tracking-[0.2em] uppercase transition focus:outline-none focus:ring-2 focus:ring-brass-300/70 ${isHolding
                      ? 'border-brass-200 bg-gradient-to-b from-brass-200 via-brass-400 to-brass-500 text-twilight-950 shadow-goldGlow'
                      : 'border-brass-300/45 bg-gradient-to-b from-brass-400/90 via-brass-500/90 to-brass-600/95 text-twilight-950 hover:from-brass-300 hover:via-brass-400 hover:to-brass-500'
                    }`}
                >
                  {isHolding ? 'Keep Holding… Blowing Candles' : 'Press & Hold to Blow'}
                </motion.button>
              </motion.div>
            )}

            {/* Brief Smoke Wisp Pause (0.0s - 1.8s) */}
            {step === 'candles_smoke' && (
              <motion.p
                key="controls-smoke"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-4 text-center font-serif text-lg italic text-brass-200/85"
              >
                Warm smoke drifts upward into the twilight…
              </motion.p>
            )}

            {/* SUB-STEP C: Shared MatchboxIgniter for Sky Lantern Fuel Cell */}
            {step === 'lantern_unlit' && (
              <MatchboxIgniter
                key="matchbox-lantern"
                targetRefs={lanternTargetRefs}
                dragBoundsRef={stageBoundsRef}
                onMatchLitChange={setMatchLit}
                onIgniteTarget={() => handleIgniteLantern()}
                unlitPrompt="Swipe a fresh match across the full side strip to light your sky lantern"
                litPrompt="Touch the glowing flame to the lantern's bottom fuel cell ↑"
              />
            )}

            {/* SUB-STEP D1: Two-Phase Lantern Warm-Up Before Lift-Off */}
            {(step === 'lantern_burner' || step === 'lantern_warming') && (
              <motion.p
                key={step}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="py-4 text-center font-serif text-lg italic text-amber-200"
              >
                {step === 'lantern_burner'
                  ? 'The fuel wick glows to life…'
                  : 'Warm crimson-gold radiance fills the silk… gently rising into the stars…'}
              </motion.p>
            )}

            {/* SUB-STEP D2: Lantern Floating High in the Sky */}
            {step === 'lantern_released' && (
              <motion.div
                key="controls-released"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.2, duration: 0.9 }}
                className="flex flex-col items-center gap-2 pt-2"
              >
                {syncNotice && (
                  <p className="text-center text-xs text-amber-200/80">{syncNotice}</p>
                )}
                <button
                  type="button"
                  onClick={onReplayFromSeals}
                  className="rounded-full border border-brass-300/30 bg-twilight-950/60 px-5 py-2 text-[11px] font-medium tracking-[0.2em] text-brass-200/80 uppercase backdrop-blur-md transition hover:border-brass-200/60 hover:text-brass-200"
                >
                  Relive the Ceremony
                </button>
              </motion.div>
            )}
        </div>
      </section>
    </div>
  );
}
