"use client";

import { useEffect, useRef } from "react";
import { signalStrength, nearestStation } from "@/lib/frequencies";

interface OscilloscopeProps {
  frequency: number;
  isLocked: boolean;
  reducedMotion?: boolean;
}

/**
 * Vector stroke definitions for CRT oscilloscope block lettering (normalized 0..1 box).
 */
const GLYPH_STROKES: Record<string, Array<Array<[number, number]>>> = {
  A: [
    [[0.05, 0.95], [0.5, 0.05], [0.95, 0.95]],
    [[0.22, 0.62], [0.78, 0.62]],
  ],
  B: [
    [[0.12, 0.95], [0.12, 0.05], [0.72, 0.05], [0.88, 0.18], [0.88, 0.36], [0.72, 0.48], [0.12, 0.48]],
    [[0.72, 0.48], [0.92, 0.6], [0.92, 0.82], [0.72, 0.95], [0.12, 0.95]],
  ],
  C: [
    [[0.92, 0.22], [0.74, 0.05], [0.3, 0.05], [0.1, 0.24], [0.1, 0.76], [0.3, 0.95], [0.74, 0.95], [0.92, 0.78]],
  ],
  E: [
    [[0.9, 0.05], [0.14, 0.05], [0.14, 0.95], [0.9, 0.95]],
    [[0.14, 0.48], [0.72, 0.48]],
  ],
  G: [
    [[0.9, 0.2], [0.72, 0.05], [0.28, 0.05], [0.1, 0.24], [0.1, 0.76], [0.28, 0.95], [0.76, 0.95], [0.92, 0.78], [0.92, 0.52], [0.54, 0.52]],
  ],
  H: [
    [[0.12, 0.05], [0.12, 0.95]],
    [[0.88, 0.05], [0.88, 0.95]],
    [[0.12, 0.48], [0.88, 0.48]],
  ],
  J: [
    [[0.82, 0.05], [0.82, 0.76], [0.64, 0.95], [0.28, 0.95], [0.12, 0.78]],
  ],
  L: [
    [[0.14, 0.05], [0.14, 0.95], [0.9, 0.95]],
  ],
  M: [
    [[0.08, 0.95], [0.08, 0.05], [0.5, 0.56], [0.92, 0.05], [0.92, 0.95]],
  ],
  N: [
    [[0.12, 0.95], [0.12, 0.05], [0.88, 0.95], [0.88, 0.05]],
  ],
  O: [
    [[0.3, 0.05], [0.7, 0.05], [0.9, 0.24], [0.9, 0.76], [0.7, 0.95], [0.3, 0.95], [0.1, 0.76], [0.1, 0.24], [0.3, 0.05]],
  ],
  P: [
    [[0.14, 0.95], [0.14, 0.05], [0.74, 0.05], [0.9, 0.2], [0.9, 0.42], [0.74, 0.55], [0.14, 0.55]],
  ],
  R: [
    [[0.14, 0.95], [0.14, 0.05], [0.74, 0.05], [0.9, 0.18], [0.9, 0.38], [0.74, 0.5], [0.14, 0.5]],
    [[0.52, 0.5], [0.9, 0.95]],
  ],
  S: [
    [[0.88, 0.2], [0.72, 0.05], [0.28, 0.05], [0.12, 0.2], [0.12, 0.38], [0.28, 0.48], [0.72, 0.52], [0.88, 0.64], [0.88, 0.8], [0.72, 0.95], [0.28, 0.95], [0.1, 0.8]],
  ],
  T: [
    [[0.08, 0.05], [0.92, 0.05]],
    [[0.5, 0.05], [0.5, 0.95]],
  ],
  U: [
    [[0.12, 0.05], [0.12, 0.76], [0.3, 0.95], [0.7, 0.95], [0.88, 0.76], [0.88, 0.05]],
  ],
};

interface SamplePoint {
  x: number;
  y: number;
  penDown: boolean;
}

function sampleWordTrace(word: string, W: number, H: number, totalSamples = 260): SamplePoint[] {
  const letters = word.toUpperCase().split("").filter((ch) => GLYPH_STROKES[ch]);
  if (letters.length === 0) return [];

  const charH = Math.min(H * 0.48, 86);
  const charW = Math.min(charH * 0.66, (W * 0.76) / Math.max(1, letters.length * 1.28));
  const gap = charW * 0.32;
  const totalW = letters.length * charW + (letters.length - 1) * gap;
  const startX = (W - totalW) / 2;
  const startY = (H - charH) / 2 - 4;

  interface Seg {
    ax: number; ay: number; bx: number; by: number; len: number; newStroke: boolean;
  }
  const segs: Seg[] = [];
  let totalLen = 0;

  letters.forEach((ch, li) => {
    const ox = startX + li * (charW + gap);
    const strokes = GLYPH_STROKES[ch];
    strokes.forEach((poly) => {
      for (let i = 0; i < poly.length - 1; i++) {
        const ax = ox + poly[i][0] * charW;
        const ay = startY + poly[i][1] * charH;
        const bx = ox + poly[i + 1][0] * charW;
        const by = startY + poly[i + 1][1] * charH;
        const len = Math.hypot(bx - ax, by - ay);
        segs.push({ ax, ay, bx, by, len, newStroke: i === 0 });
        totalLen += len;
      }
    });
  });

  if (totalLen === 0) return [];

  const pts: SamplePoint[] = [];
  segs.forEach((seg) => {
    const count = Math.max(2, Math.round((seg.len / totalLen) * totalSamples));
    for (let k = 0; k < count; k++) {
      const u = k / count;
      pts.push({
        x: seg.ax + (seg.bx - seg.ax) * u,
        y: seg.ay + (seg.by - seg.ay) * u,
        penDown: !(seg.newStroke && k === 0),
      });
    }
  });
  return pts;
}

export default function Oscilloscope({
  frequency,
  isLocked,
  reducedMotion = false,
}: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const morphRef = useRef<number>(isLocked ? 1 : 0);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 600, h: 180 });
  const propsRef = useRef({ frequency, isLocked, reducedMotion });

  useEffect(() => {
    propsRef.current = { frequency, isLocked, reducedMotion };
  }, [frequency, isLocked, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let cancelled = false;

    const renderFrame = (timestamp: number) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { frequency: freq, isLocked: locked, reducedMotion: rm } = propsRef.current;
      const W = sizeRef.current.w;
      const H = sizeRef.current.h;
      const t = timestamp / 1000;

      if (rm) {
        morphRef.current = locked ? 1 : 0;
      } else if (locked) {
        morphRef.current = Math.min(1, morphRef.current + 0.035);
      } else {
        morphRef.current = Math.max(0, morphRef.current - 0.06);
      }

      const rawM = morphRef.current;
      const morph =
        rawM < 0.5 ? 4 * rawM * rawM * rawM : 1 - Math.pow(-2 * rawM + 2, 3) / 2;

      const nearest = nearestStation(freq);
      const strength = signalStrength(freq, nearest.freq);
      const noise = 1 - strength;
      const midY = H / 2;

      ctx.fillStyle = rm ? "#0A0C0F" : "rgba(10, 12, 15, 0.34)";
      ctx.fillRect(0, 0, W, H);

      // CRT graticule grid
      ctx.strokeStyle = "rgba(52, 211, 153, 0.07)";
      ctx.lineWidth = 1;
      for (let c = 1; c < 10; c++) {
        const gx = Math.round((W / 10) * c) + 0.5;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let r = 1; r < 4; r++) {
        const gy = Math.round((H / 4) * r) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      const waveYAt = (pct: number) => {
        const carrierCycles = 2.0 + strength * 2.5;
        const amp = rm ? H * (0.08 + strength * 0.12) : H * (0.06 + strength * 0.16);
        const carrier = Math.sin(pct * Math.PI * 2 * carrierCycles + t * 2.8) * amp;
        const harmonic =
          Math.sin(pct * Math.PI * 2 * (carrierCycles * 2) - t * 1.4) *
          amp *
          0.22 *
          strength;
        const staticJitter = rm
          ? Math.sin(pct * Math.PI * 38) * noise * 7
          : (Math.random() - 0.5) * noise * 18 +
            Math.sin(pct * Math.PI * 29 + t * 11) * noise * 8;
        return midY + carrier + harmonic + staticJitter;
      };

      if (morph <= 0.01) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "#34D399";
        ctx.shadowBlur = 4 + strength * 10;
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.58 + strength * 0.42})`;

        ctx.beginPath();
        const steps = 180;
        for (let i = 0; i <= steps; i++) {
          const pct = i / steps;
          const x = pct * W;
          const y = waveYAt(pct);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        const trace = sampleWordTrace(nearest.label, W, H, 260);
        const total = trace.length;

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "#34D399";
        ctx.shadowBlur = 8 + morph * 10;
        ctx.lineWidth = 2.0 + morph * 0.6;
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.72 + morph * 0.28})`;

        ctx.beginPath();
        for (let i = 0; i < total; i++) {
          const pct = i / Math.max(1, total - 1);
          const wx = pct * W;
          const wy = waveYAt(pct);
          const pt = trace[i];

          const shimmerX = rm ? 0 : Math.sin(t * 9 + i * 0.2) * 0.35 * morph;
          const shimmerY = rm ? 0 : Math.cos(t * 7 + i * 0.3) * 0.35 * morph;

          const x = wx + (pt.x - wx) * morph + shimmerX;
          const y = wy + (pt.y - wy) * morph + shimmerY;

          if (i === 0 || (!pt.penDown && morph > 0.35)) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        if (morph > 0.5) {
          ctx.shadowBlur = 4;
          ctx.lineWidth = 1;
          ctx.strokeStyle = `rgba(52, 211, 153, ${(morph - 0.5) * 0.7})`;
          ctx.beginPath();
          ctx.moveTo(W * 0.18, H * 0.82);
          ctx.lineTo(W * 0.82, H * 0.82);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (!rm && !cancelled) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.offsetWidth || 600;
      const h = canvas.offsetHeight || 180;
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const observer = new ResizeObserver(() => {
      updateSize();
      if (propsRef.current.reducedMotion) renderFrame(0);
    });
    observer.observe(canvas);

    if (reducedMotion) {
      renderFrame(0);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [reducedMotion]);

  const nearest = nearestStation(frequency);
  const strength = signalStrength(frequency, nearest.freq);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: "var(--col-inset)",
        borderRadius: "var(--r-md)",
        overflow: "hidden",
        border: "1px solid var(--col-border-strong)",
        boxShadow: "inset 0 2px 14px rgba(0, 0, 0, 0.75)",
      }}
      role="img"
      aria-label={
        isLocked
          ? `Oscilloscope phosphor display locked on ${nearest.label} at ${nearest.freq.toFixed(1)} kHz`
          : `Oscilloscope displaying ${frequency.toFixed(1)} kHz waveform — ${
              strength > 0.4 ? "carrier signal approaching" : "noise and dead air"
            }`
      }
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.62) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
