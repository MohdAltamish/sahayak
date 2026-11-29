import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { computeMeanConfidence, mapRecognitionError, WebSpeechInput } from './WebSpeechInput';
import { createTypedResult } from './TypedInput';
import { pickBestVoice, speak } from './SpeechOutput';
import { resetCloudSpeech } from './cloudTts';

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
  let originalWindow: unknown;

  beforeEach(() => {
    vi.useFakeTimers();
    originalWindow = (globalThis as any).window;
  });
  afterEach(() => {
    vi.useRealTimers();
    if (originalWindow === undefined) {
      delete (globalThis as any).window;
    } else {
      (globalThis as any).window = originalWindow;
    }
  });

  type MockUtterance = {
    text: string;
    lang: string;
    voice: SpeechSynthesisVoice | null;
    rate: number;
    onend: (() => void) | null;
    onerror: ((event: { error: string }) => void) | null;
  };

  function installMockSpeech(
    voices: { lang: string; name: string }[],
    speakImpl: (utterance: MockUtterance) => void,
  ): { spoken: MockUtterance[] } {
    const spoken: MockUtterance[] = [];
    class Utterance implements MockUtterance {
      text: string;
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      rate = 1;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    const synth = {
      getVoices: () => voices,
      cancel: vi.fn(),
      speak: (utterance: MockUtterance) => {
        spoken.push(utterance);
        speakImpl(utterance);
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    (globalThis as any).window = {
      speechSynthesis: synth,
      SpeechSynthesisUtterance: Utterance,
    };
    return { spoken };
  }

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
    // No window.speechSynthesis → should trigger onNoVoice via fallback tone path
    const onNoVoice = vi.fn();
    const res = await speak('बोलिए।', 'hi', { onNoVoice, allowCloud: false });
    expect(res.spoken).toBe(false);
    expect(onNoVoice).toHaveBeenCalledWith('बोलिए।');
  });

  it('attempts speak without pinning a voice when no local voice matches (lets browser use online TTS)', async () => {
    // Simulate browser with only English voices — should NOT bail early.
    // Chrome will route Indian languages to its online TTS engine when utterance.lang is set.
    const { spoken } = installMockSpeech([{ lang: 'en-US', name: 'English US' }], (utterance) => {
      Promise.resolve().then(() => utterance.onend?.());
    });

    const onNoVoice = vi.fn();
    const res = await speak('गर्भावस्था में खतरे के संकेत।', 'hi', {
      onNoVoice,
      allowCloud: false,
    });

    expect(res.spoken).toBe(true);
    expect(spoken).toHaveLength(1);
    expect(onNoVoice).not.toHaveBeenCalled();
    // Should have set lang to hi-IN but not forced a specific voice
    expect(spoken[0].lang).toBe('hi-IN');
    expect(spoken[0].voice).toBeNull();
  });

  it('pins a matching local voice when one exists', async () => {
    const { spoken } = installMockSpeech([{ lang: 'hi-IN', name: 'Google हिन्दी' }], (utterance) => {
      Promise.resolve().then(() => utterance.onend?.());
    });

    await speak('नमस्ते', 'hi');

    expect(spoken[0].voice).toMatchObject({ lang: 'hi-IN', name: 'Google हिन्दी' });
  });

  it.each(['canceled', 'interrupted'] as const)(
    'does not report a missing voice when speech is %s on purpose',
    async (reason) => {
      installMockSpeech([{ lang: 'hi-IN', name: 'Google हिन्दी' }], (utterance) => {
        Promise.resolve().then(() => utterance.onerror?.({ error: reason }));
      });

      const onNoVoice = vi.fn();
      const res = await speak('नमस्ते', 'hi', { onNoVoice });

      expect(res.spoken).toBe(false);
      expect(onNoVoice).not.toHaveBeenCalled();
    },
  );

  it('notifies onNoVoice on a real synthesis error', async () => {
    installMockSpeech([{ lang: 'hi-IN', name: 'Google हिन्दी' }], (utterance) => {
      Promise.resolve().then(() => utterance.onerror?.({ error: 'language-not-supported' }));
    });

    const onNoVoice = vi.fn();
    const res = await speak('नमस्ते', 'hi', { onNoVoice });

    expect(res.spoken).toBe(false);
    expect(onNoVoice).toHaveBeenCalledWith('नमस्ते');
  });
});

describe('SpeechOutput cloud fallback', () => {
  let originalWindow: unknown;
  let originalFetch: typeof fetch;
  let originalAudio: unknown;
  let synthSpeak: ReturnType<typeof vi.fn>;

  type MockUtterance = {
    text: string;
    lang: string;
    voice: unknown;
    rate: number;
    onend: (() => void) | null;
    onerror: ((event: { error: string }) => void) | null;
  };

  beforeEach(() => {
    originalWindow = (globalThis as any).window;
    originalFetch = globalThis.fetch;
    originalAudio = (globalThis as any).Audio;
    resetCloudSpeech();

    synthSpeak = vi.fn((utterance: MockUtterance) => {
      Promise.resolve().then(() => utterance.onend?.());
    });
    class Utterance implements MockUtterance {
      text: string;
      lang = '';
      voice: unknown = null;
      rate = 1;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    (globalThis as any).window = {
      speechSynthesis: {
        getVoices: () => [{ lang: 'en-US', name: 'English US' }],
        cancel: vi.fn(),
        speak: synthSpeak,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      SpeechSynthesisUtterance: Utterance,
    };

    class FakeAudio {
      src: string;
      preload = '';
      playbackRate = 1;
      preservesPitch = true;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(src: string) {
        this.src = src;
      }
      play() {
        Promise.resolve().then(() => this.onended?.());
        return Promise.resolve();
      }
      pause() {
        /* no-op */
      }
    }
    (globalThis as any).Audio = FakeAudio;
  });

  afterEach(() => {
    resetCloudSpeech();
    globalThis.fetch = originalFetch;
    if (originalAudio === undefined) {
      delete (globalThis as any).Audio;
    } else {
      (globalThis as any).Audio = originalAudio;
    }
    if (originalWindow === undefined) {
      delete (globalThis as any).window;
    } else {
      (globalThis as any).window = originalWindow;
    }
  });

  it('uses the server voice when the device has no matching voice', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(new Blob([new Uint8Array([82, 73, 70, 70])], { type: 'audio/wav' }), {
          status: 200,
        }),
    );
    (globalThis as any).fetch = fetchMock;

    const res = await speak('नमस्कार, मी सहायक आहे.', 'mr');

    expect(res.spoken).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(call[0]).toBe('/api/tts');
    expect(JSON.parse(String(call[1].body))).toEqual({
      text: 'नमस्कार, मी सहायक आहे.',
      lang: 'mr',
    });
    expect(synthSpeak).not.toHaveBeenCalled();
  });

  it('falls back to the device voice when cloud speech is not configured', async () => {
    const fetchMock = vi.fn(async () => new Response('', { status: 503 }));
    (globalThis as any).fetch = fetchMock;
    const onNoVoice = vi.fn();

    const res = await speak('नमस्कार', 'mr', { onNoVoice });

    expect(res.spoken).toBe(true);
    expect(synthSpeak).toHaveBeenCalledTimes(1);
    expect(onNoVoice).not.toHaveBeenCalled();
  });

  it('does not retry cloud speech after a 503 on the same page load', async () => {
    const fetchMock = vi.fn(async () => new Response('', { status: 503 }));
    (globalThis as any).fetch = fetchMock;

    await speak('नमस्कार', 'mr');
    await speak('पुन्हा नमस्कार', 'mr');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(synthSpeak).toHaveBeenCalledTimes(2);
  });

  it('does not use cloud speech when a matching device voice exists', async () => {
    const fetchMock = vi.fn();
    (globalThis as any).fetch = fetchMock;
    (globalThis as any).window.speechSynthesis.getVoices = () => [
      { lang: 'mr-IN', name: 'Marathi' },
    ];

    await speak('नमस्कार', 'mr');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(synthSpeak).toHaveBeenCalledTimes(1);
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
