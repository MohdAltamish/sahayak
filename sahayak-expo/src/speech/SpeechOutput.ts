import * as Speech from 'expo-speech';
import { getVoicePrefs } from '../store/preferences';
import { VOICE_SPEECH_LOCALE, type VoiceLang } from '../voice/langs';

export type SpeakOptions = {
  rate?: number;
  pitch?: number;
  onNoVoice?: (message: string) => void;
};

export function stopSpeaking(): void {
  try {
    void Speech.stop();
  } catch {
    // Ignore stop errors if speech engine was idle
  }
}

export async function speak(
  text: string,
  lang: VoiceLang = 'hi',
  options: SpeakOptions = {},
): Promise<void> {
  const clean = text.trim();
  if (!clean) return;

  stopSpeaking();

  return new Promise((resolve) => {
    try {
      Speech.speak(clean, {
        language: VOICE_SPEECH_LOCALE[lang] ?? 'en-IN',
        rate: options.rate ?? getVoicePrefs().rate,
        pitch: options.pitch ?? 1.0,
        onDone: () => resolve(),
        onStopped: () => resolve(),
        onError: () => {
          options.onNoVoice?.('Speech playback is unavailable for this language on this device.');
          resolve();
        },
      });
    } catch {
      options.onNoVoice?.('Speech playback is unavailable on this device.');
      resolve();
    }
  });
}
