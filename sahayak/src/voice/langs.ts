// Voice languages are separate from UI i18n AppLanguage so Marathi and Tamil
// voice flows work without requiring full 218-key JSON UI translations.

import type { AppLanguage } from '../i18n';

export type VoiceLang = 'hi' | 'mr' | 'ta' | 'te' | 'en';

export const PRIMARY_VOICE_LANGS: { code: VoiceLang; native: string; label: string }[] = [
  { code: 'hi', native: 'हिंदी', label: 'Hindi' },
  { code: 'mr', native: 'मराठी', label: 'Marathi' },
  { code: 'ta', native: 'தமிழ்', label: 'Tamil' },
];

export const ALL_VOICE_LANGS: { code: VoiceLang; native: string; label: string }[] = [
  ...PRIMARY_VOICE_LANGS,
  { code: 'te', native: 'తెలుగు', label: 'Telugu' },
  { code: 'en', native: 'English', label: 'English' },
];

export const VOICE_SPEECH_LOCALE: Record<VoiceLang, string> = {
  hi: 'hi-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  en: 'en-IN',
};

export function toUiLang(v: VoiceLang): AppLanguage {
  if (v === 'mr') return 'hi';
  if (v === 'ta') return 'en';
  return v;
}

export function nextVoiceLang(current: VoiceLang): VoiceLang {
  if (current === 'hi') return 'mr';
  if (current === 'mr') return 'ta';
  return 'hi';
}
