import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import {
  GradeThresholds,
  MathSection,
  PaperEntry,
  PaperType,
  Subject,
} from '../types';
import {
  PAST_PAPER_YEARS,
  SUBJECT_LIST,
  SUBJECT_META,
  SUGGESTED_CENTERS,
  SUGGESTED_TEACHERS,
  calculateScienceTotalPercent,
  computeCombinedMathsAverage,
  generateId,
  getAllTeachers,
  getEssayPercent,
  getGrade,
  getGradeTextClass,
  getMcqPercent,
  round1,
} from '../utils/scoring';

interface AddEntryViewProps {
  entries: PaperEntry[];
  thresholds: GradeThresholds;
  editingEntry: PaperEntry | null;
  defaultPaperType?: PaperType;
  onSave: (entry: PaperEntry, isEdit: boolean) => void;
  onCancelEdit: () => void;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AddEntryView: React.FC<AddEntryViewProps> = ({
  entries,
  thresholds,
  editingEntry,
  defaultPaperType = 'past_paper',
  onSave,
  onCancelEdit,
}) => {
  const [subject, setSubject] = useState<Subject>('physics');
  const [mathSection, setMathSection] = useState<MathSection>('pure');
  const [paperType, setPaperType] = useState<PaperType>(defaultPaperType);
  const [year, setYear] = useState<string>('2025');
  const [teacherName, setTeacherName] = useState<string>('');
  const [paperTitle, setPaperTitle] = useState<string>('');
  const [date, setDate] = useState<string>(todayIso());
  const [classCenter, setClassCenter] = useState<string>('');
  const [rank, setRank] = useState<string>('');
  const [timeTaken, setTimeTaken] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Science marks
  const [mcqScore, setMcqScore] = useState<string>('');
  const [mcqMax, setMcqMax] = useState<number>(50);
  const [essayScore, setEssayScore] = useState<string>('');
  const [essayMax, setEssayMax] = useState<number>(100);

  // Combined Maths marks
  const [mathMarks, setMathMarks] = useState<string>('');

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingEntry) {
      setSubject(editingEntry.subject);
      setMathSection(editingEntry.mathSection ?? 'pure');
      setPaperType(editingEntry.paperType);
      setYear(editingEntry.year ? String(editingEntry.year) : '2025');
      setTeacherName(editingEntry.teacherName ?? '');
      setPaperTitle(editingEntry.paperTitle ?? '');
      setDate(editingEntry.date || todayIso());
      setClassCenter(editingEntry.classCenter ?? '');
      setRank(editingEntry.rank ?? '');
      setTimeTaken(editingEntry.timeTakenMinutes ? String(editingEntry.timeTakenMinutes) : '');
      setNotes(editingEntry.notes ?? '');
      setMcqScore(editingEntry.mcqScore !== undefined ? String(editingEntry.mcqScore) : '');
      setMcqMax(editingEntry.mcqMax ?? 50);
      setEssayScore(editingEntry.essayScore !== undefined ? String(editingEntry.essayScore) : '');
      setEssayMax(editingEntry.essayMax ?? 100);
      setMathMarks(editingEntry.totalMarks !== undefined ? String(editingEntry.totalMarks) : '');
      setError(null);
    } else {
      setPaperType(defaultPaperType);
    }
  }, [editingEntry, defaultPaperType]);

  const resetForm = () => {
    setPaperType(defaultPaperType);
    setYear('2025');
    setTeacherName('');
    setPaperTitle('');
    setDate(todayIso());
    setClassCenter('');
    setRank('');
    setTimeTaken('');
    setNotes('');
    setMcqScore('');
    setMcqMax(50);
    setEssayScore('');
    setEssayMax(100);
    setMathMarks('');
    setError(null);
  };

  const teacherSuggestions = useMemo(() => {
    const existing = getAllTeachers(entries, subject);
    const defaults = SUGGESTED_TEACHERS[subject];
    return Array.from(new Set([...existing, ...defaults]));
  }, [entries, subject]);

  const centerSuggestions = useMemo(() => {
    const existing = entries.map((e) => e.classCenter?.trim()).filter((v): v is string => !!v);
    return Array.from(new Set([...existing, ...SUGGESTED_CENTERS]));
  }, [entries]);

  const liveCalc = useMemo(() => {
    if (subject === 'combined_maths') {
      const val = mathMarks.trim() === '' ? null : Number(mathMarks);
      const valid = val !== null && !isNaN(val) && val >= 0 && val <= 100;
      const totalPercent = valid ? round1(val) : null;

      let previewCombined: number | null = null;
      if (totalPercent !== null) {
        const tempEntry: PaperEntry = {
          id: editingEntry?.id ?? '__preview__',
          subject: 'combined_maths',
          mathSection,
          paperType,
          date,
          totalMarks: totalPercent,
          totalPercent,
          createdAt: Date.now(),
        };
        const simulated = editingEntry
          ? entries.map((e) => (e.id === editingEntry.id ? tempEntry : e))
          : [...entries, tempEntry];
        previewCombined = computeCombinedMathsAverage(simulated).combined;
      }

      return {
        mcqPct: null,
        essayPct: null,
        totalPercent,
        grade: totalPercent !== null ? getGrade(totalPercent, thresholds) : null,
        previewCombined,
      };
    }

    const mNum = mcqScore.trim() === '' ? undefined : Number(mcqScore);
    const eNum = essayScore.trim() === '' ? undefined : Number(essayScore);
    const mcqValid = mNum === undefined || (!isNaN(mNum) && mNum >= 0 && mNum <= mcqMax);
    const essayValid = eNum === undefined || (!isNaN(eNum) && eNum >= 0 && eNum <= essayMax);

    const mcqPct = mcqValid && mNum !== undefined ? getMcqPercent({ mcqScore: mNum, mcqMax }) : null;
    const essayPct = essayValid && eNum !== undefined ? getEssayPercent({ essayScore: eNum, essayMax }) : null;
    const totalPercent =
      mcqValid && essayValid
        ? calculateScienceTotalPercent({ mcqScore: mNum, mcqMax, essayScore: eNum, essayMax })
        : null;

    return {
      mcqPct,
      essayPct,
      totalPercent,
      grade: totalPercent !== null ? getGrade(totalPercent, thresholds) : null,
      previewCombined: null,
    };
  }, [subject, mathSection, mathMarks, mcqScore, mcqMax, essayScore, essayMax, thresholds, entries, editingEntry, paperType, date]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!date) {
      setError('Please select a date for this paper.');
      return;
    }

    if (paperType === 'past_paper') {
      const yNum = Number(year);
      if (!yNum || isNaN(yNum) || yNum < 1990 || yNum > 2030) {
        setError('Please select a valid past paper year (2015–2026).');
        return;
      }
    } else {
      if (!teacherName.trim()) {
        setError("Please enter the teacher's / sir's name for this class paper.");
        return;
      }
      if (!paperTitle.trim()) {
        setError('Please enter a paper name or number.');
        return;
      }
    }

    const durationVal = timeTaken.trim() === '' ? undefined : Math.round(Number(timeTaken));
    if (durationVal !== undefined && (isNaN(durationVal) || durationVal <= 0)) {
      setError('Time taken must be a positive number of minutes.');
      return;
    }

    const commonFields = {
      year: paperType === 'past_paper' ? Number(year) : undefined,
      teacherName: paperType === 'model_class' ? teacherName.trim() : undefined,
      paperTitle: paperType === 'model_class' ? paperTitle.trim() : undefined,
      date,
      classCenter: classCenter.trim() || undefined,
      rank: rank.trim() || undefined,
      timeTakenMinutes: durationVal,
      notes: notes.trim() || undefined,
      createdAt: editingEntry?.createdAt ?? Date.now(),
    };

    if (subject === 'combined_maths') {
      const val = mathMarks.trim() === '' ? NaN : Number(mathMarks);
      if (isNaN(val) || val < 0 || val > 100) {
        setError('Please enter a valid mark between 0 and 100.');
        return;
      }
      const rounded = round1(val);
      onSave(
        {
          id: editingEntry?.id ?? generateId(),
          subject: 'combined_maths',
          mathSection,
          paperType,
          totalMarks: rounded,
          totalPercent: rounded,
          ...commonFields,
        },
        !!editingEntry
      );
      if (!editingEntry) resetForm();
      return;
    }

    const mNum = mcqScore.trim() === '' ? undefined : Number(mcqScore);
    const eNum = essayScore.trim() === '' ? undefined : Number(essayScore);

    if (mNum === undefined && eNum === undefined) {
      setError('Please enter at least MCQ marks or Essay/Structured marks.');
      return;
    }
    if (mNum !== undefined && (isNaN(mNum) || mNum < 0 || mNum > mcqMax)) {
      setError(`MCQ score must be between 0 and ${mcqMax}.`);
      return;
    }
    if (eNum !== undefined && (isNaN(eNum) || eNum < 0 || eNum > essayMax)) {
      setError(`Essay/Structured score must be between 0 and ${essayMax}.`);
      return;
    }

    const totalPercent = calculateScienceTotalPercent({
      mcqScore: mNum,
      mcqMax,
      essayScore: eNum,
      essayMax,
    });
    if (totalPercent === null) {
      setError('Could not calculate final percentage. Please check your marks.');
      return;
    }

    onSave(
      {
        id: editingEntry?.id ?? generateId(),
        subject,
        paperType,
        mcqScore: mNum !== undefined ? round1(mNum) : undefined,
        mcqMax: mNum !== undefined ? mcqMax : undefined,
        essayScore: eNum !== undefined ? round1(eNum) : undefined,
        essayMax: eNum !== undefined ? essayMax : undefined,
        totalPercent,
        ...commonFields,
      },
      !!editingEntry
    );
    if (!editingEntry) resetForm();
  };

  const activeMeta = SUBJECT_META[subject];

  return (
    <div className="max-w-3xl mx-auto">
      {editingEntry && (
        <button
          type="button"
          onClick={onCancelEdit}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back without saving</span>
        </button>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 md:p-7 space-y-6"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              {editingEntry ? 'Edit paper entry' : 'Log New Paper'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Enter your Past Paper or Sir&apos;s Class Paper marks. Total % and grade update live.
            </p>
          </div>
          {!editingEntry && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Subject Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Subject
          </label>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-lg border border-slate-200/70 dark:border-slate-800">
            {SUBJECT_LIST.map((subId) => {
              const meta = SUBJECT_META[subId];
              const active = subject === subId;
              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() => setSubject(subId)}
                  className={`py-2 px-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? `bg-white dark:bg-[#131c31] shadow-sm ${meta.textClass}`
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pure / Applied Selector */}
        {subject === 'combined_maths' && (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Combined Maths Section
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-lg border border-slate-200/70 dark:border-slate-800">
              {(['pure', 'applied'] as const).map((sec) => {
                const active = mathSection === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setMathSection(sec)}
                    className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? sec === 'pure'
                          ? 'bg-white dark:bg-[#131c31] shadow-sm text-violet-700 dark:text-violet-300'
                          : 'bg-white dark:bg-[#131c31] shadow-sm text-fuchsia-700 dark:text-fuchsia-300'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {sec === 'pure' ? 'Pure Maths' : 'Applied Maths'}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Paper Type Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Paper Category
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-lg border border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPaperType('past_paper')}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                paperType === 'past_paper'
                  ? 'bg-white dark:bg-[#131c31] shadow-sm text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Past Paper
            </button>
            <button
              type="button"
              onClick={() => setPaperType('model_class')}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                paperType === 'model_class'
                  ? 'bg-white dark:bg-[#131c31] shadow-sm text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Sir&apos;s / Tuition Class Paper
            </button>
          </div>
        </div>

        {/* Year OR Teacher + Paper Title */}
        {paperType === 'past_paper' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pp-year" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Past Paper Year (2015–2026)
              </label>
              <select
                id="pp-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              >
                {PAST_PAPER_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y} A/L
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="paper-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Date Completed
              </label>
              <input
                id="paper-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="teacher-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Teacher / Sir Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="teacher-name"
                type="text"
                list="teacher-suggestions"
                placeholder="e.g. Amith Pussella Sir"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              <datalist id="teacher-suggestions">
                {teacherSuggestions.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="paper-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Paper Name / Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="paper-title"
                type="text"
                placeholder="e.g. Paper 05 · Mechanics"
                value={paperTitle}
                onChange={(e) => setPaperTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="paper-date-class" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Date Completed
              </label>
              <input
                id="paper-date-class"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Optional Portal Fields: Class/Center, Rank, Time Taken */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="class-center" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Class / Center (optional)
            </label>
            <input
              id="class-center"
              type="text"
              list="center-suggestions"
              placeholder="e.g. Sasip, Nugegoda"
              value={classCenter}
              onChange={(e) => setClassCenter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <datalist id="center-suggestions">
              {centerSuggestions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="paper-rank" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Island / Class Rank (optional)
            </label>
            <input
              id="paper-rank"
              type="text"
              placeholder="e.g. Class 14 / 520"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="time-taken" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Time Taken (mins, optional)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="time-taken"
                type="number"
                min={1}
                placeholder={subject === 'combined_maths' ? '180' : '300'}
                value={timeTaken}
                onChange={(e) => setTimeTaken(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setTimeTaken(subject === 'combined_maths' ? '180' : '300')}
                className="h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
              >
                {subject === 'combined_maths' ? '3h' : '5h'}
              </button>
            </div>
          </div>
        </div>

        {/* Marks Breakdown */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Marks Breakdown
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {subject === 'combined_maths'
                ? 'Scored out of 100'
                : 'A/L weighting: 50% MCQ + 50% Essay/Structured'}
            </span>
          </div>

          {subject === 'combined_maths' ? (
            <div className="space-y-1.5 max-w-xs">
              <label htmlFor="math-marks" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {mathSection === 'pure' ? 'Pure Maths' : 'Applied Maths'} Mark (out of 100)
              </label>
              <div className="relative">
                <input
                  id="math-marks"
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  placeholder="e.g. 78"
                  value={mathMarks}
                  onChange={(e) => setMathMarks(e.target.value)}
                  className="w-full h-11 pl-3 pr-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                  / 100
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="mcq-score" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Part I · MCQ
                  </label>
                  <button
                    type="button"
                    onClick={() => setMcqMax((m) => (m === 50 ? 100 : 50))}
                    className="text-[11px] font-mono text-sky-600 dark:text-cyan-400 hover:underline"
                  >
                    Switch to /{mcqMax === 50 ? 100 : 50}
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="mcq-score"
                    type="number"
                    step="0.5"
                    min={0}
                    max={mcqMax}
                    placeholder={mcqMax === 50 ? 'e.g. 41' : 'e.g. 82'}
                    value={mcqScore}
                    onChange={(e) => setMcqScore(e.target.value)}
                    className="w-full h-11 pl-3 pr-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                    / {mcqMax}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 h-4">
                  {liveCalc.mcqPct !== null ? `${liveCalc.mcqPct.toFixed(1)}%` : 'Optional if only Essay done'}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="essay-score" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Part II · Essay / Structured
                  </label>
                  <button
                    type="button"
                    onClick={() => setEssayMax((m) => (m === 100 ? 50 : 100))}
                    className="text-[11px] font-mono text-sky-600 dark:text-cyan-400 hover:underline"
                  >
                    Switch to /{essayMax === 100 ? 50 : 100}
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="essay-score"
                    type="number"
                    step="0.5"
                    min={0}
                    max={essayMax}
                    placeholder={essayMax === 100 ? 'e.g. 68' : 'e.g. 34'}
                    value={essayScore}
                    onChange={(e) => setEssayScore(e.target.value)}
                    className="w-full h-11 pl-3 pr-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                    / {essayMax}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 h-4">
                  {liveCalc.essayPct !== null ? `${liveCalc.essayPct.toFixed(1)}%` : 'Optional if only MCQ done'}
                </div>
              </div>
            </div>
          )}

          {/* Live Calculated Result */}
          <div className={`rounded-xl px-4 py-3.5 flex items-center justify-between gap-4 border ${activeMeta.borderClass} ${activeMeta.softBgClass}`}>
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                {subject === 'combined_maths' ? 'Paper Score' : 'Calculated Final Percentage'}
              </div>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className={`text-2xl font-bold font-mono tabular-nums ${activeMeta.textClass}`}>
                  {liveCalc.totalPercent !== null ? `${liveCalc.totalPercent.toFixed(1)}%` : '—'}
                </span>
                {liveCalc.previewCombined !== null && (
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    New combined avg: {liveCalc.previewCombined.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-600 dark:text-slate-300">Estimated Grade</div>
              <div
                className={`text-2xl font-bold font-mono leading-tight ${
                  liveCalc.grade ? getGradeTextClass(liveCalc.grade) : 'text-slate-300 dark:text-slate-600'
                }`}
              >
                {liveCalc.grade ?? '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Weak Topic / Mistakes Notes */}
        <div className="space-y-1.5">
          <label htmlFor="paper-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Weak Topic / Mistakes Notes (optional)
          </label>
          <textarea
            id="paper-notes"
            rows={3}
            placeholder="Record weak topics, careless errors, or questions to revise..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 resize-y"
          />
        </div>

        {error && (
          <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-3.5 py-2.5 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          {editingEntry && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>{editingEntry ? 'Save Changes' : 'Save Paper'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
