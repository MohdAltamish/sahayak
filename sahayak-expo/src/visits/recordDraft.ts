// Pure helpers for the Record screen form.

import { emptyExtraction, type Extraction } from '../ai/schemas';
import type { Person } from '../db';
import type { VisitType } from '../rules/vocabulary';
import { toVisitType } from './review';

export type RecordParams = {
  prefill?: string | string[];
  personId?: string | string[];
  visitType?: string | string[];
};

export type RecordForm = {
  personId: string | null;
  name: string;
  ageOrMonth: string;
  visitType: VisitType;
  transcript: string;
  bpSys: string;
  bpDia: string;
  weight: string;
  temp: string;
  symptoms: string[];
  medicines: string;
  nextVisit: string;
};

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? '';
}

export function visitTypeForCategory(c: Person['category'] | undefined): VisitType {
  switch (c) {
    case 'pregnant':
      return 'anc';
    case 'mother':
      return 'postnatal';
    case 'newborn':
      return 'newborn';
    case 'child':
      return 'child';
    default:
      return 'other';
  }
}

/** Starting form state from route params (?prefill, ?personId, ?visitType). */
export function initialRecordForm(params: RecordParams, persons: Person[]): RecordForm {
  const personId = first(params.personId).trim();
  const person = personId ? persons.find((p) => p.id === personId) : undefined;
  const visitType =
    toVisitType(first(params.visitType)) ?? (person ? visitTypeForCategory(person.category) : 'other');
  return {
    personId: person?.id ?? null,
    name: person?.name ?? '',
    ageOrMonth: '',
    visitType,
    transcript: first(params.prefill).trim(),
    bpSys: '',
    bpDia: '',
    weight: '',
    temp: '',
    symptoms: [],
    medicines: '',
    nextVisit: '',
  };
}

function num(v: string): number | null {
  const t = v.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function str(n: number | null | undefined): string {
  return n == null ? '' : String(n);
}

/** Form fields to an Extraction the danger rules can read. */
export function formToExtraction(form: RecordForm, base?: Extraction | null): Extraction {
  const e = base ? { ...base } : emptyExtraction(form.visitType);
  return {
    ...e,
    visit_type: form.visitType,
    patient_name: form.name.trim(),
    age_or_pregnancy_month: form.ageOrMonth.trim(),
    is_pregnant: form.visitType === 'anc' || Boolean(base?.is_pregnant),
    vitals: {
      ...(base?.vitals ?? {}),
      bp_systolic: num(form.bpSys),
      bp_diastolic: num(form.bpDia),
      weight_kg: num(form.weight),
      temperature_c: num(form.temp),
    },
    symptoms: [...form.symptoms],
    medicines_given: form.medicines
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    next_visit: form.nextVisit.trim(),
  };
}

/** Copy an extraction (from the note) into the form, keeping a chosen person and type. */
export function applyExtractionToForm(form: RecordForm, e: Extraction, visitType: VisitType): RecordForm {
  return {
    ...form,
    name: form.personId ? form.name : e.patient_name || form.name,
    ageOrMonth: e.age_or_pregnancy_month || form.ageOrMonth,
    visitType,
    bpSys: str(e.vitals.bp_systolic) || form.bpSys,
    bpDia: str(e.vitals.bp_diastolic) || form.bpDia,
    weight: str(e.vitals.weight_kg) || form.weight,
    temp: str(e.vitals.temperature_c) || form.temp,
    symptoms: Array.from(new Set([...form.symptoms, ...e.symptoms])),
    medicines: e.medicines_given.length ? e.medicines_given.join(', ') : form.medicines,
    nextVisit: e.next_visit || form.nextVisit,
  };
}

/** Basic sanity limits so a mistyped number is caught before saving. */
export function validateForm(form: RecordForm): string[] {
  const errors: string[] = [];
  if (!form.name.trim()) errors.push('Add the patient name or pick a person.');
  const sys = num(form.bpSys);
  const dia = num(form.bpDia);
  if ((sys == null) !== (dia == null)) errors.push('Enter both BP numbers, e.g. 120 and 80.');
  if (sys != null && (sys < 50 || sys > 260)) errors.push('Top BP number looks wrong (50 to 260).');
  if (dia != null && (dia < 30 || dia > 180)) errors.push('Bottom BP number looks wrong (30 to 180).');
  const w = num(form.weight);
  if (w != null && (w <= 0 || w > 200)) errors.push('Weight looks wrong (0 to 200 kg).');
  const t = num(form.temp);
  if (t != null && (t < 30 || t > 45)) errors.push('Temperature must be in °C (30 to 45).');
  for (const [label, v] of [
    ['BP', form.bpSys],
    ['BP', form.bpDia],
    ['Weight', form.weight],
    ['Temperature', form.temp],
  ] as const) {
    if (v.trim() && num(v) == null) errors.push(`${label} must be a number.`);
  }
  return Array.from(new Set(errors));
}

/** Symptom chips worth showing for each visit type (the danger-sign vocabulary). */
export const SYMPTOMS_BY_TYPE: Record<VisitType, readonly string[]> = {
  anc: [
    'vaginal_bleeding',
    'convulsions',
    'severe_headache',
    'blurred_vision',
    'high_fever',
    'fever',
    'severe_abdominal_pain',
    'swelling_face_hands',
    'difficulty_breathing',
    'reduced_fetal_movement',
    'leaking_water',
  ],
  postnatal: [
    'heavy_bleeding',
    'foul_discharge',
    'breast_pain',
    'high_fever',
    'fever',
    'convulsions',
    'severe_headache',
    'blurred_vision',
    'difficulty_breathing',
  ],
  newborn: [
    'not_feeding',
    'fast_breathing',
    'chest_indrawing',
    'lethargic',
    'convulsions',
    'high_fever',
    'yellow_palms_soles',
    'umbilical_redness',
    'low_birth_weight',
  ],
  child: [
    'unable_to_drink',
    'vomits_everything',
    'severe_dehydration',
    'convulsions',
    'lethargic',
    'fast_breathing',
    'chest_indrawing',
    'high_fever',
    'fever',
  ],
  other: ['high_fever', 'fever', 'convulsions', 'difficulty_breathing', 'severe_headache', 'lethargic'],
};

export function symptomChoices(visitType: VisitType, selected: string[]): string[] {
  return Array.from(new Set([...SYMPTOMS_BY_TYPE[visitType], ...selected]));
}
