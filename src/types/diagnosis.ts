export type Language = 'id' | 'en';

export type DeviceCategory =
  | 'motorbike'
  | 'ac'
  | 'fridge'
  | 'washing_machine'
  | 'electrical'
  | 'fan_appliance'
  | 'car'
  | 'other';

export type SafetyLevel = 'SAFE' | 'CAUTION' | 'DANGER';

export type SignalQuality = 'clear' | 'quiet' | 'clipped';

export interface AcousticFeatures {
  durationSec: number;
  sampleRate: number;
  rmsDb: number;
  peakAmplitude: number;
  dominantHz: number;
  impulsesPerSec: number;
  signalQuality: SignalQuality;
  waveformPeaks: number[];
  spectrumBins: number[];
}

export interface DiagnosisCause {
  name: string;
  likelihood: 'High' | 'Medium' | 'Low';
  confidencePercent: number;
  explanation: string;
  diyCheck: string;
}

export interface FairCostEstimate {
  minIdr: number;
  maxIdr: number;
  breakdown: string;
}

export interface DiagnosisReport {
  headline: string;
  safetyLevel: SafetyLevel;
  safetyTitle: string;
  safetyAction: string;
  acousticObservations: string[];
  signalQualityNote: string;
  causes: DiagnosisCause[];
  fairCostEstimate: FairCostEstimate;
  antiScamChecklist: string[];
  mechanicScript: string;
  followUpQuestion: string;
}

export interface RefinementEntry {
  userAnswer: string;
  updatedSummary: string;
  mostLikelyCause: string;
  updatedSafetyLevel: SafetyLevel;
  nextStep: string;
  updatedCostNote: string;
}

export interface SavedScan {
  id: string;
  createdAt: string;
  language: Language;
  deviceCategory: DeviceCategory;
  sourceLabel: string;
  symptomNote: string;
  hasPhoto: boolean;
  features: AcousticFeatures;
  report: DiagnosisReport;
  refinements: RefinementEntry[];
}

export type DemoSampleId = 'scooter-cvt' | 'ac-rattle' | 'fridge-relay' | 'outlet-arc';

export interface DemoSamplePreset {
  id: DemoSampleId;
  deviceCategory: DeviceCategory;
  durationSec: number;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  defaultSymptom: Record<Language, string>;
  acousticProfileHint: Record<Language, string>;
}
