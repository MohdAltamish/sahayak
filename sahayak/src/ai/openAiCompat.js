// Shared OpenAI-compatible + OpenRouter chat completions client.
// Supports automatic fallback across models (e.g. openrouter/auto -> openrouter/free)
// when a model hits rate limits (429), credit exhaustion (402), or provider errors.

export function isOpenRouterUrl(baseUrl) {
  return typeof baseUrl === 'string' && /(^|\/\/|\.)openrouter\.ai/i.test(baseUrl);
}

export function resolveCandidateModels(primaryModel, fallbackModelsEnv, baseUrl) {
  const splitList = (val) =>
    String(val || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const models = splitList(primaryModel);
  const fbRaw = String(fallbackModelsEnv || '').trim();
  if (fbRaw.toLowerCase() !== 'none') {
    for (const m of splitList(fbRaw)) {
      if (!models.includes(m)) models.push(m);
    }
    if (isOpenRouterUrl(baseUrl) && !models.includes('openrouter/free')) {
      models.push('openrouter/free');
    }
  }
  return models;
}

const RETRYABLE_STATUSES = new Set([402, 404, 408, 429]);

function shouldRetryStatus(status) {
  return RETRYABLE_STATUSES.has(status) || status >= 500;
}

export async function callOpenAiCompat({
  baseUrl,
  apiKey,
  model,
  fallbackModels,
  messages,
  temperature = 0.2,
  responseFormat,
  timeoutMs = 8500,
}) {
  const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const candidates = resolveCandidateModels(model, fallbackModels, baseUrl);
  const openRouter = isOpenRouterUrl(baseUrl);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    ...(openRouter
      ? {
          'HTTP-Referer': 'https://sahayak-apx.vercel.app',
          'X-Title': 'Sahayak',
        }
      : {}),
  };

  let lastErr = null;
  for (let i = 0; i < candidates.length; i += 1) {
    const activeModel = candidates[i];
    // Allow dropping response_format if a fallback/free model rejects structured JSON mode.
    const formatAttempts = responseFormat ? [responseFormat, undefined] : [undefined];

    for (const fmt of formatAttempts) {
      const payload = {
        model: activeModel,
        temperature,
        messages,
        ...(fmt ? { response_format: fmt } : {}),
        ...(openRouter && i === 0 && candidates.length > 1
          ? { models: candidates.slice(0, 3) }
          : {}),
      };

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          signal: ctrl.signal,
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          const content = data?.choices?.[0]?.message?.content?.trim() ?? '';
          if (content) return content;
          lastErr = new Error(`Empty LLM response from ${activeModel}`);
          break;
        }
        const errText = await res.text().catch(() => '');
        lastErr = new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 200)}`);
        // If structured output caused 400/404/422, retry same model without response_format.
        if (fmt && (res.status === 400 || res.status === 404 || res.status === 422)) {
          continue;
        }
        if (!shouldRetryStatus(res.status)) {
          throw lastErr;
        }
        break;
      } catch (err) {
        lastErr = err;
        // AbortError or transient network error -> try next candidate if any.
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw lastErr ?? new Error('LLM call failed');
}
