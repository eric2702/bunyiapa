import { useRef, useState } from 'react';
import {
  Bike,
  Camera,
  MessageSquarePlus,
  Mic,
  Pause,
  Play,
  Refrigerator,
  Square,
  Upload,
  WashingMachine,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type {
  AcousticFeatures,
  DemoSampleId,
  DeviceCategory,
  Language,
} from '../types/diagnosis';
import { DEMO_SAMPLES } from '../utils/soundSamples';
import { DEVICE_CATEGORIES, SAMPLE_SHORT_LABELS, UI_COPY } from '../utils/i18n';
import { AcousticCanvas } from './AcousticCanvas';

interface CaptureStageProps {
  lang: Language;
  isRecording: boolean;
  recordingSec: number;
  maxRecordSec: number;
  liveWaveSamples: number[];
  hasAudio: boolean;
  audioUrl: string | null;
  audioSourceLabel: string;
  activeSampleId: DemoSampleId | null;
  features: AcousticFeatures | null;
  isPlaying: boolean;
  playbackProgress: number;
  micError: string | null;
  deviceCategory: DeviceCategory;
  symptomNote: string;
  photoPreviewUrl: string | null;
  validationMessage: string | null;
  isAnalyzing: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onAudioFileSelected: (file: File) => void;
  onLoadSample: (id: DemoSampleId) => void;
  onClearAudio: () => void;
  onTogglePlay: () => void;
  onSelectDevice: (cat: DeviceCategory) => void;
  onChangeSymptom: (val: string) => void;
  onPhotoSelected: (file: File) => void;
  onRemovePhoto: () => void;
  onRunDiagnosis: () => void;
}

function DeviceIcon({ id, className }: { id: DeviceCategory; className?: string }) {
  switch (id) {
    case 'motorbike':
      return <Bike className={className} aria-hidden="true" />;
    case 'ac':
      return <Wind className={className} aria-hidden="true" />;
    case 'fridge':
      return <Refrigerator className={className} aria-hidden="true" />;
    case 'washing_machine':
      return <WashingMachine className={className} aria-hidden="true" />;
    case 'electrical':
      return <Zap className={className} aria-hidden="true" />;
    default:
      return <Wrench className={className} aria-hidden="true" />;
  }
}

export function CaptureStage({
  lang,
  isRecording,
  recordingSec,
  maxRecordSec,
  liveWaveSamples,
  hasAudio,
  audioUrl,
  audioSourceLabel,
  activeSampleId,
  features,
  isPlaying,
  playbackProgress,
  micError,
  deviceCategory,
  symptomNote,
  photoPreviewUrl,
  validationMessage,
  isAnalyzing,
  onStartRecording,
  onStopRecording,
  onAudioFileSelected,
  onLoadSample,
  onClearAudio,
  onTogglePlay,
  onSelectDevice,
  onChangeSymptom,
  onPhotoSelected,
  onRemovePhoto,
  onRunDiagnosis,
}: CaptureStageProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [showNote, setShowNote] = useState(false);
  const copy = UI_COPY[lang];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center space-y-8">
      {/* Crisp Minimal Headline */}
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          {copy.hero.title}
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          {copy.hero.subtitle}
        </p>
      </div>

      {/* Compact Single-Row Machine Picker */}
      <div
        role="radiogroup"
        aria-label={lang === 'id' ? 'Pilih mesin' : 'Select machine'}
        className="grid w-full grid-cols-3 gap-2 sm:grid-cols-6"
      >
        {DEVICE_CATEGORIES.map((item) => {
          const active = item.id === deviceCategory;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectDevice(item.id)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-xs font-medium transition-all ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <DeviceIcon
                id={item.id}
                className={`h-5 w-5 ${active ? 'text-blue-600' : 'text-slate-500'}`}
              />
              <span className="whitespace-nowrap">{item.label[lang]}</span>
            </button>
          );
        })}
      </div>

      {/* Dominant Focal Anchor: Single Big Modern Listen Button OR Ready Audio Card */}
      {!hasAudio || isRecording ? (
        <div className="flex w-full flex-col items-center space-y-6 py-2">
          <button
            type="button"
            onClick={isRecording ? onStopRecording : onStartRecording}
            disabled={isAnalyzing}
            aria-label={isRecording ? copy.capture.tapToStop : copy.capture.tapToListen}
            className={`group relative flex h-44 w-44 flex-col items-center justify-center gap-2 rounded-full text-white transition-transform duration-150 active:scale-95 focus-visible:ring-4 focus-visible:ring-blue-300 ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-600/25'
                : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/25'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-9 w-9 fill-current" aria-hidden="true" />
                <span className="text-sm font-semibold">{copy.capture.tapToStop}</span>
                <span className="font-mono text-xs tabular-nums opacity-90">
                  {recordingSec.toFixed(1)}s / {maxRecordSec}s
                </span>
              </>
            ) : (
              <>
                <Mic className="h-11 w-11 transition-transform group-hover:scale-105" aria-hidden="true" />
                <span className="text-base font-semibold tracking-tight">
                  {copy.capture.tapToListen}
                </span>
              </>
            )}
          </button>

          {isRecording && (
            <div className="w-full max-w-md space-y-2">
              <AcousticCanvas
                features={null}
                isRecording={true}
                liveWaveSamples={liveWaveSamples}
                playbackProgress={0}
              />
              <p className="text-center text-xs font-medium text-red-700">
                {copy.capture.listening}
              </p>
            </div>
          )}

          {/* Quiet Secondary Controls */}
          {!isRecording && (
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="flex min-h-9 items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.capture.uploadAudio}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex min-h-9 items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{photoPreviewUrl ? copy.capture.photoReady : copy.capture.addPhoto}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => setShowNote((v) => !v)}
                className="flex min-h-9 items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.capture.addNote}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Compact Loaded Audio Card -> Ready to Analyze */
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {audioUrl && (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? copy.stage.pauseAudio : copy.stage.playAudio}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white transition-colors hover:bg-slate-800 shrink-0"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
                  )}
                </button>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {audioSourceLabel}
                </p>
                {features && (
                  <p className="font-mono text-xs text-slate-500 tabular-nums">
                    {features.durationSec.toFixed(1)} s · {features.dominantHz} Hz ·{' '}
                    {copy.signalLabels[features.signalQuality]}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClearAudio}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              {copy.capture.changeAudio}
            </button>
          </div>

          <AcousticCanvas
            features={features}
            isRecording={false}
            liveWaveSamples={[]}
            playbackProgress={playbackProgress}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex min-h-9 items-center gap-1.5 hover:text-slate-900 whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{photoPreviewUrl ? copy.capture.photoReady : copy.capture.addPhoto}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNote((v) => !v)}
                className="flex min-h-9 items-center gap-1.5 hover:text-slate-900 whitespace-nowrap"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.capture.addNote}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onRunDiagnosis}
              disabled={isAnalyzing}
              className="flex min-h-11 flex-1 sm:flex-none items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {isAnalyzing ? copy.capture.analyzingBtn : copy.capture.diagnoseBtn}
            </button>
          </div>
        </div>
      )}

      {/* Optional Hidden Inputs */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg"
        aria-label={copy.capture.uploadAudio}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onAudioFileSelected(file);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={copy.capture.addPhoto}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onPhotoSelected(file);
            e.target.value = '';
          }
        }}
      />

      {/* Optional Photo Preview / Note Drawer (only visible when toggled or populated) */}
      {(photoPreviewUrl || showNote || symptomNote.trim().length > 0) && (
        <div className="w-full space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          {photoPreviewUrl && (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={photoPreviewUrl}
                  alt={copy.capture.photoReady}
                  className="h-10 w-10 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <span className="text-xs font-medium text-slate-700">
                  {copy.capture.photoReady}
                </span>
              </div>
              <button
                type="button"
                onClick={onRemovePhoto}
                aria-label={lang === 'id' ? 'Hapus foto' : 'Remove photo'}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {(showNote || symptomNote.trim().length > 0) && (
            <input
              type="text"
              value={symptomNote}
              onChange={(e) => onChangeSymptom(e.target.value)}
              placeholder={copy.capture.notePlaceholder}
              aria-label={copy.capture.addNote}
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          )}
        </div>
      )}

      {micError && (
        <p role="alert" className="w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900">
          {micError}
        </p>
      )}

      {validationMessage && (
        <p role="alert" className="text-center text-xs font-medium text-amber-800">
          {validationMessage}
        </p>
      )}

      {/* Minimal 1-Line Playable Demo Samples */}
      <div className="w-full space-y-2.5 pt-2 text-center">
        <p className="text-xs text-slate-500">{copy.capture.trySample}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DEMO_SAMPLES.map((sample) => {
            const active = activeSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onLoadSample(sample.id)}
                className={`flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <DeviceIcon
                  id={sample.deviceCategory}
                  className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`}
                />
                <span>{SAMPLE_SHORT_LABELS[sample.id]?.[lang] ?? sample.title[lang]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
