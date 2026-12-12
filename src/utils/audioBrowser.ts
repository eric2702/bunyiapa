import type { AcousticFeatures } from '../types/diagnosis';
import { analyzeAudioSamples } from './soundSamples';

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read media file.'));
    reader.readAsDataURL(blob);
  });
}

export async function decodeAudioBlobToFeatures(
  blob: Blob,
  fallbackDurationSec = 4.0
): Promise<AcousticFeatures> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    return buildFallbackFeatures(fallbackDurationSec);
  }

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);

    // Downsample to ~16kHz for fast, consistent Goertzel spectrum extraction
    const targetRate = 16000;
    const ratio = audioBuffer.sampleRate / targetRate;
    let monoSamples: Float32Array;
    let effectiveRate: number;

    if (ratio > 1.2) {
      const nextLen = Math.max(1, Math.floor(channelData.length / ratio));
      monoSamples = new Float32Array(nextLen);
      for (let i = 0; i < nextLen; i++) {
        monoSamples[i] = channelData[Math.floor(i * ratio)];
      }
      effectiveRate = targetRate;
    } else {
      monoSamples = channelData;
      effectiveRate = audioBuffer.sampleRate;
    }

    return analyzeAudioSamples(monoSamples, effectiveRate);
  } catch {
    return buildFallbackFeatures(fallbackDurationSec);
  } finally {
    ctx.close().catch(() => undefined);
  }
}

function buildFallbackFeatures(durationSec: number): AcousticFeatures {
  return {
    durationSec: Number(Math.max(1, durationSec).toFixed(2)),
    sampleRate: 16000,
    rmsDb: -22.0,
    peakAmplitude: 0.48,
    dominantHz: 250,
    impulsesPerSec: 1.0,
    signalQuality: 'clear',
    waveformPeaks: Array.from({ length: 96 }, (_, idx) =>
      Number((0.18 + 0.32 * Math.abs(Math.sin(idx * 0.28))).toFixed(3))
    ),
    spectrumBins: [0.35, 0.72, 0.58, 0.44, 0.38, 0.3, 0.25, 0.2, 0.16, 0.14, 0.12, 0.1],
  };
}
