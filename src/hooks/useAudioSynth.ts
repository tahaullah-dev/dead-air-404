"use client";

import { useEffect, useRef, useCallback } from "react";

interface AudioSynthProps {
  enabled: boolean;
  frequency: number;
  signalStrength: number; // 0..1
}

/**
 * Silent-by-default Web Audio API shortwave radio synthesizer.
 * Synthesizes gentle low-volume pink-noise static that smoothly ducks
 * into a warm harmonic carrier hum when locking onto an active station.
 */
export function useAudioSynth({ enabled, frequency, signalStrength }: AudioSynthProps) {
  const ctxRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);
  const oscMainRef = useRef<OscillatorNode | null>(null);
  const oscFifthRef = useRef<OscillatorNode | null>(null);
  const oscSubRef = useRef<OscillatorNode | null>(null);
  const carrierGainRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const startedRef = useRef(false);

  const createPinkNoise = useCallback((ctx: AudioContext): AudioBufferSourceNode => {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }, []);

  const initAudio = useCallback(() => {
    if (startedRef.current) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    startedRef.current = true;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    // Gentle master gain (never loud or jarring)
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);
    masterGainRef.current = master;

    // Warm band-pass for shortwave static
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(950, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);
    filter.connect(master);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.65, ctx.currentTime);
    noiseGain.connect(filter);
    noiseGainRef.current = noiseGain;

    const noise = createPinkNoise(ctx);
    noise.connect(noiseGain);
    noise.start();
    noiseNodeRef.current = noise;

    // Warm harmonic carrier bus with gentle lowpass
    const carrierFilter = ctx.createBiquadFilter();
    carrierFilter.type = "lowpass";
    carrierFilter.frequency.setValueAtTime(880, ctx.currentTime);
    carrierFilter.connect(master);

    const carrierGain = ctx.createGain();
    carrierGain.gain.setValueAtTime(0.0, ctx.currentTime);
    carrierGain.connect(carrierFilter);
    carrierGainRef.current = carrierGain;

    const baseHz = 180 + (frequency - 400) * 1.4;

    const oscMain = ctx.createOscillator();
    oscMain.type = "sine";
    oscMain.frequency.setValueAtTime(baseHz, ctx.currentTime);
    oscMain.connect(carrierGain);
    oscMain.start();
    oscMainRef.current = oscMain;

    const oscFifth = ctx.createOscillator();
    oscFifth.type = "sine";
    oscFifth.frequency.setValueAtTime(baseHz * 1.5, ctx.currentTime);
    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0.28, ctx.currentTime);
    oscFifth.connect(fifthGain);
    fifthGain.connect(carrierGain);
    oscFifth.start();
    oscFifthRef.current = oscFifth;

    const oscSub = ctx.createOscillator();
    oscSub.type = "triangle";
    oscSub.frequency.setValueAtTime(baseHz * 0.5, ctx.currentTime);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.22, ctx.currentTime);
    oscSub.connect(subGain);
    subGain.connect(carrierGain);
    oscSub.start();
    oscSubRef.current = oscSub;
  }, [createPinkNoise, frequency]);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!enabled || !ctx) return;

    const now = ctx.currentTime;
    const tau = 0.08;

    if (noiseGainRef.current) {
      const staticLevel = Math.max(0.06, 0.72 * (1 - signalStrength * 0.88));
      noiseGainRef.current.gain.setTargetAtTime(staticLevel, now, tau);
    }

    if (carrierGainRef.current) {
      const humLevel = signalStrength > 0.35 ? ((signalStrength - 0.35) / 0.65) * 0.65 : 0;
      carrierGainRef.current.gain.setTargetAtTime(humLevel, now, tau);
    }

    const baseHz = 180 + (frequency - 400) * 1.4;
    if (oscMainRef.current) {
      oscMainRef.current.frequency.setTargetAtTime(baseHz, now, tau);
    }
    if (oscFifthRef.current) {
      oscFifthRef.current.frequency.setTargetAtTime(baseHz * 1.5, now, tau);
    }
    if (oscSubRef.current) {
      oscSubRef.current.frequency.setTargetAtTime(baseHz * 0.5, now, tau);
    }
  }, [enabled, frequency, signalStrength]);

  useEffect(() => {
    if (enabled) {
      initAudio();
      const ctx = ctxRef.current;
      if (!ctx) return;

      const tryResume = () => {
        if (ctx.state === "suspended") {
          void ctx.resume().then(() => {
            masterGainRef.current?.gain.setTargetAtTime(0.06, ctx.currentTime, 0.08);
          });
        } else {
          masterGainRef.current?.gain.setTargetAtTime(0.06, ctx.currentTime, 0.08);
        }
      };

      tryResume();

      if (ctx.state === "suspended") {
        const events = ["pointerdown", "keydown", "touchstart"] as const;
        const onFirstGesture = () => {
          tryResume();
          events.forEach((ev) => window.removeEventListener(ev, onFirstGesture));
        };
        events.forEach((ev) => window.addEventListener(ev, onFirstGesture, { passive: true }));
        return () => {
          events.forEach((ev) => window.removeEventListener(ev, onFirstGesture));
        };
      }
    } else if (ctxRef.current) {
      const ctx = ctxRef.current;
      masterGainRef.current?.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      const timer = setTimeout(() => {
        if (!enabled && ctx.state === "running") {
          void ctx.suspend();
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [enabled, initAudio]);

  useEffect(() => {
    return () => {
      try {
        noiseNodeRef.current?.stop();
        oscMainRef.current?.stop();
        oscFifthRef.current?.stop();
        oscSubRef.current?.stop();
        void ctxRef.current?.close();
      } catch {
        // Ignore cleanup errors on already-closed contexts
      }
    };
  }, []);
}
