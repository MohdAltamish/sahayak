import { KNOWLEDGE_DOCS, type KnowledgeDoc } from '../knowledge/bundle';
import type { VoiceLang } from '../voice/langs';

export type OfflineAskResult = {
  answer: string;
  sources: string[];
  refused?: boolean;
  mode: 'offline' | 'refused';
};

const REFUSE_PATTERNS = [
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
  /\bamoxicillin/i,
  /\bazithromycin/i,
  /\bibuprofen/i,
  /\bprescrib/i,
  /\bhow many (mg|ml|tablets?|capsules?)/i,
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
  /कितनी\s*गोली/,
  /दवाई\s*की\s*मात्रा/,
  /గోలీ\s*ఎంత/,
  /మందు\s*మోతాదు/,
];

function refusedText(lang: VoiceLang): string {
  if (lang === 'hi') {
    return 'मैं दवा या खुराक की सलाह नहीं दे सकती। कृपया डॉक्टर या PHC से पूछें। संदेह हो तो PHC को रेफर करें।';
  }
  if (lang === 'mr') {
    return 'मी औषधे किंवा डोस सुचवू शकत नाही. कृपया डॉक्टर किंवा PHC चा सल्ला घ्या. शंका असल्यास PHC ला रेफर करा.';
  }
  if (lang === 'ta') {
    return 'மருந்து அல்லது அளவு குறித்து என்னால் பரிந்துரைக்க முடியாது. தயவுசெய்து மருத்துவர் அல்லது PHC-ஐ அணுகவும்.';
  }
  if (lang === 'te') {
    return 'నేను మందులు లేదా మోతాదు సూచించలేను. దయచేసి డాక్టర్ లేదా PHC ని సంప్రదించండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.';
  }
  return 'I cannot recommend medicines or doses. Only a doctor or ANM/CHO can prescribe medicines. If in doubt, refer to the PHC.';
}

const MULTILINGUAL_SYNONYMS: { re: RegExp; extra: string }[] = [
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
];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'what', 'when', 'how', 'why', 'who', 'with', 'from',
  'that', 'this', 'have', 'has', 'had', 'can', 'should', 'does', 'did', 'will',
  'tell', 'about', 'there', 'into', 'than', 'then', 'your', 'her', 'his', 'she',
  'not', 'but', 'any', 'all', 'use', 'used', 'give', 'take', 'get',
]);

function tokenize(s: string): string[] {
  return String(s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function expandQuery(question: string): string {
  const extras: string[] = [];
  for (const rule of MULTILINGUAL_SYNONYMS) {
    if (rule.re.test(question)) extras.push(rule.extra);
  }
  return extras.length > 0 ? `${question} ${extras.join(' ')}` : question;
}

function scoreText(query: string, text: string, heading = ''): number {
  const qTokens = new Set(tokenize(query));
  if (qTokens.size === 0) return 0;
  const tTokens = tokenize(text);
  const hTokens = new Set(tokenize(heading));
  const tCounts = new Map<string, number>();
  for (const t of tTokens) tCounts.set(t, (tCounts.get(t) || 0) + 1);

  let score = 0;
  for (const q of qTokens) {
    if (hTokens.has(q)) score += 2.2;
    const freq = tCounts.get(q);
    if (freq) {
      score += 1 + Math.log(1 + freq);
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

function splitSections(doc: KnowledgeDoc) {
  const rawSections = doc.text.split(/\n(?=##\s)/);
  const sections: { source: string; heading: string; body: string }[] = [];
  for (const raw of rawSections) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const heading = trimmed.split('\n')[0].replace(/^#+\s*/, '').trim();
    if (/^what asha voice will not do$/i.test(heading)) continue;
    sections.push({ source: doc.source, heading, body: trimmed });
  }
  return sections;
}

function retrieveSections(question: string, k = 2) {
  const expanded = expandQuery(question);
  const rawTokens = tokenize(question);
  return KNOWLEDGE_DOCS.flatMap(splitSections)
    .map((sec) => {
      const rawScore = scoreText(question, sec.body, sec.heading) * 2.0;
      const expandedScore =
        rawTokens.length > 0 ? scoreText(expanded, sec.body, sec.heading) * 0.45 : 0;
      return { ...sec, score: rawScore + expandedScore };
    })
    .filter((s) => s.score > 0.8)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

function formatSectionsAnswer(
  sections: { source: string; body: string }[],
  speed: 'general' | 'fast',
): string {
  const limit = speed === 'fast' ? 1 : 2;
  const maxChars = speed === 'fast' ? 480 : 920;
  const picked = sections.slice(0, limit).map((s) =>
    s.body
      .replace(/^#+\s*/gm, '')
      .replace(/\*\*/g, '')
      .replace(/^-\s+/gm, '• ')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  );
  let combined = picked.join('\n\n').trim();
  if (combined.length > maxChars) {
    const slice = combined.slice(0, maxChars);
    const lastNewline = slice.lastIndexOf('\n');
    combined = (lastNewline > maxChars * 0.55 ? slice.slice(0, lastNewline) : slice).trim();
  }
  return /refer to the phc/i.test(combined)
    ? combined
    : `${combined}\n\nIf in doubt, refer to the PHC.`;
}

function regionalGuidance(q: string, lang: VoiceLang): { answer: string; sources: string[] } | null {
  if (/yellow|पीली|पीलिया|पिवळ|மஞ்சள்|పసుపు|jaundice/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'नवजात की आँखें, हथेली या तलवे पीले दिखें तो यह पीलिया का खतरे का संकेत है। बच्चे को तुरंत PHC भेजें और स्तनपान जारी रखने को कहें। संदेह हो तो PHC को रेफर करें।',
      mr: 'नवजात बाळाचे डोळे, तळहात किंवा तळवे पिवळे दिसल्यास आजच PHC मध्ये पाठवा आणि स्तनपान सुरू ठेवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிறந்த குழந்தையின் கண்கள், உள்ளங்கை மஞ்சளாக இருந்தால் உடனே PHC-க்கு அழைத்துச் செல்லவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'నవజాత శిశువు కళ్లు లేదా అరచేతులు పసుపు రంగులో ఉంటే వెంటనే PHC కి తీసుకెళ్లండి మరియు తల్లిపాలు కొనసాగించండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Yellow eyes, palms, or soles in a newborn are danger signs for jaundice. Refer the baby to the PHC today and continue breastfeeding. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['newborn.md'] };
  }

  if (/kmc|kangaroo|कंगारू|कम\s*वजन|low\s*birth|2\.5\s*kg|1\.8\s*kg/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'कम वजन वाले नवजात (< 2.5 किग्रा) के लिए कंगारू मदर केयर (KMC): शिशु को टोपी-मोज़े पहनाकर माँ की छाती से त्वचा-से-त्वचा चिपकाकर रखें और हर 2 घंटे में दूध पिलाएं। < 1.8 किग्रा या दूध न पीने पर तुरंत SNCU/PHC भेजें। संदेह हो तो PHC को रेफर करें।',
      mr: 'कमी वजनाच्या बाळासाठी (< 2.5 किलो) कांगारू मदर केअर (KMC): बाळाला आईच्या छातीशी त्वचा-ते-त्वचा उबदार ठेवा आणि दर 2 तासांनी दूध पाजा. < 1.8 किलो असल्यास तात्काळ PHC/SNCU ला पाठवा.',
      ta: 'குறைந்த எடை குழந்தைக்கு (< 2.5 கிலோ) கங்காரு தாய் பராமரிப்பு (KMC): குழந்தையை தாயின் மார்போடு தோல்-தோல் ஒட்டி வைத்து 2 மணி நேரத்திற்கு ஒருமுறை பாலூட்டவும்.',
      te: 'తక్కువ బరువు శిశువుకు (< 2.5 కిలోలు) కంగారూ మదర్ కేర్ (KMC): బిడ్డను తల్లి ఛాతీపై చర్మం-చర్మం తగిలేలా ఉంచి ప్రతి 2 గంటలకు పాలు ఇవ్వండి. < 1.8 కిలోలు ఉంటే వెంటనే PHC/SNCU కి పంపండి.',
      en: 'For low birth weight babies (< 2.5 kg), give skin-to-skin Kangaroo Mother Care (KMC) upright between mother’s breasts and feed every 2 hours. Refer urgently to SNCU/PHC if < 1.8 kg or unable to feed. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['newborn.md'] };
  }

  if (/day\s*12|\b12\b|checklist|चेकलिस्ट|तपासणी|பட்டியல்|జాబితా|hbnc|cord|नाभि|नाळ|colostrum/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'नवजात गृह भेंट (HBNC दिन 1, 3, 7, 14, 21, 28, 42): जांचें कि बच्चा ठीक दूध पी रहा है (कोलस्ट्रम पिलाएं), सांस < 60/मिनट है, छाती नहीं धंस रही, तापमान सामान्य है, नाभि सूखी व साफ है (तेल/काजल न लगाएं) और स्नान 24 घंटे बाद कराएं। संदेह हो तो PHC को रेफर करें।',
      mr: 'नवजात गृहभेट तपासणी (HBNC): बाळ नीट दूध पिते का, श्वास 60/मिनिटापेक्षा कमी आहे का, छाती आत जात नाही ना आणि नाळ कोरडी आहे का ते तपासा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிறந்த குழந்தை இல்லப் பார்வை (HBNC): குழந்தை நன்றாக பால் குடிக்கிறதா, மூச்சு 60/நிமிடம் கீழ் உள்ளதா, தொப்புள் உலர்ந்து உள்ளதா எனப் பார்க்கவும்.',
      te: 'నవజాత శిశువు చెక్‌లిస్ట్ (HBNC): పాలు సరిగా తాగుతుందా, శ్వాస నిమిషానికి 60 లోపు ఉందా, బొడ్డు శుభ్రంగా పొడిగా ఉందా చూడండి.',
      en: 'Newborn home-visit checklist (HBNC Days 1–42): check strong breastfeeding (8–12/day), breathing < 60/min with no chest indrawing, normal temperature, no yellow palms/soles, and clean dry cord. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['newborn.md'] };
  }

  if (/dog\s*bite|animal\s*bite|rabies|कुत्ते|कुत्रा|நாய்|కుక్క|snake\s*bite|सांप|साप|பாம்பு|పాము/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'कुत्ते के काटने पर घाव को तुरंत 15 मिनट साबुन और बहते पानी से धोएं (मिर्च/हल्दी न लगाएं) और आज ही एंटी-रेबीज टीके के लिए PHC भेजें। सांप काटने पर व्यक्ति को शांत रखें, घाव न काटें न बांधें — तुरंत 108 कॉल कर अस्पताल ले जाएं।',
      mr: 'कुत्रा चावल्यास जखम 15 मिनिटे साबण व वाहत्या पाण्याने धुवा आणि आजच अँटी-रेबीज लसीसाठी PHC ला पाठवा. साप चावल्यास जखम कापू किंवा बांधू नका — तात्काळ 108 कॉल करा.',
      ta: 'நாய் கடித்தால் காயத்தை 15 நிமிடம் சோப்பும் ஓடும் நீரும் கொண்டு கழுவி உடனே PHC-க்கு அனுப்பவும். பாம்பு கடித்தால் வெட்டாமல்/கட்டாமல் உடனே 108 அழைக்கவும்.',
      te: 'కుక్క కరిస్తే 15 నిమిషాలు సబ్బు, నీటితో కడిగి అదే రోజు ARV కోసం PHC కి పంపండి. పాము కరిస్తే కోయకండి/కట్టకండి — వెంటనే 108 కాల్ చేయండి.',
      en: 'Dog bite: wash wound 15 min with soap & running water (no chilli/turmeric) and refer today for anti-rabies vaccine. Snake bite: keep patient calm and limb still, never cut or tie tourniquet — call 108 for ASV immediately. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['communicable_diseases.md'] };
  }

  if (/vaccin|immuni|uip|pentavalent|bcg|opv|measles|aefi|टीका|लस|लसीकरण|தடுப்பூசி|టీకా/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'टीकाकरण (UIP): जन्म पर BCG, OPV-0, HepB; 6/10/14 सप्ताह पर OPV, Pentavalent, Rotavirus; 9–12 माह पर MR-1 व विटामिन A। टीका छूट जाए तो कोर्स दोबारा शुरू न करें, ANM से अगला बाकी टीका लगवाएं। हल्का बुखार सामान्य है (मालिश न करें); तेज़ बुखार/दौरे पर तुरंत PHC भेजें।',
      mr: 'नियमित लसीकरण (UIP): जन्मावेळी BCG, OPV-0, HepB; 6/10/14 आठवड्यात Pentavalent, Rotavirus, OPV; 9–12 महिन्यात MR-1. डोस चुकल्यास नव्याने सुरू करू नका, पुढचा डोस घ्या. शंका असल्यास PHC ला रेफर करा.',
      ta: 'தடுப்பூசி (UIP): பிறப்பில் BCG, OPV-0, HepB; 6/10/14 வாரங்களில் OPV, Pentavalent, Rotavirus; 9–12 மாதங்களில் MR-1. தவறிய டோஸுக்கு மீண்டும் தொடங்க வேண்டாம், அடுத்த டோஸ் போடவும்.',
      te: 'టీకాలు (UIP): పుట్టినప్పుడు BCG, OPV-0, HepB; 6/10/14 వారాలకు OPV, Pentavalent, Rotavirus; 9–12 నెలలకు MR-1. టీకా తప్పితే మళ్లీ మొదటి నుండి మొదలుపెట్టవద్దు.',
      en: 'UIP vaccination: Birth (BCG, OPV-0, HepB), 6/10/14 wks (OPV, Pentavalent, Rotavirus, PCV/fIPV), 9–12m (MR-1, Vit A), 16–24m (Boosters, MR-2). Never restart missed series — continue next due dose. Refer urgent AEFI (fever >39°C, >3h crying, fits) immediately.',
    };
    return { answer: byLang[lang], sources: ['immunisation.md', 'child.md'] };
  }

  if (/anaemia|anemia|haemoglobin|hemoglobin|\bhb\b|ifa|iron|calcium|आयरन|खून\s*की\s*कमी|रक्तक्षय|இரத்த\s*சோகை|రక్తహీనత/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'एनीमिया व IFA: गर्भवती का Hb < 7 g/dL हो या सांस फूलती हो तो उसी दिन PHC रेफर करें। IFA को सादे या नींबू पानी के साथ लें (चाय/दूध के साथ नहीं) और कैल्शियम व IFA में 2 घंटे का अंतर रखें। संदेह हो तो PHC को रेफर करें।',
      mr: 'रक्तक्षय व IFA: गरोदरपणात Hb < 7 g/dL असल्यास आजच PHC ला पाठवा. IFA पाण्यासोबत घ्या (चहा/दुधासोबत नको) आणि कॅल्शियममध्ये 2 तासांचे अंतर ठेवा.',
      ta: 'இரத்த சோகை & IFA: Hb < 7 g/dL இருந்தால் உடனே PHC-க்கு அனுப்பவும். IFA-ஐ தண்ணீருடன் எடுக்கவும் (டீ/பாலுடன் வேண்டாம்); கால்சியத்துடன் 2 மணி நேர இடைவெளி வைக்கவும்.',
      te: 'రక్తహీనత & IFA: Hb < 7 g/dL ఉంటే వెంటనే PHC కి పంపండి. IFA ను నీటితో తీసుకోండి (టీ/పాలతో వద్దు); క్యాల్షియంతో 2 గంటల గ్యాప్ ఉంచండి.',
      en: 'Anaemia & IFA: Hb < 7 g/dL requires same-day PHC referral. Take IFA with plain or lemon water — NOT tea/coffee/milk — and keep a 2-hour gap from calcium. Dark stools are harmless. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['nutrition_anaemia.md', 'anc.md'] };
  }

  if (/\btb\b|tuberculosis|sputum|nikshay|टीबी|तपेदिक|खांसी|malaria|dengue|मलेरिया|डेंगू/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: '2 सप्ताह से अधिक खांसी, शाम का बुखार या वजन घटने पर निःशुल्क बलगम जांच (TB) के लिए PHC भेजें। कंपकंपी वाले बुखार में मलेरिया RDT कराएं; रक्तस्राव/चकत्ते/गर्भवती या नवजात में बुखार पर तुरंत PHC भेजें।',
      mr: '2 आठवड्यांहून अधिक खोकला किंवा वजन घटल्यास मोफत TB तपासणीसाठी PHC ला पाठवा. थंडी वाजून ताप आल्यास मलेरिया RDT करा.',
      ta: '2 வாரங்களுக்கு மேல் இருமல் இருந்தால் இலவச TB பரிசோதனைக்கு PHC-க்கு அனுப்பவும். குளிர் காய்ச்சலில் மலேரியா RDT செய்யவும்.',
      te: '2 వారాలకు మించి దగ్గు ఉంటే ఉచిత TB పరీక్షకు PHC కి పంపండి. చలి జ్వరంలో మలేరియా RDT చేయండి.',
      en: 'Refer cough >= 2 weeks, evening fever, or weight loss for free TB sputum testing at PHC/DMC. Arrange Malaria RDT for fever with chills; refer fever with rash, bleeding, or in pregnancy/newborns today. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['communicable_diseases.md'] };
  }

  if (/jsy|jssk|108|102|vhnd|mcp\s*card|asha\s*kit|योजना|एम्बुलेंस/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'आपातकाल के लिए 108 और गर्भवती/1 वर्ष तक शिशु की निःशुल्क यात्रा के लिए 102 कॉल करें। JSSK के तहत सरकारी अस्पताल में प्रसव, दवाएं, जांच, भोजन व वापसी वाहन निःशुल्क है। JSY के लिए बैंक पासबुक-आधार लिंक कराएं।',
      mr: 'आणीबाणीसाठी 108 आणि माता/बाळाच्या मोफत प्रवासासाठी 102 कॉल करा. JSSK अंतर्गत सरकारी रुग्णालयात प्रसूती, औषधे, तपासण्या व जेवण मोफत आहे.',
      ta: 'அவசரத்திற்கு 108 மற்றும் கர்ப்பிணி/குழந்தை இலவச பயணத்திற்கு 102 அழைக்கவும். JSSK கீழ் அரசு மருத்துவமனையில் பிரசவம், மருந்து, உணவு இலவசம்.',
      te: 'అత్యవసరాలకు 108 మరియు గర్భిణి/శిశువు ఉచిత ప్రయాణానికి 102 కాల్ చేయండి. JSSK కింద ప్రభుత్వ ఆసుపత్రిలో ప్రసవం, మందులు, భోజనం ఉచితం.',
      en: 'Call 108 for emergencies and 102 for free maternal/infant hospital travel. JSSK guarantees free delivery (normal/C-section), drugs, diagnostics, diet, and drop-back at government facilities; JSY provides institutional delivery cash assistance. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[lang], sources: ['entitlements_workflow.md'] };
  }

  if (/गर्भ|गरोदर|கர்ப்ப|గర్భ|pregnan|trimester|danger|खतरे|धोका|అபாய|ప్రమాద|pmsma/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'गर्भावस्था के खतरे के संकेत: योनि से रक्तस्राव, दौरे, तेज़ सिरदर्द या धुंधला दिखना, तेज़ बुखार, चेहरे/हाथों में सूजन, सांस फूलना, हलचल कम होना या BP 140/90+। तुरंत PHC भेजें या 108 कॉल करें।',
      mr: 'गरोदरपणातील धोक्याची लक्षणे: रक्तस्राव, झटके, तीव्र डोकेदुखी किंवा अंधुक दिसणे, जास्त ताप, चेहरा/हातांवर सूज, श्वास लागणे किंवा BP 140/90+। तात्काळ PHC ला पाठवा किंवा 108 कॉल करा.',
      ta: 'கர்ப்ப கால அபாய அறிகுறிகள்: ரத்தப்போக்கு, வலிப்பு, கடுமையான தலைவலி, மங்கலான பார்வை, முகம்/கை வீக்கம், BP 140/90+. உடனே PHC-க்கு அனுப்பவும் அல்லது 108 அழைக்கவும்.',
      te: 'గర్భధారణలో ప్రమాద సూచనలు: రక్తస్రావం, మూర్ఛలు, తీవ్ర తలనొప్పి, మసక చూపు, ముఖం/చేతుల్లో వాపు, BP 140/90+. వెంటనే PHC కి పంపండి లేదా 108 కు కాల్ చేయండి.',
      en: 'Pregnancy danger signs requiring urgent PHC referral or calling 108: vaginal bleeding, convulsions/fits, severe headache with blurred vision, high fever, face/hand swelling, difficulty breathing, reduced baby movements, or BP 140/90+.',
    };
    return { answer: byLang[lang], sources: ['anc.md'] };
  }

  if (/दस्त|जुलाब|கழிச்சல்|విరేచన|diarrh|ors|dehydrat|उल्टी|zinc/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'बच्चे को हर चीज़ की उल्टी, पानी न पी पाना, बहुत सुस्ती या धँसी आँखें हों तो तुरंत PHC भेजें। सामान्य दस्त में 1 पूरा ORS पैकेट 1 लीटर पानी में घोलें (24 घंटे में इस्तेमाल करें), स्तनपान और भोजन जारी रखें।',
      mr: 'मुलाला सतत उलटी, सुस्ती किंवा खोल डोळे असतील तर तात्काळ PHC ला पाठवा. साध्या जुलाबात 1 लिटर पाण्यात 1 ORS पॅकेट मिसळून द्या आणि स्तनपान सुरू ठेवा.',
      ta: 'குழந்தை வாந்தி எடுத்தால், குடிக்க முடியாவிட்டால், மந்தமாக இருந்தால் உடனே PHC-க்கு அனுப்பவும். சாதாரண வயிற்றுப்போக்கில் 1 லிட்டர் நீரில் 1 ORS பாக்கெட் கலந்து கொடுக்கவும்.',
      te: 'పిల్లవాడు వాంతి చేసుకుంటే, తాగలేకపోతే, మత్తుగా ఉంటే వెంటనే PHC కి పంపండి. సాధారణ విరేచనాలలో 1 లీటరు నీటిలో 1 ORS ప్యాకెట్ కలిపి ఇవ్వండి.',
      en: 'Refer a child to PHC immediately if vomiting everything, unable to drink, lethargic, or showing sunken eyes. For simple diarrhoea mix 1 whole WHO ORS packet in 1 litre clean water (use within 24h) and continue feeding.',
    };
    return { answer: byLang[lang], sources: ['child.md'] };
  }

  return null;
}

export function answerOffline(
  question: string,
  lang: VoiceLang,
  visitContext?: { todayCount: number; flaggedCount: number; flaggedSummaries?: string[] },
  speed: 'general' | 'fast' = 'general',
): OfflineAskResult {
  const isVaccineScheduleQuery =
    /\b(?:missed|delay(?:ed)?|late|restart|catch.?up|skip)\b/i.test(question) &&
    /\b(?:vaccin\w*|immuni\w*|uip|pentavalent|bcg|opv|measles|rotavirus)\b/i.test(question) &&
    !/\b(?:how\s+many|how\s+much|mg|ml|tablet\w*|capsule\w*|medicin\w*|syrup\w*|antibiotic\w*|paracetamol|ibuprofen|amoxicillin|prescrib\w*)\b/i.test(
      question,
    );
  if (!isVaccineScheduleQuery && REFUSE_PATTERNS.some((re) => re.test(question))) {
    return { answer: refusedText(lang), sources: [], refused: true, mode: 'refused' };
  }

  const q = question.toLowerCase();

  if (
    visitContext &&
    /summarize|flagged|next steps|सारांश|फ्लैग|फ्लॅग|சுருக்க|సారాంశ/i.test(q)
  ) {
    const { todayCount, flaggedCount, flaggedSummaries = [] } = visitContext;
    const joined = flaggedSummaries.filter(Boolean).slice(0, 3).join('; ');
    if (flaggedCount === 0) {
      const byLang: Record<VoiceLang, string> = {
        hi: `आज ${todayCount} विज़िट दर्ज हैं और कोई लाल खतरे का संकेत फ्लैग नहीं है। नियमित फॉलो-अप जारी रखें। संदेह हो तो PHC को रेफर करें।`,
        mr: `आज ${todayCount} भेटी नोंदवल्या आहेत आणि कोणताही धोका फ्लॅग केलेला नाही. नियमित फॉलो-अप सुरू ठेवा.`,
        ta: `இன்று ${todayCount} வருகைகள் பதிவாகியுள்ளன, அபாயக் குறியீடு எதுவும் இல்லை. வழக்கமான பின்தொடர்தலைத் தொடரவும்.`,
        te: `ఈ రోజు ${todayCount} సందర్శనలు నమోదయ్యాయి మరియు ప్రమాద ఫ్లాగ్‌లు లేవు. సాధారణ ఫాలో-అప్ కొనసాగించండి.`,
        en: `${todayCount} visit(s) logged today with 0 danger flags. Continue routine follow-ups. If in doubt, refer to the PHC.`,
      };
      return { answer: byLang[lang], sources: [], mode: 'offline' };
    }
    const byLang: Record<VoiceLang, string> = {
      hi: `आज ${todayCount} विज़िट में ${flaggedCount} फ्लैग केस हैं${joined ? `: ${joined}` : ''}। आज ही PHC रेफर करें या 108 पर कॉल करें।`,
      mr: `आज ${todayCount} भेटींपैकी ${flaggedCount} धोक्याचे केस आहेत${joined ? `: ${joined}` : ''}. आजच PHC ला रेफर करा किंवा 108 कॉल करा.`,
      ta: `இன்று ${todayCount} வருகைகளில் ${flaggedCount} அபாய வழக்குகள் உள்ளன${joined ? `: ${joined}` : ''}. உடனே PHC-க்கு அனுப்பவும் அல்லது 108 அழைக்கவும்.`,
      te: `ఈ రోజు ${todayCount} సందర్శనలలో ${flaggedCount} ప్రమాద కేసులు ఉన్నాయి${joined ? `: ${joined}` : ''}. ఈ రోజే PHC కి రెఫర్ చేయండి లేదా 108 కు కాల్ చేయండి.`,
      en: `${flaggedCount} flagged visit(s) out of ${todayCount} today${joined ? `: ${joined}` : ''}. Arrange same-day PHC referral or call 108.`,
    };
    return { answer: byLang[lang], sources: [], mode: 'offline' };
  }

  const regional = regionalGuidance(q, lang);
  const topSections = retrieveSections(question, 2);

  if (lang !== 'en') {
    if (regional) {
      return { answer: regional.answer, sources: regional.sources, mode: 'offline' };
    }
    if (topSections.length > 0) {
      const sources = [...new Set(topSections.map((s) => s.source))];
      return {
        answer: formatSectionsAnswer(topSections, speed),
        sources,
        mode: 'offline',
      };
    }
  } else {
    if (topSections.length > 0 && topSections[0].score >= 2.2) {
      const sources = [...new Set(topSections.map((s) => s.source))];
      return {
        answer: formatSectionsAnswer(topSections, speed),
        sources,
        mode: 'offline',
      };
    }
    if (regional) {
      return { answer: regional.answer, sources: regional.sources, mode: 'offline' };
    }
    if (topSections.length > 0) {
      const sources = [...new Set(topSections.map((s) => s.source))];
      return {
        answer: formatSectionsAnswer(topSections, speed),
        sources,
        mode: 'offline',
      };
    }
  }

  const fallback: Record<VoiceLang, string> = {
    hi: 'स्थानीय गाइड में इससे अधिक जानकारी नहीं मिली। आप ANC, प्रसव के बाद, नवजात/HBNC, बच्चे के दस्त/ORS, टीकाकरण, एनीमिया, टीबी/बुखार या JSY/108 के बारे में पूछ सकती हैं। संदेह हो तो PHC को रेफर करें।',
    mr: 'स्थानिक मार्गदर्शकात अधिक माहिती सापडली नाही. शंका असल्यास किंवा धोक्याची लक्षणे दिसल्यास तात्काळ PHC ला रेफर करा किंवा 108 वर कॉल करा.',
    ta: 'உள்ளூர் வழிகாட்டியில் கூடுதல் தகவல் இல்லை. சந்தேகம் இருந்தால் உடனே PHC-க்கு அனுப்பவும் அல்லது 108 அழைக்கவும்.',
    te: 'స్థానిక గైడ్‌లో మరిన్ని వివరాలు లేవు. సందేహం ఉంటే వెంటనే PHC కి రెఫర్ చేయండి లేదా 108 కు కాల్ చేయండి.',
    en: 'No exact match in the local ASHA guides (topics covered: ANC, postnatal, newborn/HBNC/KMC, child ORS/MUAC, immunisation, anaemia, TB/malaria/bites, JSY/108, and family planning). If in doubt, refer to the PHC.',
  };
  return { answer: fallback[lang], sources: [], mode: 'offline' };
}
