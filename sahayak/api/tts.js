// ------------------------------------------------------------------
// POST /api/tts
//
// Turns a short spoken line into audio with Gemini TTS. This is the
// cross-device fallback for languages a browser/phone does not have a
// voice for (for example Marathi on desktop Chrome or iPhone).
//
// Body: { text: string, lang: 'en'|'hi'|'mr'|'ta'|'te' }
// Returns: audio/wav
//
// The key stays on the server. End users do not configure anything.
// Without GEMINI_API_KEY (or GOOGLE_API_KEY) the endpoint returns 503
// and the app keeps using the voices already installed on the device.
// ------------------------------------------------------------------

const LANG_NAMES = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  te: 'Telugu',
};

const MAX_TEXT = 1200;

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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const key = geminiKey();
  if (!key) {
    return res.status(503).json({
      ok: false,
      error: 'Speech output not configured (set GEMINI_API_KEY on the server).',
    });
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
      return res.status(502).json({
        ok: false,
        error: `Speech provider HTTP ${upstream.status}: ${detail.slice(0, 240)}`,
      });
    }

    const data = await upstream.json();
    const audio = extractAudio(data);
    if (!audio) {
      return res.status(502).json({ ok: false, error: 'Speech provider returned no audio' });
    }

    const buf = Buffer.from(audio.base64, 'base64');
    if (!buf.length) {
      return res.status(502).json({ ok: false, error: 'Speech provider returned empty audio' });
    }

    res.status(200);
    res.setHeader('Content-Type', 'audio/wav');
    // Spoken lines can contain a patient's name, so do not store them
    // in a shared cache.
    res.setHeader('Cache-Control', 'no-store');
    return res.send(toWav(buf, audio.mime));
  } catch (err) {
    const message = err?.name === 'AbortError' ? 'Speech provider timed out' : String(err?.message || err);
    return res.status(502).json({ ok: false, error: message });
  } finally {
    clearTimeout(timer);
  }
}
