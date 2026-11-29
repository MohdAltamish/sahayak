import type { VoiceLang } from '../../voice/langs';

export type AssistStrings = {
  welcome: string;
  starters: [string, string, string];
  placeholder: string;
  send: string;
  clearChat: string;
  general: string;
  fast: string;
  liveTitleIdle: string;
  liveStart: string;
  liveEnd: string;
  livePlaceholder: string;
  liveEmpty: string;
  transcribeTitle: string;
  recordAudio: string;
  stopRecording: string;
  uploadAudio: string;
  transcriptPlaceholder: string;
};

export const ASSIST_STRINGS: Record<VoiceLang, AssistStrings> = {
  en: {
    welcome:
      "Namaste! Ask me about maternal or newborn danger signs, PHC referral checklists, or today's logged visits.",
    starters: [
      "Summarize today's flagged visits and next steps",
      'What are key danger signs in the 3rd trimester?',
      'Newborn Day 12 home-visit checklist',
    ],
    placeholder: 'Ask about danger signs, checklists, visits…',
    send: 'Send',
    clearChat: 'Clear chat',
    general: 'General',
    fast: 'Fast',
    liveTitleIdle: 'Start Live Voice',
    liveStart: 'Start live call',
    liveEnd: 'End call',
    livePlaceholder: 'Or type a message to talk…',
    liveEmpty: 'Spoken turns will appear here in real time once your Live call begins.',
    transcribeTitle: 'Transcribe Audio',
    recordAudio: 'Record audio',
    stopRecording: 'Stop recording',
    uploadAudio: 'Upload audio',
    transcriptPlaceholder: 'Your transcribed audio will appear here…',
  },
  hi: {
    welcome:
      'नमस्ते! गर्भवती माँ या नवजात के खतरे के संकेत, PHC रेफरल चेकलिस्ट या आज की विज़िट के बारे में पूछें।',
    starters: [
      'आज की फ्लैग की गई विज़िट का सारांश और अगले कदम बताएं',
      'गर्भावस्था के तीसरे तिमाही में खतरे के संकेत क्या हैं?',
      'नवजात दिन 12 गृह भेंट की चेकलिस्ट बताएं',
    ],
    placeholder: 'खतरे के संकेत, चेकलिस्ट या विज़िट के बारे में पूछें…',
    send: 'भेजें',
    clearChat: 'चैट साफ करें',
    general: 'विस्तार',
    fast: 'तेज़',
    liveTitleIdle: 'लाइव वॉइस शुरू करें',
    liveStart: 'लाइव कॉल शुरू करें',
    liveEnd: 'कॉल समाप्त करें',
    livePlaceholder: 'या बोलने के लिए टाइप करें…',
    liveEmpty: 'लाइव कॉल शुरू होने पर आपकी और सहायक की बातचीत यहाँ दिखेगी।',
    transcribeTitle: 'ऑडियो ट्रांसक्राइब करें',
    recordAudio: 'ऑडियो रिकॉर्ड करें',
    stopRecording: 'रिकॉर्डिंग रोकें',
    uploadAudio: 'ऑडियो अपलोड करें',
    transcriptPlaceholder: 'आपकी बोली गई या अपलोड की गई आवाज़ यहाँ लिखी जाएगी…',
  },
  mr: {
    welcome:
      'नमस्कार! गर्भवती माता किंवा नवजात बाळाच्या धोक्याची लक्षणे, PHC संदर्भ यादी किंवा आजच्या भेटींबद्दल विचारा.',
    starters: [
      'आजच्या फ्लॅग केलेल्या भेटींचा सारांश आणि पुढची पायरी सांगा',
      'गरोदरपणाच्या तिसऱ्या तिमाहीतील धोक्याची लक्षणे कोणती?',
      'नवजात बाळाच्या दिवस 12 गृहभेटीची तपासणी यादी',
    ],
    placeholder: 'धोक्याची लक्षणे, यादी किंवा भेटीबद्दल विचारा…',
    send: 'पाठवा',
    clearChat: 'चॅट साफ करा',
    general: 'सविस्तर',
    fast: 'जलद',
    liveTitleIdle: 'लाइव्ह व्हॉइस सुरू करा',
    liveStart: 'लाइव्ह कॉल सुरू करा',
    liveEnd: 'कॉल बंद करा',
    livePlaceholder: 'किंवा बोलण्यासाठी टाइप करा…',
    liveEmpty: 'कॉल सुरू झाल्यावर बोललेले संवाद येथे रिअल टाइममध्ये दिसतील.',
    transcribeTitle: 'ऑडिओ लिप्यंतरण',
    recordAudio: 'ऑडिओ रेकॉर्ड करा',
    stopRecording: 'रेकॉर्डिंग थांबवा',
    uploadAudio: 'ऑडिओ अपलोड करा',
    transcriptPlaceholder: 'तुमचा ट्रांसक्राइब केलेला मजकूर येथे दिसेल…',
  },
  ta: {
    welcome:
      'வணக்கம்! கர்ப்பிணி அல்லது பிறந்த குழந்தையின் அபாய அறிகுறிகள், PHC பரிந்துரை சரிபார்ப்பு பட்டியல் அல்லது இன்றைய வருகைகள் குறித்து கேளுங்கள்.',
    starters: [
      'இன்றைய அபாயக் குறியிடப்பட்ட வருகைகள் மற்றும் அடுத்த படிகளைச் சுருக்கமாகச் சொல்லுங்கள்',
      'கர்ப்பத்தின் மூன்றாவது மூன்று மாதங்களில் முக்கிய அபாய அறிகுறிகள் என்ன?',
      'பிறந்த குழந்தை நாள் 12 இல்லப் பார்வை சரிபார்ப்பு பட்டியல்',
    ],
    placeholder: 'அபாய அறிகுறிகள், பட்டியல், வருகைகள் பற்றி கேளுங்கள்…',
    send: 'அனுப்பு',
    clearChat: 'உரையாடலை அழி',
    general: 'பொது',
    fast: 'விரைவு',
    liveTitleIdle: 'நேரடி குரல் உரையாடல்',
    liveStart: 'நேரடி அழைப்பைத் தொடங்கு',
    liveEnd: 'அழைப்பை முடி',
    livePlaceholder: 'அல்லது பேச தட்டச்சு செய்யவும்…',
    liveEmpty: 'நேரடி அழைப்பு தொடங்கியதும் பேச்சுப் பதிவுகள் இங்கே தோன்றும்.',
    transcribeTitle: 'ஆடியோ எழுத்துமாற்றம்',
    recordAudio: 'ஆடியோ பதிவு செய்',
    stopRecording: 'பதிவை நிறுத்து',
    uploadAudio: 'ஆடியோ பதிவேற்று',
    transcriptPlaceholder: 'உங்கள் எழுத்துமாற்ற உரை இங்கே தோன்றும்…',
  },
  te: {
    welcome:
      'నమస్తే! గర్భిణీ లేదా నవజాత శిశువు ప్రమాద సూచనలు, PHC రెఫరల్ చెక్‌లిస్ట్‌లు లేదా ఈ రోజు సందర్శనల గురించి అడగండి.',
    starters: [
      'ఈ రోజు ఫ్లాగ్ చేసిన సందర్శనల సారాంశం మరియు తదుపరి దశలు చెప్పండి',
      'మూడవ త్రైమాసికంలో ముఖ్యమైన ప్రమాద సూచనలు ఏమిటి?',
      'నవజాత శిశువు రోజు 12 గృహ సందర్శన చెక్‌లిస్ట్',
    ],
    placeholder: 'ప్రమాద సూచనలు, చెక్‌లిస్ట్‌లు, సందర్శనల గురించి అడగండి…',
    send: 'పంపు',
    clearChat: 'చాట్ క్లియర్',
    general: 'సాధారణ',
    fast: 'వేగంగా',
    liveTitleIdle: 'లైవ్ వాయిస్ ప్రారంభించండి',
    liveStart: 'లైవ్ కాల్ ప్రారంభించు',
    liveEnd: 'కాల్ ముగించు',
    livePlaceholder: 'లేదా మాట్లాడటానికి టైప్ చేయండి…',
    liveEmpty: 'లైవ్ కాల్ ప్రారంభమైన తర్వాత సంభాషణ ఇక్కడ కనిపిస్తుంది.',
    transcribeTitle: 'ఆడియో ట్రాన్స్‌క్రైబ్',
    recordAudio: 'ఆడియో రికార్డ్ చేయి',
    stopRecording: 'రికార్డింగ్ ఆపు',
    uploadAudio: 'ఆడియో అప్‌లోడ్',
    transcriptPlaceholder: 'మీ ట్రాన్స్‌క్రైబ్ చేసిన టెక్స్ట్ ఇక్కడ కనిపిస్తుంది…',
  },
};
