// Pure knowledge-base search, safety refusal, and local/offline Q&A responder.
// Shared identically between Node/Vercel (/api/ask) and the offline PWA browser client.

import { formatVisitSummaryGuidance, getRegionalOfflineGuidance } from '../../api/regionalGuidance.js';

export const REFUSE_PATTERNS = [
  /\bdose\b/i,
  /\bdosage\b/i,
  /\bmg\b/i,
  /\bml\b/i,
  /\btablet\b/i,
  /\bcapsule\b/i,
  /\bmedicine\b/i,
  /\bmedicin/i,
  /\bantibiotic/i,
  /\bparacetamol/i,
  /\bibuprofen/i,
  /\bamoxicillin/i,
  /\bazithromycin/i,
  /\bprescrib/i,
  /\bhow many (mg|ml|tablets?|capsules?)/i,
  // Hindi / Marathi / Tamil / Telugu approximations
  /खुराक/,
  /दवा/,
  /गोली/,
  /औषध/,
  /गोळी/,
  /மருந்து/,
  /மாத்திரை/,
  /మోతాదు/,
  /మందు/,
  /టాబ్లెట్/,
];

export function isRefused(question) {
  const q = String(question || '');
  // Allow routine immunisation catch-up schedule questions ("missed a vaccine dose, should we restart?")
  // as long as they do not ask for drug quantities or prescriptions.
  const isVaccineScheduleQuery =
    /\b(?:missed|delay(?:ed)?|late|restart|catch.?up|skip)\b/i.test(q) &&
    /\b(?:vaccin\w*|immuni\w*|uip|pentavalent|bcg|opv|measles|rotavirus)\b/i.test(q) &&
    !/\b(?:how\s+many|how\s+much|mg|ml|tablet\w*|capsule\w*|medicin\w*|syrup\w*|antibiotic\w*|paracetamol|ibuprofen|amoxicillin|prescrib\w*)\b/i.test(
      q,
    );
  if (isVaccineScheduleQuery) return false;
  return REFUSE_PATTERNS.some((re) => re.test(q));
}

export function refusalAnswer(language) {
  if (language === 'te') {
    return 'క్షమించండి, మందుల మోతాదు లేదా మందుల పేర్ల గురించి నేను సలహా ఇవ్వలేను. దయచేసి PHC వైద్యుడిని సంప్రదించండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.';
  }
  if (language === 'hi') {
    return 'क्षमा करें, दवा की खुराक या दवा के नाम पर मैं सलाह नहीं दे सकती। कृपया PHC डॉक्टर से मिलें। संदेह हो तो PHC को रेफर करें।';
  }
  if (language === 'mr') {
    return 'माफ करा, मी औषधांची मात्रा किंवा नावांबद्दल सल्ला देऊ शकत नाही. कृपया PHC डॉक्टरांचा सल्ला घ्या. शंका असल्यास PHC ला रेफर करा.';
  }
  if (language === 'ta') {
    return 'மன்னிக்கவும், மருந்து அளவு அல்லது மருந்து பெயர்கள் குறித்து என்னால் ஆலோசனை வழங்க முடியாது. தயவுசெய்து PHC மருத்துவரை அணுகவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.';
  }
  return 'Sorry, I cannot advise on medicine doses or medicine names. Please consult the PHC doctor. If in doubt, refer to the PHC.';
}

export function isVisitSummaryQuery(q) {
  return /flagged|today'?s?\s+visit|summarize|summary|next\s+steps|सारांश|आज.*विज़िट|फ्लैग|आजच्या.*भेटी|இன்றைய|சுருக்க|ఈ\s*రోజు.*సందర్శన/i.test(
    q,
  );
}

const MULTILINGUAL_SYNONYMS = [
  {
    re: /गर्भावस्था|गर्भवती|गरोदर|கர்ப்ப|గర్భ|pregnant|pregnancy|garbh|anc|trimester|bleeding|raktsrav|खून|रक्तस्राव|रक्तस्त्राव|swelling|सूजन|सुज|blurred\s*vision|fits|convulsion|bp\b|blood\s*pressure|high\s*risk|pmsma|caesarean|c-section|twin/i,
    extra: 'anc pregnancy high risk danger signs vaginal bleeding blurred vision convulsions bp 140 90 pmsma routine birth preparedness',
  },
  {
    re: /पीली|पीलिया|पिवळ|மஞ்சள்|పసుపు|jaundice|yellow|नवजात|शिशु|बाळ|பிறந்த|పాప|newborn|neonat|hbnc|cord|नाभि|नाळ|kmc|kangaroo|कंगारू|colostrum|खीस|latch|attach|bath|नहला|low\s*birth|lbw/i,
    extra: 'newborn hbnc yellow palms soles eyes jaundice cord chlorhexidine kmc kangaroo low birth weight colostrum attachment bath',
  },
  {
    re: /दस्त|जुलाब|கழிச்சல்|విరేచన|diarrh|loose\s*stool|ors|ओआरएस|dehydrat|उल्टी|vomit|zinc|cough|खांसी|खोकला|breathing|सांस|pneumonia|निमोनिया|chest\s*indraw/i,
    extra: 'child diarrhoea diarrhea ors litre zinc dehydration sunken eyes fast breathing pneumonia chest indrawing general danger signs',
  },
  {
    re: /प्रसव|डिलीवरी|बाळंतपण|பிரசவ|ప్రసవ|postnatal|postpartum|delivery|after\s*birth|mastitis|engorg|breast\s*pain|स्तन|nipple|foul\s*discharge|baby\s*blues|depression/i,
    extra: 'postnatal mother delivery heavy bleeding foul discharge fever breast engorgement mastitis cracked nipples wound blues depression',
  },
  {
    re: /vaccin|immuni|uip|pentavalent|bcg|opv|hepb|measles|mr-1|mr-2|rotavirus|pcv|fipv|aefi|missed\s*dose|drop.?out|टीका|लस|लसीकरण|தடுப்பூசி|టీకా/i,
    extra: 'immunisation schedule vaccine uip bcg opv pentavalent measles vitamin a missed doses delay aefi reactions messages',
  },
  {
    re: /anaemia|anemia|haemoglobin|hemoglobin|\bhb\b|ifa|iron|calcium|albendazole|deworm|आयरन|खून\s*की\s*कमी|रक्तक्षय|एनीमिया|हिमोग्लोबिन|இரத்த\s*சோகை|రక్తహీనత|stool|black\s*stool|tea|milk|wifs/i,
    extra: 'anaemia haemoglobin hb 7 11 ifa iron folic acid calcium tea milk lemon black stools albendazole deworming nutrition wifs',
  },
  {
    re: /malnutri|muac|\bsam\b|\bmam\b|oedema|swollen\s*feet|nrc|कुपोषण|complementary|खिलाना|ऊपरी\s*आहार|khichdi|weaning|growth|weight/i,
    extra: 'malnutrition muac red 11.5 yellow 12.5 sam mam oedema nrc growth monitoring complementary feeding 6 months khichdi',
  },
  {
    re: /\btb\b|tuberculosis|sputum|nikshay|टीबी|तपेदिक|क्षय|बलगम|malaria|dengue|मलेरिया|डेंगू|चिकनगुनिया|डेंग्यू|dog\s*bite|animal\s*bite|rabies|कुत्ते|कुत्रा|நாய்|కుక్క|snake\s*bite|सांप|साप|பாம்பு|పాము|mosquito|handwash/i,
    extra: 'tb tuberculosis sputum nikshay cough 2 weeks malaria dengue rdt fever rash bleeding dog bite rabies wash soap snake bite asv 108',
  },
  {
    re: /jsy|jssk|108|102|vhnd|vhsnd|mcp\s*card|asha\s*kit|anmol|rch|योजना|एम्बुलेंस|किट|अंगनवाडी|entitle|transport|ambulance|incentive|register|birth\s*registr/i,
    extra: 'jsy jssk 108 102 ambulance transport free delivery diet diagnostics pmsma vhnd asha kit mcp card anmol rch register birth certificate',
  },
  {
    re: /family\s*plan|contracept|antara|chhaya|mala|cut|copper.?t|iucd|ppiucd|condom|nirodh|lam|sterilis|vasectom|tubectom|menstru|period|sanitary|adolescent|rksk|परिवार\s*नियोजन|गर्भनिरोधक|माहवारी|मासिक/i,
    extra: 'family planning spacing 3 years lam condoms nirodh chhaya mala-n antara injectable iucd cut ppiucd sterilisation nsv menstrual hygiene pads',
  },
  {
    re: /खतरे|संकेत|धोका|அபாய|ప్రమాద|danger|warning|refer|phc|hospital/i,
    extra: 'danger signs refer phc hospital 108',
  },
];

export function expandQuery(question) {
  const extras = [];
  for (const rule of MULTILINGUAL_SYNONYMS) {
    if (rule.re.test(question)) extras.push(rule.extra);
  }
  return extras.length > 0 ? `${question} ${extras.join(' ')}` : question;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'what', 'when', 'how', 'why', 'who', 'with', 'from',
  'that', 'this', 'have', 'has', 'had', 'can', 'should', 'does', 'did', 'will',
  'tell', 'about', 'there', 'into', 'than', 'then', 'your', 'her', 'his', 'she',
  'not', 'but', 'any', 'all', 'use', 'used', 'give', 'take', 'get',
]);

export function tokenize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export function scoreText(query, text, heading = '') {
  const qTokens = new Set(tokenize(query));
  if (qTokens.size === 0) return 0;
  const tTokens = tokenize(text);
  const hTokens = new Set(tokenize(heading));
  const tCounts = new Map();
  for (const t of tTokens) tCounts.set(t, (tCounts.get(t) || 0) + 1);

  let score = 0;
  for (const q of qTokens) {
    if (hTokens.has(q)) score += 2.2;
    if (tCounts.has(q)) {
      score += 1 + Math.log(1 + tCounts.get(q));
      continue;
    }
    if (q.length >= 4) {
      for (const t of tCounts.keys()) {
        if (t.length >= 4 && (t.startsWith(q) || q.startsWith(t))) {
          score += 0.6;
          break;
        }
      }
    }
  }
  return score;
}

function splitSections(doc) {
  const rawSections = doc.text.split(/\n(?=##\s)/);
  const sections = [];
  for (const raw of rawSections) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n');
    const heading = lines[0].replace(/^#+\s*/, '').trim();
    if (/^what asha voice will not do$/i.test(heading)) continue;
    sections.push({
      source: doc.source,
      heading,
      body: trimmed,
    });
  }
  return sections;
}

export function retrieveSections(question, docs, k = 3) {
  if (!Array.isArray(docs) || docs.length === 0) return [];
  const expanded = expandQuery(question);
  const rawTokens = tokenize(question);
  const allSections = docs.flatMap(splitSections);

  return allSections
    .map((sec) => {
      // Score raw user tokens higher so exact queries beat broad synonym matches
      const rawScore = scoreText(question, sec.body, sec.heading) * 2.0;
      const expandedScore = rawTokens.length > 0 ? scoreText(expanded, sec.body, sec.heading) * 0.45 : 0;
      return {
        ...sec,
        score: rawScore + expandedScore,
      };
    })
    .filter((s) => s.score > 0.8)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function retrieveDocs(question, docs, k = 3) {
  if (!Array.isArray(docs) || docs.length === 0) return [];
  const topSections = retrieveSections(question, docs, 8);
  const bySource = new Map();
  for (const sec of topSections) {
    const prev = bySource.get(sec.source) || 0;
    bySource.set(sec.source, Math.max(prev, sec.score));
  }
  return docs
    .map((d) => ({ ...d, score: bySource.get(d.source) || 0 }))
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

function cleanSectionText(body) {
  return body
    .replace(/^#+\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/^-\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatSectionsAnswer(sections, speed = 'general') {
  const limit = speed === 'fast' ? 1 : 2;
  const maxChars = speed === 'fast' ? 480 : 920;
  const picked = sections.slice(0, limit).map((s) => cleanSectionText(s.body));
  let combined = picked.join('\n\n').trim();
  if (combined.length > maxChars) {
    // Cut on a line boundary if possible instead of mid-word
    const slice = combined.slice(0, maxChars);
    const lastNewline = slice.lastIndexOf('\n');
    combined = (lastNewline > maxChars * 0.55 ? slice.slice(0, lastNewline) : slice).trim();
  }
  return /refer to the phc/i.test(combined)
    ? combined
    : `${combined}\n\nIf in doubt, refer to the PHC.`;
}

function localGuideIntro(language, sources) {
  const srcList = sources.join(', ');
  if (language === 'hi') return `स्थानीय गाइड (${srcList}) से जानकारी:\n`;
  if (language === 'mr') return `स्थानिक मार्गदर्शक (${srcList}) मधून माहिती:\n`;
  if (language === 'ta') return `உள்ளூர் வழிகாட்டி (${srcList}) தகவல்:\n`;
  if (language === 'te') return `స్థానిక గైడ్ (${srcList}) నుండి సమాచారం:\n`;
  return '';
}

function localizedNoMatch(language) {
  if (language === 'hi') {
    return 'स्थानीय गाइड में इसका सटीक उत्तर नहीं मिला। आप गर्भावस्था (ANC), प्रसव के बाद, नवजात (HBNC/KMC), बच्चे के दस्त/ORS, टीकाकरण, एनीमिया, टीबी/बुखार, कुत्ते/सांप काटने या JSY/108 के बारे में पूछ सकती हैं। संदेह हो तो PHC को रेफर करें।';
  }
  if (language === 'mr') {
    return 'स्थानिक मार्गदर्शकात याचे अचूक उत्तर सापडले नाही. तुम्ही गरोदरपण (ANC), प्रसूतीनंतर, नवजात (HBNC/KMC), जुलाब/ORS, लसीकरण, रक्तक्षय, टीबी/ताप, कुत्रा/साप चावणे किंवा JSY/108 बद्दल विचारू शकता. शंका असल्यास PHC ला रेफर करा.';
  }
  if (language === 'ta') {
    return 'உள்ளூர் வழிகாட்டியில் இதற்கான சரியான பதில் இல்லை. கர்ப்பம் (ANC), பிரசவத்திற்குப் பின், பிறந்த குழந்தை (HBNC/KMC), வயிற்றுப்போக்கு/ORS, தடுப்பூசி, இரத்த சோகை, TB/காய்ச்சல் அல்லது JSY/108 பற்றி கேட்கலாம். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.';
  }
  if (language === 'te') {
    return 'స్థానిక గైడ్‌లో దీనికి ఖచ్చితమైన సమాధానం దొరకలేదు. మీరు గర్భధారణ (ANC), ప్రసవం తర్వాత, నవజాత శిశువు (HBNC/KMC), విరేచనాలు/ORS, టీకాలు, రక్తహీనత, TB/జ్వరం లేదా JSY/108 గురించి అడగవచ్చు. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.';
  }
  return 'I could not find an exact match in the local ASHA guides (covered topics: ANC, postnatal care, newborn/HBNC/KMC, child ORS/MUAC/breathing, immunisation, anaemia/nutrition, TB/malaria/bites, JSY/JSSK/108, and family planning). If in doubt, refer to the PHC.';
}

export function answerLocallyFromDocs({ question, language = 'en', speed = 'general', visitContext, docs = [] }) {
  if (isRefused(question)) {
    return {
      answer: refusalAnswer(language),
      sources: [],
      refused: true,
      mode: 'refused',
    };
  }

  if (visitContext && isVisitSummaryQuery(question)) {
    return {
      answer: formatVisitSummaryGuidance(visitContext, language),
      sources: [],
      mode: 'offline',
    };
  }

  const regional = getRegionalOfflineGuidance(question, language);
  const topSections = retrieveSections(question, docs, 2);

  // For non-English UI, prefer curated native-language guidance when matched,
  // otherwise surface the best knowledge-base section with a localized header.
  if (language !== 'en') {
    if (regional) {
      return {
        answer: regional.answer,
        sources: regional.sources,
        mode: 'offline',
      };
    }
    if (topSections.length > 0) {
      const sources = [...new Set(topSections.map((s) => s.source))];
      return {
        answer: `${localGuideIntro(language, sources)}${formatSectionsAnswer(topSections, speed)}`,
        sources,
        mode: 'offline',
      };
    }
    return {
      answer: localizedNoMatch(language),
      sources: [],
      mode: 'offline',
    };
  }

  // In English, prefer exact high-confidence markdown sections so detailed questions
  // (e.g. ORS mixing ratios, MUAC bands, JSSK entitlements, attachment signs, Day 42)
  // get full guideline answers directly from src/knowledge/*.md.
  if (topSections.length > 0 && topSections[0].score >= 2.2) {
    const sources = [...new Set(topSections.map((s) => s.source))];
    return {
      answer: formatSectionsAnswer(topSections, speed),
      sources,
      mode: 'offline',
    };
  }

  if (regional) {
    return {
      answer: regional.answer,
      sources: regional.sources,
      mode: 'offline',
    };
  }

  if (topSections.length > 0) {
    const sources = [...new Set(topSections.map((s) => s.source))];
    return {
      answer: formatSectionsAnswer(topSections, speed),
      sources,
      mode: 'offline',
    };
  }

  return {
    answer: localizedNoMatch('en'),
    sources: [],
    mode: 'offline',
  };
}
