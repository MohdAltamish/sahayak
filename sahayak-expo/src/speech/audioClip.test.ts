import { appendTranscript, checkClipSize, MAX_AUDIO_B64, mimeFromUri } from './audioClip';
import { clampRate, VOICE_RATE_MAX, VOICE_RATE_MIN } from '../store/preferences';

describe('mimeFromUri', () => {
  it('maps recorder extensions to MIME types the server accepts', () => {
    expect(mimeFromUri('file:///cache/rec-1.m4a')).toBe('audio/mp4');
    expect(mimeFromUri('file:///cache/a.WAV?x=1')).toBe('audio/wav');
    expect(mimeFromUri('blob:abc.webm')).toBe('audio/webm');
    expect(mimeFromUri(null)).toBe('audio/mp4');
    expect(mimeFromUri('file:///noext')).toBe('audio/mp4');
  });
});

describe('checkClipSize', () => {
  it('rejects clips the server would reject', () => {
    expect(checkClipSize('a'.repeat(10))).toEqual({ ok: false, reason: 'too_short' });
    expect(checkClipSize('a'.repeat(MAX_AUDIO_B64 + 1))).toEqual({ ok: false, reason: 'too_long' });
    expect(checkClipSize('a'.repeat(5000))).toEqual({ ok: true });
  });
});

describe('appendTranscript', () => {
  it('joins with one space and ignores blanks', () => {
    expect(appendTranscript('', ' Sunita ')).toBe('Sunita');
    expect(appendTranscript('Sunita ', 'BP 150 by 100')).toBe('Sunita BP 150 by 100');
    expect(appendTranscript('Sunita', '  ')).toBe('Sunita');
  });
});

describe('clampRate', () => {
  it('keeps the voice speed between 0.6 and 1.2 in 0.05 steps', () => {
    expect(clampRate(0.1)).toBe(VOICE_RATE_MIN);
    expect(clampRate(3)).toBe(VOICE_RATE_MAX);
    expect(clampRate(0.93)).toBe(0.95);
    expect(clampRate(Number.NaN)).toBe(0.9);
  });
});
