// Spoken number parser for Hindi, Marathi, Tamil, Telugu, and English
// (Roman transliteration + native scripts + digit-by-digit sequences).

const DIGIT_SCRIPT_MAP: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  '௦': '0', '௧': '1', '௨': '2', '௩': '3', '௪': '4',
  '௫': '5', '௬': '6', '௭': '7', '௮': '8', '௯': '9',
};

export function normalizeScriptDigits(input: string): string {
  return input.replace(/[०-९௦-௯]/g, (ch) => DIGIT_SCRIPT_MAP[ch] ?? ch);
}

const SINGLE_DIGITS: Record<string, number> = {
  // English
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4,
  five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  // Hindi (Roman + Devanagari)
  shunya: 0, sunya: 0, शून्य: 0, सिफर: 0,
  ek: 1, एक: 1, do: 2, दो: 2, teen: 3, तीन: 3,
  char: 4, chaar: 4, चार: 4, paanch: 5, panch: 5, पांच: 5, पाँच: 5,
  chhah: 6, chhe: 6, che: 6, छह: 6, छे: 6,
  saat: 7, sat: 7, सात: 7, aath: 8, ath: 8, आठ: 8, nau: 9, नौ: 9,
  // Marathi additions
  don: 2, दोन: 2, paach: 5, पाच: 5, saha: 6, सहा: 6, नऊ: 9,
  // Tamil (Roman + Tamil script)
  poojyam: 0, பூஜ்ஜியம்: 0,
  onru: 1, onnu: 1, ஒன்று: 1, ஒண்ணு: 1,
  irandu: 2, rendu: 2, இரண்டு: 2, ரெண்டு: 2,
  moonru: 3, moonu: 3, மூன்று: 3, மூணு: 3,
  naangu: 4, naalu: 4, நான்கு: 4, நாலு: 4,
  aindhu: 5, anju: 5, ஐந்து: 5, அஞ்சு: 5,
  aaru: 6, ஆறு: 6,
  ezhu: 7, ஏழு: 7,
  ettu: 8, எட்டு: 8,
  onbadhu: 9, ஒன்பது: 9,
};

const WORD_VALUES: Record<string, number> = {
  ...SINGLE_DIGITS,
  // English 10..90
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // Hindi 10..99 (Roman + Devanagari)
  das: 10, दस: 10, gyarah: 11, ग्यारह: 11, barah: 12, बारह: 12,
  terah: 13, तेरह: 13, chaudah: 14, चौदह: 14, pandrah: 15, पंद्रह: 15,
  solah: 16, सोलह: 16, satrah: 17, सत्रह: 17, atharah: 18, अठारह: 18, unnis: 19, उन्नीस: 19,
  bees: 20, बीस: 20, ekkees: 21, इक्कीस: 21, baees: 22, बाईस: 22,
  tees: 30, तीस: 30,
  chalis: 40, chalees: 40, चालीस: 40,
  pachas: 50, pachaas: 50, पचास: 50,
  saath: 60, साठ: 60,
  sattar: 70, सत्तर: 70,
  assi: 80, अस्सी: 80,
  nabbe: 90, नब्बे: 90,
  // Common Hindi mid-tens
  chaubis: 24, chobis: 24, चौबीस: 24, pachis: 25, pachchees: 25, पच्चीस: 25,
  battis: 32, बत्तीस: 32, paintis: 35, पैंतीस: 35,
  paitalis: 45, पैंतालीस: 45, pachpan: 55, पचपन: 55,
  pachhattar: 75, पचहत्तर: 75, panchasi: 85, पचासी: 85, pichanve: 95, पचानवे: 95,
  // Hindi ordinals used in pregnancy months
  pahla: 1, pehla: 1, पहला: 1, dusra: 2, दूसरा: 2, teesra: 3, तीसरा: 3,
  chautha: 4, चौथा: 4, paanchva: 5, पांचवा: 5, पाँचवाँ: 5,
  chhatha: 6, छठा: 6, satva: 7, सातवा: 7, सातवां: 7, सातवाँ: 7,
  aathva: 8, आठवा: 8, आठवां: 8, आठवाँ: 8, nauva: 9, नौवा: 9, नौवां: 9,
  // Marathi
  daha: 10, दहा: 10, akra: 11, अकरा: 11, bara: 12, बारा: 12,
  tera: 13, तेरा: 13, chauda: 14, चौदा: 14, pandhra: 15, पंधरा: 15,
  sola: 16, सोळा: 16, satra: 17, सतरा: 17, athra: 18, अठरा: 18, ekonis: 19, एकोणीस: 19,
  vees: 20, वीस: 20, चाळीस: 40,
  pannas: 50, पन्नास: 50,
  ainshi: 80, aishi: 80, ऐंशी: 80,
  navvad: 90, नव्वद: 90,
  shambhar: 100, शंभर: 100,
  ekshe: 100, एकशे: 100,
  dedhshe: 150, दीडशे: 150,
  donshe: 200, दोनशे: 200,
  adichshe: 250, अडीचशे: 250,
  teenshe: 300, तीनशे: 300,
  // Tamil
  paththu: 10, pathu: 10, பத்து: 10,
  irubadhu: 20, iruvathu: 20, இருபது: 20,
  muppadhu: 30, muppathu: 30, முப்பது: 30,
  naarpadhu: 40, naapathu: 40, நாற்பது: 40,
  aimbadhu: 50, ambathu: 50, ஐம்பது: 50,
  arubadhu: 60, aruvathu: 60, அறுபது: 60,
  ezhubadhu: 70, ezhuvathu: 70, எழுபது: 70,
  enbadhu: 80, embathu: 80, எண்பது: 80,
  thonnooru: 90, தொண்ணூறு: 90,
  nooru: 100, நூறு: 100,
  nootri: 100, nootru: 100, நூற்று: 100,
  irunooru: 200, இருநூறு: 200,
};

const FRACTION_WORDS: Record<string, number> = {
  sava: 1.25, सवा: 1.25,
  dedh: 1.5, डेढ़: 1.5, डेढ: 1.5, दीड: 1.5, deed: 1.5,
  dhai: 2.5, ढाई: 2.5, adich: 2.5, अडीच: 2.5,
};

const HALF_MODIFIER = new Set(['sadhe', 'saadhe', 'साढ़े', 'साडे', 'sade']);
const HUNDRED_WORDS = new Set(['sau', 'सौ', 'hundred', 'she', 'शे', 'nooru', 'நூறு', 'nootri', 'nootru', 'நூற்று']);
const THOUSAND_WORDS = new Set(['hazaar', 'hazar', 'हज़ार', 'हजार', 'hajar', 'thousand', 'aayiram', 'ஆயிரம்']);

function cleanTokens(text: string): string[] {
  const normalized = normalizeScriptDigits(text.toLowerCase())
    .replace(/[,:;!?()[\]{}"'।]/g, ' ')
    .trim();
  if (!normalized) return [];
  return normalized.split(/\s+/).filter(Boolean);
}

/**
 * Parse a spoken or written number phrase into a finite number, or null if invalid/garbage.
 */
export function parseSpokenNumber(input: string): number | null {
  const trimmed = normalizeScriptDigits(input).trim();
  if (!trimmed) return null;

  // Direct numeric string
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    const val = Number(trimmed);
    return Number.isFinite(val) ? val : null;
  }

  const tokens = cleanTokens(trimmed);
  if (tokens.length === 0) return null;

  // Digit-by-digit sequence (2+ single digits spoken sequentially, e.g. "one five zero")
  if (
    tokens.length >= 2 &&
    tokens.every((t) => Object.prototype.hasOwnProperty.call(SINGLE_DIGITS, t))
  ) {
    const digits = tokens.map((t) => String(SINGLE_DIGITS[t])).join('');
    const num = Number(digits);
    return Number.isFinite(num) ? num : null;
  }

  let total = 0;
  let current = 0;
  let matchedAny = false;
  let pendingHalf = false;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];

    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      const val = Number(tok);
      current += pendingHalf ? val + 0.5 : val;
      pendingHalf = false;
      matchedAny = true;
      continue;
    }

    if (HALF_MODIFIER.has(tok)) {
      pendingHalf = true;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(FRACTION_WORDS, tok)) {
      current += FRACTION_WORDS[tok];
      pendingHalf = false;
      matchedAny = true;
      continue;
    }

    if (tok === 'ekshe' || tok === 'एकशे' || tok === 'nootri' || tok === 'nootru' || tok === 'நூற்று') {
      // Prefix "one hundred and ..." (e.g. "एकशे चाळीस", "நூற்று நாற்பது")
      current += 100;
      pendingHalf = false;
      matchedAny = true;
      continue;
    }

    if (HUNDRED_WORDS.has(tok)) {
      const base = current === 0 ? 1 : current;
      current = base * 100;
      pendingHalf = false;
      matchedAny = true;
      continue;
    }

    if (THOUSAND_WORDS.has(tok)) {
      const base = current === 0 ? 1 : current;
      total += base * 1000;
      current = 0;
      pendingHalf = false;
      matchedAny = true;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(WORD_VALUES, tok)) {
      const val = WORD_VALUES[tok];
      current += pendingHalf ? val + 0.5 : val;
      pendingHalf = false;
      matchedAny = true;
      continue;
    }

    // Any unrecognized token in strict number parsing means this isn't a pure number phrase.
    return null;
  }

  if (!matchedAny) return null;
  const result = total + current;
  return Number.isFinite(result) ? result : null;
}

const MONTH_UNIT_RE = /\b(?:mahine|mahina|mahinyachi|mahinya|months?|maadham|maasam|masam)\b|महीने|महीना|महिना|महिन्याची|மாதம்|மாதங்கள்/i;

/**
 * Parse phrases like "aath mahine", "आठ महीने", "सातवा महिना", "எட்டு மாதம்" -> "8 months".
 */
export function parseMonthsPhrase(text: string): string | null {
  const normalized = normalizeScriptDigits(text).trim();
  if (!normalized || !MONTH_UNIT_RE.test(normalized)) return null;

  // Match optional number tokens right before a month unit
  const match = normalized.match(
    /([a-zA-Z\u0900-\u097F\u0B80-\u0BFF\d.\s-]+?)\s*(?:mahine|mahina|mahinyachi|mahinya|months?|maadham|maasam|masam|महीने|महीना|महिना|महिन्याची|மாதம்|மாதங்கள்)/i,
  );
  if (!match) return null;

  const candidateWords = match[1].trim().split(/\s+/);
  // Try trailing 1..3 words before the month keyword
  for (let len = Math.min(3, candidateWords.length); len >= 1; len--) {
    const slice = candidateWords.slice(candidateWords.length - len).join(' ');
    const n = parseSpokenNumber(slice);
    if (n !== null && n > 0 && n <= 12) {
      return `${n} month${n === 1 ? '' : 's'}`;
    }
  }
  return null;
}

function isNumberToken(tok: string): boolean {
  const lower = normalizeScriptDigits(tok).toLowerCase();
  return (
    Object.prototype.hasOwnProperty.call(WORD_VALUES, lower) ||
    Object.prototype.hasOwnProperty.call(FRACTION_WORDS, lower) ||
    HALF_MODIFIER.has(lower) ||
    HUNDRED_WORDS.has(lower) ||
    THOUSAND_WORDS.has(lower)
  );
}

/**
 * Replace contiguous spoken number word spans inside a sentence with digits,
 * preserving surrounding non-number text. Useful before regex vital extraction.
 */
export function replaceSpokenNumbers(text: string): string {
  const norm = normalizeScriptDigits(text);
  const parts = norm.split(/(\s+|[,.;/!?()]+)/);
  const out: string[] = [];

  let i = 0;
  while (i < parts.length) {
    const part = parts[i];
    if (!part || /^\s+$/.test(part) || /^[,.;/!?()]+$/.test(part)) {
      out.push(part);
      i++;
      continue;
    }

    if (!isNumberToken(part)) {
      out.push(part);
      i++;
      continue;
    }

    // Collect contiguous number-word tokens separated only by single spaces
    const spanTokens: string[] = [part];
    let j = i + 1;
    while (j + 1 < parts.length && /^\s+$/.test(parts[j]) && isNumberToken(parts[j + 1])) {
      spanTokens.push(parts[j + 1]);
      j += 2;
    }

    const parsed = parseSpokenNumber(spanTokens.join(' '));
    if (parsed !== null) {
      out.push(String(parsed));
      i = j;
    } else {
      out.push(part);
      i++;
    }
  }

  return out.join('');
}
