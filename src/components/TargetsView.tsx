import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, RotateCcw, Target } from 'lucide-react';
import {
  GradeThresholds,
  PaperEntry,
  TargetScores,
} from '../types';
import {
  DEFAULT_TARGETS,
  SUBJECT_META,
  computeCombinedMathsAverage,
  computeSubjectAverage,
  formatDateShort,
  formatPaperLabel,
  getGrade,
  getGradeTextClass,
  getSubjectBreakdownStats,
  round1,
  sortReverseChronological,
} from '../utils/scoring';

interface TargetsViewProps {
  entries: PaperEntry[];
  targets: TargetScores;
  thresholds: GradeThresholds;
  onUpdateTargets: (targets: Partial<TargetScores>) => void;
  onEditEntry: (entry: PaperEntry) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const TargetsView: React.FC<TargetsViewProps> = ({
  entries,
  targets,
  thresholds,
  onUpdateTargets,
  onEditEntry,
  onNotify,
}) => {
  const [draft, setDraft] = useState<TargetScores>(targets);

  useEffect(() => {
    setDraft(targets);
  }, [targets]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const clamp = (v: number) => Math.max(1, Math.min(100, Math.round(v)));
    onUpdateTargets({
      combined_maths: clamp(draft.combined_maths),
      physics: clamp(draft.physics),
      chemistry: clamp(draft.chemistry),
      pure: clamp(draft.pure),
      applied: clamp(draft.applied),
      weeklyTarget: clamp(draft.weeklyTarget),
    });
    onNotify('Targets saved successfully.', 'success');
  };

  const analysis = useMemo(() => {
    const mathAvg = computeCombinedMathsAverage(entries);
    const items = [
      {
        key: 'combined_maths' as const,
        label: 'Combined Mathematics',
        current: mathAvg.combined,
        target: targets.combined_maths,
        bar: SUBJECT_META.combined_maths.barClass,
        text: SUBJECT_META.combined_maths.textClass,
      },
      {
        key: 'pure' as const,
        label: 'Pure Maths',
        current: mathAvg.pure,
        target: targets.pure,
        bar: 'bg-violet-500',
        text: 'text-violet-600 dark:text-violet-400',
      },
      {
        key: 'applied' as const,
        label: 'Applied Maths',
        current: mathAvg.applied,
        target: targets.applied,
        bar: 'bg-fuchsia-500',
        text: 'text-fuchsia-600 dark:text-fuchsia-400',
      },
      {
        key: 'physics' as const,
        label: 'Physics',
        current: computeSubjectAverage(entries, 'physics'),
        target: targets.physics,
        bar: SUBJECT_META.physics.barClass,
        text: SUBJECT_META.physics.textClass,
      },
      {
        key: 'chemistry' as const,
        label: 'Chemistry',
        current: computeSubjectAverage(entries, 'chemistry'),
        target: targets.chemistry,
        bar: SUBJECT_META.chemistry.barClass,
        text: SUBJECT_META.chemistry.textClass,
      },
    ];

    const phB = getSubjectBreakdownStats(entries, 'physics');
    const chB = getSubjectBreakdownStats(entries, 'chemistry');

    const mistakeNotes = sortReverseChronological(
      entries.filter((e) => e.notes && e.notes.trim().length > 0)
    ).slice(0, 8);

    return { items, phB, chB, mistakeNotes };
  }, [entries, targets]);

  return (
    <div className="space-y-6">
      {/* Editable Targets Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Target className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Performance Goals &amp; Targets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set target marks for each subject, Combined Maths section, and your weekly goal.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_TARGETS })}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {(
            [
              { key: 'weeklyTarget', label: 'Weekly Target' },
              { key: 'combined_maths', label: 'Combined Maths' },
              { key: 'pure', label: 'Pure Maths' },
              { key: 'applied', label: 'Applied Maths' },
              { key: 'physics', label: 'Physics' },
              { key: 'chemistry', label: 'Chemistry' },
            ] as const
          ).map(({ key, label }) => (
            <div key={key} className="space-y-1.5">
              <label htmlFor={`goal-${key}`} className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {label}
              </label>
              <div className="relative">
                <input
                  id={`goal-${key}`}
                  type="number"
                  min={1}
                  max={100}
                  value={draft[key]}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                  className="w-full h-10 pl-3 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Save Goals</span>
          </button>
        </div>
      </form>

      {/* Progress Towards Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Progress Toward Each Goal
          </h3>
          <div className="space-y-4">
            {analysis.items.map((item) => {
              const pct = item.current !== null ? Math.min(100, Math.round((item.current / item.target) * 100)) : 0;
              const gap = item.current !== null ? round1(item.target - item.current) : null;
              const g = item.current !== null ? getGrade(item.current, thresholds) : null;
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${item.text}`}>{item.label}</span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="text-slate-900 dark:text-white font-semibold">
                        {item.current !== null ? `${item.current.toFixed(1)}%` : '—'}
                      </span>
                      <span className="text-slate-400">/ {item.target}%</span>
                      {g && <span className={`font-bold ${getGradeTextClass(g)}`}>({g})</span>}
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {gap === null
                      ? 'Log papers in this section to track progress.'
                      : gap <= 0
                      ? `Target met (+${Math.abs(gap).toFixed(1)}% above goal).`
                      : `${gap.toFixed(1)}% needed to hit your target.`}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* MCQ vs Essay Balance Diagnostics */}
        <section className="lg:col-span-5 bg-white dark:bg-[#131c31] border border-rose-200 dark:border-rose-500/25 rounded-2xl p-5 md:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Section Balance Check
            </h3>
          </div>

          {(
            [
              { label: 'Physics', stats: analysis.phB, meta: SUBJECT_META.physics },
              { label: 'Chemistry', stats: analysis.chB, meta: SUBJECT_META.chemistry },
            ] as const
          ).map(({ label, stats, meta }) => {
            const hasBoth = stats.mcqAvg !== null && stats.essayAvg !== null;
            const gap = hasBoth ? round1(stats.mcqAvg! - stats.essayAvg!) : null;
            return (
              <div
                key={label}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2"
              >
                <div className={`text-xs font-semibold ${meta.textClass}`}>{label}</div>
                <div className="grid grid-cols-2 gap-3 font-mono tabular-nums text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">MCQ Avg</div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {stats.mcqAvg !== null ? `${stats.mcqAvg.toFixed(1)}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Essay Avg</div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white">
                      {stats.essayAvg !== null ? `${stats.essayAvg.toFixed(1)}%` : '—'}
                    </div>
                  </div>
                </div>
                {gap !== null && Math.abs(gap) >= 1 && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {gap > 0
                      ? `Focus on Essay/Structured questions — trailing MCQ by ${gap.toFixed(1)}%.`
                      : `Focus on timed MCQ practice — trailing Essay by ${Math.abs(gap).toFixed(1)}%.`}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      </div>

      {/* Weak Topic / Mistake Log */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recorded Weak Topics &amp; Mistake Notes
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pulled from the notes on your logged papers. Click any note to update it.
          </p>
        </div>
        {analysis.mistakeNotes.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No mistake notes recorded yet. Add weak topics when logging your next paper.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {analysis.mistakeNotes.map((entry) => {
              const meta = SUBJECT_META[entry.subject];
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onEditEntry(entry)}
                  className="w-full px-5 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`font-semibold ${meta.textClass}`}>
                        {entry.subject === 'combined_maths'
                          ? `${entry.mathSection === 'pure' ? 'Pure' : 'Applied'} Maths`
                          : meta.shortLabel}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {formatPaperLabel(entry)}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {formatDateShort(entry.date)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {entry.notes}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-sm tabular-nums text-slate-900 dark:text-white shrink-0">
                    {entry.totalPercent.toFixed(1)}%
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
