import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { getApiBaseUrl } from '../store/apiConfig';
import { getVoicePrefs } from '../store/preferences';
import { VOICE_SPEECH_LOCALE, type VoiceLang } from '../voice/langs';

export type SpeakOptions = {
  rate?: number;
  pitch?: number;
  onNoVoice?: (message: string) => void;
};

let activeWebAudio: HTMLAudioElement | null = null;
let activeWebUrl: string | null = null;

function stopWebAudio(): void {
  if (activeWebAudio) {
    try {
      activeWebAudio.pause();
      activeWebAudio.src = '';
    } catch {
      /* ignore */
    }
    activeWebAudio = null;
  }
  if (activeWebUrl) {
    try {
      URL.revokeObjectURL(activeWebUrl);
    } catch {
      /* ignore */
    }
    activeWebUrl = null;
  }
}

function hasLocalWebVoice(locale: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  if (!voices.length) return false;
  const target = locale.toLowerCase();
  const prefix = target.split('-')[0];
  return voices.some((v) => {
    const l = v.lang.toLowerCase();
    return l === target || l === prefix || l.startsWith(`${prefix}-`);
  });
}

async function speakWebCloud(
  clean: string,
  lang: VoiceLang,
  rate: number,
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined' || typeof fetch !== 'function') {
    return false;
  }
  try {
    const base = await getApiBaseUrl();
    const res = await fetch(`${base}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, lang }),
    });
    if (!res.ok) return false;
    const blob = await res.blob();
    if (!blob || !blob.size) return false;

    const url = URL.createObjectURL(blob);
    activeWebUrl = url;
    const audio = new Audio(url);
    audio.playbackRate = Math.min(1.5, Math.max(0.5, rate));
    activeWebAudio = audio;

    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        stopWebAudio();
        resolve(ok);
      };
      audio.onended = () => done(true);
      audio.onerror = () => done(false);
      void audio.play().catch(() => done(false));
    });
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  stopWebAudio();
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
  const locale = VOICE_SPEECH_LOCALE[lang] ?? 'en-IN';
  const rate = options.rate ?? getVoicePrefs().rate;

  if (Platform.OS === 'web' && !hasLocalWebVoice(locale)) {
    const ok = await speakWebCloud(clean, lang, rate);
    if (ok) return;
  }

  return new Promise((resolve) => {
    try {
      Speech.speak(clean, {
        language: locale,
        rate,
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
