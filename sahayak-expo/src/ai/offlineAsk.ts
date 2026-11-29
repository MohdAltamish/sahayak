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

export function answerOffline(
  question: string,
  lang: VoiceLang,
  visitContext?: { todayCount: number; flaggedCount: number; flaggedSummaries?: string[] },
): OfflineAskResult {
  if (REFUSE_PATTERNS.some((re) => re.test(question))) {
    return { answer: refusedText(lang), sources: [], refused: true, mode: 'refused' };
  }

  const q = question.toLowerCase();

  // Flagged visit summary query
  if (
    visitContext &&
    (/summarize|flagged|next steps|सारांश|फ्लैग|फ्लॅग|சுருக்க|సారాంశ/i.test(q))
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

  // Yellow eyes / jaundice
  if (/yellow|पीली|पीलिया|पिवळ|மஞ்சள்|పసుపు|jaundice/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'नवजात की आँखें, हथेली या तलवे पीले दिखें तो यह पीलिया का खतरे का संकेत है। बच्चे को तुरंत PHC भेजें और स्तनपान जारी रखने को कहें।',
      mr: 'नवजात बाळाचे डोळे, तळहात किंवा तळवे पिवळे दिसल्यास आजच PHC मध्ये पाठवा आणि स्तनपान सुरू ठेवा.',
      ta: 'பிறந்த குழந்தையின் கண்கள், உள்ளங்கை மஞ்சளாக இருந்தால் உடனே PHC-க்கு அழைத்துச் செல்லவும்.',
      te: 'నవజాత శిశువు కళ్లు లేదా అరచేతులు పసుపు రంగులో ఉంటే వెంటనే PHC కి తీసుకెళ్లండి మరియు తల్లిపాలు కొనసాగించండి.',
      en: 'Yellow eyes, palms, or soles in a newborn are danger signs for jaundice. Refer the baby to the PHC today and continue breastfeeding.',
    };
    return { answer: byLang[lang], sources: ['newborn.md'], mode: 'offline' };
  }

  // Day 12 HBNC checklist
  if (/day\s*12|12|checklist|चेकलिस्ट|तपासणी|பட்டியல்|జాబితా|hbnc/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'नवजात गृह भेंट (दिन 12): जांचें कि बच्चा ठीक दूध पी रहा है, सांस < 60/मिनट है, छाती नहीं धंस रही, तापमान सामान्य है और नाभि सूखी व साफ है।',
      mr: 'नवजात गृहभेट तपासणी: बाळ नीट दूध पिते का, श्वास 60/मिनिटापेक्षा कमी आहे का, छाती आत जात नाही ना आणि नाळ कोरडी आहे का ते तपासा.',
      ta: 'பிறந்த குழந்தை இல்லப் பார்வை: குழந்தை நன்றாக பால் குடிக்கிறதா, மூச்சு 60/நிமிடம் கீழ் உள்ளதா, தொப்புள் உலர்ந்து உள்ளதா எனப் பார்க்கவும்.',
      te: 'నవజాత శిశువు చెక్‌లిస్ట్: పాలు సరిగా తాగుతుందా, శ్వాస నిమిషానికి 60 లోపు ఉందా, బొడ్డు శుభ్రంగా పొడిగా ఉందా చూడండి.',
      en: 'Newborn home-visit checklist: check good breastfeeding, breathing < 60/min with no chest indrawing, normal temperature, no yellow palms/soles, and clean dry cord.',
    };
    return { answer: byLang[lang], sources: ['newborn.md'], mode: 'offline' };
  }

  // Pregnancy danger signs
  if (/गर्भ|गरोदर|கர்ப்ப|గర్భ|pregnan|trimester|danger|खतरे|धोका|అபாய|ప్రమాద/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'गर्भावस्था के खतरे के संकेत: योनि से रक्तस्राव, दौरे, तेज़ सिरदर्द या धुंधला दिखना, तेज़ बुखार, चेहरे/हाथों में सूजन, सांस फूलना, हलचल कम होना या BP 140/90+। तुरंत PHC भेजें या 108 कॉल करें।',
      mr: 'गरोदरपणातील धोक्याची लक्षणे: रक्तस्राव, झटके, तीव्र डोकेदुखी किंवा अंधुक दिसणे, जास्त ताप, चेहरा/हातांवर सूज, श्वास लागणे किंवा BP 140/90+। तात्काळ PHC ला पाठवा किंवा 108 कॉल करा.',
      ta: 'கர்ப்ப கால அபாய அறிகுறிகள்: ரத்தப்போக்கு, வலிப்பு, கடுமையான தலைவலி, மங்கலான பார்வை, முகம்/கை வீக்கம், BP 140/90+. உடனே PHC-க்கு அனுப்பவும் அல்லது 108 அழைக்கவும்.',
      te: 'గర్భధారణలో ప్రమాద సూచనలు: రక్తస్రావం, మూర్ఛలు, తీవ్ర తలనొప్పి, మసక చూపు, ముఖం/చేతుల్లో వాపు, BP 140/90+. వెంటనే PHC కి పంపండి లేదా 108 కు కాల్ చేయండి.',
      en: 'Pregnancy danger signs requiring urgent PHC referral or calling 108: vaginal bleeding, convulsions/fits, severe headache with blurred vision, high fever, face/hand swelling, difficulty breathing, reduced baby movements, or BP 140/90+.',
    };
    return { answer: byLang[lang], sources: ['anc.md'], mode: 'offline' };
  }

  // Child dehydration
  if (/दस्त|जुलाब|கழிச்சல்|విరేచన|diarrh|ors|dehydrat|उल्टी/i.test(q)) {
    const byLang: Record<VoiceLang, string> = {
      hi: 'बच्चे को हर चीज़ की उल्टी, पानी न पी पाना, बहुत सुस्ती या धँसी आँखें हों तो तुरंत PHC भेजें। सामान्य दस्त में ORS और स्तनपान जारी रखें।',
      mr: 'मुलाला सतत उलटी, सुस्ती किंवा खोल डोळे असतील तर तात्काळ PHC ला पाठवा. साध्या जुलाबात ORS आणि स्तनपान सुरू ठेवा.',
      ta: 'குழந்தை வாந்தி எடுத்தால், குடிக்க முடியாவிட்டால், மந்தமாக இருந்தால் உடனே PHC-க்கு அனுப்பவும். சாதாரண வயிற்றுப்போக்கில் ORS கொடுக்கவும்.',
      te: 'పిల్లవాడు వాంతి చేసుకుంటే, తాగలేకపోతే, మత్తుగా ఉంటే వెంటనే PHC కి పంపండి. సాధారణ విరేచనాలలో ORS మరియు తల్లిపాలు కొనసాగించండి.',
      en: 'Refer a child to the PHC immediately if vomiting everything, unable to drink, lethargic, or showing sunken eyes. Otherwise advise ORS fluids and continued feeding.',
    };
    return { answer: byLang[lang], sources: ['child.md'], mode: 'offline' };
  }

  const fallback: Record<VoiceLang, string> = {
    hi: 'ऑफ़लाइन गाइड में इससे अधिक जानकारी नहीं मिली। यदि माँ या बच्चे में कोई खतरे का संकेत दिखे तो तुरंत PHC भेजें या 108 पर कॉल करें।',
    mr: 'ऑफलाइन मार्गदर्शकात अधिक माहिती सापडली नाही. शंका असल्यास किंवा धोक्याची लक्षणे दिसल्यास तात्काळ PHC ला रेफर करा किंवा 108 वर कॉल करा.',
    ta: 'ஆஃப்லைன் வழிகாட்டியில் கூடுதல் தகவல் இல்லை. சந்தேகம் இருந்தால் உடனே PHC-க்கு அனுப்பவும் அல்லது 108 அழைக்கவும்.',
    te: 'ఆఫ్‌లైన్ గైడ్‌లో మరిన్ని వివరాలు లేవు. సందేహం ఉంటే వెంటనే PHC కి రెఫర్ చేయండి లేదా 108 కు కాల్ చేయండి.',
    en: 'No exact match in the offline guide (connect Sahayak server in Settings for full Gemini Q&A). If in doubt or any danger sign is present, refer to the PHC or call 108.',
  };
  return { answer: fallback[lang], sources: [], mode: 'offline' };
}
