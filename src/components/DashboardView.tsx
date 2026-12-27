import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  GradeThresholds,
  NavTab,
  PaperEntry,
  StudentProfile,
  TargetScores,
  ThemeMode,
} from '../types';
import {
  SUBJECT_LIST,
  SUBJECT_META,
  computeCombinedMathsAverage,
  computeSubjectAverage,
  computeTrend,
  formatDateFull,
  formatDateShort,
  formatPaperLabel,
  formatSourceLabel,
  getEntryStatus,
  getEssayPercent,
  getGrade,
  getGradeTextClass,
  getMcqPercent,
  getStatusBadgeClass,
  getSubjectBreakdownStats,
  mean,
  round1,
  sortChronological,
  sortReverseChronological,
} from '../utils/scoring';

interface DashboardViewProps {
  entries: PaperEntry[];
  thresholds: GradeThresholds;
  targets: TargetScores;
  profile: StudentProfile;
  theme: ThemeMode;
  onUpdateTargets: (targets: Partial<TargetScores>) => void;
  onNavigate: (tab: NavTab) => void;
  onEditEntry: (entry: PaperEntry) => void;
  onDeleteEntry: (id: string) => void;
  onLoadSample: () => void;
}

type TrendSeriesKey = 'past' | 'teacher' | 'target';
type ReportViewMode = 'trend' | 'mcq_essay' | 'pure_applied';

export const DashboardView: React.FC<DashboardViewProps> = ({
  entries,
  thresholds,
  targets,
  profile,
  theme,
  onUpdateTargets,
  onNavigate,
  onEditEntry,
  onDeleteEntry,
  onLoadSample,
}) => {
  const [reportMode, setReportMode] = useState<ReportViewMode>('trend');
  const [visibleSeries, setVisibleSeries] = useState<Record<TrendSeriesKey, boolean>>({
    past: true,
    teacher: true,
    target: true,
  });
  const [tableQuery, setTableQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingWeekly, setEditingWeekly] = useState(false);
  const [weeklyDraft, setWeeklyDraft] = useState(String(targets.weeklyTarget));

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const toggleSeries = (key: TrendSeriesKey) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const commitWeekly = () => {
    const val = Math.max(1, Math.min(100, Math.round(Number(weeklyDraft))));
    if (!isNaN(val)) {
      onUpdateTargets({ weeklyTarget: val });
    }
    setEditingWeekly(false);
  };

  const stats = useMemo(() => {
    const mathAvg = computeCombinedMathsAverage(entries);
    const bySubject = SUBJECT_LIST.map((sub) => {
      const subEntries = entries.filter((e) => e.subject === sub);
      const latest = sortReverseChronological(subEntries)[0] ?? null;
      const avg = computeSubjectAverage(entries, sub);
      const breakdown =
        sub === 'combined_maths'
          ? null
          : getSubjectBreakdownStats(entries, sub);
      return {
        id: sub,
        meta: SUBJECT_META[sub],
        count: subEntries.length,
        avg,
        best: subEntries.length ? round1(Math.max(...subEntries.map((e) => e.totalPercent))) : null,
        trend: computeTrend(subEntries),
        latest,
        target: targets[sub],
        breakdown,
        pureAvg: sub === 'combined_maths' ? mathAvg.pure : null,
        appliedAvg: sub === 'combined_maths' ? mathAvg.applied : null,
      };
    });

    const overallAvg = mean(bySubject.map((s) => s.avg).filter((v): v is number => v !== null));
    const overallTrend = computeTrend(entries);

    // Lowest-scoring subject / section
    const sections: { label: string; score: number; target: number }[] = [];
    const phAvg = bySubject.find((s) => s.id === 'physics')?.avg ?? null;
    const chAvg = bySubject.find((s) => s.id === 'chemistry')?.avg ?? null;
    if (mathAvg.pure !== null) sections.push({ label: 'Pure Maths', score: mathAvg.pure, target: targets.pure });
    if (mathAvg.applied !== null) sections.push({ label: 'Applied Maths', score: mathAvg.applied, target: targets.applied });
    if (phAvg !== null) sections.push({ label: 'Physics', score: phAvg, target: targets.physics });
    if (chAvg !== null) sections.push({ label: 'Chemistry', score: chAvg, target: targets.chemistry });

    const lowestSection = sections.length > 0 ? [...sections].sort((a, b) => a.score - b.score)[0] : null;

    // Biggest MCQ vs Essay gap
    let mcqEssayGap: { subject: string; weaker: 'MCQ' | 'Essay'; gap: number; mcq: number; essay: number } | null = null;
    for (const s of ['physics', 'chemistry'] as const) {
      const b = getSubjectBreakdownStats(entries, s);
      if (b.mcqAvg !== null && b.essayAvg !== null) {
        const diff = round1(Math.abs(b.mcqAvg - b.essayAvg));
        if (!mcqEssayGap || diff > mcqEssayGap.gap) {
          mcqEssayGap = {
            subject: SUBJECT_META[s].label,
            weaker: b.mcqAvg < b.essayAvg ? 'MCQ' : 'Essay',
            gap: diff,
            mcq: b.mcqAvg,
            essay: b.essayAvg,
          };
        }
      }
    }

    // Overall improvement trend chart data (Past Papers running avg vs Sir's Papers running avg)
    const ordered = sortChronological(entries);
    const pastScores: number[] = [];
    const teacherScores: number[] = [];
    const trendData = ordered.map((e) => {
      if (e.paperType === 'past_paper') {
        pastScores.push(e.totalPercent);
      } else {
        teacherScores.push(e.totalPercent);
      }
      return {
        date: formatDateShort(e.date),
        paperLabel: `${SUBJECT_META[e.subject].shortLabel} · ${formatPaperLabel(e)}`,
        sourceLabel: formatSourceLabel(e),
        'Past Papers Avg': pastScores.length > 0 ? mean(pastScores) : null,
        "Sir's Papers Avg": teacherScores.length > 0 ? mean(teacherScores) : null,
        paperScore: e.totalPercent,
      };
    });

    // MCQ vs Essay bar data
    const phB = getSubjectBreakdownStats(entries, 'physics');
    const chB = getSubjectBreakdownStats(entries, 'chemistry');
    const mcqEssayData = [
      { name: 'Physics', MCQ: phB.mcqAvg ?? 0, Essay: phB.essayAvg ?? 0 },
      { name: 'Chemistry', MCQ: chB.mcqAvg ?? 0, Essay: chB.essayAvg ?? 0 },
    ].filter((d) => d.MCQ > 0 || d.Essay > 0);

    // Pure vs Applied line data
    const pureAppliedData = sortChronological(entries.filter((e) => e.subject === 'combined_maths')).map((e) => ({
      date: formatDateShort(e.date),
      paperLabel: formatPaperLabel(e),
      sourceLabel: formatSourceLabel(e),
      Pure: e.mathSection === 'pure' ? e.totalPercent : null,
      Applied: e.mathSection === 'applied' ? e.totalPercent : null,
    }));

    return {
      bySubject,
      overallAvg,
      overallTrend,
      lowestSection,
      mcqEssayGap,
      trendData,
      mcqEssayData,
      pureAppliedData,
    };
  }, [entries, targets]);

  const recentRows = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return sortReverseChronological(entries)
      .filter((e) => {
        if (!q) return true;
        const hay = [
          SUBJECT_META[e.subject].label,
          e.mathSection === 'pure' ? 'pure maths' : e.mathSection === 'applied' ? 'applied maths' : '',
          e.year ? String(e.year) : '',
          e.teacherName ?? '',
          e.paperTitle ?? '',
          e.classCenter ?? '',
          e.notes ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 10);
  }, [entries, tableQuery]);

  const tooltipStyle = {
    backgroundColor: isDark ? '#131c31' : '#ffffff',
    borderColor: isDark ? '#334155' : '#e2e8f0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#f1f5f9' : '#0f172a',
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Portal Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800/90 p-5 md:p-7">
        <div
          className="hidden dark:block pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-violet-600/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="hidden dark:block pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-cyan-500/12 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-sky-600 dark:text-cyan-400">
              WELCOME TO YOUR A/L MARKS DASHBOARD
            </div>
            <h2 className="text-2xl md:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Good Evening, {profile.name}!
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-medium text-amber-700 dark:text-amber-300">{profile.mottoSinhala}</span>
              <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">•</span>
              <span>Track Your Progress to 3 A&apos;s</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border bg-sky-50 text-sky-700 border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30">
                {profile.stream}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                {profile.targetLabel}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 font-mono tabular-nums">
                Overall Avg: {stats.overallAvg !== null ? `${stats.overallAvg.toFixed(1)}%` : '—'}
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs md:text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Log New Paper</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('targets')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs md:text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Target className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span>Performance Goal</span>
            </button>

            {editingWeekly ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitWeekly();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/10"
              >
                <span className="text-xs font-medium text-amber-800 dark:text-amber-300 whitespace-nowrap">
                  Weekly Target:
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={weeklyDraft}
                  onChange={(e) => setWeeklyDraft(e.target.value)}
                  autoFocus
                  className="w-12 px-1.5 py-0.5 text-xs font-mono tabular-nums rounded border border-amber-300 dark:border-amber-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs text-amber-800 dark:text-amber-300">%</span>
                <button type="submit" className="p-0.5 text-emerald-600 dark:text-emerald-400" aria-label="Save weekly target">
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setEditingWeekly(false)} className="p-0.5 text-slate-400" aria-label="Cancel">
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setWeeklyDraft(String(targets.weeklyTarget));
                  setEditingWeekly(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs md:text-sm font-medium border border-amber-200 dark:border-amber-500/30 bg-amber-50 text-amber-800 hover:bg-amber-100/70 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap font-mono tabular-nums"
              >
                <TrendingUp className="w-4 h-4" />
                <span>Weekly Target: {targets.weeklyTarget}%</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Empty State with Load Sample Data button */}
      {entries.length === 0 ? (
        <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 md:p-14 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-sky-50 dark:bg-cyan-500/15 text-sky-600 dark:text-cyan-400 flex items-center justify-center mb-4">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            Your portal is ready for your first paper
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
            Add your Combined Maths, Physics, or Chemistry marks — or load realistic sample papers to explore every graph and weakness alert right away.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Log New Paper</span>
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <span>Load Sample Data</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Top 3 Subject Summary Cards */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
            {stats.bySubject.map((sub) => {
              const grade = sub.avg !== null ? getGrade(sub.avg, thresholds) : null;
              const progress = sub.avg !== null ? Math.min(100, Math.round((sub.avg / sub.target) * 100)) : 0;
              return (
                <div
                  key={sub.id}
                  className={`bg-white dark:bg-[#131c31] border ${sub.meta.borderClass} ${sub.meta.glowClass} rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform duration-150`}
                >
                  <div>
                    {/* Header & Grade */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <h3 className={`text-sm font-semibold ${sub.meta.textClass}`}>
                          {sub.meta.label}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {sub.count} {sub.count === 1 ? 'paper' : 'papers'}
                          {sub.best !== null ? ` · Best ${sub.best.toFixed(1)}%` : ''}
                        </p>
                      </div>
                      {grade && (
                        <div className="text-right shrink-0">
                          <div className={`text-xl font-bold font-mono leading-none ${getGradeTextClass(grade)}`}>
                            {grade}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Grade</div>
                        </div>
                      )}
                    </div>

                    {/* Big Average & Trend */}
                    <div className="flex items-baseline justify-between gap-2 mb-3">
                      <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {sub.avg !== null ? `${sub.avg.toFixed(1)}%` : '—'}
                      </span>
                      {sub.trend && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                            sub.trend.direction === 'up'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : sub.trend.direction === 'down'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {sub.trend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
                          {sub.trend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
                          {sub.trend.direction === 'flat' && <Minus className="w-3.5 h-3.5" />}
                          <span>{sub.trend.label}</span>
                        </span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5 mb-3.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        <span>Target {sub.target}%</span>
                        <span>{progress}% of goal</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800/90 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${sub.meta.barClass}`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Breakdown Pills (Pure/Applied or MCQ/Essay) */}
                    <div className="flex flex-wrap items-center gap-2">
                      {sub.id === 'combined_maths' ? (
                        <>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 font-mono tabular-nums">
                            Pure Maths: {sub.pureAvg !== null ? `${sub.pureAvg.toFixed(1)}%` : '—'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/30 font-mono tabular-nums">
                            Applied Maths: {sub.appliedAvg !== null ? `${sub.appliedAvg.toFixed(1)}%` : '—'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border ${sub.meta.chipClass} font-mono tabular-nums`}>
                            MCQ: {sub.breakdown?.mcqAvg !== null && sub.breakdown?.mcqAvg !== undefined ? `${sub.breakdown.mcqAvg.toFixed(1)}%` : '—'}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border ${sub.meta.chipClass} font-mono tabular-nums`}>
                            Essay: {sub.breakdown?.essayAvg !== null && sub.breakdown?.essayAvg !== undefined ? `${sub.breakdown.essayAvg.toFixed(1)}%` : '—'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Last Logged Paper */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                    {sub.latest ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          Last: <strong className="font-medium text-slate-700 dark:text-slate-200">{formatPaperLabel(sub.latest)}</strong> · {formatSourceLabel(sub.latest)}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100 shrink-0">
                          {sub.latest.totalPercent.toFixed(1)}%
                        </span>
                      </div>
                    ) : (
                      <span>No papers logged yet</span>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Exam Reports Chart + Weakness Alert Card */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Exam Reports - Overall Improvement Trend */}
            <div className="xl:col-span-8 bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 md:p-6 flex flex-col">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Exam Reports · Overall Improvement Trend
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {reportMode === 'trend'
                      ? "Rolling averages comparing Past Papers vs. Sir's Papers against your target"
                      : reportMode === 'mcq_essay'
                      ? 'Physics & Chemistry MCQ vs. Essay average breakdown'
                      : 'Combined Mathematics Pure vs. Applied trend'}
                  </p>
                </div>

                {/* Chart View Switcher */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-xs font-medium self-start">
                  {(
                    [
                      { id: 'trend', label: 'Trend' },
                      { id: 'mcq_essay', label: 'MCQ vs. Essay' },
                      { id: 'pure_applied', label: 'Pure vs. Applied' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setReportMode(m.id)}
                      className={`px-2.5 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                        reportMode === m.id
                          ? 'bg-white dark:bg-[#131c31] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter Pills for Trend Series */}
              {reportMode === 'trend' && (
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => toggleSeries('past')}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      visibleSeries.past
                        ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/35'
                        : 'bg-transparent text-slate-400 border-slate-200 dark:border-slate-700 dark:text-slate-500'
                    }`}
                  >
                    Past Papers Avg
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSeries('teacher')}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      visibleSeries.teacher
                        ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/35'
                        : 'bg-transparent text-slate-400 border-slate-200 dark:border-slate-700 dark:text-slate-500'
                    }`}
                  >
                    Sir&apos;s Papers Avg
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSeries('target')}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      visibleSeries.target
                        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35'
                        : 'bg-transparent text-slate-400 border-slate-200 dark:border-slate-700 dark:text-slate-500'
                    }`}
                  >
                    Target Mark ({targets.weeklyTarget}%)
                  </button>
                </div>
              )}

              <div className="h-72 w-full mt-auto">
                {reportMode === 'trend' && (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats.trendData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 11 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                      <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value: unknown, name: unknown) => [
                          typeof value === 'number' ? `${value.toFixed(1)}%` : String(value),
                          String(name),
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      {visibleSeries.target && (
                        <ReferenceLine
                          y={targets.weeklyTarget}
                          stroke={isDark ? '#fbbf24' : '#d97706'}
                          strokeDasharray="5 5"
                          label={{
                            value: `Target ${targets.weeklyTarget}%`,
                            position: 'insideTopRight',
                            fill: isDark ? '#fbbf24' : '#b45309',
                            fontSize: 11,
                          }}
                        />
                      )}
                      {visibleSeries.past && (
                        <Line
                          type="monotone"
                          dataKey="Past Papers Avg"
                          stroke={isDark ? '#22d3ee' : '#0284c7'}
                          strokeWidth={2.5}
                          dot={{ r: 3.5 }}
                          activeDot={{ r: 5.5 }}
                          connectNulls
                        />
                      )}
                      {visibleSeries.teacher && (
                        <Line
                          type="monotone"
                          dataKey="Sir's Papers Avg"
                          stroke={isDark ? '#a78bfa' : '#7c3aed'}
                          strokeWidth={2.5}
                          dot={{ r: 3.5 }}
                          activeDot={{ r: 5.5 }}
                          connectNulls
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                )}

                {reportMode === 'mcq_essay' && (
                  stats.mcqEssayData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                      Log Physics or Chemistry papers with MCQ/Essay marks to compare them.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.mcqEssayData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 12 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                        <Tooltip contentStyle={tooltipStyle} formatter={(val: unknown) => (typeof val === 'number' ? `${val.toFixed(1)}%` : String(val))} />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                        <Bar dataKey="MCQ" fill={isDark ? '#22d3ee' : '#0284c7'} radius={[6, 6, 0, 0]} maxBarSize={56} />
                        <Bar dataKey="Essay" fill={isDark ? '#fbbf24' : '#d97706'} radius={[6, 6, 0, 0]} maxBarSize={56} />
                      </BarChart>
                    </ResponsiveContainer>
                  )
                )}

                {reportMode === 'pure_applied' && (
                  stats.pureAppliedData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                      Log Combined Mathematics papers to compare Pure vs. Applied.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats.pureAppliedData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 11 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                        <Tooltip contentStyle={tooltipStyle} formatter={(val: unknown) => (typeof val === 'number' ? `${val.toFixed(1)}%` : String(val))} />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                        <Line type="monotone" dataKey="Pure" stroke={isDark ? '#a78bfa' : '#7c3aed'} strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                        <Line type="monotone" dataKey="Applied" stroke={isDark ? '#e879f9' : '#c026d3'} strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                      </LineChart>
                    </ResponsiveContainer>
                  )
                )}
              </div>
            </div>

            {/* Weakness Alert Card */}
            <div className="xl:col-span-4 bg-white dark:bg-[#131c31] border border-rose-200 dark:border-rose-500/25 rounded-2xl p-5 md:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      Weakness Alert
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('targets')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-cyan-400 hover:underline"
                  >
                    <span>Fix plan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {stats.lowestSection && (
                  <div className="p-3.5 rounded-xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20">
                    <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300 mb-1">
                      Lowest-Scoring Section
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {stats.lowestSection.label}
                      </span>
                      <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        {stats.lowestSection.score.toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                      {stats.lowestSection.target > stats.lowestSection.score
                        ? `${round1(stats.lowestSection.target - stats.lowestSection.score).toFixed(1)}% below your ${stats.lowestSection.target}% target.`
                        : `Meeting target, but lowest among your sections.`}
                    </p>
                  </div>
                )}

                {stats.mcqEssayGap && (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20">
                    <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300 mb-1">
                      MCQ vs. Essay Gap
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {stats.mcqEssayGap.subject} {stats.mcqEssayGap.weaker} trails by{' '}
                      <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {stats.mcqEssayGap.gap.toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-mono tabular-nums">
                      MCQ {stats.mcqEssayGap.mcq.toFixed(1)}% · Essay {stats.mcqEssayGap.essay.toFixed(1)}%
                    </p>
                  </div>
                )}

                {stats.overallTrend && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Recent Trend Delta
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                      {stats.overallTrend.direction === 'up' && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <ArrowUpRight className="w-4 h-4" />
                          Up {stats.overallTrend.label}
                        </span>
                      )}
                      {stats.overallTrend.direction === 'down' && (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <ArrowDownRight className="w-4 h-4" />
                          Down {stats.overallTrend.label}
                        </span>
                      )}
                      {stats.overallTrend.direction === 'flat' && (
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                          <Minus className="w-4 h-4" />
                          {stats.overallTrend.label}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="w-full py-2.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Open Full Analytics &amp; Graphs
              </button>
            </div>
          </section>

          {/* Recent Exams & Past Papers Table */}
          <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800/90 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Recent Exams &amp; Past Papers
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Showing {recentRows.length} of {entries.length} logged papers
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={tableQuery}
                    onChange={(e) => setTableQuery(e.target.value)}
                    placeholder="Search teacher, year, paper..."
                    className="h-9 w-52 sm:w-64 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('past_papers')}
                  className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
                >
                  <span>Full log</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                    <th className="py-3 pl-5 pr-3 whitespace-nowrap">Date</th>
                    <th className="py-3 px-3 whitespace-nowrap">Subject / Section</th>
                    <th className="py-3 px-3 whitespace-nowrap">Paper Name &amp; Teacher</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">MCQ</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Essay</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Total %</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Grade</th>
                    <th className="py-3 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                  {recentRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        No matching papers found.
                      </td>
                    </tr>
                  ) : (
                    recentRows.map((entry) => {
                      const meta = SUBJECT_META[entry.subject];
                      const grade = getGrade(entry.totalPercent, thresholds);
                      const status = getEntryStatus(entry, entries, targets);
                      const mcqPct = getMcqPercent(entry);
                      const essayPct = getEssayPercent(entry);
                      const isDeleting = confirmDeleteId === entry.id;

                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                        >
                          <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {formatDateFull(entry.date)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`text-xs font-semibold ${meta.textClass}`}>
                              {entry.subject === 'combined_maths'
                                ? `${entry.mathSection === 'pure' ? 'Pure' : 'Applied'} Maths`
                                : meta.shortLabel}
                            </span>
                          </td>
                          <td className="py-3 px-3 min-w-[200px]">
                            <div className="font-medium text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                              {formatPaperLabel(entry)}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatSourceLabel(entry)}
                              {entry.classCenter ? ` · ${entry.classCenter}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {entry.subject === 'combined_maths'
                              ? '—'
                              : mcqPct !== null
                              ? `${entry.mcqScore}/${entry.mcqMax ?? 50}`
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {entry.subject === 'combined_maths'
                              ? '—'
                              : essayPct !== null
                              ? `${entry.essayScore}/${entry.essayMax ?? 100}`
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                            {entry.totalPercent.toFixed(1)}%
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span className={`font-mono font-bold text-sm ${getGradeTextClass(grade)}`}>
                              {grade}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeClass(status)}`}>
                              {status}
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                            {isDeleting ? (
                              <div className="inline-flex items-center gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteEntry(entry.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-slate-500"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onEditEntry(entry)}
                                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800"
                                  aria-label="Edit paper"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(entry.id)}
                                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/15"
                                  aria-label="Delete paper"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
