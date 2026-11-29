import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Voice preferences set on the Settings screen.

const RATE_KEY = 'sahayak_voice_rate';
const CLOUD_KEY = 'sahayak_cloud_voice';

export const VOICE_RATE_MIN = 0.6;
export const VOICE_RATE_MAX = 1.2;
export const VOICE_RATE_DEFAULT = 0.9;

export type VoicePrefs = {
  /** Text-to-speech rate, 0.6 to 1.2. */
  rate: number;
  /** Consent to send recorded audio to the server for transcription. Off by default. */
  cloudVoice: boolean;
};

let prefs: VoicePrefs = { rate: VOICE_RATE_DEFAULT, cloudVoice: false };
let loadPromise: Promise<VoicePrefs> | null = null;
const listeners = new Set<(p: VoicePrefs) => void>();

export function clampRate(value: number): number {
  if (!Number.isFinite(value)) return VOICE_RATE_DEFAULT;
  const clamped = Math.min(VOICE_RATE_MAX, Math.max(VOICE_RATE_MIN, value));
  return Math.round(clamped * 20) / 20; // steps of 0.05
}

function emit() {
  for (const fn of listeners) fn(prefs);
}

export function loadVoicePrefs(): Promise<VoicePrefs> {
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const [rate, cloud] = await Promise.all([
          AsyncStorage.getItem(RATE_KEY),
          AsyncStorage.getItem(CLOUD_KEY),
        ]);
        prefs = {
          rate: rate != null ? clampRate(Number(rate)) : VOICE_RATE_DEFAULT,
          cloudVoice: cloud === '1',
        };
      } catch {
        // Keep defaults
      }
      emit();
      return prefs;
    })();
  }
  return loadPromise;
}

export function getVoicePrefs(): VoicePrefs {
  return prefs;
}

export async function setVoiceRate(rate: number): Promise<void> {
  prefs = { ...prefs, rate: clampRate(rate) };
  emit();
  await AsyncStorage.setItem(RATE_KEY, String(prefs.rate)).catch(() => {});
}

export async function setCloudVoice(enabled: boolean): Promise<void> {
  prefs = { ...prefs, cloudVoice: enabled };
  emit();
  await AsyncStorage.setItem(CLOUD_KEY, enabled ? '1' : '0').catch(() => {});
}

export function useVoicePrefs(): VoicePrefs {
  const [snap, setSnap] = useState<VoicePrefs>(prefs);
  useEffect(() => {
    listeners.add(setSnap);
    void loadVoicePrefs().then(setSnap);
    return () => {
      listeners.delete(setSnap);
    };
  }, []);
  return snap;
}
