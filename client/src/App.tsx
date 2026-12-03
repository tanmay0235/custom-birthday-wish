import { useCallback, useEffect, useState } from 'react';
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

  async function handleStartCelebration(sessionToken: string): Promise<void> {
    try {
      window.sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, sessionToken);
    } catch {
      // Non-fatal in restricted storage environments
    }

    const questions = await fetchQuestions();
    setAppState({ kind: 'stage2_lock', questions, sessionToken });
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

  if (appState.kind === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAFC] px-6 text-center">
        <SealEmblem sealOrder={1} state="verifying" size="sm" className="mb-5" />
        <p className="font-serif text-xl italic tracking-wide text-slate-600">
          Synchronizing the clock…
        </p>
      </div>
    );
  }

  if (appState.kind === 'countdown_gate') {
    return (
      <CountdownGate
        initialStatus={appState.status}
        onStartCelebration={handleStartCelebration}
      />
    );
  }

  if (appState.kind === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFC] px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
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
  }

  if (appState.kind === 'stage_reveal') {
    const { payload } = appState;
    return (
      <StageRevealTransition
        skipCurtains
        onProceedToCake={() => setAppState({ kind: 'twilight_ceremony', payload })}
      />
    );
  }

  if (appState.kind === 'twilight_ceremony') {
    const { payload } = appState;
    return (
      <TwilightCeremonyStage
        sessionToken={payload.sessionToken}
        onReplayFromSeals={() => void handleReplayFromSeals()}
      />
    );
  }

  return (
    <ThreeQuestionLock
      questions={appState.questions}
      sessionToken={appState.sessionToken}
      onUnlocked={handleStage2Unlocked}
    />
  );
}
