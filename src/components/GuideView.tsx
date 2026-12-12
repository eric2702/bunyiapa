import type { Language } from '../types/diagnosis';
import { UI_COPY } from '../utils/i18n';

interface GuideViewProps {
  lang: Language;
  onStartAnalyze?: () => void;
  compact?: boolean;
}

export function GuideView({ lang, onStartAnalyze, compact = false }: GuideViewProps) {
  const copy = UI_COPY[lang];

  return (
    <section
      aria-label={copy.guide.aboutLabel}
      className={`mx-auto w-full max-w-3xl space-y-10 ${
        compact ? 'border-t border-slate-200/80 pt-12 mt-12' : ''
      }`}
    >
      {/* What This App Is */}
      <div className="space-y-2.5 text-center">
        <p className="text-xs font-semibold text-blue-600">{copy.guide.aboutLabel}</p>
        {compact ? (
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {copy.guide.aboutTitle}
          </h2>
        ) : (
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {copy.guide.aboutTitle}
          </h1>
        )}
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600">
          {copy.guide.aboutBody}
        </p>
      </div>

      {/* Embedded 1-Minute Tutorial Video */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {copy.guide.videoTitle}
            </h3>
            <p className="text-xs text-slate-500">{copy.guide.videoSubtitle}</p>
          </div>
          <a
            href="/assets/bunyiapa-tutorial.mp4"
            download="bunyiapa-demo.mp4"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {copy.guide.videoDownload}
          </a>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
          <video
            controls
            playsInline
            preload="metadata"
            poster="/assets/bunyiapa-tutorial-poster.jpg"
            aria-label={copy.guide.videoTitle}
            className="block aspect-16/10 w-full bg-slate-950"
          >
            <source src="/assets/bunyiapa-tutorial.mp4" type="video/mp4" />
          </video>
        </div>
      </div>

      {/* 3 Simple Steps */}
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <h3 className="text-base font-semibold text-slate-900">
            {copy.guide.heading}
          </h3>
          <p className="text-xs text-slate-500">{copy.guide.subheading}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {copy.guide.steps.map((step) => (
            <div
              key={step.num}
              className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <p className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                {step.num}
              </p>
              <h4 className="text-sm font-semibold text-slate-900">{step.title}</h4>
              <p className="text-xs leading-relaxed text-slate-600">{step.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4 Clean Capabilities */}
      <div className="space-y-4">
        <h3 className="text-center text-base font-semibold text-slate-900">
          {copy.guide.benefitsTitle}
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {copy.guide.benefits.map((item, idx) => (
            <div
              key={idx}
              className="space-y-1 rounded-2xl border border-slate-200/90 bg-white px-5 py-4"
            >
              <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
              <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recording Tips (shown in full How It Works view or compactly below) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          {copy.guide.tipsTitle}
        </h3>
        <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
          {copy.guide.tips.map((tip, idx) => (
            <li key={idx} className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                0{idx + 1}.
              </span>
              <span className="leading-relaxed">{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {onStartAnalyze && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onStartAnalyze}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            {copy.guide.startBtn}
          </button>
        </div>
      )}
    </section>
  );
}
