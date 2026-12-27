import { useCallback, useEffect, useState } from 'react';
import {
  GradeThresholds,
  PaperEntry,
  StudentProfile,
  TargetScores,
  ThemeMode,
  TrackerState,
} from '../types';
import { SAMPLE_ENTRIES } from '../data/sampleData';
import { DEFAULT_PROFILE, DEFAULT_TARGETS, DEFAULT_THRESHOLDS } from '../utils/scoring';
import {
  LocalAccountRecord,
  THEME_CACHE_KEY,
  generateSalt,
  getUserStorageKey,
  hashPin,
  isValidEmail,
  normalizeEmail,
  readAccounts,
  readActiveSession,
  resolveDefaultName,
  saveAccounts,
  saveActiveSession,
} from '../utils/localAuth';

function readLastTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_CACHE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore
  }
  return 'dark';
}

function saveLastTheme(theme: ThemeMode) {
  try {
    localStorage.setItem(THEME_CACHE_KEY, theme);
  } catch {
    // ignore
  }
}

function createEmptyUserState(
  theme: ThemeMode,
  email: string,
  displayName: string
): TrackerState {
  return {
    version: 2,
    entries: [],
    thresholds: { ...DEFAULT_THRESHOLDS },
    targets: { ...DEFAULT_TARGETS },
    profile: {
      name: displayName || 'Student',
      email,
      stream: DEFAULT_PROFILE.stream,
      examYear: DEFAULT_PROFILE.examYear,
      school: email === 'yasasniroda@gmail.com' ? DEFAULT_PROFILE.school : '',
      targetLabel: DEFAULT_PROFILE.targetLabel,
      mottoSinhala: DEFAULT_PROFILE.mottoSinhala,
    },
    theme,
  };
}

function sanitizeThresholds(raw?: Partial<GradeThresholds>): GradeThresholds {
  const A = typeof raw?.A === 'number' ? Math.round(raw.A) : DEFAULT_THRESHOLDS.A;
  const B = typeof raw?.B === 'number' ? Math.round(raw.B) : DEFAULT_THRESHOLDS.B;
  const C = typeof raw?.C === 'number' ? Math.round(raw.C) : DEFAULT_THRESHOLDS.C;
  const S = typeof raw?.S === 'number' ? Math.round(raw.S) : DEFAULT_THRESHOLDS.S;
  if (A <= 100 && S >= 0 && A > B && B > C && C > S) {
    return { A, B, C, S };
  }
  return { ...DEFAULT_THRESHOLDS };
}

function sanitizeTargets(raw?: Partial<TargetScores>): TargetScores {
  const clamp = (v: unknown, fallback: number) =>
    typeof v === 'number' && !isNaN(v) ? Math.max(1, Math.min(100, Math.round(v))) : fallback;
  return {
    combined_maths: clamp(raw?.combined_maths, DEFAULT_TARGETS.combined_maths),
    physics: clamp(raw?.physics, DEFAULT_TARGETS.physics),
    chemistry: clamp(raw?.chemistry, DEFAULT_TARGETS.chemistry),
    pure: clamp(raw?.pure, DEFAULT_TARGETS.pure),
    applied: clamp(raw?.applied, DEFAULT_TARGETS.applied),
    weeklyTarget: clamp(raw?.weeklyTarget, DEFAULT_TARGETS.weeklyTarget),
  };
}

function loadUserData(account: LocalAccountRecord, fallbackTheme: ThemeMode): TrackerState {
  try {
    const raw = localStorage.getItem(account.key);
    if (!raw) {
      const fresh = createEmptyUserState(fallbackTheme, account.email, account.displayName);
      localStorage.setItem(account.key, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<TrackerState>;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyUserState(fallbackTheme, account.email, account.displayName);
    }
    return {
      version: 2,
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      thresholds: sanitizeThresholds(parsed.thresholds),
      targets: sanitizeTargets(parsed.targets),
      profile: {
        name:
          typeof parsed.profile?.name === 'string' && parsed.profile.name.trim()
            ? parsed.profile.name
            : account.displayName,
        email: account.email,
        stream:
          typeof parsed.profile?.stream === 'string' && parsed.profile.stream.trim()
            ? parsed.profile.stream
            : DEFAULT_PROFILE.stream,
        examYear:
          typeof parsed.profile?.examYear === 'string' && parsed.profile.examYear.trim()
            ? parsed.profile.examYear
            : DEFAULT_PROFILE.examYear,
        school: typeof parsed.profile?.school === 'string' ? parsed.profile.school : '',
        targetLabel:
          typeof parsed.profile?.targetLabel === 'string' && parsed.profile.targetLabel.trim()
            ? parsed.profile.targetLabel
            : DEFAULT_PROFILE.targetLabel,
        mottoSinhala:
          typeof parsed.profile?.mottoSinhala === 'string' && parsed.profile.mottoSinhala.trim()
            ? parsed.profile.mottoSinhala
            : DEFAULT_PROFILE.mottoSinhala,
      },
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : fallbackTheme,
    };
  } catch {
    return createEmptyUserState(fallbackTheme, account.email, account.displayName);
  }
}

function saveUserData(storageKey: string, data: TrackerState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export interface AuthResult {
  ok: boolean;
  message?: string;
}

export function useTrackerStore() {
  const [accounts, setAccounts] = useState<LocalAccountRecord[]>(() => readAccounts());
  const [activeAccount, setActiveAccount] = useState<LocalAccountRecord | null>(() => {
    const session = readActiveSession();
    if (!session) return null;
    const list = readAccounts();
    return list.find((a) => a.key === session.key && a.email === session.email) ?? null;
  });

  const [state, setState] = useState<TrackerState>(() => {
    const lastTheme = readLastTheme();
    const session = readActiveSession();
    if (session) {
      const list = readAccounts();
      const match = list.find((a) => a.key === session.key && a.email === session.email);
      if (match) return loadUserData(match, lastTheme);
    }
    return createEmptyUserState(lastTheme, '', 'Student');
  });

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveLastTheme(state.theme);
  }, [state.theme]);

  // Persist current user's state strictly under their own isolated key
  useEffect(() => {
    if (!activeAccount) return;
    saveUserData(activeAccount.key, state);
  }, [activeAccount, state]);

  const signInWithEmail = useCallback(
    async (rawEmail: string, pin?: string): Promise<AuthResult> => {
      const email = normalizeEmail(rawEmail);
      if (!isValidEmail(email)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }

      const key = await getUserStorageKey(email);
      const list = readAccounts();
      const existing = list.find((a) => a.key === key || a.email === email);

      if (!existing) {
        return {
          ok: false,
          message: 'No account found for this email on this browser. Switch to Create Account to get started.',
        };
      }

      if (existing.hasPin && existing.pinSalt && existing.pinHash) {
        const entered = (pin ?? '').trim();
        if (!entered) {
          return { ok: false, message: 'Please enter your PIN / password to unlock this account.' };
        }
        const computed = await hashPin(entered, existing.pinSalt);
        if (computed !== existing.pinHash) {
          return { ok: false, message: 'Incorrect PIN / password. Please try again.' };
        }
      }

      const nextState = loadUserData(existing, readLastTheme());
      saveActiveSession({ key: existing.key, email: existing.email });
      setAccounts(list);
      setActiveAccount(existing);
      setState(nextState);
      return { ok: true };
    },
    []
  );

  const createAccount = useCallback(
    async (rawEmail: string, displayName?: string, pin?: string): Promise<AuthResult> => {
      const email = normalizeEmail(rawEmail);
      if (!isValidEmail(email)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }

      const key = await getUserStorageKey(email);
      const list = readAccounts();
      if (list.some((a) => a.key === key || a.email === email)) {
        return {
          ok: false,
          message: 'An account with this email already exists on this browser. Switch to Sign In instead.',
        };
      }

      const trimmedPin = (pin ?? '').trim();
      let pinSalt: string | undefined;
      let pinHash: string | undefined;
      if (trimmedPin.length > 0) {
        if (trimmedPin.length < 4) {
          return { ok: false, message: 'Optional PIN / password must be at least 4 characters.' };
        }
        pinSalt = generateSalt();
        pinHash = await hashPin(trimmedPin, pinSalt);
      }

      const isFirst = list.length === 0;
      const safeName = resolveDefaultName(email, displayName, isFirst);

      const newRecord: LocalAccountRecord = {
        key,
        email,
        displayName: safeName,
        hasPin: !!pinHash,
        ...(pinSalt && pinHash ? { pinSalt, pinHash } : {}),
        createdAt: Date.now(),
      };

      const nextAccounts = [...list, newRecord];
      saveAccounts(nextAccounts);

      // Brand-new account ALWAYS starts completely fresh (0 papers logged)
      const freshState = createEmptyUserState(readLastTheme(), email, safeName);
      saveUserData(key, freshState);
      saveActiveSession({ key, email });

      setAccounts(nextAccounts);
      setActiveAccount(newRecord);
      setState(freshState);
      return { ok: true };
    },
    []
  );

  const signOutUser = useCallback(() => {
    const keepTheme = state.theme;
    saveActiveSession(null);
    setActiveAccount(null);
    // Immediately clear previous user's data from React memory
    setState(createEmptyUserState(keepTheme, '', 'Student'));
  }, [state.theme]);

  const setTheme = useCallback((theme: ThemeMode) => {
    saveLastTheme(theme);
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const next: ThemeMode = prev.theme === 'dark' ? 'light' : 'dark';
      saveLastTheme(next);
      return { ...prev, theme: next };
    });
  }, []);

  const addEntry = useCallback((entry: PaperEntry) => {
    setState((prev) => ({
      ...prev,
      entries: [entry, ...prev.entries],
    }));
  }, []);

  const updateEntry = useCallback((entry: PaperEntry) => {
    setState((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => (e.id === entry.id ? entry : e)),
    }));
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
  }, []);

  const updateThresholds = useCallback((thresholds: GradeThresholds) => {
    setState((prev) => ({
      ...prev,
      thresholds: sanitizeThresholds(thresholds),
    }));
  }, []);

  const updateTargets = useCallback((partial: Partial<TargetScores>) => {
    setState((prev) => ({
      ...prev,
      targets: sanitizeTargets({ ...prev.targets, ...partial }),
    }));
  }, []);

  const updateProfile = useCallback(
    (partial: Partial<StudentProfile>) => {
      setState((prev) => {
        const nextName = (partial.name ?? prev.profile.name).trim().slice(0, 100) || prev.profile.name;
        const nextProfile: StudentProfile = {
          name: nextName,
          email: activeAccount?.email ?? prev.profile.email,
          stream: (partial.stream ?? prev.profile.stream).trim().slice(0, 80) || DEFAULT_PROFILE.stream,
          examYear: (partial.examYear ?? prev.profile.examYear).trim().slice(0, 40) || DEFAULT_PROFILE.examYear,
          school: (partial.school ?? prev.profile.school).trim().slice(0, 120),
          targetLabel: (partial.targetLabel ?? prev.profile.targetLabel).trim().slice(0, 60) || DEFAULT_PROFILE.targetLabel,
          mottoSinhala: (partial.mottoSinhala ?? prev.profile.mottoSinhala).trim().slice(0, 120) || DEFAULT_PROFILE.mottoSinhala,
        };

        if (activeAccount && nextName !== activeAccount.displayName) {
          const updatedList = readAccounts().map((a) =>
            a.key === activeAccount.key ? { ...a, displayName: nextName } : a
          );
          saveAccounts(updatedList);
          setAccounts(updatedList);
          setActiveAccount((cur) => (cur ? { ...cur, displayName: nextName } : cur));
        }

        return { ...prev, profile: nextProfile };
      });
    },
    [activeAccount]
  );

  const loadSampleData = useCallback(() => {
    if (!activeAccount) return;
    // Populates strictly the current signed-in user's own isolated account
    setState((prev) => ({
      ...prev,
      entries: SAMPLE_ENTRIES.map((e) => ({ ...e })),
    }));
  }, [activeAccount]);

  const resetAllData = useCallback(() => {
    if (!activeAccount) return;
    const fresh = createEmptyUserState(state.theme, activeAccount.email, state.profile.name);
    setState(fresh);
  }, [activeAccount, state.theme, state.profile.name]);

  const importData = useCallback(
    (payload: unknown, mode: 'replace' | 'merge'): { ok: boolean; count: number; message: string } => {
      if (!activeAccount) {
        return { ok: false, count: 0, message: 'Please sign in before importing a backup.' };
      }
      try {
        if (!payload || typeof payload !== 'object') {
          return { ok: false, count: 0, message: 'Invalid JSON backup file.' };
        }
        const raw = payload as Partial<TrackerState>;
        const incoming = Array.isArray(raw.entries)
          ? raw.entries
          : Array.isArray(payload)
          ? (payload as PaperEntry[])
          : null;

        if (!incoming) {
          return { ok: false, count: 0, message: 'No paper entries found in this backup file.' };
        }

        const validEntries = incoming.filter(
          (e): e is PaperEntry =>
            !!e &&
            typeof e === 'object' &&
            typeof e.id === 'string' &&
            (e.subject === 'physics' || e.subject === 'chemistry' || e.subject === 'combined_maths') &&
            typeof e.totalPercent === 'number' &&
            !isNaN(e.totalPercent) &&
            typeof e.date === 'string'
        );

        if (validEntries.length === 0 && incoming.length > 0) {
          return { ok: false, count: 0, message: 'Backup entries could not be validated.' };
        }

        setState((prev) => {
          const nextEntries =
            mode === 'replace'
              ? validEntries
              : [
                  ...validEntries.filter((inc) => !prev.entries.some((ex) => ex.id === inc.id)),
                  ...prev.entries,
                ];

          return {
            ...prev,
            entries: nextEntries,
            thresholds: mode === 'replace' && raw.thresholds ? sanitizeThresholds(raw.thresholds) : prev.thresholds,
            targets: mode === 'replace' && raw.targets ? sanitizeTargets(raw.targets) : prev.targets,
          };
        });

        return {
          ok: true,
          count: validEntries.length,
          message:
            mode === 'replace'
              ? `Restored ${validEntries.length} papers into ${activeAccount.email}.`
              : `Imported ${validEntries.length} papers into ${activeAccount.email}.`,
        };
      } catch {
        return { ok: false, count: 0, message: 'Could not read backup file.' };
      }
    },
    [activeAccount]
  );

  const exportJson = useCallback(() => {
    if (!activeAccount) return;
    const exportPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      accountEmail: activeAccount.email,
      profile: state.profile,
      theme: state.theme,
      thresholds: state.thresholds,
      targets: state.targets,
      entries: state.entries,
    };
    const dataStr = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const prefix = activeAccount.email.split('@')[0].replace(/[^a-z0-9]/gi, '-').toLowerCase();
    a.href = url;
    a.download = `al-paper-tracker-${prefix}-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [activeAccount, state]);

  return {
    accounts,
    activeAccount,
    state,
    signInWithEmail,
    createAccount,
    signOutUser,
    setTheme,
    toggleTheme,
    addEntry,
    updateEntry,
    deleteEntry,
    updateThresholds,
    updateTargets,
    updateProfile,
    resetAllData,
    loadSampleData,
    importData,
    exportJson,
  };
}
