import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'sahayak_api_base_url';
export const FALLBACK_API_URL = 'http://localhost:3000';

export type NormalizedUrl = { ok: true; url: string } | { ok: false; error: string };

/**
 * Clean up a server URL typed by the user: trim, add http:// when no scheme
 * is given, drop trailing slashes and a trailing /api, and require http(s).
 */
export function normalizeApiUrl(raw: string): NormalizedUrl {
  let value = (raw || '').trim();
  if (!value) return { ok: false, error: 'Enter the Sahayak server address.' };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `http://${value}`;
  if (!/^https?:\/\//i.test(value)) {
    return { ok: false, error: 'The address must start with http:// or https://' };
  }
  value = value.replace(/\/+$/, '').replace(/\/api$/i, '').replace(/\/+$/, '');
  const hostPart = value.replace(/^https?:\/\//i, '').split('/')[0];
  if (!hostPart || /\s/.test(value)) {
    return { ok: false, error: 'That does not look like a valid address.' };
  }
  return { ok: true, url: value };
}

export function envApiUrl(): string | null {
  const fromEnv = (process.env.EXPO_PUBLIC_SAHAYAK_API_URL || '').trim();
  if (!fromEnv) return null;
  const n = normalizeApiUrl(fromEnv);
  return n.ok ? n.url : null;
}

function defaultBaseUrl(): string {
  return envApiUrl() ?? FALLBACK_API_URL;
}

let cachedUrl: string = defaultBaseUrl();
let loaded = false;

/** Order: URL saved in Settings, then EXPO_PUBLIC_SAHAYAK_API_URL, then localhost. */
export async function getApiBaseUrl(): Promise<string> {
  if (loaded) return cachedUrl;
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    const n = saved ? normalizeApiUrl(saved) : null;
    if (n?.ok) cachedUrl = n.url;
  } catch {
    // Ignore storage read failure
  }
  loaded = true;
  return cachedUrl;
}

export function peekApiBaseUrl(): string {
  return cachedUrl;
}

/** True when the URL in use came from Settings rather than the build default. */
export async function hasCustomApiUrl(): Promise<boolean> {
  try {
    return Boolean(await AsyncStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const n = normalizeApiUrl(url);
  const normalized = n.ok ? n.url : defaultBaseUrl();
  cachedUrl = normalized;
  loaded = true;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignore storage write failure
  }
  return normalized;
}

/** Forget the URL saved in Settings and go back to the build default. */
export async function resetApiBaseUrl(): Promise<string> {
  cachedUrl = defaultBaseUrl();
  loaded = true;
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failure
  }
  return cachedUrl;
}
