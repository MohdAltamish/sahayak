import type { Extraction } from '../ai/schemas';
import { SYMPTOM_LABELS, type Symptom } from '../rules/vocabulary';
import { toUiLang, type VoiceLang } from './langs';
import { SPOKEN_LINES } from './lines';

const SYMPTOM_VOICE_LABELS: Partial<Record<Symptom, Partial<Record<VoiceLang, string>>>> = {
  fever: { mr: 'ताप', ta: 'காய்ச்சல்' },
  high_fever: { mr: 'जास्त ताप', ta: 'அதிக காய்ச்சல்' },
  vaginal_bleeding: { mr: 'रक्तस्राव', ta: 'இரத்தப்போக்கு' },
  heavy_bleeding: { mr: 'जास्त रक्तस्राव', ta: 'அதிக இரத்தப்போக்கு' },
  convulsions: { mr: 'फिट्स', ta: 'வலிப்பு' },
  severe_headache: { mr: 'तीव्र डोकेदुखी', ta: 'கடுமையான தலைவலி' },
  blurred_vision: { mr: 'अंधुक दृष्टी', ta: 'மங்கலான பார்வை' },
  swelling_face_hands: { mr: 'चेहरा किंवा हातांवर सूज', ta: 'முகம் அல்லது கைகளில் வீக்கம்' },
  difficulty_breathing: { mr: 'श्वास घेण्यास त्रास', ta: 'மூச்சு விடுவதில் சிரமம்' },
};

function formatSymptom(code: string, lang: VoiceLang): string {
  const custom = SYMPTOM_VOICE_LABELS[code as Symptom]?.[lang];
  if (custom) return custom;
  if (Object.prototype.hasOwnProperty.call(SYMPTOM_LABELS, code)) {
    return SYMPTOM_LABELS[code as Symptom][toUiLang(lang)];
  }
  return code;
}

function bpPhrase(sys: number, dia: number, lang: VoiceLang): string {
  if (lang === 'hi') return `BP ${sys} बाय ${dia}`;
  if (lang === 'mr') return `BP ${sys} बाय ${dia}`;
  if (lang === 'ta') return `BP ${sys} பை ${dia}`;
  return `BP ${sys} by ${dia}`;
}

export function buildReadback(extraction: Extraction, lang: VoiceLang): string {
  const parts: string[] = [];

  if (extraction.patient_name.trim()) {
    parts.push(extraction.patient_name.trim());
  }

  if (extraction.age_or_pregnancy_month.trim()) {
    parts.push(extraction.age_or_pregnancy_month.trim());
  } else if (extraction.is_pregnant) {
    parts.push(
      lang === 'hi'
        ? 'गर्भवती'
        : lang === 'mr'
          ? 'गरोदर'
          : lang === 'ta'
            ? 'கர்ப்பிணி'
            : 'pregnant',
    );
  }

  const { bp_systolic, bp_diastolic, weight_kg, temperature_c, sugar, respiratory_rate } =
    extraction.vitals;

  if (bp_systolic != null && bp_diastolic != null) {
    parts.push(bpPhrase(bp_systolic, bp_diastolic, lang));
  }
  if (weight_kg != null) {
    parts.push(`${weight_kg} kg`);
  }
  if (temperature_c != null) {
    parts.push(`${temperature_c} °C`);
  }
  if (sugar != null) {
    parts.push(`sugar ${sugar}`);
  }
  if (respiratory_rate != null) {
    parts.push(`breathing ${respiratory_rate}/min`);
  }

  for (const code of extraction.symptoms) {
    parts.push(formatSymptom(code, lang));
  }
  for (const note of extraction.other_symptoms) {
    if (note.trim()) parts.push(note.trim());
  }
  for (const med of extraction.medicines_given) {
    if (med.trim()) parts.push(med.trim());
  }
  if (extraction.next_visit.trim()) {
    parts.push(extraction.next_visit.trim());
  }

  const body = parts.join(', ');
  const confirmQ = SPOKEN_LINES[lang].confirmQ;
  return body ? `${body}. ${confirmQ}` : confirmQ;
}
