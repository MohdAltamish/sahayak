// Multilingual curated guidance responses used when the server or browser
// runs without an active LLM key, when the LLM fails, or when offline so
// ASHAs receive answers in their own language (en / hi / mr / ta / te).

export function getRegionalOfflineGuidance(question, language) {
  const q = question.toLowerCase();

  // 1. Yellow eyes / newborn jaundice
  if (/yellow|पीली|पीलिया|पिवळ|மஞ்சள்|పసుపు|jaundice/i.test(q)) {
    const byLang = {
      hi: 'नवजात की आँखें, हथेली या तलवे पीले दिखें (या जन्म के 24 घंटे के अंदर या 14 दिन बाद भी पीलापन रहे) तो यह खतरे का संकेत है। बच्चे को तुरंत PHC या अस्पताल भेजें और माँ को स्तनपान जारी रखने को कहें। संदेह हो तो PHC को रेफर करें।',
      mr: 'नवजात बाळाचे डोळे, तळहात किंवा तळवे पिवळे दिसत असतील तर हे काविळीचे धोक्याचे लक्षण आहे. बाळाला आजच PHC मध्ये पाठवा आणि स्तनपान सुरू ठेवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிறந்த குழந்தையின் கண்கள், உள்ளங்கை அல்லது உள்ளங்கால் மஞ்சளாக இருந்தால் அது அபாய அறிகுறியாகும். உடனே குழந்தையை PHC-க்கு அழைத்துச் செல்லவும், தாய்ப்பாலைத் தொடரச் சொல்லவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'నవజాత శిశువు కళ్లు, అరచేతులు లేదా అరికాళ్లు పసుపు రంగులో ఉంటే అది ప్రమాద సూచన. వెంటనే PHC కి తీసుకెళ్లండి మరియు తల్లిపాలు కొనసాగించమని చెప్పండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Yellow eyes, palms, or soles in a newborn (or jaundice within 24 hours of birth or lasting past 14 days) are danger signs. Refer the baby to the PHC or hospital the same day and advise continued breastfeeding. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['newborn.md'] };
  }

  // 2. Kangaroo Mother Care (KMC) & Low Birth Weight (< 2.5 kg)
  if (/kmc|kangaroo|कंगारू|कम\s*वजन|कमी\s*वजन|low\s*birth|lbw|2\.5\s*kg|1\.8\s*kg|hypothermia|keep.*warm|गरम\s*रख/i.test(q)) {
    const byLang = {
      hi: 'कम वजन वाले नवजात (< 2.5 किग्रा) के लिए कंगारू मदर केयर (KMC): शिशु को टोपी, मोज़े और नैपी पहनाकर माँ की छाती से त्वचा-से-त्वचा चिपकाकर सीधा रखें और गर्म कपड़े से ढकें। हर 2 घंटे में स्तनपान कराएं (चूस न पाए तो साफ कटोरी-चम्मच से दूध पिलाएं)। 1.8 किग्रा से कम या दूध न पीने वाले शिशु को तुरंत SNCU/PHC भेजें। संदेह हो तो PHC को रेफर करें।',
      mr: 'कमी वजनाच्या बाळासाठी (< 2.5 किलो) कांगारू मदर केअर (KMC): बाळाला टोपी व मोजे घालून आईच्या छातीशी त्वचा-ते-त्वचा उभे धरून उबदार कपड्याने झाका. दर 2 तासांनी दूध पाजा. 1.8 किलोपेक्षा कमी वजन किंवा दूध न पिणाऱ्या बाळाला तात्काळ PHC/SNCU मध्ये पाठवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'குறைந்த எடை பிறந்த குழந்தைக்கு (< 2.5 கிலோ) கங்காரு தாய் பராமரிப்பு (KMC): குழந்தைக்கு தொப்பி, சாக்ஸ் அணிவித்து தாயின் மார்போடு தோல்-தோல் ஒட்டியபடி வைத்து வெதுவெதுப்பாக மூடவும். 2 மணி நேரத்திற்கு ஒருமுறை தாய்ப்பால் கொடுக்கவும். 1.8 கிலோவுக்குக் குறைவாக இருந்தால் உடனே PHC/SNCU-க்கு அனுப்பவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'తక్కువ బరువు ఉన్న శిశువుకు (< 2.5 కిలోలు) కంగారూ మదర్ కేర్ (KMC): బిడ్డకు టోపీ, సాక్స్ వేసి తల్లి ఛాతీపై చర్మం-చర్మం తగిలేలా నిటారుగా ఉంచి వెచ్చని బట్టతో కప్పండి. ప్రతి 2 గంటలకు తల్లిపాలు ఇవ్వండి. 1.8 కిలోల కంటే తక్కువ ఉంటే వెంటనే PHC/SNCU కి పంపండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'For low birth weight newborns (< 2.5 kg), practice Kangaroo Mother Care (KMC): hold baby skin-to-skin upright between mother’s breasts with cap, socks, and warm wrap, and feed every 2 hours (expressed milk by clean katori-spoon if sleepy). Refer immediately to SNCU/PHC if weight < 1.8 kg or baby cannot feed. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['newborn.md'] };
  }

  // 3. Newborn HBNC visit schedule / Day 12 / newborn checklist / cord care / bath / colostrum
  if (/day\s*12|\b12\b|checklist|चेकलिस्ट|तपासणी|பட்டியல்|జాబితా|hbnc|umbilical|cord|नाभि|नाळ|colostrum|खीस|first\s*bath|नहला/i.test(q)) {
    const byLang = {
      hi: 'नवजात गृह भेंट (HBNC दिन 1, 3, 7, 14, 21, 28, 42): जांचें कि बच्चा ठीक से दूध पी रहा है (24 घंटे में 8–12 बार, पहला गाढ़ा पीला दूध/कोलस्ट्रम ज़रूर पिलाएं), सांस 60/मिनट से कम है, छाती नहीं धंस रही, तापमान सामान्य है, नाभि साफ व सूखी है (कुछ न लगाएं, काजल/तेल से बचें) और पहला स्नान 24 घंटे बाद ही कराएं। कोई खतरे का संकेत दिखे तो तुरंत PHC को रेफर करें।',
      mr: 'नवजात गृहभेट तपासणी (HBNC दिवस 1, 3, 7, 14, 21, 28, 42): बाळ नीट दूध पिते का (दिवसातून 8–12 वेळा, पहिले पिवळे चीक दूध पाजा), श्वास 60/मिनिटापेक्षा कमी आहे का, छाती आत जात नाही ना, नाळ स्वच्छ व कोरडी आहे का (तेल/काजळ लावू नका) आणि पहिली आंघोळ 24 तासांनंतरच करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிறந்த குழந்தை இல்லப் பார்வை (HBNC நாட்கள் 1, 3, 7, 14, 21, 28, 42): குழந்தை நன்றாக பால் குடிக்கிறதா (8–12 முறை, முதல் மஞ்சள் சீம்பால் கட்டாயம் கொடுக்கவும்), மூச்சு 60/நிமிடத்திற்கு கீழ் உள்ளதா, தொப்புள் உலர்ந்து சுத்தமாக உள்ளதா (எண்ணெய்/மை தடவ வேண்டாம்), 24 மணி நேரம் கழித்தே குளிக்க வைக்கவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'నవజాత శిశువు గృహ సందర్శన (HBNC రోజులు 1, 3, 7, 14, 21, 28, 42): బిడ్డ సరిగా పాలు తాగుతుందా (రోజుకు 8–12 సార్లు, మొదటి ముర్రుపాలు తప్పనిసరి), శ్వాస 60/నిమిషం లోపు ఉందా, బొడ్డు పొడిగా శుభ్రంగా ఉందా (నూనె/కాటుక వేయవద్దు) మరియు మొదటి స్నానం 24 గంటల తర్వాత చేయించండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Newborn HBNC home-visit checklist (Days 1, 3, 7, 14, 21, 28, 42): check strong breastfeeding (8–12 times/day including colostrum), breathing < 60/min with no chest indrawing, normal warmth, clean dry umbilical cord (apply nothing except state-supplied chlorhexidine; no kajal/oil), and delay first bath 24+ hours. Refer immediately if any danger sign appears. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['newborn.md'] };
  }

  // 4. Dog bite / Snake bite first aid
  if (/dog\s*bite|animal\s*bite|rabies|कुत्ते|कुत्रा|நாய்|కుక్క|snake\s*bite|सांप|साप|பாம்பு|పాము/i.test(q)) {
    const byLang = {
      hi: 'कुत्ते/जानवर के काटने पर तुरंत घाव को बहते पानी और साबुन से कम से कम 15 मिनट धोएं (मिर्च, हल्दी, गोबर न लगाएं, पट्टी न बांधें) और उसी दिन एंटी-रेबीज टीके के लिए PHC भेजें। सांप काटने पर व्यक्ति को शांत और स्थिर रखें, घाव न काटें, न चूसें और कसकर पट्टी न बांधें — तुरंत 108 कॉल कर ASV वाले अस्पताल/PHC ले जाएं। संदेह हो तो PHC को रेफर करें।',
      mr: 'कुत्रा/प्राणी चावल्यास जखम लगेच वाहत्या पाण्याने व साबणाने किमान 15 मिनिटे धुवा (हळद, मिरची, शेण लावू नका) आणि आजच अँटी-रेबीज लसीसाठी PHC मध्ये पाठवा. साप चावल्यास रुग्णाला शांत व स्थिर ठेवा, जखम कापू नका किंवा घट्ट बांधू नका — तात्काळ 108 ला कॉल करून PHC/रुग्णालयात न्या. शंका असल्यास PHC ला रेफर करा.',
      ta: 'நாய்/விலங்கு கடித்தால் காயத்தை உடனே ஓடும் நீரிலும் சோப்பிலும் குறைந்தது 15 நிமிடம் கழுவவும் (மஞ்சள், மிளகாய் தடவ வேண்டாம்), அதே நாளில் ரேபிஸ் தடுப்பூசிக்கு PHC-க்கு அனுப்பவும். பாம்பு கடித்தால் நோயாளியை அமைதியாக அசையாமல் வைத்து, காயத்தை வெட்டாமலோ இறுக்கமாக கட்டாமலோ உடனே 108 அழைத்து PHC/மருத்துவமனைக்கு அழைத்துச் செல்லவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'కుక్క/జంతువు కరిస్తే గాయాన్ని వెంటనే పారే నీరు మరియు సబ్బుతో కనీసం 15 నిమిషాలు కడగాలి (పసుపు, కారం పెట్టవద్దు, కట్టు కట్టవద్దు) మరియు అదే రోజు యాంటీ-రేబీస్ టీకా కోసం PHC కి పంపండి. పాము కరిస్తే వ్యక్తిని ప్రశాంతంగా కదలకుండా ఉంచి, గాయాన్ని కోయకుండా లేదా గట్టిగా కట్టకుండా వెంటనే 108 కు కాల్ చేసి PHC/ఆసుపత్రికి తీసుకెళ్లండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Dog/animal bite: wash wound immediately with soap and running water for at least 15 minutes (never apply chilli/turmeric/mud or bandage tightly) and refer to PHC the same day for anti-rabies vaccine. Snake bite: keep the person calm and the limb still, do NOT cut, suck, or tie a tight tourniquet — call 108 and take immediately to an ASV-equipped PHC/hospital. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['communicable_diseases.md'] };
  }

  // 5. Immunisation / Vaccine / Missed dose / AEFI
  if (/vaccin|immuni|uip|pentavalent|bcg|opv|measles|rotavirus|aefi|missed\s*dose|टीका|लस|लसीकरण|தடுப்பூசி|టీకా/i.test(q)) {
    const byLang = {
      hi: 'नियमित टीकाकरण (UIP): जन्म पर BCG, OPV-0, HepB; 6/10/14 सप्ताह पर OPV, Pentavalent, Rotavirus (और 6 व 14 सप्ताह पर PCV, fIPV); 9–12 माह पर MR-1 व विटामिन A; 16–24 माह पर DPT/OPV बूस्टर व MR-2। यदि कोई टीका छूट जाए तो कोर्स दोबारा शुरू न करें — ANM से अगला बाकी टीका लगवाएं। हल्की सूजन/हल्का बुखार सामान्य है (मालिश न करें); तेज़ बुखार >39°C, दौरे या 3 घंटे से अधिक रोने पर तुरंत PHC ले जाएं। संदेह हो तो PHC को रेफर करें।',
      mr: 'नियमित लसीकरण (UIP): जन्मावेळी BCG, OPV-0, HepB; 6/10/14 आठवड्यात OPV, Pentavalent, Rotavirus (6 व 14 आठवड्यात PCV, fIPV); 9–12 महिन्यात MR-1 व विटामिन A; 16–24 महिन्यात बूस्टर व MR-2। डोस चुकल्यास नव्याने सुरू करू नका, पुढचा डोस ANM कडून घ्या। लसीच्या जागी मसाज करू नका; जास्त ताप किंवा झटके आल्यास तात्काळ PHC ला न्या। शंका असल्यास PHC ला रेफर करा.',
      ta: 'வழக்கமான தடுப்பூசி (UIP): பிறப்பில் BCG, OPV-0, HepB; 6/10/14 வாரங்களில் OPV, Pentavalent, Rotavirus (6, 14 வாரங்களில் PCV, fIPV); 9–12 மாதங்களில் MR-1, வைட்டமின் A; 16–24 மாதங்களில் பூஸ்டர், MR-2. தவறிய டோஸுக்கு மீண்டும் முதலில் இருந்து தொடங்க வேண்டாம், ANM மூலம் அடுத்த டோஸ் போடவும். ஊசி இடத்தை தேய்க்க வேண்டாம்; அதிக காய்ச்சல்/வலிப்பு இருந்தால் உடனே PHC-க்கு அனுப்பவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'సాధారణ టీకాలు (UIP): పుట్టినప్పుడు BCG, OPV-0, HepB; 6/10/14 వారాలకు OPV, Pentavalent, Rotavirus (6, 14 వారాలకు PCV, fIPV); 9–12 నెలలకు MR-1, విటమిన్ A; 16–24 నెలలకు బూస్టర్, MR-2. టీకా తప్పితే మళ్లీ మొదటి నుండి మొదలుపెట్టవద్దు — ANM ద్వారా తదుపరి టీకా వేయించండి. ఇంజెక్షన్ చోట మర్దన చేయవద్దు; అధిక జ్వరం/మూర్ఛలు వస్తే వెంటనే PHC కి తీసుకెళ్లండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Routine UIP schedule: Birth (BCG, OPV-0, HepB); 6, 10, 14 weeks (OPV, Pentavalent, Rotavirus + PCV & fIPV at 6 & 14 wks); 9–12 months (MR-1, PCV booster, Vitamin A); 16–24 months (DPT/OPV booster, MR-2); 5–6 yrs (DPT-2). Never restart a missed series — continue the next due dose at VHND. Normal mild fever/swelling settles without massaging; refer urgently for fever >39°C, >3 hr crying, or fits. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['immunisation.md', 'child.md'] };
  }

  // 6. Anaemia / Hb / IFA / Calcium / WIFS
  if (/anaemia|anemia|haemoglobin|hemoglobin|\bhb\b|ifa|iron|calcium|आयरन|खून\s*की\s*कमी|रक्तक्षय|एनीमिया|हिमोग्लोबिन|இரத்த\s*சோகை|రక్తహీనత/i.test(q)) {
    const byLang = {
      hi: 'एनीमिया व आयरन (IFA): गर्भवती महिला में सामान्य हीमोग्लोबिन >= 11 g/dL है; Hb 7 से कम हो या सांस फूलने/पीली हथेली के लक्षण हों तो उसी दिन PHC रेफर करें। IFA की गोली सादे पानी या नींबू-आंवला के साथ लें (चाय, कॉफी या दूध के साथ नहीं) और कैल्शियम व IFA के बीच कम से कम 2 घंटे का अंतर रखें। IFA से काला मल आना सामान्य और सुरक्षित है। संदेह हो तो PHC को रेफर करें।',
      mr: 'रक्तक्षय व आयर्न (IFA): गरोदरपणात सामान्य Hb >= 11 g/dL असते; Hb 7 पेक्षा कमी असल्यास किंवा धाप लागत असल्यास आजच PHC ला पाठवा. IFA गोळी साध्या पाण्यासोबत किंवा लिंबू/आवळ्यासोबत घ्या (चहा, कॉफी किंवा दुधासोबत नको) आणि कॅल्शियम व IFA मध्ये किमान 2 तासांचे अंतर ठेवा. काळी शौच येणे सामान्य आहे. शंका असल्यास PHC ला रेफर करा.',
      ta: 'இரத்த சோகை & இரும்புச்சத்து (IFA): கர்ப்பிணிகளுக்கு சாதாரண Hb >= 11 g/dL; Hb 7-க்குக் கீழே இருந்தால் உடனே PHC-க்கு அனுப்பவும். IFA மாத்திரையை தண்ணீர் அல்லது எலுமிச்சை/நெல்லிக்காயுடன் எடுக்கவும் (டீ, காபி, பாலுடன் வேண்டாம்); கால்சியத்திற்கும் IFA-க்கும் 2 மணி நேர இடைவெளி வைக்கவும். கருப்பு மலம் சாதாரணமானது. சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'రక్తహీనత & ఐరన్ (IFA): గర్భిణీలలో సాధారణ Hb >= 11 g/dL; Hb 7 కంటే తక్కువ ఉంటే వెంటనే PHC కి పంపండి. IFA ను నీరు లేదా నిమ్మ/ఉసిరితో తీసుకోండి (టీ, కాఫీ, పాలతో వద్దు) మరియు క్యాల్షియం-IFA మధ్య కనీసం 2 గంటల గ్యాప్ ఉంచండి. నల్ల మలం రావడం సాధారణమే. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Anaemia & IFA counselling: normal pregnancy Hb is >= 11 g/dL; Hb < 7 g/dL or breathlessness requires same-day PHC referral. Take IFA with plain water or lemon/amla water — NOT tea, coffee, or milk — and keep a 2-hour gap from calcium. Dark stools from IFA are harmless and normal. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['nutrition_anaemia.md', 'anc.md'] };
  }

  // 7. Malnutrition / SAM / MAM / MUAC / Complementary feeding
  if (/malnutri|muac|\bsam\b|\bmam\b|कुपोषण|पट्टी|complementary|ऊपरी\s*आहार|पूरक\s*आहार|khichdi|6\s*month/i.test(q)) {
    const byLang = {
      hi: 'कुपोषण जांच (6–59 माह MUAC पट्टी): लाल (< 11.5 सेमी) या दोनों पैरों में सूजन = गंभीर कुपोषण (SAM), तुरंत PHC/पोषण पुनर्वास केंद्र (NRC) भेजें। पीला (11.5–12.5 सेमी) = मध्यम कुपोषण (MAM), आंगनवाड़ी से THR व गाढ़ा घर का भोजन दिन में 4–5 बार दें। 6 माह पूरे होने पर स्तनपान के साथ गाढ़ी खिचड़ी/दाल-चावल शुरू करें। संदेह हो तो PHC को रेफर करें।',
      mr: 'कुपोषण तपासणी (MUAC पट्टी): लाल (< 11.5 सेमी) किंवा दोन्ही पायांवर सूज = तीव्र कुपोषण (SAM), तात्काळ PHC/NRC ला पाठवा. पिवळा (11.5–12.5 सेमी) = मध्यम कुपोषण (MAM), अंगणवाडीतून आहार व घट्ट घरचे अन्न द्या. 6 महिने पूर्ण झाल्यावर स्तनपानासोबत घट्ट खिचडी सुरू करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'ஊட்டச்சத்துக் குறைபாடு (MUAC): சிவப்பு (< 11.5 செ.மீ) அல்லது காலில் வீக்கம் = கடுமையான ஊட்டச்சத்து குறைபாடு (SAM), உடனே PHC/NRC-க்கு அனுப்பவும். மஞ்சள் (11.5–12.5 செ.மீ) = MAM. 6 மாதங்களுக்குப் பிறகு தாய்ப்பாலுடன் கெட்டியான கிச்சடி/வீட்டு உணவு தொடங்குங்கள். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'పోషకాహార లోపం (MUAC టేప్): ఎరుపు (< 11.5 సెం.మీ) లేదా కాళ్ల వాపు = తీవ్ర పోషకాహార లోపం (SAM), వెంటనే PHC/NRC కి పంపండి. పసుపు (11.5–12.5 సెం.మీ) = MAM. 6 నెలలు నిండిన తర్వాత తల్లిపాలతో పాటు చిక్కటి కిచిడీ/ఇంటి ఆహారం మొదలుపెట్టండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Child malnutrition (MUAC 6–59 months): Red (< 11.5 cm) or bilateral foot oedema is SAM — refer to PHC/NRC. Yellow (11.5–12.5 cm) is MAM — ensure AWC ration and frequent thick feeds. Start thick mashed complementary food (khichdi/dal-rice) at completed 6 months alongside breastfeeding. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['nutrition_anaemia.md', 'child.md'] };
  }

  // 8. TB / Malaria / Dengue / Fever
  if (/\btb\b|tuberculosis|sputum|nikshay|टीबी|तपेदिक|क्षय|बलगम|खांसी|malaria|dengue|मलेरिया|डेंगू|चिकनगुनिया|डेंग्यू/i.test(q)) {
    const byLang = {
      hi: 'TB व बुखार जांच: 2 सप्ताह या उससे अधिक समय से लगातार खांसी, शाम का बुखार, वजन घटना या बलगम में खून दिखे तो निःशुल्क बलगम जांच व इलाज (निक्षय पोषण सहायता) के लिए PHC भेजें। कंपकंपी के साथ बुखार में मलेरिया RDT/स्लाइड जांच कराएं; मसूड़ों से खून, लाल चकत्ते, सुस्ती या गर्भवती/नवजात में बुखार हो तो आज ही PHC भेजें। संदेह हो तो PHC को रेफर करें।',
      mr: 'TB व ताप तपासणी: 2 आठवडे किंवा अधिक खोकला, संध्याकाळचा ताप, वजन कमी होणे किंवा थुंकीतून रक्त असल्यास मोफत तपासणीसाठी PHC ला पाठवा. थंडी वाजून ताप आल्यास मलेरिया RDT/रक्त तपासणी करा; अंगावर पुरळ, रक्तस्राव किंवा गर्भवती/नवजात बाळाला ताप असल्यास आजच PHC ला पाठवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'TB & காய்ச்சல் பரிசோதனை: 2 வாரங்களுக்கு மேல் இருமல், மாலை நேர காய்ச்சல், எடை குறைதல் இருந்தால் இலவச சளி பரிசோதனைக்கு PHC-க்கு அனுப்பவும். குளிருடன் காய்ச்சல் வந்தால் மலேரியா RDT செய்யவும்; ரத்தப்போக்கு, சருமப் புள்ளிகள் அல்லது கர்ப்பிணி/பிறந்த குழந்தைக்கு காய்ச்சல் இருந்தால் உடனே PHC-க்கு அனுப்பவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'TB & జ్వరం పరీక్ష: 2 వారాలు లేదా అంతకంటే ఎక్కువ దగ్గు, సాయంత్రం జ్వరం, బరువు తగ్గడం ఉంటే ఉచిత కఫ పరీక్షకు PHC కి పంపండి. చలి జ్వరం ఉంటే మలేరియా RDT చేయండి; రక్తస్రావం, చర్మంపై దద్దుర్లు లేదా గర్భిణి/శిశువుకు జ్వరం ఉంటే వెంటనే PHC కి పంపండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'TB & Fever red flags: refer anyone with cough >= 2 weeks, evening fever, weight loss, or blood in sputum to PHC/DMC for free TB testing and Nikshay support. Arrange Malaria RDT for fever with chills; refer same day for bleeding, rash, confusion, or fever in pregnancy/newborns. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['communicable_diseases.md'] };
  }

  // 9. Child Fast Breathing / Pneumonia
  if (/fast\s*breath|pneumonia|chest\s*indraw|सांस|तेज़\s*सांस|निमोनिया|श्वासाचा|दम्या/i.test(q)) {
    const byLang = {
      hi: 'बच्चे की तेज़ सांस (1 मिनट गिनें): 2 माह से कम = 60 या अधिक प्रति मिनट; 2–12 माह = 50 या अधिक; 1–5 वर्ष = 40 या अधिक। तेज़ सांस या छाती का अंदर धंसना निमोनिया का खतरे का संकेत है — बच्चे को आज ही PHC रेफर करें। संदेह हो तो PHC को रेफर करें।',
      mr: 'मुलाचा जलद श्वास (1 मिनिट मोजा): 2 महिन्यांपेक्षा लहान = 60 किंवा अधिक; 2–12 महिने = 50 किंवा अधिक; 1–5 वर्षे = 40 किंवा अधिक। जलद श्वास किंवा छाती आत जाणे असल्यास आजच PHC ला रेफर करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'குழந்தையின் விரைவான மூச்சு (1 நிமிடம் எண்ணவும்): 2 மாதங்களுக்குக் கீழ் = 60+; 2–12 மாதங்கள் = 50+; 1–5 வயது = 40+. விரைவான மூச்சு அல்லது மார்பு உள்வாங்கல் இருந்தால் உடனே PHC-க்கு அனுப்பவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'పిల్లల వేగవంతమైన శ్వాస (1 నిమిషం లెక్కించండి): 2 నెలల లోపు = 60+; 2–12 నెలలు = 50+; 1–5 ఏళ్లు = 40+. వేగంగా శ్వాస లేదా ఛాతీ లోపలికి పోవడం ఉంటే వెంటనే PHC కి రెఫర్ చేయండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Child fast breathing thresholds (count 1 full minute): < 2 months: >= 60/min; 2–12 months: >= 50/min; 12 months–5 years: >= 40/min. Fast breathing or chest indrawing may indicate pneumonia — refer to the PHC the same day. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['child.md'] };
  }

  // 10. Child diarrhoea / dehydration / ORS
  if (/दस्त|जुलाब|கழிச்சல்|విరేచన|diarrh|ors|dehydrat|उल्टी|zinc|ओआरएस/i.test(q)) {
    const byLang = {
      hi: 'दस्त व ORS: बच्चे को लगातार उल्टी, पानी न पी पाना, सुस्ती या धँसी आँखें दिखें तो तुरंत PHC भेजें। सामान्य दस्त में 1 पूरा WHO ORS पैकेट 1 लीटर (5 गिलास) साफ पीने के पानी में घोलें (उबालें नहीं, 24 घंटे बाद बचा घोल फेंक दें), हर पतले दस्त के बाद पिलाएं, स्तनपान/भोजन जारी रखें और ANM के अनुसार 14 दिन का ज़िंक कोर्स पूरा कराएं। संदेह हो तो PHC को रेफर करें।',
      mr: 'जुलाब व ORS: मुलाला सतत उलटी, पाणी न पिता येणे, सुस्ती किंवा खोल डोळे असतील तर तात्काळ PHC ला पाठवा. साध्या जुलाबात 1 संपूर्ण ORS पॅकेट 1 लिटर स्वच्छ पाण्यात मिसळा (24 तासांनंतर उरलेले फेकून द्या), स्तनपान सुरू ठेवा आणि ANM ने दिलेला 14 दिवसांचा झिंक कोर्स पूर्ण करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'வயிற்றுப்போக்கு & ORS: குழந்தை வாந்தி எடுத்தால், குடிக்க முடியாவிட்டால், மந்தமாக இருந்தால் உடனே PHC-க்கு அனுப்பவும். சாதாரண நிலையில் 1 முழு ORS பாக்கெட்டை 1 லிட்டர் சுத்தமான நீரில் கலந்து 24 மணி நேரத்திற்குள் கொடுக்கவும்; தாய்ப்பால் மற்றும் உணவைத் தொடரவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'విరేచనాలు & ORS: పిల్లవాడు అన్నీ వాంతి చేసుకుంటే, తాగలేకపోతే, మత్తుగా ఉంటే వెంటనే PHC కి పంపండి. సాధారణ విరేచనాలలో 1 పూర్తి ORS ప్యాకెట్‌ను 1 లీటరు శుభ్రమైన నీటిలో కలిపి 24 గంటల్లో వాడండి; తల్లిపాలు మరియు ఆహారం కొనసాగించండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Diarrhoea & ORS: refer immediately to PHC if unable to drink, vomiting everything, lethargic, sunken eyes, or blood in stool. Otherwise mix 1 whole WHO ORS packet in 1 litre clean drinking water (discard after 24 hrs), give sips after each loose stool, continue breastfeeding/food, and complete ANM’s 14-day zinc guidance. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['child.md'] };
  }

  // 11. High-risk pregnancy & Pregnancy danger signs
  if (/high\s*risk|pmsma|गर्भ|गरोदर|கர்ப்ப|గర్భ|pregnan|trimester|danger|खतरे|धोका|అபாய|ప్రమాద|birth\s*prepared/i.test(q)) {
    const byLang = {
      hi: 'गर्भावस्था के खतरे के संकेत: योनि से खून आना, दौरे पड़ना, तेज़ सिरदर्द या धुंधला दिखना, तेज़ बुखार, चेहरे/हाथों में सूजन, सांस फूलना, बच्चे की हलचल कम होना या बीपी 140/90+ — तुरंत PHC भेजें या 108 कॉल करें। हाई-रिस्क केस (Hb < 7, पिछला सिजेरियन, जुड़वां, उम्र <18/>35) को हर माह की 9 तारीख को PMSMA जांच के लिए ले जाएं। संदेह हो तो PHC को रेफर करें।',
      mr: 'गरोदरपणातील धोक्याची लक्षणे: रक्तस्राव, झटके, तीव्र डोकेदुखी किंवा अंधुक दिसणे, जास्त ताप, चेहरा/हातांवर सूज, श्वास लागणे, बाळाची हालचाल कमी होणे किंवा BP 140/90+ — तात्काळ PHC ला पाठवा किंवा 108 कॉल करा. हाय-रिस्क मातांची दर महिन्याच्या 9 तारखेला PMSMA तपासणी करा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'கர்ப்ப கால அபாய அறிகுறிகள்: ரத்தப்போக்கு, வலிப்பு, கடுமையான தலைவலி, மங்கலான பார்வை, காய்ச்சல், முகம்/கை வீக்கம், மூச்சுத் திணறல், சிசு அசைவு குறைதல் அல்லது BP 140/90+ — உடனே PHC-க்கு அனுப்பவும் அல்லது 108 அழைக்கவும். உயர்-ஆபத்து தாய்மார்களை மாதம் 9-ம் தேதி PMSMA முகாமிற்கு அழைத்துச் செல்லவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'గర్భధారణలో ప్రమాద సూచనలు: రక్తస్రావం, మూర్ఛలు, తీవ్ర తలనొప్పి, మసక చూపు, అధిక జ్వరం, ముఖం/చేతుల్లో వాపు, శ్వాస ఇబ్బంది, కదలికలు తగ్గడం లేదా BP 140/90+ — వెంటనే PHC కి పంపండి లేదా 108 కు కాల్ చేయండి. హై-రిస్క్ గర్భిణీలను ప్రతి నెల 9న PMSMA చెకప్‌కు తీసుకెళ్లండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Pregnancy danger signs requiring urgent PHC referral or calling 108: vaginal bleeding, convulsions/fits, severe headache with blurred vision, high fever, face/hand swelling, difficulty breathing, reduced baby movements, leaking water, or BP 140/90+. Ensure specialist PMSMA check-ups (9th of month) for high-risk cases (Hb < 7, prior C-section, twins, high BP). If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['anc.md'] };
  }

  // 12. Postnatal danger signs & breast care
  if (/प्रसव|बाळंत|பிரசவ|ప్రసవ|postnatal|postpartum|bleeding|foul discharge|mastitis|engorg|nipple|c-section|caesarean|स्तन/i.test(q)) {
    const byLang = {
      hi: 'प्रसव के बाद (पोस्टनेटल) देखभाल: भारी रक्तस्राव, तेज़ बुखार, बदबूदार स्राव, दौरे, सांस फूलना या पैर में एकतरफा सूजन खतरे के संकेत हैं — तुरंत 108/PHC भेजें। स्तन में दर्द, लालिमा या गांठ होने पर दोनों ओर से बार-बार दूध पिलाएं और बुखार/लालिमा बढ़े तो ANM/PHC दिखाएं। 6 माह तक केवल स्तनपान और 180 दिन IFA जारी रखें। संदेह हो तो PHC को रेफर करें।',
      mr: 'प्रसूतीनंतरची काळजी: जास्त रक्तस्राव, जास्त ताप, दुर्गंधीयुक्त स्राव, झटके किंवा धाप लागणे ही धोक्याची लक्षणे आहेत — आजच PHC ला पाठवा किंवा 108 कॉल करा. स्तनात वेदना/गाठ असल्यास दोन्ही बाजूंनी दूध पाजा व ताप आल्यास PHC मध्ये दाखवा. 6 महिने निव्वळ स्तनपान सुरू ठेवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'பிரசவத்திற்குப் பிறகான பராமரிப்பு: அதிக ரத்தப்போக்கு, அதிக காய்ச்சல், துர்நாற்றமுள்ள கசிவு, வலிப்பு இருந்தால் உடனே 108/PHC-க்கு அனுப்பவும். மார்பக வலி/கட்டி இருந்தால் இரு பக்கமும் அடிக்கடி பாலூட்டவும்; காய்ச்சல் அதிகரித்தால் PHC-க்கு அனுப்பவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'ప్రసవం తర్వాత సంరక్షణ: భారీ రక్తస్రావం, అధిక జ్వరం, దుర్వాసన స్రావం, మూర్ఛలు ఉంటే వెంటనే 108/PHC కి పంపండి. రొమ్ములో నొప్పి/గడ్డ ఉంటే రెండు వైపులా తరచుగా పాలు పట్టి, జ్వరం పెరిగితే PHC లో చూపించండి. 6 నెలలు కేవలం తల్లిపాలు ఇవ్వండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Postnatal care: heavy bleeding, high fever, foul-smelling discharge, fits, difficulty breathing, or one-sided leg swelling are danger signs — refer today or call 108. For breast fullness/early mastitis, encourage frequent emptying of both breasts and refer promptly if fever/redness persists. Keep C-section wounds dry and refer if pus/redness appears. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['postnatal.md'] };
  }

  // 13. Entitlements: JSY, JSSK, 108/102, VHND, MCP card, ASHA kit
  if (/jsy|jssk|108|102|vhnd|vhsnd|mcp\s*card|asha\s*kit|anmol|rch|योजना|एम्बुलेंस|किट|अंगनवाडी/i.test(q)) {
    const byLang = {
      hi: 'सरकारी योजनाएं व एम्बुलेंस: आपातकाल (गर्भवती खतरे के संकेत, प्रसव पीड़ा, बीमार नवजात, सांप काटे) के लिए 108 और घर से अस्पताल लाने-ले जाने व 1 वर्ष तक बीमार शिशु के लिए 102 पर कॉल करें। JSSK के तहत सरकारी अस्पताल में सामान्य व सिजेरियन प्रसव, दवाएं, जांच, भोजन व घर वापसी वाहन पूरी तरह निःशुल्क हैं। JSY राशि के लिए बैंक पासबुक व आधार लिंक रखें और VHND पर ड्यू-लिस्ट अपडेट करें। संदेह हो तो PHC को रेफर करें।',
      mr: 'शासकीय योजना व रुग्णवाहिका: आपत्कालीन परिस्थितीसाठी 108 आणि गर्भवती माता/1 वर्षाखालील आजारी बाळाच्या प्रवासासाठी 102 वर मोफत कॉल करा. JSSK अंतर्गत सरकारी रुग्णालयात प्रसूती, औषधे, तपासण्या, जेवण व परतीचा प्रवास मोफत आहे. JSY साठी आधार-बँक खाते जोडून घ्या आणि VHND ला ड्यू-लिस्ट अद्ययावत ठेवा. शंका असल्यास PHC ला रेफर करा.',
      ta: 'அரசு திட்டங்கள் & ஆம்புலன்ஸ்: அவசர நிலைக்கு 108 மற்றும் கர்ப்பிணிகள்/1 வயதுக்குட்பட்ட நோய்வாய்ப்பட்ட குழந்தைகளின் இலவச பயணத்திற்கு 102 அழைக்கவும். JSSK கீழ் அரசு மருத்துவமனையில் பிரசவம், மருந்து, பரிசோதனை, உணவு மற்றும் வீடு திரும்பும் வாகனம் இலவசம். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'ప్రభుత్వ పథకాలు & అంబులెన్స్: అత్యవసర పరిస్థితులకు 108 మరియు గర్భిణీలు/1 ఏడాది లోపు శిశువుల ప్రయాణానికి 102 ఉచితంగా కాల్ చేయండి. JSSK కింద ప్రభుత్వ ఆసుపత్రిలో ప్రసవం, మందులు, పరీక్షలు, భోజనం మరియు ఇంటికి రవాణా పూర్తిగా ఉచితం. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Entitlements & transport: call 108 for emergencies and 102 for free maternal/infant hospital travel and drop-back. Under JSSK, delivery (normal & C-section), drugs, diagnostics, inpatient diet, and transport at government facilities are completely free; JSY provides cash assistance via Aadhaar-linked bank accounts. Bring updated due-lists & MCP cards to monthly VHND. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['entitlements_workflow.md'] };
  }

  // 14. Family planning / Menstrual hygiene / Adolescent health
  if (/family\s*plan|contracept|antara|chhaya|mala|cut|iucd|ppiucd|condom|nirodh|lam|menstru|period|sanitary|wifs|rksk|परिवार\s*नियोजन|गर्भनिरोधक|माहवारी|मासिक/i.test(q)) {
    const byLang = {
      hi: 'परिवार नियोजन व माहवारी स्वच्छता: दो बच्चों के बीच कम से कम 3 साल का अंतर रखें। विकल्प — कंडोम (निरोध), छाया साप्ताहिक गोली (स्तनपान में सुरक्षित), अंतरा 3-माही इंजेक्शन, कॉपर-टी (IUCD/PPIUCD), LAM (केवल पहले 6 माह यदि पीरियड न आए हों व केवल स्तनपान हो) या नसबंदी; सही विकल्प ANM/डॉक्टर तय करते हैं। माहवारी में हर 4–6 घंटे में साफ पैड/धूप में सुखाया सूती कपड़ा बदलें। संदेह हो तो PHC को रेफर करें।',
      mr: 'कुटुंब नियोजन व मासिक पाळी स्वच्छता: दोन मुलांमध्ये किमान 3 वर्षांचे अंतर ठेवा. पर्याय — निरोध, छाया (स्तनपानात सुरक्षित), अंतरा इंजेक्शन, कॉपर-टी (IUCD), LAM (पहिले 6 महिने) किंवा शस्त्रक्रिया; योग्य पर्याय ANM/डॉक्टर ठरवतात. मासिक पाळीत दर 4–6 तासांनी स्वच्छ पॅड बदला. शंका असल्यास PHC ला रेफर करा.',
      ta: 'குடும்பக் கட்டுப்பாடு & மாதவிடாய் சுகாதாரம்: குழந்தைகளுக்கு இடையே 3 ஆண்டு இடைவெளி அவசியம். ஆணுறை, சாயா, அந்தரா ஊசி, காப்பர்-டி (IUCD), LAM அல்லது குடும்ப நல அறுவை சிகிச்சை குறித்து ANM/மருத்துவரிடம் ஆலோசனை பெறவும். மாதவிடாய் காலத்தில் 4–6 மணி நேரத்திற்கு ஒருமுறை சுத்தமான நாப்கின் மாற்றவும். சந்தேகம் இருந்தால் PHC-க்கு அனுப்பவும்.',
      te: 'కుటుంబ నియంత్రణ & నెలసరి పరిశుభ్రత: పిల్లల మధ్య కనీసం 3 ఏళ్ల విరామం ఉంచండి. కండోమ్, ఛాయా, అంతరా ఇంజెక్షన్, కాపర్-టి (IUCD), LAM లేదా శస్త్రచికిత్స గురించి ANM/డాక్టర్‌ను సంప్రదించండి. నెలసరి సమయంలో ప్రతి 4–6 గంటలకు శుభ్రమైన ప్యాడ్ మార్చండి. సందేహం ఉంటే PHC కి రెఫర్ చేయండి.',
      en: 'Family planning & menstrual hygiene: advise at least 3 years spacing between children. Reversible and permanent options include Condoms, Chhaya non-hormonal weekly pill, Antara 3-monthly injection, CuT/PPIUCD, LAM (first 6 months only if periods haven’t returned and exclusively breastfeeding), or sterilisation — ANM/doctor confirms eligibility. Change sanitary pads or sun-dried cotton cloth every 4–6 hours. If in doubt, refer to the PHC.',
    };
    return { answer: byLang[language] || byLang.en, sources: ['reproductive_adolescent.md', 'postnatal.md'] };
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
