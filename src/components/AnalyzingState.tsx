import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import type { Language } from '../types/diagnosis';
import { UI_COPY } from '../utils/i18n';

interface AnalyzingStateProps {
  lang: Language;
  sourceLabel?: string;
}

const BAR_DELAYS_MS = [0, 120, 240, 90, 310, 160, 40, 260, 140];
const BAR_HEIGHTS_PX = [20, 34, 46, 30, 52, 38, 44, 28, 22];

export function AnalyzingState({ lang, sourceLabel }: AnalyzingStateProps) {
  const copy = UI_COPY[lang];
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setActiveStep(1), 2200);
    const t2 = window.setTimeout(() => setActiveStep(2), 4800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="analyzing-skeleton"
      className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white px-6 py-10 sm:px-10 sm:py-12 space-y-8"
    >
      {/* Animated Acoustic Equalizer Stage */}
      <div className="flex flex-col items-center space-y-5 text-center">
        <div
          aria-hidden="true"
          className="flex h-24 w-44 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 shadow-inner"
        >
          {BAR_HEIGHTS_PX.map((barH, idx) => (
            <span
              key={idx}
              className="animate-sound-bar w-1.5 rounded-full bg-blue-500"
              style={{
                height: `${barH}px`,
                animationDelay: `${BAR_DELAYS_MS[idx]}ms`,
              }}
            />
          ))}
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {copy.stage.analyzingTitle}
          </h2>
          <p className="text-sm text-slate-500">
            {sourceLabel || copy.stage.analyzingDesc}
          </p>
        </div>

        {/* Smooth Indeterminate Scan Bar */}
        <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-100">
          <div className="animate-scan-sweep h-full w-1/3 rounded-full bg-blue-600" />
        </div>
      </div>

      {/* Clear Sequential Listening Steps */}
      <ol className="mx-auto max-w-md space-y-3 border-t border-slate-100 pt-6">
        {copy.stage.analyzingSteps.map((label, idx) => {
          const done = idx < activeStep;
          const current = idx === activeStep;
          return (
            <li
              key={idx}
              className={`flex items-center gap-3 text-sm transition-opacity duration-200 ${
                done || current ? 'text-slate-900 opacity-100' : 'text-slate-400 opacity-60'
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full shrink-0 ${
                  done
                    ? 'bg-emerald-100 text-emerald-700'
                    : current
                      ? 'bg-blue-50 text-blue-600'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : current ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="font-mono text-[11px] tabular-nums">{idx + 1}</span>
                )}
              </span>
              <span className={current ? 'font-semibold' : 'font-normal'}>
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
