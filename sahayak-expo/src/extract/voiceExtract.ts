import { emptyExtraction, type Extraction } from '../ai/schemas';
import type { VoiceLang } from '../voice/langs';
import { matchSymptomsFromText, stripNegatedClauses } from './healthDictionary';
import { parseSpokenNumber, replaceSpokenNumbers } from './numberParser';

const NON_NAME_WORDS = new Set([
  'pregnant', 'garbhavati', 'garbha', 'garodar', 'karppini', 'garbhini',
  'गर्भवती', 'गर्भ', 'गरोदर', 'கர்ப்பிணி',
  'week', 'weeks', 'saptah', 'सप्ताह', 'mahine', 'mahina', 'महीने', 'महीना', 'महिना',
  'month', 'months', 'year', 'years', 'saal', 'साल', 'din', 'day', 'days', 'दिन',
  'bp', 'बीपी', 'sugar', 'शुगर', 'साखर', 'weight', 'vajan', 'wajan', 'वजन',
  'temp', 'temperature', 'bukhar', 'bukhaar', 'बुखार', 'ताप', 'fever', 'காய்ச்சல்',
  'sar', 'sir', 'dard', 'सिर', 'दर्द', 'headache', 'डोकेदुखी', 'தலைவலி',
  'khoon', 'khun', 'खून', 'रक्त', 'रक्तस्राव', 'bleeding', 'இரத்தம்',
  'saans', 'सांस', 'साँस', 'श्वास', 'मूச்சு', 'daura', 'daure', 'दौरे', 'फिट', 'வலிப்பு',
  'sujan', 'सूजन', 'सूज', 'dhundhla', 'धुंधला', 'chakkar', 'चक्कर',
  'baby', 'newborn', 'navjat', 'नवजात', 'child', 'baccha', 'बच्चा', 'बाळ', 'குழந்தை',
  'mother', 'maa', 'माँ', 'patient', 'marij', 'मरीज़', 'woman', 'mahila', 'महिला',
  'she', 'he', 'they', 'the', 'a', 'an', 'this', 'that', 'today', 'aaj', 'kal', 'parso',
  'iron', 'आयरन', 'calcium', 'कैल्शियम', 'ors', 'tt', 'td', 'goli', 'गोली', 'tablet',
  'dava', 'दवा', 'paani', 'पानी', 'doodh', 'दूध', 'hmm', 'uh', 'umm', 'aha',
  'hello', 'namaste', 'नमस्ते', 'haan', 'ha', 'nahi', 'nahin', 'no', 'yes', 'sahi', 'theek',
  'koi', 'कोई', 'kuch', 'कुछ', 'bahut', 'बहुत', 'tez', 'तेज', 'तेज़',
  'satva', 'सातवा', 'aathva', 'आठवा', 'paanchva', 'छठा',
  // Common verbs, prepositions, and clinical words in unpunctuated speech
  'hai', 'hain', 'ho', 'tha', 'thi', 'the', 'aahe', 'ahe', 'आहे', 'है', 'हैं',
  'is', 'am', 'are', 'was', 'were', 'has', 'have', 'had', 'with', 'for', 'from',
  'and', 'or', 'of', 'to', 'in', 'on', 'at', 'by', 'ki', 'ka', 'ke', 'ko', 'ne', 'se', 'me', 'mein', 'par',
  'chi', 'cha', 'la', 'kku', 'ku', 'की', 'का', 'को', 'ने', 'के', 'से', 'में', 'पर', 'ची', 'ला', 'க்கு', 'கு',
  'abdominal', 'pain', 'pet', 'dard', 'पेट', 'vomiting', 'ulti', 'उल्टी',
  'cough', 'khansi', 'खांसी', 'blurred', 'vision', 'fits', 'convulsions',
  'diarrhoea', 'diarrhea', 'dast', 'दस्त', 'jaundice', 'piliya', 'पीलिया',
  'breathing', 'breath', 'delivery', 'postnatal', 'checkup', 'visit', 'old', 'age', 'umar', 'उम्र',
  'name', 'naam', 'नाम', 'नाव', 'பெயர்', 'పేరు',
]);

const NAME_MARKERS_RE =
  /^(.*?)\s+(?:ki|ka|ko|ne|ke|chi|la|kku|ku|की|का|को|ने|के|ची|ला|க்கு|கு)\b/i;

const EXPLICIT_NAME_PREFIX_RE =
  /(?:patient(?:'s)?\s+name|patient\s+ka\s+naam|maternity\s+name|name\s+is|naam\s+hai|naam|name|patient|मरीज़\s+का\s+नाम|मरीज\s+का\s+नाम|नाम|नाव|பெயர்|పేరు)\s*(?:is|hai|हे|आहे|:|-)?\s+(.+)/i;

function isStopToken(rawToken: string): boolean {
  const clean = rawToken.replace(/[.,'"()-]/g, '').toLowerCase();
  if (!clean) return true;
  if (/[0-9०-९௦-௯/:;!?@#$%^&*=+]/.test(rawToken)) return true;
  if (NON_NAME_WORDS.has(clean)) return true;
  if (parseSpokenNumber(clean) !== null) return true;
  return false;
}

function takeLeadingNameWords(fragment: string, maxWords = 3): string {
  const tokens = fragment.trim().split(/\s+/).filter(Boolean);
  const picked: string[] = [];
  for (const tok of tokens) {
    if (/[.,;:!?।]/.test(tok)) {
      const stripped = tok.replace(/[.,;:!?।]+$/g, '');
      if (stripped && !isStopToken(stripped) && picked.length < maxWords) {
        picked.push(stripped);
      }
      break;
    }
    if (isStopToken(tok)) break;
    picked.push(tok);
    if (picked.length >= maxWords) break;
  }
  const candidate = picked.join(' ');
  return isPlausibleName(candidate) ? candidate : '';
}

function isPlausibleName(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (trimmed.length < 2 || trimmed.length > 48) return false;
  if (/[0-9०-९௦-௯]/.test(trimmed)) return false;
  if (/[/:;!?@#$%^&*=+]/.test(trimmed)) return false;

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 4) return false;

  for (const w of words) {
    const clean = w.replace(/[.,'"()-]/g, '').toLowerCase();
    if (!clean) return false;
    if (NON_NAME_WORDS.has(clean)) return false;
    if (parseSpokenNumber(clean) !== null) return false;
  }
  return true;
}

export function extractPatientName(rawText: string): string {
  const text = rawText.trim();
  if (!text) return '';

  // 1. Explicit name label anywhere in the transcript ("patient name Sunita Devi ...", "naam Sunita ...")
  const explicitMatch = text.match(EXPLICIT_NAME_PREFIX_RE);
  if (explicitMatch) {
    const picked = takeLeadingNameWords(explicitMatch[1], 3);
    if (picked) return picked;
  }

  // 2. Raw words before the first comma
  const commaIdx = text.indexOf(',');
  if (commaIdx > 0) {
    const beforeComma = text.slice(0, commaIdx);
    // Strip trailing marker if user wrote "Sunita ko, ..."
    const markerBeforeComma = beforeComma.match(NAME_MARKERS_RE);
    const candidate = markerBeforeComma ? markerBeforeComma[1] : beforeComma;
    if (isPlausibleName(candidate)) {
      return candidate.trim();
    }
  }

  // 3. Raw words before a name marker (ki, ka, ko, ne, ची, ला, क्कु)
  const firstClause = text.split(/[।.\n]/)[0] ?? text;
  const markerMatch = firstClause.match(NAME_MARKERS_RE);
  if (markerMatch) {
    const candidate = markerMatch[1];
    if (isPlausibleName(candidate)) {
      return candidate.trim();
    }
  }

  // 4. Unpunctuated spoken speech: leading 1-3 name words followed by clinical/age/vital content
  const leading = takeLeadingNameWords(firstClause, 3);
  if (leading) {
    const remainder = firstClause.slice(leading.length).trim();
    if (remainder.length > 0) {
      return leading;
    }
  }

  return '';
}

function extractAgeOrPregnancy(
  rawText: string,
  normText: string,
): { age_or_pregnancy_month: string; is_pregnant: boolean } {
  const pregnantRe =
    /pregnant|garbhavati|garbhvati|garbha|garodar|karppini|garbhini|गर्भवती|गर्भ|गरोदर|கர்ப்பிணி|करपिणी|गर्भधारणा|\banc\b/i;
  const isPreg = pregnantRe.test(rawText);

  if (isPreg) {
    const monthMatch = normText.match(
      /(\d{1,2})\s*(?:va|वा|वां|वाँ|th|st|nd|rd)?\s*(?:mahine|mahina|mahinyachi|months?|महीने|महीना|महिना|महिन्याची|மாதம்|மாதங்கள்)/i,
    );
    if (monthMatch) {
      const m = Number(monthMatch[1]);
      if (m >= 1 && m <= 10) {
        return {
          age_or_pregnancy_month: `${m} month${m === 1 ? '' : 's'} pregnant`,
          is_pregnant: true,
        };
      }
    }
    const weekMatch = normText.match(
      /(\d{1,2})\s*(?:weeks?|saptah|hafte|सप्ताह|हफ्ते|आठवडे|வாரம்)/i,
    );
    if (weekMatch) {
      const w = Number(weekMatch[1]);
      if (w >= 1 && w <= 45) {
        return {
          age_or_pregnancy_month: `${w} week${w === 1 ? '' : 's'} pregnant`,
          is_pregnant: true,
        };
      }
    }
    return { age_or_pregnancy_month: '', is_pregnant: true };
  }

  // Non-pregnant age phrases
  const dayMatch = normText.match(
    /(\d{1,2})\s*(?:days?|din|divas|दिवस|दिन|நாள்)\s*(?:old|ka|ki|ke|का|की|चा|ची|வயது)?/i,
  );
  if (dayMatch && !/\b(?:se|for|baad|bad|से|पासून|नंतर)\b/i.test(normText.slice(dayMatch.index ?? 0, (dayMatch.index ?? 0) + dayMatch[0].length + 10))) {
    const d = Number(dayMatch[1]);
    return { age_or_pregnancy_month: `${d} day${d === 1 ? '' : 's'}`, is_pregnant: false };
  }

  const monthAge = normText.match(
    /(\d{1,2})\s*(?:months?|mahine|mahina|महीने|महिना|மாதம்)\s*(?:old|ka|ki|ke|का|की|चा|ची)/i,
  );
  if (monthAge) {
    const m = Number(monthAge[1]);
    return { age_or_pregnancy_month: `${m} month${m === 1 ? '' : 's'}`, is_pregnant: false };
  }

  const yearAge = normText.match(
    /(\d{1,3})\s*(?:years?|yrs?|saal|sal|साल|वर्ष|வருடம்|வயது)/i,
  );
  if (yearAge) {
    const y = Number(yearAge[1]);
    return { age_or_pregnancy_month: `${y} year${y === 1 ? '' : 's'}`, is_pregnant: false };
  }

  return { age_or_pregnancy_month: '', is_pregnant: false };
}

function extractDurationSuffix(normText: string): string {
  const daysMatch = normText.match(
    /(\d{1,3})\s*(?:days?|din|divas|divsanpasun|naal|दिन|दिवस|நாள்|நாளாக)(?:\s*(?:se|pasun|for|से|पासून))?/i,
  );
  if (daysMatch) {
    // Make sure this wasn't "N din baad" (next_visit)
    const after = normText.slice((daysMatch.index ?? 0) + daysMatch[0].length).trim();
    if (!/^(?:baad|bad|later|नंतर|பிறகு)\b/i.test(after)) {
      const n = Number(daysMatch[1]);
      return `for ${n} day${n === 1 ? '' : 's'}`;
    }
  }
  const hindiDays = normText.match(/(\d{1,3})\s*(?:दिन|दिवस)\s*(?:से|पासून)/);
  if (hindiDays) {
    const n = Number(hindiDays[1]);
    return `for ${n} day${n === 1 ? '' : 's'}`;
  }
  const tamilDays = normText.match(/(\d{1,3})\s*(?:நாளாக|நாட்களாக|நாள்)/);
  if (tamilDays) {
    const afterTa = normText.slice((tamilDays.index ?? 0) + tamilDays[0].length).trim();
    if (!/^(?:பிறகு)/.test(afterTa)) {
      const n = Number(tamilDays[1]);
      return `for ${n} day${n === 1 ? '' : 's'}`;
    }
  }
  if (/\b(?:since yesterday|kal se|kal|udya pasun)\b|कल से/i.test(normText)) {
    if (/\bsince yesterday\b|\bkal se\b|कल से/i.test(normText)) {
      return 'since yesterday';
    }
  }
  return '';
}

const MEDICINE_RULES: [RegExp, string][] = [
  [/\b(?:iron|ifa)\b|आयरन|लोह|இரும்பு/i, 'iron tablets'],
  [/\bcalcium\b|कैल्शियम|कॅल्शियम|கால்சியம்/i, 'calcium tablets'],
  [/\b(?:tt|td|tetanus)\b|टीटी/i, 'TT injection'],
  [/\bors\b|ओआरएस|jeevan jal|जीवन जल/i, 'ORS'],
  [/\bfolic\s*acid\b|फोलिक/i, 'folic acid'],
  [/\bparacetamol\b|पैरासिटामोल/i, 'paracetamol'],
  [/\bzinc\b|जिंक/i, 'zinc'],
  [/\balbendazole\b|अल्बेंडाजोल/i, 'albendazole'],
];

function extractMedicines(text: string): string[] {
  const positive = stripNegatedClauses(text);
  const found: string[] = [];
  for (const [re, name] of MEDICINE_RULES) {
    if (re.test(positive) && !found.includes(name)) {
      found.push(name);
    }
  }
  return found;
}

function extractNextVisit(normText: string): string {
  const daysLater = normText.match(
    /(?:after|in)?\s*(\d{1,3})\s*(?:days?|din|divas|दिन|दिवस|நாள்)\s*(?:baad|bad|later|नंतर|பிறகு)/i,
  );
  if (daysLater) {
    const n = Number(daysLater[1]);
    return `after ${n} day${n === 1 ? '' : 's'}`;
  }

  const afterDays = normText.match(/(?:after|in)\s*(\d{1,3})\s*(?:days?|din|दिन)\b/i);
  if (afterDays) {
    const n = Number(afterDays[1]);
    return `after ${n} day${n === 1 ? '' : 's'}`;
  }

  const weeksLater = normText.match(
    /(\d{1,2})\s*(?:weeks?|hafte|सप्ताह|हफ्ते|आठवडे|வாரம்)\s*(?:baad|bad|later|नंतर|பிறகு)?/i,
  );
  if (weeksLater && !/pregnant|garbh|गर्भवती/i.test(normText.slice(Math.max(0, (weeksLater.index ?? 0) - 10), (weeksLater.index ?? 0) + weeksLater[0].length + 15))) {
    const n = Number(weeksLater[1]);
    return `after ${n} week${n === 1 ? '' : 's'}`;
  }

  if (/\b(?:agle hafte|agale hafte|next week)\b|अगले हफ्ते|पुढच्या आठवड्यात|அடுத்த வாரம்/i.test(normText)) {
    return 'next week';
  }
  if (/\b(?:agle mahine|next month)\b|अगले महीने|पुढच्या महिन्यात|அடுத்த மாதம்/i.test(normText)) {
    return 'next month';
  }
  if (/\b(?:parso|parson|day after tomorrow)\b|परसों|परवा/i.test(normText)) {
    return 'in 2 days';
  }
  if (/\btomorrow\b|\budya\b|उद्या|நாளை|\bnaalai\b/i.test(normText)) {
    return 'tomorrow';
  }
  // Only treat "kal" as tomorrow when not "kal se" (since yesterday)
  if (/(?:\bkal\b|कल)(?!\s*(?:se|से|pasun|पासून))/i.test(normText)) {
    return 'tomorrow';
  }

  const dateMatch = normText.match(
    /\b(\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?))\b/i,
  );
  if (dateMatch) {
    return dateMatch[1];
  }

  return '';
}

export function voiceExtract(text: string, lang: VoiceLang = 'hi'): Extraction {
  const e = emptyExtraction('other');
  const trimmed = text.trim();
  if (!trimmed) return e;

  const normText = replaceSpokenNumbers(trimmed);

  // 1. Patient name (raw characters preserved)
  e.patient_name = extractPatientName(trimmed);

  // 2. Pregnancy month or age
  const { age_or_pregnancy_month, is_pregnant } = extractAgeOrPregnancy(trimmed, normText);
  e.age_or_pregnancy_month = age_or_pregnancy_month;
  e.is_pregnant = is_pregnant;

  // 3. Readings
  const bpExplicit = normText.match(
    /(?:bp|बीपी|बी\.पी\.|blood pressure|रक्तदाब|இரத்த அழுத்தம்)?\s*(\d{2,3})\s*(?:\/|by|over|बाय|बाई|bai|बटा|बटे|ओवर)\s*(\d{2,3})/i,
  );
  const bpSpaced = !bpExplicit
    ? normText.match(/(?:bp|बीपी|blood pressure)\s*(?:is|hai|:)?\s*(\d{2,3})\s+(\d{2,3})\b/i)
    : null;
  const bpMatch = bpExplicit || bpSpaced;

  if (bpMatch) {
    const sys = Number(bpMatch[1]);
    const dia = Number(bpMatch[2]);
    if (sys >= 40 && sys <= 300 && dia >= 20 && dia <= 200) {
      e.vitals.bp_systolic = sys;
      e.vitals.bp_diastolic = dia;
    }
  } else if (/\b(?:bp|blood pressure)\b|बीपी|रक्तदाब/i.test(trimmed)) {
    e.unclear.push('bp');
  }

  const weightMatch =
    normText.match(
      /(?:weight|wajan|vajan|वजन|वज़न|भार|எடை)\s*(?:is|hai|आहे|:)?\s*(\d{1,3}(?:\.\d+)?)\s*(?:kg|kilo|kilogram|किलो|किग्रा|கிலோ)?/i,
    ) ||
    normText.match(/(\d{1,3}(?:\.\d+)?)\s*(?:kg|kilo|kilogram|किलो|किग्रा|கிலோ)\b/i);
  if (weightMatch) {
    const w = Number(weightMatch[1]);
    if (w > 0 && w <= 250) e.vitals.weight_kg = w;
  }

  const tempMatch =
    normText.match(
      /(?:temp(?:erature)?|taapman|तापमान|வெப்பநிலை)\s*(?:is|hai|:)?\s*(\d{2,3}(?:\.\d+)?)\s*(?:°?\s*([cf])|degrees?|डिग्री|டிகிரி)?/i,
    ) ||
    normText.match(/(\d{2,3}(?:\.\d+)?)\s*(?:°\s*([cf])|degrees?|डिग्री|டிகிரி)\b/i);
  if (tempMatch) {
    let tVal = Number(tempMatch[1]);
    const unit = (tempMatch[2] || '').toLowerCase();
    if (unit === 'f' || (tVal >= 90 && tVal <= 112)) {
      tVal = Math.round((((tVal - 32) * 5) / 9) * 10) / 10;
    }
    if (tVal >= 30 && tVal <= 45) {
      e.vitals.temperature_c = tVal;
    }
  }

  const sugarMatch = normText.match(
    /(?:sugar|blood sugar|glucose|शुगर|साखर|சர்க்கரை)\s*(?:is|hai|आहे|:)?\s*(\d{2,3}(?:\.\d+)?)/i,
  );
  if (sugarMatch) {
    const s = Number(sugarMatch[1]);
    if (s >= 20 && s <= 800) e.vitals.sugar = s;
  } else if (/\b(?:sugar|blood sugar|glucose)\b|शुगर|साखर|சர்க்கரை/i.test(trimmed)) {
    e.unclear.push('sugar');
  }

  const rrMatch = normText.match(
    /(\d{2,3})\s*(?:times|per minute|\/\s*min|breaths|बार|वेळा|முறை)/i,
  );
  if (rrMatch) {
    const rr = Number(rrMatch[1]);
    if (rr >= 5 && rr <= 140) e.vitals.respiratory_rate = rr;
  }

  // 4. Symptoms with duration text preserved
  const { dangerCodes, otherSymptoms } = matchSymptomsFromText(trimmed, lang);
  e.symptoms = dangerCodes;

  const duration = extractDurationSuffix(normText);
  const formattedOther: string[] = [];

  for (const sym of otherSymptoms) {
    // If severe_headache already captured, skip duplicate plain headache unless attaching duration
    if (sym === 'headache' && dangerCodes.includes('severe_headache')) {
      if (duration) formattedOther.push(`severe headache ${duration}`);
      continue;
    }
    formattedOther.push(duration ? `${sym} ${duration}` : sym);
  }

  if (formattedOther.length === 0 && duration && dangerCodes.includes('fever')) {
    formattedOther.push(`fever ${duration}`);
  }

  e.other_symptoms = formattedOther;

  // 5. Medicines given
  e.medicines_given = extractMedicines(trimmed);

  // 6. Next visit
  e.next_visit = extractNextVisit(normText);

  return e;
}
