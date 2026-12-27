import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  GradeLetter,
  GradeThresholds,
  PaperEntry,
  Subject,
  TargetScores,
} from '../types';
import {
  SUBJECT_META,
  formatDateFull,
  formatDuration,
  formatPaperLabel,
  formatSourceLabel,
  getAllTeachers,
  getEntryStatus,
  getEssayPercent,
  getGrade,
  getGradeTextClass,
  getMcqPercent,
  getStatusBadgeClass,
  mean,
  round1,
} from '../utils/scoring';

interface HistoryViewProps {
  mode: 'past_papers' | 'teacher_papers';
  entries: PaperEntry[];
  thresholds: GradeThresholds;
  targets: TargetScores;
  onEdit: (entry: PaperEntry) => void;
  onDelete: (id: string) => void;
  onAddNew: (paperType: 'past_paper' | 'model_class') => void;
}

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

export const HistoryView: React.FC<HistoryViewProps> = ({
  mode,
  entries,
  thresholds,
  targets,
  onEdit,
  onDelete,
  onAddNew,
}) => {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | Subject>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLetter>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isPast = mode === 'past_papers';

  const scopedEntries = useMemo(() => {
    return entries.filter((e) => (isPast ? e.paperType === 'past_paper' : e.paperType === 'model_class'));
  }, [entries, isPast]);

  const teacherCards = useMemo(() => {
    if (isPast) return [];
    const map = new Map<string, { teacher: string; count: number; scores: number[]; subjects: Set<string>; centers: Set<string> }>();
    for (const e of scopedEntries) {
      const name = e.teacherName?.trim() || 'Class Paper';
      if (!map.has(name)) {
        map.set(name, { teacher: name, count: 0, scores: [], subjects: new Set(), centers: new Set() });
      }
      const bucket = map.get(name)!;
      bucket.count += 1;
      bucket.scores.push(e.totalPercent);
      bucket.subjects.add(SUBJECT_META[e.subject].shortLabel);
      if (e.classCenter) bucket.centers.add(e.classCenter);
    }
    return Array.from(map.values())
      .map((b) => ({
        ...b,
        avg: mean(b.scores) ?? 0,
        best: round1(Math.max(...b.scores)),
        subjectList: Array.from(b.subjects).join(', '),
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [scopedEntries, isPast]);

  const teachers = useMemo(() => getAllTeachers(scopedEntries), [scopedEntries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = scopedEntries.filter((e) => {
      if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false;
      if (gradeFilter !== 'all' && getGrade(e.totalPercent, thresholds) !== gradeFilter) return false;
      if (!isPast && teacherFilter !== 'all' && e.teacherName?.trim() !== teacherFilter) return false;
      if (q) {
        const hay = [
          SUBJECT_META[e.subject].label,
          e.mathSection === 'pure' ? 'pure maths' : e.mathSection === 'applied' ? 'applied maths' : '',
          e.year ? String(e.year) : '',
          e.teacherName ?? '',
          e.paperTitle ?? '',
          e.classCenter ?? '',
          e.rank ?? '',
          e.notes ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        case 'highest':
          return b.totalPercent - a.totalPercent;
        case 'lowest':
          return a.totalPercent - b.totalPercent;
        case 'newest':
        default:
          return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      }
    });
  }, [scopedEntries, query, subjectFilter, gradeFilter, teacherFilter, isPast, sortBy, thresholds]);

  const filteredAvg = useMemo(() => mean(filtered.map((e) => e.totalPercent)), [filtered]);

  if (scopedEntries.length === 0) {
    return (
      <div className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-lg mx-auto mt-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
          {isPast ? 'No past papers logged yet' : "No Sir's / tuition class papers yet"}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          {isPast
            ? 'Start logging G.C.E. A/L Past Papers (2015–2026) to track your exam readiness.'
            : 'Add tuition class and model papers with your teacher name, center, and rank.'}
        </p>
        <button
          type="button"
          onClick={() => onAddNew(isPast ? 'past_paper' : 'model_class')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{isPast ? 'Log Past Paper' : 'Log Teacher Paper'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Summary Cards for Teacher Papers */}
      {!isPast && teacherCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {teacherCards.map((tc) => {
            const selected = teacherFilter === tc.teacher;
            const g = getGrade(tc.avg, thresholds);
            return (
              <button
                key={tc.teacher}
                type="button"
                onClick={() => setTeacherFilter(selected ? 'all' : tc.teacher)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  selected
                    ? 'bg-violet-50 border-violet-300 dark:bg-violet-500/15 dark:border-violet-500/50'
                    : 'bg-white dark:bg-[#131c31] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {tc.teacher}
                  </div>
                  <span className={`font-mono font-bold text-sm ${getGradeTextClass(g)}`}>{g}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mb-2">
                  {tc.subjectList}
                </div>
                <div className="flex items-baseline justify-between font-mono tabular-nums text-xs">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">
                    {tc.avg.toFixed(1)}%
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {tc.count} {tc.count === 1 ? 'paper' : 'papers'} · Best {tc.best.toFixed(0)}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isPast
                  ? 'Search year, subject, notes...'
                  : 'Search teacher, paper title, center, rank, notes...'
              }
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as 'all' | Subject)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Subjects</option>
              <option value="combined_maths">Combined Maths</option>
              <option value="physics">Physics</option>
              <option value="chemistry">Chemistry</option>
            </select>

            {!isPast && teachers.length > 0 && (
              <select
                aria-label="Filter by teacher"
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">All Teachers</option>
                {teachers.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Filter by grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as 'all' | GradeLetter)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Grades</option>
              <option value="A">Grade A</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
              <option value="S">Grade S</option>
              <option value="W">Grade W</option>
            </select>

            <select
              aria-label="Sort papers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest %</option>
              <option value="lowest">Lowest %</option>
            </select>

            <button
              type="button"
              onClick={() => onAddNew(isPast ? 'past_paper' : 'model_class')}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isPast ? 'Add Past Paper' : 'Add Class Paper'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>
            Showing <strong className="text-slate-700 dark:text-slate-200">{filtered.length}</strong> of {scopedEntries.length} papers
            {filteredAvg !== null && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                Average <strong className="font-mono text-slate-700 dark:text-slate-200">{filteredAvg.toFixed(1)}%</strong>
              </>
            )}
          </span>
          {(query || subjectFilter !== 'all' || gradeFilter !== 'all' || teacherFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSubjectFilter('all');
                setGradeFilter('all');
                setTeacherFilter('all');
              }}
              className="font-medium text-sky-600 dark:text-cyan-400 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">Date</th>
                <th className="py-3 px-3 whitespace-nowrap">Subject / Section</th>
                <th className="py-3 px-3 whitespace-nowrap">Paper &amp; Details</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">MCQ</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Essay</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Total %</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">Grade</th>
                <th className="py-3 px-3 whitespace-nowrap">Status</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching papers found.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const meta = SUBJECT_META[entry.subject];
                  const grade = getGrade(entry.totalPercent, thresholds);
                  const status = getEntryStatus(entry, entries, targets);
                  const mcqPct = getMcqPercent(entry);
                  const essayPct = getEssayPercent(entry);
                  const isDeleting = confirmDeleteId === entry.id;

                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors align-top"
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
                      <td className="py-3 px-3 max-w-sm">
                        <div className="font-medium text-slate-900 dark:text-white text-xs sm:text-sm">
                          {formatPaperLabel(entry)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatSourceLabel(entry)}
                          {entry.classCenter ? ` · ${entry.classCenter}` : ''}
                          {entry.rank ? ` · Rank: ${entry.rank}` : ''}
                          {entry.timeTakenMinutes ? ` · ${formatDuration(entry.timeTakenMinutes)}` : ''}
                        </div>
                        {entry.notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                            {entry.notes}
                          </p>
                        )}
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
                                onDelete(entry.id);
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
                              onClick={() => onEdit(entry)}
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
      </div>
    </div>
  );
};
