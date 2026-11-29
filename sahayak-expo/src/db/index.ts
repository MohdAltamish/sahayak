import * as SQLite from 'expo-sqlite';
import type { Extraction } from '../ai/schemas';

export type Household = {
  id: string;
  village: string;
  head_name: string;
  phone?: string;
  created_at: number;
};

export type Person = {
  id: string;
  household_id: string;
  name: string;
  sex: 'F' | 'M' | 'O';
  dob?: string;
  category: 'pregnant' | 'mother' | 'newborn' | 'child' | 'other';
  lmp?: string;
  edd?: string;
  delivery_date?: string;
  birth_weight_g?: number;
  phone?: string;
  address?: string;
  gravida?: number;
  para?: number;
  abortus?: number;
};

export type Visit = {
  id: string;
  person_id: string;
  type: string;
  date: string;
  transcript: string;
  extraction: Extraction;
  alert_level: 'red' | 'amber' | 'green';
  triggers: any[];
  confirmed_by_asha: boolean;
  created_offline: boolean;
};

export type Referral = {
  id: string;
  person_id: string;
  visit_id: string;
  facility: string;
  reason: string;
  status: 'Pending' | 'Reached facility' | 'Treated' | 'Lost';
  history: { at: number; status: string }[];
};

export type Immunisation = {
  id: string;
  person_id: string;
  vaccine: string;
  due_date: string;
  given_date?: string;
};

export type QueueItem = {
  id: string;
  kind: 'extract' | 'message';
  payload: any;
  created_at: number;
};

export type Settings = {
  language: 'en' | 'hi' | 'te';
  asha_name: string;
  village: string;
  demo_mode: boolean;
  voice_rate: number;
  cloud_voice?: boolean;
};

export const STORES = [
  'households',
  'persons',
  'visits',
  'voiceVisits',
  'referrals',
  'immunisations',
  'queue',
  'settings',
] as const;

export type StoreName = (typeof STORES)[number];

let _db: SQLite.SQLiteDatabase | null = null;
const dbListeners = new Set<() => void>();

export function subscribeDb(listener: () => void): () => void {
  dbListeners.add(listener);
  return () => dbListeners.delete(listener);
}

export function notifyDbChanged(): void {
  for (const fn of dbListeners) {
    try {
      fn();
    } catch {
      // Ignore individual subscriber errors
    }
  }
}

function getDb(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('sahayak.db');
    _db.execSync(`
      CREATE TABLE IF NOT EXISTS records (
        store TEXT NOT NULL,
        id TEXT NOT NULL,
        data TEXT NOT NULL,
        PRIMARY KEY (store, id)
      );
      CREATE INDEX IF NOT EXISTS idx_records_store ON records(store);
    `);
  }
  return _db;
}

export const uid = (): string =>
  `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

function keyFor(store: string, value: any): string {
  if (store === 'settings') return String(value?.key || 'app');
  if (value?.id != null) return String(value.id);
  const generated = uid();
  if (value && typeof value === 'object') value.id = generated;
  return generated;
}

export async function put(store: string, value: any): Promise<any> {
  const db = getDb();
  const id = keyFor(store, value);
  db.runSync(
    'INSERT OR REPLACE INTO records (store, id, data) VALUES (?, ?, ?)',
    [store, id, JSON.stringify(value)],
  );
  notifyDbChanged();
  return id;
}

export async function get<T = any>(store: string, key: string): Promise<T | undefined> {
  const db = getDb();
  const row = db.getFirstSync<{ data: string }>(
    'SELECT data FROM records WHERE store = ? AND id = ?',
    [store, key],
  );
  if (!row) return undefined;
  try {
    return JSON.parse(row.data) as T;
  } catch {
    return undefined;
  }
}

export async function all<T = any>(store: string): Promise<T[]> {
  const db = getDb();
  const rows = db.getAllSync<{ data: string }>(
    'SELECT data FROM records WHERE store = ?',
    [store],
  );
  const out: T[] = [];
  for (const r of rows) {
    try {
      out.push(JSON.parse(r.data) as T);
    } catch {
      // Skip malformed row
    }
  }
  return out;
}

export async function remove(store: string, key: string): Promise<void> {
  const db = getDb();
  db.runSync('DELETE FROM records WHERE store = ? AND id = ?', [store, key]);
  notifyDbChanged();
}

export async function clearStore(store: string): Promise<void> {
  const db = getDb();
  db.runSync('DELETE FROM records WHERE store = ?', [store]);
  notifyDbChanged();
}

export async function wipeAllData(): Promise<void> {
  const db = getDb();
  db.runSync('DELETE FROM records');
  notifyDbChanged();
}

export async function saveSettings(s: Settings): Promise<void> {
  await put('settings', { key: 'app', ...s });
}

export async function getSettings(): Promise<Settings | null> {
  const row = await get<Settings & { key?: string }>('settings', 'app');
  if (!row) return null;
  const { key: _k, ...rest } = row;
  return rest as Settings;
}
