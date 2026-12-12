import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type {
  AcousticFeatures,
  DemoSampleId,
  DeviceCategory,
  DiagnosisReport,
  Language,
  RefinementEntry,
  SavedScan,
} from './types/diagnosis';
import {
  DEMO_SAMPLES,
  analyzeAudioSamples,
  encodePcmToWav,
  synthesizeDemoPcm,
  uint8ToBase64,
} from './utils/soundSamples';
import { blobToBase64, decodeAudioBlobToFeatures } from './utils/audioBrowser';
import {
  buildShareableReportText,
  loadScanHistory,
  removeFromHistoryList,
  saveScanHistory,
  upsertHistoryList,
  validateDiagnosisInput,
} from './utils/diagnostics';
import { getDeviceLabel, UI_COPY } from './utils/i18n';
import { CaptureStage } from './components/CaptureStage';
import { AnalyzingState } from './components/AnalyzingState';
import { DiagnosisReportView } from './components/DiagnosisReportView';
import { HistoryView } from './components/HistoryView';
import { GuideView } from './components/GuideView';

type ActiveTab = 'analyze' | 'history' | 'guide';

const MAX_RECORD_SEC = 15;

export default function App() {
  const [lang, setLang] = useState<Language>('id');
  const [activeTab, setActiveTab] = useState<ActiveTab>('analyze');

  // Audio capture & playback state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [liveWaveSamples, setLiveWaveSamples] = useState<number[]>([]);
  const [micError, setMicError] = useState<string | null>(null);

  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/wav');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioSourceLabel, setAudioSourceLabel] = useState<string>('');
  const [activeSampleId, setActiveSampleId] = useState<DemoSampleId | null>(null);
  const [features, setFeatures] = useState<AcousticFeatures | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  // Context & optional photo
  const [deviceCategory, setDeviceCategory] = useState<DeviceCategory>('motorbike');
  const [symptomNote, setSymptomNote] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMimeType, setPhotoMimeType] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  // Diagnosis & refinement state
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);
  const [report, setReport] = useState<DiagnosisReport | null>(null);
  const [refinements, setRefinements] = useState<RefinementEntry[]>([]);
  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  // Local history
  const [history, setHistory] = useState<SavedScan[]>(() => loadScanHistory());

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const copy = UI_COPY[lang];

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const stopPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setPlaybackProgress(0);
  }, []);

  const cleanupRecordingHardware = useCallback(() => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setLiveWaveSamples([]);
  }, []);

  const handleStopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  }, []);

  const handleStartRecording = useCallback(async () => {
    setMicError(null);
    setValidationMessage(null);
    setApiError(null);
    stopPlayback();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(copy.capture.micDenied);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      mediaStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;

        const buffer = new Uint8Array(analyser.frequencyBinCount);
        const tickWave = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteTimeDomainData(buffer);
          const normalized: number[] = [];
          for (let i = 0; i < buffer.length; i += 2) {
            normalized.push((buffer[i] - 128) / 128);
          }
          setLiveWaveSamples(normalized);
          rafRef.current = window.requestAnimationFrame(tickWave);
        };
        rafRef.current = window.requestAnimationFrame(tickWave);
      }

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
      ];
      const supportedType = preferredTypes.find(
        (t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
      );

      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      recordChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const elapsedSec = Math.max(
          0.2,
          (Date.now() - recordStartMsRef.current) / 1000
        );
        cleanupRecordingHardware();
        const rawMime = recorder.mimeType || supportedType || 'audio/webm';
        const blob = new Blob(recordChunksRef.current, { type: rawMime });

        const nextUrl = URL.createObjectURL(blob);
        const [b64, extracted] = await Promise.all([
          blobToBase64(blob),
          decodeAudioBlobToFeatures(blob, elapsedSec),
        ]);

        setAudioBase64(b64);
        setAudioMimeType(rawMime.split(';')[0]);
        setAudioUrl(nextUrl);
        setFeatures(extracted);
        setActiveSampleId(null);
        setAudioSourceLabel(
          lang === 'id'
            ? `Rekaman (${extracted.durationSec.toFixed(1)} dtk)`
            : `Recording (${extracted.durationSec.toFixed(1)} s)`
        );
        setReport(null);
        setRefinements([]);
        setCurrentScanId(null);
      };

      recordStartMsRef.current = Date.now();
      setRecordingSec(0);
      setIsRecording(true);
      recorder.start(250);

      recordTimerRef.current = window.setInterval(() => {
        const sec = (Date.now() - recordStartMsRef.current) / 1000;
        setRecordingSec(sec);
        if (sec >= MAX_RECORD_SEC) {
          handleStopRecording();
        }
      }, 100);
    } catch {
      cleanupRecordingHardware();
      setIsRecording(false);
      setMicError(copy.capture.micDenied);
    }
  }, [audioUrl, cleanupRecordingHardware, copy.capture.micDenied, handleStopRecording, lang, stopPlayback]);

  const handleAudioFileSelected = useCallback(
    async (file: File) => {
      setMicError(null);
      setValidationMessage(null);
      setApiError(null);
      stopPlayback();

      const nextUrl = URL.createObjectURL(file);
      const [b64, extracted] = await Promise.all([
        blobToBase64(file),
        decodeAudioBlobToFeatures(file, 4.0),
      ]);

      setAudioBase64(b64);
      setAudioMimeType(file.type || 'audio/wav');
      setAudioUrl(nextUrl);
      setFeatures(extracted);
      setActiveSampleId(null);
      setAudioSourceLabel(file.name);
      setReport(null);
      setRefinements([]);
      setCurrentScanId(null);
    },
    [audioUrl, stopPlayback]
  );

  const handleLoadSample = useCallback(
    (sampleId: DemoSampleId) => {
      const preset = DEMO_SAMPLES.find((s) => s.id === sampleId);
      if (!preset) return;

      setMicError(null);
      setValidationMessage(null);
      setApiError(null);
      stopPlayback();

      const pcm = synthesizeDemoPcm(sampleId, 16000);
      const wavBytes = encodePcmToWav(pcm, 16000);
      const extracted = analyzeAudioSamples(pcm, 16000);
      const b64 = uint8ToBase64(wavBytes);
      const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });

      const nextUrl = URL.createObjectURL(blob);

      setAudioBase64(b64);
      setAudioMimeType('audio/wav');
      setAudioUrl(nextUrl);
      setFeatures(extracted);
      setActiveSampleId(sampleId);
      setDeviceCategory(preset.deviceCategory);
      setSymptomNote(preset.defaultSymptom[lang]);
      setAudioSourceLabel(preset.title[lang]);
      setReport(null);
      setRefinements([]);
      setCurrentScanId(null);
      setActiveTab('analyze');
    },
    [audioUrl, lang, stopPlayback]
  );

  const handlePhotoSelected = useCallback(async (file: File) => {
    const preview = URL.createObjectURL(file);
    const b64 = await blobToBase64(file);
    setPhotoPreviewUrl(preview);
    setPhotoBase64(b64);
    setPhotoMimeType(file.type || 'image/jpeg');
  }, []);

  const handleRemovePhoto = useCallback(() => {
    setPhotoPreviewUrl(null);
    setPhotoBase64(null);
    setPhotoMimeType(null);
  }, []);

  const handleResetScan = useCallback(() => {
    stopPlayback();
    if (isRecording) handleStopRecording();
    setAudioBase64(null);
    setAudioUrl(null);
    setAudioSourceLabel('');
    setActiveSampleId(null);
    setFeatures(null);
    setSymptomNote('');
    handleRemovePhoto();
    setValidationMessage(null);
    setApiError(null);
    setReport(null);
    setRefinements([]);
    setCurrentScanId(null);
    setActiveTab('analyze');
  }, [handleRemovePhoto, handleStopRecording, isRecording, stopPlayback]);

  const handleTogglePlay = useCallback(() => {
    const el = audioElRef.current;
    if (!el || !audioUrl) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [audioUrl, isPlaying]);

  const handleRunDiagnosis = useCallback(async () => {
    const check = validateDiagnosisInput({
      hasAudio: Boolean(audioBase64),
      deviceCategory,
      durationSec: features?.durationSec ?? 0,
    });

    if (!check.valid) {
      if (check.errorCode === 'too_short') {
        setValidationMessage(copy.capture.validationTooShort);
      } else {
        setValidationMessage(copy.capture.validationMissingAudio);
      }
      return;
    }

    setValidationMessage(null);
    setApiError(null);
    setRefineError(null);
    setIsAnalyzing(true);
    setReport(null);
    setRefinements([]);

    try {
      const response = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          audioMimeType,
          photoBase64,
          photoMimeType,
          deviceCategory,
          symptomNote,
          language: lang,
          acousticFeatures: features,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.report) {
        throw new Error(payload.error || 'Diagnosis request failed.');
      }

      const nextReport = payload.report as DiagnosisReport;
      const scanId = `scan-${Date.now()}`;

      setReport(nextReport);
      setCurrentScanId(scanId);

      if (features) {
        const saved: SavedScan = {
          id: scanId,
          createdAt: new Date().toISOString(),
          language: lang,
          deviceCategory,
          sourceLabel: audioSourceLabel || getDeviceLabel(deviceCategory, lang),
          symptomNote,
          hasPhoto: Boolean(photoBase64),
          features,
          report: nextReport,
          refinements: [],
        };
        setHistory((prev) => {
          const updated = upsertHistoryList(prev, saved);
          saveScanHistory(updated);
          return updated;
        });
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to complete sound analysis.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [
    audioBase64,
    audioMimeType,
    audioSourceLabel,
    copy.capture.validationMissingAudio,
    copy.capture.validationTooShort,
    deviceCategory,
    features,
    lang,
    photoBase64,
    photoMimeType,
    symptomNote,
  ]);

  const handleSubmitRefinement = useCallback(
    async (userAnswer: string) => {
      if (!report) return;
      setIsRefining(true);
      setRefineError(null);

      try {
        const response = await fetch('/api/refine', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            report,
            deviceCategory,
            language: lang,
            userAnswer,
          }),
        });
        const payload = await response.json();
        if (!response.ok || !payload.refinement) {
          throw new Error(payload.error || 'Failed to refine diagnosis.');
        }

        const entry: RefinementEntry = {
          userAnswer,
          ...payload.refinement,
        };

        setRefinements((prev) => {
          const nextRefs = [...prev, entry];
          if (currentScanId) {
            setHistory((hist) => {
              const updated = hist.map((item) =>
                item.id === currentScanId ? { ...item, refinements: nextRefs } : item
              );
              saveScanHistory(updated);
              return updated;
            });
          }
          return nextRefs;
        });
      } catch (err) {
        setRefineError(
          err instanceof Error ? err.message : 'Unable to refine diagnosis.'
        );
      } finally {
        setIsRefining(false);
      }
    },
    [currentScanId, deviceCategory, lang, report]
  );

  const handleDownloadReport = useCallback(() => {
    if (!report || !features) return;
    const scan: SavedScan = {
      id: currentScanId || `scan-${Date.now()}`,
      createdAt: new Date().toISOString(),
      language: lang,
      deviceCategory,
      sourceLabel: audioSourceLabel || getDeviceLabel(deviceCategory, lang),
      symptomNote,
      hasPhoto: Boolean(photoBase64),
      features,
      report,
      refinements,
    };
    const text = buildShareableReportText(scan, lang);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bunyiapa-report-${deviceCategory}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [
    audioSourceLabel,
    currentScanId,
    deviceCategory,
    features,
    lang,
    photoBase64,
    refinements,
    report,
    symptomNote,
  ]);

  const handleOpenHistoryScan = useCallback(
    (scan: SavedScan) => {
      stopPlayback();
      setAudioBase64(null);
      setAudioUrl(null);
      setActiveSampleId(null);
      setAudioSourceLabel(scan.sourceLabel);
      setDeviceCategory(scan.deviceCategory);
      setSymptomNote(scan.symptomNote);
      setFeatures(scan.features);
      setReport(scan.report);
      setRefinements(scan.refinements || []);
      setCurrentScanId(scan.id);
      setApiError(null);
      setValidationMessage(null);
      setActiveTab('analyze');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [stopPlayback]
  );

  const handleDeleteHistoryScan = useCallback((id: string) => {
    setHistory((prev) => {
      const updated = removeFromHistoryList(prev, id);
      saveScanHistory(updated);
      return updated;
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal 3-Zone Top Bar */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('analyze');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BunyiApa
          </a>

          <nav
            aria-label="Primary"
            className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setActiveTab('analyze')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'analyze'
                  ? 'text-slate-900 underline decoration-blue-600 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              {copy.nav.analyze}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'text-slate-900 underline decoration-blue-600 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              {copy.nav.history}
              {history.length > 0 ? ` (${history.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'text-slate-900 underline decoration-blue-600 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              {copy.nav.guide}
            </button>
          </nav>

          <button
            type="button"
            onClick={handleResetScan}
            className="hidden sm:inline-flex min-h-9 items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {copy.nav.newScan}
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
        {/* Quiet Compact Language Toggle */}
        <div className="mb-6 flex justify-end">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => setLang('id')}
              aria-pressed={lang === 'id'}
              className={`min-h-7 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                lang === 'id'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`min-h-7 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Hidden Shared Audio Element */}
        {audioUrl && (
          <audio
            ref={audioElRef}
            src={audioUrl}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration > 0) {
                setPlaybackProgress(el.currentTime / el.duration);
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              setPlaybackProgress(0);
            }}
            className="hidden"
          />
        )}

        {activeTab === 'history' && (
          <div className="mx-auto w-full max-w-2xl">
            <HistoryView
              lang={lang}
              scans={history}
              onOpenScan={handleOpenHistoryScan}
              onDeleteScan={handleDeleteHistoryScan}
              onStartNew={handleResetScan}
            />
          </div>
        )}

        {activeTab === 'guide' && (
          <GuideView lang={lang} onStartAnalyze={() => setActiveTab('analyze')} />
        )}

        {activeTab === 'analyze' && (
          <div className="my-auto space-y-6 pb-8">
            {/* Show Capture Stage + clean below-the-fold overview when no report is active */}
            {!report && !isAnalyzing && (
              <>
                <CaptureStage
                  lang={lang}
                  isRecording={isRecording}
                  recordingSec={recordingSec}
                  maxRecordSec={MAX_RECORD_SEC}
                  liveWaveSamples={liveWaveSamples}
                  hasAudio={Boolean(audioBase64)}
                  audioUrl={audioUrl}
                  audioSourceLabel={audioSourceLabel}
                  activeSampleId={activeSampleId}
                  features={features}
                  isPlaying={isPlaying}
                  playbackProgress={playbackProgress}
                  micError={micError}
                  deviceCategory={deviceCategory}
                  symptomNote={symptomNote}
                  photoPreviewUrl={photoPreviewUrl}
                  validationMessage={validationMessage}
                  isAnalyzing={isAnalyzing}
                  onStartRecording={handleStartRecording}
                  onStopRecording={handleStopRecording}
                  onAudioFileSelected={handleAudioFileSelected}
                  onLoadSample={handleLoadSample}
                  onClearAudio={handleResetScan}
                  onTogglePlay={handleTogglePlay}
                  onSelectDevice={setDeviceCategory}
                  onChangeSymptom={setSymptomNote}
                  onPhotoSelected={handlePhotoSelected}
                  onRemovePhoto={handleRemovePhoto}
                  onRunDiagnosis={handleRunDiagnosis}
                />
                <GuideView lang={lang} compact={true} />
              </>
            )}

            {/* Animated Acoustic Listening / Analyzing State */}
            {isAnalyzing && (
              <AnalyzingState lang={lang} sourceLabel={audioSourceLabel} />
            )}

            {/* Recoverable Error Alert */}
            {!isAnalyzing && apiError && (
              <div
                role="alert"
                className="mx-auto flex w-full max-w-2xl items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                <p>{apiError}</p>
              </div>
            )}

            {/* Tabbed Diagnosis Report */}
            {!isAnalyzing && report && (
              <DiagnosisReportView
                lang={lang}
                report={report}
                refinements={refinements}
                isRefining={isRefining}
                refineError={refineError}
                onSubmitRefinement={handleSubmitRefinement}
                onDownloadReport={handleDownloadReport}
                onScanAnother={handleResetScan}
              />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 text-xs text-slate-400 sm:px-6">
          <span>BunyiApa</span>
          <span>
            {lang === 'id'
              ? 'Utamakan keamanan listrik & mesin'
              : 'Prioritize electrical & mechanical safety'}
          </span>
        </div>
      </footer>
    </div>
  );
}
