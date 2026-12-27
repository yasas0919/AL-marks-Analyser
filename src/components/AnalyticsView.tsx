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
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import {
  GradeThresholds,
  PaperEntry,
  PaperType,
  Subject,
  TargetScores,
  ThemeMode,
} from '../types';
import {
  MATH_SECTION_COLORS,
  SUBJECT_LIST,
  SUBJECT_META,
  computeCombinedMathsAverage,
  computeSubjectAverage,
  computeTrend,
  formatDateShort,
  formatPaperLabel,
  formatSourceLabel,
  getAllTeachers,
  getEssayPercent,
  getGrade,
  getGradeTextClass,
  getMcqPercent,
  getSubjectBreakdownStats,
  mean,
  round1,
  sortChronological,
} from '../utils/scoring';

interface AnalyticsViewProps {
  entries: PaperEntry[];
  thresholds: GradeThresholds;
  targets: TargetScores;
  theme: ThemeMode;
  onAddNew: () => void;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

interface ProgressChartPoint {
  label: string;
  dateLabel: string;
  paperLabel: string;
  sourceLabel: string;
  'Combined Maths'?: number | null;
  Physics?: number | null;
  Chemistry?: number | null;
  'Pure Maths'?: number | null;
  'Applied Maths'?: number | null;
  Total?: number | null;
  MCQ?: number | null;
  Essay?: number | null;
  mcqRaw?: string;
  essayRaw?: string;
}

interface McqComparisonPoint {
  name: string;
  MCQ: number;
  Essay: number;
  dateLabel?: string;
  paperLabel?: string;
  sourceLabel?: string;
  mcqRaw?: string;
  essayRaw?: string;
  hasData?: boolean;
}

const ChartTooltipCard: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  thresholds: GradeThresholds;
}> = ({ active, payload, label, thresholds }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload as {
    paperLabel?: string;
    sourceLabel?: string;
    dateLabel?: string;
    mcqRaw?: string;
    essayRaw?: string;
  } | undefined;

  return (
    <div className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-lg text-xs space-y-1.5 min-w-[170px]">
      <div className="font-semibold text-slate-900 dark:text-white">
        {row?.paperLabel || label}
      </div>
      {(row?.sourceLabel || row?.dateLabel) && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {[row.sourceLabel, row.dateLabel].filter(Boolean).join(' · ')}
        </div>
      )}
      <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
        {payload.map((item, idx) => {
          if (item.value === undefined || item.value === null) return null;
          const grade = getGrade(item.value, thresholds);
          return (
            <div key={idx} className="flex items-center justify-between gap-4 font-mono tabular-nums">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-sans">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                {item.name}
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {Number(item.value).toFixed(1)}%{' '}
                <span className={getGradeTextClass(grade)}>({grade})</span>
              </span>
            </div>
          );
        })}
      </div>
      {(row?.mcqRaw || row?.essayRaw) && (
        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
          {[row.mcqRaw, row.essayRaw].filter(Boolean).join(' · ')}
        </div>
      )}
    </div>
  );
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  entries,
  thresholds,
  targets,
  theme,
  onAddNew,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'all' | Subject>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PaperType>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [showPartsOverlay, setShowPartsOverlay] = useState<boolean>(true);
  const [mcqChartMode, setMcqChartMode] = useState<'average' | 'papers'>('average');
  const [mcqSubject, setMcqSubject] = useState<'physics' | 'chemistry'>('physics');

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const colorOf = (sub: Subject) => (isDark ? SUBJECT_META[sub].darkColor : SUBJECT_META[sub].color);
  const pureColor = isDark ? MATH_SECTION_COLORS.pure.dark : MATH_SECTION_COLORS.pure.light;
  const appliedColor = isDark ? MATH_SECTION_COLORS.applied.dark : MATH_SECTION_COLORS.applied.light;

  const availableTeachers = useMemo(() => {
    return getAllTeachers(entries, subjectFilter === 'all' ? undefined : subjectFilter);
  }, [entries, subjectFilter]);

  const effectiveTeacherFilter =
    teacherFilter !== 'all' && availableTeachers.includes(teacherFilter) ? teacherFilter : 'all';

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false;
      if (categoryFilter !== 'all' && e.paperType !== categoryFilter) return false;
      if (effectiveTeacherFilter !== 'all') {
        if (e.paperType !== 'model_class' || e.teacherName?.trim() !== effectiveTeacherFilter) return false;
      }
      return true;
    });
  }, [entries, subjectFilter, categoryFilter, effectiveTeacherFilter]);

  const insights = useMemo(() => {
    const scope = filteredEntries;
    const mathAvg = computeCombinedMathsAverage(scope);
    const sections: { id: string; label: string; avg: number; target: number }[] = [];
    const phAvg = computeSubjectAverage(scope, 'physics');
    const chAvg = computeSubjectAverage(scope, 'chemistry');

    if (mathAvg.pure !== null) sections.push({ id: 'pure', label: 'Pure Maths', avg: mathAvg.pure, target: targets.pure });
    if (mathAvg.applied !== null) sections.push({ id: 'applied', label: 'Applied Maths', avg: mathAvg.applied, target: targets.applied });
    if (phAvg !== null) sections.push({ id: 'physics', label: 'Physics', avg: phAvg, target: targets.physics });
    if (chAvg !== null) sections.push({ id: 'chemistry', label: 'Chemistry', avg: chAvg, target: targets.chemistry });

    const lowest = sections.length > 0 ? [...sections].sort((a, b) => a.avg - b.avg)[0] : null;

    const subjectStats = SUBJECT_LIST.map((sub) => {
      const subEntries = scope.filter((e) => e.subject === sub);
      return {
        subject: sub,
        avg: computeSubjectAverage(scope, sub),
        best: subEntries.length ? round1(Math.max(...subEntries.map((e) => e.totalPercent))) : null,
        count: subEntries.length,
        trend: computeTrend(subEntries),
      };
    });

    return { lowest, subjectStats, mathAvg };
  }, [filteredEntries, targets]);

  const progressData = useMemo<ProgressChartPoint[]>(() => {
    const ordered = sortChronological(filteredEntries);

    if (subjectFilter === 'all') {
      return ordered.map((e) => ({
        label: formatDateShort(e.date),
        dateLabel: formatDateShort(e.date),
        paperLabel: `${SUBJECT_META[e.subject].shortLabel} · ${formatPaperLabel(e)}`,
        sourceLabel: formatSourceLabel(e),
        'Combined Maths': e.subject === 'combined_maths' ? e.totalPercent : null,
        Physics: e.subject === 'physics' ? e.totalPercent : null,
        Chemistry: e.subject === 'chemistry' ? e.totalPercent : null,
      }));
    }

    if (subjectFilter === 'combined_maths') {
      return ordered.map((e) => ({
        label: formatDateShort(e.date),
        dateLabel: formatDateShort(e.date),
        paperLabel: formatPaperLabel(e),
        sourceLabel: formatSourceLabel(e),
        'Pure Maths': e.mathSection === 'pure' ? e.totalPercent : null,
        'Applied Maths': e.mathSection === 'applied' ? e.totalPercent : null,
      }));
    }

    return ordered.map((e) => {
      const mcqPct = getMcqPercent(e);
      const essayPct = getEssayPercent(e);
      return {
        label: formatDateShort(e.date),
        dateLabel: formatDateShort(e.date),
        paperLabel: formatPaperLabel(e),
        sourceLabel: formatSourceLabel(e),
        Total: e.totalPercent,
        MCQ: mcqPct,
        Essay: essayPct,
        mcqRaw: mcqPct !== null ? `MCQ ${e.mcqScore}/${e.mcqMax ?? 50}` : undefined,
        essayRaw: essayPct !== null ? `Essay ${e.essayScore}/${e.essayMax ?? 100}` : undefined,
      };
    });
  }, [filteredEntries, subjectFilter]);

  const mcqComparisonData = useMemo<McqComparisonPoint[]>(() => {
    const base = entries.filter((e) => {
      if (categoryFilter !== 'all' && e.paperType !== categoryFilter) return false;
      if (effectiveTeacherFilter !== 'all') {
        if (e.paperType !== 'model_class' || e.teacherName?.trim() !== effectiveTeacherFilter) return false;
      }
      return true;
    });

    if (mcqChartMode === 'average') {
      const ph = getSubjectBreakdownStats(base, 'physics');
      const ch = getSubjectBreakdownStats(base, 'chemistry');
      return [
        { name: 'Physics', MCQ: ph.mcqAvg ?? 0, Essay: ph.essayAvg ?? 0, hasData: ph.mcqCount > 0 || ph.essayCount > 0 },
        { name: 'Chemistry', MCQ: ch.mcqAvg ?? 0, Essay: ch.essayAvg ?? 0, hasData: ch.mcqCount > 0 || ch.essayCount > 0 },
      ].filter((d) => d.hasData);
    }

    return sortChronological(base.filter((e) => e.subject === mcqSubject))
      .slice(-8)
      .map((e) => ({
        name: formatDateShort(e.date),
        dateLabel: formatDateShort(e.date),
        paperLabel: formatPaperLabel(e),
        sourceLabel: formatSourceLabel(e),
        MCQ: getMcqPercent(e) ?? 0,
        Essay: getEssayPercent(e) ?? 0,
        mcqRaw: e.mcqScore !== undefined ? `MCQ ${e.mcqScore}/${e.mcqMax ?? 50}` : undefined,
        essayRaw: e.essayScore !== undefined ? `Essay ${e.essayScore}/${e.essayMax ?? 100}` : undefined,
      }));
  }, [entries, categoryFilter, effectiveTeacherFilter, mcqChartMode, mcqSubject]);

  const mathTrendData = useMemo(() => {
    const base = entries.filter((e) => {
      if (e.subject !== 'combined_maths') return false;
      if (categoryFilter !== 'all' && e.paperType !== categoryFilter) return false;
      if (effectiveTeacherFilter !== 'all') {
        if (e.paperType !== 'model_class' || e.teacherName?.trim() !== effectiveTeacherFilter) return false;
      }
      return true;
    });

    return sortChronological(base).map((e) => ({
      name: formatDateShort(e.date),
      dateLabel: formatDateShort(e.date),
      paperLabel: formatPaperLabel(e),
      sourceLabel: formatSourceLabel(e),
      Pure: e.mathSection === 'pure' ? e.totalPercent : null,
      Applied: e.mathSection === 'applied' ? e.totalPercent : null,
    }));
  }, [entries, categoryFilter, effectiveTeacherFilter]);

  const sourceStats = useMemo(() => {
    const map = new Map<string, { label: string; type: PaperType; scores: number[]; subjectSet: Set<string> }>();
    for (const e of filteredEntries) {
      const key = e.paperType === 'past_paper' ? '__past__' : `t:${e.teacherName?.trim() || 'Class Paper'}`;
      const label = e.paperType === 'past_paper' ? 'Past Papers' : e.teacherName?.trim() || 'Class Paper';
      if (!map.has(key)) {
        map.set(key, { label, type: e.paperType, scores: [], subjectSet: new Set() });
      }
      const bucket = map.get(key)!;
      bucket.scores.push(e.totalPercent);
      bucket.subjectSet.add(SUBJECT_META[e.subject].shortLabel);
    }

    return Array.from(map.values())
      .map((item) => ({
        label: item.label,
        type: item.type,
        count: item.scores.length,
        avg: mean(item.scores) ?? 0,
        best: round1(Math.max(...item.scores)),
        subjects: Array.from(item.subjectSet).join(', '),
      }))
      .sort((a, b) => (a.type === 'past_paper' ? -1 : b.type === 'past_paper' ? 1 : b.avg - a.avg));
  }, [filteredEntries]);

  if (entries.length === 0) {
    return (
      <div className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-lg mx-auto mt-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
          No data to analyze yet
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          Log past papers or Sir&apos;s papers to unlock trend graphs, MCQ vs. Essay comparisons, and weakness insights.
        </p>
        <button
          type="button"
          onClick={onAddNew}
          className="px-4 py-2 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
        >
          Log First Paper
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All Subjects' },
              { id: 'combined_maths', label: 'Combined Maths' },
              { id: 'physics', label: 'Physics' },
              { id: 'chemistry', label: 'Chemistry' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubjectFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                subjectFilter === tab.id
                  ? 'bg-white dark:bg-[#131c31] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by paper category"
            value={categoryFilter}
            onChange={(e) => {
              const val = e.target.value as 'all' | PaperType;
              setCategoryFilter(val);
              if (val === 'past_paper') setTeacherFilter('all');
            }}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Past &amp; Sir&apos;s Papers</option>
            <option value="past_paper">Past Papers Only</option>
            <option value="model_class">Sir&apos;s Papers Only</option>
          </select>

          {categoryFilter !== 'past_paper' && availableTeachers.length > 0 && (
            <select
              aria-label="Filter by teacher"
              value={effectiveTeacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Teachers</option>
              {availableTeachers.map((teacher) => (
                <option key={teacher} value={teacher}>
                  {teacher}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Insight Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#131c31] border border-rose-200 dark:border-rose-500/25 rounded-2xl p-4">
          <div className="text-xs font-medium text-rose-700 dark:text-rose-300 mb-1.5">
            Lowest-scoring section
          </div>
          {insights.lowest ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-base font-semibold text-slate-900 dark:text-white truncate">
                  {insights.lowest.label}
                </span>
                <span className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                  {insights.lowest.avg.toFixed(1)}%
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {insights.lowest.target > insights.lowest.avg
                  ? `${round1(insights.lowest.target - insights.lowest.avg).toFixed(1)}% below ${insights.lowest.target}% target`
                  : `Above ${insights.lowest.target}% target`}
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-400">No matching papers</div>
          )}
        </div>

        {insights.subjectStats.map((st) => {
          const meta = SUBJECT_META[st.subject];
          const grade = st.avg !== null ? getGrade(st.avg, thresholds) : null;
          return (
            <div
              key={st.subject}
              className={`bg-white dark:bg-[#131c31] border ${meta.borderClass} rounded-2xl p-4`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className={`text-xs font-semibold ${meta.textClass}`}>{meta.shortLabel}</span>
                {grade && (
                  <span className={`text-xs font-mono font-bold ${getGradeTextClass(grade)}`}>{grade}</span>
                )}
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {st.avg !== null ? `${st.avg.toFixed(1)}%` : '—'}
                </span>
                {st.best !== null && (
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    High {st.best.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1 text-xs tabular-nums">
                {st.trend ? (
                  <span
                    className={`inline-flex items-center gap-0.5 font-medium ${
                      st.trend.direction === 'up'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : st.trend.direction === 'down'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {st.trend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
                    {st.trend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
                    {st.trend.direction === 'flat' && <Minus className="w-3.5 h-3.5" />}
                    <span>{st.trend.label}</span>
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500">
                    {st.count} {st.count === 1 ? 'paper' : 'papers'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Progress Over Time Line Chart */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Progress Over Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subjectFilter === 'all'
                ? 'Combined Mathematics (Violet), Physics (Cyan), and Chemistry (Amber) progression'
                : subjectFilter === 'combined_maths'
                ? 'Pure Maths vs. Applied Maths trajectory'
                : `${SUBJECT_META[subjectFilter].label} final percentage with target line (${targets[subjectFilter]}%)`}
            </p>
          </div>
          {(subjectFilter === 'physics' || subjectFilter === 'chemistry') && (
            <button
              type="button"
              onClick={() => setShowPartsOverlay((v) => !v)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start"
            >
              {showPartsOverlay ? 'Hide MCQ & Essay lines' : 'Show MCQ & Essay lines'}
            </button>
          )}
        </div>

        <div className="h-72 md:h-80 w-full">
          {progressData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No papers match your filters.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progressData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<ChartTooltipCard thresholds={thresholds} />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />

                {subjectFilter !== 'all' && (
                  <ReferenceLine
                    y={targets[subjectFilter]}
                    stroke={isDark ? '#fbbf24' : '#d97706'}
                    strokeDasharray="4 4"
                    label={{
                      value: `Target ${targets[subjectFilter]}%`,
                      position: 'insideTopRight',
                      fill: isDark ? '#fbbf24' : '#b45309',
                      fontSize: 11,
                    }}
                  />
                )}

                {subjectFilter === 'all' && (
                  <>
                    <Line type="monotone" dataKey="Combined Maths" stroke={colorOf('combined_maths')} strokeWidth={2.4} dot={{ r: 3.5 }} activeDot={{ r: 5.5 }} connectNulls />
                    <Line type="monotone" dataKey="Physics" stroke={colorOf('physics')} strokeWidth={2.4} dot={{ r: 3.5 }} activeDot={{ r: 5.5 }} connectNulls />
                    <Line type="monotone" dataKey="Chemistry" stroke={colorOf('chemistry')} strokeWidth={2.4} dot={{ r: 3.5 }} activeDot={{ r: 5.5 }} connectNulls />
                  </>
                )}

                {subjectFilter === 'combined_maths' && (
                  <>
                    <Line type="monotone" dataKey="Pure Maths" stroke={pureColor} strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 5.5 }} connectNulls />
                    <Line type="monotone" dataKey="Applied Maths" stroke={appliedColor} strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 5.5 }} connectNulls />
                  </>
                )}

                {(subjectFilter === 'physics' || subjectFilter === 'chemistry') && (
                  <>
                    <Line type="monotone" dataKey="Total" stroke={colorOf(subjectFilter)} strokeWidth={2.6} dot={{ r: 4 }} activeDot={{ r: 5.5 }} connectNulls />
                    {showPartsOverlay && (
                      <>
                        <Line type="monotone" dataKey="MCQ" stroke={isDark ? '#22d3ee' : '#0284c7'} strokeWidth={1.6} strokeDasharray="4 4" dot={{ r: 2.5 }} connectNulls />
                        <Line type="monotone" dataKey="Essay" stroke={isDark ? '#fbbf24' : '#d97706'} strokeWidth={1.6} strokeDasharray="4 4" dot={{ r: 2.5 }} connectNulls />
                      </>
                    )}
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Secondary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                MCQ vs. Essay Comparison
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Compare Part I vs. Part II accuracy
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-md text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setMcqChartMode('average')}
                className={`px-2.5 py-1 rounded ${
                  mcqChartMode === 'average'
                    ? 'bg-white dark:bg-[#131c31] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Average
              </button>
              <button
                type="button"
                onClick={() => setMcqChartMode('papers')}
                className={`px-2.5 py-1 rounded ${
                  mcqChartMode === 'papers'
                    ? 'bg-white dark:bg-[#131c31] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                By Paper
              </button>
            </div>
          </div>

          {mcqChartMode === 'papers' && (
            <div className="flex items-center gap-2 mb-3">
              {(['physics', 'chemistry'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setMcqSubject(s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    mcqSubject === s
                      ? SUBJECT_META[s].chipClass
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {SUBJECT_META[s].label}
                </button>
              ))}
            </div>
          )}

          <div className="h-60 w-full mt-auto">
            {mcqComparisonData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No Physics or Chemistry MCQ/Essay breakdown logged.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mcqComparisonData} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip content={<ChartTooltipCard thresholds={thresholds} />} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="MCQ" fill={isDark ? '#22d3ee' : '#0284c7'} radius={[5, 5, 0, 0]} maxBarSize={44} />
                  <Bar dataKey="Essay" fill={isDark ? '#fbbf24' : '#d97706'} radius={[5, 5, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Combined Maths: Pure vs. Applied
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {insights.mathAvg.combined !== null ? (
                <>
                  Combined <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{insights.mathAvg.combined.toFixed(1)}%</span>
                  {' · '}Pure <span className="font-mono text-violet-600 dark:text-violet-400">{insights.mathAvg.pure !== null ? `${insights.mathAvg.pure.toFixed(1)}%` : '—'}</span>
                  {' · '}Applied <span className="font-mono text-fuchsia-600 dark:text-fuchsia-400">{insights.mathAvg.applied !== null ? `${insights.mathAvg.applied.toFixed(1)}%` : '—'}</span>
                </>
              ) : (
                'Pure and Applied Maths progress lines'
              )}
            </p>
          </div>
          <div className="h-60 w-full mt-auto">
            {mathTrendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No Combined Mathematics papers logged for this filter.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mathTrendData} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={{ stroke: gridColor }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip content={<ChartTooltipCard thresholds={thresholds} />} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Line type="monotone" dataKey="Pure" stroke={pureColor} strokeWidth={2.4} dot={{ r: 3.5 }} connectNulls />
                  <Line type="monotone" dataKey="Applied" stroke={appliedColor} strokeWidth={2.4} dot={{ r: 3.5 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Breakdown by Paper Source / Teacher */}
      {sourceStats.length > 0 && (
        <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Performance by Paper Source &amp; Teacher
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-5 pr-3">Source / Teacher</th>
                  <th className="py-2.5 px-3">Subjects</th>
                  <th className="py-2.5 px-3 text-right">Papers</th>
                  <th className="py-2.5 px-3 text-right">Highest</th>
                  <th className="py-2.5 px-3 text-right">Average</th>
                  <th className="py-2.5 pl-3 pr-5 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {sourceStats.map((row) => {
                  const g = getGrade(row.avg, thresholds);
                  return (
                    <tr key={row.label} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <td className="py-3 pl-5 pr-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">{row.label}</td>
                      <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400">{row.subjects}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">{row.count}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">{row.best.toFixed(1)}%</td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{row.avg.toFixed(1)}%</td>
                      <td className={`py-3 pl-3 pr-5 text-center font-mono font-bold ${getGradeTextClass(g)}`}>{g}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
