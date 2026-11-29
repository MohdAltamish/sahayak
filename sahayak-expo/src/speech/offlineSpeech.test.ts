import { mapSpeechError, mergeSpeechChunk, pickBestSpeechLocale } from './offlineSpeech';

describe('pickBestSpeechLocale', () => {
  it('prefers exact locale match when installed offline', () => {
    expect(pickBestSpeechLocale('hi', ['en-US', 'hi-IN'])).toEqual({
      locale: 'hi-IN',
      installedOffline: true,
    });
  });

  it('falls back to matching language prefix when exact region differs (e.g. en-US for en-IN)', () => {
    expect(pickBestSpeechLocale('en', ['en-US', 'hi-IN'])).toEqual({
      locale: 'en-US',
      installedOffline: true,
    });
  });

  it('returns desired locale with installedOffline=false when not installed', () => {
    expect(pickBestSpeechLocale('mr', ['en-US', 'hi-IN'])).toEqual({
      locale: 'mr-IN',
      installedOffline: false,
    });
  });
});

describe('mergeSpeechChunk', () => {
  it('combines interim chunks onto committed text without mutating committed', () => {
    expect(mergeSpeechChunk('Sunita Devi', 'aath mahine', false)).toEqual({
      committed: 'Sunita Devi',
      combined: 'Sunita Devi aath mahine',
    });
  });

  it('commits final utterances and deduplicates repeated trailing final segments', () => {
    const first = mergeSpeechChunk('', 'Sunita Devi', true);
    expect(first).toEqual({ committed: 'Sunita Devi', combined: 'Sunita Devi' });

    const dup = mergeSpeechChunk(first.committed, 'sunita devi', true);
    expect(dup).toEqual({ committed: 'Sunita Devi', combined: 'Sunita Devi' });

    const second = mergeSpeechChunk(dup.committed, 'BP 150 by 100', true);
    expect(second).toEqual({
      committed: 'Sunita Devi BP 150 by 100',
      combined: 'Sunita Devi BP 150 by 100',
    });
  });
});

describe('mapSpeechError', () => {
  it('returns actionable guidance for missing offline language pack and network errors', () => {
    expect(mapSpeechError({ error: 'network', message: '' })).toContain('Settings');
    expect(mapSpeechError({ error: 'language-not-supported', message: '' })).toContain('Download offline voice');
    expect(mapSpeechError({ error: 'busy', message: '' })).toContain('busy');
  });
});
