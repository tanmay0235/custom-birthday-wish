import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { playMatchScratchSound } from '../../utils/soundEffects';

export interface MatchboxIgniterProps {
  /** Element ref for either the candle wick or the sky lantern's bottom fuel cell */
  readonly targetRef: RefObject<HTMLElement>;
  /** Fired once when the lit match tip intersects targetRef */
  readonly onIgnite: () => void;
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

const MIN_STRIKE_VELOCITY_PX_PER_SEC = 90;

function rectsOverlap(a: DOMRect, b: DOMRect, padPx: number): boolean {
  return (
    a.left - padPx <= b.right &&
    a.right + padPx >= b.left &&
    a.top - padPx <= b.bottom &&
    a.bottom + padPx >= b.top
  );
}

/**
 * Reusable interactive vintage Nepali matchbox & strike component.
 * Used across both Stage 3 (birthday candle wicks) and Stage 4 (sky lantern fuel cell):
 * 1. Swift drag-swipe across the highlighted side friction strip emits sparks,
 *    plays the scratch audio effect, and ignites the match tip.
 * 2. Dragging the burning match tip onto `targetRef` fires `onIgnite()` and
 *    smoothly fades out the matchbox.
 * 3. Drag boundaries are clamped inside the mobile viewport so the match never
 *    gets lost off-screen.
 */
export function MatchboxIgniter({
  targetRef,
  onIgnite,
  dragBoundsRef,
  unlitPrompt = 'Swipe the match swiftly along the glowing side strip to strike it',
  litPrompt = 'The match is lit! Drag the flame onto the target ↑',
  onMatchLitChange,
}: MatchboxIgniterProps) {
  const [matchLit, setMatchLit] = useState<boolean>(false);
  const [ignited, setIgnited] = useState<boolean>(false);
  const [sparkKey, setSparkKey] = useState<number>(0);
  const [gentleTip, setGentleTip] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [fallbackBounds, setFallbackBounds] = useState<{
    left: number;
    right: number;
    top: number;
    bottom: number;
  }>({ left: -220, right: 120, top: -460, bottom: 48 });

  const stripRef = useRef<HTMLDivElement | null>(null);
  const matchTipRef = useRef<HTMLDivElement | null>(null);
  const matchAnchorRef = useRef<HTMLDivElement | null>(null);
  const matchLitRef = useRef<boolean>(false);
  const ignitedRef = useRef<boolean>(false);

  // Compute safe mobile viewport fallback bounds whenever no parent dragBoundsRef is supplied
  useEffect(() => {
    if (dragBoundsRef) {
      return undefined;
    }

    const updateFallbackBounds = (): void => {
      const anchor = matchAnchorRef.current;
      if (!anchor) {
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const pad = 12;
      setFallbackBounds({
        left: -(rect.left - pad),
        right: Math.max(0, window.innerWidth - rect.right - pad),
        top: -(rect.top - pad),
        bottom: Math.max(0, window.innerHeight - rect.bottom - pad),
      });
    };

    updateFallbackBounds();
    window.addEventListener('resize', updateFallbackBounds);
    return () => {
      window.removeEventListener('resize', updateFallbackBounds);
    };
  }, [dragBoundsRef]);

  function handleMatchDrag(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ): void {
    if (ignitedRef.current) {
      return;
    }

    const tipEl = matchTipRef.current;
    if (!tipEl) {
      return;
    }
    const tipRect = tipEl.getBoundingClientRect();

    // Step 1: Unlit match — requires swift swipe across the side friction strip
    if (!matchLitRef.current) {
      const stripEl = stripRef.current;
      if (!stripEl) {
        return;
      }
      const stripRect = stripEl.getBoundingClientRect();
      if (rectsOverlap(tipRect, stripRect, 14)) {
        const speed = Math.hypot(info.velocity.x, info.velocity.y);
        if (speed >= MIN_STRIKE_VELOCITY_PX_PER_SEC) {
          matchLitRef.current = true;
          setMatchLit(true);
          setSparkKey((prev) => prev + 1);
          setGentleTip(null);
          playMatchScratchSound();
          onMatchLitChange?.(true);
        } else if (!gentleTip) {
          setGentleTip('Swipe a little faster across the friction strip!');
        }
      }
      return;
    }

    // Step 2: Lit match — intersect targetRef (candle wick or lantern fuel cell)
    const targetEl = targetRef.current;
    if (!targetEl) {
      return;
    }
    const targetRect = targetEl.getBoundingClientRect();
    if (rectsOverlap(tipRect, targetRect, 24)) {
      ignitedRef.current = true;
      setIgnited(true);
      onMatchLitChange?.(false);
      onIgnite();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={ignited ? { opacity: 0, y: 14, scale: 0.94 } : { opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.94 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex w-full flex-col items-center rounded-2xl border border-brass-400/25 bg-twilight-950/75 px-4 pb-4 pt-3.5 backdrop-blur-xl"
    >
      {/* Dynamic Tactile Instruction */}
      <p className="mb-3 text-center font-serif text-base italic tracking-wide text-brass-200/95 sm:text-lg">
        {matchLit ? litPrompt : unlitPrompt}
      </p>

      {/* Matchbox + Draggable Matchstick Interactive Tray */}
      <div className="relative flex w-full items-center justify-center gap-5 py-2 sm:gap-8">
        {/* Vintage Nepali Dhaka-Patterned Matchbox */}
        <div className="relative flex items-stretch select-none">
          <div className="relative flex h-[112px] w-[158px] flex-col items-center justify-between overflow-hidden rounded-l-xl border border-amber-300/45 bg-gradient-to-br from-[#7c1d26] via-[#5e141c] to-[#3a0b12] p-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.62)] sm:h-[120px] sm:w-[172px]">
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

            {/* Sparking particles bursting off the friction strip on strike */}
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
          className="relative flex h-[112px] w-16 items-center justify-center sm:h-[120px] sm:w-20"
        >
          <motion.div
            drag={!ignited}
            dragConstraints={dragBoundsRef ?? fallbackBounds}
            dragElastic={0.08}
            dragMomentum={false}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={() => setIsDragging(false)}
            onDrag={handleMatchDrag}
            whileDrag={{ scale: 1.08, rotate: -14 }}
            className="relative z-50 flex cursor-grab flex-col items-center p-2 touch-none active:cursor-grabbing"
            style={{ touchAction: 'none' }}
            aria-label={matchLit ? litPrompt : unlitPrompt}
          >
            {/* Match Tip Hitbox + Animated 2D Flame */}
            <div ref={matchTipRef} className="relative flex items-center justify-center">
              {matchLit && !ignited && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-9 flex items-end justify-center"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                >
                  <div className="absolute -top-3 h-14 w-14 rounded-full bg-amber-400/45 blur-md" />
                  <motion.svg
                    viewBox="0 0 32 46"
                    className="relative h-11 w-8 overflow-visible"
                    animate={{
                      rotate: [-5, 6, -3, 4, -5],
                      scaleY: [1, 1.12, 0.94, 1.08, 1],
                      scaleX: [1, 0.93, 1.05, 0.96, 1],
                    }}
                    transition={{ duration: 0.36, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <path
                      d="M16 44 C7 36, 5 20, 16 4 C27 20, 25 36, 16 44 Z"
                      fill="#fb923c"
                    />
                    <path
                      d="M16 42 C10 35, 9 23, 16 11 C23 23, 22 35, 16 42 Z"
                      fill="#fde047"
                    />
                    <path
                      d="M16 40 C13 35, 13 28, 16 21 C19 28, 19 35, 16 40 Z"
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

            {!matchLit && !isDragging && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full border border-brass-300/40"
                animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.2, 0.65, 0.2] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </motion.div>

          {!matchLit && !isDragging && (
            <span className="pointer-events-none absolute -bottom-1 whitespace-nowrap text-[10px] font-medium tracking-[0.16em] text-brass-300/80 uppercase">
              Drag Me
            </span>
          )}
        </div>
      </div>

      {/* Micro-feedback for gentle swipes */}
      <div className="min-h-[1.25rem]">
        <AnimatePresence mode="wait">
          {gentleTip && !matchLit && (
            <motion.p
              key="gentle-tip"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center text-xs font-medium text-amber-200/90"
            >
              {gentleTip}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
