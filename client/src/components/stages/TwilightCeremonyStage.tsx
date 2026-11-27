import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMicBlow } from '../../hooks/useMicBlow';
import { ApiError, createWish, updateProgress } from '../../services/api';
import type { CandleBlowMethod } from '../../types/api';
import {
  isSoundMuted,
  playCandleExtinguishSound,
  playLanternIgniteChime,
  toggleSoundMuted,
} from '../../utils/soundEffects';
import { BirthdayCakeSvg } from '../visuals/BirthdayCakeSvg';
import { FramedPortrait, type PortraitLightingMode } from '../visuals/FramedPortrait';
import { KathmanduSkyCanvas } from '../visuals/KathmanduSkyCanvas';
import { SkyLanternSvg, type LanternVisualState } from '../visuals/SkyLanternSvg';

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
  | 'make_wish'
  | 'blow_candles'
  | 'candles_out'
  | 'lantern_unlit'
  | 'lantern_igniting'
  | 'lantern_released';

const HOLD_FILL_SECONDS = 1.8;
const DECAY_PER_SECOND = 0.24;
const SMOKE_PAUSE_MS = 2_100;
const IGNITION_BLOOM_MS = 1_050;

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
  const [step, setStep] = useState<CeremonyStep>('make_wish');
  const [skyImageFailed, setSkyImageFailed] = useState<boolean>(false);
  const [blowProgress, setBlowProgress] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [isMicBlowing, setIsMicBlowing] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const progressRef = useRef<number>(0);
  const extinguishedRef = useRef<boolean>(false);
  const isHoldingRef = useRef<boolean>(false);
  const isMicBlowingRef = useRef<boolean>(false);
  const decayRafRef = useRef<number | null>(null);
  const phaseTimerRef = useRef<number | null>(null);

  const clearPhaseTimer = useCallback((): void => {
    if (phaseTimerRef.current !== null) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPhaseTimer();
    };
  }, [clearPhaseTimer]);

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
      setStep('candles_out');

      playCandleExtinguishSound();
      void persistCandleProgress(method);

      clearPhaseTimer();
      phaseTimerRef.current = window.setTimeout(() => {
        setStep('lantern_unlit');
      }, SMOKE_PAUSE_MS);
    },
    [clearPhaseTimer, persistCandleProgress],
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

  function handleWishMade(): void {
    setSyncNotice(null);
    setStep('blow_candles');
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

  function handleIgniteLantern(): void {
    if (step !== 'lantern_unlit') {
      return;
    }

    setSyncNotice(null);
    setStep('lantern_igniting');
    playLanternIgniteChime();

    clearPhaseTimer();
    phaseTimerRef.current = window.setTimeout(() => {
      setStep('lantern_released');
      fireLanternReleaseSparkles();
      void persistLanternWish();
    }, IGNITION_BLOOM_MS);
  }

  function handleToggleSound(): void {
    setMuted(toggleSoundMuted());
  }

  const showingCake =
    step === 'make_wish' || step === 'blow_candles' || step === 'candles_out';
  const candlesExtinguished = step !== 'make_wish' && step !== 'blow_candles';
  const activeBlowing = step === 'blow_candles' && (isHolding || isMicBlowing);
  const progressPct = Math.round(blowProgress * 100);

  const lanternVisualState: LanternVisualState =
    step === 'lantern_released'
      ? 'lifting'
      : step === 'lantern_igniting'
        ? 'igniting'
        : 'unlit';

  const portraitLighting: PortraitLightingMode =
    step === 'make_wish' || step === 'blow_candles'
      ? 'candlelight'
      : step === 'lantern_igniting' || step === 'lantern_released'
        ? 'lantern'
        : 'moonlight';

  const warmGlowActive =
    step === 'make_wish' ||
    step === 'blow_candles' ||
    step === 'lantern_igniting' ||
    step === 'lantern_released';

  return (
    <div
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
            step === 'candles_out' || step === 'lantern_unlit'
              ? 0.18
              : step === 'lantern_igniting'
                ? 0.9
                : step === 'lantern_released'
                  ? 0.55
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

      {/* Corner Sound Mute/Unmute Toggle */}
      <div className="fixed right-4 top-4 z-40 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={handleToggleSound}
          aria-pressed={!muted}
          aria-label={muted ? 'Unmute ceremony sound effects' : 'Mute ceremony sound effects'}
          className="flex items-center gap-2 rounded-full border border-brass-400/30 bg-twilight-950/65 px-3.5 py-2 text-xs font-medium tracking-wider text-brass-200/90 backdrop-blur-md transition hover:border-brass-300/60 hover:bg-twilight-900/80 focus:outline-none focus:ring-2 focus:ring-brass-400/50"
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

      {/* Upper Night-Sky Poetic Narrative & Final Blessing Layer */}
      <header className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center px-5 pt-10 text-center sm:pt-12">
        <AnimatePresence mode="wait">
          {step === 'lantern_released' ? (
            <motion.div
              key="final-blessing"
              initial={{ opacity: 0, y: 26, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.4, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-16 flex flex-col items-center sm:mt-24"
            >
              <span className="text-[11px] font-medium tracking-[0.32em] text-brass-200/85 uppercase drop-shadow">
                Carried Into the Endless Night Sky
              </span>
              <h1 className="mt-4 max-w-2xl font-serif text-3xl font-semibold italic leading-snug tracking-wide text-[#fff7e2] drop-shadow-[0_4px_24px_rgba(246,196,92,0.55)] sm:text-5xl sm:leading-tight">
                &ldquo;May your wish come true, and may your life get filled with uncounted
                number of joys.&rdquo;
              </h1>
              <div
                className="mt-6 flex w-44 items-center justify-center gap-3"
                aria-hidden="true"
              >
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brass-200/75" />
                <span className="h-2 w-2 rotate-45 bg-brass-200 shadow-[0_0_12px_rgba(245,226,184,0.95)]" />
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-brass-200/75" />
              </div>
              <p className="mt-4 font-serif text-xl tracking-[0.16em] text-brass-200/90 uppercase">
                Happy Birthday
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <span className="text-[11px] font-medium tracking-[0.3em] text-brass-300/85 uppercase">
                {step === 'make_wish'
                  ? 'Twilight Terrace Ceremony · Step I'
                  : step === 'blow_candles' || step === 'candles_out'
                    ? 'Twilight Terrace Ceremony · Step II'
                    : 'Twilight Terrace Ceremony · Final Step'}
              </span>

              <h1 className="mt-2.5 max-w-2xl font-serif text-3xl font-semibold leading-snug tracking-wide text-brass-200 drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)] sm:text-4xl">
                {step === 'make_wish' &&
                  'Close your eyes, take a deep breath, and make your birthday wish...'}
                {step === 'blow_candles' && 'Now gently blow out all five candles'}
                {step === 'candles_out' && 'Your secret wish rises on the quiet smoke...'}
                {step === 'lantern_unlit' && 'Carry your wish into the starry night'}
                {step === 'lantern_igniting' && 'The lantern catches the warm twilight breeze...'}
              </h1>

              {step === 'make_wish' && (
                <motion.div
                  aria-hidden="true"
                  className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-transparent via-brass-200/80 to-transparent"
                  animate={{ opacity: [0.35, 1, 0.35], scaleX: [0.85, 1.15, 0.85] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Middle & Lower Foreground Terrace Scene: Portrait + Centerpiece + Terrace Table */}
      <section className="relative z-20 mt-auto flex w-full flex-col items-center px-4 pb-8 pt-4 sm:px-6 sm:pb-10">
        {/* Table Stage Container holding Framed Portrait beside Active Centerpiece */}
        <div className="relative flex w-full max-w-4xl flex-col items-center">
          <div className="relative z-20 flex w-full flex-col items-center justify-center gap-4 sm:flex-row sm:items-end sm:gap-10">
            {/* Her Framed Birthday Portrait resting on the left of the terrace table */}
            <div className="order-2 sm:order-1 sm:mb-3">
              <FramedPortrait lighting={portraitLighting} />
            </div>

            {/* Active Centerpiece Slot: Lit/Blown Cake -> Smooth Exit -> Unlit/Ignited Sky Lantern */}
            <div className="order-1 flex min-h-[290px] w-full max-w-[340px] items-end justify-center sm:order-2 sm:min-h-[325px] sm:max-w-[360px]">
              <AnimatePresence mode="wait">
                {showingCake ? (
                  <motion.div
                    key="terrace-cake"
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -48, scale: 0.92 }}
                    transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full"
                  >
                    <BirthdayCakeSvg
                      blowProgress={blowProgress}
                      extinguished={candlesExtinguished}
                      activeBlowing={activeBlowing}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="terrace-lantern"
                    initial={{ opacity: 0, x: 40, scale: 0.92 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    className="flex w-full items-end justify-center pb-2"
                  >
                    <SkyLanternSvg state={lanternVisualState} />
                  </motion.div>
                )}
              </AnimatePresence>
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
        </div>

        {/* Sequential Ceremony Controls Tray */}
        <div className="relative z-30 mt-5 w-full max-w-md">
          <AnimatePresence mode="wait">
            {/* SUB-STEP A: Make a Wish First (Blowing Strictly Locked) */}
            {step === 'make_wish' && (
              <motion.div
                key="controls-make-wish"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4 }}
                className="relative flex flex-col items-center"
              >
                {/* Soft pulsing golden aura behind the wish confirmation button */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-3xl bg-brass-300/20 blur-xl"
                  animate={{ opacity: [0.35, 0.78, 0.35], scale: [0.96, 1.04, 0.96] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                />

                <motion.button
                  type="button"
                  onClick={handleWishMade}
                  whileHover={{ scale: 1.025 }}
                  whileTap={{ scale: 0.98 }}
                  className="relative inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-brass-200/75 bg-gradient-to-b from-brass-200 via-brass-400 to-brass-500 px-7 py-4 font-serif text-2xl font-bold tracking-wide text-twilight-950 shadow-[0_16px_44px_-10px_rgba(245,226,184,0.62)] transition hover:from-[#fff5d8] hover:via-brass-300 hover:to-brass-400 focus:outline-none focus:ring-2 focus:ring-brass-200"
                >
                  <span>I&apos;ve Made My Wish ✨</span>
                </motion.button>
                <p className="mt-2.5 text-center font-serif text-sm italic text-brass-200/80">
                  Take all the time you need—the candles will wait for you.
                </p>
              </motion.div>
            )}

            {/* SUB-STEP B: Blow Out the Candles (Mic + Press & Hold Fallback) */}
            {step === 'blow_candles' && (
              <motion.div
                key="controls-blow-candles"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center gap-3.5 rounded-2xl border border-brass-400/25 bg-twilight-950/70 p-4 backdrop-blur-xl"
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

            {/* Brief Smoke Wisp Pause before Cake Exits */}
            {step === 'candles_out' && (
              <motion.p
                key="controls-smoke"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-4 text-center font-serif text-lg italic text-brass-200/85"
              >
                Preparing your sky lantern on the terrace…
              </motion.p>
            )}

            {/* SUB-STEP C: Unlit Lantern Enters -> "Ignite the Lantern 🔥" */}
            {step === 'lantern_unlit' && (
              <motion.div
                key="controls-ignite"
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45 }}
                className="relative flex flex-col items-center"
              >
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-3xl bg-amber-400/25 blur-xl"
                  animate={{ opacity: [0.4, 0.85, 0.4], scale: [0.96, 1.06, 0.96] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.button
                  type="button"
                  onClick={handleIgniteLantern}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="relative inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 px-7 py-4 font-serif text-2xl font-bold tracking-wide text-twilight-950 shadow-[0_18px_46px_-10px_rgba(248,176,66,0.68)] transition hover:from-[#fff4cc] hover:via-amber-300 hover:to-orange-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
                >
                  <span>Ignite the Lantern 🔥</span>
                </motion.button>
                <p className="mt-2.5 text-center font-serif text-sm italic text-brass-200/80">
                  Light the saffron flame and release your wish into the night sky.
                </p>
              </motion.div>
            )}

            {/* SUB-STEP D1: Lantern Illuminating Before Lift-Off */}
            {step === 'lantern_igniting' && (
              <motion.p
                key="controls-igniting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-4 text-center font-serif text-lg italic text-amber-200"
              >
                Warm saffron light fills the lantern… lifting into the stars…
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
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
