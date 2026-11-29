import { VOICE_SPEECH_LOCALE, type VoiceLang } from '../voice/langs';
import type { SpeechResult } from './TypedInput';

export type SpeechErrorReason = 'denied' | 'unsupported' | 'network' | 'language' | 'other';

export type RecognitionChunk = {
  transcript: string;
  confidence: number;
  isFinal: boolean;
};

type BrowserRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

const IS_ANDROID = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
const SILENCE_MS = 2000;

export function getRecognitionCtor(): (new () => BrowserRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function mapRecognitionError(code: string): SpeechErrorReason {
  if (code === 'not-allowed' || code === 'service-not-allowed') return 'denied';
  if (code === 'network') return 'network';
  if (code === 'language-not-supported') return 'language';
  return 'other';
}

/**
 * Chrome often reports confidence = 0 meaning "unknown".
 * Treat 0 as unknown (null), and compute the mean of final chunks with confidence > 0.
 */
export function computeMeanConfidence(chunks: RecognitionChunk[]): number | null {
  const valid = chunks
    .filter((c) => c.isFinal && typeof c.confidence === 'number' && c.confidence > 0)
    .map((c) => c.confidence);
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

const joinParts = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(' ');

export type ListenCallbacks = {
  onInterim?: (text: string) => void;
  onProgress?: (finalText: string, interimText: string) => void;
};

export class WebSpeechInput {
  private activeRec: BrowserRecognition | null = null;
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private cancelled = false;
  private finishFn: (() => void) | null = null;

  static isSupported(): boolean {
    return getRecognitionCtor() !== null;
  }

  stop(): void {
    if (this.finishFn) {
      this.finishFn();
    } else {
      this.abort();
    }
  }

  abort(): void {
    this.cancelled = true;
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    try {
      this.activeRec?.abort();
    } catch {
      /* ignore */
    }
    this.activeRec = null;
  }

  listen(lang: VoiceLang, callbacks: ListenCallbacks = {}): Promise<SpeechResult> {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      return Promise.reject(Object.assign(new Error('unsupported'), { reason: 'unsupported' as SpeechErrorReason }));
    }

    this.abort();
    this.cancelled = false;

    return new Promise<SpeechResult>((resolve, reject) => {
      let committedText = '';
      let sessionFinalText = '';
      let sessionInterimText = '';
      const committedFinalChunks: RecognitionChunk[] = [];
      let sessionFinalChunks: RecognitionChunk[] = [];
      let fatalError: SpeechErrorReason | null = null;
      let finished = false;

      const clearSilence = () => {
        if (this.silenceTimer) {
          clearTimeout(this.silenceTimer);
          this.silenceTimer = null;
        }
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        clearSilence();
        this.finishFn = null;

        const allFinalChunks = [...committedFinalChunks, ...sessionFinalChunks];
        const finalText = joinParts(committedText, sessionFinalText, sessionInterimText);
        const confidence = computeMeanConfidence(allFinalChunks);
        const rawConfidence = confidence ?? 0;

        try {
          this.activeRec?.stop();
        } catch {
          /* ignore */
        }
        this.activeRec = null;

        if (this.cancelled) {
          reject(Object.assign(new Error('aborted'), { reason: 'other' as SpeechErrorReason, aborted: true }));
          return;
        }
        if (fatalError && !finalText) {
          reject(Object.assign(new Error(fatalError), { reason: fatalError }));
          return;
        }
        resolve({ text: finalText, confidence, rawConfidence });
      };

      this.finishFn = finish;

      const resetSilenceTimer = () => {
        clearSilence();
        this.silenceTimer = setTimeout(() => {
          finish();
        }, SILENCE_MS);
      };

      const startSession = () => {
        if (finished || this.cancelled) return;
        const rec = new Ctor();
        rec.lang = VOICE_SPEECH_LOCALE[lang];
        rec.interimResults = true;
        rec.continuous = !IS_ANDROID;
        rec.maxAlternatives = 1;
        sessionFinalText = '';
        sessionInterimText = '';
        sessionFinalChunks = [];

        rec.onresult = (event: any) => {
          let finals = '';
          let interim = '';
          const chunks: RecognitionChunk[] = [];
          for (let i = 0; i < event.results.length; i++) {
            const r = event.results[i];
            const alt = r[0];
            const transcript = String(alt?.transcript ?? '');
            const conf = typeof alt?.confidence === 'number' ? alt.confidence : 0;
            if (r.isFinal) {
              finals = joinParts(finals, transcript);
              chunks.push({ transcript, confidence: conf, isFinal: true });
            } else {
              interim = joinParts(interim, transcript);
            }
          }
          sessionFinalText = finals;
          sessionInterimText = interim;
          sessionFinalChunks = chunks;

          const fullFinals = joinParts(committedText, finals);
          const combined = joinParts(fullFinals, interim);
          callbacks.onInterim?.(combined);
          callbacks.onProgress?.(fullFinals, interim);
          resetSilenceTimer();
        };

        rec.onerror = (event: any) => {
          const code = String(event?.error || 'other');
          if (code === 'no-speech' || code === 'aborted') return;
          fatalError = mapRecognitionError(code);
          finish();
        };

        rec.onend = () => {
          committedText = joinParts(committedText, sessionFinalText);
          committedFinalChunks.push(...sessionFinalChunks);
          sessionFinalText = '';
          sessionInterimText = '';
          sessionFinalChunks = [];

          if (!finished && !this.cancelled && !fatalError) {
            // Restart after Chrome ends early unless silence timer already fired
            try {
              startSession();
              return;
            } catch {
              /* fall through to finish */
            }
          }
          finish();
        };

        this.activeRec = rec;
        rec.start();
      };

      try {
        startSession();
      } catch {
        fatalError = 'other';
        finish();
      }
    });
  }
}
