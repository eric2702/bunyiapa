import type { AcousticFeatures, DemoSampleId, DemoSamplePreset, SignalQuality } from '../types/diagnosis';

export const DEMO_SAMPLES: DemoSamplePreset[] = [
  {
    id: 'fridge-relay',
    deviceCategory: 'fridge',
    durationSec: 4.5,
    title: {
      id: 'Kulkas Bunyi "Tek... Tek..." Berulang',
      en: 'Fridge Periodic Relay Clicking',
    },
    subtitle: {
      id: 'Kompresor mencoba menyala lalu mati tiap ~1,5 detik',
      en: 'Compressor hum interrupted by sharp overload clicks',
    },
    defaultSymptom: {
      id: 'Lampu kulkas menyala tapi freezer mulai tidak dingin, bunyi klik dari bagian belakang bawah.',
      en: 'Inside light works but freezer is warming up; sharp click comes from the lower rear.',
    },
    acousticProfileHint: {
      id: '50 Hz dengung rendah · Klik transien tiap ~1,5 dtk',
      en: '50 Hz low hum · Transient click pair every ~1.5 s',
    },
  },
  {
    id: 'outlet-arc',
    deviceCategory: 'electrical',
    durationSec: 4.0,
    title: {
      id: 'Stop Kontak Mendesis & Berdengung',
      en: 'Wall Outlet Buzzing & Arcing',
    },
    subtitle: {
      id: 'Dengung listrik 50/100 Hz disertai percikan desis acak',
      en: '50/100 Hz hum with irregular high-frequency crackle',
    },
    defaultSymptom: {
      id: 'Terjadi saat colokan dispenser atau rice cooker terpasang, terasa agak hangat.',
      en: 'Happens when heavy appliance plug is inserted; faceplate feels slightly warm.',
    },
    acousticProfileHint: {
      id: '100 Hz dengung · Percikan broadband acak',
      en: '100 Hz mains buzz · Irregular broadband crackle',
    },
  },
  {
    id: 'scooter-cvt',
    deviceCategory: 'motorbike',
    durationSec: 4.5,
    title: {
      id: 'Motor Matic Decit & Ketukan CVT',
      en: 'Scooter CVT Chatter & Squeal',
    },
    subtitle: {
      id: 'Getaran idle disertai decit logam nada tinggi saat gas awal',
      en: 'Idle thump with high-pitched metallic squeal on takeoff',
    },
    defaultSymptom: {
      id: 'Bunyi berdecit keras saat tarikan awal dari berhenti dan kadang gredek di bak CVT.',
      en: 'Sharp metallic squeal when accelerating from a stop with low chatter near the rear pulley.',
    },
    acousticProfileHint: {
      id: '3,1 kHz decit harmonik · Ketukan 14 Hz',
      en: '3.1 kHz harmonic squeal · 14 Hz pulley knock',
    },
  },
  {
    id: 'ac-rattle',
    deviceCategory: 'ac',
    durationSec: 4.5,
    title: {
      id: 'Unit Outdoor AC Bergetar Keras',
      en: 'AC Outdoor Fan Shroud Rattle',
    },
    subtitle: {
      id: 'Dengung kompresor disertai getaran logam ritmis ~11 Hz',
      en: 'Steady airflow hum with rhythmic 11 Hz casing clatter',
    },
    defaultSymptom: {
      id: 'AC masih cukup dingin tapi unit luar bergetar keras dan berisik sampai terdengar ke dalam kamar.',
      en: 'Still cools fairly well, but outdoor unit vibrates loudly against the wall bracket.',
    },
    acousticProfileHint: {
      id: '100 Hz kompresor · Getaran logam 11 Hz',
      en: '100 Hz compressor · 11 Hz metallic rattle',
    },
  },
];

// Deterministic PRNG so unit tests and demo audio generation are 100% reproducible
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function synthesizeDemoPcm(
  sampleId: DemoSampleId,
  sampleRate = 16000
): Float32Array {
  const preset = DEMO_SAMPLES.find((s) => s.id === sampleId);
  const durationSec = preset ? preset.durationSec : 4.0;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const pcm = new Float32Array(totalSamples);
  const rand = createRng(
    sampleId === 'fridge-relay'
      ? 101
      : sampleId === 'outlet-arc'
        ? 202
        : sampleId === 'scooter-cvt'
          ? 303
          : 404
  );

  let enginePhase = 0;
  let squealPhase = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const white = rand() * 2 - 1;
    let value = 0;

    if (sampleId === 'fridge-relay') {
      // Quiet 50Hz + 100Hz fridge cabinet resonance + periodic overload starter click every 1.45s
      const cyclePos = t % 1.45;
      const attemptHum =
        cyclePos > 0.12 && cyclePos < 0.72
          ? (Math.sin(2 * Math.PI * 50 * t) * 0.24 +
              Math.sin(2 * Math.PI * 100 * t) * 0.16 +
              Math.sin(2 * Math.PI * 150 * t) * 0.08) *
            Math.min(1, (cyclePos - 0.12) * 14)
          : Math.sin(2 * Math.PI * 50 * t) * 0.03;

      // Sharp metallic click at start (0.12s) and trip-off click at (0.72s)
      const click1Env =
        cyclePos >= 0.11 && cyclePos < 0.155
          ? Math.exp(-(cyclePos - 0.11) * 140)
          : 0;
      const click2Env =
        cyclePos >= 0.715 && cyclePos < 0.76
          ? Math.exp(-(cyclePos - 0.715) * 165)
          : 0;
      const clickSignal =
        (click1Env * 0.85 + click2Env * 0.92) *
        (Math.sin(2 * Math.PI * 1850 * t) * 0.65 +
          Math.sin(2 * Math.PI * 3400 * t) * 0.35 +
          white * 0.45);

      value = attemptHum + clickSignal + white * 0.015;
    } else if (sampleId === 'outlet-arc') {
      // 50Hz/100Hz transformer hum + sharp erratic high-voltage arcing crackles
      const mains =
        Math.sin(2 * Math.PI * 50 * t) * 0.14 +
        Math.sin(2 * Math.PI * 100 * t) * 0.24 +
        Math.sin(2 * Math.PI * 200 * t) * 0.09;

      // Irregular crackle bursts driven by modulated probability
      const burstWindow =
        Math.sin(2 * Math.PI * 1.9 * t) > 0.15 || Math.sin(2 * Math.PI * 5.3 * t) > 0.65;
      const sparkSpike = burstWindow && rand() > 0.962 ? (rand() * 2 - 1) * 0.95 : 0;
      const sizzle = burstWindow ? white * 0.16 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 100 * t)) : 0;

      value = mains + sparkSpike + sizzle + white * 0.025;
    } else if (sampleId === 'scooter-cvt') {
      // 4-stroke scooter idle thump (~24-38 Hz firing) + metallic 3.1kHz harmonic squeal swells + 14Hz roller rattle
      const throttleWave = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.55 * t - 0.7);
      const engineHz = 26 + throttleWave * 14;
      enginePhase += (2 * Math.PI * engineHz) / sampleRate;
      const enginePulse =
        Math.sin(enginePhase) * 0.2 + Math.sin(enginePhase * 3) * 0.12;

      const squealGate = throttleWave > 0.28 ? (throttleWave - 0.28) / 0.72 : 0;
      const squealHz = 3100 + 28 * Math.sin(2 * Math.PI * 3.2 * t);
      squealPhase += (2 * Math.PI * squealHz) / sampleRate;
      const squeal =
        squealGate *
        0.44 *
        (Math.sin(squealPhase) + 0.28 * Math.sin(squealPhase * 1.5));

      const rattleCycle = (t * 14) % 1;
      const rattleHit = rattleCycle < 0.18 ? Math.exp(-rattleCycle * 26) : 0;
      const rattle =
        rattleHit * 0.26 * (Math.sin(2 * Math.PI * 920 * t) + white * 0.45);

      value = enginePulse + squeal + rattle + white * 0.04;
    } else {
      // AC outdoor unit: steady 100Hz compressor drone + broadband fan air + rhythmic 11.5Hz loose shroud rattle
      const compressor =
        Math.sin(2 * Math.PI * 50 * t) * 0.16 +
        Math.sin(2 * Math.PI * 100 * t) * 0.22 +
        Math.sin(2 * Math.PI * 150 * t) * 0.08;
      const rattleMod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 11.5 * t);
      const rattlePulse = Math.pow(rattleMod, 4);
      const metallicShroud =
        rattlePulse *
        0.46 *
        (Math.sin(2 * Math.PI * 420 * t) * 0.6 +
          Math.sin(2 * Math.PI * 760 * t) * 0.4 +
          white * 0.35);
      const airflow = white * 0.09;

      value = compressor + metallicShroud + airflow;
    }

    // Gentle fade-in/out to prevent artificial buffer edge clicks
    const edgeFade = Math.min(1, i / (sampleRate * 0.04), (totalSamples - 1 - i) / (sampleRate * 0.04));
    pcm[i] = Math.max(-0.98, Math.min(0.98, value * edgeFade));
  }

  return pcm;
}

export function encodePcmToWav(samples: Float32Array, sampleRate = 16000): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

const SPECTRUM_CENTERS_HZ = [
  50, 100, 160, 250, 400, 630, 900, 1250, 1750, 2400, 3100, 4000,
];

function goertzelBandPower(
  samples: Float32Array,
  sampleRate: number,
  targetHz: number
): number {
  const frameSize = Math.min(512, samples.length);
  if (frameSize < 32 || targetHz >= sampleRate / 2) return 0;

  const maxFrames = 24;
  const stride = Math.max(frameSize, Math.floor((samples.length - frameSize) / Math.max(1, maxFrames - 1)));
  const omega = (2 * Math.PI * targetHz) / sampleRate;
  const coeff = 2 * Math.cos(omega);

  let totalPower = 0;
  let frameCount = 0;

  for (let start = 0; start + frameSize <= samples.length && frameCount < maxFrames; start += stride) {
    let sPrev = 0;
    let sPrev2 = 0;
    for (let i = 0; i < frameSize; i++) {
      // Hann window suppresses spectral leakage across frequency bins
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (frameSize - 1)));
      const s = samples[start + i] * w + coeff * sPrev - sPrev2;
      sPrev2 = sPrev;
      sPrev = s;
    }
    const power = sPrev2 * sPrev2 + sPrev * sPrev - coeff * sPrev * sPrev2;
    totalPower += Math.max(0, power) / (frameSize * frameSize);
    frameCount++;
  }

  return frameCount > 0 ? totalPower / frameCount : 0;
}

export function analyzeAudioSamples(
  samples: Float32Array,
  sampleRate = 16000
): AcousticFeatures {
  const length = samples.length;
  const durationSec = length > 0 ? Number((length / sampleRate).toFixed(2)) : 0;

  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
    sumSq += samples[i] * samples[i];
  }

  const rms = length > 0 ? Math.sqrt(sumSq / length) : 0;
  const rmsDb = rms > 1e-6 ? Number((20 * Math.log10(rms)).toFixed(1)) : -60;

  // Waveform peaks (96 bars for crisp oscilloscope canvas)
  const barCount = 96;
  const waveformPeaks: number[] = [];
  const step = Math.max(1, Math.floor(length / barCount));
  for (let b = 0; b < barCount; b++) {
    const start = b * step;
    const end = Math.min(length, start + step);
    let maxVal = 0;
    for (let j = start; j < end; j++) {
      const v = Math.abs(samples[j]);
      if (v > maxVal) maxVal = v;
    }
    waveformPeaks.push(Number(maxVal.toFixed(3)));
  }

  // Evaluate 12 diagnostic frequency bands via Hann-windowed Welch Goertzel frames
  const rawPowers = SPECTRUM_CENTERS_HZ.map((hz) => goertzelBandPower(samples, sampleRate, hz));
  const maxPower = Math.max(...rawPowers, 1e-9);
  const spectrumBins = rawPowers.map((p) => Number(Math.sqrt(p / maxPower).toFixed(3)));

  let dominantIdx = 0;
  for (let i = 1; i < rawPowers.length; i++) {
    if (rawPowers[i] > rawPowers[dominantIdx]) {
      dominantIdx = i;
    }
  }
  const dominantHz = SPECTRUM_CENTERS_HZ[dominantIdx];

  // Count transient impulses (short-window energy spikes > 2.4x mean envelope)
  const frameLen = Math.max(1, Math.floor(sampleRate * 0.025)); // 25ms frames
  const frameEnergies: number[] = [];
  for (let i = 0; i < length; i += frameLen) {
    let e = 0;
    const end = Math.min(length, i + frameLen);
    for (let j = i; j < end; j++) {
      e += samples[j] * samples[j];
    }
    frameEnergies.push(Math.sqrt(e / Math.max(1, end - i)));
  }

  const avgEnergy =
    frameEnergies.reduce((acc, v) => acc + v, 0) / Math.max(1, frameEnergies.length);
  const threshold = Math.max(0.08, avgEnergy * 2.1);
  let impulses = 0;
  let cooldown = 0;
  for (let i = 0; i < frameEnergies.length; i++) {
    if (cooldown > 0) {
      cooldown--;
      continue;
    }
    if (frameEnergies[i] > threshold) {
      impulses++;
      cooldown = 3; // ~75ms refractory window
    }
  }
  const impulsesPerSec =
    durationSec > 0 ? Number((impulses / durationSec).toFixed(1)) : 0;

  let signalQuality: SignalQuality = 'clear';
  if (rmsDb < -38 || peak < 0.04) {
    signalQuality = 'quiet';
  } else if (peak >= 0.99) {
    signalQuality = 'clipped';
  }

  return {
    durationSec,
    sampleRate,
    rmsDb,
    peakAmplitude: Number(peak.toFixed(3)),
    dominantHz,
    impulsesPerSec,
    signalQuality,
    waveformPeaks,
    spectrumBins,
  };
}
