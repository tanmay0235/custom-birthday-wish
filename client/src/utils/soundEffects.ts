/**
 * Procedural Web Audio API sound engine for the Three-Seal Lock.
 * Keeps audio zero-dependency, instant-loading, and respectful of mute controls.
 */

const MUTE_STORAGE_KEY = 'sanctuary_sound_muted';

let audioContext: AudioContext | null = null;
let mutedState: boolean = readInitialMuteState();

function readInitialMuteState(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    audioContext = new AudioCtx();
  }

  if (audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => {
      // Browser autoplay policy blocked resume before gesture
    });
  }

  return audioContext;
}

export function isSoundMuted(): boolean {
  return mutedState;
}

export function setSoundMuted(muted: boolean): void {
  mutedState = muted;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
  } catch {
    // Ignore storage write errors in private browsing modes
  }
}

export function toggleSoundMuted(): boolean {
  const next = !mutedState;
  setSoundMuted(next);
  return next;
}

/**
 * Low, warm damped stone/wax thud played when a seal rejects an answer.
 */
export function playSealErrorThud(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Fundamental low-end thud with downward pitch envelope
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'sine';
  bodyOsc.frequency.setValueAtTime(128, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(44, now + 0.22);

  bodyGain.gain.setValueAtTime(0.001, now);
  bodyGain.gain.linearRampToValueAtTime(0.28, now + 0.015);
  bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  bodyOsc.start(now);
  bodyOsc.stop(now + 0.3);

  // Subtle dull resonant overtone for tactile weight
  const overtoneOsc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const overtoneGain = ctx.createGain();

  overtoneOsc.type = 'triangle';
  overtoneOsc.frequency.setValueAtTime(192, now);
  overtoneOsc.frequency.exponentialRampToValueAtTime(76, now + 0.16);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(320, now);

  overtoneGain.gain.setValueAtTime(0.001, now);
  overtoneGain.gain.linearRampToValueAtTime(0.1, now + 0.01);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);

  overtoneOsc.connect(filter);
  filter.connect(overtoneGain);
  overtoneGain.connect(ctx.destination);
  overtoneOsc.start(now);
  overtoneOsc.stop(now + 0.2);
}

interface ChimePartial {
  readonly frequency: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly peakGain: number;
  readonly type: OscillatorType;
}

const SEAL_CHIME_PARTIALS: Record<1 | 2 | 3, readonly ChimePartial[]> = {
  1: [
    { frequency: 523.25, delaySec: 0, durationSec: 0.95, peakGain: 0.14, type: 'sine' },
    { frequency: 783.99, delaySec: 0.06, durationSec: 1.05, peakGain: 0.11, type: 'sine' },
    { frequency: 1046.5, delaySec: 0.12, durationSec: 1.15, peakGain: 0.06, type: 'triangle' },
  ],
  2: [
    { frequency: 587.33, delaySec: 0, durationSec: 0.95, peakGain: 0.14, type: 'sine' },
    { frequency: 880.0, delaySec: 0.06, durationSec: 1.1, peakGain: 0.11, type: 'sine' },
    { frequency: 1174.66, delaySec: 0.12, durationSec: 1.25, peakGain: 0.065, type: 'triangle' },
  ],
  3: [
    // Resolving radiant D-major / Lydian bloom when all 3 seals break open
    { frequency: 293.66, delaySec: 0, durationSec: 1.75, peakGain: 0.11, type: 'sine' },
    { frequency: 587.33, delaySec: 0.04, durationSec: 1.65, peakGain: 0.13, type: 'sine' },
    { frequency: 739.99, delaySec: 0.11, durationSec: 1.65, peakGain: 0.11, type: 'sine' },
    { frequency: 880.0, delaySec: 0.18, durationSec: 1.75, peakGain: 0.1, type: 'sine' },
    { frequency: 1174.66, delaySec: 0.26, durationSec: 1.9, peakGain: 0.075, type: 'triangle' },
    { frequency: 1760.0, delaySec: 0.34, durationSec: 1.5, peakGain: 0.035, type: 'sine' },
  ],
};

/**
 * Synthesizes two crisp organic wax-fracture snaps (filtered noise bursts +
 * brief brittle click) that lock physically with the visual fracture & shatter beats.
 */
function scheduleWaxCrackNoise(ctx: AudioContext, startTime: number, gainPeak: number): void {
  const durationSec = 0.095;
  const sampleCount = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);

  for (let i = 0; i < sampleCount; i += 1) {
    const progress = i / sampleCount;
    const decay = Math.pow(1 - progress, 3.2);
    channel[i] = (Math.random() * 2 - 1) * decay;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1650, startTime);
  filter.frequency.exponentialRampToValueAtTime(520, startTime + durationSec);
  filter.Q.setValueAtTime(2.4, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0005, startTime + durationSec);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(startTime);
  noise.stop(startTime + durationSec + 0.01);
}

/**
 * Tactile wax-fracture snap followed by a harmonic brass-and-crystal chime
 * when a seal breaks open. Seal 3 blooms into a fuller celebratory chord.
 */
export function playSealUnlockChime(sealOrder: 1 | 2 | 3): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Beat 1 & Beat 2: hairline fracture click followed by full wax shatter snap
  scheduleWaxCrackNoise(ctx, now + 0.06, 0.12);
  scheduleWaxCrackNoise(ctx, now + 0.28, 0.24);

  // Beat 3: harmonic chime blooms right as the shattered wax parts to reveal gold
  const chimeOffset = 0.24;
  const partials = SEAL_CHIME_PARTIALS[sealOrder];

  for (const partial of partials) {
    const start = now + chimeOffset + partial.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = partial.type;
    osc.frequency.setValueAtTime(partial.frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(partial.peakGain, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + partial.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + partial.durationSec + 0.05);
  }
}

/**
 * Playful ascending golden twinkle played when Seal 3 triggers its two-step follow-up twist.
 */
export function playSealFollowUpChime(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const notes: readonly ChimePartial[] = [
    { frequency: 587.33, delaySec: 0, durationSec: 0.48, peakGain: 0.11, type: 'sine' },
    { frequency: 880.0, delaySec: 0.09, durationSec: 0.55, peakGain: 0.1, type: 'sine' },
    { frequency: 987.77, delaySec: 0.18, durationSec: 0.72, peakGain: 0.085, type: 'triangle' },
  ];

  for (const note of notes) {
    const start = now + note.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = note.type;
    osc.frequency.setValueAtTime(note.frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.peakGain, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + note.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + note.durationSec + 0.04);
  }
}

/**
 * Lush ascending Kashi-to-Kathmandu twilight arpeggio played as the velvet stage
 * curtains part for the Grand Birthday Reveal.
 */
export function playGrandRevealChime(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const arpeggio: readonly ChimePartial[] = [
    { frequency: 293.66, delaySec: 0.0, durationSec: 1.9, peakGain: 0.09, type: 'sine' },
    { frequency: 369.99, delaySec: 0.09, durationSec: 1.8, peakGain: 0.09, type: 'sine' },
    { frequency: 440.0, delaySec: 0.18, durationSec: 1.8, peakGain: 0.1, type: 'sine' },
    { frequency: 554.37, delaySec: 0.27, durationSec: 1.85, peakGain: 0.095, type: 'sine' },
    { frequency: 587.33, delaySec: 0.36, durationSec: 2.0, peakGain: 0.11, type: 'sine' },
    { frequency: 739.99, delaySec: 0.46, durationSec: 1.9, peakGain: 0.09, type: 'triangle' },
    { frequency: 880.0, delaySec: 0.56, durationSec: 2.0, peakGain: 0.08, type: 'sine' },
    { frequency: 1174.66, delaySec: 0.68, durationSec: 2.1, peakGain: 0.065, type: 'triangle' },
  ];

  for (const note of arpeggio) {
    const start = now + note.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = note.type;
    osc.frequency.setValueAtTime(note.frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.peakGain, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + note.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + note.durationSec + 0.05);
  }
}

/**
 * Joyful confetti-pop + bright sparkling shimmer when advancing the Grand Reveal.
 */
export function playFestivePopSound(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Crisp upward cork/confetti pop
  const popOsc = ctx.createOscillator();
  const popGain = ctx.createGain();
  popOsc.type = 'sine';
  popOsc.frequency.setValueAtTime(220, now);
  popOsc.frequency.exponentialRampToValueAtTime(760, now + 0.065);

  popGain.gain.setValueAtTime(0.0001, now);
  popGain.gain.linearRampToValueAtTime(0.22, now + 0.01);
  popGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);

  popOsc.connect(popGain);
  popGain.connect(ctx.destination);
  popOsc.start(now);
  popOsc.stop(now + 0.13);

  // Brief celebratory sparkle bursts
  const sparkles: readonly ChimePartial[] = [
    { frequency: 880.0, delaySec: 0.05, durationSec: 0.45, peakGain: 0.085, type: 'sine' },
    { frequency: 1108.73, delaySec: 0.11, durationSec: 0.55, peakGain: 0.075, type: 'triangle' },
    { frequency: 1318.51, delaySec: 0.17, durationSec: 0.65, peakGain: 0.07, type: 'sine' },
    { frequency: 1760.0, delaySec: 0.24, durationSec: 0.75, peakGain: 0.045, type: 'sine' },
  ];

  for (const sparkle of sparkles) {
    const start = now + sparkle.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = sparkle.type;
    osc.frequency.setValueAtTime(sparkle.frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(sparkle.peakGain, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + sparkle.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + sparkle.durationSec + 0.04);
  }
}

/**
 * Soft breath whoosh followed by a warm twilight celebratory chord when
 * all birthday candles are blown out.
 */
export function playCandleExtinguishSound(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Gentle wind/breath puff (low-pass swept noise)
  const windDuration = 0.55;
  const sampleCount = Math.floor(ctx.sampleRate * windDuration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleCount;
    const env = Math.sin(Math.PI * t);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const windSource = ctx.createBufferSource();
  windSource.buffer = buffer;

  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.setValueAtTime(920, now);
  windFilter.frequency.exponentialRampToValueAtTime(220, now + windDuration);

  const windGain = ctx.createGain();
  windGain.gain.setValueAtTime(0.001, now);
  windGain.gain.linearRampToValueAtTime(0.14, now + 0.1);
  windGain.gain.exponentialRampToValueAtTime(0.0008, now + windDuration);

  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(ctx.destination);
  windSource.start(now);
  windSource.stop(now + windDuration + 0.02);

  // Warm dreamy wish-granted harmonic pad bloom
  const chord: readonly ChimePartial[] = [
    { frequency: 261.63, delaySec: 0.28, durationSec: 2.4, peakGain: 0.085, type: 'sine' },
    { frequency: 329.63, delaySec: 0.36, durationSec: 2.3, peakGain: 0.08, type: 'sine' },
    { frequency: 392.0, delaySec: 0.44, durationSec: 2.3, peakGain: 0.085, type: 'sine' },
    { frequency: 493.88, delaySec: 0.52, durationSec: 2.2, peakGain: 0.07, type: 'sine' },
    { frequency: 587.33, delaySec: 0.62, durationSec: 2.2, peakGain: 0.065, type: 'triangle' },
    { frequency: 783.99, delaySec: 0.74, durationSec: 2.0, peakGain: 0.045, type: 'sine' },
  ];

  for (const tone of chord) {
    const start = now + tone.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(tone.peakGain, start + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + tone.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + tone.durationSec + 0.05);
  }
}

/**
 * Warm paper-lantern ignition flare followed by a luminous, floating celestial
 * chime as the lit lantern ascends into the night sky.
 */
export function playLanternIgniteChime(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Soft flame catch whoosh (warm bandpass noise swell)
  const flareDuration = 0.42;
  const sampleCount = Math.floor(ctx.sampleRate * flareDuration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    const progress = i / sampleCount;
    const envelope = Math.pow(Math.sin(Math.PI * progress), 1.4);
    channel[i] = (Math.random() * 2 - 1) * envelope;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(380, now);
  filter.frequency.exponentialRampToValueAtTime(980, now + 0.18);
  filter.frequency.exponentialRampToValueAtTime(320, now + flareDuration);
  filter.Q.setValueAtTime(1.4, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0005, now);
  noiseGain.gain.linearRampToValueAtTime(0.16, now + 0.09);
  noiseGain.gain.exponentialRampToValueAtTime(0.0005, now + flareDuration);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + flareDuration + 0.02);

  // Floating celestial Lydian ascent (warm glowing fifths + shimmering bells)
  const ascent: readonly ChimePartial[] = [
    { frequency: 293.66, delaySec: 0.14, durationSec: 2.6, peakGain: 0.085, type: 'sine' },
    { frequency: 440.0, delaySec: 0.24, durationSec: 2.5, peakGain: 0.085, type: 'sine' },
    { frequency: 554.37, delaySec: 0.36, durationSec: 2.5, peakGain: 0.08, type: 'sine' },
    { frequency: 659.25, delaySec: 0.48, durationSec: 2.6, peakGain: 0.075, type: 'triangle' },
    { frequency: 880.0, delaySec: 0.62, durationSec: 2.7, peakGain: 0.07, type: 'sine' },
    { frequency: 1174.66, delaySec: 0.78, durationSec: 2.4, peakGain: 0.045, type: 'sine' },
    { frequency: 1479.98, delaySec: 0.94, durationSec: 2.1, peakGain: 0.03, type: 'triangle' },
  ];

  for (const note of ascent) {
    const start = now + note.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = note.type;
    osc.frequency.setValueAtTime(note.frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.peakGain, start + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + note.durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + note.durationSec + 0.05);
  }
}

/**
 * Gritty phosphorus friction scratch followed by a brisk match-head ignition flare.
 */
export function playMatchScratchSound(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // 1. Gritty friction-strip scrape (high-frequency modulated noise burst)
  const scratchDuration = 0.22;
  const scratchSamples = Math.floor(ctx.sampleRate * scratchDuration);
  const scratchBuffer = ctx.createBuffer(1, scratchSamples, ctx.sampleRate);
  const scratchData = scratchBuffer.getChannelData(0);
  for (let i = 0; i < scratchSamples; i += 1) {
    const t = i / scratchSamples;
    const grain = 0.65 + 0.35 * Math.sin(i * 0.19);
    const env = Math.sin(Math.PI * t);
    scratchData[i] = (Math.random() * 2 - 1) * grain * env;
  }

  const scratchSrc = ctx.createBufferSource();
  scratchSrc.buffer = scratchBuffer;

  const scratchFilter = ctx.createBiquadFilter();
  scratchFilter.type = 'bandpass';
  scratchFilter.frequency.setValueAtTime(2200, now);
  scratchFilter.frequency.exponentialRampToValueAtTime(4200, now + scratchDuration);
  scratchFilter.Q.setValueAtTime(1.8, now);

  const scratchGain = ctx.createGain();
  scratchGain.gain.setValueAtTime(0.001, now);
  scratchGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
  scratchGain.gain.exponentialRampToValueAtTime(0.0008, now + scratchDuration);

  scratchSrc.connect(scratchFilter);
  scratchFilter.connect(scratchGain);
  scratchGain.connect(ctx.destination);
  scratchSrc.start(now);
  scratchSrc.stop(now + scratchDuration + 0.02);

  // 2. Sudden sulfur flare-up whoosh right at the end of the swipe
  const flareStart = now + 0.14;
  const flareDuration = 0.28;
  const flareSamples = Math.floor(ctx.sampleRate * flareDuration);
  const flareBuffer = ctx.createBuffer(1, flareSamples, ctx.sampleRate);
  const flareData = flareBuffer.getChannelData(0);
  for (let i = 0; i < flareSamples; i += 1) {
    const t = i / flareSamples;
    flareData[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.8);
  }

  const flareSrc = ctx.createBufferSource();
  flareSrc.buffer = flareBuffer;

  const flareFilter = ctx.createBiquadFilter();
  flareFilter.type = 'lowpass';
  flareFilter.frequency.setValueAtTime(1100, flareStart);
  flareFilter.frequency.exponentialRampToValueAtTime(260, flareStart + flareDuration);

  const flareGain = ctx.createGain();
  flareGain.gain.setValueAtTime(0.001, flareStart);
  flareGain.gain.linearRampToValueAtTime(0.18, flareStart + 0.03);
  flareGain.gain.exponentialRampToValueAtTime(0.0008, flareStart + flareDuration);

  flareSrc.connect(flareFilter);
  flareFilter.connect(flareGain);
  flareGain.connect(ctx.destination);
  flareSrc.start(flareStart);
  flareSrc.stop(flareStart + flareDuration + 0.02);
}

/**
 * Soft wick ignition puff + ascending warm note for lighting an individual candle.
 * The final candle blooms into a gentle resolving golden triad.
 */
export function playSingleCandleIgniteSound(litNumber: number, totalCandles: number): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Soft warm wick flame-catch puff
  const puffDuration = 0.2;
  const puffSamples = Math.floor(ctx.sampleRate * puffDuration);
  const puffBuffer = ctx.createBuffer(1, puffSamples, ctx.sampleRate);
  const puffData = puffBuffer.getChannelData(0);
  for (let i = 0; i < puffSamples; i += 1) {
    const t = i / puffSamples;
    puffData[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t);
  }

  const puffSrc = ctx.createBufferSource();
  puffSrc.buffer = puffBuffer;

  const puffFilter = ctx.createBiquadFilter();
  puffFilter.type = 'lowpass';
  puffFilter.frequency.setValueAtTime(640, now);
  puffFilter.frequency.exponentialRampToValueAtTime(210, now + puffDuration);

  const puffGain = ctx.createGain();
  puffGain.gain.setValueAtTime(0.001, now);
  puffGain.gain.linearRampToValueAtTime(0.11, now + 0.03);
  puffGain.gain.exponentialRampToValueAtTime(0.0008, now + puffDuration);

  puffSrc.connect(puffFilter);
  puffFilter.connect(puffGain);
  puffGain.connect(ctx.destination);
  puffSrc.start(now);
  puffSrc.stop(now + puffDuration + 0.02);

  // Ascending warm bell tones as each candle catches fire
  const scaleFrequencies = [523.25, 659.25, 783.99, 987.77];
  const baseFreq = scaleFrequencies[Math.min(litNumber - 1, scaleFrequencies.length - 1)] ?? 523.25;
  const isFinal = litNumber >= totalCandles;

  const notes: readonly ChimePartial[] = isFinal
    ? [
        { frequency: baseFreq, delaySec: 0.02, durationSec: 0.95, peakGain: 0.095, type: 'sine' },
        { frequency: 1046.5, delaySec: 0.09, durationSec: 1.1, peakGain: 0.07, type: 'triangle' },
      ]
    : [{ frequency: baseFreq, delaySec: 0.02, durationSec: 0.65, peakGain: 0.09, type: 'sine' }];

  for (const note of notes) {
    const start = now + note.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.peakGain, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + note.durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + note.durationSec + 0.04);
  }
}

/**
 * Warm wick ignition bloom + golden sparkle chime when the lit match touches the candles.
 */
export function playCandleIgniteSound(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Soft warm wick flame catch
  const puffDuration = 0.26;
  const puffSamples = Math.floor(ctx.sampleRate * puffDuration);
  const puffBuffer = ctx.createBuffer(1, puffSamples, ctx.sampleRate);
  const puffData = puffBuffer.getChannelData(0);
  for (let i = 0; i < puffSamples; i += 1) {
    const t = i / puffSamples;
    puffData[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t);
  }

  const puffSrc = ctx.createBufferSource();
  puffSrc.buffer = puffBuffer;

  const puffFilter = ctx.createBiquadFilter();
  puffFilter.type = 'lowpass';
  puffFilter.frequency.setValueAtTime(680, now);
  puffFilter.frequency.exponentialRampToValueAtTime(220, now + puffDuration);

  const puffGain = ctx.createGain();
  puffGain.gain.setValueAtTime(0.001, now);
  puffGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
  puffGain.gain.exponentialRampToValueAtTime(0.0008, now + puffDuration);

  puffSrc.connect(puffFilter);
  puffFilter.connect(puffGain);
  puffGain.connect(ctx.destination);
  puffSrc.start(now);
  puffSrc.stop(now + puffDuration + 0.02);

  // Warm glowing golden chime cascade as all 5 candles light up
  const notes: readonly ChimePartial[] = [
    { frequency: 523.25, delaySec: 0.04, durationSec: 0.85, peakGain: 0.1, type: 'sine' },
    { frequency: 659.25, delaySec: 0.11, durationSec: 0.9, peakGain: 0.095, type: 'sine' },
    { frequency: 783.99, delaySec: 0.18, durationSec: 1.0, peakGain: 0.09, type: 'sine' },
    { frequency: 1046.5, delaySec: 0.26, durationSec: 1.15, peakGain: 0.065, type: 'triangle' },
  ];

  for (const note of notes) {
    const start = now + note.delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.peakGain, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + note.durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + note.durationSec + 0.04);
  }
}

/**
 * Crisp metallic-and-stone strike impact tap played when clicking "Break the Seal".
 */
export function playSealStrikeSound(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

/**
 * Deep resonant carved-stone wall fracture and tumbling masonry rumble played
 * as the sanctuary wall collapses after Seal 3 to unveil the velvet curtains.
 */
export function playWallCollapseSound(): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Low-frequency stone crumble rumble
  const duration = 1.25;
  const samples = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i += 1) {
    const t = i / samples;
    const envelope = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.8) * (1 - t * 0.65);
    data[i] = (Math.random() * 2 - 1) * envelope;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.exponentialRampToValueAtTime(95, now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.26, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + duration + 0.04);

  // Sub-bass masonry impact thump
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(86, now);
  sub.frequency.exponentialRampToValueAtTime(34, now + 0.65);

  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
  subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);

  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.76);
}

/**
 * Crisp crystalline tempered-glass clink / spiderweb fracture sound.
 * Intensity 1-2 plays a sharp fracture ping; intensity 3 plays a cascading
 * multi-shard shatter shimmer as the glass barrier breaks apart.
 */
export function playGlassClinkSound(intensity: 1 | 2 | 3): void {
  if (mutedState) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;

  // Sharp high-pass crystalline click transient
  const clickDuration = 0.045;
  const clickSamples = Math.floor(ctx.sampleRate * clickDuration);
  const clickBuffer = ctx.createBuffer(1, clickSamples, ctx.sampleRate);
  const clickData = clickBuffer.getChannelData(0);
  for (let i = 0; i < clickSamples; i += 1) {
    const progress = i / clickSamples;
    clickData[i] = (Math.random() * 2 - 1) * Math.pow(1 - progress, 4);
  }

  const clickSrc = ctx.createBufferSource();
  clickSrc.buffer = clickBuffer;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(3600, now);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.001, now);
  clickGain.gain.linearRampToValueAtTime(intensity === 3 ? 0.24 : 0.16, now + 0.003);
  clickGain.gain.exponentialRampToValueAtTime(0.0005, now + clickDuration);

  clickSrc.connect(hp);
  hp.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickSrc.start(now);
  clickSrc.stop(now + clickDuration + 0.01);

  // Inharmonic crystalline glass resonance partials
  const basePartials: ReadonlyArray<{ readonly hz: number; readonly delay: number; readonly dur: number; readonly amp: number }> =
    intensity === 1
      ? [
          { hz: 2280, delay: 0, dur: 0.22, amp: 0.07 },
          { hz: 3710, delay: 0.015, dur: 0.18, amp: 0.05 },
          { hz: 5140, delay: 0.03, dur: 0.14, amp: 0.032 },
        ]
      : intensity === 2
        ? [
            { hz: 2140, delay: 0, dur: 0.26, amp: 0.08 },
            { hz: 3420, delay: 0.02, dur: 0.24, amp: 0.065 },
            { hz: 4780, delay: 0.045, dur: 0.2, amp: 0.045 },
            { hz: 6220, delay: 0.08, dur: 0.16, amp: 0.03 },
          ]
        : [
            { hz: 2050, delay: 0, dur: 0.34, amp: 0.085 },
            { hz: 3180, delay: 0.03, dur: 0.32, amp: 0.075 },
            { hz: 4460, delay: 0.07, dur: 0.28, amp: 0.06 },
            { hz: 5890, delay: 0.12, dur: 0.26, amp: 0.048 },
            { hz: 3680, delay: 0.19, dur: 0.24, amp: 0.045 },
            { hz: 5120, delay: 0.26, dur: 0.24, amp: 0.038 },
            { hz: 6640, delay: 0.34, dur: 0.22, amp: 0.028 },
          ];

  for (const p of basePartials) {
    const start = now + p.delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.hz, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(p.amp, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0004, start + p.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + p.dur + 0.03);
  }
}
