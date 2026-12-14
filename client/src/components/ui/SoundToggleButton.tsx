import { useState } from 'react';
import { ambientMusic } from '../../utils/ambientMusic';
import { isSoundMuted, setSoundMuted } from '../../utils/soundEffects';

/**
 * Compact icon-only circular mute/unmute toggle pinned discreetly in the
 * top-right corner, controlling both procedural SFX and ambient background music.
 */
export function SoundToggleButton() {
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted() || ambientMusic.isMuted);

  function handleToggle(): void {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSoundMuted(nextMuted);
    if (!nextMuted) {
      ambientMusic.primeOnGesture();
    }
    ambientMusic.setMuted(nextMuted);
  }

  return (
    <div className="fixed right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-40 sm:right-5 sm:top-[max(1.25rem,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={!muted}
        aria-label={muted ? 'Unmute audio and music' : 'Mute audio and music'}
        title={muted ? 'Unmute audio' : 'Mute audio'}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-brass-400/30 bg-twilight-950/70 text-brass-200/90 backdrop-blur-md transition hover:border-brass-300/60 hover:bg-twilight-900/85 hover:text-brass-200 focus:outline-none focus:ring-2 focus:ring-brass-400/50 sm:h-10 sm:w-10"
      >
        {muted ? (
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 text-brass-300/65"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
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
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        )}
      </button>
    </div>
  );
}
