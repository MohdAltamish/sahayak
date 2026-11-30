// GET /api/health
// Reports whether optional server-side LLM / STT keys are configured.
// Never exposes any key value.

import { isOpenRouterUrl } from '../src/ai/openAiCompat.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  // /api/tts supports Gemini TTS when configured and keyless MP3 fallback otherwise.
  const hasTts = true;
  const base = process.env.LLM_BASE_URL?.trim();
  const hasBase = Boolean(base);
  const hasKey = Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim());
  const hasModel = Boolean(process.env.LLM_MODEL && process.env.LLM_MODEL.trim());

  const hasOpenAiCompat = hasBase && hasKey && hasModel;
  const hasSttCompat = hasBase && hasKey && !isOpenRouterUrl(base);

  return res.status(200).json({
    llm: hasGemini || hasOpenAiCompat,
    stt: hasGemini || hasSttCompat,
    tts: hasTts,
  });
}
