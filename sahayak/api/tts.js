// ------------------------------------------------------------------
// POST /api/tts
//
// Turns a short spoken line into audio for Hindi, Marathi, Tamil,
// Telugu, and English so "Play aloud" and Live Voice work on every
// device even when no local OS/browser voice pack is installed.
//
// Body: { text: string, lang: 'en'|'hi'|'mr'|'ta'|'te' }
// Returns: audio/wav (Gemini TTS when configured) or audio/mpeg (keyless fallback)
// ------------------------------------------------------------------

const LANG_NAMES = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  te: 'Telugu',
};

const MAX_TEXT = 1200;
const FALLBACK_CHUNK_MAX = 180;

function geminiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

function extractAudio(data) {
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (let j = step.content.length - 1; j >= 0; j--) {
      const part = step.content[j];
      if (part?.type === 'audio' && typeof part.data === 'string' && part.data) {
        return { base64: part.data, mime: part.mime_type || '' };
      }
      if (typeof part?.inlineData?.data === 'string' && part.inlineData.data) {
        return { base64: part.inlineData.data, mime: part.inlineData.mimeType || '' };
      }
    }
  }
  if (typeof data?.output_audio?.data === 'string' && data.output_audio.data) {
    return { base64: data.output_audio.data, mime: data.output_audio.mime_type || '' };
  }
  return null;
}

// Gemini returns a complete WAV for unary requests. If a model ever
// returns headerless PCM, wrap it so every browser can play it.
function toWav(buf, mime) {
  if (mime.includes('wav') || buf.subarray(0, 4).toString('ascii') === 'RIFF') return buf;

  const header = Buffer.alloc(44);
  const sampleRate = 24000;
  const channels = 1;
  const bits = 16;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + buf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE((sampleRate * channels * bits) / 8, 28);
  header.writeUInt16LE((channels * bits) / 8, 32);
  header.writeUInt16LE(bits, 34);
  header.write('data', 36);
  header.writeUInt32LE(buf.length, 40);
  return Buffer.concat([header, buf]);
}

export function splitTtsChunks(text, maxLen = FALLBACK_CHUNK_MAX) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks = [];
  let rest = clean;
  while (rest.length > maxLen) {
    const slice = rest.slice(0, maxLen);
    let cut = Math.max(
      slice.lastIndexOf('।'),
      slice.lastIndexOf('.'),
      slice.lastIndexOf('!'),
      slice.lastIndexOf('?'),
    );
    if (cut < maxLen * 0.4) {
      cut = Math.max(slice.lastIndexOf(','), slice.lastIndexOf(';'), slice.lastIndexOf(' '));
    }
    if (cut <= 0) cut = maxLen;
    else cut += 1;

    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks.filter(Boolean);
}

async function synthesizeFallbackMp3(text, lang) {
  const chunks = splitTtsChunks(text);
  const buffers = [];
  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunk)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
        signal: controller.signal,
      });
      if (!upstream.ok) {
        throw new Error(`Fallback TTS HTTP ${upstream.status}`);
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (!buf.length) throw new Error('Fallback TTS returned empty audio');
      buffers.push(buf);
    } finally {
      clearTimeout(timer);
    }
  }
  return Buffer.concat(buffers);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
  }

  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const lang = LANG_NAMES[body?.lang] ? body.lang : '';
  if (!text) return res.status(400).json({ ok: false, error: 'No text received' });
  if (text.length > MAX_TEXT) {
    return res.status(413).json({ ok: false, error: 'Text is too long for one spoken line.' });
  }
  if (!lang) return res.status(400).json({ ok: false, error: 'Unsupported language' });

  const key = geminiKey();
  let geminiError = null;

  if (key) {
    const model = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
    const voice = process.env.GEMINI_TTS_VOICE || 'Kore';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'x-goog-api-key': key,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          input: [
            {
              type: 'user_input',
              content: [
                {
                  type: 'text',
                  text,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: 'clear, warm and reassuring, natural pace',
                    },
                  ],
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: { speech_config: [{ voice }] },
        }),
      });

      if (!upstream.ok) {
        const detail = await upstream.text().catch(() => '');
        geminiError = `Speech provider HTTP ${upstream.status}: ${detail.slice(0, 240)}`;
      } else {
        const data = await upstream.json();
        const audio = extractAudio(data);
        if (!audio) {
          geminiError = 'Speech provider returned no audio';
        } else {
          const buf = Buffer.from(audio.base64, 'base64');
          if (!buf.length) {
            geminiError = 'Speech provider returned empty audio';
          } else {
            res.status(200);
            res.setHeader('Content-Type', 'audio/wav');
            // Spoken lines can contain a patient's name, so do not store them
            // in a shared cache.
            res.setHeader('Cache-Control', 'no-store');
            return res.send(toWav(buf, audio.mime));
          }
        }
      }
    } catch (err) {
      geminiError = err?.name === 'AbortError' ? 'Speech provider timed out' : String(err?.message || err);
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    const mp3 = await synthesizeFallbackMp3(text, lang);
    res.status(200);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(mp3);
  } catch (fallbackErr) {
    const message = geminiError || String(fallbackErr?.message || fallbackErr);
    return res.status(502).json({ ok: false, error: message });
  }
}
