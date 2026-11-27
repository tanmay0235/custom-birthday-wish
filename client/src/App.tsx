import { useCallback, useEffect, useState } from 'react';
import { StageRevealTransition } from './components/stages/StageRevealTransition';
import {
  ThreeQuestionLock,
  type Stage2UnlockedPayload,
} from './components/stages/ThreeQuestionLock';
import { TwilightCeremonyStage } from './components/stages/TwilightCeremonyStage';
import { SealEmblem } from './components/visuals/SealEmblem';
import { ApiError, fetchCountdownStatus, fetchQuestions } from './services/api';
import type { CountdownStatus, PublicRiddle } from './types/api';

const SESSION_TOKEN_STORAGE_KEY = 'birthday_sanctuary_session_token';

type AppState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'countdown_locked'; readonly status: CountdownStatus }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'stage2_lock'; readonly questions: readonly PublicRiddle[] }
  | { readonly kind: 'stage_reveal'; readonly payload: Stage2UnlockedPayload }
  | { readonly kind: 'twilight_ceremony'; readonly payload: Stage2UnlockedPayload };

function formatRemainingDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>({ kind: 'loading' });

  const loadStage2 = useCallback(async () => {
    setAppState({ kind: 'loading' });
    try {
      const status = await fetchCountdownStatus();
      if (!status.unlocked) {
        setAppState({ kind: 'countdown_locked', status });
        return;
      }
      const questions = await fetchQuestions();
      setAppState({ kind: 'stage2_lock', questions });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.code === 'COUNTDOWN_LOCKED') {
        try {
          const status = await fetchCountdownStatus();
          setAppState({ kind: 'countdown_locked', status });
          return;
        } catch {
          // Fall through to generic error message
        }
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to initialize the Sanctuary of Three Seals.';
      setAppState({ kind: 'error', message });
    }
  }, []);

  useEffect(() => {
    void loadStage2();
  }, [loadStage2]);

  function handleStage2Unlocked(payload: Stage2UnlockedPayload): void {
    try {
      window.sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, payload.sessionToken);
    } catch {
      // Non-fatal in restricted storage environments
    }
    setAppState({ kind: 'stage_reveal', payload });
  }

  if (appState.kind === 'loading') {
    return (
      <div className="sanctuary-backdrop flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <SealEmblem sealOrder={1} state="verifying" size="sm" className="mb-5" />
        <p className="font-serif text-xl italic tracking-wide text-brass-200/85">
          Awakening the Sanctuary…
        </p>
      </div>
    );
  }

  if (appState.kind === 'countdown_locked') {
    return (
      <div className="sanctuary-backdrop flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg rounded-3xl border border-brass-400/25 bg-twilight-900/70 p-8 text-center shadow-sanctuary backdrop-blur-xl">
          <div className="mb-5 flex justify-center">
            <SealEmblem sealOrder={3} state="locked" size="sm" />
          </div>
          <p className="text-xs font-medium tracking-[0.24em] text-brass-300/80 uppercase">
            Stage 1 Gate Active
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-brass-200">
            The Seals Sleep Until Midnight
          </h1>
          <p className="mt-3 font-serif text-lg text-slate-300/90">
            Remaining time: {formatRemainingDuration(appState.status.remainingMs)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Target unlock: {appState.status.targetTimeIso}
          </p>
          {import.meta.env.DEV && (
            <p className="mt-4 rounded-xl border border-brass-400/20 bg-twilight-950/70 px-4 py-3 text-xs leading-relaxed text-brass-200/80">
              Dev tip: Set <code className="text-brass-200">UNLOCK_TIME_ISO</code> in{' '}
              <code className="text-brass-200">server/.env</code> to a past timestamp to test
              the ceremony immediately.
            </p>
          )}
          <button
            type="button"
            onClick={() => void loadStage2()}
            className="mt-6 rounded-xl border border-brass-300/40 bg-brass-500/20 px-5 py-2.5 text-xs font-semibold tracking-[0.2em] text-brass-200 uppercase transition hover:bg-brass-500/30"
          >
            Check Gate Again
          </button>
        </div>
      </div>
    );
  }

  if (appState.kind === 'error') {
    return (
      <div className="sanctuary-backdrop flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-rose-400/30 bg-twilight-900/75 p-8 text-center shadow-sanctuary backdrop-blur-xl">
          <h1 className="font-serif text-3xl font-semibold text-rose-200">
            Sanctuary Unreachable
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{appState.message}</p>
          <button
            type="button"
            onClick={() => void loadStage2()}
            className="mt-6 rounded-xl border border-brass-300/40 bg-brass-500/20 px-5 py-2.5 text-xs font-semibold tracking-[0.2em] text-brass-200 uppercase transition hover:bg-brass-500/30"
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
        onProceedToCake={() => setAppState({ kind: 'twilight_ceremony', payload })}
      />
    );
  }

  if (appState.kind === 'twilight_ceremony') {
    const { payload } = appState;
    return (
      <TwilightCeremonyStage
        sessionToken={payload.sessionToken}
        onReplayFromSeals={() => void loadStage2()}
      />
    );
  }

  return (
    <ThreeQuestionLock
      questions={appState.questions}
      onUnlocked={handleStage2Unlocked}
    />
  );
}
