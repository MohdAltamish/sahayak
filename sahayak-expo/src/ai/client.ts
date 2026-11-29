import { all, getSettings, put, remove, uid, type QueueItem } from '../db';
import { offlineExtract } from '../rules/offlineExtract';
import { getApiBaseUrl } from '../store/apiConfig';
import { isDeviceOnline, refreshNetworkStatus } from '../store/syncQueue';
import type { AppLanguage } from '../i18n';
import type { VoiceLang } from '../voice/langs';
import { redact, restoreDeep, type RedactMap } from './redact';
import { normalizeExtraction, type Extraction } from './schemas';
import { answerOffline } from './offlineAsk';

export type ServerCaps = {
  llm: boolean;
  stt: boolean;
  reachable: boolean;
};

export async function getServerCaps(): Promise<ServerCaps> {
  const online = await refreshNetworkStatus();
  if (!online) return { llm: false, stt: false, reachable: false };
  try {
    const base = await getApiBaseUrl();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`${base}/api/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return { llm: false, stt: false, reachable: false };
    const data = await res.json();
    return {
      llm: Boolean(data?.llm),
      stt: Boolean(data?.stt),
      reachable: true,
    };
  } catch {
    return { llm: false, stt: false, reachable: false };
  }
}

export type ExtractInput = {
  transcript: string;
  visit_type: 'anc' | 'postnatal' | 'newborn' | 'child' | 'other';
  language: AppLanguage | VoiceLang;
  context: {
    category?: string;
    gestational_weeks?: number;
    age_days?: number;
    birth_weight_g?: number;
  };
  knownNames: string[];
  offline: boolean;
};

export type ExtractResult = {
  extraction: Extraction;
  redacted: string;
  usedFallback: boolean;
  redactionMap: RedactMap;
};

export async function extractVisit(input: ExtractInput): Promise<ExtractResult> {
  const { redacted, map } = redact(input.transcript, input.knownNames);
  const offline = input.offline || !isDeviceOnline();

  if (offline) {
    await enqueue('extract', {
      transcript: redacted,
      visit_type: input.visit_type,
      language: input.language,
      context: input.context,
    });
    return {
      extraction: offlineExtract(input.transcript, input.visit_type),
      redacted,
      usedFallback: true,
      redactionMap: map,
    };
  }

  const caps = await getServerCaps();
  if (!caps.llm) {
    return {
      extraction: offlineExtract(input.transcript, input.visit_type),
      redacted,
      usedFallback: true,
      redactionMap: map,
    };
  }

  try {
    const base = await getApiBaseUrl();
    const res = await fetch(`${base}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: redacted,
        visit_type: input.visit_type,
        language: input.language,
        context: input.context,
      }),
    });
    if (!res.ok) throw new Error(`extract HTTP ${res.status}`);
    const json = await res.json();
    if (!json?.ok) throw new Error('extract not ok');

    const parsed = normalizeExtraction(json.extraction, input.visit_type);
    const restored = restoreDeep(parsed, map);

    return {
      extraction: restored,
      redacted,
      usedFallback: false,
      redactionMap: map,
    };
  } catch {
    await enqueue('extract', {
      transcript: redacted,
      visit_type: input.visit_type,
      language: input.language,
      context: input.context,
    });
    return {
      extraction: offlineExtract(input.transcript, input.visit_type),
      redacted,
      usedFallback: true,
      redactionMap: map,
    };
  }
}

export type AskHistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

export type AskVisitContext = {
  todayCount: number;
  flaggedCount: number;
  flaggedSummaries: string[];
};

export type AskInput = {
  question: string;
  language: VoiceLang;
  speed?: 'general' | 'fast';
  history?: AskHistoryItem[];
  visitContext?: AskVisitContext;
  knownNames?: string[];
};

export type AskResult = {
  answer: string;
  sources: string[];
  refused?: boolean;
  mode?: 'llm' | 'offline' | 'refused' | 'error';
};

export async function askDidi(input: AskInput): Promise<AskResult> {
  const online = await refreshNetworkStatus();
  if (!online) {
    return answerOffline(input.question, input.language, input.visitContext, input.speed);
  }

  try {
    const base = await getApiBaseUrl();
    const knownNames = input.knownNames ?? [];
    const { redacted } = redact(input.question, knownNames);
    const sanitizedHistory = (input.history ?? []).slice(-6).map((h) => ({
      role: h.role,
      content: redact(h.content, knownNames).redacted,
    }));

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        question: redacted,
        language: input.language,
        speed: input.speed ?? 'general',
        history: sanitizedHistory,
        visitContext: input.visitContext,
      }),
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`ask HTTP ${res.status}`);
    const data = await res.json();
    const answer = String(data?.answer ?? '').trim();
    if (!answer) throw new Error('empty ask answer');
    return {
      answer,
      sources: Array.isArray(data?.sources) ? data.sources : [],
      refused: Boolean(data?.refused),
      mode: data?.mode,
    };
  } catch {
    // Seamless offline regional fallback if backend server is unreachable
    return answerOffline(input.question, input.language, input.visitContext, input.speed);
  }
}

export async function transcribeAudioClip(params: {
  audioBase64: string;
  mime: string;
  language: VoiceLang;
}): Promise<{ ok: boolean; text?: string; error?: string }> {
  const online = await refreshNetworkStatus();
  if (!online) {
    return { ok: false, error: 'Offline — audio transcription requires Sahayak server connectivity.' };
  }
  try {
    const base = await getApiBaseUrl();
    const res = await fetch(`${base}/api/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audio: params.audioBase64,
        mime: params.mime,
        language: params.language,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return { ok: false, error: String(data?.error || `HTTP ${res.status}`) };
    }
    return { ok: true, text: String(data.text || '') };
  } catch (err: any) {
    return {
      ok: false,
      error: `Cannot reach server (${String(err?.message || 'network error')}). Configure server URL in Settings or type/use a demo script.`,
    };
  }
}

async function enqueue(kind: QueueItem['kind'], payload: any): Promise<void> {
  await put('queue', {
    id: uid(),
    kind,
    payload,
    created_at: Date.now(),
  });
}

export async function queueSize(): Promise<number> {
  const items = await all<QueueItem>('queue');
  return items.length;
}

export async function drainQueue(): Promise<{ ok: number; failed: number }> {
  const online = await refreshNetworkStatus();
  if (!online) return { ok: 0, failed: 0 };

  const items = await all<QueueItem>('queue');
  const base = await getApiBaseUrl();
  let ok = 0;
  let failed = 0;

  for (const item of items) {
    try {
      const url = item.kind === 'extract' ? `${base}/api/extract` : `${base}/api/message`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (!res.ok) throw new Error('queue request failed');
      await remove('queue', item.id);
      ok += 1;
    } catch {
      failed += 1;
    }
  }
  return { ok, failed };
}

export async function aiStatus(): Promise<{ online: boolean; queued: number; language: AppLanguage }> {
  const s = await getSettings();
  const queued = await queueSize();
  return {
    online: isDeviceOnline(),
    queued,
    language: (s?.language as AppLanguage) ?? 'en',
  };
}
