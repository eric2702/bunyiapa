import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShareableReportText,
  formatIdr,
  formatIdrRange,
  normalizeSafetyLevel,
  parseStoredHistory,
  removeFromHistoryList,
  upsertHistoryList,
  validateDiagnosisInput,
} from './diagnostics';
import type { SavedScan } from '../types/diagnosis';

const mockScan: SavedScan = {
  id: 'scan-1',
  createdAt: '2026-12-11T10:00:00.000Z',
  language: 'id',
  deviceCategory: 'fridge',
  sourceLabel: 'Kulkas Bunyi Tek',
  symptomNote: 'Freezer kurang dingin',
  hasPhoto: false,
  features: {
    durationSec: 4.5,
    sampleRate: 16000,
    rmsDb: -18.4,
    peakAmplitude: 0.72,
    dominantHz: 100,
    impulsesPerSec: 1.3,
    signalQuality: 'clear',
    waveformPeaks: [0.2, 0.5],
    spectrumBins: [0.3, 1.0],
  },
  report: {
    headline: 'Relay PTC Kompresor Kulkas Bermasalah',
    safetyLevel: 'CAUTION',
    safetyTitle: 'Cabut Sementara Jika Terasa Sangat Panas',
    safetyAction: 'Cabut steker 15 menit lalu periksa bagian belakang bawah.',
    acousticObservations: ['Dengung 50Hz pendek diikuti bunyi klik tajam'],
    signalQualityNote: 'Sinyal cukup jernih untuk analisa awal.',
    causes: [
      {
        name: 'PTC Starter Relay Aus',
        likelihood: 'High',
        confidencePercent: 78,
        explanation: 'Relay gagal memulai putaran kompresor sehingga overload memutus arus.',
        diyCheck: 'Dengarkan apakah bunyi klik berasal tepat dari kotak hitam di samping kompresor.',
      },
    ],
    fairCostEstimate: {
      minIdr: 85000,
      maxIdr: 220000,
      breakdown: 'Komponen relay Rp 35.000–70.000 + jasa teknisi Rp 50.000–150.000.',
    },
    antiScamChecklist: [
      'Minta teknisi tes relay PTC dulu sebelum langsung menyarankan ganti kompresor.',
    ],
    mechanicScript: 'Halo Pak, kulkas saya bunyi klik tiap beberapa detik dan tidak dingin. Bisa bantu cek PTC relay dulu?',
    followUpQuestion: 'Apakah bodi kompresor di belakang terasa sangat panas saat disentuh sebentar?',
  },
  refinements: [],
};

test('formats IDR values and ranges with Indonesian thousand separators', () => {
  assert.equal(formatIdr(75000), 'Rp 75.000');
  assert.equal(formatIdr(1250000), 'Rp 1.250.000');
  assert.equal(formatIdrRange(220000, 85000), 'Rp 85.000 – Rp 220.000');
  assert.equal(formatIdrRange(50000, 50000), 'Rp 50.000');
});

test('normalizes safety level strings safely', () => {
  assert.equal(normalizeSafetyLevel('danger'), 'DANGER');
  assert.equal(normalizeSafetyLevel('BAHAYA'), 'DANGER');
  assert.equal(normalizeSafetyLevel('safe'), 'SAFE');
  assert.equal(normalizeSafetyLevel('unknown-value'), 'CAUTION');
});

test('validates required diagnosis inputs without silent fallbacks', () => {
  assert.deepEqual(
    validateDiagnosisInput({ hasAudio: false, deviceCategory: 'ac', durationSec: 4 }),
    { valid: false, errorCode: 'missing_audio' }
  );
  assert.deepEqual(
    validateDiagnosisInput({ hasAudio: true, deviceCategory: 'ac', durationSec: 0.4 }),
    { valid: false, errorCode: 'too_short' }
  );
  assert.deepEqual(
    validateDiagnosisInput({ hasAudio: true, deviceCategory: '', durationSec: 4 }),
    { valid: false, errorCode: 'missing_device' }
  );
  assert.deepEqual(
    validateDiagnosisInput({ hasAudio: true, deviceCategory: 'ac', durationSec: 4 }),
    { valid: true }
  );
});

test('history serialization, upsert, and removal preserve valid entries', () => {
  assert.deepEqual(parseStoredHistory('not-json'), []);
  const added = upsertHistoryList([], mockScan);
  assert.equal(added.length, 1);

  const raw = JSON.stringify(added);
  const parsed = parseStoredHistory(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, 'scan-1');

  const removed = removeFromHistoryList(parsed, 'scan-1');
  assert.equal(removed.length, 0);
});

test('builds shareable text summary containing fair cost and checklist', () => {
  const txt = buildShareableReportText(mockScan, 'id');
  assert.ok(txt.includes('Rp 85.000 – Rp 220.000'));
  assert.ok(txt.includes('PTC Starter Relay Aus'));
  assert.ok(txt.includes('Checklist Anti-Getok Harga'));
});
