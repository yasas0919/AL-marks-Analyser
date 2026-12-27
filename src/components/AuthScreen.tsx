import React, { useMemo, useState } from 'react';
import { Info, Lock, Mail, Moon, ShieldCheck, Sun, User as UserIcon } from 'lucide-react';
import { ThemeMode } from '../types';
import { LocalAccountRecord } from '../utils/localAuth';
import { AuthResult } from '../hooks/useTrackerStore';

interface AuthScreenProps {
  theme: ThemeMode;
  accounts: LocalAccountRecord[];
  onToggleTheme: () => void;
  onSignIn: (email: string, pin?: string) => Promise<AuthResult>;
  onCreateAccount: (email: string, displayName?: string, pin?: string) => Promise<AuthResult>;
}

type AuthMode = 'signin' | 'signup';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  theme,
  accounts,
  onToggleTheme,
  onSignIn,
  onCreateAccount,
}) => {
  const [mode, setMode] = useState<AuthMode>(() => (accounts.length > 0 ? 'signin' : 'signup'));
  const [fullName, setFullName] = useState(() => (accounts.length === 0 ? 'Yasas Priyadarshana' : ''));
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAccount = useMemo(() => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return null;
    return accounts.find((a) => a.email === normalized) ?? null;
  }, [accounts, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === 'signin'
          ? await onSignIn(email, pin)
          : await onCreateAccount(email, fullName, pin);
      if (!res.ok) {
        setError(res.message || 'Please check your details and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6fa] text-slate-900 dark:bg-[#0f172a] dark:text-slate-100 relative overflow-hidden">
      {/* Subtle Dark Mode Ambient Glows */}
      <div
        className="hidden dark:block pointer-events-none fixed -top-32 -left-24 w-96 h-96 rounded-full bg-violet-600/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="hidden dark:block pointer-events-none fixed -bottom-32 -right-24 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl"
        aria-hidden="true"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 h-16 px-5 md:px-10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 via-sky-500 to-amber-500 text-white flex items-center justify-center shrink-0">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2.2 11.6L6.1 4.4L9.3 9.4L13.8 3.2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-slate-900 dark:text-white">
            A/L Paper Tracker
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c31] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-violet-600" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </header>

      {/* Main Split Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Branding Panel */}
          <div className="lg:col-span-6 bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-7 md:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-sky-600 dark:text-cyan-400">
                SRI LANKAN G.C.E. A/L STUDENT PORTAL
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                Track Your Progress to 3 A&apos;s
              </h1>
              <p className="text-base font-medium text-amber-700 dark:text-amber-300">
                ආසාවෙන් ඉගෙනගන්න
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Track past papers and tuition class marks for Combined Mathematics, Physics, and Chemistry with instant grade estimates, MCQ vs. Essay comparisons, and weakness alerts. Zero setup required.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30">
                  Combined Maths
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border bg-sky-50 text-sky-700 border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30">
                  Physics
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                  Chemistry
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-5 border-t border-slate-100 dark:border-slate-800/80">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    Strict Per-Email Isolation
                  </strong>
                  <br />
                  Every email gets its own separate workspace. Marks, notes, targets, and theme never mix across users.
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <Info className="w-4 h-4 text-sky-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Data is saved locally on this browser for privacy. To move your marks between your phone and laptop, use Export / Import Backup below.
                </span>
              </div>
            </div>
          </div>

          {/* Right Local Sign-In / Create Account Card */}
          <div className="lg:col-span-6 bg-white dark:bg-[#131c31] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-7 md:p-8 flex flex-col justify-center">
            <div className="mb-5">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {mode === 'signin' ? 'Sign in to your portal' : 'Create a private account'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {mode === 'signin'
                  ? 'Enter your email address to open your isolated workspace on this browser.'
                  : 'New accounts start completely fresh with 0 papers logged.'}
              </p>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900/70 mb-5 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setPin('');
                }}
                className={`py-2 rounded-md transition-colors ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-[#131c31] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setPin('');
                }}
                className={`py-2 rounded-md transition-colors ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-[#131c31] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Quick Account Switch Chips (only email/name, never marks) */}
            {mode === 'signin' && accounts.length > 0 && (
              <div className="mb-4 space-y-1.5">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Accounts on this browser
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {accounts.map((acc) => (
                    <button
                      key={acc.key}
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setError(null);
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                        email.trim().toLowerCase() === acc.email
                          ? 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/40'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      {acc.email}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1">
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Display Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Yasas Priyadarshana"
                      autoComplete="name"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-pin" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {mode === 'signup'
                    ? 'Local PIN / Password (optional)'
                    : selectedAccount?.hasPin
                    ? 'PIN / Password (required for this account)'
                    : 'Local PIN / Password (if set)'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-pin"
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder={
                      mode === 'signup'
                        ? 'Optional lock for shared devices (min 4 chars)'
                        : 'Enter your PIN if locked'
                    }
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
                {mode === 'signup' && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Stored locally as a salted hash so nobody on this device can view your marks without it.
                  </p>
                )}
              </div>

              {error && (
                <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-lg px-3 py-2.5 leading-relaxed">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'signin'
                  ? 'Open My Portal'
                  : 'Create Fresh Account'}
              </button>
            </form>

            <p className="mt-5 text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed">
              No external login or setup required. After signing in, use Settings or Profile anytime to export or import a JSON backup.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
