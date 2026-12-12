import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type {
  DiagnosisReport,
  Language,
  RefinementEntry,
  SafetyLevel,
} from '../types/diagnosis';
import { formatIdrRange, normalizeSafetyLevel } from '../utils/diagnostics';
import { UI_COPY } from '../utils/i18n';

interface DiagnosisReportViewProps {
  lang: Language;
  report: DiagnosisReport;
  refinements: RefinementEntry[];
  isRefining: boolean;
  refineError: string | null;
  onSubmitRefinement: (answer: string) => void;
  onDownloadReport: () => void;
  onScanAnother: () => void;
}

type ReportTab = 'causes' | 'pricing' | 'refine';

function getSafetyTone(level: SafetyLevel) {
  if (level === 'DANGER') {
    return {
      surface: 'border-red-200 bg-red-50 text-red-950',
      accent: 'text-red-700',
      Icon: ShieldAlert,
    };
  }
  if (level === 'SAFE') {
    return {
      surface: 'border-emerald-200 bg-emerald-50 text-emerald-950',
      accent: 'text-emerald-700',
      Icon: CheckCircle2,
    };
  }
  return {
    surface: 'border-amber-200 bg-amber-50 text-amber-950',
    accent: 'text-amber-700',
    Icon: AlertTriangle,
  };
}

export function DiagnosisReportView({
  lang,
  report,
  refinements,
  isRefining,
  refineError,
  onSubmitRefinement,
  onDownloadReport,
  onScanAnother,
}: DiagnosisReportViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('causes');
  const [copied, setCopied] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const copy = UI_COPY[lang];

  const safetyLevel = normalizeSafetyLevel(report.safetyLevel);
  const tone = getSafetyTone(safetyLevel);
  const SafetyIcon = tone.Icon;
  const topCause = report.causes[0];

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(report.mechanicScript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = report.mechanicScript;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = answerInput.trim();
    if (!trimmed || isRefining) return;
    onSubmitRefinement(trimmed);
    setAnswerInput('');
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5" data-testid="diagnosis-report">
      {/* Top Safety + Headline Summary Card */}
      <section className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${tone.surface}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <SafetyIcon className={`h-4 w-4 shrink-0 ${tone.accent}`} aria-hidden="true" />
            <span className={tone.accent}>{copy.safetyLabels[safetyLevel]}</span>
          </div>
          <button
            type="button"
            onClick={onScanAnother}
            className="flex min-h-8 items-center gap-1.5 text-xs font-semibold opacity-75 hover:opacity-100 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.report.scanAnother}</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {report.headline}
          </h2>
          <p className="text-sm leading-relaxed opacity-90">
            <span className="font-semibold">{copy.report.immediateAction}: </span>
            {report.safetyAction}
          </p>
        </div>

        {/* Key Snapshot Row: Top Suspect + Fair Price */}
        <div className="grid grid-cols-1 gap-3 border-t border-black/10 pt-4 sm:grid-cols-2">
          <div>
            <p className="text-xs opacity-70">{copy.report.topSuspectLabel}</p>
            <p className="mt-0.5 text-sm font-semibold">
              {topCause ? `${topCause.name} (${topCause.confidencePercent}%)` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs opacity-70">{copy.report.fairCostLabel}</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums">
              {formatIdrRange(
                report.fairCostEstimate.minIdr,
                report.fairCostEstimate.maxIdr
              )
                .split(' – ')
                .map((part, idx, arr) => (
                  <span key={idx}>
                    <span className="whitespace-nowrap">{part}</span>
                    {idx < arr.length - 1 ? ' – ' : ''}
                  </span>
                ))}
            </p>
          </div>
        </div>
      </section>

      {/* Clean 3-Tab Switcher (Progressive Disclosure) */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div
          role="tablist"
          aria-label="Diagnosis details"
          className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1"
        >
          {(
            [
              { id: 'causes', label: copy.report.tabs.causes },
              { id: 'pricing', label: copy.report.tabs.pricing },
              { id: 'refine', label: copy.report.tabs.refine },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-10 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {/* Tab 1: Causes & What Was Heard */}
          {activeTab === 'causes' && (
            <div className="space-y-6">
              <div className="divide-y divide-slate-100">
                {report.causes.map((cause, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {cause.name}
                      </h3>
                      <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                        {cause.confidencePercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-blue-600"
                        style={{
                          width: `${Math.max(8, Math.min(100, cause.confidencePercent))}%`,
                        }}
                      />
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {cause.explanation}
                    </p>
                    <p className="text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {copy.report.diyCheckLabel}:{' '}
                      </span>
                      {cause.diyCheck}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-500">
                  {copy.report.acousticCues}
                </h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600">
                  {report.acousticObservations.map((cue, idx) => (
                    <li key={idx} className="flex items-baseline gap-2">
                      <span className="font-mono text-slate-400 tabular-nums">0{idx + 1}.</span>
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Tab 2: Fair Price, Anti-Scam Checklist & Mechanic Script */}
          {activeTab === 'pricing' && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatIdrRange(
                    report.fairCostEstimate.minIdr,
                    report.fairCostEstimate.maxIdr
                  )}
                </p>
                <p className="text-sm leading-relaxed text-slate-600">
                  {report.fairCostEstimate.breakdown}
                </p>
                <p className="text-xs text-slate-400">{copy.report.costDisclaimer}</p>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  {copy.report.antiScamHeading}
                </h3>
                <ol className="space-y-2 text-sm text-slate-700">
                  {report.antiScamChecklist.map((item, idx) => (
                    <li key={idx} className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                        {idx + 1}.
                      </span>
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {copy.report.scriptHeading}
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span>{copy.report.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        <span>{copy.report.copyScript}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {report.mechanicScript}
                </p>
              </div>
            </div>
          )}

          {/* Tab 3: Follow-Up Refinement */}
          {activeTab === 'refine' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  {copy.report.refineHeading}
                </h3>
                <p className="text-sm leading-relaxed text-slate-700">
                  {report.followUpQuestion}
                </p>
              </div>

              {refinements.length > 0 && (
                <div className="space-y-3" data-testid="refinement-list">
                  {refinements.map((ref, idx) => {
                    const refSafety = normalizeSafetyLevel(ref.updatedSafetyLevel);
                    return (
                      <div
                        key={idx}
                        className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm"
                      >
                        <p className="text-xs text-slate-500">“{ref.userAnswer}”</p>
                        <p className="font-semibold text-slate-900">
                          {copy.report.updatedCause}: {ref.mostLikelyCause} ·{' '}
                          <span className="font-normal text-slate-600">
                            {copy.safetyLabels[refSafety]}
                          </span>
                        </p>
                        <p className="text-slate-700 leading-relaxed">{ref.updatedSummary}</p>
                        <p className="text-xs text-slate-600">
                          <span className="font-semibold">{copy.report.nextStepLabel}: </span>
                          {ref.nextStep}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleRefineSubmit} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder={copy.report.refinePlaceholder}
                  aria-label={copy.report.refineHeading}
                  className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isRefining || !answerInput.trim()}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRefining ? copy.report.refining : copy.report.refineSubmit}</span>
                </button>
              </form>

              {refineError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {refineError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Quiet Utility Actions */}
      <div className="flex items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={handleCopyScript}
          className="flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>{copy.report.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>{copy.report.copyScript}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onDownloadReport}
          className="flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>{copy.report.downloadReport}</span>
        </button>
      </div>
    </div>
  );
}
