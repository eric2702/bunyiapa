import { useEffect, useRef } from 'react';
import type { AcousticFeatures } from '../types/diagnosis';

interface AcousticCanvasProps {
  features: AcousticFeatures | null;
  isRecording: boolean;
  liveWaveSamples: number[];
  playbackProgress: number;
}

export function AcousticCanvas({
  features,
  isRecording,
  liveWaveSamples,
  playbackProgress,
}: AcousticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.floor(rect.width));
    const height = Math.max(76, Math.floor(rect.height));

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, width, height);

    const centerY = height / 2;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, centerY + 0.5);
    ctx.lineTo(width - 12, centerY + 0.5);
    ctx.stroke();

    if (isRecording && liveWaveSamples.length > 0) {
      ctx.strokeStyle = '#F87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const step = (width - 24) / Math.max(1, liveWaveSamples.length - 1);
      for (let i = 0; i < liveWaveSamples.length; i++) {
        const x = 12 + i * step;
        const y = centerY + liveWaveSamples[i] * (height * 0.4);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (features && features.waveformPeaks.length > 0) {
      const peaks = features.waveformPeaks;
      const padX = 14;
      const usableW = width - padX * 2;
      const barGap = usableW / peaks.length;
      const barW = Math.max(2, Math.floor(barGap * 0.6));
      const playedIndex = Math.floor(playbackProgress * peaks.length);

      for (let i = 0; i < peaks.length; i++) {
        const amp = Math.max(0.06, Math.min(1, peaks[i]));
        const halfH = amp * (height * 0.4);
        const x = padX + i * barGap;
        ctx.fillStyle =
          playbackProgress > 0 && i <= playedIndex ? '#38BDF8' : '#3B82F6';
        ctx.fillRect(x, centerY - halfH, barW, halfH * 2);
      }
    }

    ctx.restore();
  }, [features, isRecording, liveWaveSamples, playbackProgress]);

  return (
    <div className="w-full overflow-hidden rounded-xl bg-slate-900">
      <canvas
        ref={canvasRef}
        data-testid="acoustic-canvas"
        aria-label="Audio waveform visualizer"
        className="block h-20 w-full"
      />
    </div>
  );
}
