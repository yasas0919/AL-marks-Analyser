export const ACCOUNTS_REGISTRY_KEY = 'al_tracker_accounts_v1';
export const ACTIVE_SESSION_KEY = 'al_tracker_active_session_v1';
export const THEME_CACHE_KEY = 'al_tracker_last_theme';
export const YASAS_EMAIL = 'yasasniroda@gmail.com';

export interface LocalAccountRecord {
  key: string; // e.g., al_tracker_u_8f3a1b...
  email: string; // normalized lowercase
  displayName: string;
  hasPin: boolean;
  pinSalt?: string;
  pinHash?: string;
  createdAt: number;
}

export interface ActiveSession {
  key: string;
  email: string;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Deterministic hex hash fallback for non-secure contexts */
function fallbackHashHex(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

async function sha256Hex(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return fallbackHashHex(input) + fallbackHashHex(`salt:${input}`);
}

export async function getUserStorageKey(email: string): Promise<string> {
  const normalized = normalizeEmail(email);
  const digest = await sha256Hex(`al_paper_tracker:${normalized}`);
  return `al_tracker_u_${digest.slice(0, 16)}`;
}

export function generateSalt(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  return sha256Hex(`pin:${salt}:${pin}`);
}

export function readAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (a): a is LocalAccountRecord =>
        !!a &&
        typeof a === 'object' &&
        typeof a.key === 'string' &&
        typeof a.email === 'string' &&
        typeof a.displayName === 'string'
    );
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: LocalAccountRecord[]) {
  try {
    localStorage.setItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function readActiveSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveSession>;
    if (parsed && typeof parsed.key === 'string' && typeof parsed.email === 'string') {
      return { key: parsed.key, email: normalizeEmail(parsed.email) };
    }
  } catch {
    // Ignore malformed session
  }
  return null;
}

export function saveActiveSession(session: ActiveSession | null) {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    } else {
      localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function resolveDefaultName(email: string, providedName?: string, isFirstAccount?: boolean): string {
  const trimmed = (providedName ?? '').trim();
  if (trimmed) return trimmed.slice(0, 100);
  const normalized = normalizeEmail(email);
  if (normalized === YASAS_EMAIL || isFirstAccount) {
    return 'Yasas Priyadarshana';
  }
  const local = normalized.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
  if (!local) return 'Student';
  return local.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 100);
}
