import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createAppServer } from '../server.mjs';

const ROOT = resolve(process.cwd());

describe('POST /api/tts', () => {
  let server;
  let base;
  let tmpDist;
  let realFetch;
  let savedGemini;
  let savedGoogle;

  beforeEach(async () => {
    savedGemini = process.env.GEMINI_API_KEY;
    savedGoogle = process.env.GOOGLE_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.GEMINI_TTS_MODEL;
    delete process.env.GEMINI_TTS_VOICE;
    realFetch = globalThis.fetch;

    tmpDist = mkdtempSync(join(tmpdir(), 'sahayak-tts-dist-'));
    cpSync(join(ROOT, 'index.html'), join(tmpDist, 'index.html'));
    server = createAppServer({ distDir: tmpDist, apiDir: join(ROOT, 'api') });
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  afterEach(async () => {
    globalThis.fetch = realFetch;
    if (savedGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = savedGemini;
    if (savedGoogle === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = savedGoogle;
    await new Promise((resolveClose) => server.close(resolveClose));
    rmSync(tmpDist, { recursive: true, force: true });
  });

  async function post(body) {
    return realFetch(`${base}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  it('uses keyless fallback MP3 when no Gemini key is configured', async () => {
    const mp3 = Buffer.from([0x49, 0x44, 0x33, 0x03]);
    let seenUrl = '';
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('translate.google.com/translate_tts')) {
        seenUrl = String(url);
        return new Response(mp3, { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
      }
      return realFetch(url, init);
    };

    const res = await post({ text: 'नमस्कार', lang: 'mr' });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/mpeg');
    expect(seenUrl).toContain('tl=mr');
    expect(Buffer.from(await res.arrayBuffer())).toEqual(mp3);
  });

  it('returns WAV audio and asks Gemini for the selected language text', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const audio = Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from('WAVEfmt '),
      Buffer.alloc(28),
    ]);
    let upstream;
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        upstream = { url: String(url), init };
        return new Response(
          JSON.stringify({
            steps: [
              {
                type: 'model_output',
                content: [
                  { type: 'audio', data: audio.toString('base64'), mime_type: 'audio/wav' },
                ],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return realFetch(url, init);
    };

    const res = await post({ text: 'नमस्कार, मी सहायक आहे.', lang: 'mr' });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 4).toString('ascii')).toBe('RIFF');

    expect(upstream).toBeTruthy();
    expect(upstream.url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    expect(upstream.init.headers['x-goog-api-key']).toBe('test-key');
    const sent = JSON.parse(upstream.init.body);
    expect(sent.model).toBe('gemini-3.8-flash-tts');
    expect(sent.input[0].content[0].text).toBe('नमस्कार, मी सहायक आहे.');
    expect(sent.response_format).toEqual({ type: 'audio' });
    expect(sent.generation_config.speech_config[0].voice).toBe('Kore');
  });

  it('accepts GOOGLE_API_KEY as an alias for local and hosted setups', async () => {
    process.env.GOOGLE_API_KEY = 'alias-key';
    let keyHeader = '';
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        keyHeader = init.headers['x-goog-api-key'];
        return new Response(
          JSON.stringify({
            steps: [
              {
                type: 'model_output',
                content: [{ type: 'audio', data: Buffer.from('RIFFdata').toString('base64') }],
              },
            ],
          }),
          { status: 200 },
        );
      }
      return realFetch(url, init);
    };

    const res = await post({ text: 'नमस्कार', lang: 'mr' });
    expect(res.status).toBe(200);
    expect(keyHeader).toBe('alias-key');
  });

  it('rejects empty text and unsupported languages', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const empty = await post({ text: '   ', lang: 'mr' });
    expect(empty.status).toBe(400);
    const badLang = await post({ text: 'hello', lang: 'fr' });
    expect(badLang.status).toBe(400);
  });

  it('reports an upstream failure without exposing the key', async () => {
    process.env.GEMINI_API_KEY = 'secret-test-key';
    globalThis.fetch = async (url) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        return new Response('quota exceeded', { status: 429 });
      }
      if (String(url).includes('translate.google.com/translate_tts')) {
        return new Response('unavailable', { status: 503 });
      }
      return realFetch(url);
    };

    const res = await post({ text: 'नमस्कार', lang: 'mr' });
    expect(res.status).toBe(502);
    const data = await res.json();
    expect(data.error).toContain('429');
    expect(data.error).not.toContain('secret-test-key');
  });
});
