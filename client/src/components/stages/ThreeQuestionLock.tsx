import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, verifyAnswers } from '../../services/api';
import type { PublicRiddle, QuestionId, SubmittedAnswer } from '../../types/api';
import { ambientMusic } from '../../utils/ambientMusic';
import {
  playGlassClinkSound,
  playSealErrorThud,
  playSealFollowUpChime,
  playSealStrikeSound,
  playSealUnlockChime,
  playWallCollapseSound,
} from '../../utils/soundEffects';
import { SoundToggleButton } from '../ui/SoundToggleButton';
import { SealEmblem, type SealVisualState } from '../visuals/SealEmblem';
import './ThreeQuestionLock.css';

interface ActiveFollowUp {
  readonly prompt: string;
  readonly hint: string;
}

export interface Stage2UnlockedPayload {
  readonly sessionToken: string;
  readonly expiresAt: string;
}

export interface ThreeQuestionLockProps {
  readonly questions: readonly PublicRiddle[];
  readonly sessionToken?: string | null;
  readonly onUnlocked: (payload: Stage2UnlockedPayload) => void;
}

type CrackLevel = 0 | 1 | 2 | 3;
type WallPhase = 'intact' | 'collapsing' | 'curtains_open';

interface GlassShardSpec {
  readonly id: string;
  readonly clipPath: string;
  readonly fallX: number;
  readonly rotateDeg: number;
  readonly delaySec: number;
}

/**
 * 14 interlocking tempered-glass shards covering 100% of the viewport cleanly
 * while intact, then bursting apart and tumbling downward after Seal 3 shatters.
 */
const GLASS_SHARDS: readonly GlassShardSpec[] = [
  // Top row (4 shards)
  { id: 'g1', clipPath: 'polygon(0% 0%, 28% 0%, 34% 24%, 14% 30%, 0% 22%)', fallX: -64, rotateDeg: -34, delaySec: 0.08 },
  { id: 'g2', clipPath: 'polygon(28% 0%, 53% 0%, 50% 26%, 34% 24%)', fallX: -22, rotateDeg: -22, delaySec: 0.14 },
  { id: 'g3', clipPath: 'polygon(53% 0%, 78% 0%, 72% 28%, 50% 26%)', fallX: 26, rotateDeg: 24, delaySec: 0.12 },
  { id: 'g4', clipPath: 'polygon(78% 0%, 100% 0%, 100% 26%, 84% 32%, 72% 28%)', fallX: 68, rotateDeg: 38, delaySec: 0.06 },
  // Upper-mid ring around center hub (4 shards)
  { id: 'g5', clipPath: 'polygon(0% 22%, 14% 30%, 34% 24%, 50% 46%, 22% 54%, 0% 52%)', fallX: -78, rotateDeg: -46, delaySec: 0.1 },
  { id: 'g6', clipPath: 'polygon(34% 24%, 50% 26%, 72% 28%, 50% 46%)', fallX: -12, rotateDeg: -52, delaySec: 0.02 },
  { id: 'g7', clipPath: 'polygon(72% 28%, 84% 32%, 100% 26%, 100% 54%, 76% 52%, 50% 46%)', fallX: 74, rotateDeg: 48, delaySec: 0.09 },
  { id: 'g8', clipPath: 'polygon(22% 54%, 50% 46%, 76% 52%, 62% 72%, 38% 70%)', fallX: 16, rotateDeg: 58, delaySec: 0.0 },
  // Lower-mid flanks (2 shards)
  { id: 'g9', clipPath: 'polygon(0% 52%, 22% 54%, 38% 70%, 18% 78%, 0% 76%)', fallX: -58, rotateDeg: -28, delaySec: 0.05 },
  { id: 'g10', clipPath: 'polygon(76% 52%, 100% 54%, 100% 78%, 80% 76%, 62% 72%)', fallX: 62, rotateDeg: 32, delaySec: 0.04 },
  // Bottom row (4 shards)
  { id: 'g11', clipPath: 'polygon(0% 76%, 18% 78%, 26% 100%, 0% 100%)', fallX: -48, rotateDeg: -42, delaySec: 0.01 },
  { id: 'g12', clipPath: 'polygon(18% 78%, 38% 70%, 52% 100%, 26% 100%)', fallX: -20, rotateDeg: -30, delaySec: 0.03 },
  { id: 'g13', clipPath: 'polygon(38% 70%, 62% 72%, 78% 100%, 52% 100%)', fallX: 24, rotateDeg: 34, delaySec: 0.02 },
  { id: 'g14', clipPath: 'polygon(62% 72%, 80% 76%, 100% 78%, 100% 100%, 78% 100%)', fallX: 54, rotateDeg: 44, delaySec: 0.0 },
];

/**
 * Tempered-glass spiderweb fracture paths radiating from center impact (500, 460):
 * - Stage 1: 6 primary radial fracture rays + inner concentric stress ring 1
 * - Stage 2: 6 secondary radial rays + concentric stress rings 2 & 3 + web links
 * - Stage 3: Outer concentric stress ring 4 + edge-to-edge full spiderweb shatter
 */
const WEB_STAGE_1_RADIALS: readonly string[] = [
  'M 500 460 L 486 382 L 504 298 L 488 188 L 516 0',
  'M 500 460 L 578 418 L 656 368 L 742 292 L 842 184',
  'M 500 460 L 594 494 L 696 518 L 812 562 L 1000 618',
  'M 500 460 L 518 548 L 492 648 L 522 764 L 512 1000',
  'M 500 460 L 414 504 L 324 558 L 222 612 L 0 688',
  'M 500 460 L 416 406 L 336 338 L 242 264 L 128 148',
];

const WEB_STAGE_1_RING: readonly string[] = [
  'M 486 382 L 548 394 L 578 418 L 594 494 L 546 534 L 518 548 L 452 540 L 414 504 L 404 446 L 416 406 Z',
];

const WEB_STAGE_2_RADIALS: readonly string[] = [
  'M 500 460 L 552 362 L 614 248 L 682 114 L 748 0',
  'M 500 460 L 604 446 L 734 422 L 866 394 L 1000 356',
  'M 500 460 L 564 538 L 642 642 L 732 768 L 856 1000',
  'M 500 460 L 434 552 L 352 664 L 268 802 L 182 1000',
  'M 500 460 L 386 458 L 258 438 L 124 414 L 0 382',
  'M 500 460 L 444 358 L 376 244 L 308 118 L 248 0',
];

const WEB_STAGE_2_RINGS: readonly string[] = [
  // Concentric stress ring 2
  'M 504 298 L 584 304 L 656 368 L 694 432 L 696 518 L 642 642 L 566 664 L 492 648 L 406 626 L 324 558 L 292 464 L 336 338 L 416 296 Z',
  // Concentric stress ring 3
  'M 488 188 L 614 248 L 742 292 L 818 404 L 812 562 L 732 768 L 618 784 L 522 764 L 352 664 L 222 612 L 182 438 L 242 264 L 376 244 Z',
];

const WEB_STAGE_3_FULL: readonly string[] = [
  // Outer concentric stress ring 4 + intense peripheral fracture branches
  'M 308 118 L 512 88 L 682 114 L 842 184 L 928 380 L 916 592 L 826 832 L 520 894 L 268 802 L 96 656 L 78 400 L 128 148 Z',
  'M 842 184 L 1000 96',
  'M 128 148 L 0 64',
  'M 222 612 L 118 826 L 0 924',
  'M 812 562 L 918 764 L 1000 882',
  'M 656 368 L 792 214 L 892 0',
  'M 336 338 L 198 184 L 96 0',
];

const BURST_SPARKS: readonly { readonly angle: number; readonly distance: number }[] = Array.from(
  { length: 14 },
  (_, index) => ({
    angle: (index * 360) / 14,
    distance: index % 2 === 0 ? 116 : 86,
  }),
);

function DualGlassFracturePaths({
  paths,
  baseWidth,
  highlightWidth,
  baseColor,
  duration,
}: {
  readonly paths: readonly string[];
  readonly baseWidth: number;
  readonly highlightWidth: number;
  readonly baseColor: string;
  readonly duration: number;
}) {
  return (
    <>
      {paths.map((d, index) => (
        <g key={d}>
          {/* Warm amber-gold inner fracture refraction */}
          <motion.path
            d={d}
            fill="none"
            stroke={baseColor}
            strokeWidth={baseWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1, opacity: 0.25 }}
            animate={{ strokeDashoffset: 0, opacity: 0.9 }}
            transition={{ duration, delay: index * 0.045, ease: 'easeOut' }}
          />
          {/* Razor-sharp white-gold tempered glass specular edge highlight */}
          <motion.path
            d={d}
            fill="none"
            stroke="rgba(255, 253, 244, 0.88)"
            strokeWidth={highlightWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1, opacity: 0.2 }}
            animate={{ strokeDashoffset: 0, opacity: 0.85 }}
            transition={{ duration, delay: index * 0.045 + 0.03, ease: 'easeOut' }}
          />
        </g>
      ))}
    </>
  );
}

export function ThreeQuestionLock({
  questions,
  sessionToken,
  onUnlocked,
}: ThreeQuestionLockProps) {
  const orderedQuestions = [...questions].sort((a, b) => a.order - b.order);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [verifiedAnswers, setVerifiedAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [inputValue, setInputValue] = useState<string>('');
  const [sealState, setSealState] = useState<SealVisualState>('locked');
  const [crackLevel, setCrackLevel] = useState<CrackLevel>(0);
  const [wallPhase, setWallPhase] = useState<WallPhase>('intact');
  const [strikeActive, setStrikeActive] = useState<boolean>(false);
  const [dissipateKey, setDissipateKey] = useState<number>(0);
  const [followUp, setFollowUp] = useState<ActiveFollowUp | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const timersRef = useRef<number[]>([]);

  const activeQuestion = orderedQuestions[currentIndex];

  function scheduleTimer(callback: () => void, delayMs: number): void {
    const id = window.setTimeout(callback, delayMs);
    timersRef.current.push(id);
  }

  function clearPendingTimers(): void {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }

  useEffect(() => {
    // Safely ensure /music/reveal.mp3 is playing if Stage 2 was entered directly
    ambientMusic.startMusic();
    return () => {
      clearPendingTimers();
    };
  }, []);

  if (!activeQuestion) {
    return null;
  }

  function triggerDissipateFeedback(message: string): void {
    clearPendingTimers();
    setStrikeActive(false);
    setDissipateKey((prev) => prev + 1);
    setSealState('shake_error');
    setErrorMessage(message);
    playSealErrorThud();

    scheduleTimer(() => {
      setSealState('locked');
    }, 640);
  }

  function triggerFollowUpPulse(nextPrompt: string, nextHint: string): void {
    clearPendingTimers();
    setStrikeActive(false);
    setFollowUp({ prompt: nextPrompt, hint: nextHint });
    setInputValue('');
    setShowHint(false);
    setErrorMessage(null);
    setSealState('follow_up_pulse');
    setPulseKey((prev) => prev + 1);
    playSealFollowUpChime();

    scheduleTimer(() => {
      setSealState('locked');
    }, 820);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (
      !activeQuestion ||
      sealState === 'verifying' ||
      sealState === 'unlocked' ||
      wallPhase !== 'intact'
    ) {
      return;
    }

    // Prime Web Audio context inside the user tap gesture so music starts smoothly on curtain open
    ambientMusic.primeOnGesture();

    const trimmed = inputValue.trim();
    if (trimmed.length === 0) {
      triggerDissipateFeedback('The effort dissipates — the seal holds firm. Try again.');
      return;
    }

    // Build strict progressive payload: [q1], then [q1, q2], then [q1, q2, q3]
    const progressivePayload: SubmittedAnswer[] = [];
    for (let idx = 0; idx < currentIndex; idx += 1) {
      const prior = orderedQuestions[idx];
      if (!prior) {
        continue;
      }
      const savedAnswer = verifiedAnswers[prior.id];
      if (!savedAnswer) {
        triggerDissipateFeedback('A prior seal must be broken first.');
        return;
      }
      progressivePayload.push({ questionId: prior.id, answer: savedAnswer });
    }
    progressivePayload.push({ questionId: activeQuestion.id, answer: trimmed });

    // Brief strike-impact pulse + golden rim flash while verifying
    setSealState('verifying');
    setStrikeActive(true);
    setErrorMessage(null);
    playSealStrikeSound();

    try {
      const data = await verifyAnswers(progressivePayload, sessionToken);

      // Seal 3 playful two-step follow-up twist (e.g. Chocolate -> second flavor)
      if (!data.allPassed && data.requiresFollowUp) {
        triggerFollowUpPulse(data.followUpPrompt, data.followUpHint);
        return;
      }

      const currentResult = data.results.find(
        (item) => item.questionId === activeQuestion.id,
      );

      if (!currentResult || !currentResult.correct) {
        triggerDissipateFeedback('The effort dissipates — the seal holds firm. Try again.');
        return;
      }

      // Current seal shatters open!
      setStrikeActive(false);
      const nextVerified: Partial<Record<QuestionId, string>> = {
        ...verifiedAnswers,
        [activeQuestion.id]: trimmed,
      };
      setVerifiedAnswers(nextVerified);
      setSealState('unlocked');
      setBurstKey((prev) => prev + 1);
      playSealUnlockChime(activeQuestion.order);

      if (data.allPassed) {
        // Seal 3 broken: full spiderweb glass shatter -> 14 falling glass shards -> velvet curtains part
        setCrackLevel(3);
        playGlassClinkSound(3);

        scheduleTimer(() => {
          setWallPhase('collapsing');
          playGlassClinkSound(3);
          playWallCollapseSound();
        }, 1050);

        scheduleTimer(() => {
          setWallPhase('curtains_open');
        }, 1900);

        scheduleTimer(() => {
          onUnlocked({
            sessionToken: data.sessionToken,
            expiresAt: data.expiresAt,
          });
        }, 3150);
        return;
      }

      // Seals 1 & 2: advance tempered-glass spiderweb fracture density with crisp glass-clink sound
      const nextCrack = Math.min(2, currentIndex + 1) as 1 | 2;
      setCrackLevel(nextCrack);
      playGlassClinkSound(nextCrack);

      const nextIndex = currentIndex + 1;
      scheduleTimer(() => {
        setCurrentIndex(nextIndex);
        setInputValue('');
        setFollowUp(null);
        setShowHint(false);
        setErrorMessage(null);
        setSealState('locked');
      }, 1750);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        triggerDissipateFeedback(error.message);
        return;
      }
      triggerDissipateFeedback('The effort dissipates — the seal holds firm. Try again.');
    }
  }

  const isErrorState = sealState === 'shake_error';
  const isVerifying = sealState === 'verifying';
  const isFollowUpPulse = sealState === 'follow_up_pulse';
  const isUnlocked = sealState === 'unlocked';
  const isCollapsing = wallPhase === 'collapsing' || wallPhase === 'curtains_open';
  const curtainsParting = wallPhase === 'curtains_open';

  const displayedPrompt = followUp ? followUp.prompt : activeQuestion.prompt;
  const displayedHint = followUp ? followUp.hint : activeQuestion.hint;

  return (
    <div className="seals-ritual-root">
      {/* Warm twilight sanctuary glow behind the velvet curtains */}
      <div className="seals-sanctuary-behind" aria-hidden="true" />

      {/* Velvet-indigo stage curtains behind the glass barrier; part smoothly after shards fall */}
      <div className="seals-curtain-layer" aria-hidden="true">
        <motion.div
          className="seals-curtain-panel seals-curtain-panel--left"
          initial={{ x: '0%' }}
          animate={{ x: curtainsParting ? '-100%' : '0%' }}
          transition={{ duration: 1.25, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="seals-curtain-trim" />
        </motion.div>
        <motion.div
          className="seals-curtain-panel seals-curtain-panel--right"
          initial={{ x: '0%' }}
          animate={{ x: curtainsParting ? '100%' : '0%' }}
          transition={{ duration: 1.25, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="seals-curtain-trim" />
        </motion.div>
      </div>

      {/* Full-Bleed Smoked Tempered-Glass Barrier + Spiderweb Fractures + 14 Falling Glass Shards */}
      <motion.div
        className="seals-stone-wall"
        aria-hidden="true"
        animate={
          strikeActive
            ? { scale: [1, 1.012, 1] }
            : crackLevel === 3 && !isCollapsing
              ? { x: [0, -4, 4, -3, 3, 0] }
              : { scale: 1, x: 0 }
        }
        transition={
          strikeActive
            ? { duration: 0.32, ease: 'easeOut' }
            : { duration: 0.45, ease: 'easeInOut' }
        }
      >
        {/* 14 interlocking tempered-glass shards that shatter and tumble downward after Seal 3 */}
        {GLASS_SHARDS.map((shard) => (
          <motion.div
            key={shard.id}
            className={`seals-stone-shard ${isCollapsing ? 'seals-stone-shard--falling' : ''}`}
            style={{ clipPath: shard.clipPath }}
            initial={false}
            animate={
              isCollapsing
                ? {
                    y: '115vh',
                    x: shard.fallX,
                    rotate: shard.rotateDeg,
                    opacity: 0,
                  }
                : { y: '0vh', x: 0, rotate: 0, opacity: 1 }
            }
            transition={{
              duration: 1.05,
              delay: shard.delaySec,
              ease: [0.42, 0, 0.85, 0.45],
            }}
          >
            <div className="seals-stone-vignette" />
          </motion.div>
        ))}

        {/* Warm sanctuary light refracting through the widening spiderweb cracks */}
        {!isCollapsing && (
          <motion.div
            className="seals-wall-crack-glow"
            animate={{
              opacity:
                crackLevel === 3
                  ? 0.95
                  : crackLevel === 2
                    ? 0.56
                    : crackLevel === 1
                      ? 0.3
                      : strikeActive
                        ? 0.3
                        : 0.08,
            }}
            transition={{ duration: 0.55 }}
          />
        )}

        {/* Intricate Tempered-Glass Spiderweb Fracture SVG (radials + concentric stress rings + white/gold highlights) */}
        {!isCollapsing && crackLevel > 0 && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="seals-fissures-svg"
          >
            <defs>
              <filter id="glass-spiderweb-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g filter="url(#glass-spiderweb-glow)">
              {/* Stage 1: 6 primary radial fracture rays + inner concentric stress ring */}
              <DualGlassFracturePaths
                paths={WEB_STAGE_1_RADIALS}
                baseWidth={crackLevel >= 2 ? 2.8 : 2.2}
                highlightWidth={1.1}
                baseColor="#f5c66c"
                duration={0.62}
              />
              <DualGlassFracturePaths
                paths={WEB_STAGE_1_RING}
                baseWidth={2.0}
                highlightWidth={0.95}
                baseColor="#e6c07b"
                duration={0.68}
              />

              {/* Stage 2: 6 secondary radial rays + concentric stress rings 2 & 3 */}
              {crackLevel >= 2 && (
                <>
                  <DualGlassFracturePaths
                    paths={WEB_STAGE_2_RADIALS}
                    baseWidth={crackLevel === 3 ? 3.1 : 2.4}
                    highlightWidth={1.15}
                    baseColor="#ffd682"
                    duration={0.68}
                  />
                  <DualGlassFracturePaths
                    paths={WEB_STAGE_2_RINGS}
                    baseWidth={2.2}
                    highlightWidth={1.0}
                    baseColor="#f7d288"
                    duration={0.75}
                  />
                </>
              )}

              {/* Stage 3: Full outer concentric stress ring + blazing white-gold shatter */}
              {crackLevel === 3 && (
                <DualGlassFracturePaths
                  paths={WEB_STAGE_3_FULL}
                  baseWidth={3.4}
                  highlightWidth={1.5}
                  baseColor="#fff2c8"
                  duration={0.5}
                />
              )}
            </g>
          </svg>
        )}
      </motion.div>

      {/* Discreet icon-only audio & music mute toggle */}
      <SoundToggleButton />

      {/* Main Ritual Foreground (fades away cleanly as the 14 glass shards fall) */}
      <motion.div
        className="seals-ritual-content"
        animate={
          isCollapsing
            ? { opacity: 0, scale: 0.94, y: 16 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        <header className="seals-ritual-header">
          <h1 className="seals-ritual-title">Sanctuary of the Three Seals</h1>
          <p className="seals-ritual-subtitle">Break all three seals to move ahead</p>
        </header>

        <div className="seals-progress-pill" aria-live="polite">
          <span className="seals-progress-dot" aria-hidden="true" />
          <span>
            Seal {currentIndex + 1} of {orderedQuestions.length}
          </span>
        </div>

        <main className="seals-ritual-card">
          <div className="seals-card-inner-frame" aria-hidden="true" />
          <div className="seals-card-top-gleam" aria-hidden="true" />

          <AnimatePresence mode="wait">
            <motion.section
              key={activeQuestion.id}
              initial={{ opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.985 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center text-center"
            >
              {/* Central Ornate Seal Emblem + Strike Flash / Dissipation / Shatter Burst */}
              <motion.div
                className="relative mb-5 flex items-center justify-center"
                animate={strikeActive ? { scale: [1, 1.08, 0.98, 1] } : { scale: 1 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              >
                {strikeActive && (
                  <motion.div
                    className="seals-strike-ring"
                    initial={{ scale: 0.84, opacity: 0.95 }}
                    animate={{ scale: 1.18, opacity: 0.4 }}
                    transition={{ duration: 0.42, ease: 'easeOut' }}
                    aria-hidden="true"
                  />
                )}

                {dissipateKey > 0 && isErrorState && (
                  <motion.div
                    key={`dissipate-${dissipateKey}`}
                    className="seals-dissipate-ring"
                    initial={{ scale: 1.05, opacity: 0.85 }}
                    animate={{ scale: 1.42, opacity: 0 }}
                    transition={{ duration: 0.62, ease: 'easeOut' }}
                    aria-hidden="true"
                  />
                )}

                {pulseKey > 0 && isFollowUpPulse && (
                  <div
                    key={`pulse-${pulseKey}`}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <motion.div
                      className="h-48 w-48 rounded-full border border-brass-200/75 shadow-goldGlow"
                      initial={{ scale: 0.78, opacity: 0.9 }}
                      animate={{ scale: 1.48, opacity: 0 }}
                      transition={{ duration: 0.78, ease: 'easeOut' }}
                    />
                  </div>
                )}

                {burstKey > 0 && isUnlocked && (
                  <div
                    key={burstKey}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <motion.div
                      className="h-48 w-48 rounded-full border border-brass-200/85 shadow-goldGlow"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: [0.6, 2.15], opacity: [0, 0.95, 0] }}
                      transition={{ duration: 1.1, delay: 0.3, ease: 'easeOut' }}
                    />
                    {BURST_SPARKS.map((spark) => {
                      const rad = (spark.angle * Math.PI) / 180;
                      const tx = Math.cos(rad) * (spark.distance * 1.18);
                      const ty = Math.sin(rad) * (spark.distance * 1.18);
                      return (
                        <motion.span
                          key={spark.angle}
                          className="absolute h-1.5 w-1.5 rounded-full bg-brass-200 shadow-[0_0_12px_rgba(248,223,160,0.95)]"
                          initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                          animate={{ x: tx, y: ty, scale: [0, 1.3, 0], opacity: [0, 1, 0] }}
                          transition={{ duration: 0.95, delay: 0.3, ease: 'easeOut' }}
                        />
                      );
                    })}
                  </div>
                )}

                <SealEmblem sealOrder={activeQuestion.order} state={sealState} />
              </motion.div>

              <h2 className="font-serif text-2xl font-semibold tracking-wide text-brass-200 sm:text-3xl">
                {activeQuestion.sealTitle}
              </h2>

              <AnimatePresence mode="wait">
                <motion.p
                  key={followUp ? `followup-${pulseKey}` : `prompt-${activeQuestion.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-3 max-w-md font-serif text-xl leading-relaxed text-[#ece4d4]/95 sm:text-[1.35rem]"
                >
                  {displayedPrompt}
                </motion.p>
              </AnimatePresence>

              {/* Collapsible Hint Toggle */}
              <div className="mt-3.5 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  aria-expanded={showHint}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-wider text-brass-300/75 transition hover:text-brass-200 focus:outline-none focus:ring-2 focus:ring-brass-400/40"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="10" cy="10" r="7.5" />
                    <path d="M10 9v4" />
                    <circle cx="10" cy="6.5" r="0.5" fill="currentColor" />
                  </svg>
                  <span>{showHint ? 'Conceal hint' : 'Reveal whispered hint'}</span>
                </button>

                <AnimatePresence initial={false}>
                  {showHint && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <p className="mt-2 max-w-sm rounded-xl border border-brass-400/20 bg-twilight-950/65 px-4 py-2.5 font-serif text-base italic text-brass-200/85">
                        {displayedHint}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Answer Form (strictly no autoFocus or programmatic .focus()) */}
              <form onSubmit={handleSubmit} className="mt-6 w-full max-w-md" noValidate>
                <label htmlFor={`seal-answer-${activeQuestion.id}`} className="sr-only">
                  Answer for {activeQuestion.sealTitle}
                </label>
                <input
                  id={`seal-answer-${activeQuestion.id}`}
                  type="text"
                  value={inputValue}
                  onChange={(event) => {
                    setInputValue(event.target.value);
                    if (errorMessage) {
                      setErrorMessage(null);
                    }
                  }}
                  disabled={isVerifying || isUnlocked}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={
                    followUp ? 'Whisper my second flavor…' : 'Whisper your answer…'
                  }
                  className={`seals-answer-input ${
                    isErrorState
                      ? 'seals-answer-input--dissipated'
                      : isUnlocked || isFollowUpPulse
                        ? 'seals-answer-input--unlocked'
                        : ''
                  }`}
                />

                <div className="mt-2.5 min-h-[1.5rem]" role="status" aria-live="polite">
                  {errorMessage && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="font-serif text-base italic text-amber-200/85"
                    >
                      {errorMessage}
                    </motion.p>
                  )}
                  {isFollowUpPulse && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="font-serif text-base italic tracking-wide text-brass-200"
                    >
                      Almost there—one more scoop to shatter the final seal…
                    </motion.p>
                  )}
                  {isUnlocked && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="font-serif text-base italic tracking-wide text-brass-200"
                    >
                      {activeQuestion.order === 3
                        ? 'The glass barrier shatters into twilight shards…'
                        : 'Spiderweb cracks spread across the obsidian glass…'}
                    </motion.p>
                  )}
                </div>

                <motion.button
                  type="submit"
                  disabled={isVerifying || isUnlocked}
                  whileHover={isVerifying || isUnlocked ? undefined : { scale: 1.015 }}
                  whileTap={isVerifying || isUnlocked ? undefined : { scale: 0.98 }}
                  className="seals-break-btn"
                >
                  {isVerifying
                    ? 'Striking the Seal…'
                    : isUnlocked
                      ? 'Seal Shattered'
                      : 'Break the Seal'}
                </motion.button>
              </form>
            </motion.section>
          </AnimatePresence>
        </main>
      </motion.div>
    </div>
  );
}
