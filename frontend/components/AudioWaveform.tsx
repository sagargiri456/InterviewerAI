"use client";

import React, { useEffect, useRef, useState } from "react";

interface AudioWaveformProps {
  isActive: boolean;
  stream?: MediaStream | null;
  audioElement?: HTMLAudioElement | null;
  variant?: "indigo" | "rose";
  barCount?: number;
  label?: string;
}

const DEFAULT_BAR_COUNT = 24;

function buildIdleLevels(count: number): number[] {
  return Array.from({ length: count }, () => 18);
}

/**
 * Renders a real-time audio-reactive vertical bar waveform using Web Audio API's
 * AnalyserNode for either a microphone MediaStream or a TTS HTMLAudioElement,
 * with a smooth synthetic wave fallback if Web Audio analysis is unavailable.
 */
export default function AudioWaveform({
  isActive,
  stream = null,
  audioElement = null,
  variant = "indigo",
  barCount = DEFAULT_BAR_COUNT,
  label,
}: AudioWaveformProps) {
  const [levels, setLevels] = useState<number[]>(() => buildIdleLevels(barCount));
  const rafRef = useRef<number | null>(null);
  const mediaSourceMapRef = useRef<
    WeakMap<HTMLAudioElement, { ctx: AudioContext; analyser: AnalyserNode }>
  >(new WeakMap());

  useEffect(() => {
    if (!isActive) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const resetId = requestAnimationFrame(() => {
        setLevels(buildIdleLevels(barCount));
      });
      return () => cancelAnimationFrame(resetId);
    }

    let cancelled = false;
    let ownedCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;

    const AudioCtx =
      typeof window !== "undefined"
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        : undefined;

    if (AudioCtx && stream) {
      try {
        const ctx = new AudioCtx();
        ownedCtx = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const node = ctx.createAnalyser();
        node.fftSize = 64;
        node.smoothingTimeConstant = 0.72;
        source.connect(node);
        analyser = node;
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => {});
        }
      } catch {
        analyser = null;
      }
    } else if (AudioCtx && audioElement) {
      try {
        let cached = mediaSourceMapRef.current.get(audioElement);
        if (!cached) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaElementSource(audioElement);
          const node = ctx.createAnalyser();
          node.fftSize = 64;
          node.smoothingTimeConstant = 0.75;
          source.connect(node);
          node.connect(ctx.destination);
          cached = { ctx, analyser: node };
          mediaSourceMapRef.current.set(audioElement, cached);
        }
        analyser = cached.analyser;
        if (cached.ctx.state === "suspended") {
          void cached.ctx.resume().catch(() => {});
        }
      } catch {
        analyser = null;
      }
    }

    const bufferLength = analyser ? analyser.frequencyBinCount : 0;
    const dataArray = analyser ? new Uint8Array(bufferLength) : null;
    const half = Math.ceil(barCount / 2);

    const tick = (time: number) => {
      if (cancelled) return;

      if (analyser && dataArray) {
        analyser.getByteFrequencyData(dataArray);
        const next: number[] = new Array(barCount);

        // Map lower/mid speech frequencies symmetrically from center outward
        const usableBins = Math.max(1, Math.min(dataArray.length, half + 4));
        for (let i = 0; i < barCount; i++) {
          const distFromCenter = Math.abs(i - (barCount - 1) / 2);
          const normDist = distFromCenter / Math.max(1, (barCount - 1) / 2);
          const binIdx = Math.min(
            usableBins - 1,
            Math.floor(normDist * (usableBins - 1))
          );
          const raw = dataArray[binIdx] / 255;
          const boosted = Math.min(1, Math.pow(raw, 0.75) * 1.15);
          const gentleIdle = 16 + Math.sin(time * 0.008 + i * 0.5) * 4;
          next[i] = Math.round(Math.max(gentleIdle, 18 + boosted * 82));
        }
        setLevels(next);
      } else {
        // Fallback smooth wave if Web Audio is unavailable
        const next = Array.from({ length: barCount }, (_, i) => {
          const wave =
            Math.sin(time * 0.01 + i * 0.55) * 0.5 +
            Math.cos(time * 0.017 - i * 0.35) * 0.5;
          return Math.round(32 + (wave + 1) * 28);
        });
        setLevels(next);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (ownedCtx) {
        void ownedCtx.close().catch(() => {});
      }
    };
  }, [isActive, stream, audioElement, barCount]);

  if (!isActive) return null;

  const isRose = variant === "rose";

  return (
    <div
      aria-live="polite"
      className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2 ${
        isRose
          ? "bg-rose-50/70 border-rose-200/80 text-rose-700"
          : "bg-indigo-50/70 border-indigo-200/80 text-indigo-700"
      }`}
    >
      <div className="flex items-center gap-2 shrink-0">
        <span className="relative flex h-2 w-2">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              isRose ? "bg-rose-500" : "bg-indigo-500"
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              isRose ? "bg-rose-600" : "bg-indigo-600"
            }`}
          />
        </span>
        {label && (
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider">
            {label}
          </span>
        )}
      </div>

      <div
        className="flex items-center justify-end gap-1 h-7 flex-1 min-w-[110px] max-w-[240px]"
        aria-hidden="true"
      >
        {levels.map((heightPct, idx) => (
          <span
            key={idx}
            className={`w-1 rounded-full transition-[height] duration-75 ${
              isRose ? "bg-rose-500" : "bg-indigo-600"
            }`}
            style={{ height: `${heightPct}%` }}
          />
        ))}
      </div>
    </div>
  );
}
