// ------------------------------------------------------------------
// Firebase Authentication client store (Google + Email/Password)
//
// Lazily initializes firebase/app + firebase/auth only when a valid
// Firebase Web config is present (via Vite build env, GET /api/auth-config,
// or optional user-supplied Web App config saved in localStorage).
// When unconfigured or offline, Sahayak boots cleanly with zero errors.
// ------------------------------------------------------------------

import { useEffect, useState } from 'react';
import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';

export type FirebaseWebConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
};

export type AuthUserProfile = {
  uid: string;
  email: string;
  displayName: string;
  provider: 'google' | 'password' | 'other';
};

export type AuthStatus = 'loading' | 'unconfigured' | 'signed_out' | 'signed_in';

export type AuthSnapshot = {
  status: AuthStatus;
  configured: boolean;
  user: AuthUserProfile | null;
  error: string | null;
};

const LOCAL_CFG_KEY = 'sahayak_firebase_config';

let currentSnapshot: AuthSnapshot = {
  status: 'loading',
  configured: false,
  user: null,
  error: null,
};

let authInstance: Auth | null = null;
let appInstance: FirebaseApp | null = null;
let unsubscribeAuth: (() => void) | null = null;
let initPromise: Promise<void> | null = null;
const listeners = new Set<(s: AuthSnapshot) => void>();

function emit(next: Partial<AuthSnapshot>) {
  currentSnapshot = { ...currentSnapshot, ...next };
  for (const fn of listeners) fn(currentSnapshot);
}

export function mapFirebaseAuthError(err: unknown): string {
  const code = String((err as { code?: string })?.code || '');
  const raw = String((err as { message?: string })?.message || err || 'Authentication failed');

  if (code.includes('unauthorized-domain')) {
    return 'This domain is not authorized in Firebase. Add "localhost" (without port or http://) under Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  if (code.includes('popup-blocked')) {
    return 'Sign-in pop-up was blocked by the browser. Allow pop-ups or use Email sign-in.';
  }
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return 'Google sign-in pop-up was closed before completing.';
  }
  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found')
  ) {
    return 'Incorrect email or password.';
  }
  if (code.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code.includes('email-already-in-use')) {
    return 'An account with this email already exists. Use Sign in instead.';
  }
  if (code.includes('weak-password')) {
    return 'Password should be at least 6 characters.';
  }
  if (code.includes('network-request-failed')) {
    return 'No internet connection. Local Sahayak features still work offline.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Enable Email/Password and Google sign-in under Firebase Console -> Authentication -> Sign-in method.';
  }
  return raw;
}

export function readValidFirebaseConfig(raw: unknown): FirebaseWebConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const apiKey = typeof r.apiKey === 'string' ? r.apiKey.trim() : '';
  const authDomain = typeof r.authDomain === 'string' ? r.authDomain.trim() : '';
  const projectId = typeof r.projectId === 'string' ? r.projectId.trim() : '';
  const appId = typeof r.appId === 'string' ? r.appId.trim() : '';
  const storageBucket = typeof r.storageBucket === 'string' ? r.storageBucket.trim() : '';
  const messagingSenderId =
    typeof r.messagingSenderId === 'string' ? r.messagingSenderId.trim() : '';
  if (!apiKey || !authDomain || !projectId) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    ...(appId ? { appId } : {}),
    ...(storageBucket ? { storageBucket } : {}),
    ...(messagingSenderId ? { messagingSenderId } : {}),
  };
}

function toUserProfile(u: User): AuthUserProfile {
  const providerId = u.providerData[0]?.providerId || '';
  const provider: AuthUserProfile['provider'] = providerId.includes('google')
    ? 'google'
    : providerId.includes('password')
      ? 'password'
      : 'other';

  return {
    uid: u.uid,
    email: u.email || '',
    displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'ASHA'),
    provider,
  };
}

function readBuildTimeConfig(): { config: FirebaseWebConfig | null; emulatorUrl: string } {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
  const config = readValidFirebaseConfig({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  });
  return { config, emulatorUrl: (env.VITE_FIREBASE_AUTH_EMULATOR_URL || '').trim() };
}

function readLocalSavedConfig(): FirebaseWebConfig | null {
  try {
    const raw = localStorage.getItem(LOCAL_CFG_KEY);
    if (!raw) return null;
    return readValidFirebaseConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function fetchServerAuthConfig(): Promise<{
  config: FirebaseWebConfig | null;
  emulatorUrl: string;
}> {
  if (typeof fetch !== 'function') return { config: null, emulatorUrl: '' };
  try {
    const res = await fetch('/api/auth-config');
    if (!res.ok) return { config: null, emulatorUrl: '' };
    const data = await res.json();
    if (!data?.configured) return { config: null, emulatorUrl: '' };
    return {
      config: readValidFirebaseConfig(data.config),
      emulatorUrl: typeof data.authEmulatorUrl === 'string' ? data.authEmulatorUrl.trim() : '',
    };
  } catch {
    return { config: null, emulatorUrl: '' };
  }
}

async function initFirebaseWithConfig(cfg: FirebaseWebConfig, emulatorUrl: string) {
  const [{ initializeApp, getApps, deleteApp }, authMod] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
  ]);

  if (unsubscribeAuth) {
    unsubscribeAuth();
    unsubscribeAuth = null;
  }
  if (appInstance) {
    await deleteApp(appInstance).catch(() => { });
    appInstance = null;
    authInstance = null;
  } else {
    const existing = getApps().find((a) => a.name === 'sahayak-auth');
    if (existing) await deleteApp(existing).catch(() => { });
  }

  appInstance = initializeApp(cfg, 'sahayak-auth');
  authInstance = authMod.getAuth(appInstance);

  if (
    emulatorUrl &&
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost'
  ) {
    try {
      authMod.connectAuthEmulator(authInstance, emulatorUrl, { disableWarnings: true });
    } catch {
      // Emulator already connected
    }
  }

  unsubscribeAuth = authMod.onAuthStateChanged(authInstance, (user) => {
    if (user) {
      emit({
        status: 'signed_in',
        configured: true,
        user: toUserProfile(user),
        error: null,
      });
    } else {
      emit({
        status: 'signed_out',
        configured: true,
        user: null,
      });
    }
  });
}

export async function ensureFirebaseAuth(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const buildCfg = readBuildTimeConfig();
    let cfg = buildCfg.config;
    let emulatorUrl = buildCfg.emulatorUrl;

    if (!cfg) {
      const serverCfg = await fetchServerAuthConfig();
      cfg = serverCfg.config;
      emulatorUrl = serverCfg.emulatorUrl || emulatorUrl;
    }
    if (!cfg) {
      cfg = readLocalSavedConfig();
    }

    if (!cfg) {
      emit({ status: 'unconfigured', configured: false, user: null, error: null });
      return;
    }

    try {
      await initFirebaseWithConfig(cfg, emulatorUrl);
    } catch (err) {
      emit({
        status: 'unconfigured',
        configured: false,
        user: null,
        error: mapFirebaseAuthError(err),
      });
    }
  })();

  return initPromise;
}

export async function configureFirebaseProject(cfg: FirebaseWebConfig): Promise<void> {
  const valid = readValidFirebaseConfig(cfg);
  if (!valid) {
    throw new Error('Enter valid apiKey, authDomain, and projectId.');
  }
  try {
    localStorage.setItem(LOCAL_CFG_KEY, JSON.stringify(valid));
  } catch {
    // ignore storage errors
  }
  emit({ status: 'loading', error: null });
  initPromise = initFirebaseWithConfig(valid, '').catch((err) => {
    emit({
      status: 'unconfigured',
      configured: false,
      user: null,
      error: mapFirebaseAuthError(err),
    });
    throw err;
  });
  await initPromise;
}

export function clearManualFirebaseConfig(): void {
  try {
    localStorage.removeItem(LOCAL_CFG_KEY);
  } catch {
    // ignore
  }
  initPromise = null;
  void ensureFirebaseAuth();
}

export async function signInWithGoogle(): Promise<AuthUserProfile> {
  await ensureFirebaseAuth();
  if (!authInstance) {
    throw new Error('Firebase Auth is not configured yet.');
  }
  const authMod = await import('firebase/auth');
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await authMod.signInWithPopup(authInstance, provider);
    return toUserProfile(cred.user);
  } catch (err) {
    const code = String((err as { code?: string })?.code || '');
    // Pop-ups are often blocked in installed PWAs / mobile browsers: fall back to a
    // full-page redirect. onAuthStateChanged picks up the user when the page returns.
    if (
      code.includes('popup-blocked') ||
      code.includes('operation-not-supported-in-this-environment')
    ) {
      await authMod.signInWithRedirect(authInstance, provider);
      return new Promise<AuthUserProfile>(() => { });
    }
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUserProfile> {
  await ensureFirebaseAuth();
  if (!authInstance) {
    throw new Error('Firebase Auth is not configured yet.');
  }
  const authMod = await import('firebase/auth');
  try {
    const cred = await authMod.signInWithEmailAndPassword(authInstance, email.trim(), password);
    return toUserProfile(cred.user);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<AuthUserProfile> {
  await ensureFirebaseAuth();
  if (!authInstance) {
    throw new Error('Firebase Auth is not configured yet.');
  }
  const authMod = await import('firebase/auth');
  try {
    const cred = await authMod.createUserWithEmailAndPassword(
      authInstance,
      email.trim(),
      password,
    );
    if (displayName?.trim()) {
      await authMod.updateProfile(cred.user, { displayName: displayName.trim() });
    }
    const profile = toUserProfile(cred.user);
    emit({ status: 'signed_in', configured: true, user: profile, error: null });
    return profile;
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  await ensureFirebaseAuth();
  if (!authInstance) {
    throw new Error('Firebase Auth is not configured yet.');
  }
  const authMod = await import('firebase/auth');
  try {
    await authMod.sendPasswordResetEmail(authInstance, email.trim());
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signOutAccount(): Promise<void> {
  if (!authInstance) return;
  const authMod = await import('firebase/auth');
  await authMod.signOut(authInstance);
}

export function useAuth(): AuthSnapshot {
  const [snap, setSnap] = useState<AuthSnapshot>(() => currentSnapshot);

  useEffect(() => {
    listeners.add(setSnap);
    setSnap(currentSnapshot);
    void ensureFirebaseAuth();
    return () => {
      listeners.delete(setSnap);
    };
  }, []);

  return snap;
}
