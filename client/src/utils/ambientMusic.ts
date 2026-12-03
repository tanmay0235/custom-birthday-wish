/**
 * Hybrid HTMLAudioElement + Web Audio controller for the birthday ceremony.
 *
 * Background Music Tracks (served from client/public/music/):
 * - Track 1 (`/music/reveal.mp3`): Starts immediately upon entering Stage 2
 *   ("Let's Start the Celebration 🎉") and plays continuously through Stage 2,
 *   the velvet curtain reveal, and Stage 3 candle lighting.
 * - Track 2 (`/music/celebration.mp3`):
 *   - Starts at `0.55` volume immediately when the candles are blown out
 *     (`startCelebrationMusic()`), carrying through the sky-wish interlude.
 *   - Swells smoothly to `1.0` volume (`intensifyCelebrationMusic()`) when
 *     the sky lantern ignites and lifts off into the fireworks climax.
 *
 * Microphone safety & Firework SFX:
 * - `pauseForBlowout()` smoothly ramps volume to 0 over 0.4s and pauses audio
 *   so speaker output never interferes with `getUserMedia` mic breath detection.
 * - `playFireworkExplosion(intensity)` synthesizes crisp Web Audio thunder booms
 *   and sparkler crackle pops frame-synced to the fireworks canvas.
 */

const MUTE_STORAGE_KEY = 'sanctuary_sound_muted';

const REVEAL_TRACK_URL = '/music/reveal.mp3';
const CELEBRATION_TRACK_URL = '/music/celebration.mp3';

const REVEAL_VOLUME = 0.55;
const CELEBRATION_VOLUME = 0.55;
const CLIMAX_VOLUME = 1.0;

type ActiveTrack = 'reveal' | 'celebration' | null;

function readStoredMuted(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

class AmbientMusicController {
  private revealAudio: HTMLAudioElement | null = null;
  private celebrationAudio: HTMLAudioElement | null = null;
  private sfxCtx: AudioContext | null = null;

  private activeTrack: ActiveTrack = null;
  private climaxIntensified = false;
  private lastFireworkAudioMs = 0;
  private muted: boolean = readStoredMuted();

  private readonly fadeRafs = new Map<HTMLAudioElement, number>();

  public get isMuted(): boolean {
    return this.muted;
  }

  private ensureAudioElement(track: 'reveal' | 'celebration'): HTMLAudioElement | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (track === 'reveal') {
      if (!this.revealAudio) {
        const audio = new Audio(REVEAL_TRACK_URL);
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 0;
        audio.muted = this.muted;
        this.revealAudio = audio;
      }
      return this.revealAudio;
    }

    if (!this.celebrationAudio) {
      const audio = new Audio(CELEBRATION_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audio.muted = this.muted;
      this.celebrationAudio = audio;
    }
    return this.celebrationAudio;
  }

  private ensureSfxContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!this.sfxCtx) {
      const AudioCtx =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.sfxCtx = new AudioCtx();
    }

    if (this.sfxCtx.state === 'suspended') {
      void this.sfxCtx.resume().catch(() => {
        // Autoplay policy will resume on next tap
      });
    }

    return this.sfxCtx;
  }

  private cancelFade(audio: HTMLAudioElement): void {
    const existingRaf = this.fadeRafs.get(audio);
    if (existingRaf !== undefined) {
      window.cancelAnimationFrame(existingRaf);
      this.fadeRafs.delete(audio);
    }
  }

  private fadeVolume(
    audio: HTMLAudioElement,
    targetVolume: number,
    durationMs: number,
    onComplete?: () => void,
  ): void {
    this.cancelFade(audio);

    const clampedTarget = Math.max(0, Math.min(1, targetVolume));
    const startVolume = audio.volume;

    if (durationMs <= 0 || Math.abs(clampedTarget - startVolume) < 0.005) {
      audio.volume = clampedTarget;
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    const step = (now: number): void => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      audio.volume = Math.max(
        0,
        Math.min(1, startVolume + (clampedTarget - startVolume) * progress),
      );

      if (progress < 1) {
        const rafId = window.requestAnimationFrame(step);
        this.fadeRafs.set(audio, rafId);
      } else {
        this.fadeRafs.delete(audio);
        audio.volume = clampedTarget;
        onComplete?.();
      }
    };

    const rafId = window.requestAnimationFrame(step);
    this.fadeRafs.set(audio, rafId);
  }

  /**
   * Preloads audio elements and unlocks the Web Audio SFX context synchronously
   * inside a user tap/click gesture for reliable mobile playback.
   */
  public primeOnGesture(): void {
    this.ensureAudioElement('reveal');
    this.ensureAudioElement('celebration');
    this.ensureSfxContext();
  }

  /**
   * Starts `/music/reveal.mp3` and smoothly fades it in over 1.2s.
   * Safe and idempotent: if `reveal.mp3` is already playing, does NOT restart
   * or double-trigger it.
   */
  public startMusic(): void {
    const reveal = this.ensureAudioElement('reveal');
    if (!reveal) {
      return;
    }

    // Stop celebration track if transitioning back (e.g. Replay From Seals)
    if (this.celebrationAudio && !this.celebrationAudio.paused) {
      const celeb = this.celebrationAudio;
      this.fadeVolume(celeb, 0, 350, () => {
        celeb.pause();
        celeb.currentTime = 0;
      });
    }

    this.activeTrack = 'reveal';
    this.climaxIntensified = false;
    reveal.muted = this.muted;

    // Already playing cleanly — keep uninterrupted without restarting
    if (!reveal.paused) {
      if (!this.muted && reveal.volume < REVEAL_VOLUME) {
        this.fadeVolume(reveal, REVEAL_VOLUME, 600);
      }
      return;
    }

    reveal.volume = 0;
    const playPromise = reveal.play();
    if (playPromise) {
      void playPromise
        .then(() => {
          this.fadeVolume(reveal, this.muted ? 0 : REVEAL_VOLUME, 1_200);
        })
        .catch(() => {
          // Mobile autoplay blocked before gesture; next gesture will start cleanly
        });
    } else {
      this.fadeVolume(reveal, this.muted ? 0 : REVEAL_VOLUME, 1_200);
    }
  }

  /**
   * Smoothly fades music to 0 over 0.4s and pauses playback while the Stage 3
   * microphone listener is active so speaker audio never triggers mic blow detection.
   */
  public pauseForBlowout(): void {
    this.climaxIntensified = false;

    const targets = [this.revealAudio, this.celebrationAudio];
    for (const audio of targets) {
      if (!audio) {
        continue;
      }
      if (!audio.paused) {
        this.fadeVolume(audio, 0, 400, () => {
          audio.pause();
        });
      } else {
        this.cancelFade(audio);
        audio.volume = 0;
      }
    }
  }

  /**
   * Stops and resets both tracks cleanly.
   */
  public stopMusic(): void {
    this.activeTrack = null;
    this.climaxIntensified = false;

    const targets = [this.revealAudio, this.celebrationAudio];
    for (const audio of targets) {
      if (!audio) {
        continue;
      }
      this.fadeVolume(audio, 0, 350, () => {
        audio.pause();
        audio.currentTime = 0;
      });
    }
  }

  /**
   * Starts `/music/celebration.mp3` at `0.55` volume immediately when the birthday
   * candles are blown out, carrying seamlessly through the sky-wish interlude and Stage 4.
   */
  public startCelebrationMusic(): void {
    const celebration = this.ensureAudioElement('celebration');
    if (!celebration) {
      return;
    }

    if (this.revealAudio && !this.revealAudio.paused) {
      const reveal = this.revealAudio;
      this.fadeVolume(reveal, 0, 350, () => {
        reveal.pause();
      });
    }

    this.activeTrack = 'celebration';
    this.climaxIntensified = false;
    celebration.muted = this.muted;

    if (!celebration.paused) {
      const target = this.muted ? 0 : CELEBRATION_VOLUME;
      this.fadeVolume(celebration, target, 600);
      return;
    }

    celebration.currentTime = 0;
    celebration.volume = 0;
    const playPromise = celebration.play();
    if (playPromise) {
      void playPromise
        .then(() => {
          this.fadeVolume(celebration, this.muted ? 0 : CELEBRATION_VOLUME, 900);
        })
        .catch(() => {
          // Ignore autoplay rejection if triggered without prior gesture
        });
    } else {
      this.fadeVolume(celebration, this.muted ? 0 : CELEBRATION_VOLUME, 900);
    }
  }

  /**
   * Swells `/music/celebration.mp3` smoothly to `1.0` volume right when the sky
   * lantern ignites and lifts off into the Stage 4 fireworks climax.
   */
  public intensifyCelebrationMusic(): void {
    const celebration = this.ensureAudioElement('celebration');
    if (!celebration) {
      return;
    }

    this.activeTrack = 'celebration';
    this.climaxIntensified = true;
    celebration.muted = this.muted;

    if (celebration.paused) {
      celebration.volume = 0;
      const playPromise = celebration.play();
      if (playPromise) {
        void playPromise
          .then(() => {
            this.fadeVolume(celebration, this.muted ? 0 : CLIMAX_VOLUME, 1_200);
          })
          .catch(() => {
            // Ignore autoplay block
          });
      }
      return;
    }

    this.fadeVolume(celebration, this.muted ? 0 : CLIMAX_VOLUME, 1_200);
  }

  /**
   * Procedural Web Audio firework burst synced to canvas shell explosions:
   * combines a warm low-pass exponential thunder boom with randomized crisp
   * high-pass crackle pops, strictly respecting mute state and avoiding clipping.
   */
  public playFireworkExplosion(intensity: number = 0.85): void {
    if (this.muted) {
      return;
    }

    const perfNow = performance.now();
    if (perfNow - this.lastFireworkAudioMs < 180) {
      return;
    }
    this.lastFireworkAudioMs = perfNow;

    const ctx = this.ensureSfxContext();
    if (!ctx || ctx.state !== 'running') {
      return;
    }

    const clamped = Math.max(0.35, Math.min(1, intensity));
    const now = ctx.currentTime;

    // 1. Exponential low-pass thunder boom (pink-filtered noise burst)
    const boomDur = 0.46;
    const boomSamples = Math.floor(ctx.sampleRate * boomDur);
    const boomBuffer = ctx.createBuffer(1, boomSamples, ctx.sampleRate);
    const boomData = boomBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < boomSamples; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.92 * b0 + white * 0.08;
      b1 = 0.72 * b1 + white * 0.28;
      const decay = Math.pow(1 - i / boomSamples, 2.4);
      boomData[i] = (b0 * 1.4 + b1 * 0.6) * decay;
    }

    const boomSrc = ctx.createBufferSource();
    boomSrc.buffer = boomBuffer;

    const boomLp = ctx.createBiquadFilter();
    boomLp.type = 'lowpass';
    boomLp.frequency.setValueAtTime(520, now);
    boomLp.frequency.exponentialRampToValueAtTime(78, now + boomDur);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.linearRampToValueAtTime(0.24 * clamped, now + 0.012);
    boomGain.gain.exponentialRampToValueAtTime(0.0005, now + boomDur);

    boomSrc.connect(boomLp);
    boomLp.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomSrc.start(now);
    boomSrc.stop(now + boomDur + 0.02);

    // Subtle resonant sub-thump on burst impact
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(94, now);
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.11 * clamped, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.26);

    // 2. Randomized crisp high-pass sparkler crackle pops
    const crackleCount = 4 + Math.floor(Math.random() * 3);
    for (let c = 0; c < crackleCount; c += 1) {
      const popStart = now + 0.06 + Math.random() * 0.36;
      const popDur = 0.024 + Math.random() * 0.016;
      const popSamples = Math.floor(ctx.sampleRate * popDur);
      const popBuffer = ctx.createBuffer(1, popSamples, ctx.sampleRate);
      const popData = popBuffer.getChannelData(0);
      for (let i = 0; i < popSamples; i += 1) {
        popData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / popSamples, 3.6);
      }

      const popSrc = ctx.createBufferSource();
      popSrc.buffer = popBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2600 + Math.random() * 2600, popStart);

      const popGain = ctx.createGain();
      const popPeak = (0.042 + Math.random() * 0.028) * clamped;
      popGain.gain.setValueAtTime(0.0001, popStart);
      popGain.gain.linearRampToValueAtTime(popPeak, popStart + 0.002);
      popGain.gain.exponentialRampToValueAtTime(0.0004, popStart + popDur);

      popSrc.connect(hp);
      hp.connect(popGain);
      popGain.connect(ctx.destination);
      popSrc.start(popStart);
      popSrc.stop(popStart + popDur + 0.01);
    }
  }

  public resumeFinale(): void {
    this.startCelebrationMusic();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage errors in private browsing
    }

    if (this.revealAudio) {
      this.revealAudio.muted = muted;
      if (this.activeTrack === 'reveal' && !this.revealAudio.paused) {
        this.fadeVolume(this.revealAudio, muted ? 0 : REVEAL_VOLUME, 180);
      }
    }

    if (this.celebrationAudio) {
      this.celebrationAudio.muted = muted;
      if (this.activeTrack === 'celebration' && !this.celebrationAudio.paused) {
        const target = this.climaxIntensified ? CLIMAX_VOLUME : CELEBRATION_VOLUME;
        this.fadeVolume(this.celebrationAudio, muted ? 0 : target, 180);
      }
    }
  }

  public toggleMute(): boolean {
    const next = !this.muted;
    this.setMuted(next);
    return next;
  }
}

export const ambientMusic = new AmbientMusicController();
