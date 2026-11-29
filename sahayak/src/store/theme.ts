import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'sahayak_theme';
const THEME_EVENT = 'sahayak-theme-changed';
const META_COLORS: Record<ResolvedTheme, string> = {
  light: '#F6F4F0',
  dark: '#1B1C1A',
};

export function getThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage errors in restricted / test contexts
  }
  return 'system';
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(
  mode: ThemeMode,
  systemPrefersDark: boolean = getSystemPrefersDark(),
): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') return mode;
  return systemPrefersDark ? 'dark' : 'light';
}

export function applyTheme(mode: ThemeMode, persist: boolean = true): ResolvedTheme {
  const resolved = resolveTheme(mode);

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', META_COLORS[resolved]);
    }
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent(THEME_EVENT, { detail: { mode, resolved } }),
    );
  }

  return resolved;
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => getThemeMode());
  const [resolved, setResolved] = useState<ResolvedTheme>(() =>
    resolveTheme(getThemeMode()),
  );

  useEffect(() => {
    const sync = () => {
      const m = getThemeMode();
      setModeState(m);
      setResolved(resolveTheme(m));
    };

    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: ThemeMode; resolved?: ResolvedTheme }>).detail;
      if (detail?.mode && detail?.resolved) {
        setModeState(detail.mode);
        setResolved(detail.resolved);
      } else {
        sync();
      }
    };

    window.addEventListener(THEME_EVENT, onCustom);

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const onSystemChange = () => {
      if (getThemeMode() === 'system') {
        const next = applyTheme('system', false);
        setResolved(next);
      }
    };
    mq?.addEventListener?.('change', onSystemChange);

    return () => {
      window.removeEventListener(THEME_EVENT, onCustom);
      mq?.removeEventListener?.('change', onSystemChange);
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    const res = applyTheme(next, true);
    setModeState(next);
    setResolved(res);
  }, []);

  const toggle = useCallback(() => {
    const next: ThemeMode = resolved === 'dark' ? 'light' : 'dark';
    const res = applyTheme(next, true);
    setModeState(next);
    setResolved(res);
  }, [resolved]);

  return { mode, resolved, setMode, toggle };
}
