import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from '@firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type Persistence,
  type User,
} from '@firebase/auth';
import * as FirebaseAuthRn from '@firebase/auth';
import { getApiBaseUrl } from './apiConfig';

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
    return 'This domain is not authorized in Firebase. Add it under Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return 'Google sign-in was closed before completing.';
  }
  if (code.includes('account-exists-with-different-credential')) {
    return 'An account already exists with this email using another sign-in method.';
  }
  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found')
  ) {
    return 'Incorrect email or password.';
  }
  if (code.includes('invalid-email')) return 'Please enter a valid email address.';
  if (code.includes('email-already-in-use')) {
    return 'An account with this email already exists. Use Sign in instead.';
  }
  if (code.includes('weak-password')) return 'Password should be at least 6 characters.';
  if (code.includes('network-request-failed')) {
    return 'No internet connection. Local Sahayak features still work offline.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Enable Email/Password and Google sign-in in Firebase Console -> Authentication -> Sign-in method.';
  }
  return raw;
}

export const GOOGLE_OAUTH_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
  userInfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
} as const;

export type GoogleOAuthConfig = {
  androidClientId?: string;
  iosClientId?: string;
  webClientId?: string;
  clientId?: string;
  redirectUri?: string;
};

export function getGoogleOAuthConfig(): GoogleOAuthConfig {
  const trim = (v: string | undefined) => (v ? v.trim() : '');
  const androidClientId = trim(process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID);
  const iosClientId = trim(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);
  const webClientId = trim(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);
  const clientId = trim(process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID);
  const redirectUri = trim(process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI);
  return {
    ...(androidClientId ? { androidClientId } : {}),
    ...(iosClientId ? { iosClientId } : {}),
    ...(webClientId ? { webClientId } : {}),
    ...(clientId ? { clientId } : {}),
    ...(redirectUri ? { redirectUri } : {}),
  };
}

export function resolveNativeGoogleAuthOptions(
  platformOs: string,
  config: GoogleOAuthConfig,
  isExpoGo: boolean,
): {
  clientId: string | null;
  redirectUri: string | null;
  unavailableReason: string | null;
} {
  const clientId =
    platformOs === 'ios'
      ? (config.iosClientId ?? config.clientId ?? null)
      : platformOs === 'android'
        ? (config.androidClientId ?? config.clientId ?? null)
        : (config.webClientId ?? config.clientId ?? null);

  if (!clientId) {
    const envVar =
      platformOs === 'ios'
        ? 'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'
        : 'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID';
    return {
      clientId: null,
      redirectUri: null,
      unavailableReason: `Add ${envVar} to sahayak-expo/.env.local (and use a dev/EAS build) to enable Google Sign-In on ${platformOs === 'ios' ? 'iOS' : 'Android'}. Email sign-in works right away.`,
    };
  }

  if (config.redirectUri) {
    return { clientId, redirectUri: config.redirectUri, unavailableReason: null };
  }

  if (isExpoGo) {
    return {
      clientId,
      redirectUri: null,
      unavailableReason:
        'Google blocks Expo Go (exp://) redirect URIs. Use Email sign-in in Expo Go, open Sahayak Web (http://localhost:8081), or install the EAS preview APK.',
    };
  }

  if (platformOs === 'ios') {
    const suffix = '.apps.googleusercontent.com';
    const redirectUri = clientId.endsWith(suffix)
      ? `com.googleusercontent.apps.${clientId.slice(0, -suffix.length)}:/oauthredirect`
      : 'sahayak://oauthredirect';
    return { clientId, redirectUri, unavailableReason: null };
  }

  return {
    clientId,
    redirectUri: 'org.sahayak.asha:/oauthredirect',
    unavailableReason: null,
  };
}

function readValidConfig(raw: unknown): FirebaseWebConfig | null {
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

function readEnvConfig(): FirebaseWebConfig | null {
  return readValidConfig({
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  });
}

async function fetchServerConfig(): Promise<FirebaseWebConfig | null> {
  try {
    const base = await getApiBaseUrl();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${base}/api/auth-config`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.configured) return null;
    return readValidConfig(data.config);
  } catch {
    return null;
  }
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

function startAuthWithConfig(cfg: FirebaseWebConfig) {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(cfg);
  }
  if (!authInstance) {
    const getPersistence = (
      FirebaseAuthRn as unknown as {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
      }
    ).getReactNativePersistence;

    try {
      authInstance =
        typeof getPersistence === 'function'
          ? initializeAuth(appInstance, { persistence: getPersistence(AsyncStorage) })
          : getAuth(appInstance);
    } catch {
      authInstance = getAuth(appInstance);
    }
  }

  unsubscribeAuth?.();
  unsubscribeAuth = onAuthStateChanged(authInstance, (user) => {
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
        error: null,
      });
    }
  });
}

export async function ensureAuthInitialized(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const cfg = readEnvConfig() ?? (await fetchServerConfig());
    if (!cfg) {
      emit({ status: 'unconfigured', configured: false, user: null, error: null });
      return;
    }
    try {
      startAuthWithConfig(cfg);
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

export async function signInWithGoogleWeb(): Promise<void> {
  await ensureAuthInitialized();
  if (!authInstance) {
    throw new Error('Firebase is not configured. Check EXPO_PUBLIC_FIREBASE_* or Sahayak server.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(authInstance, provider);
  } catch (err) {
    const code = String((err as { code?: string })?.code || '');
    if (
      code.includes('popup-blocked') ||
      code.includes('operation-not-supported-in-this-environment')
    ) {
      await signInWithRedirect(authInstance, provider);
      return;
    }
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signInWithGoogleIdToken(idToken: string): Promise<void> {
  await ensureAuthInitialized();
  if (!authInstance) {
    throw new Error('Firebase is not configured. Check EXPO_PUBLIC_FIREBASE_* or Sahayak server.');
  }
  if (!idToken.trim()) {
    throw new Error('Google Sign-In did not return an ID token.');
  }
  try {
    const credential = GoogleAuthProvider.credential(idToken);
    await signInWithCredential(authInstance, credential);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await ensureAuthInitialized();
  if (!authInstance) {
    throw new Error('Firebase is not configured. Check EXPO_PUBLIC_FIREBASE_* or Sahayak server.');
  }
  try {
    await signInWithEmailAndPassword(authInstance, email.trim(), password);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<void> {
  await ensureAuthInitialized();
  if (!authInstance) {
    throw new Error('Firebase is not configured. Check EXPO_PUBLIC_FIREBASE_* or Sahayak server.');
  }
  try {
    const cred = await createUserWithEmailAndPassword(authInstance, email.trim(), password);
    const trimmed = displayName?.trim();
    if (trimmed) {
      await updateProfile(cred.user, { displayName: trimmed });
      emit({ user: toUserProfile(cred.user) });
    }
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  await ensureAuthInitialized();
  if (!authInstance) throw new Error('Firebase is not configured.');
  try {
    await sendPasswordResetEmail(authInstance, email.trim());
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function signOutAccount(): Promise<void> {
  if (!authInstance) {
    emit({ status: 'signed_out', user: null, error: null });
    return;
  }
  await signOut(authInstance);
}

export function useAuth(): AuthSnapshot {
  const [snap, setSnap] = useState<AuthSnapshot>(currentSnapshot);

  useEffect(() => {
    listeners.add(setSnap);
    setSnap(currentSnapshot);
    void ensureAuthInitialized();
    return () => {
      listeners.delete(setSnap);
    };
  }, []);

  return snap;
}
