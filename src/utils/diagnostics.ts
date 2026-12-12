import type {
  DeviceCategory,
  Language,
  SafetyLevel,
  SavedScan,
} from '../types/diagnosis';

export const HISTORY_STORAGE_KEY = 'bunyiapa_scan_history_v1';
export const MAX_HISTORY_ITEMS = 25;

export function formatIdr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${formatted}`;
}

export function formatIdrRange(minIdr: number, maxIdr: number): string {
  const low = Math.min(minIdr, maxIdr);
  const high = Math.max(minIdr, maxIdr);
  if (low === 0 && high === 0) {
    return 'Rp 0';
  }
  if (low === high) {
    return formatIdr(low);
  }
  return `${formatIdr(low)} – ${formatIdr(high)}`;
}

export function normalizeSafetyLevel(value: unknown): SafetyLevel {
  if (typeof value !== 'string') return 'CAUTION';
  const upper = value.trim().toUpperCase();
  if (upper === 'DANGER' || upper === 'CRITICAL' || upper === 'BAHAYA') {
    return 'DANGER';
  }
  if (upper === 'SAFE' || upper === 'LOW' || upper === 'AMAN') {
    return 'SAFE';
  }
  return 'CAUTION';
}

export interface ValidationInput {
  hasAudio: boolean;
  deviceCategory: DeviceCategory | '';
  durationSec: number;
}

export interface ValidationResult {
  valid: boolean;
  errorCode?: 'missing_audio' | 'too_short' | 'missing_device';
}

export function validateDiagnosisInput(input: ValidationInput): ValidationResult {
  if (!input.hasAudio) {
    return { valid: false, errorCode: 'missing_audio' };
  }
  if (input.durationSec < 0.8) {
    return { valid: false, errorCode: 'too_short' };
  }
  if (!input.deviceCategory) {
    return { valid: false, errorCode: 'missing_device' };
  }
  return { valid: true };
}

export function buildShareableReportText(scan: SavedScan, lang: Language): string {
  const isId = lang === 'id';
  const { report, features } = scan;
  const lines: string[] = [
    `BunyiApa — ${report.headline}`,
    `${isId ? 'Tanggal' : 'Date'}: ${new Date(scan.createdAt).toLocaleString(isId ? 'id-ID' : 'en-US')}`,
    `${isId ? 'Status Keamanan' : 'Safety Status'}: ${report.safetyLevel} — ${report.safetyTitle}`,
    `${isId ? 'Tindakan Segera' : 'Immediate Action'}: ${report.safetyAction}`,
    `${isId ? 'Telemetri Audio' : 'Audio Telemetry'}: ${features.durationSec}s · ${features.rmsDb} dBFS · ${features.dominantHz} Hz`,
    '',
    isId ? 'Kemungkinan Penyebab:' : 'Probable Causes:',
    ...report.causes.map(
      (c, i) =>
        `${i + 1}. ${c.name} (${c.confidencePercent}% / ${c.likelihood}) — ${c.explanation}`
    ),
    '',
    `${isId ? 'Estimasi Biaya Wajar' : 'Fair Cost Estimate'}: ${formatIdrRange(
      report.fairCostEstimate.minIdr,
      report.fairCostEstimate.maxIdr
    )}`,
    report.fairCostEstimate.breakdown,
    '',
    isId ? 'Checklist Anti-Getok Harga:' : 'Anti-Overcharge Checklist:',
    ...report.antiScamChecklist.map((item, i) => `${i + 1}. ${item}`),
    '',
    isId ? 'Pesan untuk Teknisi / Bengkel:' : 'Script for Technician / Mechanic:',
    report.mechanicScript,
  ];
  return lines.join('\n');
}

export function parseStoredHistory(raw: string | null): SavedScan[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedScan =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.createdAt === 'string' &&
          typeof item.report === 'object' &&
          item.report !== null &&
          typeof item.report.headline === 'string'
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function upsertHistoryList(list: SavedScan[], next: SavedScan): SavedScan[] {
  const withoutExisting = list.filter((item) => item.id !== next.id);
  return [next, ...withoutExisting].slice(0, MAX_HISTORY_ITEMS);
}

export function removeFromHistoryList(list: SavedScan[], id: string): SavedScan[] {
  return list.filter((item) => item.id !== id);
}

export function loadScanHistory(): SavedScan[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseStoredHistory(window.localStorage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveScanHistory(scans: SavedScan[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(scans.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore quota errors gracefully
  }
}
