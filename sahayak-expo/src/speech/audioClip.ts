// Pure helpers for recorded audio clips. Kept free of native imports so they can be unit tested.

const MIME_BY_EXT: Record<string, string> = {
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/mp4',
  '3gp': 'audio/3gpp',
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  caf: 'audio/x-caf',
};

/** Guess the MIME type the /api/transcribe endpoint should receive, from a file URI. */
export function mimeFromUri(uri: string | null | undefined): string {
  if (!uri) return 'audio/mp4';
  const clean = uri.split('?')[0].split('#')[0];
  const ext = clean.includes('.') ? clean.slice(clean.lastIndexOf('.') + 1).toLowerCase() : '';
  return MIME_BY_EXT[ext] ?? 'audio/mp4';
}

/** The server rejects clips under 100 base64 chars and over 4,000,000 (about 2 minutes). */
export const MIN_AUDIO_B64 = 100;
export const MAX_AUDIO_B64 = 4_000_000;

export type ClipCheck = { ok: true } | { ok: false; reason: 'too_short' | 'too_long' };

export function checkClipSize(base64: string): ClipCheck {
  if (base64.length < MIN_AUDIO_B64) return { ok: false, reason: 'too_short' };
  if (base64.length > MAX_AUDIO_B64) return { ok: false, reason: 'too_long' };
  return { ok: true };
}

/** Append newly transcribed text to whatever the ASHA already typed. */
export function appendTranscript(prev: string, next: string): string {
  const a = prev.trim();
  const b = next.trim();
  if (!a) return b;
  if (!b) return a;
  return `${a} ${b}`;
}
