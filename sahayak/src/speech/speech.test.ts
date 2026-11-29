import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { computeMeanConfidence, mapRecognitionError, WebSpeechInput } from './WebSpeechInput';
import { createTypedResult } from './TypedInput';
import { pickBestVoice, speak } from './SpeechOutput';

describe('WebSpeechInput helpers', () => {
  it('treats confidence 0 as unknown (null), not low', () => {
    expect(computeMeanConfidence([{ transcript: 'Sunita Devi', confidence: 0, isFinal: true }])).toBeNull();
    expect(computeMeanConfidence([{ transcript: 'test', confidence: 0, isFinal: false }])).toBeNull();
  });

  it('computes mean of final results with confidence > 0', () => {
    const score = computeMeanConfidence([
      { transcript: 'Sunita', confidence: 0.8, isFinal: true },
      { transcript: 'Devi', confidence: 0, isFinal: true },
      { transcript: 'BP 150', confidence: 0.6, isFinal: true },
      { transcript: 'interim', confidence: 0.2, isFinal: false },
    ]);
    expect(score).toBeCloseTo(0.7, 5);
  });

  it('maps Web Speech API errors to standard categories', () => {
    expect(mapRecognitionError('not-allowed')).toBe('denied');
    expect(mapRecognitionError('service-not-allowed')).toBe('denied');
    expect(mapRecognitionError('network')).toBe('network');
    expect(mapRecognitionError('language-not-supported')).toBe('language');
    expect(mapRecognitionError('audio-capture')).toBe('other');
  });
});

describe('TypedInput', () => {
  it('returns text with default or simulated confidence', () => {
    expect(createTypedResult('  Sunita Devi  ')).toEqual({
      text: 'Sunita Devi',
      confidence: 1,
      rawConfidence: 1,
    });
    expect(createTypedResult('hmm uh', 0.2)).toEqual({
      text: 'hmm uh',
      confidence: 0.2,
      rawConfidence: 0.2,
    });
  });
});

describe('SpeechOutput voice picking', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('prefers exact xx-IN voice over generic language prefix', () => {
    const voices = [
      { lang: 'hi', name: 'Generic Hindi' },
      { lang: 'hi-IN', name: 'Google हिन्दी' },
      { lang: 'en-US', name: 'US English' },
    ] as unknown as SpeechSynthesisVoice[];

    expect(pickBestVoice(voices, 'hi-IN')?.name).toBe('Google हिन्दी');
  });

  it('falls back to same language prefix when exact locale missing', () => {
    const voices = [
      { lang: 'mr', name: 'Marathi Basic' },
      { lang: 'en-IN', name: 'English India' },
    ] as unknown as SpeechSynthesisVoice[];

    expect(pickBestVoice(voices, 'mr-IN')?.name).toBe('Marathi Basic');
  });

  it('returns null when no voice matches the language', () => {
    const voices = [{ lang: 'en-US', name: 'US English' }] as unknown as SpeechSynthesisVoice[];
    expect(pickBestVoice(voices, 'ta-IN')).toBeNull();
  });

  it('calls onNoVoice and resolves when speechSynthesis is unavailable', async () => {
    const onNoVoice = vi.fn();
    const res = await speak('बोलिए।', 'hi', { onNoVoice });
    expect(res.spoken).toBe(false);
    expect(onNoVoice).toHaveBeenCalledWith('बोलिए।');
  });
});

describe('WebSpeechInput 2-second silence rule', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    delete (globalThis as any).window;
  });

  it('finishes 2000ms after the last speech result', async () => {
    let instance: any = null;
    class FakeRecognition {
      continuous = true;
      interimResults = true;
      lang = '';
      maxAlternatives = 1;
      onresult: ((e: any) => void) | null = null;
      onerror: ((e: any) => void) | null = null;
      onend: (() => void) | null = null;
      constructor() {
        instance = this;
      }
      start() {}
      stop() {
        this.onend?.();
      }
      abort() {}
    }

    (globalThis as any).window = { SpeechRecognition: FakeRecognition };

    const input = new WebSpeechInput();
    const interimSeen: string[] = [];
    const p = input.listen('hi', { onInterim: (t) => interimSeen.push(t) });

    instance.onresult({
      results: [{ isFinal: true, 0: { transcript: 'Sunita Devi BP 150 by 100', confidence: 0.9 } }],
    });
    expect(interimSeen).toEqual(['Sunita Devi BP 150 by 100']);

    vi.advanceTimersByTime(1999);
    let settled = false;
    void p.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);

    vi.advanceTimersByTime(1);
    const result = await p;
    expect(result.text).toBe('Sunita Devi BP 150 by 100');
    expect(result.confidence).toBeCloseTo(0.9, 5);
  });
});
