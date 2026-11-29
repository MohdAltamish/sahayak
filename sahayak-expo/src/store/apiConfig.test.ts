import AsyncStorage from '@react-native-async-storage/async-storage';

describe('normalizeApiUrl', () => {
  const { normalizeApiUrl } = jest.requireActual('./apiConfig') as typeof import('./apiConfig');

  it('adds http:// and strips trailing slashes and /api', () => {
    expect(normalizeApiUrl(' 192.168.1.20:3000/ ')).toEqual({ ok: true, url: 'http://192.168.1.20:3000' });
    expect(normalizeApiUrl('https://sahayak.example.com/api/')).toEqual({
      ok: true,
      url: 'https://sahayak.example.com',
    });
  });

  it('rejects empty, non-http and malformed input', () => {
    expect(normalizeApiUrl('').ok).toBe(false);
    expect(normalizeApiUrl('ftp://host').ok).toBe(false);
    expect(normalizeApiUrl('http://bad host').ok).toBe(false);
  });
});

describe('getApiBaseUrl fallback order', () => {
  const OLD_ENV = process.env.EXPO_PUBLIC_SAHAYAK_API_URL;

  beforeEach(async () => {
    jest.resetModules();
    await AsyncStorage.clear();
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_SAHAYAK_API_URL = OLD_ENV;
  });

  it('uses localhost when nothing is configured', async () => {
    delete process.env.EXPO_PUBLIC_SAHAYAK_API_URL;
    const mod = require('./apiConfig') as typeof import('./apiConfig');
    expect(await mod.getApiBaseUrl()).toBe('http://localhost:3000');
  });

  it('prefers the env var over localhost', async () => {
    process.env.EXPO_PUBLIC_SAHAYAK_API_URL = 'http://10.0.0.5:3000/';
    const mod = require('./apiConfig') as typeof import('./apiConfig');
    expect(await mod.getApiBaseUrl()).toBe('http://10.0.0.5:3000');
  });

  it('prefers the saved Settings URL, and reset goes back to the env var', async () => {
    process.env.EXPO_PUBLIC_SAHAYAK_API_URL = 'http://10.0.0.5:3000';
    const storage = require('@react-native-async-storage/async-storage') as typeof AsyncStorage;
    await storage.setItem('sahayak_api_base_url', 'http://192.168.1.9:3000');
    const mod = require('./apiConfig') as typeof import('./apiConfig');
    expect(await mod.getApiBaseUrl()).toBe('http://192.168.1.9:3000');
    expect(await mod.hasCustomApiUrl()).toBe(true);
    expect(await mod.resetApiBaseUrl()).toBe('http://10.0.0.5:3000');
    expect(await mod.hasCustomApiUrl()).toBe(false);
  });
});
