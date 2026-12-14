import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SmokeTransitionVeil,
  type SmokeVeilPhase,
} from './components/shared/SmokeTransitionVeil';
import { CountdownGate } from './components/stages/CountdownGate';
import { StageRevealTransition } from './components/stages/StageRevealTransition';
import {
  ThreeQuestionLock,
  type Stage2UnlockedPayload,
} from './components/stages/ThreeQuestionLock';
import { TwilightCeremonyStage } from './components/stages/TwilightCeremonyStage';
import { SealEmblem } from './components/visuals/SealEmblem';
import { ApiError, fetchCountdownStatus, fetchQuestions } from './services/api';
import type { CountdownStatus, PublicRiddle } from './types/api';
import { ambientMusic } from './utils/ambientMusic';

const SESSION_TOKEN_STORAGE_KEY = 'birthday_sanctuary_session_token';
const SMOKE_PEAK_COVERAGE_MS = 700;

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

type AppState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'countdown_gate'; readonly status: CountdownStatus }
  | { readonly kind: 'error'; readonly message: string }
  | {
      readonly kind: 'stage2_lock';
      readonly questions: readonly PublicRiddle[];
      readonly sessionToken: string | null;
    }
  | { readonly kind: 'stage_reveal'; readonly payload: Stage2UnlockedPayload }
  | { readonly kind: 'twilight_ceremony'; readonly payload: Stage2UnlockedPayload };

export default function App() {
  const [appState, setAppState] = useState<AppState>({ kind: 'loading' });
  const [smokePhase, setSmokePhase] = useState<SmokeVeilPhase>('idle');
  const smokeStartedAtRef = useRef<number | null>(null);

  const loadGate = useCallback(async () => {
    setAppState({ kind: 'loading' });
    try {
      const status = await fetchCountdownStatus();
      setAppState({ kind: 'countdown_gate', status });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to reach the celebration server. Please try again.';
      setAppState({ kind: 'error', message });
    }
  }, []);

  useEffect(() => {
    void loadGate();
  }, [loadGate]);

  const handleBeginSmokeTransition = useCallback((): void => {
    smokeStartedAtRef.current = performance.now();
    setSmokePhase('enveloping');
  }, []);

  const handleCancelSmokeTransition = useCallback((): void => {
    smokeStartedAtRef.current = null;
    setSmokePhase((current) => (current === 'enveloping' ? 'parting' : 'idle'));
  }, []);

  const handleSmokePartingComplete = useCallback((): void => {
    smokeStartedAtRef.current = null;
    setSmokePhase('idle');
  }, []);

  async function handleStartCelebration(sessionToken: string): Promise<void> {
    try {
      window.sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, sessionToken);
    } catch {
      // Non-fatal in restricted storage environments
    }

    const questions = await fetchQuestions();

    // Hold the stage swap until the smoke clouds reach full peak coverage (~700ms)
    const startedAt = smokeStartedAtRef.current;
    if (startedAt !== null) {
      const elapsed = performance.now() - startedAt;
      const remainingToPeak = Math.max(0, SMOKE_PEAK_COVERAGE_MS - elapsed);
      if (remainingToPeak > 0) {
        await delayMs(remainingToPeak);
      }
    }

    setAppState({ kind: 'stage2_lock', questions, sessionToken });

    // Let React paint the stone wall behind peak smoke before parting outward
    await delayMs(45);
    setSmokePhase('parting');
  }

  function handleStage2Unlocked(payload: Stage2UnlockedPayload): void {
    try {
      window.sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, payload.sessionToken);
    } catch {
      // Non-fatal in restricted storage environments
    }
    setAppState({ kind: 'stage_reveal', payload });
  }

  async function handleReplayFromSeals(): Promise<void> {
    ambientMusic.startMusic();
    try {
      const questions = await fetchQuestions();
      let storedToken: string | null = null;
      try {
        storedToken = window.sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
      } catch {
        storedToken = null;
      }
      setAppState({ kind: 'stage2_lock', questions, sessionToken: storedToken });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.code === 'COUNTDOWN_LOCKED') {
        await loadGate();
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to reload the Sanctuary of Three Seals.';
      setAppState({ kind: 'error', message });
    }
  }

  let stageView: JSX.Element;

  if (appState.kind === 'loading') {
    stageView = (
      <div className="flex min-h-[100vh] min-h-[100dvh] flex-col items-center justify-start overflow-x-hidden overflow-y-auto bg-[#FAFAFC] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] text-center">
        <div className="my-auto flex flex-col items-center">
          <SealEmblem sealOrder={1} state="verifying" size="sm" className="mb-5" />
          <p className="font-serif text-xl italic tracking-wide text-slate-600">
            Synchronizing the clock…
          </p>
        </div>
      </div>
    );
  } else if (appState.kind === 'countdown_gate') {
    stageView = (
      <CountdownGate
        initialStatus={appState.status}
        onBeginSmokeTransition={handleBeginSmokeTransition}
        onCancelSmokeTransition={handleCancelSmokeTransition}
        onStartCelebration={handleStartCelebration}
      />
    );
  } else if (appState.kind === 'error') {
    stageView = (
      <div className="flex min-h-[100vh] min-h-[100dvh] flex-col items-center justify-start overflow-x-hidden overflow-y-auto bg-[#FAFAFC] px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="my-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
          <h1 className="font-serif text-3xl font-semibold text-slate-900">
            Connection Interrupted
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{appState.message}</p>
          <button
            type="button"
            onClick={() => void loadGate()}
            className="mt-6 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-slate-800"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  } else if (appState.kind === 'stage_reveal') {
    const { payload } = appState;
    stageView = (
      <StageRevealTransition
        skipCurtains
        onProceedToCake={() => setAppState({ kind: 'twilight_ceremony', payload })}
      />
    );
  } else if (appState.kind === 'twilight_ceremony') {
    const { payload } = appState;
    stageView = (
      <TwilightCeremonyStage
        sessionToken={payload.sessionToken}
        onReplayFromSeals={() => void handleReplayFromSeals()}
      />
    );
  } else {
    stageView = (
      <ThreeQuestionLock
        questions={appState.questions}
        sessionToken={appState.sessionToken}
        onUnlocked={handleStage2Unlocked}
      />
    );
  }

  return (
    <>
      {stageView}
      <SmokeTransitionVeil
        phase={smokePhase}
        onPartingComplete={handleSmokePartingComplete}
      />
    </>
  );
}
