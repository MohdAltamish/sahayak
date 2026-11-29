// ------------------------------------------------------------------
// Offline extractor: pattern-based reader used when the LLM is
// unavailable. Reads symptom patterns from the shared
// src/extract/healthDictionary.ts table so there is one source of truth.
// ------------------------------------------------------------------

import { emptyExtraction, type Extraction } from '../ai/schemas';
import { matchSymptomsFromText } from '../extract/healthDictionary';
import { replaceSpokenNumbers } from '../extract/numberParser';

export function offlineExtract(text: string, visitType: Extraction['visit_type']): Extraction {
  const e = emptyExtraction(visitType);
  const { dangerCodes, otherSymptoms } = matchSymptomsFromText(text);
  e.symptoms = dangerCodes;
  e.other_symptoms = otherSymptoms;

  // Preserve ANC/legacy behaviour: Telugu/Hindi standalone headache in offlineExtract
  // when not already captured as severe_headache.
  if (
    otherSymptoms.includes('headache') &&
    !e.symptoms.includes('severe_headache') &&
    /తలనొప్పి|सिरदर्द/.test(text)
  ) {
    e.symptoms.push('severe_headache');
  }

  const normalized = replaceSpokenNumbers(text);
  const bp = normalized.match(/(\d{2,3})\s*(?:\/|over|by|बाय|bai)\s*(\d{2,3})/i);
  if (bp) {
    e.vitals.bp_systolic = Number(bp[1]);
    e.vitals.bp_diastolic = Number(bp[2]);
  }
  const rr = normalized.match(/(\d{2,3})\s*(?:times|per minute|\/\s*min|breaths|बार|సార్లు)/i);
  if (rr) e.vitals.respiratory_rate = Number(rr[1]);
  const temp = normalized.match(/(\d{2}(?:\.\d)?)\s*(?:degrees|°C|डिग्री|డిగ్రీ)/i);
  if (temp) e.vitals.temperature_c = Number(temp[1]);

  e.summary_en =
    'Offline draft: read by pattern matching because AI was unavailable. Please check every field.';
  return e;
}
