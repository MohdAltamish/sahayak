import type { ExpoSpeechRecognitionErrorEvent } from 'expo-speech-recognition';
import { VOICE_SPEECH_LOCALE, type VoiceLang } from '../voice/langs';

export type LocalePick = {
  locale: string;
  installedOffline: boolean;
};

/**
 * Picks the best locale for on-device recognition.
 * Prefers exact locale match (e.g. hi-IN, en-IN) in installedLocales,
 * then falls back to same language prefix (e.g. en-US when en-IN is absent).
 */
export function pickBestSpeechLocale(
  lang: VoiceLang,
  installedLocales: string[] = [],
): LocalePick {
  const desired = VOICE_SPEECH_LOCALE[lang] ?? 'hi-IN';
  const normalized = installedLocales.map((l) => l.trim()).filter(Boolean);
  const desiredLower = desired.toLowerCase();

  const exact = normalized.find((l) => l.toLowerCase() === desiredLower);
  if (exact) return { locale: exact, installedOffline: true };

  const prefix = desiredLower.split('-')[0];
  const prefixMatch = normalized.find((l) => {
    const low = l.toLowerCase();
    return low === prefix || low.startsWith(`${prefix}-`) || low.startsWith(`${prefix}_`);
  });
  if (prefixMatch) return { locale: prefixMatch, installedOffline: true };

  return { locale: desired, installedOffline: false };
}

/**
 * Merges incoming final or interim speech segments without duplicating
 * consecutive identical final utterances.
 */
export function mergeSpeechChunk(
  committed: string,
  heard: string,
  isFinal: boolean,
): { committed: string; combined: string } {
  const cleanCommitted = committed.trim();
  const cleanHeard = heard.trim();
  if (!cleanHeard) {
    return { committed: cleanCommitted, combined: cleanCommitted };
  }

  if (isFinal) {
    if (
      cleanCommitted &&
      cleanCommitted.toLowerCase().endsWith(cleanHeard.toLowerCase())
    ) {
      return { committed: cleanCommitted, combined: cleanCommitted };
    }
    const next = cleanCommitted ? `${cleanCommitted} ${cleanHeard}` : cleanHeard;
    return { committed: next, combined: next };
  }

  const combined = cleanCommitted ? `${cleanCommitted} ${cleanHeard}` : cleanHeard;
  return { committed: cleanCommitted, combined };
}

export function mapSpeechError(ev: Pick<ExpoSpeechRecognitionErrorEvent, 'error' | 'message'>): string {
  switch (ev.error) {
    case 'network':
      return 'Offline voice pack for this language is not installed yet. Download it in Settings → Voice when online, or type below.';
    case 'language-not-supported':
      return 'Offline voice model for this language is not installed on this phone. Tap Download offline voice in Settings, or type below.';
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone or Android speech service permission is disabled on this device.';
    case 'no-speech':
    case 'speech-timeout':
      return 'No speech was heard. Tap the mic and speak clearly, or type below.';
    case 'audio-capture':
      return 'Could not capture audio from the microphone.';
    case 'busy':
      return 'Microphone recognizer was busy. Wait a second and tap the mic again.';
    default:
      return ev.message || 'Speech recognition failed. Type below or tap a sample.';
  }
}
