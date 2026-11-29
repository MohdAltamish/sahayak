import {
  getGoogleOAuthConfig,
  mapFirebaseAuthError,
  resolveNativeGoogleAuthOptions,
} from './firebaseAuth';

describe('mapFirebaseAuthError', () => {
  it('maps Google and Firebase Auth error codes to clear messages', () => {
    expect(mapFirebaseAuthError({ code: 'auth/unauthorized-domain' })).toMatch(
      /Authorized domains/,
    );
    expect(mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' })).toMatch(
      /closed before completing/,
    );
    expect(mapFirebaseAuthError({ code: 'auth/account-exists-with-different-credential' })).toMatch(
      /another sign-in method/,
    );
    expect(mapFirebaseAuthError({ code: 'auth/operation-not-allowed' })).toMatch(
      /Google sign-in/,
    );
  });
});

describe('resolveNativeGoogleAuthOptions', () => {
  it('returns an actionable message when platform client ID is missing', () => {
    const res = resolveNativeGoogleAuthOptions('android', {}, false);
    expect(res.clientId).toBeNull();
    expect(res.redirectUri).toBeNull();
    expect(res.unavailableReason).toContain('EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID');
  });

  it('uses package scheme redirect on standalone Android', () => {
    const res = resolveNativeGoogleAuthOptions(
      'android',
      { androidClientId: '12345-android.apps.googleusercontent.com' },
      false,
    );
    expect(res).toEqual({
      clientId: '12345-android.apps.googleusercontent.com',
      redirectUri: 'org.sahayak.asha:/oauthredirect',
      unavailableReason: null,
    });
  });

  it('uses reversed Google client ID redirect on standalone iOS', () => {
    const res = resolveNativeGoogleAuthOptions(
      'ios',
      { iosClientId: '12345-ios.apps.googleusercontent.com' },
      false,
    );
    expect(res).toEqual({
      clientId: '12345-ios.apps.googleusercontent.com',
      redirectUri: 'com.googleusercontent.apps.12345-ios:/oauthredirect',
      unavailableReason: null,
    });
  });

  it('flags Expo Go limitation unless a custom redirectUri override is provided', () => {
    const blocked = resolveNativeGoogleAuthOptions(
      'android',
      { androidClientId: '12345-android.apps.googleusercontent.com' },
      true,
    );
    expect(blocked.redirectUri).toBeNull();
    expect(blocked.unavailableReason).toContain('Expo Go');

    const overridden = resolveNativeGoogleAuthOptions(
      'android',
      {
        androidClientId: '12345-android.apps.googleusercontent.com',
        redirectUri: 'https://sahayak-apx.vercel.app/oauthredirect',
      },
      true,
    );
    expect(overridden).toEqual({
      clientId: '12345-android.apps.googleusercontent.com',
      redirectUri: 'https://sahayak-apx.vercel.app/oauthredirect',
      unavailableReason: null,
    });
  });
});

describe('getGoogleOAuthConfig', () => {
  const OLD_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...OLD_ENV };
  });

  it('reads trimmed EXPO_PUBLIC_GOOGLE_* env vars', () => {
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID = '  android-id  ';
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = ' ios-id ';
    expect(getGoogleOAuthConfig()).toEqual(
      expect.objectContaining({
        androidClientId: 'android-id',
        iosClientId: 'ios-id',
      }),
    );
  });
});

describe('Google credential sign-in', () => {
  const OLD_ENV = { ...process.env };

  beforeEach(() => {
    jest.resetModules();
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-key';
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'sahayak-test.firebaseapp.com';
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'sahayak-test';
  });

  afterEach(() => {
    process.env = { ...OLD_ENV };
    jest.dontMock('@firebase/app');
    jest.dontMock('@firebase/auth');
  });

  it('exchanges an ID token via GoogleAuthProvider.credential and signInWithCredential', async () => {
    const mockCredObj = { providerId: 'google.com' };
    const signInWithCredential = jest.fn(async () => ({ user: {} }));
    const signInWithPopup = jest.fn(async () => ({ user: {} }));
    const credential = jest.fn(() => mockCredObj);
    const setCustomParameters = jest.fn();

    jest.doMock('@firebase/app', () => ({
      getApps: () => [],
      getApp: jest.fn(),
      initializeApp: jest.fn(() => ({})),
    }));
    jest.doMock('@firebase/auth', () => ({
      getAuth: jest.fn(() => ({})),
      initializeAuth: jest.fn(() => ({})),
      onAuthStateChanged: jest.fn(() => () => {}),
      signInWithEmailAndPassword: jest.fn(),
      createUserWithEmailAndPassword: jest.fn(),
      sendPasswordResetEmail: jest.fn(),
      signOut: jest.fn(),
      updateProfile: jest.fn(),
      signInWithCredential,
      signInWithPopup,
      signInWithRedirect: jest.fn(),
      GoogleAuthProvider: Object.assign(
        jest.fn(() => ({ setCustomParameters })),
        { credential },
      ),
    }));

    const mod = require('./firebaseAuth') as typeof import('./firebaseAuth');
    await mod.signInWithGoogleIdToken('mock-id-token');
    expect(credential).toHaveBeenCalledWith('mock-id-token');
    expect(signInWithCredential).toHaveBeenCalledWith(expect.anything(), mockCredObj);

    await mod.signInWithGoogleWeb();
    expect(setCustomParameters).toHaveBeenCalledWith({ prompt: 'select_account' });
    expect(signInWithPopup).toHaveBeenCalled();
  });
});
