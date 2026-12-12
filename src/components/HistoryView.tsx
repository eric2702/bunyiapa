import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { Language, SavedScan } from '../types/diagnosis';
import { formatIdrRange, normalizeSafetyLevel } from '../utils/diagnostics';
import { getDeviceLabel, UI_COPY } from '../utils/i18n';

interface HistoryViewProps {
  lang: Language;
  scans: SavedScan[];
  onOpenScan: (scan: SavedScan) => void;
  onDeleteScan: (id: string) => void;
  onStartNew: () => void;
}

export function HistoryView({
  lang,
  scans,
  onOpenScan,
  onDeleteScan,
  onStartNew,
}: HistoryViewProps) {
  const copy = UI_COPY[lang];

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {copy.history.heading}
        </h1>
        <p className="text-sm text-slate-600">{copy.history.subheading}</p>
      </div>

      {scans.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">
              {copy.history.emptyTitle}
            </h2>
            <p className="mx-auto max-w-md text-sm text-slate-600">
              {copy.history.emptyDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            {copy.history.startFirst}
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {scans.map((scan) => {
            const safety = normalizeSafetyLevel(scan.report.safetyLevel);
            const safetyColor =
              safety === 'DANGER'
                ? 'text-red-700'
                : safety === 'SAFE'
                  ? 'text-emerald-700'
                  : 'text-amber-700';

            return (
              <div
                key={scan.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span>{getDeviceLabel(scan.deviceCategory, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${safetyColor}`}>
                      {copy.safetyLabels[safety]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(scan.createdAt).toLocaleDateString(
                        lang === 'id' ? 'id-ID' : 'en-US',
                        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
                      )}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 truncate">
                    {scan.report.headline}
                  </h2>
                  <p className="font-mono text-xs text-slate-600 tabular-nums">
                    {formatIdrRange(
                      scan.report.fairCostEstimate.minIdr,
                      scan.report.fairCostEstimate.maxIdr
                    )}{' '}
                    · {scan.features.durationSec}s · {scan.features.dominantHz} Hz
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenScan(scan)}
                    className="flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <span>{copy.history.openScan}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScan(scan.id)}
                    aria-label={`${copy.history.deleteScan} '${scan.report.headline}'`}
                    className="flex min-h-10 items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
