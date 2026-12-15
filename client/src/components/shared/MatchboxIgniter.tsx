import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  type PanInfo,
} from 'framer-motion';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { playMatchScratchSound } from '../../utils/soundEffects';
import './MatchboxIgniter.css';

export interface MatchboxIgniterProps {
  /** Array of target refs (e.g., individual candle wicks or a single lantern fuel cell) */
  readonly targetRefs: readonly RefObject<HTMLElement>[];
  /** Fired once per target index when the lit match tip intersects that specific target */
  readonly onIgniteTarget: (index: number) => void;
  /** Optional clamped viewport/container ref (falls back to safe viewport constraints) */
  readonly dragBoundsRef?: RefObject<HTMLElement>;
  /** Prompt shown before striking the match */
  readonly unlitPrompt?: string;
  /** Prompt shown once the match tip is burning */
  readonly litPrompt?: string;
  /** Optional callback notifying parent when the match catches fire */
  readonly onMatchLitChange?: (lit: boolean) => void;
}

interface SparkSpec {
  readonly id: number;
  readonly dx: number;
  readonly dy: number;
  readonly size: number;
  readonly color: string;
}

interface ScrapeSparkBurst {
  readonly key: number;
  readonly topPct: number;
}

interface StrikeGestureState {
  touchedStrip: boolean;
  onStripNow: boolean;
  minPos: number;
  maxPos: number;
  peakVelocity: number;
  lastScrapeSparkMs: number;
}

const STRIKE_SPARKS: readonly SparkSpec[] = [
  { id: 1, dx: 26, dy: -34, size: 4.5, color: '#fff7d6' },
  { id: 2, dx: 42, dy: -16, size: 3.5, color: '#fbbf24' },
  { id: 3, dx: 34, dy: 14, size: 4, color: '#fb923c' },
  { id: 4, dx: 18, dy: 28, size: 3, color: '#fde047' },
  { id: 5, dx: -16, dy: -32, size: 3.5, color: '#f59e0b' },
  { id: 6, dx: -24, dy: -10, size: 4, color: '#fff3c4' },
  { id: 7, dx: 48, dy: -38, size: 3, color: '#f97316' },
  { id: 8, dx: 28, dy: -46, size: 3.5, color: '#fde68a' },
  { id: 9, dx: 10, dy: -42, size: 4, color: '#fbbf24' },
  { id: 10, dx: 38, dy: 2, size: 3, color: '#fffbeb' },
];

const SCRAPE_SPARKS: readonly SparkSpec[] = [
  { id: 1, dx: 18, dy: -14, size: 3, color: '#fef08a' },
  { id: 2, dx: 24, dy: 6, size: 2.5, color: '#fb923c' },
  { id: 3, dx: -14, dy: -10, size: 2.5, color: '#fde047' },
  { id: 4, dx: 12, dy: 16, size: 3, color: '#fff7d6' },
];

/** User must traverse at least 75% of the friction strip's length in one continuous pass */
const MIN_STRIP_SPAN_RATIO = 0.75;
/** Minimum brisk strike velocity (px/sec) during the friction strip pass */
const MIN_STRIKE_VELOCITY_PX_PER_SEC = 120;
/** Extra downward clearance so the wooden shaft can pass below the tray while the tip sweeps the strip */
const MATCH_SHAFT_BOTTOM_CLEARANCE_PX = 96;
const INCOMPLETE_SWIPE_HINT = 'Swipe across the strip — try again.';

function rectsOverlap(a: DOMRect, b: DOMRect, padPx: number): boolean {
  return (
    a.left - padPx <= b.right &&
    a.right + padPx >= b.left &&
    a.top - padPx <= b.bottom &&
    a.bottom + padPx >= b.top
  );
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function createEmptyGesture(): StrikeGestureState {
  return {
    touchedStrip: false,
    onStripNow: false,
    minPos: 1,
    maxPos: 0,
    peakVelocity: 0,
    lastScrapeSparkMs: 0,
  };
}

/**
 * Reusable interactive vintage Nepali matchbox & strike component.
 * Used across both Stage 3 (individual birthday candle wicks) and Stage 4 (sky lantern fuel cell):
 * 1. Tracks the match tip's continuous drag span (`minPos` -> `maxPos`) along the friction strip.
 *    Emits friction sparks while scraping and ignites after traversing >= 75% of the strip
 *    at brisk strike velocity in one continuous pass.
 * 2. Incomplete swipes smoothly spring the unlit matchstick back to its resting slot with a hint.
 * 3. Once lit, one burning match can sequentially ignite every ref in `targetRefs` before fading out.
 */
export function MatchboxIgniter({
  targetRefs,
  onIgniteTarget,
  dragBoundsRef,
  unlitPrompt = 'Swipe the match across the full friction strip to strike it',
  litPrompt = 'The match is lit! Drag the flame onto the target ↑',
  onMatchLitChange,
}: MatchboxIgniterProps) {
  const [matchLit, setMatchLit] = useState<boolean>(false);
  const [allIgnited, setAllIgnited] = useState<boolean>(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [autoStatusLabel, setAutoStatusLabel] = useState<string | null>(null);
  const [sparkKey, setSparkKey] = useState<number>(0);
  const [scrapeBurst, setScrapeBurst] = useState<ScrapeSparkBurst | null>(null);
  const [scrapeSpanRatio, setScrapeSpanRatio] = useState<number>(0);
  const [gentleTip, setGentleTip] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragConstraintsBox, setDragConstraintsBox] = useState<{
    left: number;
    right: number;
    top: number;
    bottom: number;
  }>({ left: -220, right: 120, top: -460, bottom: MATCH_SHAFT_BOTTOM_CLEARANCE_PX });

  const matchX = useMotionValue(0);
  const matchY = useMotionValue(0);
  const matchRotate = useMotionValue(0);

  const stripRef = useRef<HTMLDivElement | null>(null);
  const matchTipRef = useRef<HTMLDivElement | null>(null);
  const matchAnchorRef = useRef<HTMLDivElement | null>(null);
  const matchLitRef = useRef<boolean>(false);
  const allIgnitedRef = useRef<boolean>(false);
  const isAutoPlayingRef = useRef<boolean>(false);
  const unmountedRef = useRef<boolean>(false);
  const ignitedIndicesRef = useRef<Set<number>>(new Set());
  const gestureRef = useRef<StrikeGestureState>(createEmptyGesture());

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  /**
   * Computes pixel drag bounds relative to the match's resting slot.
   * Gives extra downward clearance (`MATCH_SHAFT_BOTTOM_CLEARANCE_PX`) so the
   * 80px wooden shaft can drop below the bottom of a tight `100dvh` mobile screen
   * while the match head at the top sweeps freely across the friction strip.
   * Never called during `onDragStart` so Framer Motion's active drag is never interrupted.
   */
  useEffect(() => {
    const updateDragConstraints = (): void => {
      const anchor = matchAnchorRef.current;
      if (!anchor) {
        return;
      }

      const anchorRect = anchor.getBoundingClientRect();
      const boundsRect = dragBoundsRef?.current?.getBoundingClientRect();
      const minLeft = boundsRect ? boundsRect.left : 0;
      const maxRight = boundsRect ? boundsRect.right : window.innerWidth;
      const minTop = boundsRect ? boundsRect.top : 0;
      const maxBottom = boundsRect ? boundsRect.bottom : window.innerHeight;
      const pad = 10;

      const next = {
        left: Math.round(Math.min(0, minLeft - anchorRect.left + pad)),
        right: Math.round(Math.max(0, maxRight - anchorRect.right - pad)),
        top: Math.round(Math.min(0, minTop - anchorRect.top + pad)),
        bottom: Math.round(
          Math.max(
            MATCH_SHAFT_BOTTOM_CLEARANCE_PX,
            maxBottom - anchorRect.bottom + MATCH_SHAFT_BOTTOM_CLEARANCE_PX,
          ),
        ),
      };

      setDragConstraintsBox((prev) =>
        prev.left === next.left &&
        prev.right === next.right &&
        prev.top === next.top &&
        prev.bottom === next.bottom
          ? prev
          : next,
      );
    };

    updateDragConstraints();
    const rafId = window.requestAnimationFrame(updateDragConstraints);
    // Re-measure once after the 0.72s slide-in entrance completes so bounds reflect final resting position
    const settleTimer = window.setTimeout(updateDragConstraints, 820);
    window.addEventListener('resize', updateDragConstraints);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('resize', updateDragConstraints);
    };
  }, [dragBoundsRef]);

  function handleDragStart(): void {
    if (isAutoPlayingRef.current) {
      return;
    }
    setIsDragging(true);
    void animate(matchRotate, -14, { duration: 0.16, ease: 'easeOut' });
    if (!matchLitRef.current) {
      gestureRef.current = createEmptyGesture();
      setScrapeSpanRatio(0);
      setGentleTip(null);
    }
  }

  function handleDragEnd(): void {
    if (isAutoPlayingRef.current) {
      return;
    }
    setIsDragging(false);
    void animate(matchRotate, 0, { duration: 0.22, ease: 'easeOut' });

    // If the user released before completing a full brisk strike, spring the match smoothly home
    if (!matchLitRef.current) {
      const attemptedStrip = gestureRef.current.touchedStrip;
      gestureRef.current = createEmptyGesture();
      setScrapeSpanRatio(0);

      void animate(matchX, 0, { type: 'spring', stiffness: 320, damping: 26 });
      void animate(matchY, 0, { type: 'spring', stiffness: 320, damping: 26 });

      if (attemptedStrip) {
        setGentleTip(INCOMPLETE_SWIPE_HINT);
      }
    }
  }

  function waitMs(ms: number): Promise<void> {
    return new Promise((resolve) => {
      window.setTimeout(resolve, ms);
    });
  }

  /**
   * Computes the target (x, y) motion values needed to place the match tip
   * directly on viewport coordinates `(destClientX, destClientY)`.
   */
  function computeMotionTargetForTip(
    destClientX: number,
    destClientY: number,
  ): { readonly x: number; readonly y: number } | null {
    const tipEl = matchTipRef.current;
    if (!tipEl) {
      return null;
    }
    const tipRect = tipEl.getBoundingClientRect();
    const tipCenterX = tipRect.left + tipRect.width * 0.5;
    const tipCenterY = tipRect.top + tipRect.height * 0.5;
    return {
      x: matchX.get() + (destClientX - tipCenterX),
      y: matchY.get() + (destClientY - tipCenterY),
    };
  }

  /**
   * Slow, smooth automated strike-and-light choreography for users on touchpads
   * or mobile devices who prefer a single tap over manual dragging.
   * Works seamlessly for both Stage 3 (multi-candle wicks) and Stage 4 (lotus fuse-tail),
   * picking up cleanly if the match or some targets were already lit manually.
   */
  async function handleAutoLight(): Promise<void> {
    if (isAutoPlayingRef.current || allIgnitedRef.current) {
      return;
    }

    isAutoPlayingRef.current = true;
    setIsAutoPlaying(true);
    setIsDragging(false);
    setGentleTip(null);

    try {
      // Phase 1: If unlit, glide smoothly to the friction strip and strike slowly down
      if (!matchLitRef.current) {
        setAutoStatusLabel('Striking the match gently…');
        const stripEl = stripRef.current;
        if (stripEl) {
          const stripRect = stripEl.getBoundingClientRect();
          const stripCenterX = stripRect.left + stripRect.width * 0.5;
          const stripTopY = stripRect.top + stripRect.height * 0.08;
          const stripBottomY = stripRect.top + stripRect.height * 0.92;

          // Step 1A: Lift and position match tip at top of strike strip
          const startPos = computeMotionTargetForTip(stripCenterX, stripTopY);
          if (startPos && !unmountedRef.current) {
            await Promise.all([
              animate(matchX, startPos.x, { duration: 0.68, ease: [0.22, 1, 0.36, 1] }),
              animate(matchY, startPos.y, { duration: 0.68, ease: [0.22, 1, 0.36, 1] }),
              animate(matchRotate, -16, { duration: 0.62, ease: 'easeOut' }),
            ]);
          }

          if (unmountedRef.current) {
            return;
          }
          await waitMs(180);

          // Step 1B: Smooth continuous downward strike across the phosphorus strip
          const endPos = computeMotionTargetForTip(stripCenterX, stripBottomY);
          if (endPos && !unmountedRef.current) {
            let emittedMidSpark = false;
            let emittedLowSpark = false;
            const startYVal = matchY.get();
            const deltaY = Math.max(1, endPos.y - startYVal);

            await Promise.all([
              animate(matchX, endPos.x, { duration: 0.78, ease: [0.35, 0, 0.25, 1] }),
              animate(matchY, endPos.y, {
                duration: 0.78,
                ease: [0.35, 0, 0.25, 1],
                onUpdate: (latestY) => {
                  if (unmountedRef.current) {
                    return;
                  }
                  const progress = clamp01((latestY - startYVal) / deltaY);
                  setScrapeSpanRatio(progress * MIN_STRIP_SPAN_RATIO);
                  if (!emittedMidSpark && progress >= 0.38) {
                    emittedMidSpark = true;
                    setScrapeBurst({ key: Math.round(performance.now()), topPct: 42 });
                  } else if (!emittedLowSpark && progress >= 0.72) {
                    emittedLowSpark = true;
                    setScrapeBurst({ key: Math.round(performance.now()) + 1, topPct: 74 });
                  }
                },
              }),
            ]);
          }
        }

        if (unmountedRef.current) {
          return;
        }

        // Ignite the match tip with sparks & friction scratch audio
        matchLitRef.current = true;
        setMatchLit(true);
        setScrapeSpanRatio(1);
        setSparkKey((prev) => prev + 1);
        playMatchScratchSound();
        onMatchLitChange?.(true);

        // Hold gently so the viewer sees the flame bloom steadily
        void animate(matchRotate, -8, { duration: 0.45, ease: 'easeOut' });
        await waitMs(560);
      }

      if (unmountedRef.current) {
        return;
      }

      // Phase 2: Guide the burning match slowly to every unlit target in order
      const targetCount = targetRefs.length;
      setAutoStatusLabel(
        targetCount > 1 ? 'Lighting each candle one by one…' : 'Guiding the flame to the lamp…',
      );

      let movedCount = 0;
      for (let index = 0; index < targetCount; index += 1) {
        if (unmountedRef.current) {
          return;
        }
        if (ignitedIndicesRef.current.has(index)) {
          continue;
        }

        const targetEl = targetRefs[index]?.current;
        if (!targetEl) {
          continue;
        }

        const targetRect = targetEl.getBoundingClientRect();
        const destX = targetRect.left + targetRect.width * 0.5;
        const destY = targetRect.top + targetRect.height * 0.5;
        const moveTarget = computeMotionTargetForTip(destX, destY);

        if (moveTarget) {
          const travelDuration = movedCount === 0 ? 1.05 : 0.78;
          await Promise.all([
            animate(matchX, moveTarget.x, {
              duration: travelDuration,
              ease: [0.22, 1, 0.36, 1],
            }),
            animate(matchY, moveTarget.y, {
              duration: travelDuration,
              ease: [0.22, 1, 0.36, 1],
            }),
            animate(matchRotate, movedCount % 2 === 0 ? -12 : -7, {
              duration: travelDuration,
              ease: 'easeInOut',
            }),
          ]);
        }

        if (unmountedRef.current) {
          return;
        }

        // Brief tactile pause as the flame kisses the wick / fuse tip
        await waitMs(260);
        if (unmountedRef.current) {
          return;
        }

        ignitedIndicesRef.current.add(index);
        onIgniteTarget(index);
        movedCount += 1;

        // Pause softly after each flame blooms before moving to the next target
        await waitMs(index < targetCount - 1 ? 460 : 380);
      }

      if (!unmountedRef.current && ignitedIndicesRef.current.size >= targetCount) {
        allIgnitedRef.current = true;
        setAllIgnited(true);
        onMatchLitChange?.(false);
      }
    } finally {
      if (!unmountedRef.current) {
        isAutoPlayingRef.current = false;
        setIsAutoPlaying(false);
        setAutoStatusLabel(null);
      }
    }
  }

  function handleMatchDrag(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ): void {
    if (allIgnitedRef.current || isAutoPlayingRef.current) {
      return;
    }

    const tipEl = matchTipRef.current;
    if (!tipEl) {
      return;
    }
    const tipRect = tipEl.getBoundingClientRect();

    // Step 1: Unlit match — track continuous span along the friction strip (>= 75% + brisk velocity)
    if (!matchLitRef.current) {
      const stripEl = stripRef.current;
      if (!stripEl) {
        return;
      }
      const stripRect = stripEl.getBoundingClientRect();
      const gesture = gestureRef.current;

      if (rectsOverlap(tipRect, stripRect, 18)) {
        const isVertical = stripRect.height >= stripRect.width;
        const tipCenter = isVertical
          ? tipRect.top + tipRect.height * 0.5
          : tipRect.left + tipRect.width * 0.5;
        const stripStart = isVertical ? stripRect.top : stripRect.left;
        const stripLength = Math.max(1, isVertical ? stripRect.height : stripRect.width);
        const normalizedPos = clamp01((tipCenter - stripStart) / stripLength);

        gesture.touchedStrip = true;
        gesture.onStripNow = true;
        gesture.minPos = Math.min(gesture.minPos, normalizedPos);
        gesture.maxPos = Math.max(gesture.maxPos, normalizedPos);

        const speed = Math.hypot(info.velocity.x, info.velocity.y);
        gesture.peakVelocity = Math.max(gesture.peakVelocity, speed);

        const span = Math.max(0, gesture.maxPos - gesture.minPos);
        setScrapeSpanRatio(span);

        // Emit subtle friction sparks while actively scraping along the strip
        const nowMs = performance.now();
        if (speed >= 60 && span >= 0.12 && nowMs - gesture.lastScrapeSparkMs >= 115) {
          gesture.lastScrapeSparkMs = nowMs;
          setScrapeBurst({
            key: Math.round(nowMs),
            topPct: normalizedPos * 100,
          });
        }

        if (
          span >= MIN_STRIP_SPAN_RATIO &&
          gesture.peakVelocity >= MIN_STRIKE_VELOCITY_PX_PER_SEC
        ) {
          matchLitRef.current = true;
          setMatchLit(true);
          setScrapeSpanRatio(1);
          setSparkKey((prev) => prev + 1);
          setGentleTip(null);
          playMatchScratchSound();
          onMatchLitChange?.(true);
        }
      } else if (gesture.onStripNow) {
        // Left the strip midway without completing a full continuous pass — reset span for next pass
        gesture.onStripNow = false;
        gesture.minPos = 1;
        gesture.maxPos = 0;
        gesture.peakVelocity = 0;
        setScrapeSpanRatio(0);
      }
      return;
    }

    // Step 2: Lit match — sequentially intersect individual targets in targetRefs
    const targetCount = targetRefs.length;
    if (targetCount === 0) {
      return;
    }

    // Use tighter hitbox padding for multi-candle precision, slightly generous for single lantern target
    const padPx = targetCount > 1 ? 13 : 22;

    for (let index = 0; index < targetCount; index += 1) {
      if (ignitedIndicesRef.current.has(index)) {
        continue;
      }
      const targetEl = targetRefs[index]?.current;
      if (!targetEl) {
        continue;
      }
      const targetRect = targetEl.getBoundingClientRect();
      if (rectsOverlap(tipRect, targetRect, padPx)) {
        ignitedIndicesRef.current.add(index);
        onIgniteTarget(index);
      }
    }

    if (ignitedIndicesRef.current.size >= targetCount) {
      allIgnitedRef.current = true;
      setAllIgnited(true);
      onMatchLitChange?.(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={allIgnited ? { opacity: 0, y: 14, scale: 0.94 } : { opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.94 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="matchbox-igniter-tray select-none"
      onContextMenu={(event) => event.preventDefault()}
    >
      {/* Dynamic Tactile Instruction */}
      <p className="matchbox-igniter-prompt">
        {autoStatusLabel ?? (matchLit ? litPrompt : unlitPrompt)}
      </p>

      {/* Matchbox + Draggable Matchstick Interactive Tray */}
      <div className="relative flex w-full items-center justify-center gap-5 py-2 sm:gap-8">
        {/* Vintage Nepali Dhaka-Patterned Matchbox */}
        <div className="relative flex items-stretch select-none">
          <div className="relative flex h-[116px] w-[158px] flex-col items-center justify-between overflow-hidden rounded-l-xl border border-amber-300/45 bg-gradient-to-br from-[#7c1d26] via-[#5e141c] to-[#3a0b12] p-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.62)] sm:h-[124px] sm:w-[172px]">
            {/* Top traditional Nepali Dhaka geometric diamond border */}
            <svg
              viewBox="0 0 160 12"
              className="h-2.5 w-full text-amber-300/80"
              aria-hidden="true"
            >
              <path
                d="M0 6 L8 1 L16 6 L24 1 L32 6 L40 1 L48 6 L56 1 L64 6 L72 1 L80 6 L88 1 L96 6 L104 1 L112 6 L120 1 L128 6 L136 1 L144 6 L152 1 L160 6 L152 11 L144 6 L136 11 L128 6 L120 11 L112 6 L104 11 L96 6 L88 11 L80 6 L72 11 L64 6 L56 11 L48 6 L40 11 L32 6 L24 11 L16 6 L8 11 Z"
                fill="currentColor"
                fillOpacity="0.85"
              />
            </svg>

            {/* Antique Ivory Vintage Crest Label */}
            <div className="flex w-full flex-1 flex-col items-center justify-center rounded-md border border-amber-700/40 bg-gradient-to-b from-[#fbf1d9] to-[#ecdab0] px-2 py-1 text-center shadow-inner">
              <svg
                viewBox="0 0 80 28"
                className="h-6 w-14 text-[#6c1922]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 25 L24 9 L35 19 L49 5 L74 25 Z"
                  fill="currentColor"
                  fillOpacity="0.18"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <circle cx="62" cy="8" r="3" fill="#c77d1e" />
                <path
                  d="M40 12 L40 24 M34 18 L46 18 M36 15 L44 15"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
              <span className="mt-0.5 font-serif text-[11px] font-bold tracking-[0.14em] text-[#4b1218] uppercase">
                Kathmandu
              </span>
              <span className="text-[8px] font-semibold tracking-[0.2em] text-[#8a4d18] uppercase">
                Safety Matches
              </span>
            </div>

            {/* Bottom Nepali Dhaka border */}
            <svg
              viewBox="0 0 160 12"
              className="h-2.5 w-full text-amber-300/80"
              aria-hidden="true"
            >
              <path
                d="M0 6 L8 1 L16 6 L24 1 L32 6 L40 1 L48 6 L56 1 L64 6 L72 1 L80 6 L88 1 L96 6 L104 1 L112 6 L120 1 L128 6 L136 1 L144 6 L152 1 L160 6 L152 11 L144 6 L136 11 L128 6 L120 11 L112 6 L104 11 L96 6 L88 11 L80 6 L72 11 L64 6 L56 11 L48 6 L40 11 L32 6 L24 11 L16 6 L8 11 Z"
                fill="currentColor"
                fillOpacity="0.85"
              />
            </svg>
          </div>

          {/* Highlighted Phosphorus Side Friction Strip */}
          <div
            ref={stripRef}
            className={`relative flex w-8 flex-col items-center justify-center rounded-r-xl border-y border-r transition-all sm:w-9 ${
              !matchLit
                ? 'border-amber-300/85 bg-[#4a1e17] shadow-[0_0_22px_rgba(245,184,72,0.45)]'
                : 'border-amber-500/35 bg-[#3c1914]'
            }`}
            style={{
              backgroundImage:
                'radial-gradient(rgba(255, 200, 130, 0.34) 1px, transparent 1px), radial-gradient(rgba(20, 6, 4, 0.72) 1px, transparent 1px)',
              backgroundSize: '5px 5px',
              backgroundPosition: '0 0, 2.5px 2.5px',
            }}
          >
            {/* Subtle live friction-progress glow rising along strip during drag */}
            {!matchLit && scrapeSpanRatio > 0.04 && (
              <div
                aria-hidden="true"
                className="matchbox-strip-progress"
                style={{
                  height: `${Math.min(100, Math.round((scrapeSpanRatio / MIN_STRIP_SPAN_RATIO) * 100))}%`,
                }}
              />
            )}

            {!matchLit && (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-r-xl border-2 border-amber-300/80"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            <span className="pointer-events-none -rotate-90 whitespace-nowrap text-[8px] font-bold tracking-[0.22em] text-amber-200/95 uppercase">
              Strike Strip
            </span>

            {/* Subtle friction sparks emitted while scraping along the strip */}
            {scrapeBurst && !matchLit && (
              <div
                key={scrapeBurst.key}
                aria-hidden="true"
                className="matchbox-scrape-spark-origin"
                style={{ top: `${scrapeBurst.topPct}%` }}
              >
                {SCRAPE_SPARKS.map((spark) => (
                  <motion.span
                    key={spark.id}
                    className="absolute rounded-full"
                    style={{
                      width: `${spark.size}px`,
                      height: `${spark.size}px`,
                      backgroundColor: spark.color,
                      boxShadow: `0 0 8px ${spark.color}`,
                    }}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
                    animate={{ x: spark.dx, y: spark.dy, scale: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                  />
                ))}
              </div>
            )}

            {/* Full celebratory spark burst upon successful ignition */}
            {sparkKey > 0 && (
              <div
                key={sparkKey}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
              >
                {STRIKE_SPARKS.map((spark) => (
                  <motion.span
                    key={spark.id}
                    className="absolute rounded-full"
                    style={{
                      width: `${spark.size}px`,
                      height: `${spark.size}px`,
                      backgroundColor: spark.color,
                      boxShadow: `0 0 10px ${spark.color}`,
                    }}
                    initial={{ x: 0, y: 0, scale: 1.1, opacity: 1 }}
                    animate={{
                      x: spark.dx,
                      y: spark.dy,
                      scale: 0,
                      opacity: 0,
                    }}
                    transition={{ duration: 0.52, ease: 'easeOut' }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Draggable Wooden Matchstick (clamped within mobile viewport / stage bounds) */}
        <div
          ref={matchAnchorRef}
          className="relative flex h-[116px] w-16 items-center justify-center sm:h-[124px] sm:w-20"
        >
          <motion.div
            drag={!allIgnited && !isAutoPlaying}
            dragConstraints={dragConstraintsBox}
            dragElastic={0.08}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDrag={handleMatchDrag}
            onContextMenu={(event) => event.preventDefault()}
            whileDrag={{ scale: 1.08 }}
            className={`relative z-50 flex h-full w-full select-none flex-col items-center justify-center touch-none ${
              isAutoPlaying ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
            }`}
            style={{ x: matchX, y: matchY, rotate: matchRotate, touchAction: 'none' }}
            aria-label={matchLit ? litPrompt : unlitPrompt}
          >
            {/* Match Tip Hitbox + Calm, Steady Layered Teardrop Flame */}
            <div ref={matchTipRef} className="relative flex items-center justify-center">
              {matchLit && !allIgnited && (
                <motion.div
                  aria-hidden="true"
                  className="matchbox-flame-anchor"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  style={{ originX: 0.5, originY: 1 }}
                >
                  <div className="matchbox-flame-halo" />
                  <motion.svg
                    viewBox="0 0 28 44"
                    className="matchbox-flame-svg"
                    style={{ transformOrigin: 'bottom center' }}
                    animate={{
                      scaleY: [1, 1.05, 0.98, 1],
                      rotate: [-1.2, 1.2, -0.8, 0],
                    }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <defs>
                      <linearGradient id="match-flame-outer" x1="50%" y1="100%" x2="50%" y2="0%">
                        <stop offset="0%" stopColor="#d97706" stopOpacity="0.95" />
                        <stop offset="48%" stopColor="#f59e0b" stopOpacity="0.96" />
                        <stop offset="100%" stopColor="#fb923c" stopOpacity="0.82" />
                      </linearGradient>
                      <linearGradient id="match-flame-mid" x1="50%" y1="100%" x2="50%" y2="0%">
                        <stop offset="0%" stopColor="#f59e0b" />
                        <stop offset="45%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#fef08a" />
                      </linearGradient>
                    </defs>
                    {/* Soft amber outer teardrop */}
                    <path
                      d="M14 42 C6.8 35.5, 6 22, 14 4 C22 22, 21.2 35.5, 14 42 Z"
                      fill="url(#match-flame-outer)"
                    />
                    {/* Warm saffron middle body */}
                    <path
                      d="M14 40.5 C9.2 34.8, 9 24, 14 10.5 C19 24, 18.8 34.8, 14 40.5 Z"
                      fill="url(#match-flame-mid)"
                    />
                    {/* Bright white-ivory inner core anchored to match head */}
                    <path
                      d="M14 39.2 C11.4 35.2, 11.4 28.4, 14 21 C16.6 28.4, 16.6 35.2, 14 39.2 Z"
                      fill="#fffef5"
                    />
                  </motion.svg>
                </motion.div>
              )}

              {/* Dark unlit / glowing sulfur match tip */}
              <div
                className={`h-4 w-3.5 rounded-t-full rounded-b-[45%] shadow-sm transition-colors ${
                  matchLit
                    ? 'bg-gradient-to-b from-[#2b1210] to-[#4a1c17] shadow-[0_0_12px_rgba(251,146,60,0.85)]'
                    : 'bg-gradient-to-b from-[#5e1b22] to-[#2e0c10] ring-1 ring-amber-200/20'
                }`}
              />
            </div>

            {/* Cedar wooden matchstick shaft */}
            <div className="h-20 w-1.5 rounded-b-sm bg-gradient-to-r from-[#c79a63] via-[#edd09f] to-[#a77842] shadow-[0_4px_10px_rgba(0,0,0,0.45)]" />

            {!matchLit && !isDragging && !isAutoPlaying && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full border border-brass-300/40"
                animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.2, 0.65, 0.2] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </motion.div>

          {!matchLit && !isDragging && !isAutoPlaying && (
            <span className="pointer-events-none absolute -bottom-1 whitespace-nowrap text-[10px] font-medium tracking-[0.16em] text-brass-300/80 uppercase">
              Drag Me
            </span>
          )}
        </div>
      </div>

      {/* Incomplete-swipe hint & accessible one-click auto-light fallback */}
      <div className="matchbox-igniter-footer">
        <div className="matchbox-igniter-feedback" role="status" aria-live="polite">
          <AnimatePresence mode="wait">
            {gentleTip && !matchLit && !isAutoPlaying && (
              <motion.p
                key="gentle-tip"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="matchbox-igniter-hint"
              >
                {gentleTip}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {!allIgnited && (
          <button
            type="button"
            onClick={() => void handleAutoLight()}
            disabled={isAutoPlaying}
            className="matchbox-auto-btn"
          >
            {isAutoPlaying
              ? 'Lighting automatically…'
              : 'Facing issues? Click here to light automatically ✨'}
          </button>
        )}
      </div>
    </motion.div>
  );
}
