// Shared symptom dictionary across voiceExtract and offlineExtract.
// Covers Hindi, Marathi, Tamil, Telugu, and English in both Roman and native scripts.

import type { Symptom } from '../rules/vocabulary';

export type DictLang = 'hi' | 'mr' | 'ta' | 'te' | 'en';

export type DictionaryEntry = {
  code: Symptom | 'headache' | 'dizziness';
  isDangerCode: boolean;
  labelEn: string;
  hi: RegExp[];
  mr: RegExp[];
  ta: RegExp[];
  te: RegExp[];
  en: RegExp[];
};

export const HEALTH_DICTIONARY: Record<string, DictionaryEntry> = {
  vaginal_bleeding: {
    code: 'vaginal_bleeding',
    isDangerCode: true,
    labelEn: 'bleeding',
    hi: [/\bkhoon\b/i, /\bkhun\b/i, /खून/, /रक्तस्राव/, /\bbleeding\b/i],
    mr: [/रक्तस्राव/, /रक्त/, /\brakta/i, /\bbleeding\b/i],
    ta: [/இரத்த/, /ரத்த/, /\braththam\b/i, /\bbleeding\b/i],
    te: [/రక్తస్రావం/, /రక్తం/, /\bbleeding\b/i],
    en: [/\bbleeding\b/i],
  },
  heavy_bleeding: {
    code: 'heavy_bleeding',
    isDangerCode: true,
    labelEn: 'heavy bleeding',
    hi: [/भारी रक्तस्राव/, /ज़्यादा खून/, /jyada khoon/i, /bahut khoon/i],
    mr: [/जास्त रक्तस्राव/, /खूप रक्त/],
    ta: [/அதிக இரத்த/, /அதிக ரத்த/],
    te: [/భారీ రక్తస్రావం/],
    en: [/\bheavy bleeding\b/i],
  },
  convulsions: {
    code: 'convulsions',
    isDangerCode: true,
    labelEn: 'convulsions / fits',
    hi: [/\bdaura\b/i, /\bdaure\b/i, /दौरे/, /दौरा/, /\bjhatka\b/i, /झटका/, /\bfits?\b/i],
    mr: [/फिट/, /आकडी/, /\baakdi\b/i, /झटका/, /\bfits?\b/i],
    ta: [/வலிப்பு/, /\bvalippu\b/i, /\bfits?\b/i],
    te: [/మూర్ఛ/],
    en: [/\bconvulsions?\b/i, /\bfits?\b/i, /\bseizures?\b/i],
  },
  severe_headache: {
    code: 'severe_headache',
    isDangerCode: true,
    labelEn: 'severe headache',
    hi: [
      /(?:tez|teez|bahut|bhari|tej)\s+(?:sar|sir)\s*dard/i,
      /ते[ज़ज]\s+सिर\s*दर्द/,
      /बहुत\s+सिर\s*दर्द/,
      /तीव्र\s+सिरदर्द/,
    ],
    mr: [/(?:तीव्र|कडक|जास्त)\s+डोकेदुखी/, /(?:intense|severe|khup)\s+dokedukhi/i],
    ta: [/கடுமையான\s+தலைவலி/, /அதிக\s+தலைவலி/],
    te: [/తీవ్ర\s+తలనొప్పి/, /తల\s+బాగా\s+నొప్పి/],
    en: [/\bsevere headache\b/i],
  },
  headache: {
    code: 'headache',
    isDangerCode: false,
    labelEn: 'headache',
    hi: [/\b(?:sar|sir)\s*dard\b/i, /सिर\s*दर्द/, /सिरदर्द/],
    mr: [/डोकेदुखी/, /डोकं दुख/, /\bdokedukhi\b/i],
    ta: [/தலை\s*வலி/, /\bthalaivali\b/i],
    te: [/తలనొప్పి/, /తల.{0,12}నొప్పి/],
    en: [/\bheadache\b/i],
  },
  blurred_vision: {
    code: 'blurred_vision',
    isDangerCode: true,
    labelEn: 'blurred vision',
    hi: [/\bdhundhla\b/i, /\bdhundhli\b/i, /धुंधला/, /धुंधली/],
    mr: [/अंधुक/, /धूसर/, /\bandhuk\b/i],
    ta: [/மங்கல/, /மங்கல்/, /\bmangal\b/i],
    te: [/మసక/],
    en: [/\bblurred(?:\s+vision)?\b/i, /\bblurry\b/i],
  },
  high_fever: {
    code: 'high_fever',
    isDangerCode: true,
    labelEn: 'high fever',
    hi: [/(?:tez|teez|bahut|tej)\s+bukhar/i, /ते[ज़ज]\s+बुखार/, /बहुत\s+बुखार/],
    mr: [/(?:जास्त|तीव्र|खूप)\s+ताप/],
    ta: [/அதிக\s+காய்ச்சல்/, /கடுமையான\s+காய்ச்சல்/],
    te: [/తీవ్ర\s+జ్వరం/, /ఎక్కువ\s+జ్వరం/],
    en: [/\bhigh fever\b/i],
  },
  fever: {
    code: 'fever',
    isDangerCode: true,
    labelEn: 'fever',
    hi: [/\bbukhar\b/i, /\bbukhaar\b/i, /बुखार/, /ज्वर/],
    mr: [/ताप/, /\btaap\b/i],
    ta: [/காய்ச்சல்/, /\bkaa?ichal\b/i],
    te: [/జ్వరం/],
    en: [/\bfever\b/i],
  },
  severe_abdominal_pain: {
    code: 'severe_abdominal_pain',
    isDangerCode: true,
    labelEn: 'severe abdominal pain',
    hi: [/ते[ज़ज]\s+पेट\s*दर्द/, /(?:tez|bahut)\s+pet\s*dard/i],
    mr: [/तीव्र\s+पोटदुखी/, /खूप\s+पोट\s+दुख/],
    ta: [/கடுமையான\s+வயிற்று\s+வலி/],
    te: [/తీవ్ర\s+కడుపు/],
    en: [/\bsevere abdominal pain\b/i],
  },
  swelling_face_hands: {
    code: 'swelling_face_hands',
    isDangerCode: true,
    labelEn: 'swelling of face or hands',
    hi: [/\bsujan\b/i, /\bsoojan\b/i, /सूजन/],
    mr: [/सूज/, /सुज/, /\bsuj\b/i],
    ta: [/வீக்கம்/, /\bveekam\b/i],
    te: [/వాపు/, /వాచాయి/, /వాచింది/],
    en: [/\bswell(?:ing|en)\b/i],
  },
  difficulty_breathing: {
    code: 'difficulty_breathing',
    isDangerCode: true,
    labelEn: 'difficulty breathing',
    hi: [/\bsaans\b/i, /सांस/, /साँस/],
    mr: [/श्वास/, /धाप/, /\bdhaap\b/i, /\bshwas\b/i],
    ta: [/மூச்சு/, /\bmoochu\b/i],
    te: [/శ్వాస తీసుకోవడం కష్టం/, /శ్వాస ఇబ్బంది/],
    en: [/\bdifficulty breathing\b/i, /\btrouble breathing\b/i, /\bshortness of breath\b/i],
  },
  reduced_fetal_movement: {
    code: 'reduced_fetal_movement',
    isDangerCode: true,
    labelEn: 'reduced baby movements',
    hi: [/कम हलचल/, /halchal kam/i],
    mr: [/हालचाल कमी/],
    ta: [/அசைவு குறைவு/],
    te: [/కదలికలు తగ్గాయి/],
    en: [/reduced.*movement/i, /less movement/i],
  },
  leaking_water: {
    code: 'leaking_water',
    isDangerCode: true,
    labelEn: 'leaking of water',
    hi: [/पानी.*(?:फट|रिस|निकल)/, /pani.*(?:nikal|beh)/i],
    mr: [/पाणी.*(?:जाणे|गळणे|फुट)/],
    ta: [/பனிக்குடம்/, /தண்ணீர்.*வடி/],
    te: [/నీళ్లు.*(?:కారు|పోతు)/],
    en: [/leaking.*water/i],
  },
  foul_discharge: {
    code: 'foul_discharge',
    isDangerCode: true,
    labelEn: 'foul-smelling discharge',
    hi: [/बदबूदार/, /badboodar/i],
    mr: [/दुर्गंधी/],
    ta: [/துர்நாற்றம்/],
    te: [/దుర్వాసన/],
    en: [/foul.*discharge/i],
  },
  breast_pain: {
    code: 'breast_pain',
    isDangerCode: true,
    labelEn: 'breast pain or redness',
    hi: [/स्तन.*दर्द/],
    mr: [/स्तन.*दुख/],
    ta: [/மார்பக.*வலி/],
    te: [/స్తనంలో నొప్పి/, /రొమ్ము.*నొప్పి/],
    en: [/breast.*pain/i],
  },
  not_feeding: {
    code: 'not_feeding',
    isDangerCode: true,
    labelEn: 'not feeding well',
    hi: [/दूध नहीं/, /पी नहीं/, /doodh nahi/i],
    mr: [/दूध पीत नाही/, /स्तनपान नाही/],
    ta: [/பால் குடிக்கவில்லை/],
    te: [/పాలు.{0,10}తాగడం లేదు/, /పాలు తాగుట లేదు/],
    en: [/not feeding/i, /feeding.*not/i],
  },
  fast_breathing: {
    code: 'fast_breathing',
    isDangerCode: true,
    labelEn: 'fast breathing',
    hi: [/ते[ज़ज] सांस/, /tez saans/i],
    mr: [/जलद श्वास/],
    ta: [/வேகமான மூச்சு/],
    te: [/వేగంగా శ్వాస/, /శ్వాస.{0,10}వేగంగా/],
    en: [/fast breathing/i],
  },
  chest_indrawing: {
    code: 'chest_indrawing',
    isDangerCode: true,
    labelEn: 'chest indrawing',
    hi: [/छाती.*धंस/],
    mr: [/छाती.*आत ओढ/],
    ta: [/மார்பு.*உள்ளே/],
    te: [/ఛాతీ.*లోపలికి/],
    en: [/chest indrawing/i],
  },
  lethargic: {
    code: 'lethargic',
    isDangerCode: true,
    labelEn: 'lethargic or unconscious',
    hi: [/बेहोश/, /सुस्त/, /\bsust\b/i, /\bbehosh\b/i],
    mr: [/बेशुद्ध/, /सुस्त/],
    ta: [/மயக்கம்/, /சோர்வு/],
    te: [/నిద్రగా/, /అపస్మారక/],
    en: [/\blethargic\b/i, /\bunconscious\b/i],
  },
  yellow_palms_soles: {
    code: 'yellow_palms_soles',
    isDangerCode: true,
    labelEn: 'yellow palms or soles',
    hi: [/पीली.*हथेली/, /हथेलियाँ.*पीली/, /peela/i],
    mr: [/तळहात पिवळे/],
    ta: [/உள்ளங்கை.*மஞ்சள்/],
    te: [/అరచేతులు.*పసుపు/],
    en: [/yellow.*(?:palm|sole)/i],
  },
  umbilical_redness: {
    code: 'umbilical_redness',
    isDangerCode: true,
    labelEn: 'umbilical redness or pus',
    hi: [/नाभि/],
    mr: [/बेंबी/],
    ta: [/தொப்புள்/],
    te: [/బొడ్డు/],
    en: [/\bumbilical\b/i, /cord.*(?:red|pus)/i],
  },
  unable_to_drink: {
    code: 'unable_to_drink',
    isDangerCode: true,
    labelEn: 'unable to drink',
    hi: [/पी नहीं (?:सकता|पा)/],
    mr: [/पिऊ शकत नाही/],
    ta: [/குடிக்க முடியவில்லை/],
    te: [/తాగలేక/],
    en: [/unable to drink/i, /cannot drink/i],
  },
  vomits_everything: {
    code: 'vomits_everything',
    isDangerCode: true,
    labelEn: 'vomits everything',
    hi: [/सब कुछ उल्टी/, /उल्टी/],
    mr: [/उलट्या/],
    ta: [/வாந்தி/],
    te: [/అన్నీ వాంతి/],
    en: [/vomits? everything/i, /vomiting everything/i],
  },
  severe_dehydration: {
    code: 'severe_dehydration',
    isDangerCode: true,
    labelEn: 'severe dehydration',
    hi: [/धँसी/, /धंसी/, /निर्जलीकरण/],
    mr: [/खोल गेलेले डोळे/],
    ta: [/நீர்ச்சத்து குறைபாடு/],
    te: [/నిర్జల/, /లోతుగా/],
    en: [/\bsunken\b/i, /\bsevere dehydration\b/i],
  },
  dizziness: {
    code: 'dizziness',
    isDangerCode: false,
    labelEn: 'dizziness',
    hi: [/\bchakkar\b/i, /चक्कर/],
    mr: [/भोवळ/, /\bbhoval\b/i, /गरगर/],
    ta: [/தலைச்சுற்றல்/, /\bmayakkam\b/i],
    te: [/కళ్లు తిరగడం/],
    en: [/\bdizz(?:y|iness)\b/i],
  },
};

export function stripNegatedClauses(text: string): string {
  return text
    .replace(/\b(?:no|without|denies)\s+[^,.;]*?(?=[,.;]|\band\b|$)/gi, ' ')
    .replace(/(?:koi|कोई)\s+(?:takleef|dikkat|bukhar|sujan|dard)\s+(?:nahi|nahin|नहीं)/gi, ' ')
    .replace(/(?:takleef|dikkat|samasya)\s+(?:nahi|nahin|नहीं|नाही)/gi, ' ');
}

export function matchSymptomsFromText(
  text: string,
  _lang?: DictLang,
): { dangerCodes: Symptom[]; otherSymptoms: string[] } {
  const positive = stripNegatedClauses(text);
  const dangerCodes: Symptom[] = [];
  const otherSymptoms: string[] = [];

  for (const entry of Object.values(HEALTH_DICTIONARY)) {
    const allPatterns = [...entry.hi, ...entry.mr, ...entry.ta, ...entry.te, ...entry.en];
    if (allPatterns.some((re) => re.test(positive))) {
      if (entry.isDangerCode) {
        const code = entry.code as Symptom;
        if (!dangerCodes.includes(code)) dangerCodes.push(code);
      } else {
        if (!otherSymptoms.includes(entry.labelEn)) otherSymptoms.push(entry.labelEn);
      }
    }
  }

  return { dangerCodes, otherSymptoms };
}
