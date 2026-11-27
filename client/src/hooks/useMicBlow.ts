import { useCallback, useEffect, useRef, useState } from 'react';

export type MicStatus =
  | 'idle'
  | 'requesting'
  | 'calibrating'
  | 'listening'
  | 'denied'
  | 'unsupported'
  | 'error';

export interface UseMicBlowOptions {
  readonly enabled: boolean;
  readonly onProgressDelta: (delta: number, isActivelyBlowing: boolean) => void;
}

export interface UseMicBlowResult {
  readonly status: MicStatus;
  readonly errorMessage: string | null;
  readonly breathLevel: number; // Normalized 0..1 instantaneous breath intensity
  readonly startMic: () => Promise<void>;
  readonly stopMic: () => void;
}

const CALIBRATION_DURATION_MS = 400;
const MIN_BLOW_MARGIN = 0.032;
const TARGET_BLOW_SECONDS = 1.65;

/**
 * Microphone breath-detection hook built on Web Audio AnalyserNode:
 * 1. Requests getUserMedia with noiseSuppression disabled so steady breath
 *    airflow is not filtered out as wind noise.
 * 2. Resumes AudioContext inside the user tap gesture.
 * 3. Calibrates a 400ms ambient room-noise baseline before listening.
 * 4. Measures sustained broadband breath RMS above baseline and feeds
 *    normalized progress deltas to the caller.
 */
export function useMicBlow({
  enabled,
  onProgressDelta,
}: UseMicBlowOptions): UseMicBlowResult {
  const [status, setStatus] = useState<MicStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [breathLevel, setBreathLevel] = useState<number>(0);

  const onProgressDeltaRef = useRef(onProgressDelta);
  onProgressDeltaRef.current = onProgressDelta;

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef<boolean>(false);

  const stopMic = useCallback(() => {
    activeRef.current = false;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {
        // Ignore close errors if context was already closed
      });
      audioCtxRef.current = null;
    }

    setBreathLevel(0);
    setStatus((prev) =>
      prev === 'calibrating' || prev === 'listening' || prev === 'requesting'
        ? 'idle'
        : prev,
    );
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopMic();
    }
  }, [enabled, stopMic]);

  useEffect(() => {
    return () => {
      stopMic();
    };
  }, [stopMic]);

  const startMic = useCallback(async (): Promise<void> => {
    if (!enabled) {
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setStatus('unsupported');
      setErrorMessage(
        'Microphone capture is unavailable in this browser. Use Press & Hold to Blow below.',
      );
      return;
    }

    const AudioCtx =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) {
      setStatus('unsupported');
      setErrorMessage('Web Audio API is unavailable. Use Press & Hold to Blow below.');
      return;
    }

    stopMic();
    setStatus('requesting');
    setErrorMessage(null);

    try {
      // Create & resume AudioContext right away inside the user gesture
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      audioCtxRef.current = ctx;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      streamRef.current = stream;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);

      const timeData = new Uint8Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);

      activeRef.current = true;
      setStatus('calibrating');

      const calibrationStart = performance.now();
      let baselineSum = 0;
      let baselineSamples = 0;
      let baselineRms = 0.02;
      let calibrated = false;
      let lastFrameTime = calibrationStart;

      const sampleLoop = (now: number): void => {
        if (!activeRef.current) {
          return;
        }

        const dtSec = Math.min(0.1, Math.max(0.008, (now - lastFrameTime) / 1000));
        lastFrameTime = now;

        // Time-domain RMS energy
        analyser.getByteTimeDomainData(timeData);
        let sumSquares = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const sample = ((timeData[i] ?? 128) - 128) / 128;
          sumSquares += sample * sample;
        }
        const rms = Math.sqrt(sumSquares / timeData.length);

        // Low-to-mid broadband air-turbulence energy (bins 1..48)
        analyser.getByteFrequencyData(freqData);
        const lowBandEnd = Math.min(48, freqData.length);
        let lowBandSum = 0;
        for (let i = 1; i < lowBandEnd; i += 1) {
          lowBandSum += (freqData[i] ?? 0) / 255;
        }
        const lowBandAvg = lowBandEnd > 1 ? lowBandSum / (lowBandEnd - 1) : 0;

        // Combined breath signal favors sustained air turbulence
        const energy = rms * 0.65 + lowBandAvg * 0.35;

        if (!calibrated) {
          baselineSum += energy;
          baselineSamples += 1;

          if (now - calibrationStart >= CALIBRATION_DURATION_MS) {
            baselineRms = baselineSamples > 0 ? baselineSum / baselineSamples : 0.02;
            calibrated = true;
            setStatus('listening');
          }
        } else {
          const threshold = Math.min(0.45, baselineRms * 1.45 + MIN_BLOW_MARGIN);
          const excess = Math.max(0, energy - threshold);
          const normalizedBreath = Math.min(1, excess / 0.14);

          setBreathLevel(normalizedBreath);

          if (normalizedBreath > 0.12) {
            // Accumulate sustained breath energy cleanly over ~1.65s of steady blowing
            const delta = (dtSec / TARGET_BLOW_SECONDS) * (0.55 + normalizedBreath * 0.95);
            onProgressDeltaRef.current(delta, true);
          } else {
            onProgressDeltaRef.current(0, false);
          }
        }

        rafRef.current = window.requestAnimationFrame(sampleLoop);
      };

      rafRef.current = window.requestAnimationFrame(sampleLoop);
    } catch (error: unknown) {
      stopMic();
      const errName = error instanceof DOMException ? error.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setStatus('denied');
        setErrorMessage(
          'Microphone permission was declined—no worries, press & hold the button below to blow out the candles!',
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setStatus('unsupported');
        setErrorMessage(
          'No microphone detected—use Press & Hold to Blow below to extinguish the candles.',
        );
      } else {
        setStatus('error');
        setErrorMessage(
          'Could not activate the microphone—use Press & Hold to Blow below instead.',
        );
      }
    }
  }, [enabled, stopMic]);

  return {
    status,
    errorMessage,
    breathLevel,
    startMic,
    stopMic,
  };
}
