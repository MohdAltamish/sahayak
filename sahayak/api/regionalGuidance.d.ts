export function getRegionalOfflineGuidance(
  question: string,
  language: string,
): { answer: string; sources: string[] } | null;

export function formatVisitSummaryGuidance(
  visitContext: { todayCount?: number; flaggedCount?: number; flaggedSummaries?: string[] } | undefined,
  language: string,
): string;
