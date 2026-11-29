import type { Extraction } from '../ai/schemas';
import { replaceSpokenNumbers } from './numberParser';

export type InferredVisitType = 'anc' | 'postnatal' | 'newborn' | 'child' | 'unknown';

const PREGNANT_RE =
  /pregnant|garbhavati|garbhvati|garbha|garodar|karppini|garbhini|गर्भवती|गर्भ|गरोदर|கர்ப்பிணி|करपिणी|गर्भधारणा|\banc\b/i;

const POSTNATAL_RE =
  /postnatal|after delivery|delivered|delivery ke baad|prasav ke baad|प्रसव के बाद|डिलीवरी के बाद|प्रसूतीनंतर|बाळंतपणानंतर|பிரசவத்திற்கு பிறகு|ప్రసవం తర్వాత|postpartum/i;

const NEWBORN_WORD_RE =
  /newborn|navjat|नवजात|नवजात शिशु|पிறந்த குழந்தை|பச்சிளம்|umbilical|नाभि|बेंबी|not feeding|दूध नहीं/i;

const CHILD_WORD_RE =
  /\b(?:child|toddler|baccha|bacha|bal)\b|बच्चा|बाळ|குழந்தை/i;

export function inferVisitType(text: string, extraction: Extraction): InferredVisitType {
  const norm = replaceSpokenNumbers(text);

  if (extraction.is_pregnant || PREGNANT_RE.test(text)) {
    return 'anc';
  }

  if (POSTNATAL_RE.test(text)) {
    return 'postnatal';
  }

  // "N din ka baccha" / "N day old baby" (up to 42 days -> newborn)
  const dayBaby = norm.match(/(\d{1,2})\s*(?:days?|din|divas|दिन|दिवस|நாள்)\s*(?:old|ka|ki|ke|का|की|चा|ची)?\s*(?:baby|baccha|bacha|shishu|बच्चा|शिशु|बाळ|குழந்தை)?/i);
  if (dayBaby) {
    const days = Number(dayBaby[1]);
    if (days >= 0 && days <= 42) {
      return 'newborn';
    }
  }

  if (NEWBORN_WORD_RE.test(text)) {
    return 'newborn';
  }

  const olderChild = norm.match(
    /(\d{1,2})\s*(?:years?|saal|sal|साल|वर्ष|வருடம்|months?|mahine|महीने|மாதம்)\s*(?:old|ka|ki|ke|का|की)?\s*(?:baby|baccha|bacha|child|बच्चा|बाळ|குழந்தை)?/i,
  );
  if (olderChild || CHILD_WORD_RE.test(text)) {
    return 'child';
  }

  return 'unknown';
}
