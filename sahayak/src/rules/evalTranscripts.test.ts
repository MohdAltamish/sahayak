import { describe, it, expect } from 'vitest';
import transcripts from '../../eval/transcripts.json';
import { offlineExtract } from './offlineExtract';
import { evaluate, keywordFallback, mergeResults } from './engine';
import type { VisitType } from '../rules/vocabulary';
import type { Lang } from './dangerSigns';

describe('eval/transcripts.json offline safety floor', () => {
  it('catches every expected alert level across all 30 benchmark transcripts', () => {
    let redTotal = 0;
    let redCaught = 0;
    let greenTotal = 0;
    let greenFalsePositives = 0;

    for (const item of transcripts) {
      const vt = item.visit_type as VisitType;
      const lang = item.lang as Lang;
      const extraction = offlineExtract(item.text, vt);
      const ruleResult = evaluate(extraction);
      const kwResult = keywordFallback(item.text, lang);

      // Preserve the exact safety-floor logic from run-eval:
      // red beats amber beats green, and keyword fallback only elevates green->amber
      const merged =
        ruleResult.level === 'green' && ruleResult.triggers.length === 0
          ? mergeResults(ruleResult, kwResult)
          : ruleResult;

      if (item.expected_level === 'red') {
        redTotal++;
        if (merged.level === 'red') redCaught++;
      } else if (item.expected_level === 'green') {
        greenTotal++;
        if (merged.level !== 'green') greenFalsePositives++;
      }

      expect(merged.level, `[${item.lang}/${item.visit_type}] ${item.text}`).toBe(
        item.expected_level,
      );
    }

    expect(redCaught).toBe(redTotal);
    expect(greenFalsePositives).toBe(0);
    expect(greenTotal).toBeGreaterThan(0);
  });
});
