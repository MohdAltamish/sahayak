import { VISIT_TYPES, type VisitType } from '../rules/vocabulary';

export type Vitals = {
  bp_systolic?: number | null;
  bp_diastolic?: number | null;
  weight_kg?: number | null;
  temperature_c?: number | null;
  pulse?: number | null;
  respiratory_rate?: number | null;
  sugar?: number | null;
};

export type Extraction = {
  visit_type: VisitType;
  patient_name: string;
  age_or_pregnancy_month: string;
  is_pregnant: boolean;
  vitals: Vitals;
  symptoms: string[];
  other_symptoms: string[];
  medicines_given: string[];
  next_visit: string;
  observations: Record<string, any>;
  services: Record<string, any>;
  missing_checks: string[];
  confidence: Record<string, number>;
  unclear: string[];
  summary_en: string;
};

export type AskResponse = {
  answer: string;
  sources: string[];
};

export type MessageResponse = {
  message: string;
};

function toNum(v: unknown): number | null | undefined {
  if (v === null) return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return undefined;
}

function toStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((item) => String(item ?? '').trim()).filter(Boolean);
}

export function normalizeExtraction(raw: unknown, fallbackType: VisitType = 'other'): Extraction {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  const vType = VISIT_TYPES.includes(r.visit_type) ? (r.visit_type as VisitType) : fallbackType;
  const v = r.vitals && typeof r.vitals === 'object' ? (r.vitals as Record<string, any>) : {};

  return {
    visit_type: vType,
    patient_name: typeof r.patient_name === 'string' ? r.patient_name : '',
    age_or_pregnancy_month: typeof r.age_or_pregnancy_month === 'string' ? r.age_or_pregnancy_month : '',
    is_pregnant: Boolean(r.is_pregnant),
    vitals: {
      bp_systolic: toNum(v.bp_systolic),
      bp_diastolic: toNum(v.bp_diastolic),
      weight_kg: toNum(v.weight_kg),
      temperature_c: toNum(v.temperature_c),
      pulse: toNum(v.pulse),
      respiratory_rate: toNum(v.respiratory_rate),
      sugar: toNum(v.sugar),
    },
    symptoms: toStringArray(r.symptoms),
    other_symptoms: toStringArray(r.other_symptoms),
    medicines_given: toStringArray(r.medicines_given),
    next_visit: typeof r.next_visit === 'string' ? r.next_visit : '',
    observations: r.observations && typeof r.observations === 'object' ? r.observations : {},
    services: r.services && typeof r.services === 'object' ? r.services : {},
    missing_checks: toStringArray(r.missing_checks),
    confidence: r.confidence && typeof r.confidence === 'object' ? r.confidence : {},
    unclear: toStringArray(r.unclear),
    summary_en: typeof r.summary_en === 'string' ? r.summary_en : '',
  };
}

export function emptyExtraction(visit_type: VisitType): Extraction {
  return {
    visit_type,
    patient_name: '',
    age_or_pregnancy_month: '',
    is_pregnant: false,
    vitals: {},
    symptoms: [],
    other_symptoms: [],
    medicines_given: [],
    next_visit: '',
    observations: {},
    services: {},
    missing_checks: [],
    confidence: {},
    unclear: [],
    summary_en: '',
  };
}
