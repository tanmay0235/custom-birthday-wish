import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMicBlow } from '../../hooks/useMicBlow';
import { ApiError, createWish, updateProgress } from '../../services/api';
import type { CandleBlowMethod } from '../../types/api';
import { ambientMusic } from '../../utils/ambientMusic';
import {
  playCandleExtinguishSound,
  playLanternIgniteChime,
  playSingleCandleIgniteSound,
} from '../../utils/soundEffects';
import { MatchboxIgniter } from '../shared/MatchboxIgniter';
import { SoundToggleButton } from '../ui/SoundToggleButton';
import { BirthdayCakeSvg, CAKE_CANDLE_COUNT } from '../visuals/BirthdayCakeSvg';
import { CeramicFlowerStand, MiniDiscoProjector } from '../visuals/CampTableProps';
import { CloudPortraitShowcase } from '../visuals/CloudPortraitShowcase';
import { FlowerRangoliSvg } from '../visuals/FlowerRangoliSvg';
import { FramedPortrait, type PortraitLightingMode } from '../visuals/FramedPortrait';
import { KathmanduSkyCanvas } from '../visuals/KathmanduSkyCanvas';
import { MountainBonfireBackdrop } from '../visuals/MountainBonfireBackdrop';
import { SkyLanternSvg, type LanternVisualState } from '../visuals/SkyLanternSvg';
import { StarlitCampBackdrop } from '../visuals/StarlitCampBackdrop';
import './TwilightCeremonyStage.css';

export type CeremonyStep =
  | 'light_candles'
  | 'blow_candles'
  | 'candles_smoke'
  | 'cake_exiting'
  | 'wish_interlude'
  | 'lantern_unlit'
  | 'lantern_fuse'
  | 'lantern_blooming'
  | 'lantern_released';

export interface TwilightCeremonyStageProps {
  readonly sessionToken: string;
  readonly onReplayFromSeals: () => void;
}

/** Progressive 4-beat Stage 3 entrance:
 * 1 (0.0s - 1.2s): Starlit mountain camp appears (no text, no cake)
 * 2 (1.2s - 2.4s): "Burning Candle Under the Sky Ceremony" cursive heading unveils
 * 3 (2.4s - 3.8s): Artisan floral buttercream cake & thali rise onto the wooden camp table
 * 4 (3.8s+):       "Strike a match to light the candles" prompt & MatchboxIgniter slide in
 */
type CampIntroBeat = 1 | 2 | 3 | 4;

const INTRO_BEAT_2_MS = 1_200;
const INTRO_BEAT_3_MS = 2_400;
const INTRO_BEAT_4_MS = 3_800;

const HOLD_FILL_SECONDS = 1.8;
const DECAY_PER_SECOND = 0.24;
const SMOKE_HOLD_MS = 1_500; // 0.0s -> 1.5s: rising smoke wisps + cheerful celebratory music begins
const CAMERA_PAN_EXIT_MS = 1_400; // 1.5s -> 2.9s: camp table, thali & tent pan downward (100vh) as starry sky opens
const WISH_AUTO_REVEAL_DELAY_MS = 2_500; // Hold centered "Close your eyes and make a wish" for 2.5s before docking to top
const FUSE_BURN_DURATION_MS = 1_800; // ~1.8s glowing spark burning steadily upward along the hanging fuse-tail
const LOTUS_BLOOM_DURATION_MS = 1_750; // ~1.75s petals blooming open & center golden flame illuminating before lift-off

interface ProjectedBokehPool {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly tint: 'gold' | 'magenta' | 'cyan';
  readonly dx: number;
  readonly dy: number;
  readonly durationSec: number;
  readonly delaySec: number;
}

interface ScatteredTablePetal {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly rotate: number;
  readonly scale: number;
  readonly fill: string;
  readonly highlight: string;
}

// 22 organically strewn marigold, saffron, deep rose, and white jasmine petals across the wooden tabletop
const SCATTERED_TABLE_PETALS: readonly ScatteredTablePetal[] = [
  // Left outer edge near ceramic flower stand & bronze photo frame
  { id: 1, x: 54, y: 24, rotate: -26, scale: 0.95, fill: '#f97316', highlight: '#fdba74' },
  { id: 2, x: 82, y: 36, rotate: 18, scale: 0.85, fill: '#f43f5e', highlight: '#fda4af' },
  { id: 3, x: 112, y: 18, rotate: -12, scale: 0.78, fill: '#fffdf7', highlight: '#ffffff' },
  { id: 4, x: 138, y: 38, rotate: 34, scale: 0.92, fill: '#facc15', highlight: '#fef08a' },
  { id: 5, x: 168, y: 24, rotate: -38, scale: 0.86, fill: '#e11d48', highlight: '#fb7185' },
  { id: 6, x: 192, y: 40, rotate: 14, scale: 0.76, fill: '#fffaf0', highlight: '#ffffff' },
  // Left flank around the thali platter
  { id: 7, x: 224, y: 20, rotate: -22, scale: 0.96, fill: '#ea580c', highlight: '#fb923c' },
  { id: 8, x: 248, y: 36, rotate: 28, scale: 0.88, fill: '#facc15', highlight: '#fef08a' },
  { id: 9, x: 274, y: 42, rotate: -16, scale: 0.82, fill: '#f43f5e', highlight: '#fda4af' },
  { id: 10, x: 302, y: 38, rotate: 12, scale: 0.72, fill: '#fffdf7', highlight: '#ffffff' },
  // Center front toward the cone-trimmed edge
  { id: 11, x: 342, y: 41, rotate: -28, scale: 0.8, fill: '#f97316', highlight: '#fdba74' },
  { id: 12, x: 416, y: 40, rotate: 22, scale: 0.82, fill: '#facc15', highlight: '#fef08a' },
  // Right flank around the thali platter
  { id: 13, x: 456, y: 37, rotate: -18, scale: 0.86, fill: '#e11d48', highlight: '#fb7185' },
  { id: 14, x: 484, y: 22, rotate: 30, scale: 0.92, fill: '#f97316', highlight: '#fdba74' },
  { id: 15, x: 510, y: 39, rotate: -14, scale: 0.78, fill: '#fffdf7', highlight: '#ffffff' },
  { id: 16, x: 536, y: 26, rotate: 24, scale: 0.94, fill: '#facc15', highlight: '#fef08a' },
  // Right outer edge near mini disco dome & symmetrical flower stand
  { id: 17, x: 568, y: 40, rotate: -32, scale: 0.85, fill: '#f43f5e', highlight: '#fda4af' },
  { id: 18, x: 598, y: 20, rotate: 16, scale: 0.88, fill: '#ea580c', highlight: '#fb923c' },
  { id: 19, x: 626, y: 37, rotate: -24, scale: 0.75, fill: '#fffaf0', highlight: '#ffffff' },
  { id: 20, x: 656, y: 24, rotate: 28, scale: 0.9, fill: '#facc15', highlight: '#fef08a' },
  { id: 21, x: 686, y: 38, rotate: -16, scale: 0.86, fill: '#e11d48', highlight: '#fb7185' },
  { id: 22, x: 712, y: 26, rotate: 20, scale: 0.82, fill: '#f97316', highlight: '#fdba74' },
];

// Soft, diffused radial-gradient ambient bokeh pools projected by the faceted glass dome across the wood
const PROJECTED_BOKEH_POOLS: readonly ProjectedBokehPool[] = [
  { id: 1, leftPct: 14, topPct: -10, widthPx: 92, heightPx: 38, tint: 'magenta', dx: 48, dy: 6, durationSec: 9.4, delaySec: -0.8 },
  { id: 2, leftPct: 32, topPct: 12, widthPx: 104, heightPx: 42, tint: 'gold', dx: -38, dy: -6, durationSec: 8.6, delaySec: -3.2 },
  { id: 3, leftPct: 52, topPct: -8, widthPx: 98, heightPx: 40, tint: 'cyan', dx: 44, dy: 8, durationSec: 10.2, delaySec: -1.9 },
  { id: 4, leftPct: 68, topPct: 14, widthPx: 110, heightPx: 44, tint: 'magenta', dx: -46, dy: -8, durationSec: 9.0, delaySec: -4.6 },
  { id: 5, leftPct: 78, topPct: -6, widthPx: 88, heightPx: 36, tint: 'gold', dx: -36, dy: 6, durationSec: 8.2, delaySec: -2.4 },
];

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
 * Unified Stages 3 & 4 Mountain Camp & Blooming Lotus Sky Ceremony:
 * - Stage 3: Starlit mountain camp with glowing tent, jugnu fireflies, rustic table,
 *   brass thali with flower rangoli & lit deepam, floral cake, backlit framed portrait,
 *   and mini disco projector. Full-strip matchbox strike lights each candle individually;
 *   microphone breath (or Press & Hold) blows them out and persists PATCH /api/progress.
 * - Transition: Camp scenery & table pan smoothly downward (100vh) as the starry sky opens.
 * - Stage 4: Centered "Close your eyes and make a wish" docks to the top header over a
 *   4-campfire mountain clearing; striking the match ignites the lotus lantern's fuse-tail,
 *   blooms the layered petals open to reveal the inner flame, lifts the lotus into the
 *   fireworks sky canvas, persists POST /api/wishes, and unveils the cloud-framed finale.
 */
export function TwilightCeremonyStage({
  sessionToken,
  onReplayFromSeals,
}: TwilightCeremonyStageProps) {
  const [step, setStep] = useState<CeremonyStep>('light_candles');
  const [introBeat, setIntroBeat] = useState<CampIntroBeat>(1);
  const [litCandles, setLitCandles] = useState<readonly boolean[]>(() =>
    Array.from({ length: CAKE_CANDLE_COUNT }, () => false),
  );
  const [matchLit, setMatchLit] = useState<boolean>(false);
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
    const beat2Timer = window.setTimeout(() => setIntroBeat(2), INTRO_BEAT_2_MS);
    const beat3Timer = window.setTimeout(() => setIntroBeat(3), INTRO_BEAT_3_MS);
    const beat4Timer = window.setTimeout(() => setIntroBeat(4), INTRO_BEAT_4_MS);

    return () => {
      window.clearTimeout(beat2Timer);
      window.clearTimeout(beat3Timer);
      window.clearTimeout(beat4Timer);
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
      playCandleExtinguishSound();
      ambientMusic.startCelebrationMusic();
      void persistCandleProgress(method);

      clearPhaseTimers();

      // 1.5s – 2.9s: Upward sky camera pan — camp table, thali & tent slide downward (100vh) out of view
      schedulePhaseTimer(() => {
        setStep('cake_exiting');
      }, SMOKE_HOLD_MS);

      // 2.9s: Starry sky settles, fading in centered "Close your eyes and make a wish"
      schedulePhaseTimer(() => {
        setStep('wish_interlude');
      }, SMOKE_HOLD_MS + CAMERA_PAN_EXIT_MS);

      // 5.4s (after 2.5s hold): Smoothly dock wish heading to top header & reveal lotus lantern + matchbox
      schedulePhaseTimer(() => {
        setStep('lantern_unlit');
      }, SMOKE_HOLD_MS + CAMERA_PAN_EXIT_MS + WISH_AUTO_REVEAL_DELAY_MS);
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

  function handleIgniteLantern(): void {
    if (step !== 'lantern_unlit') {
      return;
    }

    setSyncNotice(null);
    setMatchLit(false);

    // Phase 1 (0.0s - 1.8s): Bottom fuse-tail tip ignites and glowing ember spark burns steadily upward to lotus brim
    setStep('lantern_fuse');
    playSingleCandleIgniteSound(2, 3);

    clearPhaseTimers();

    // Phase 2 (1.8s - 3.55s): Ember reaches lotus brim -> layered petals bloom open & golden inner flame ignites
    schedulePhaseTimer(() => {
      setStep('lantern_blooming');
      playLanternIgniteChime();
    }, FUSE_BURN_DURATION_MS);

    // Phase 3 (3.55s+): Intensify music and lift the open glowing lotus gracefully into the starry sky
    schedulePhaseTimer(() => {
      setStep('lantern_released');
      ambientMusic.intensifyCelebrationMusic();
      fireLanternReleaseSparkles();
      void persistLanternWish();
    }, FUSE_BURN_DURATION_MS + LOTUS_BLOOM_DURATION_MS);
  }

  const showingCake =
    step === 'light_candles' ||
    step === 'blow_candles' ||
    step === 'candles_smoke' ||
    step === 'cake_exiting';
  const isStage4Clearing = !showingCake;
  const cakeExiting = step === 'cake_exiting';
  const litCandleCount = litCandles.filter(Boolean).length;
  const anyCandleLit = litCandleCount > 0;
  const candlesExtinguished =
    step === 'candles_smoke' ||
    step === 'cake_exiting' ||
    step === 'wish_interlude' ||
    step === 'lantern_unlit' ||
    step === 'lantern_fuse' ||
    step === 'lantern_blooming' ||
    step === 'lantern_released';
  const activeBlowing = step === 'blow_candles' && (isHolding || isMicBlowing);
  const progressPct = Math.round(blowProgress * 100);

  const lanternVisualState: LanternVisualState =
    step === 'lantern_released'
      ? 'lifting'
      : step === 'lantern_blooming'
        ? 'blooming'
        : step === 'lantern_fuse'
          ? 'fuse_burning'
          : 'closed';

  const portraitLighting: PortraitLightingMode =
    step === 'blow_candles' || (step === 'light_candles' && (matchLit || anyCandleLit))
      ? 'candlelight'
      : step === 'lantern_fuse' ||
          step === 'lantern_blooming' ||
          step === 'lantern_released' ||
          (step === 'lantern_unlit' && matchLit)
        ? 'lantern'
        : 'moonlight';

  const warmGlowActive =
    (step === 'light_candles' && (matchLit || anyCandleLit)) ||
    step === 'blow_candles' ||
    (step === 'lantern_unlit' && matchLit) ||
    step === 'lantern_fuse' ||
    step === 'lantern_blooming' ||
    step === 'lantern_released';

  const remainingCandles = Math.max(0, CAKE_CANDLE_COUNT - litCandleCount);
  const candleLitPrompt =
    remainingCandles === CAKE_CANDLE_COUNT
      ? 'The match is lit! Touch the flame to each candle wick ↑'
      : remainingCandles === 1
        ? 'Almost there — light the final candle wick ↑'
        : `${remainingCandles} candles left — guide the flame across the wicks ↑`;

  // Progressive tabletop radial light pool brightening with every individual candle lit
  const tabletopGlowOpacity =
    step === 'lantern_blooming' || step === 'lantern_released'
      ? 0.82
      : step === 'lantern_fuse'
        ? 0.42
        : step === 'blow_candles'
          ? Math.max(0.24, 0.84 - blowProgress * 0.5)
          : step === 'light_candles'
            ? litCandleCount > 0
              ? 0.28 + (litCandleCount / CAKE_CANDLE_COUNT) * 0.56
              : matchLit
                ? 0.26
                : 0.12
            : 0.12;

  return (
    <div
      ref={stageBoundsRef}
      className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #070a1d 0%, #111234 38%, #251b45 70%, #1b141a 100%)',
      }}
    >
      {/* Stage 3 -> Stage 4 Upward Sky Camera Pan: MountainBonfireBackdrop emerges underneath as StarlitCampBackdrop pans downward */}
      {(isStage4Clearing || cakeExiting) && (
        <MountainBonfireBackdrop key="stage4-bonfire-clearing" />
      )}
      {showingCake && (
        <StarlitCampBackdrop
          key="stage3-starlit-camp"
          panningDown={cakeExiting}
        />
      )}

      {/* Reactive warm camp candlelight / lotus lantern glow pool */}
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
              ? 0.16
              : step === 'lantern_fuse'
                ? 0.44
                : step === 'lantern_blooming'
                  ? 0.92
                  : step === 'lantern_released'
                    ? 0.54
                    : step === 'light_candles'
                      ? 0.34 + (litCandleCount / CAKE_CANDLE_COUNT) * 0.46
                      : Math.max(0.32, 0.85 - blowProgress * 0.5),
        }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        style={{
          background:
            'radial-gradient(ellipse 56% 44% at 50% 62%, rgba(246, 178, 72, 0.28) 0%, rgba(192, 104, 38, 0.1) 46%, transparent 74%)',
        }}
      />

      {/* Transparent Live Starfield, Drifting Embers, Fireworks & Rising Chinese Sky Lantern Canvas */}
      <KathmanduSkyCanvas
        lanternReleased={step === 'lantern_released'}
        warmGlow={warmGlowActive}
        hideHorizonMountains
      />

      {/* Compact icon-only sound mute/unmute toggle */}
      <SoundToggleButton />

      {/* Upper Night-Sky Heading & Prompt Layer (Beat 2 unveils heading, Beat 4 unveils action prompt) */}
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
          ) : isStage4Clearing ? (
            /* Stage 4: Centered "Close your eyes and make a wish" docks smoothly to top after 2.5s */
            <div
              key="stage4-wish-header"
              className="flex min-h-[6rem] flex-col items-center"
            >
              <motion.div
                initial={{ opacity: 0, y: '34vh', scale: 1.18 }}
                animate={
                  step === 'wish_interlude'
                    ? { opacity: 1, y: '32vh', scale: 1.18 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className="terrace-ceremony-heading-wrap"
              >
                <p className="terrace-ceremony-heading">
                  Close your eyes and make a wish
                </p>
                {step !== 'wish_interlude' && (
                  <motion.div
                    initial={{ opacity: 0, scaleX: 0.4 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    transition={{ duration: 0.55, delay: 0.25 }}
                    className="terrace-ceremony-divider"
                    aria-hidden="true"
                  >
                    <span className="terrace-ceremony-divider-line" />
                    <span className="terrace-ceremony-divider-diamond" />
                    <span className="terrace-ceremony-divider-line terrace-ceremony-divider-line--right" />
                  </motion.div>
                )}
              </motion.div>

              {step !== 'wish_interlude' && (
                <motion.div
                  key={`${step}-${matchLit}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="stage4-prompt-stack"
                >
                  <h1 className="terrace-ceremony-prompt">
                    {step === 'lantern_unlit' && "Let's send the wish into the sky"}
                    {step === 'lantern_fuse' && 'The glowing spark climbs the lotus fuse…'}
                    {step === 'lantern_blooming' && 'The lotus blooms open with golden light…'}
                  </h1>
                  {step === 'lantern_unlit' && (
                    <p className="stage4-prompt-subline">
                      {matchLit
                        ? 'Touch the flame to the bottom tip of the hanging tail ↑'
                        : 'Light the lamp'}
                    </p>
                  )}
                </motion.div>
              )}
            </div>
          ) : (
            <div
              key="camp-ceremony-header"
              className="flex min-h-[5.5rem] flex-col items-center"
            >
              {/* Beat 2 (1.2s+): Bold decorative cursive heading with generous breathing room & muted-gold divider */}
              {introBeat >= 2 && (
                <motion.div
                  key="heading-stage3"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: cakeExiting ? 0 : 1, y: cakeExiting ? -20 : 0 }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="terrace-ceremony-heading-wrap"
                >
                  <p className="terrace-ceremony-heading">
                    Burning Candle Under the Sky Ceremony
                  </p>
                  <div className="terrace-ceremony-divider" aria-hidden="true">
                    <span className="terrace-ceremony-divider-line" />
                    <span className="terrace-ceremony-divider-diamond" />
                    <span className="terrace-ceremony-divider-line terrace-ceremony-divider-line--right" />
                  </div>
                </motion.div>
              )}

              {/* Beat 4 (3.8s+): Action prompt slightly smaller than main cursive title */}
              {introBeat >= 4 && (
                <motion.h1
                  key={`${step}-${remainingCandles}-${matchLit}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: cakeExiting ? 0 : 1, y: cakeExiting ? -14 : 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="terrace-ceremony-prompt"
                >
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
                  {step === 'blow_candles' && 'All candles are lit — blow them out!'}
                  {(step === 'candles_smoke' || step === 'cake_exiting') &&
                    'Gentle smoke curls softly into the starlit air…'}
                </motion.h1>
              )}
            </div>
          )}
        </AnimatePresence>
      </header>

      {/* Middle & Lower Foreground Scene: Stage 3 Camp Table -> Stage 4 Open Clearing Lantern -> Cloud Portrait Finale */}
      <section className="relative z-20 mt-auto flex w-full flex-col items-center px-4 pb-6 pt-2 sm:px-6 sm:pb-8">
        {step === 'lantern_released' ? (
          <CloudPortraitShowcase />
        ) : step === 'wish_interlude' ? null : !showingCake ? (
          /* Stage 4 Beat 2 & 3: Traditional Chinese Sky Lantern centered cleanly above the open bonfire clearing */
          <motion.div
            key="clearing-lantern-centerpiece"
            initial={{ opacity: 0, y: 22, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-[250px] w-full max-w-[260px] items-center justify-center pb-2 sm:min-h-[320px] sm:max-w-[300px]"
          >
            <SkyLanternSvg
              state={lanternVisualState}
              fuelCellRef={fuelCellRef}
              highlightFuelCell={step === 'lantern_unlit' && matchLit}
            />
          </motion.div>
        ) : introBeat >= 3 ? (
          /* Stage 3 Camp Table — glides smoothly downward (y: 100vh, 1.4s) during upward sky camera pan */
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={
              cakeExiting
                ? { opacity: 0.15, y: '100vh', scale: 0.98 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={
              cakeExiting
                ? { duration: 1.4, ease: 'easeInOut' }
                : { duration: 0.95, ease: [0.22, 1, 0.36, 1] }
            }
            className="relative flex w-full max-w-4xl flex-col items-center"
          >
            <div className="camp-tabletop-stage">
              {/* Left Table Wing: Matching Ceramic Flower Stand (outer edge) + Antique Bronze Photo Frame */}
              <div className="camp-tabletop-wing camp-tabletop-wing--left">
                <CeramicFlowerStand mirrored className="camp-tabletop-outer-vase" />
                <FramedPortrait lighting={portraitLighting} />
              </div>

              {/* Shared Centerpiece Container: Brass-and-Cream Thali Platter + Flower Rangoli + Cake Stand */}
              <div className="camp-tabletop-cake-slot">
                <motion.div
                  key="terrace-cake"
                  initial={{ opacity: 0, y: 28, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  className="camp-cake-rangoli-centerpiece"
                >
                  {/* Back Layer (z-1): Foreshortened Brass-and-Cream Thali, Flower Rangoli & 4 Rear Deepam */}
                  <div className="camp-flower-rangoli-wrap camp-flower-rangoli-wrap--back" aria-hidden="true">
                    <FlowerRangoliSvg layer="back" />
                  </div>

                  {/* Center Layer (z-2): Artisan Floral Buttercream Cake seated firmly inside the thali */}
                  <div className="camp-cake-foreground">
                    <BirthdayCakeSvg
                      blowProgress={blowProgress}
                      litCandles={litCandles}
                      extinguished={candlesExtinguished}
                      activeBlowing={activeBlowing}
                      highlightWicks={step === 'light_candles' && matchLit}
                      wickRefs={candleWickRefs}
                    />
                  </div>

                  {/* Front Layer (z-3): 4 Front Deepam framing the cake stand pedestal base */}
                  <div className="camp-flower-rangoli-wrap camp-flower-rangoli-wrap--front" aria-hidden="true">
                    <FlowerRangoliSvg layer="front" />
                  </div>
                </motion.div>
              </div>

              {/* Right Table Wing: Actively Glowing Mini Disco Dome + Symmetrical Ceramic Flower Stand (outer edge) */}
              <div className="camp-tabletop-wing camp-tabletop-wing--right">
                <MiniDiscoProjector />
                <CeramicFlowerStand className="camp-tabletop-outer-vase" />
              </div>
            </div>

            {/* Rustic Wooden Camp Table with Woven Linen Runner, Projected Diffused Bokeh Pools & Scattered Petals */}
            <div aria-hidden="true" className="camp-wooden-table">
              <div className="camp-linen-runner" />
              <div className="camp-projected-light-layer">
                {PROJECTED_BOKEH_POOLS.map((pool) => {
                  const style = {
                    left: `${pool.leftPct}%`,
                    top: `${pool.topPct}%`,
                    width: `${pool.widthPx}px`,
                    height: `${pool.heightPx}px`,
                    '--pb-dx': `${pool.dx}px`,
                    '--pb-dy': `${pool.dy}px`,
                    '--pb-dur': `${pool.durationSec}s`,
                    '--pb-delay': `${pool.delaySec}s`,
                  } as CSSProperties;

                  return (
                    <span
                      key={pool.id}
                      className={`camp-projected-bokeh camp-projected-bokeh--${pool.tint}`}
                      style={style}
                    />
                  );
                })}
              </div>
              <div
                className="camp-table-light-pool"
                style={{ opacity: tabletopGlowOpacity }}
              />
              <svg
                viewBox="0 0 760 66"
                preserveAspectRatio="none"
                className="camp-table-petals-svg"
              >
                {/* 22 organically strewn marigold, saffron, deep rose & white jasmine petals with faint contact shadows */}
                {SCATTERED_TABLE_PETALS.map((petal) => (
                  <g
                    key={petal.id}
                    transform={`translate(${petal.x} ${petal.y}) rotate(${petal.rotate}) scale(${petal.scale} ${(petal.scale * 0.65).toFixed(3)})`}
                  >
                    <ellipse cx="1" cy="2.6" rx="7.2" ry="3.2" fill="rgba(8, 4, 2, 0.36)" />
                    <path
                      d="M -7.5 0 C -4.6 -4.8, 3.8 -5.2, 8 -0.4 C 4.6 4, -4.2 4.3, -7.5 0 Z"
                      fill={petal.fill}
                      fillOpacity="0.9"
                    />
                    <path
                      d="M -4.2 -1 C -1.4 -2.8, 2.2 -2.6, 4.4 -0.4"
                      fill="none"
                      stroke={petal.highlight}
                      strokeOpacity="0.6"
                      strokeWidth="0.8"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </svg>

              {/* Repeating Cone / Pointed Lotus-Petal Floral Border Along Front Table Edge */}
              <svg
                className="camp-table-front-border-svg"
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id="camp-table-cone-floral"
                    width="36"
                    height="20"
                    patternUnits="userSpaceOnUse"
                  >
                    {/* Subtle antique-gold top trim thread */}
                    <line
                      x1="0"
                      y1="2.5"
                      x2="36"
                      y2="2.5"
                      stroke="#d4af6a"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    {/* Small green leaf tips framing each pointed floral cone */}
                    <path d="M 0 3 L 4 11 L 8 3 Z" fill="#2f6f3e" fillOpacity="0.85" />
                    <path d="M 28 3 L 32 11 L 36 3 Z" fill="#2f6f3e" fillOpacity="0.85" />
                    {/* Outer marigold-orange pointed lotus cone */}
                    <path
                      d="M 5 3 Q 11 12 18 19 Q 25 12 31 3 Z"
                      fill="#ea580c"
                      stroke="#fde047"
                      strokeOpacity="0.45"
                      strokeWidth="0.6"
                    />
                    {/* Mid saffron-yellow inner pointed petal */}
                    <path
                      d="M 9 3 Q 13.5 10.5 18 16 Q 22.5 10.5 27 3 Z"
                      fill="#facc15"
                    />
                    {/* Inner deep rose lotus cone */}
                    <path
                      d="M 13 3 Q 15.5 8.5 18 12.2 Q 20.5 8.5 23 3 Z"
                      fill="#e11d48"
                    />
                    {/* Warm cream jasmine pearl beads along rim & cone tip */}
                    <circle cx="18" cy="6.2" r="1.7" fill="#fffdf7" />
                    <circle cx="18" cy="18.2" r="1.4" fill="#fff7e6" />
                    <circle cx="4" cy="4.2" r="1.2" fill="#fff7e6" />
                    <circle cx="32" cy="4.2" r="1.2" fill="#fff7e6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#camp-table-cone-floral)" />
              </svg>
            </div>
          </motion.div>
        ) : null}

        {/* Sequential Ceremony Controls Tray — Beat 4 (3.8s+) slides MatchboxIgniter upward from bottom edge */}
        <div className="relative z-30 mt-4 w-full max-w-md">
          {/* SUB-STEP A: Shared MatchboxIgniter for Individual Birthday Candle Wicks */}
          {step === 'light_candles' && introBeat >= 4 && (
            <motion.div
              key="matchbox-candles-slide"
              initial={{ opacity: 0, y: 44 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            >
              <MatchboxIgniter
                key="matchbox-candles"
                targetRefs={candleWickRefs}
                dragBoundsRef={stageBoundsRef}
                onMatchLitChange={setMatchLit}
                onIgniteTarget={handleIgniteCandle}
                unlitPrompt="Swipe the match across the full friction strip to strike it"
                litPrompt={candleLitPrompt}
              />
            </motion.div>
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

            {/* SUB-STEP C: Shared MatchboxIgniter for Lotus Sky Lantern Fuse-Tail Tip */}
            {step === 'lantern_unlit' && (
              <motion.div
                key="matchbox-lotus-slide"
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <MatchboxIgniter
                  key="matchbox-lantern"
                  targetRefs={lanternTargetRefs}
                  dragBoundsRef={stageBoundsRef}
                  onMatchLitChange={setMatchLit}
                  onIgniteTarget={() => handleIgniteLantern()}
                  unlitPrompt="Swipe a match across the full strip to light the lotus fuse"
                  litPrompt="Touch the flame to the bottom tip of the hanging fuse-tail ↑"
                />
              </motion.div>
            )}

            {/* SUB-STEP D1: Burning Fuse-Tail -> Blooming Lotus Center Ignition */}
            {(step === 'lantern_fuse' || step === 'lantern_blooming') && (
              <motion.p
                key={step}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="py-4 text-center font-serif text-lg italic text-amber-200"
              >
                {step === 'lantern_fuse'
                  ? 'A bright golden spark races up the fuse-tail…'
                  : 'The crimson-gold lotus blooms open… rising gently into the stars…'}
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
