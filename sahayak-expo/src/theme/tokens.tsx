import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark' | 'system';

export type CareClosePalette = {
  alabaster: string;
  ink: string;
  muted: string;
  sand: string;
  sky: string;
  pink: string;
  lavender: string;
  field: string;
  container: string;
  surfaceVariant: string;
  outline: string;
  outlineVariant: string;
  warnFill: string;
  watch: string;
  safe: string;
  danger: string;
  dangerInk: string;
  tertiary: string;
  hairline: string;
  white: string;
  isDark: boolean;
};

export const LIGHT_PALETTE: CareClosePalette = {
  alabaster: '#F6F4F0',
  ink: '#1D1C1B',
  muted: '#484645',
  sand: '#D8D1AF',
  sky: '#C3E4EE',
  pink: '#F6D0EF',
  lavender: '#C1C8FF',
  field: '#FEFCF8',
  container: '#F2F0EC',
  surfaceVariant: '#E4E2DE',
  outline: '#777774',
  outlineVariant: '#C8C6C3',
  warnFill: '#FBE3B8',
  watch: '#8A5300',
  safe: '#2E7D32',
  danger: '#BA1A1A',
  dangerInk: '#BA1A1A',
  tertiary: '#3C4372',
  hairline: 'rgba(29, 28, 27, 0.10)',
  white: '#FFFFFF',
  isDark: false,
};

export const DARK_PALETTE: CareClosePalette = {
  alabaster: '#1B1C1A',
  ink: '#F6F4F0',
  muted: '#C8C6C3',
  sand: '#4B472E',
  sky: '#14353C',
  pink: '#4B2643',
  lavender: '#252D5A',
  field: '#252422',
  container: '#31302F',
  surfaceVariant: '#30312E',
  outline: '#91918D',
  outlineVariant: '#474744',
  warnFill: '#4A3108',
  watch: '#F6C462',
  safe: '#66BB6A',
  danger: '#BA1A1A',
  dangerInk: '#FFB4AB',
  tertiary: '#C1C8FF',
  hairline: 'rgba(242, 240, 236, 0.12)',
  white: '#FFFFFF',
  isDark: true,
};

const STORAGE_KEY = 'sahayak_theme_mode';

type ThemeCtx = {
  mode: ThemeMode;
  resolved: 'light' | 'dark';
  palette: CareClosePalette;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeCtx>({
  mode: 'system',
  resolved: 'light',
  palette: LIGHT_PALETTE,
  setMode: () => {},
  toggle: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setModeState(stored);
      }
    });
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);

  const resolved: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const toggle = useCallback(() => {
    setMode(resolved === 'dark' ? 'light' : 'dark');
  }, [resolved, setMode]);

  const palette = resolved === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

  return (
    <ThemeContext.Provider value={{ mode, resolved, palette, setMode, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
