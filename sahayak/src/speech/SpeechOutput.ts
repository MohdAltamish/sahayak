import { VOICE_SPEECH_LOCALE, type VoiceLang } from '../voice/langs';
import { speakCloud, stopCloudSpeech } from './cloudTts';

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  locale: string,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const target = locale.toLowerCase();
  const prefix = target.split('-')[0];

  const exact = voices.find((v) => v.lang.toLowerCase() === target);
  if (exact) return exact;

  const sameRegion = voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-in`));
  if (sameRegion) return sameRegion;

  const sameLang = voices.find(
    (v) => v.lang.toLowerCase() === prefix || v.lang.toLowerCase().startsWith(`${prefix}-`),
  );
  return sameLang ?? null;
}

function getVoicesWithWait(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const existing = synth.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.('voiceschanged', onChanged);
      resolve(synth.getVoices());
    };
    const onChanged = () => done();
    synth.addEventListener?.('voiceschanged', onChanged);
    setTimeout(done, 400);
  });
}

export function playFallbackTone(): void {
  try {
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = w.AudioContext || w.webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    /* ignore if audio blocked */
  }
}

export function stopSpeaking(): void {
  stopCloudSpeech();
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    /* ignore */
  }
}

export type SpeakOptions = {
  rate?: number;
  onNoVoice?: (text: string) => void;
  // Set false to force the on-device voice only (used by tests).
  allowCloud?: boolean;
};

export async function speak(
  text: string,
  lang: VoiceLang,
  opts: SpeakOptions = {},
): Promise<{ spoken: boolean }> {
  const clean = text.trim();
  if (!clean) return { spoken: false };

  // Stop any previous cloud clip so two replies never overlap.
  stopCloudSpeech();

  const allowCloud = opts.allowCloud !== false;

  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    !('SpeechSynthesisUtterance' in window)
  ) {
    if (allowCloud && (await speakCloud(clean, lang, { rate: opts.rate }))) {
      return { spoken: true };
    }
    playFallbackTone();
    opts.onNoVoice?.(clean);
    return { spoken: false };
  }

  const synth = window.speechSynthesis;
  const locale = VOICE_SPEECH_LOCALE[lang];
  const voices = await getVoicesWithWait(synth);
  // Prefer a matching local voice, but do NOT bail if none found —
  // Chrome/Android will use Google's online TTS engine for Indian languages
  // automatically when utterance.lang is set, even without a local voice pack.
  const voice = pickBestVoice(voices, locale);

  // A missing voice means the browser will often read the text with a
  // wrong-language voice. Use the server voice instead so Marathi, Tamil
  // and Telugu sound right on phones and desktops with no voice pack.
  if (!voice && allowCloud && (await speakCloud(clean, lang, { rate: opts.rate }))) {
    return { spoken: true };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (spoken: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      resolve({ spoken });
    };

    // Guard so an uncooperative browser TTS engine never locks the voice loop
    const guard = setTimeout(() => finish(true), Math.max(4000, clean.length * 140));

    try {
      synth.cancel();
      const utterance = new window.SpeechSynthesisUtterance(clean);
      utterance.lang = locale;
      // Only pin to a specific voice if we found a local match;
      // otherwise leave utterance.voice unset so the browser picks its best available
      // (including online voices on Chrome).
      if (voice) utterance.voice = voice;
      utterance.rate = opts.rate ?? 0.85;
      utterance.onend = () => finish(true);
      utterance.onerror = (event) => {
        // Chrome reports 'canceled'/'interrupted' when speech is stopped or
        // replaced on purpose (navigation, new line, repeat button). That is not
        // a missing-voice failure, so don't beep or show the fallback banner.
        if (event.error === 'canceled' || event.error === 'interrupted') {
          finish(false);
          return;
        }
        // Real error (language-not-supported, network, etc.) — notify UI.
        playFallbackTone();
        opts.onNoVoice?.(clean);
        finish(false);
      };
      synth.speak(utterance);
    } catch {
      playFallbackTone();
      opts.onNoVoice?.(clean);
      finish(false);
    }
  });
}
