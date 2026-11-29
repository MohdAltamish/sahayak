import type { VoiceLang } from './langs';

export type SpokenLineKey =
  | 'start'
  | 'confirmQ'
  | 'saved'
  | 'nextVisit'
  | 'notHeard'
  | 'danger'
  | 'outOfScope';

export const SPOKEN_LINES: Record<VoiceLang, Record<SpokenLineKey, string>> = {
  hi: {
    start: 'बोलिए।',
    confirmQ: 'सही है?',
    saved: 'लिख लिया।',
    nextVisit: 'अगली विज़िट कब है?',
    notHeard: 'आवाज़ साफ़ नहीं आई। फिर से बोलिए।',
    danger: 'यह खतरे का निशान है। मरीज़ को तुरंत पास के हेल्थ सेंटर भेजिए।',
    outOfScope: 'यह मैं नहीं बता सकती। ANM या डॉक्टर से पूछिए।',
  },
  mr: {
    start: 'बोला.',
    confirmQ: 'बरोबर आहे का?',
    saved: 'लिहून घेतले.',
    nextVisit: 'पुढची भेट कधी आहे?',
    notHeard: 'आवाज नीट आला नाही. पुन्हा बोला.',
    danger: 'हे धोक्याचे चिन्ह आहे. रुग्णाला ताबडतोब जवळच्या आरोग्य केंद्रात पाठवा.',
    outOfScope: 'हे मी सांगू शकत नाही. ANM किंवा डॉक्टरांना विचारा.',
  },
  ta: {
    start: 'பேசுங்கள்.',
    confirmQ: 'சரியா?',
    saved: 'எழுதிக்கொண்டேன்.',
    nextVisit: 'அடுத்த வருகை எப்போது?',
    notHeard: 'குரல் தெளிவாக கேட்கவில்லை. மீண்டும் பேசுங்கள்.',
    danger: 'இது ஆபத்தின் அறிகுறி. நோயாளியை உடனே அருகிலுள்ள சுகாதார நிலையத்துக்கு அனுப்புங்கள்.',
    outOfScope: 'இதை என்னால் சொல்ல முடியாது. ANM அல்லது மருத்துவரிடம் கேளுங்கள்.',
  },
  en: {
    start: 'Go ahead.',
    confirmQ: 'Is this correct?',
    saved: 'Saved.',
    nextVisit: 'When is the next visit?',
    notHeard: 'I could not hear clearly. Please say it again.',
    danger: 'This is a danger sign. Send the patient to the nearest health centre now.',
    outOfScope: "I can't tell you that. Ask the ANM or a doctor.",
  },
  te: {
    start: 'చెప్పండి.',
    confirmQ: 'సరైనదేనా?',
    saved: 'రాసుకున్నాను.',
    nextVisit: 'తదుపరి సందర్శన ఎప్పుడు?',
    notHeard: 'శబ్దం స్పష్టంగా లేదు. మళ్లీ చెప్పండి.',
    danger: 'ఇది ప్రమాద సూచన. రోగిని వెంటనే దగ్గరి ఆరోగ్య కేంద్రానికి పంపండి.',
    outOfScope: 'ఇది నేను చెప్పలేను. ANM లేదా డాక్టర్‌ను అడగండి.',
  },
};

export type VoiceUiText = {
  title: string;
  tagline: string;
  tapMic: string;
  listening: string;
  confirmPrompt: string;
  yesLabel: string;
  noLabel: string;
  typeLabel: string;
  typePlaceholder: string;
  submitTyped: string;
  unsupportedMic: string;
  deniedMic: string;
  networkMic: string;
  noVoiceFallback: string;
  tapToRepeat: string;
  fillMissingTitle: string;
  todayVisitsLink: string;
  plannerLink: string;
  samplesLabel: string;
  draftHeading: string;
  clearText: string;
};

export const VOICE_UI: Record<VoiceLang, VoiceUiText> = {
  hi: {
    title: 'सहायक',
    tagline: 'बोलिए, लिखने की चिंता छोड़िए',
    tapMic: 'माइक दबाकर बोलें',
    listening: 'सुन रही हूँ… बोलिए',
    confirmPrompt: 'हाँ बोलें या ठीक करें',
    yesLabel: 'हाँ, सही है',
    noLabel: 'नहीं, बदलें',
    typeLabel: 'या यहाँ टाइप करें (माइक के बिना टेस्ट के लिए)',
    typePlaceholder: 'जैसे: Sunita Devi, aath mahine ki pregnant, BP 150 by 100...',
    submitTyped: 'जाँचें',
    unsupportedMic: 'इस ब्राउज़र में माइक उपलब्ध नहीं है (Chrome इस्तेमाल करें)। नीचे टाइप करें।',
    deniedMic: 'माइक की अनुमति नहीं मिली। कृपया ब्राउज़र में अनुमति दें या नीचे टाइप करें।',
    networkMic: 'आवाज़ पहचानने के लिए इंटरनेट चाहिए। नीचे टाइप करें।',
    noVoiceFallback: 'इस भाषा की आवाज़ डिवाइस पर नहीं है — संदेश स्क्रीन पर दिखाया गया है।',
    tapToRepeat: 'दोबारा बोलने के लिए दबाएँ',
    fillMissingTitle: 'छूटी हुई जानकारी चुनें',
    todayVisitsLink: 'आज की विज़िट',
    plannerLink: 'आज की योजना',
    samplesLabel: 'नमूना वाक्य (बिना माइक टेस्ट)',
    draftHeading: 'ड्राफ़्ट (पुष्टि से पहले सेव नहीं होगा)',
    clearText: 'साफ़ करें',
  },
  mr: {
    title: 'सहायक',
    tagline: 'बोला, कागदपत्रांची चिंता सोडा',
    tapMic: 'माइक दाबून बोला',
    listening: 'ऐकत आहे… बोला',
    confirmPrompt: 'हो बोला किंवा दुरुस्त करा',
    yesLabel: 'हो, बरोबर',
    noLabel: 'नाही, बदला',
    typeLabel: 'किंवा येथे टाइप करा (माइकशिवाय चाचणीसाठी)',
    typePlaceholder: 'उदा.: Kavita Patil, satva mahina pregnant, BP 110 by 70...',
    submitTyped: 'तपासा',
    unsupportedMic: 'या ब्राउझरमध्ये माइक नाही (Chrome वापरा). खाली टाइप करा.',
    deniedMic: 'माइकची परवानगी नाकारली आहे. कृपया खाली टाइप करा.',
    networkMic: 'आवाज ओळखण्यासाठी इंटरनेट लागते. खाली टाइप करा.',
    noVoiceFallback: 'या भाषेचा आवाज उपलब्ध नाही — मजकूर स्क्रीनवर दाखवला आहे.',
    tapToRepeat: 'पुन्हा बोलण्यासाठी दाबा',
    fillMissingTitle: 'राहिलेली माहिती निवडा',
    todayVisitsLink: 'आजच्या भेटी',
    plannerLink: 'आजची योजना',
    samplesLabel: 'नमुना वाक्ये (माइकशिवाय चाचणी)',
    draftHeading: 'मसुदा (पुष्टीशिवाय सेव्ह होणार नाही)',
    clearText: 'पुसा',
  },
  ta: {
    title: 'சஹாயக்',
    tagline: 'பேசுங்கள், எழுதுவதை மறந்துவிடுங்கள்',
    tapMic: 'மைக்கை அழுத்திப் பேசுங்கள்',
    listening: 'கேட்கிறேன்… பேசுங்கள்',
    confirmPrompt: 'ஆம் சொல்லுங்கள் அல்லது திருத்துங்கள்',
    yesLabel: 'ஆம், சரி',
    noLabel: 'இல்லை, மாற்று',
    typeLabel: 'அல்லது இங்கே தட்டச்சு செய்யவும் (மைக் இல்லாமல் சோதிக்க)',
    typePlaceholder: 'உதா.: Meena, BP 130 by 85, காய்ச்சல்...',
    submitTyped: 'சரிபார்',
    unsupportedMic: 'இந்த உலாவியில் மைக் ஆதரவு இல்லை (Chrome பயன்படுத்தவும்). கீழே தட்டச்சு செய்யவும்.',
    deniedMic: 'மைக் அனுமதி மறுக்கப்பட்டது. கீழே தட்டச்சு செய்யவும்.',
    networkMic: 'பேச்சை உணர இணையம் தேவை. கீழே தட்டச்சு செய்யவும்.',
    noVoiceFallback: 'இந்த மொழிக்கான குரல் இல்லை — திரையில் காட்டப்பட்டுள்ளது.',
    tapToRepeat: 'மீண்டும் பேச அழுத்தவும்',
    fillMissingTitle: 'விடுபட்ட விவரத்தைத் தேர்ந்தெடுக்கவும்',
    todayVisitsLink: 'இன்றைய வருகைகள்',
    plannerLink: 'இன்றைய திட்டம்',
    samplesLabel: 'மாதிரி வாக்கியங்கள் (மைக் இல்லாமல்)',
    draftHeading: 'வரைவு (உறுதிப்படுத்தும் முன் சேமிக்கப்படாது)',
    clearText: 'அழி',
  },
  en: {
    title: 'Sahayak',
    tagline: 'Speak the visit. Skip the paperwork.',
    tapMic: 'Tap mic and speak',
    listening: 'Listening… speak now',
    confirmPrompt: 'Say yes or correct a field',
    yesLabel: 'Yes, confirm',
    noLabel: 'No, correct',
    typeLabel: 'Or type here (test without a microphone)',
    typePlaceholder: 'e.g. Sunita Devi, 8 months pregnant, BP 150 by 100...',
    submitTyped: 'Check draft',
    unsupportedMic: 'Speech recognition is not available in this browser (use Chrome). Type below instead.',
    deniedMic: 'Microphone permission was denied. Please allow the mic or type below.',
    networkMic: 'Internet is required for browser speech recognition. Type below instead.',
    noVoiceFallback: 'No spoken voice installed for this language — showing text on screen.',
    tapToRepeat: 'Tap to repeat',
    fillMissingTitle: 'Tap to fill missing field',
    todayVisitsLink: "Today's visits",
    plannerLink: "Today's plan",
    samplesLabel: 'Sample phrases (no-mic test)',
    draftHeading: 'Draft (not saved until confirmed)',
    clearText: 'Clear',
  },
  te: {
    title: 'సహాయక్',
    tagline: 'మాట్లాడండి, కాగితాల పని వదిలేయండి',
    tapMic: 'మైక్ నొక్కి మాట్లాడండి',
    listening: 'వింటున్నాను… మాట్లాడండి',
    confirmPrompt: 'అవును చెప్పండి లేదా సరిచేయండి',
    yesLabel: 'అవును, సరైనది',
    noLabel: 'కాదు, మార్చండి',
    typeLabel: 'లేదా ఇక్కడ టైప్ చేయండి (మైక్ లేకుండా పరీక్ష)',
    typePlaceholder: 'ఉదా.: Lakshmi, BP 150 by 100...',
    submitTyped: 'తనిఖీ చేయండి',
    unsupportedMic: 'ఈ బ్రౌజర్‌లో మైక్ సపోర్ట్ లేదు (Chrome వాడండి). క్రింద టైప్ చేయండి.',
    deniedMic: 'మైక్ అనుమతి లేదు. క్రింద టైప్ చేయండి.',
    networkMic: 'వాయిస్ కోసం ఇంటర్నెట్ అవసరం. క్రింద టైప్ చేయండి.',
    noVoiceFallback: 'ఈ భాషకు వాయిస్ అందుబాటులో లేదు — స్క్రీన్‌పై చూపబడింది.',
    tapToRepeat: 'మళ్లీ చెప్పడానికి నొక్కండి',
    fillMissingTitle: 'మిగిలిన వివరం ఎంచుకోండి',
    todayVisitsLink: 'నేటి సందర్శనలు',
    plannerLink: 'నేటి ప్రణాళిక',
    samplesLabel: 'నమూనా వాక్యాలు',
    draftHeading: 'డ్రాఫ్ట్ (నిర్ధారించే వరకు సేవ్ కాదు)',
    clearText: 'తొలగించు',
  },
};
