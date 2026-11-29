// Browser-bundled local knowledge Q&A backed directly by src/knowledge/*.md.
// Runs 100% locally in the PWA when offline or if /api/ask or the LLM fails.

import { answerLocallyFromDocs, type KnowledgeAnswer, type KnowledgeDoc } from './engine.js';
import type { AskVisitContext } from '../ai/client';
import type { AppLanguage } from '../i18n';
import type { VoiceLang } from '../voice/langs';

const RAW_MD_MODULES = import.meta.glob('./*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

let cachedBrowserDocs: KnowledgeDoc[] | null = null;

export function getBundledKnowledgeDocs(): KnowledgeDoc[] {
  if (cachedBrowserDocs) return cachedBrowserDocs;
  cachedBrowserDocs = Object.entries(RAW_MD_MODULES)
    .map(([path, text]) => ({
      source: path.split('/').pop() || path,
      text: String(text || ''),
    }))
    .filter((doc) => doc.source.endsWith('.md') && doc.text.length > 0)
    .sort((a, b) => a.source.localeCompare(b.source));
  return cachedBrowserDocs;
}

export function answerFromLocalKnowledge(params: {
  question: string;
  language: AppLanguage | VoiceLang;
  speed?: 'general' | 'fast';
  visitContext?: AskVisitContext;
}): KnowledgeAnswer {
  return answerLocallyFromDocs({
    question: params.question,
    language: params.language,
    speed: params.speed ?? 'general',
    visitContext: params.visitContext,
    docs: getBundledKnowledgeDocs(),
  });
}
