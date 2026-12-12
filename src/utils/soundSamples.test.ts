import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_SAMPLES,
  analyzeAudioSamples,
  encodePcmToWav,
  synthesizeDemoPcm,
  uint8ToBase64,
} from './soundSamples';

test('synthesizes valid 16-bit RIFF WAVE buffers for all demo fault samples', () => {
  for (const sample of DEMO_SAMPLES) {
    const pcm = synthesizeDemoPcm(sample.id, 16000);
    assert.equal(pcm.length, Math.floor(sample.durationSec * 16000));

    const wav = encodePcmToWav(pcm, 16000);
    assert.equal(wav.length, 44 + pcm.length * 2);

    const header = String.fromCharCode(wav[0], wav[1], wav[2], wav[3]);
    const waveTag = String.fromCharCode(wav[8], wav[9], wav[10], wav[11]);
    assert.equal(header, 'RIFF');
    assert.equal(waveTag, 'WAVE');

    const b64 = uint8ToBase64(wav.subarray(0, 12));
    assert.ok(b64.startsWith('UklGR'), 'Base64 WAV must begin with RIFF signature');
  }
});

test('acoustic analyzer distinguishes high-frequency scooter squeal from low-frequency AC hum', () => {
  const scooterPcm = synthesizeDemoPcm('scooter-cvt', 16000);
  const acPcm = synthesizeDemoPcm('ac-rattle', 16000);

  const scooterFeatures = analyzeAudioSamples(scooterPcm, 16000);
  const acFeatures = analyzeAudioSamples(acPcm, 16000);

  assert.equal(scooterFeatures.waveformPeaks.length, 96);
  assert.equal(scooterFeatures.spectrumBins.length, 12);
  assert.equal(scooterFeatures.signalQuality, 'clear');
  assert.equal(acFeatures.signalQuality, 'clear');

  // Scooter squeal has strong energy in the 3100 Hz bin (index 10)
  assert.ok(
    scooterFeatures.spectrumBins[10] > 0.45,
    `Expected strong 3.1kHz squeal energy, got ${scooterFeatures.spectrumBins[10]}`
  );
  // AC rattle is dominated by lower frequency bands (<= 400 Hz)
  assert.ok(
    acFeatures.dominantHz <= 400,
    `Expected AC dominant frequency <= 400 Hz, got ${acFeatures.dominantHz}`
  );
});

test('acoustic analyzer flags near-silent audio as quiet', () => {
  const silent = new Float32Array(16000).fill(0.0005);
  const features = analyzeAudioSamples(silent, 16000);
  assert.equal(features.signalQuality, 'quiet');
  assert.ok(features.rmsDb < -50);
});
