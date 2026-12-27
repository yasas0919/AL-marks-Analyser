import {
  GradeLetter,
  GradeThresholds,
  PaperEntry,
  PaperStatus,
  StudentProfile,
  Subject,
  SubjectMeta,
  TargetScores,
  TrendInfo,
} from '../types';

export const DEFAULT_THRESHOLDS: GradeThresholds = {
  A: 75,
  B: 65,
  C: 55,
  S: 35,
};

export const DEFAULT_TARGETS: TargetScores = {
  combined_maths: 80,
  physics: 78,
  chemistry: 75,
  pure: 80,
  applied: 78,
  weeklyTarget: 75,
};

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Yasas Priyadarshana',
  stream: 'A/L Physical Science',
  examYear: '2026 A/L',
  school: 'Royal College, Colombo',
  targetLabel: "Target: 3 A's",
  mottoSinhala: 'ආසාවෙන් ඉගෙනගන්න',
  email: 'yasasniroda@gmail.com',
};

export const SUBJECT_LIST: Subject[] = ['combined_maths', 'physics', 'chemistry'];

export const SUBJECT_META: Record<Subject, SubjectMeta> = {
  combined_maths: {
    id: 'combined_maths',
    label: 'Combined Mathematics',
    shortLabel: 'Combined Maths',
    color: '#7C3AED',
    darkColor: '#A78BFA',
    glowClass: 'glow-maths',
    textClass: 'text-violet-600 dark:text-violet-400',
    barClass: 'bg-gradient-to-r from-violet-600 to-purple-500 dark:from-violet-500 dark:to-purple-400',
    chipClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
    softBgClass: 'bg-violet-50 dark:bg-violet-500/10',
    borderClass: 'border-violet-200 dark:border-violet-500/30',
  },
  physics: {
    id: 'physics',
    label: 'Physics',
    shortLabel: 'Physics',
    color: '#0284C7',
    darkColor: '#22D3EE',
    glowClass: 'glow-physics',
    textClass: 'text-sky-600 dark:text-cyan-400',
    barClass: 'bg-gradient-to-r from-sky-600 to-cyan-500 dark:from-sky-500 dark:to-cyan-400',
    chipClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
    softBgClass: 'bg-sky-50 dark:bg-cyan-500/10',
    borderClass: 'border-sky-200 dark:border-cyan-500/30',
  },
  chemistry: {
    id: 'chemistry',
    label: 'Chemistry',
    shortLabel: 'Chemistry',
    color: '#D97706',
    darkColor: '#FBBF24',
    glowClass: 'glow-chemistry',
    textClass: 'text-amber-600 dark:text-amber-400',
    barClass: 'bg-gradient-to-r from-amber-500 to-yellow-500 dark:from-amber-500 dark:to-yellow-400',
    chipClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    softBgClass: 'bg-amber-50 dark:bg-amber-500/10',
    borderClass: 'border-amber-200 dark:border-amber-500/30',
  },
};

export const MATH_SECTION_COLORS = {
  pure: {
    light: '#7C3AED',
    dark: '#A78BFA',
    textClass: 'text-violet-600 dark:text-violet-400',
    barClass: 'bg-violet-600 dark:bg-violet-500',
  },
  applied: {
    light: '#C026D3',
    dark: '#E879F9',
    textClass: 'text-fuchsia-600 dark:text-fuchsia-400',
    barClass: 'bg-fuchsia-600 dark:bg-fuchsia-500',
  },
};

export const SUGGESTED_TEACHERS: Record<Subject, string[]> = {
  combined_maths: [
    'Ruwan Darshana Sir',
    'Asela Ranasinghe Sir',
    'Nalin Karunarathne Sir',
    'Janaka Abeywardena Sir',
    'Chaminda Weerasekara Sir',
  ],
  physics: [
    'Amith Pussella Sir',
    'Anushka Indunil Sir',
    'Nilantha Jayasooriya Sir',
    'Darshana Ukuwela Sir',
    'Samitha Rathnayake Sir',
  ],
  chemistry: [
    'Charitha Dissanayake Sir',
    'Amila Dasanayake Sir',
    'Prasanna Baddewithana Sir',
    'Kelum Senanayake Sir',
    'Randeer Karunanayake Sir',
  ],
};

export const SUGGESTED_CENTERS = [
  'Sasip Institute, Nugegoda',
  'SyZyGy, Nugegoda',
  'Rotary, Nugegoda',
  'Sakya, Nugegoda',
  'Apex, Matara',
  'Online Live Class',
  'Self Practice (Home)',
];

export const PAST_PAPER_YEARS = Array.from({ length: 12 }, (_, i) => 2026 - i); // 2026 down to 2015

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function getMcqPercent(entry: Pick<PaperEntry, 'mcqScore' | 'mcqMax'>): number | null {
  if (entry.mcqScore === undefined || entry.mcqScore === null || isNaN(entry.mcqScore)) return null;
  const max = entry.mcqMax && entry.mcqMax > 0 ? entry.mcqMax : 50;
  return round1(Math.max(0, Math.min(100, (entry.mcqScore / max) * 100)));
}

export function getEssayPercent(entry: Pick<PaperEntry, 'essayScore' | 'essayMax'>): number | null {
  if (entry.essayScore === undefined || entry.essayScore === null || isNaN(entry.essayScore)) return null;
  const max = entry.essayMax && entry.essayMax > 0 ? entry.essayMax : 100;
  return round1(Math.max(0, Math.min(100, (entry.essayScore / max) * 100)));
}

export function calculateScienceTotalPercent(params: {
  mcqScore?: number;
  mcqMax?: number;
  essayScore?: number;
  essayMax?: number;
}): number | null {
  const mcqPct = getMcqPercent(params);
  const essayPct = getEssayPercent(params);
  if (mcqPct !== null && essayPct !== null) {
    return round1((mcqPct + essayPct) / 2);
  }
  if (mcqPct !== null) return mcqPct;
  if (essayPct !== null) return essayPct;
  return null;
}

export function getGrade(score: number | null | undefined, thresholds: GradeThresholds): GradeLetter {
  if (score === null || score === undefined || isNaN(score)) return 'W';
  if (score >= thresholds.A) return 'A';
  if (score >= thresholds.B) return 'B';
  if (score >= thresholds.C) return 'C';
  if (score >= thresholds.S) return 'S';
  return 'W';
}

export function getGradeTextClass(grade: GradeLetter): string {
  switch (grade) {
    case 'A':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'B':
      return 'text-sky-600 dark:text-cyan-400';
    case 'C':
      return 'text-amber-600 dark:text-amber-400';
    case 'S':
      return 'text-orange-600 dark:text-orange-400';
    case 'W':
      return 'text-rose-600 dark:text-rose-400';
  }
}

export function getEntryStatus(
  entry: PaperEntry,
  allEntries: PaperEntry[],
  targets: TargetScores
): PaperStatus {
  const subEntries = allEntries.filter(
    (e) =>
      e.subject === entry.subject &&
      (entry.subject !== 'combined_maths' || e.mathSection === entry.mathSection)
  );
  const bestInSection = subEntries.length > 0 ? Math.max(...subEntries.map((e) => e.totalPercent)) : entry.totalPercent;
  const target =
    entry.subject === 'combined_maths'
      ? entry.mathSection === 'applied'
        ? targets.applied
        : targets.pure
      : targets[entry.subject];

  if (subEntries.length >= 2 && entry.totalPercent >= bestInSection - 0.01 && entry.totalPercent >= target - 5) {
    return 'Top Score';
  }
  if (entry.totalPercent >= target) {
    return 'Target Met';
  }

  // Check if improving compared to previous entry in same subject/section
  const ordered = sortChronological(subEntries);
  const idx = ordered.findIndex((e) => e.id === entry.id);
  if (idx > 0 && entry.totalPercent > ordered[idx - 1].totalPercent) {
    return 'Improving';
  }
  return 'Needs Focus';
}

export function getStatusBadgeClass(status: PaperStatus): string {
  switch (status) {
    case 'Top Score':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    case 'Target Met':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
    case 'Improving':
      return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30';
    case 'Needs Focus':
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
  }
}

export function formatPaperLabel(entry: PaperEntry): string {
  if (entry.paperType === 'past_paper') {
    const yearStr = entry.year ? `${entry.year}` : '';
    const sectionStr =
      entry.subject === 'combined_maths'
        ? entry.mathSection === 'pure'
          ? 'Pure'
          : 'Applied'
        : '';
    return [yearStr, 'Past Paper', sectionStr].filter(Boolean).join(' ');
  }
  return entry.paperTitle?.trim() || 'Class Paper';
}

export function formatSourceLabel(entry: PaperEntry): string {
  if (entry.paperType === 'past_paper') return 'Past Paper';
  return entry.teacherName?.trim() || 'Class Paper';
}

export function formatDuration(minutes?: number): string {
  if (!minutes || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateFull(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function sortChronological(entries: PaperEntry[]): PaperEntry[] {
  return [...entries].sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    return a.createdAt - b.createdAt;
  });
}

export function sortReverseChronological(entries: PaperEntry[]): PaperEntry[] {
  return [...entries].sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date);
    if (dateDiff !== 0) return dateDiff;
    return b.createdAt - a.createdAt;
  });
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return round1(sum / values.length);
}

export function computeCombinedMathsAverage(entries: PaperEntry[]): {
  combined: number | null;
  pure: number | null;
  applied: number | null;
} {
  const mathEntries = entries.filter((e) => e.subject === 'combined_maths');
  const pureValues = mathEntries.filter((e) => e.mathSection === 'pure').map((e) => e.totalPercent);
  const appliedValues = mathEntries.filter((e) => e.mathSection === 'applied').map((e) => e.totalPercent);
  const pure = mean(pureValues);
  const applied = mean(appliedValues);
  let combined: number | null = null;
  if (pure !== null && applied !== null) {
    combined = round1((pure + applied) / 2);
  } else if (pure !== null) {
    combined = pure;
  } else if (applied !== null) {
    combined = applied;
  }
  return { combined, pure, applied };
}

export function computeSubjectAverage(entries: PaperEntry[], subject: Subject): number | null {
  if (subject === 'combined_maths') {
    return computeCombinedMathsAverage(entries).combined;
  }
  const vals = entries.filter((e) => e.subject === subject).map((e) => e.totalPercent);
  return mean(vals);
}

export function computeTrend(entries: PaperEntry[]): TrendInfo | null {
  const ordered = sortChronological(entries);
  if (ordered.length < 2) return null;

  if (ordered.length >= 6) {
    const recent = ordered.slice(-3).map((e) => e.totalPercent);
    const prev = ordered.slice(-6, -3).map((e) => e.totalPercent);
    const delta = round1(mean(recent)! - mean(prev)!);
    const direction = delta > 0.2 ? 'up' : delta < -0.2 ? 'down' : 'flat';
    const prefix = delta > 0 ? `+${delta}%` : `${delta}%`;
    return {
      delta,
      label: direction === 'flat' ? 'Steady vs prev 3' : `${prefix} vs prev 3`,
      direction,
      comparisonCount: 3,
    };
  }

  if (ordered.length >= 4) {
    const recent = ordered.slice(-2).map((e) => e.totalPercent);
    const prev = ordered.slice(-4, -2).map((e) => e.totalPercent);
    const delta = round1(mean(recent)! - mean(prev)!);
    const direction = delta > 0.2 ? 'up' : delta < -0.2 ? 'down' : 'flat';
    const prefix = delta > 0 ? `+${delta}%` : `${delta}%`;
    return {
      delta,
      label: direction === 'flat' ? 'Steady vs prev 2' : `${prefix} vs prev 2`,
      direction,
      comparisonCount: 2,
    };
  }

  const last = ordered[ordered.length - 1].totalPercent;
  const prev = ordered[ordered.length - 2].totalPercent;
  const delta = round1(last - prev);
  const direction = delta > 0.2 ? 'up' : delta < -0.2 ? 'down' : 'flat';
  const prefix = delta > 0 ? `+${delta}%` : `${delta}%`;
  return {
    delta,
    label: direction === 'flat' ? 'Steady vs prev' : `${prefix} vs prev`,
    direction,
    comparisonCount: 1,
  };
}

export function getAllTeachers(entries: PaperEntry[], subject?: Subject): string[] {
  const set = new Set<string>();
  for (const e of entries) {
    if (subject && e.subject !== subject) continue;
    if (e.paperType === 'model_class' && e.teacherName?.trim()) {
      set.add(e.teacherName.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getSubjectBreakdownStats(entries: PaperEntry[], subject: 'physics' | 'chemistry') {
  const sub = entries.filter((e) => e.subject === subject);
  const mcqVals = sub.map(getMcqPercent).filter((v): v is number => v !== null);
  const essayVals = sub.map(getEssayPercent).filter((v): v is number => v !== null);
  return {
    mcqAvg: mean(mcqVals),
    essayAvg: mean(essayVals),
    mcqCount: mcqVals.length,
    essayCount: essayVals.length,
  };
}

export function generateId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
