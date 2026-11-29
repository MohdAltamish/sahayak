import { describe, it, expect, afterEach } from 'vitest';
import http from 'node:http';
import { mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createAppServer } from '../server.mjs';

const ROOT = resolve(process.cwd());
const cleanups = [];
const savedEnv = {
  LLM_BASE_URL: process.env.LLM_BASE_URL,
  LLM_API_KEY: process.env.LLM_API_KEY,
  LLM_MODEL: process.env.LLM_MODEL,
  LLM_FALLBACK_MODELS: process.env.LLM_FALLBACK_MODELS,
};

afterEach(async () => {
  process.env.GEMINI_API_KEY = undefined;
  delete process.env.GEMINI_API_KEY;
  process.env.LLM_BASE_URL = savedEnv.LLM_BASE_URL;
  process.env.LLM_API_KEY = savedEnv.LLM_API_KEY;
  process.env.LLM_MODEL = savedEnv.LLM_MODEL;
  process.env.LLM_FALLBACK_MODELS = savedEnv.LLM_FALLBACK_MODELS;
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    await fn();
  }
});

async function startTestApp() {
  const tmpDist = mkdtempSync(join(tmpdir(), 'sahayak-ask-dist-'));
  cleanups.push(() => rmSync(tmpDist, { recursive: true, force: true }));
  cpSync(join(ROOT, 'index.html'), join(tmpDist, 'index.html'));

  const server = createAppServer({ distDir: tmpDist, apiDir: join(ROOT, 'api') });
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  cleanups.push(() => new Promise((res) => server.close(() => res())));
  const addr = server.address();
  return `http://127.0.0.1:${addr.port}`;
}

describe('/api/ask chatbot endpoint', () => {
  it('refuses dosing questions and answers pregnancy/Hindi questions in offline mode', async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.LLM_BASE_URL;
    delete process.env.LLM_API_KEY;
    delete process.env.LLM_MODEL;

    const base = await startTestApp();

    const refuseRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'How many mg of paracetamol dose should I give?', language: 'en' }),
    });
    expect(refuseRes.status).toBe(200);
    const refuseJson = await refuseRes.json();
    expect(refuseJson.refused).toBe(true);
    expect(refuseJson.mode).toBe('refused');
    expect(refuseJson.sources).toEqual([]);

    const enRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What are the danger signs in pregnancy?', language: 'en' }),
    });
    expect(enRes.status).toBe(200);
    const enJson = await enRes.json();
    expect(enJson.mode).toBe('offline');
    expect(enJson.sources).toContain('anc.md');
    expect(enJson.answer.toLowerCase()).toContain('vaginal bleeding');

    const hiRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'गर्भावस्था में खतरे के संकेत क्या हैं?', language: 'hi' }),
    });
    expect(hiRes.status).toBe(200);
    const hiJson = await hiRes.json();
    expect(hiJson.mode).toBe('offline');
    expect(hiJson.sources.length).toBeGreaterThan(0);

    // Regional offline answers in Marathi & Tamil + visit summary
    const mrRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'गरोदरपणातील धोक्याची लक्षणे कोणती?',
        language: 'mr',
      }),
    });
    expect(mrRes.status).toBe(200);
    const mrJson = await mrRes.json();
    expect(mrJson.mode).toBe('offline');
    expect(mrJson.answer).toContain('PHC');

    const taRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'आजच्या फ्लॅग केलेल्या भेटींचा सारांश आणि पुढची पायरी सांगा',
        language: 'ta',
        visitContext: { todayCount: 3, flaggedCount: 1, flaggedSummaries: ['ANC (BP 150/100)'] },
      }),
    });
    expect(taRes.status).toBe(200);
    const taJson = await taRes.json();
    expect(taJson.mode).toBe('offline');
    expect(taJson.answer).toContain('ANC (BP 150/100)');

    // Keyless /api/transcribe returns explicit 500 error cleanly
    const trRes = await fetch(`${base}/api/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: 'a'.repeat(120), mime: 'audio/webm', language: 'mr' }),
    });
    expect(trRes.status).toBe(500);
    const trJson = await trRes.json();
    expect(trJson.ok).toBe(false);
  });

  it('calls configured OpenAI-compatible LLM endpoint with chat history', async () => {
    let seenBody = null;
    const mockLlm = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      seenBody = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  'Watch for bleeding, fits, severe headache, or high BP 140/90+. If in doubt, refer to the PHC.',
              },
            },
          ],
        }),
      );
    });
    await new Promise((res) => mockLlm.listen(0, '127.0.0.1', res));
    cleanups.push(() => new Promise((res) => mockLlm.close(() => res())));
    const llmAddr = mockLlm.address();

    process.env.LLM_BASE_URL = `http://127.0.0.1:${llmAddr.port}/v1`;
    process.env.LLM_API_KEY = 'test-local-key';
    process.env.LLM_MODEL = 'test-model';

    const base = await startTestApp();
    const res = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'What if her eyes look yellow too?',
        language: 'mr',
        history: [{ role: 'user', content: 'She delivered 3 days ago' }],
      }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.mode).toBe('llm');
    expect(json.answer).toContain('refer to the PHC');
    expect(json.sources.length).toBeGreaterThan(0);
    expect(seenBody.model).toBe('test-model');
    expect(seenBody.messages.some((m) => m.content === 'She delivered 3 days ago')).toBe(true);
  });

  it('falls back to local knowledge files when the LLM API key returns an error (401/429/500)', async () => {
    const failingLlm = http.createServer((_req, res) => {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'Invalid API key' } }));
    });
    await new Promise((res) => failingLlm.listen(0, '127.0.0.1', res));
    cleanups.push(() => new Promise((res) => failingLlm.close(() => res())));
    const llmAddr = failingLlm.address();

    process.env.LLM_BASE_URL = `http://127.0.0.1:${llmAddr.port}/v1`;
    process.env.LLM_API_KEY = 'bad-expired-key';
    process.env.LLM_MODEL = 'test-model';

    const base = await startTestApp();

    const orsRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'How do I mix an ORS packet and when do I throw it away?', language: 'en' }),
    });
    expect(orsRes.status).toBe(200);
    const orsJson = await orsRes.json();
    expect(orsJson.mode).toBe('offline');
    expect(orsJson.sources).toContain('child.md');
    expect(orsJson.answer).toContain('24 hours');
    expect(orsJson.answer).toContain('refer to the PHC');

    const dogRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What is the first aid for a dog bite?', language: 'en' }),
    });
    expect(dogRes.status).toBe(200);
    const dogJson = await dogRes.json();
    expect(dogJson.mode).toBe('offline');
    expect(dogJson.sources).toContain('communicable_diseases.md');
    expect(dogJson.answer.toLowerCase()).toContain('15 minutes');

    const vaxRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'A child missed a vaccine date, should we restart from the first dose?', language: 'en' }),
    });
    expect(vaxRes.status).toBe(200);
    const vaxJson = await vaxRes.json();
    expect(vaxJson.mode).toBe('offline');
    expect(vaxJson.sources).toContain('immunisation.md');
    expect(vaxJson.answer.toLowerCase()).toContain('never restart');

    const hiAnaemiaRes = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'गर्भवती में खून की कमी और आयरन की सावधानी बताएं', language: 'hi' }),
    });
    expect(hiAnaemiaRes.status).toBe(200);
    const hiAnaemiaJson = await hiAnaemiaRes.json();
    expect(hiAnaemiaJson.mode).toBe('offline');
    expect(hiAnaemiaJson.answer).toContain('PHC');
  });

  it('switches to fallback model when primary model returns 402/429', async () => {
    const seenModels = [];
    const mockOpenRouter = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      seenModels.push(body.model);
      if (body.model === 'openrouter/auto') {
        res.writeHead(402, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'Insufficient credits' } }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          choices: [
            {
              message: {
                content: 'Refer to the PHC if there is any vaginal bleeding. If in doubt, refer to the PHC.',
              },
            },
          ],
        }),
      );
    });
    await new Promise((res) => mockOpenRouter.listen(0, '127.0.0.1', res));
    cleanups.push(() => new Promise((res) => mockOpenRouter.close(() => res())));
    const llmAddr = mockOpenRouter.address();

    process.env.LLM_BASE_URL = `http://127.0.0.1:${llmAddr.port}/v1`;
    process.env.LLM_API_KEY = 'test-or-key';
    process.env.LLM_MODEL = 'openrouter/auto';
    process.env.LLM_FALLBACK_MODELS = 'openrouter/free';

    const base = await startTestApp();
    const res = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What are danger signs?', language: 'en' }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.mode).toBe('llm');
    expect(json.answer).toContain('refer to the PHC');
    expect(seenModels).toEqual(['openrouter/auto', 'openrouter/free']);
  });
});
