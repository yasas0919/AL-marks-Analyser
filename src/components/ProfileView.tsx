import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, Info, Lock, LogOut, ShieldCheck, Upload } from 'lucide-react';
import { GradeThresholds, PaperEntry, StudentProfile, TargetScores } from '../types';
import { LocalAccountRecord } from '../utils/localAuth';
import {
  SUBJECT_LIST,
  SUBJECT_META,
  computeSubjectAverage,
  getGrade,
  getGradeTextClass,
} from '../utils/scoring';

interface ProfileViewProps {
  account: LocalAccountRecord;
  profile: StudentProfile;
  entries: PaperEntry[];
  thresholds: GradeThresholds;
  targets: TargetScores;
  onUpdateProfile: (profile: Partial<StudentProfile>) => void;
  onExportJson: () => void;
  onImportJson: (
    payload: unknown,
    mode: 'replace' | 'merge'
  ) => { ok: boolean; count: number; message: string };
  onSignOut: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  account,
  profile,
  entries,
  thresholds,
  targets,
  onUpdateProfile,
  onExportJson,
  onImportJson,
  onSignOut,
  onNotify,
}) => {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      onNotify('Student name cannot be empty.', 'error');
      return;
    }
    onUpdateProfile({
      name: draft.name.trim(),
      stream: draft.stream.trim() || 'A/L Physical Science',
      examYear: draft.examYear.trim() || '2026 A/L',
      school: draft.school.trim(),
      targetLabel: draft.targetLabel.trim() || "Target: 3 A's",
      mottoSinhala: draft.mottoSinhala.trim() || 'ආසාවෙන් ඉගෙනගන්න',
      email: account.email,
    });
    onNotify('Profile updated.', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = onImportJson(parsed, importMode);
        onNotify(res.message, res.ok ? 'success' : 'error');
      } catch {
        onNotify('Invalid JSON file. Please pick a valid backup file.', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const initials =
    draft.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'YP';

  const pastCount = entries.filter((e) => e.paperType === 'past_paper').length;
  const classCount = entries.filter((e) => e.paperType === 'model_class').length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Profile Hero Card */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 via-sky-500 to-amber-500 text-white text-xl font-bold flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
            {profile.name}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {profile.stream} · {profile.examYear}
            {profile.school ? ` · ${profile.school}` : ''}
          </p>
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
            {profile.mottoSinhala} · {profile.targetLabel} · Weekly Goal {targets.weeklyTarget}%
          </p>
        </div>
        <div className="flex items-center gap-4 text-center font-mono tabular-nums shrink-0">
          <div>
            <div className="text-lg font-bold text-slate-900 dark:text-white">{pastCount}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Past</div>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <div className="text-lg font-bold text-slate-900 dark:text-white">{classCount}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Class</div>
          </div>
        </div>
      </section>

      {/* Current Grade Snapshot */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {SUBJECT_LIST.map((sub) => {
          const meta = SUBJECT_META[sub];
          const avg = computeSubjectAverage(entries, sub);
          const g = avg !== null ? getGrade(avg, thresholds) : null;
          return (
            <div
              key={sub}
              className={`bg-white dark:bg-[#131c31] border ${meta.borderClass} rounded-xl p-4 flex items-center justify-between`}
            >
              <div>
                <div className={`text-xs font-semibold ${meta.textClass}`}>{meta.shortLabel}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {avg !== null ? `${avg.toFixed(1)}%` : '—'}
                </div>
              </div>
              <div
                className={`text-2xl font-bold font-mono ${
                  g ? getGradeTextClass(g) : 'text-slate-300 dark:text-slate-700'
                }`}
              >
                {g ?? '—'}
              </div>
            </div>
          );
        })}
      </section>

      {/* Signed-In Local Account & Isolation Status */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {account.email}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>Private browser account</span>
              {account.hasPin && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <Lock className="w-3 h-3" />
                    PIN protected
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out / Switch Account</span>
        </button>
      </section>

      {/* Cross-Device Backup & Restore */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Backup &amp; Cross-Device Transfer
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Currently saving{' '}
            <strong className="font-mono text-slate-700 dark:text-slate-200">
              {entries.length}
            </strong>{' '}
            paper{entries.length === 1 ? '' : 's'} exclusively under {account.email}.
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 dark:border-sky-500/25 bg-sky-50/70 dark:bg-sky-500/10 px-3.5 py-3 text-xs text-sky-900 dark:text-sky-100 leading-relaxed">
          <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <span>
            Data is saved locally on this browser for privacy. To move your marks between your
            phone and laptop, use Export / Import Backup below.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onExportJson();
              onNotify('Backup file downloaded (.json).', 'success');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>Import Backup (.json)</span>
          </button>

          <select
            aria-label="Import mode"
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="merge">Merge with existing</option>
            <option value="replace">Replace all data</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </section>

      {/* Editable Profile Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
      >
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Student Details
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalize your greeting banner and portal badges. Saved privately in this browser.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="prof-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="prof-email"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Account Email
            </label>
            <input
              id="prof-email"
              type="email"
              value={account.email}
              readOnly
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="prof-stream"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              A/L Stream
            </label>
            <input
              id="prof-stream"
              type="text"
              value={draft.stream}
              onChange={(e) => setDraft((p) => ({ ...p, stream: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="prof-year"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Exam Year
            </label>
            <input
              id="prof-year"
              type="text"
              value={draft.examYear}
              onChange={(e) => setDraft((p) => ({ ...p, examYear: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="prof-school"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              School
            </label>
            <input
              id="prof-school"
              type="text"
              value={draft.school}
              onChange={(e) => setDraft((p) => ({ ...p, school: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="prof-target"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Goal Badge Label
            </label>
            <input
              id="prof-target"
              type="text"
              value={draft.targetLabel}
              onChange={(e) => setDraft((p) => ({ ...p, targetLabel: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="prof-motto"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Banner Motto (Sinhala or English)
            </label>
            <input
              id="prof-motto"
              type="text"
              value={draft.mottoSinhala}
              onChange={(e) => setDraft((p) => ({ ...p, mottoSinhala: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
};
