// Multilingual curated guidance responses used when the server runs
// in keyless/offline mode so ASHAs still receive answers in their own
// language (en / hi / mr / ta / te) for common starter & safety queries.

export function getRegionalOfflineGuidance(question, language) {
  const q = question.toLowerCase();

  // 1. Yellow eyes / newborn jaundice
  if (/yellow|पीली|पीलिया|पिवळ|மஞ்சள்|పసుపు|jaundice/i.test(q)) {
    const byLang = {
      hi: 'नवजात की आँखें, हथेली या तलवे पीले दिखें तो यह पीलिया का खतरे का संकेत हो सकता है। बच्चे को तुरंत PHC या अस्पताल भेजें और माँ को स्तनपान जारी रखने को कहें। संदेह हो तो PHC को रेफर करें।',
      mr: 'नवजात बाळाचे डोळे, तळहात किंवा तळवे पिवळे दिसत असतील तर हे काविळीचे धोक्याचे लक्षण असू शकते. बाळाला आजच PHC मध्ये पाठवा आणि स्तनपान सुरू ठेवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிறந்த குழந்தையின் கண்கள், உள்ளங்கை அல்லது உள்ளங்கால் மஞ்சளாக இருந்தால் அது அபாய அறிகுறியாக இருக்கலாம். உடனே குழந்தையை PHC-க்கு அழைத்துச் செல்லவும், தாய்ப்பாலைத் தொடரச் சொல்லவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'నవజాత శిశువు కళ్లు, అరచేతులు లేదా అరికాళ్లు పసుపు రంగులో ఉంటే అది ప్రమాద సూచన కావచ్చు. వెంటనే PHC కి తీసుకెళ్లండి మరియు తల్లిపాలు కొనసాగించమని చెప్పండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Yellow eyes, palms, or soles in a newborn are danger signs for jaundice. Refer the baby to the PHC or hospital the same day and advise the mother to keep breastfeeding. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['newborn.md'] };
  }

  // 2. Day 12 newborn checklist / HBNC
  if (/day\s*12|12|checklist|चेकलिस्ट|तपासणी|பட்டியல்|జాబితా|hbnc/i.test(q)) {
    const byLang = {
      hi: 'नवजात गृह भेंट (दिन 12): जांचें कि बच्चा ठीक से दूध पी रहा है, सांस की गति 60/मिनट से कम है, छाती अंदर नहीं धंस रही, तापमान सामान्य है और नाभि साफ व सूखी है। कोई खतरे का संकेत दिखे तो तुरंत PHC को रेफर करें।',
      mr: 'नवजात गृहभेट तपासणी: बाळ नीट दूध पिते का, श्वासाचा वेग 60/मिनिटापेक्षा कमी आहे का, छाती आत जात नाही ना, तापमान सामान्य आहे का आणि नाळ स्वच्छ व कोरडी आहे का ते तपासा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிறந்த குழந்தை இல்லப் பார்வை சரிபார்ப்பு: குழந்தை நன்றாக பால் குடிக்கிறதா, மூச்சு வேகம் நிமிடத்திற்கு 60-க்கு கீழ் உள்ளதா, மார்பு உள்வாங்கவில்லையா, தொப்புள் சுத்தமாகவும் உலர்ந்ததாகவும் உள்ளதா எனப் பார்க்கவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'నవజాత శిశువు గృహ సందర్శన చెక్‌లిస్ట్: పాలు సరిగా తాగుతుందా, శ్వాస నిమిషానికి 60 లోపు ఉందా, ఛాతీ లోపలికి వెళ్లడం లేదా, బొడ్డు శుభ్రంగా ఉందా చూడండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Newborn home-visit checklist: check good breastfeeding, breathing under 60/min with no chest indrawing, normal warmth/temperature, no yellow palms or soles, and a clean dry cord. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['newborn.md'] };
  }

  // 3. Pregnancy / 3rd trimester danger signs
  if (/गर्भ|गरोदर|கர்ப்ப|గర్భ|pregnan|trimester|danger signs|खतरे|धोका|అபாய|அபாய|ప్రమాద/i.test(q)) {
    const byLang = {
      hi: 'गर्भावस्था के खतरे के संकेत: योनि से खून आना, दौरे पड़ना, तेज़ सिरदर्द या धुंधला दिखना, तेज़ बुखार, चेहरे/हाथों में सूजन, सांस फूलना, बच्चे की हलचल कम होना या बीपी 140/90 या अधिक। तुरंत PHC भेजें या 108 पर कॉल करें। संदेह हो तो PHC को रेफर करें।',
      mr: 'गरोदरपणातील धोक्याची लक्षणे: रक्तस्राव, झटके येणे, तीव्र डोकेदुखी किंवा अंधुक दिसणे, जास्त ताप, चेहरा/हातांवर सूज, श्वास लागणे, बाळाची हालचाल कमी होणे किंवा BP 140/90 पेक्षा जास्त. तात्काळ PHC ला पाठवा किंवा 108 वर कॉल करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'கர்ப்ப கால அபாய அறிகுறிகள்: ரத்தப்போக்கு, வலிப்பு, கடுமையான தலைவலி அல்லது மங்கலான பார்வை, அதிக காய்ச்சல், முகம்/கைகளில் வீக்கம், மூச்சுத் திணறல், சிசு அசைவு குறைதல் அல்லது BP 140/90+. உடனே PHC-க்கு அனுப்பவும் அல்லது 108-ஐ அழைக்கவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'గర్భధారణలో ప్రమాద సూచనలు: రక్తస్రావం, మూర్ఛలు, తీవ్ర తలనొప్పి లేదా మసక చూపు, అధిక జ్వరం, ముఖం/చేతుల్లో వాపు, శ్వాస ఇబ్బంది, పిండం కదలికలు తగ్గడం లేదా BP 140/90+. వెంటనే PHC కి పంపండి లేదా 108 కు కాల్ చేయండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Pregnancy danger signs requiring urgent PHC referral (or calling 108): vaginal bleeding, convulsions/fits, severe headache with blurred vision, high fever, face/hand swelling, difficulty breathing, reduced baby movements, leaking water, or BP 140/90+. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['anc.md'] };
  }

  // 4. Child diarrhoea / dehydration / ORS
  if (/दस्त|जुलाब|கழிச்சல்|విరేచన|diarrh|ors|dehydrat|उल्टी/i.test(q)) {
    const byLang = {
      hi: 'बच्चे को लगातार उल्टी, पानी न पी पाना, सुस्ती या धँसी आँखें दिखें तो यह गंभीर खतरे का संकेत है — तुरंत PHC भेजें। सामान्य दस्त में ORS और स्तनपान जारी रखने की सलाह दें। संदेह हो तो PHC को रेफर करें।',
      mr: 'मुलाला सारखी उलटी होत असेल, पाणी पिता येत नसेल, सुस्ती असेल किंवा डोळे खोल गेले असतील तर तात्काळ PHC ला पाठवा. साध्या जुलाबात ORS आणि स्तनपान सुरू ठेवण्यास सांगा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'குழந்தைக்கு எல்லாவற்றையும் வாந்தி எடுத்தால், குடிக்க முடியாவிட்டால், மந்தமாக இருந்தால் உடனே PHC-க்கு அனுப்பவும். சாதாரண வயிற்றுப்போக்கில் ORS மற்றும் தாய்ப்பால் தொடர அறிவுறுத்தவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'పిల్లవాడు అన్నీ వాంతి చేసుకుంటే, తాగలేకపోతే, మత్తుగా ఉంటే లేదా కళ్లు లోపలికి వెళితే వెంటనే PHC కి పంపండి. సాధారణ విరేచనాలలో ORS మరియు తల్లిపాలు కొనసాగించాలి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Refer a child to the PHC immediately if vomiting everything, unable to drink, lethargic, or showing sunken eyes. Otherwise advise ORS fluids and continued feeding. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['child.md'] };
  }

  // 5. Postnatal mother fever / heavy bleeding
  if (/प्रसव|बाळंत|பிரசவ|ప్రసవ|postnatal|bleeding|foul discharge/i.test(q)) {
    const byLang = {
      hi: 'प्रसव के बाद भारी रक्तस्राव, तेज़ बुखार, बदबूदार स्राव या स्तन में तेज़ दर्द/लालिमा खतरे के संकेत हैं। महिला को तुरंत PHC रेफर करें। संदेह हो तो PHC को रेफर करें।',
      mr: 'प्रसूतीनंतर जास्त रक्तस्राव, जास्त ताप, दुर्गंधीयुक्त स्राव किंवा स्तनात वेदना/लालसरपणा ही धोक्याची लक्षणे आहेत. तिला आजच PHC मध्ये रेफर करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிரசவத்திற்குப் பிறகு அதிக ரத்தப்போக்கு, அதிக காய்ச்சல், துர்நாற்றமுள்ள கசிவு அல்லது மார்பக வலி/சிவத்தல் இருந்தால் உடனே PHC-க்கு அனுப்பவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'ప్రసవం తర్వాత భారీ రక్తస్రావం, అధిక జ్వరం, దుర్వాసన స్రావం లేదా రొమ్ములో నొప్పి/ఎరుపు ఉంటే వెంటనే PHC కి రెఫర్ చేయండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Heavy bleeding, high fever, foul-smelling discharge, or breast pain/redness after delivery are danger signs. Refer the mother to the PHC today. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['postnatal.md'] };
  }

  return null;
}

export function formatVisitSummaryGuidance(visitContext, language) {
  const total = Number(visitContext?.todayCount || 0);
  const flagged = Number(visitContext?.flaggedCount || 0);
  const details = Array.isArray(visitContext?.flaggedSummaries)
    ? visitContext.flaggedSummaries.filter(Boolean).slice(0, 3)
    : [];

  if (flagged === 0) {
    const none = {
      hi: `आज ${total} विज़िट दर्ज हैं और कोई लाल खतरे का संकेत फ्लैग नहीं है। सामान्य रूटीन फॉलो-अप जारी रखें। संदेह हो तो PHC को रेफर करें।`,
      mr: `आज ${total} भेटी नोंदवल्या आहेत आणि कोणताही धोका फ्लॅग केलेला नाही. नियमित फॉलो-अप सुरू ठेवा. शंका असल्यास PHC ला रेफर करा.`,
      ta: `இன்று ${total} வருகைகள் பதிவாகியுள்ளன, அபாயக் குறியீடு எதுவும் இல்லை. வழக்கமான பின்தொடர்தலைத் தொடரவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.`,
      te: `ఈ రోజు ${total} సందర్శనలు నమోదయ్యాయి మరియు ప్రమాద ఫ్లాగ్‌లు లేవు. సాధారణ ఫాలో-అప్ కొనసాగించండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.`,
      en: `${total} visit(s) logged today with 0 danger flags. Continue routine follow-ups. If in doubt, refer to the PHC.`,
    };
    return none[language] || none.en;
  }

  const joined = details.join('; ');
  const flaggedMsg = {
    hi: `आज ${total} विज़िट में ${flagged} फ्लैग केस हैं${joined ? `: ${joined}` : ''}। इन सभी को आज ही PHC रेफर करें या जरूरत पड़ने पर 108 कॉल करें। संदेह हो तो PHC को रेफर करें।`,
    mr: `आज ${total} भेटींपैकी ${flagged} धोक्याचे केस आहेत${joined ? `: ${joined}` : ''}. यांना आजच PHC ला रेफर करा किंवा गरज असल्यास 108 वर कॉल करा. शंका असल्यास PHC ला रेफर करा.`,
    ta: `இன்று ${total} வருகைகளில் ${flagged} அபாய வழக்குகள் உள்ளன${joined ? `: ${joined}` : ''}. இவர்களை இன்று உடனே PHC-க்கு அனுப்பவும் அல்லது 108-ஐ அழைக்கவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.`,
    te: `ఈ రోజు ${total} సందర్శనలలో ${flagged} ప్రమాద కేసులు ఉన్నాయి${joined ? `: ${joined}` : ''}. వీరిని ఈ రోజే PHC కి రెఫర్ చేయండి లేదా అవసరమైతే 108 కు కాల్ చేయండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.`,
    en: `${flagged} flagged visit(s) out of ${total} today${joined ? `: ${joined}` : ''}. Next steps: arrange same-day PHC referral or call 108, and follow up. If in doubt, refer to the PHC.`,
  };
  return flaggedMsg[language] || flaggedMsg.en;
}
