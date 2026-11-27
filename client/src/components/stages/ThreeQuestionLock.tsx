import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, verifyAnswers } from '../../services/api';
import type { PublicRiddle, QuestionId, SubmittedAnswer } from '../../types/api';
import {
  isSoundMuted,
  playSealErrorThud,
  playSealFollowUpChime,
  playSealUnlockChime,
  toggleSoundMuted,
} from '../../utils/soundEffects';
import { SealEmblem, type SealVisualState } from '../visuals/SealEmblem';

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
  readonly onUnlocked: (payload: Stage2UnlockedPayload) => void;
}

interface AmbientParticle {
  readonly id: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly durationSec: number;
  readonly delaySec: number;
  readonly opacity: number;
}

const AMBIENT_PARTICLES: readonly AmbientParticle[] = [
  { id: 1, leftPct: 8, topPct: 18, sizePx: 2.5, durationSec: 9, delaySec: 0, opacity: 0.45 },
  { id: 2, leftPct: 16, topPct: 72, sizePx: 3, durationSec: 12, delaySec: 1.5, opacity: 0.35 },
  { id: 3, leftPct: 24, topPct: 34, sizePx: 2, durationSec: 10, delaySec: 3, opacity: 0.5 },
  { id: 4, leftPct: 33, topPct: 86, sizePx: 3.5, durationSec: 13, delaySec: 0.8, opacity: 0.3 },
  { id: 5, leftPct: 44, topPct: 14, sizePx: 2, durationSec: 11, delaySec: 2.2, opacity: 0.45 },
  { id: 6, leftPct: 58, topPct: 22, sizePx: 2.5, durationSec: 9.5, delaySec: 4, opacity: 0.4 },
  { id: 7, leftPct: 68, topPct: 78, sizePx: 3, durationSec: 14, delaySec: 1.2, opacity: 0.35 },
  { id: 8, leftPct: 77, topPct: 28, sizePx: 2, durationSec: 10.5, delaySec: 2.8, opacity: 0.5 },
  { id: 9, leftPct: 86, topPct: 62, sizePx: 3.5, durationSec: 12.5, delaySec: 0.5, opacity: 0.38 },
  { id: 10, leftPct: 92, topPct: 19, sizePx: 2, durationSec: 8.5, delaySec: 3.5, opacity: 0.45 },
  { id: 11, leftPct: 12, topPct: 48, sizePx: 2, durationSec: 11.5, delaySec: 2, opacity: 0.32 },
  { id: 12, leftPct: 82, topPct: 88, sizePx: 2.5, durationSec: 10, delaySec: 1.8, opacity: 0.4 },
];

const BURST_SPARKS: readonly { readonly angle: number; readonly distance: number }[] = Array.from(
  { length: 14 },
  (_, index) => ({
    angle: (index * 360) / 14,
    distance: index % 2 === 0 ? 112 : 84,
  }),
);

const SEAL_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Seal I',
  2: 'Seal II',
  3: 'Seal III',
};

const SEAL_ROMAN: Record<1 | 2 | 3, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

export function ThreeQuestionLock({ questions, onUnlocked }: ThreeQuestionLockProps) {
  const orderedQuestions = [...questions].sort((a, b) => a.order - b.order);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [verifiedAnswers, setVerifiedAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [unlockedIds, setUnlockedIds] = useState<ReadonlySet<QuestionId>>(() => new Set());
  const [inputValue, setInputValue] = useState<string>('');
  const [sealState, setSealState] = useState<SealVisualState>('locked');
  const [followUp, setFollowUp] = useState<ActiveFollowUp | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [burstKey, setBurstKey] = useState<number>(0);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const errorResetTimerRef = useRef<number | null>(null);
  const pulseResetTimerRef = useRef<number | null>(null);

  const activeQuestion = orderedQuestions[currentIndex];

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (errorResetTimerRef.current !== null) {
        window.clearTimeout(errorResetTimerRef.current);
      }
      if (pulseResetTimerRef.current !== null) {
        window.clearTimeout(pulseResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (sealState === 'locked') {
      inputRef.current?.focus();
    }
  }, [currentIndex, sealState]);

  if (!activeQuestion) {
    return null;
  }

  function clearPendingTimers(): void {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (errorResetTimerRef.current !== null) {
      window.clearTimeout(errorResetTimerRef.current);
      errorResetTimerRef.current = null;
    }
    if (pulseResetTimerRef.current !== null) {
      window.clearTimeout(pulseResetTimerRef.current);
      pulseResetTimerRef.current = null;
    }
  }

  function triggerFollowUpPulse(nextPrompt: string, nextHint: string): void {
    clearPendingTimers();
    setFollowUp({ prompt: nextPrompt, hint: nextHint });
    setInputValue('');
    setShowHint(false);
    setErrorMessage(null);
    setSealState('follow_up_pulse');
    setPulseKey((prev) => prev + 1);
    playSealFollowUpChime();

    pulseResetTimerRef.current = window.setTimeout(() => {
      setSealState('locked');
      inputRef.current?.focus();
    }, 820);
  }

  function triggerShakeError(message: string): void {
    clearPendingTimers();
    setSealState('shake_error');
    setErrorMessage(message);
    playSealErrorThud();

    errorResetTimerRef.current = window.setTimeout(() => {
      setSealState('locked');
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 620);
  }

  function handleToggleSound(): void {
    const nextMuted = toggleSoundMuted();
    setMuted(nextMuted);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!activeQuestion || sealState === 'verifying' || sealState === 'unlocked') {
      return;
    }

    const trimmed = inputValue.trim();
    if (trimmed.length === 0) {
      triggerShakeError('Inscribe an answer before testing the seal.');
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
        triggerShakeError('A prior seal must be verified first.');
        return;
      }
      progressivePayload.push({ questionId: prior.id, answer: savedAnswer });
    }
    progressivePayload.push({ questionId: activeQuestion.id, answer: trimmed });

    setSealState('verifying');
    setErrorMessage(null);

    try {
      const data = await verifyAnswers(progressivePayload);

      // Seal 3 playful two-step follow-up twist (e.g. Chocolate -> ask for second choice)
      if (!data.allPassed && data.requiresFollowUp) {
        triggerFollowUpPulse(data.followUpPrompt, data.followUpHint);
        return;
      }

      const currentResult = data.results.find(
        (item) => item.questionId === activeQuestion.id,
      );

      if (!currentResult || !currentResult.correct) {
        triggerShakeError('The wax holds fast. Whisper another answer.');
        return;
      }

      // Current seal broke open
      const nextVerified: Partial<Record<QuestionId, string>> = {
        ...verifiedAnswers,
        [activeQuestion.id]: trimmed,
      };
      setVerifiedAnswers(nextVerified);
      setUnlockedIds((prev) => {
        const updated = new Set(prev);
        updated.add(activeQuestion.id);
        return updated;
      });
      setSealState('unlocked');
      setBurstKey((prev) => prev + 1);
      playSealUnlockChime(activeQuestion.order);

      if (data.allPassed) {
        transitionTimerRef.current = window.setTimeout(() => {
          onUnlocked({
            sessionToken: data.sessionToken,
            expiresAt: data.expiresAt,
          });
        }, 2150);
        return;
      }

      const nextIndex = currentIndex + 1;
      transitionTimerRef.current = window.setTimeout(() => {
        setCurrentIndex(nextIndex);
        setInputValue('');
        setFollowUp(null);
        setShowHint(false);
        setErrorMessage(null);
        setSealState('locked');
      }, 1750);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        triggerShakeError(error.message);
        return;
      }
      triggerShakeError('An unexpected disturbance interrupted the seal. Please try again.');
    }
  }

  const isErrorState = sealState === 'shake_error';
  const isVerifying = sealState === 'verifying';
  const isFollowUpPulse = sealState === 'follow_up_pulse';
  const isUnlocked = sealState === 'unlocked';

  const displayedPrompt = followUp ? followUp.prompt : activeQuestion.prompt;
  const displayedHint = followUp ? followUp.hint : activeQuestion.hint;

  return (
    <div className="sanctuary-backdrop relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      {/* Subtle drifting ambient twilight particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {AMBIENT_PARTICLES.map((particle) => (
          <motion.span
            key={particle.id}
            className="absolute rounded-full bg-brass-200"
            style={{
              left: `${particle.leftPct}%`,
              top: `${particle.topPct}%`,
              width: `${particle.sizePx}px`,
              height: `${particle.sizePx}px`,
              boxShadow: '0 0 10px rgba(230, 197, 128, 0.55)',
            }}
            animate={{
              y: [0, -24, 6, 0],
              opacity: [particle.opacity * 0.4, particle.opacity, particle.opacity * 0.35],
              scale: [0.85, 1.25, 0.9],
            }}
            transition={{
              duration: particle.durationSec,
              delay: particle.delaySec,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Sound mute/unmute toggle in top-right corner */}
      <div className="fixed right-4 top-4 z-30 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={handleToggleSound}
          aria-pressed={!muted}
          aria-label={muted ? 'Unmute sanctuary sound effects' : 'Mute sanctuary sound effects'}
          className="group flex items-center gap-2 rounded-full border border-brass-400/25 bg-twilight-900/70 px-3.5 py-2 text-xs font-medium tracking-wider text-brass-200/90 backdrop-blur-md transition hover:border-brass-300/50 hover:bg-twilight-850/85 hover:text-brass-200 focus:outline-none focus:ring-2 focus:ring-brass-400/50"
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

      <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
        {/* 3-Seal Constellation Stepper Header */}
        <header className="mb-8 w-full max-w-md" aria-label="Three-seal progress">
          <p className="mb-4 text-center font-serif text-sm italic tracking-[0.22em] text-brass-300/80 uppercase">
            Sanctuary of the Three Seals
          </p>

          <ol className="relative flex items-center justify-between px-4">
            {/* Base constellation hairline */}
            <div
              className="pointer-events-none absolute left-10 right-10 top-5 h-px bg-gradient-to-r from-brass-500/20 via-brass-400/35 to-brass-500/20"
              aria-hidden="true"
            />
            {/* Illuminated constellation progress track */}
            <motion.div
              className="pointer-events-none absolute left-10 top-5 h-px bg-gradient-to-r from-brass-300 via-brass-200 to-brass-400 shadow-[0_0_12px_rgba(245,226,184,0.85)]"
              initial={false}
              animate={{
                width:
                  unlockedIds.size >= 2
                    ? 'calc(100% - 5rem)'
                    : unlockedIds.size === 1
                      ? 'calc(50% - 2.5rem)'
                      : '0%',
              }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              aria-hidden="true"
            />

            {orderedQuestions.map((question, idx) => {
              const stepUnlocked = unlockedIds.has(question.id);
              const stepCurrent = idx === currentIndex;

              return (
                <li key={question.id} className="relative z-10 flex flex-col items-center gap-2">
                  <motion.div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border font-serif text-base font-semibold transition-colors ${
                      stepUnlocked
                        ? 'border-brass-200 bg-brass-400/25 text-brass-200 shadow-goldGlow'
                        : stepCurrent
                          ? 'border-brass-300/80 bg-twilight-900/95 text-brass-200 shadow-[0_0_22px_rgba(212,166,84,0.35)]'
                          : 'border-white/15 bg-twilight-950/90 text-slate-400/75'
                    }`}
                    animate={
                      stepCurrent && !stepUnlocked
                        ? { scale: [1, 1.07, 1] }
                        : { scale: 1 }
                    }
                    transition={
                      stepCurrent && !stepUnlocked
                        ? { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0.3 }
                    }
                  >
                    {stepUnlocked ? (
                      <svg
                        viewBox="0 0 20 20"
                        className="h-4 w-4 text-brass-200"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4.5 10.5L8.2 14.2L15.5 6.5" />
                      </svg>
                    ) : (
                      SEAL_ROMAN[question.order]
                    )}
                  </motion.div>

                  <span
                    className={`text-[11px] font-medium tracking-[0.2em] uppercase transition-colors ${
                      stepUnlocked
                        ? 'text-brass-200'
                        : stepCurrent
                          ? 'text-brass-300/95'
                          : 'text-slate-500'
                    }`}
                  >
                    {SEAL_LABELS[question.order]}
                  </span>
                </li>
              );
            })}
          </ol>
        </header>

        {/* Glassmorphic Sanctuary Card with heirloom brass filigree framing */}
        <main className="relative w-full overflow-hidden rounded-[2rem] border border-brass-400/25 bg-gradient-to-b from-twilight-900/78 via-twilight-900/68 to-twilight-950/85 p-7 shadow-sanctuary backdrop-blur-2xl sm:p-11">
          {/* Inner hairline frame */}
          <div
            className="pointer-events-none absolute inset-3 rounded-[1.45rem] border border-brass-300/12"
            aria-hidden="true"
          />

          {/* Top & bottom gilded edge highlights */}
          <div
            className="pointer-events-none absolute inset-x-14 top-0 h-px bg-gradient-to-r from-transparent via-brass-200/75 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-20 bottom-0 h-px bg-gradient-to-r from-transparent via-brass-400/35 to-transparent"
            aria-hidden="true"
          />

          {/* Ornate corner brass flourishes */}
          {(['top-4 left-4', 'top-4 right-4 -scale-x-100', 'bottom-4 left-4 -scale-y-100', 'bottom-4 right-4 -scale-x-100 -scale-y-100'] as const).map(
            (cornerClass) => (
              <svg
                key={cornerClass}
                viewBox="0 0 28 28"
                className={`pointer-events-none absolute h-6 w-6 text-brass-300/45 ${cornerClass}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                aria-hidden="true"
              >
                <path d="M 2 20 L 2 6 Q 2 2 6 2 L 20 2" />
                <circle cx="6.5" cy="6.5" r="1.4" fill="currentColor" stroke="none" />
              </svg>
            ),
          )}

          {/* Reactive warm sanctuary light bloom behind the seal */}
          <motion.div
            className="pointer-events-none absolute left-1/2 top-24 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl"
            aria-hidden="true"
            animate={{
              backgroundColor: isErrorState
                ? 'rgba(215, 58, 72, 0.2)'
                : isUnlocked
                  ? 'rgba(248, 206, 114, 0.32)'
                  : isFollowUpPulse
                    ? 'rgba(244, 198, 108, 0.24)'
                    : 'rgba(212, 166, 84, 0.11)',
              scale: isUnlocked ? [1, 1.45, 1.18] : 1,
            }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
          />

          <AnimatePresence mode="wait">
            <motion.section
              key={activeQuestion.id}
              initial={{ opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.985 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center text-center"
            >
              {/* Seal Emblem + Dramatic Golden Unlock Burst / Follow-up Pulse */}
              <div className="relative mb-6 flex items-center justify-center">
                {pulseKey > 0 && isFollowUpPulse && (
                  <div
                    key={`pulse-${pulseKey}`}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <motion.div
                      className="h-44 w-44 rounded-full border border-brass-200/75 shadow-goldGlow"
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
              </div>

              {/* Poetic Seal Header & Prompt */}
              <span className="mb-2 text-[11px] font-medium tracking-[0.26em] text-brass-300/80 uppercase">
                Seal {SEAL_ROMAN[activeQuestion.order]} of III
                {followUp ? ' · Second Choice' : ''}
              </span>

              <h1 className="font-serif text-3xl font-semibold tracking-wide text-brass-200 sm:text-4xl">
                {activeQuestion.sealTitle}
              </h1>

              <AnimatePresence mode="wait">
                <motion.p
                  key={followUp ? `followup-${pulseKey}` : `prompt-${activeQuestion.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 max-w-md font-serif text-xl leading-relaxed text-[#ece4d4]/95 sm:text-[1.4rem]"
                >
                  {displayedPrompt}
                </motion.p>
              </AnimatePresence>

              {/* Collapsible Hint Toggle */}
              <div className="mt-4 flex flex-col items-center">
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
                      <p className="mt-2 max-w-sm rounded-xl border border-brass-400/20 bg-twilight-950/60 px-4 py-2.5 font-serif text-base italic text-brass-200/85">
                        {displayedHint}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Animated Answer Form */}
              <form onSubmit={handleSubmit} className="mt-7 w-full max-w-md" noValidate>
                <motion.div
                  animate={
                    isErrorState
                      ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                  className="relative"
                >
                  <label htmlFor={`seal-answer-${activeQuestion.id}`} className="sr-only">
                    Answer for {activeQuestion.sealTitle}
                  </label>
                  <input
                    ref={inputRef}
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
                    className={`w-full rounded-2xl border bg-twilight-950/80 px-5 py-3.5 text-center font-serif text-xl tracking-wide text-[#f7f0e2] placeholder:font-serif placeholder:italic placeholder:text-slate-400/60 transition-all focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 ${
                      isErrorState
                        ? 'border-rose-400/80 shadow-crimsonGlow ring-2 ring-rose-500/35'
                        : isUnlocked || isFollowUpPulse
                          ? 'border-brass-300/90 shadow-goldGlow ring-2 ring-brass-300/35'
                          : 'border-brass-400/30 focus:border-brass-300/80 focus:shadow-[0_0_24px_rgba(212,166,84,0.22)] focus:ring-2 focus:ring-brass-400/25'
                    }`}
                  />
                </motion.div>

                {/* Status / Feedback line */}
                <div className="mt-3 min-h-[1.5rem]" role="status" aria-live="polite">
                  {errorMessage && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm font-medium text-rose-300"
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
                        ? 'All three seals have broken open… entering the sanctuary.'
                        : `${SEAL_LABELS[activeQuestion.order]} breaks open in golden light…`}
                    </motion.p>
                  )}
                </div>

                <motion.button
                  type="submit"
                  disabled={isVerifying || isUnlocked}
                  whileHover={isVerifying || isUnlocked ? undefined : { scale: 1.015 }}
                  whileTap={isVerifying || isUnlocked ? undefined : { scale: 0.985 }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-brass-300/45 bg-gradient-to-b from-brass-400/90 via-brass-500/90 to-brass-600/95 px-6 py-3.5 text-sm font-semibold tracking-[0.2em] text-twilight-950 uppercase shadow-[0_10px_30px_-8px_rgba(212,166,84,0.45)] transition hover:from-brass-300 hover:via-brass-400 hover:to-brass-500 focus:outline-none focus:ring-2 focus:ring-brass-300/70 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isVerifying
                    ? 'Testing the Seal…'
                    : isUnlocked
                      ? 'Seal Unsealed'
                      : `Break ${SEAL_LABELS[activeQuestion.order]}`}
                </motion.button>
              </form>
            </motion.section>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
