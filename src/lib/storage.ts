import { createSeedData } from '../data/seedData';
import type { AuthSession, MarketplaceDatabase } from '../types/marketplace';

const DB_KEY = 'vendorhub_db_v1';
const SESSION_KEY = 'vendorhub_session_v1';
const THEME_KEY = 'vendorhub_theme_v1';
const VIEWED_KEY = 'vendorhub_viewed_v1';

const REQUIRED_KEYS: Array<keyof MarketplaceDatabase> = [
  'users',
  'categories',
  'vendors',
  'services',
  'packages',
  'bookings',
  'reviews',
  'favorites',
  'notifications',
  'payments',
  'availability',
  'activities',
];

function isValidDatabase(value: unknown): value is MarketplaceDatabase {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return REQUIRED_KEYS.every((key) => Array.isArray(record[key]));
}

/** Upgrade Stage 1 LocalStorage objects seamlessly so missing fields never crash. */
function normalizeDatabase(raw: MarketplaceDatabase): MarketplaceDatabase {
  return {
    ...raw,
    vendors: raw.vendors.map((v) => ({
      ...v,
      ownerName: v.ownerName || 'Vendor Partner',
      isActive: typeof v.isActive === 'boolean' ? v.isActive : true,
      priceMax: v.priceMax ?? Math.round(v.startingPrice * 1.8),
      galleryImageKeys: Array.isArray(v.galleryImageKeys) && v.galleryImageKeys.length > 0
        ? v.galleryImageKeys
        : [v.coverImageKey],
      subcategories: Array.isArray(v.subcategories) ? v.subcategories : [],
    })),
    bookings: raw.bookings.map((b) => ({
      ...b,
      paymentStatus: b.paymentStatus || (b.status === 'completed' ? 'paid' : 'unpaid'),
    })),
    payments: raw.payments.map((p) => ({
      ...p,
      method: p.method || 'upi',
    })),
  };
}

export function loadDatabase(): MarketplaceDatabase {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveDatabase(seed);
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidDatabase(parsed)) {
      const seed = createSeedData();
      saveDatabase(seed);
      return seed;
    }
    return normalizeDatabase(parsed);
  } catch {
    const seed = createSeedData();
    try {
      saveDatabase(seed);
    } catch {
      // Storage may be unavailable in restricted environments
    }
    return seed;
  }
}

export function saveDatabase(db: MarketplaceDatabase): void {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

export function resetDatabase(): MarketplaceDatabase {
  const seed = createSeedData();
  saveDatabase(seed);
  saveViewedVendors([]);
  return seed;
}

export function loadSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed && typeof parsed.userId === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadViewedVendors(): string[] {
  try {
    const raw = window.localStorage.getItem(VIEWED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveViewedVendors(ids: string[]): void {
  try {
    window.localStorage.setItem(VIEWED_KEY, JSON.stringify(ids.slice(0, 12)));
  } catch {
    // Ignore
  }
}
