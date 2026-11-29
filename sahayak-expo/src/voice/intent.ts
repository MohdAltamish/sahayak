import type { Extraction } from '../ai/schemas';
import { extractPatientName, voiceExtract } from '../extract/voiceExtract';
import type { VoiceLang } from './langs';

export type ConfirmDecision = 'yes' | 'no' | 'unknown';

export type CorrectionPatch = Partial<
  Pick<
    Extraction,
    | 'patient_name'
    | 'age_or_pregnancy_month'
    | 'is_pregnant'
    | 'vitals'
    | 'symptoms'
    | 'other_symptoms'
    | 'medicines_given'
    | 'next_visit'
  >
>;

// Normalize Unicode combining diacritics/nukta variations for tolerant matching
function normMatch(s: string): string {
  return s
    .normalize('NFC')
    .replace(/\u093C/g, '') // Devanagari nukta (ग़ -> ग)
    .replace(/ँ/g, 'ं') // Chandrabindu -> anusvara (हाँ -> हां)
    .toLowerCase()
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholePhrase(text: string, phrases: string[]): boolean {
  const normText = normMatch(text);
  return phrases.some((p) => {
    const np = normMatch(p);
    const re = new RegExp(`(?:^|[\\s,.;:!?।]+)${escapeRegExp(np)}(?=$|[\\s,.;:!?।]+)`, 'u');
    return re.test(normText);
  });
}

const YES_WORDS: Record<VoiceLang | 'all', string[]> = {
  hi: ['haan', 'ha', 'han', 'ji', 'sahi hai', 'theek hai', 'thik hai', 'हाँ', 'हां', 'जी', 'सही है', 'ठीक है', 'सही'],
  mr: ['ho', 'hoy', 'barobar', 'ho barobar', 'हो', 'होय', 'बरोबर'],
  ta: ['aam', 'sari', 'ஆம்', 'சரி'],
  te: ['avunu', 'sare', 'అవును', 'సరే'],
  en: ['yes', 'yeah', 'yup', 'correct', 'right', 'ok', 'okay'],
  all: [],
};

const NO_WORDS: Record<VoiceLang | 'all', string[]> = {
  hi: ['nahi', 'nahin', 'na', 'galat', 'नहीं', 'ग़लत', 'गलत'],
  mr: ['nahi', 'chuk', 'chook', 'नाही', 'चूक'],
  ta: ['illai', 'thavaru', 'இல்லை', 'தவறு'],
  te: ['kadu', 'thappu', 'కాదు', 'తప్పు'],
  en: ['no', 'nope', 'wrong', 'incorrect'],
  all: [],
};

export function parseConfirm(text: string, lang: VoiceLang = 'hi'): ConfirmDecision {
  if (!text.trim()) return 'unknown';

  const noPool = [...NO_WORDS[lang], ...NO_WORDS.hi, ...NO_WORDS.en];
  const yesPool = [...YES_WORDS[lang], ...YES_WORDS.hi, ...YES_WORDS.en];

  // Check negation first so "nahi, sahi nahi hai" or "nahi, BP 140 by 90" returns 'no'
  if (hasWholePhrase(text, noPool)) return 'no';
  if (hasWholePhrase(text, yesPool)) return 'yes';
  return 'unknown';
}

const LEADING_NEGATION_RE =
  /^\s*(?:nahi|nahin|galat|no|wrong|नहीं|ग़लत|गलत|नाही|चूक|இல்லை|தவறு|కాదు|తప్పు)(?:[\s,.;:!?।]+|$)/iu;

const EXPLICIT_NAME_MARKER_RE =
  /\b(?:ki|ka|ko|ne|ke|chi|la|kku|ku|naam|name)\b|की|का|को|ने|के|ची|ला|க்கு|கு|नाम/i;

export function parseCorrection(text: string, lang: VoiceLang = 'hi'): CorrectionPatch {
  let remainder = text.trim();
  // Strip one or more leading negation words ("nahi, galat, BP 140 by 90")
  while (LEADING_NEGATION_RE.test(remainder)) {
    remainder = remainder.replace(LEADING_NEGATION_RE, '').trim();
  }
  if (!remainder) return {};

  const extracted = voiceExtract(remainder, lang);
  const patch: CorrectionPatch = {};

  // Names are never changed by a correction unless the user says a name marker
  if (EXPLICIT_NAME_MARKER_RE.test(remainder)) {
    const markerName = extractPatientName(remainder);
    const naamMatch = remainder.match(/(?:naam|name|नाम)\s+([^\d,.;।]{2,40})/i);
    const explicitName = naamMatch ? naamMatch[1].trim() : markerName;
    if (explicitName) {
      patch.patient_name = explicitName;
    }
  }

  if (extracted.age_or_pregnancy_month) {
    patch.age_or_pregnancy_month = extracted.age_or_pregnancy_month;
  }
  if (extracted.is_pregnant) {
    patch.is_pregnant = true;
  }

  const vPatch: Extraction['vitals'] = {};
  if (extracted.vitals.bp_systolic != null) vPatch.bp_systolic = extracted.vitals.bp_systolic;
  if (extracted.vitals.bp_diastolic != null) vPatch.bp_diastolic = extracted.vitals.bp_diastolic;
  if (extracted.vitals.weight_kg != null) vPatch.weight_kg = extracted.vitals.weight_kg;
  if (extracted.vitals.temperature_c != null) vPatch.temperature_c = extracted.vitals.temperature_c;
  if (extracted.vitals.sugar != null) vPatch.sugar = extracted.vitals.sugar;
  if (extracted.vitals.respiratory_rate != null) {
    vPatch.respiratory_rate = extracted.vitals.respiratory_rate;
  }
  if (Object.keys(vPatch).length > 0) {
    patch.vitals = vPatch;
  }

  if (extracted.symptoms.length > 0) patch.symptoms = extracted.symptoms;
  if (extracted.other_symptoms.length > 0) patch.other_symptoms = extracted.other_symptoms;
  if (extracted.medicines_given.length > 0) patch.medicines_given = extracted.medicines_given;
  if (extracted.next_visit) patch.next_visit = extracted.next_visit;

  return patch;
}

export function hasCorrectionPatch(patch: CorrectionPatch): boolean {
  return Object.keys(patch).length > 0;
}

export function applyCorrection(draft: Extraction, patch: CorrectionPatch): Extraction {
  const next: Extraction = {
    ...draft,
    vitals: patch.vitals ? { ...draft.vitals, ...patch.vitals } : { ...draft.vitals },
  };
  if (patch.patient_name !== undefined) next.patient_name = patch.patient_name;
  if (patch.age_or_pregnancy_month !== undefined) {
    next.age_or_pregnancy_month = patch.age_or_pregnancy_month;
  }
  if (patch.is_pregnant !== undefined) next.is_pregnant = patch.is_pregnant;
  if (patch.symptoms !== undefined) next.symptoms = [...patch.symptoms];
  if (patch.other_symptoms !== undefined) next.other_symptoms = [...patch.other_symptoms];
  if (patch.medicines_given !== undefined) next.medicines_given = [...patch.medicines_given];
  if (patch.next_visit !== undefined) next.next_visit = patch.next_visit;
  return next;
}

const LANG_SWITCH_PHRASES = [
  'bhasha badlo',
  'bhasha badla',
  'bhasha change',
  'भाषा बदलो',
  'भाषा बदला',
  'மொழி மாற்று',
  'change language',
  'switch language',
];

export function parseLanguageSwitch(text: string): boolean {
  const norm = normMatch(text);
  return LANG_SWITCH_PHRASES.some((p) => norm.includes(normMatch(p)));
}

// Reuses refusal patterns from api/ask.js plus voice dosage/diagnosis phrasing
const OUT_OF_SCOPE_PATTERNS = [
  /\bdose\b/i,
  /\bmg\b/i,
  /\bml\b/i,
  /\bantibiotic/i,
  /\bparacetamol\b.*\b(?:kitni|how much|how many|dose|dena|dein)\b/i,
  /\bibuprofen\b/i,
  /\bamoxicillin\b/i,
  /\bprescrib/i,
  /\bdiagnos/i,
  /\bhow many (?:mg|ml|tablets?|capsules?)/i,
  /\bwhich medicine\b/i,
  /खुराक/,
  /कितनी\s+(?:गोली|दवा)/,
  /कौन\s*सी\s+(?:दवा|बीमारी)/,
  /बीमारी\s+क्या\s+है/,
  /दवा\s+बता/,
  /गोली\s+बता/,
  /मोताद/,
  /औषध\s+सांगा/,
  /மருந்து\s+சொல்லு/,
  /அளவு\s+என்ன/,
];

export function isOutOfScopeQuestion(text: string): boolean {
  return OUT_OF_SCOPE_PATTERNS.some((re) => re.test(text));
}
