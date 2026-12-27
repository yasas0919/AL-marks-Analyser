export type Subject = 'combined_maths' | 'physics' | 'chemistry';

export type MathSection = 'pure' | 'applied';

export type PaperType = 'past_paper' | 'model_class';

export type GradeLetter = 'A' | 'B' | 'C' | 'S' | 'W';

export type PaperStatus = 'Target Met' | 'Top Score' | 'Improving' | 'Needs Focus';

export type NavTab =
  | 'dashboard'
  | 'add'
  | 'analytics'
  | 'past_papers'
  | 'teacher_papers'
  | 'targets'
  | 'profile'
  | 'settings';

export type ThemeMode = 'light' | 'dark';

export interface PaperEntry {
  id: string;
  subject: Subject;
  /** Only set when subject === 'combined_maths' */
  mathSection?: MathSection;
  paperType: PaperType;
  /** Year for past papers (e.g., 2015–2026) */
  year?: number;
  /** Teacher / Sir's name for model/tuition class papers */
  teacherName?: string;
  /** Paper number or title for model/tuition class papers */
  paperTitle?: string;
  /** ISO date string YYYY-MM-DD */
  date: string;
  /** Optional class / tuition center name */
  classCenter?: string;
  /** Optional island / class rank string */
  rank?: string;
  /** Optional duration in minutes */
  timeTakenMinutes?: number;
  /** Optional weak topics / mistakes notes */
  notes?: string;

  // Physics & Chemistry breakdown
  mcqScore?: number;
  mcqMax?: number;
  essayScore?: number;
  essayMax?: number;

  // Combined Maths breakdown (out of 100)
  totalMarks?: number;

  // Computed normalized percentage (0–100)
  totalPercent: number;

  createdAt: number;
}

export interface GradeThresholds {
  A: number;
  B: number;
  C: number;
  S: number;
}

export interface TargetScores {
  combined_maths: number;
  physics: number;
  chemistry: number;
  pure: number;
  applied: number;
  weeklyTarget: number;
}

export interface StudentProfile {
  name: string;
  stream: string;
  examYear: string;
  school: string;
  targetLabel: string;
  mottoSinhala: string;
  email: string;
}

export interface TrackerState {
  version: number;
  entries: PaperEntry[];
  thresholds: GradeThresholds;
  targets: TargetScores;
  profile: StudentProfile;
  theme: ThemeMode;
}

export interface SubjectMeta {
  id: Subject;
  label: string;
  shortLabel: string;
  color: string;
  darkColor: string;
  glowClass: string;
  textClass: string;
  barClass: string;
  chipClass: string;
  softBgClass: string;
  borderClass: string;
}

export interface TrendInfo {
  delta: number;
  label: string;
  direction: 'up' | 'down' | 'flat';
  comparisonCount: number;
}
