import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, Info, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import { GradeThresholds, ThemeMode } from '../types';
import { DEFAULT_THRESHOLDS } from '../utils/scoring';

interface SettingsViewProps {
  theme: ThemeMode;
  thresholds: GradeThresholds;
  entryCount: number;
  onSetTheme: (theme: ThemeMode) => void;
  onUpdateThresholds: (thresholds: GradeThresholds) => void;
  onExportJson: () => void;
  onImportJson: (payload: unknown, mode: 'replace' | 'merge') => { ok: boolean; count: number; message: string };
  onLoadSample: () => void;
  onResetAll: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  thresholds,
  entryCount,
  onSetTheme,
  onUpdateThresholds,
  onExportJson,
  onImportJson,
  onLoadSample,
  onResetAll,
  onNotify,
}) => {
  const [draftThresholds, setDraftThresholds] = useState<GradeThresholds>(thresholds);
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftThresholds(thresholds);
  }, [thresholds]);

  const handleSaveThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    const { A, B, C, S } = draftThresholds;
    if (!(A > B && B > C && C > S && S >= 0 && A <= 100)) {
      setThresholdError('Thresholds must descend strictly: 100 ≥ A > B > C > S ≥ 0.');
      return;
    }
    setThresholdError(null);
    onUpdateThresholds({
      A: Math.round(A),
      B: Math.round(B),
      C: Math.round(C),
      S: Math.round(S),
    });
    onNotify('A/L grade thresholds updated.', 'success');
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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Theme Mode Selector */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Appearance · Dual Portal Theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between Portal Dark Mode and Portal Light Mode instantly. Preference is saved locally in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`p-4 rounded-xl border text-left transition-colors ${
              theme === 'dark'
                ? 'border-cyan-500/60 bg-cyan-500/10'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
              <Moon className="w-4 h-4 text-cyan-500" />
              <span>Portal Dark Mode</span>
              {theme === 'dark' && (
                <span className="ml-auto text-[11px] font-mono text-cyan-600 dark:text-cyan-400">Active</span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Deep navy canvas with glowing Violet, Cyan, and Amber subject cards.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`p-4 rounded-xl border text-left transition-colors ${
              theme === 'light'
                ? 'border-sky-500 bg-sky-50'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Portal Light Mode</span>
              {theme === 'light' && (
                <span className="ml-auto text-[11px] font-mono text-sky-600">Active</span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Crisp off-white canvas with pure white cards and vibrant tuition portal accents.
            </p>
          </button>
        </div>
      </section>

      {/* Grade Thresholds */}
      <form
        onSubmit={handleSaveThresholds}
        className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              A/L Grade Thresholds
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize minimum percentages for A, B, C, and S (below S is W).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraftThresholds({ ...DEFAULT_THRESHOLDS });
              setThresholdError(null);
            }}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {(['A', 'B', 'C', 'S'] as const).map((letter) => (
            <div key={letter} className="space-y-1.5">
              <label htmlFor={`set-th-${letter}`} className="block text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                Grade {letter} ≥
              </label>
              <input
                id={`set-th-${letter}`}
                type="number"
                min={0}
                max={100}
                value={draftThresholds[letter]}
                onChange={(e) =>
                  setDraftThresholds((prev) => ({
                    ...prev,
                    [letter]: Number(e.target.value),
                  }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          ))}
        </div>

        {thresholdError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{thresholdError}</p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Save Thresholds</span>
          </button>
        </div>
      </form>

      {/* Export / Import JSON & Reset Data */}
      <section className="bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Backup, Cross-Device Transfer &amp; Reset
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Currently storing <strong className="font-mono text-slate-700 dark:text-slate-200">{entryCount}</strong> private paper{entryCount === 1 ? '' : 's'} on this browser for your signed-in account.
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 dark:border-sky-500/25 bg-sky-50/70 dark:bg-sky-500/10 px-3.5 py-3 text-xs text-sky-900 dark:text-sky-100 leading-relaxed">
          <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <span>
            Data is saved locally on this browser for privacy. To move your marks between your phone and laptop, use Export / Import Backup below.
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

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onLoadSample();
              onNotify('Sample data loaded into your portal.', 'success');
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Load Sample Data
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                Reset all papers, targets, and profile?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  onNotify('Portal data reset.', 'success');
                }}
                className="font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-slate-500"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
