/**
 * Built-in procedural Web Audio background music engine (zero external .mp3 files).
 *
 * Two distinct tracks designed for the ceremony's emotional arc:
 * 1. Gentle Twilight Track (`startMusic()`): Dreamy 4s/bar Dmaj9 pads + slow harp-bells,
 *    triggered strictly after Seal 3 breaks and the velvet curtains part.
 * 2. Upbeat Celebration Track (`startCelebrationMusic()`): Bright ~108 BPM major-key
 *    music-box / celesta arpeggios, warm rhythmic chord pulses, and sparkling high chimes,
 *    triggered immediately when the birthday candles are blown out and carried through Stage 4.
 *
 * Microphone safety:
 * - `pauseForBlowout()` smoothly ramps master gain to 0 over 0.4s and halts note scheduling
 *   so speaker output never leaks into `getUserMedia` breath detection.
 */

const MUTE_STORAGE_KEY = 'sanctuary_sound_muted';

const TWILIGHT_GAIN = 0.2;
const CELEBRATION_GAIN = 0.25;
const CLIMAX_GAIN = 0.3;

const TWILIGHT_BAR_MS = 4_000;
// Upbeat 114 BPM joyful celebration groove -> 1 beat = 526.3ms, 4-beat bar = 2105ms
const CELEBRATION_BEAT_SEC = 60 / 114;
const CELEBRATION_BAR_MS = Math.round(CELEBRATION_BEAT_SEC * 4 * 1000);

type MusicTrack = 'twilight' | 'celebration';

interface TwilightBar {
  readonly padHz: readonly number[];
  readonly harpHz: readonly number[];
}

interface CelebrationBar {
  readonly bassHz: readonly number[]; // 4 quarter-note bass bounce notes
  readonly chordHz: readonly number[];
  readonly melodyHz: readonly number[]; // 8 joyful eighth-note music-box / celesta notes
  readonly sparkleHz: readonly number[];
}

// Track 1: Dreamy Kashi-to-Kathmandu twilight Dmaj9 -> Bm9 -> Gmaj7 -> A6
const TWILIGHT_PROGRESSION: readonly TwilightBar[] = [
  {
    padHz: [146.83, 220.0, 293.66, 369.99], // D3, A3, D4, F#4
    harpHz: [587.33, 659.25, 739.99, 880.0], // D5, E5, F#5, A5
  },
  {
    padHz: [123.47, 185.0, 246.94, 329.63], // B2, F#3, B3, E4
    harpHz: [493.88, 587.33, 739.99, 987.77], // B4, D5, F#5, B5
  },
  {
    padHz: [196.0, 246.94, 293.66, 369.99], // G3, B3, D4, F#4
    harpHz: [587.33, 739.99, 880.0, 1174.66], // D5, F#5, A5, D6
  },
  {
    padHz: [110.0, 220.0, 277.18, 329.63], // A2, A3, C#4, E4
    harpHz: [554.37, 659.25, 880.0, 1108.73], // C#5, E5, A5, C#6
  },
];

// Track 2: Cheerful, bouncy 114 BPM G-major celebration groove with beats & celesta lead
const CELEBRATION_PROGRESSION: readonly CelebrationBar[] = [
  {
    // G major
    bassHz: [98.0, 146.83, 123.47, 146.83], // G2, D3, B2, D3
    chordHz: [196.0, 246.94, 293.66, 392.0], // G3, B3, D4, G4
    melodyHz: [587.33, 659.25, 783.99, 987.77, 1174.66, 987.77, 783.99, 880.0],
    sparkleHz: [1567.98, 1975.53], // G6, B6
  },
  {
    // D major / F#
    bassHz: [92.5, 146.83, 110.0, 146.83], // F#2, D3, A2, D3
    chordHz: [185.0, 220.0, 293.66, 369.99], // F#3, A3, D4, F#4
    melodyHz: [739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 659.25, 739.99],
    sparkleHz: [1479.98, 1760.0], // F#6, A6
  },
  {
    // Em7 (joyful lifted bridge)
    bassHz: [82.41, 123.47, 164.81, 123.47], // E2, B2, E3, B2
    chordHz: [164.81, 246.94, 293.66, 392.0], // E3, B3, D4, G4
    melodyHz: [783.99, 987.77, 1174.66, 1318.51, 1174.66, 987.77, 783.99, 659.25],
    sparkleHz: [1567.98, 2349.32], // G6, D7
  },
  {
    // Cmaj9 -> upbeat turn back to G
    bassHz: [130.81, 164.81, 196.0, 146.83], // C3, E3, G3, D3
    chordHz: [130.81, 196.0, 246.94, 329.63], // C3, G3, B3, E4
    melodyHz: [659.25, 783.99, 1046.5, 987.77, 880.0, 783.99, 880.0, 987.77],
    sparkleHz: [1567.98, 2093.0], // G6, C7
  },
];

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
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private busFilter: BiquadFilterNode | null = null;
  private busInput: GainNode | null = null;

  private timerId: number | null = null;
  private barIndex = 0;
  private playing = false;
  private activeTrack: MusicTrack = 'twilight';
  private climaxIntensified = false;
  private lastFireworkAudioMs = 0;
  private muted: boolean = readStoredMuted();

  public get isMuted(): boolean {
    return this.muted;
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }

      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      const busInput = ctx.createGain();
      busInput.gain.setValueAtTime(1, ctx.currentTime);

      const busFilter = ctx.createBiquadFilter();
      busFilter.type = 'lowpass';
      busFilter.frequency.setValueAtTime(1650, ctx.currentTime);
      busFilter.Q.setValueAtTime(0.65, ctx.currentTime);

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.78, ctx.currentTime);

      // Warm night-sky delay/reverb tail
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.36, ctx.currentTime);

      const delayDamp = ctx.createBiquadFilter();
      delayDamp.type = 'lowpass';
      delayDamp.frequency.setValueAtTime(1600, ctx.currentTime);

      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.34, ctx.currentTime);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.35, ctx.currentTime);

      busInput.connect(busFilter);
      busFilter.connect(dryGain);
      dryGain.connect(masterGain);

      busFilter.connect(delay);
      delay.connect(delayDamp);
      delayDamp.connect(feedback);
      feedback.connect(delay);
      delayDamp.connect(wetGain);
      wetGain.connect(masterGain);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.busFilter = busFilter;
      this.busInput = busInput;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Browser autoplay policy will resume on next user tap
      });
    }

    return this.ctx;
  }

  /**
   * Unlocks AudioContext silently on a user gesture without scheduling any notes,
   * keeping Stage 2 completely silent until Seal 3 breaks and curtains part.
   */
  public primeOnGesture(): void {
    this.ensureGraph();
  }

  private scheduleTwilightBar(): void {
    const ctx = this.ctx;
    const busInput = this.busInput;
    if (!ctx || !busInput || !this.playing || this.activeTrack !== 'twilight') {
      return;
    }

    const bar = TWILIGHT_PROGRESSION[this.barIndex % TWILIGHT_PROGRESSION.length];
    this.barIndex += 1;
    if (!bar) {
      return;
    }

    const now = ctx.currentTime + 0.04;
    const barSec = TWILIGHT_BAR_MS / 1000;

    // Soft filtered triangle/sine chord pads
    bar.padHz.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -3.5 : 3.5, now);

      const peak = idx === 0 ? 0.115 : 0.064;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + 0.95);
      voiceGain.gain.setValueAtTime(peak * 0.92, now + barSec - 0.85);
      voiceGain.gain.exponentialRampToValueAtTime(0.0004, now + barSec + 0.35);

      osc.connect(voiceGain);
      voiceGain.connect(busInput);
      osc.start(now);
      osc.stop(now + barSec + 0.42);
    });

    // Gentle harp-like plucked bell notes
    const harpOffsets = [0.25, 1.15, 2.05, 2.95];
    bar.harpHz.forEach((freq, idx) => {
      const start = now + (harpOffsets[idx] ?? idx * 0.9);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + 1.85);

      osc.connect(gain);
      gain.connect(busInput);
      osc.start(start);
      osc.stop(start + 1.95);
    });
  }

  private scheduleKick(ctx: AudioContext, dest: AudioNode, startTime: number, amp: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, startTime);
    osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.11);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(amp, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.17);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.19);
  }

  private scheduleClap(ctx: AudioContext, dest: AudioNode, startTime: number): void {
    const offsets = [0, 0.011];
    for (const offset of offsets) {
      const t0 = startTime + offset;
      const dur = 0.075;
      const samples = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < samples; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples, 2.6);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(offset === 0 ? 1550 : 2350, t0);
      filter.Q.setValueAtTime(1.6, t0);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(t0);
      noise.stop(t0 + dur + 0.01);
    }
  }

  private scheduleShaker(ctx: AudioContext, dest: AudioNode, startTime: number, accented: boolean): void {
    const dur = 0.035;
    const samples = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < samples; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples, 3.2);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6600, startTime);

    const gain = ctx.createGain();
    const peak = accented ? 0.042 : 0.022;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0004, startTime + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(dest);
    noise.start(startTime);
    noise.stop(startTime + dur + 0.01);
  }

  private scheduleCelebrationBar(): void {
    const ctx = this.ctx;
    const busInput = this.busInput;
    const masterGain = this.masterGain;
    if (!ctx || !busInput || !masterGain || !this.playing || this.activeTrack !== 'celebration') {
      return;
    }

    const bar = CELEBRATION_PROGRESSION[this.barIndex % CELEBRATION_PROGRESSION.length];
    this.barIndex += 1;
    if (!bar) {
      return;
    }

    const now = ctx.currentTime + 0.03;
    const beat = CELEBRATION_BEAT_SEC;
    const eighth = beat / 2;

    // 1. Upbeat Celebration Percussion Groove (routed dry to masterGain for crisp punch)
    // Warm kick on beat 1, upbeat syncopation 2.5, and beat 3
    this.scheduleKick(ctx, masterGain, now, 0.24);
    this.scheduleKick(ctx, masterGain, now + beat * 2.0, 0.21);
    this.scheduleKick(ctx, masterGain, now + beat * 2.5, 0.14);

    // Crisp light hand-clap / finger-snap on beats 2 and 4
    this.scheduleClap(ctx, masterGain, now + beat * 1.0);
    this.scheduleClap(ctx, masterGain, now + beat * 3.0);

    // Light shimmering eighth-note shaker groove
    for (let step = 0; step < 8; step += 1) {
      this.scheduleShaker(ctx, masterGain, now + step * eighth, step % 2 === 1);
    }

    // 2. Bouncy Major Bassline locking with the beats (+ deep octave warmth in climax mode)
    bar.bassHz.forEach((freq, beatIdx) => {
      const start = now + beatIdx * beat;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.climaxIntensified ? 0.125 : 0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + beat * 0.85);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + beat * 0.9);

      // Deep warm sub-octave bass cushion on beats 1 & 3 during Stage 4 firework climax
      if (this.climaxIntensified && (beatIdx === 0 || beatIdx === 2)) {
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(freq * 0.5, start);
        subGain.gain.setValueAtTime(0.0001, start);
        subGain.gain.linearRampToValueAtTime(0.11, start + 0.04);
        subGain.gain.exponentialRampToValueAtTime(0.0005, start + beat * 1.7);
        subOsc.connect(subGain);
        subGain.connect(masterGain);
        subOsc.start(start);
        subOsc.stop(start + beat * 1.75);
      }
    });

    // 3. Bright buoyant off-beat chord stabs + fuller climax harmonic voicing
    const chordBeats = [0, 1.5, 2.5, 3.5];
    for (const beatPos of chordBeats) {
      const stabStart = now + beatPos * beat;
      const stabDur = beatPos === 0 ? beat * 1.35 : beat * 0.72;
      bar.chordHz.forEach((freq, voiceIdx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = voiceIdx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, stabStart);
        osc.detune.setValueAtTime(voiceIdx % 2 === 0 ? -2.5 : 2.5, stabStart);

        const peak = beatPos === 0 ? 0.062 : 0.044;
        gain.gain.setValueAtTime(0.0001, stabStart);
        gain.gain.linearRampToValueAtTime(peak, stabStart + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0004, stabStart + stabDur);

        osc.connect(gain);
        gain.connect(busInput);
        osc.start(stabStart);
        osc.stop(stabStart + stabDur + 0.04);
      });
    }

    // Fuller warm upper-octave pad bloom during intensified Stage 4 climax
    if (this.climaxIntensified) {
      const barSec = beat * 4;
      bar.chordHz.slice(1).forEach((freq) => {
        const padOsc = ctx.createOscillator();
        const padGain = ctx.createGain();
        padOsc.type = 'sine';
        padOsc.frequency.setValueAtTime(freq * 2, now);
        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.linearRampToValueAtTime(0.028, now + 0.45);
        padGain.gain.exponentialRampToValueAtTime(0.0004, now + barSec);
        padOsc.connect(padGain);
        padGain.connect(busInput);
        padOsc.start(now);
        padOsc.stop(now + barSec + 0.08);
      });
    }

    // 4. Lively music-box / celesta melody arpeggio (+ faster 16th-note sparkle runs in climax)
    bar.melodyHz.forEach((freq, stepIdx) => {
      const start = now + stepIdx * eighth;
      const dur = 0.62;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const accent = stepIdx % 4 === 0 ? 0.075 : 0.056;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(accent, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + dur);

      osc.connect(gain);
      gain.connect(busInput);
      osc.start(start);
      osc.stop(start + dur + 0.04);

      // Sparkling octave celesta shimmer
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.linearRampToValueAtTime(0.019, start + 0.007);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0003, start + 0.24);

      overtone.connect(overtoneGain);
      overtoneGain.connect(busInput);
      overtone.start(start);
      overtone.stop(start + 0.28);

      // Climax faster sparkling 16th-note celesta echo on alternating steps
      if (this.climaxIntensified && stepIdx % 2 === 0) {
        const sixteenthStart = start + eighth * 0.5;
        const sparkleOsc = ctx.createOscillator();
        const sparkleGain = ctx.createGain();
        sparkleOsc.type = 'sine';
        sparkleOsc.frequency.setValueAtTime(freq * 2, sixteenthStart);
        sparkleGain.gain.setValueAtTime(0.0001, sixteenthStart);
        sparkleGain.gain.linearRampToValueAtTime(0.026, sixteenthStart + 0.008);
        sparkleGain.gain.exponentialRampToValueAtTime(0.0003, sixteenthStart + 0.36);
        sparkleOsc.connect(sparkleGain);
        sparkleGain.connect(busInput);
        sparkleOsc.start(sixteenthStart);
        sparkleOsc.stop(sixteenthStart + 0.4);
      }
    });

    // 5. High celebratory chimes twinkling on beats 2 & 4
    bar.sparkleHz.forEach((freq, idx) => {
      const start = now + (idx === 0 ? beat * 1.5 : beat * 3.5);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.036, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + 1.05);

      osc.connect(gain);
      gain.connect(busInput);
      osc.start(start);
      osc.stop(start + 1.1);
    });
  }

  private rampMasterGain(targetGain: number, durationSec: number): void {
    const ctx = this.ctx;
    const masterGain = this.masterGain;
    if (!ctx || !masterGain) {
      return;
    }

    const now = ctx.currentTime;
    const safeTarget = Math.max(0.0001, targetGain);
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(safeTarget, now + durationSec);
  }

  private stopScheduler(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * Starts Track 1 (gentle twilight chord pads & harp-bells) and fades in over 1.5s.
   * Called strictly after Seal 3 breaks and the velvet curtains open.
   */
  public startMusic(): void {
    const ctx = this.ensureGraph();
    if (!ctx) {
      return;
    }

    if (this.playing && this.activeTrack === 'twilight' && this.timerId !== null) {
      this.rampMasterGain(this.muted ? 0.0001 : TWILIGHT_GAIN, 0.8);
      return;
    }

    this.stopScheduler();
    this.activeTrack = 'twilight';
    this.climaxIntensified = false;
    this.barIndex = 0;
    this.playing = true;

    if (this.busFilter) {
      this.busFilter.frequency.setTargetAtTime(1650, ctx.currentTime, 0.35);
    }

    this.scheduleTwilightBar();
    this.timerId = window.setInterval(() => {
      this.scheduleTwilightBar();
    }, TWILIGHT_BAR_MS);

    this.rampMasterGain(this.muted ? 0.0001 : TWILIGHT_GAIN, 1.5);
  }

  /**
   * Smoothly ramps volume to 0 over 0.4s and halts note scheduling while the
   * Stage 3 candle microphone listener is active.
   */
  public pauseForBlowout(): void {
    this.playing = false;
    this.climaxIntensified = false;
    this.stopScheduler();
    this.rampMasterGain(0.0001, 0.4);
  }

  /**
   * Stops music cleanly (used when returning to Stage 2 so Seals 1-3 remain silent).
   */
  public stopMusic(): void {
    this.playing = false;
    this.climaxIntensified = false;
    this.stopScheduler();
    this.rampMasterGain(0.0001, 0.35);
  }

  /**
   * Starts Track 2 (bright ~114 BPM major-key celebration melody with upbeat percussion)
   * immediately when the birthday candles are blown out, carrying seamlessly through
   * the sky-wish interlude, lantern lift-off, fireworks, and portrait climax.
   */
  public startCelebrationMusic(): void {
    const ctx = this.ensureGraph();
    if (!ctx) {
      return;
    }

    if (this.playing && this.activeTrack === 'celebration' && this.timerId !== null) {
      const target = this.climaxIntensified ? CLIMAX_GAIN : CELEBRATION_GAIN;
      this.rampMasterGain(this.muted ? 0.0001 : target, 0.6);
      return;
    }

    this.stopScheduler();
    this.activeTrack = 'celebration';
    this.climaxIntensified = false;
    this.barIndex = 0;
    this.playing = true;

    if (this.busFilter) {
      this.busFilter.frequency.setTargetAtTime(3200, ctx.currentTime, 0.35);
    }

    this.scheduleCelebrationBar();
    this.timerId = window.setInterval(() => {
      this.scheduleCelebrationBar();
    }, CELEBRATION_BAR_MS);

    this.rampMasterGain(this.muted ? 0.0001 : CELEBRATION_GAIN, 1.1);
  }

  /**
   * Intensifies the celebratory melody right when the sky lantern ignites and lifts off:
   * swells volume slightly, adds deep warm sub-octave bass, fuller harmonic chords,
   * and faster sparkling 16th-note celesta arpeggios.
   */
  public intensifyCelebrationMusic(): void {
    const ctx = this.ensureGraph();
    if (!ctx) {
      return;
    }

    this.climaxIntensified = true;

    if (this.busFilter) {
      this.busFilter.frequency.setTargetAtTime(4200, ctx.currentTime, 0.45);
    }

    if (!this.playing || this.activeTrack !== 'celebration' || this.timerId === null) {
      this.stopScheduler();
      this.activeTrack = 'celebration';
      this.barIndex = 0;
      this.playing = true;
      this.scheduleCelebrationBar();
      this.timerId = window.setInterval(() => {
        this.scheduleCelebrationBar();
      }, CELEBRATION_BAR_MS);
    }

    this.rampMasterGain(this.muted ? 0.0001 : CLIMAX_GAIN, 1.2);
  }

  /**
   * Procedural firework burst synced to canvas shell explosions:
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

    const ctx = this.ensureGraph();
    if (!ctx || ctx.state !== 'running') {
      return;
    }

    const clamped = Math.max(0.35, Math.min(1, intensity));
    const now = ctx.currentTime;

    // 1. Exponential low-pass thunder boom (pink-ish filtered noise burst)
    const boomDur = 0.46;
    const boomSamples = Math.floor(ctx.sampleRate * boomDur);
    const boomBuffer = ctx.createBuffer(1, boomSamples, ctx.sampleRate);
    const boomData = boomBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < boomSamples; i += 1) {
      const white = Math.random() * 2 - 1;
      // Simple one-pole pinking filter for warm sky-thunder body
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

    // Subtle resonant chest thump on burst impact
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

    // 2. Short randomized high-pass sparkler crackle pops trailing the boom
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

  /**
   * Alias maintained for Stage 4 entry—ensures the upbeat celebratory melody is active.
   */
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

    if (this.playing) {
      const target = muted
        ? 0.0001
        : this.activeTrack === 'celebration'
          ? this.climaxIntensified
            ? CLIMAX_GAIN
            : CELEBRATION_GAIN
          : TWILIGHT_GAIN;
      this.rampMasterGain(target, 0.18);
    } else {
      this.rampMasterGain(0.0001, 0.12);
    }
  }

  public toggleMute(): boolean {
    const next = !this.muted;
    this.setMuted(next);
    return next;
  }
}

export const ambientMusic = new AmbientMusicController();
