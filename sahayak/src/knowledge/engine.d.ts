export type KnowledgeDoc = {
  source: string;
  text: string;
};

export type KnowledgeAnswer = {
  answer: string;
  sources: string[];
  refused?: boolean;
  mode: 'offline' | 'refused';
};

export function isRefused(question: string): boolean;
export function refusalAnswer(language: string): string;
export function isVisitSummaryQuery(question: string): boolean;
export function expandQuery(question: string): string;
export function retrieveSections(
  question: string,
  docs: KnowledgeDoc[],
  k?: number,
): Array<{ source: string; heading: string; body: string; score: number }>;
export function retrieveDocs(
  question: string,
  docs: KnowledgeDoc[],
  k?: number,
): Array<KnowledgeDoc & { score: number }>;
export function answerLocallyFromDocs(params: {
  question: string;
  language?: string;
  speed?: 'general' | 'fast';
  visitContext?: {
    todayCount?: number;
    flaggedCount?: number;
    flaggedSummaries?: string[];
  };
  docs: KnowledgeDoc[];
}): KnowledgeAnswer;
