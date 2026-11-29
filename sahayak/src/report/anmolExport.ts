import type { Person, Referral, Visit } from '../db';
import type { VoiceVisit } from '../store/voiceVisits';

export type AnmolExportInput = {
  persons: Person[];
  visits: Visit[];
  voiceVisits?: VoiceVisit[];
  referrals: Referral[];
  village?: string;
  ashaName?: string;
};

export const ANMOL_HEADERS = [
  'RCH_Beneficiary_ID',
  'Beneficiary_Name',
  'Category',
  'Household_ID',
  'Village',
  'Phone',
  'DOB',
  'LMP_Date',
  'EDD_Date',
  'Visit_Date',
  'Service_Type',
  'Triage_Level',
  'BP_mmHg',
  'Weight_kg',
  'Temp_C',
  'Danger_Signs',
  'Medicines_Given',
  'Referral_Facility',
  'Referral_Status',
  'Next_Visit_Due',
  'ASHA_Name',
] as const;

export function csvCell(value: unknown): string {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  // Guard spreadsheet formula injection (=, +, -, @) while keeping clean negative numbers only when numeric
  const safe = /^[=+@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildAnmolRchCsv(input: AnmolExportInput): string {
  const personById = new Map<string, Person>();
  const personByName = new Map<string, Person>();
  for (const p of input.persons) {
    personById.set(p.id, p);
    personByName.set(p.name.trim().toLowerCase(), p);
  }

  const refByVisitId = new Map<string, Referral>();
  const latestRefByPersonId = new Map<string, Referral>();
  for (const r of input.referrals) {
    if (r.visit_id) refByVisitId.set(r.visit_id, r);
    latestRefByPersonId.set(r.person_id, r);
  }

  const rows: string[][] = [[...ANMOL_HEADERS]];
  const seenSignatures = new Set<string>();

  for (const v of input.visits) {
    const person =
      personById.get(v.person_id) ??
      personByName.get((v.extraction?.patient_name || '').trim().toLowerCase());
    const ref = refByVisitId.get(v.id) ?? (person ? latestRefByPersonId.get(person.id) : undefined);
    const vitals = v.extraction?.vitals ?? {};
    const bp =
      vitals.bp_systolic != null && vitals.bp_diastolic != null
        ? `${vitals.bp_systolic}/${vitals.bp_diastolic}`
        : '';
    const triggers = (v.triggers || [])
      .map((t: any) => t?.label?.en || t?.id || '')
      .filter(Boolean);
    const dangerSigns =
      triggers.length > 0
        ? triggers.join('; ')
        : (v.extraction?.symptoms || []).join('; ');

    const name = person?.name || v.extraction?.patient_name || v.person_id;
    seenSignatures.add(`${v.date}|${name.trim().toLowerCase()}`);

    rows.push([
      person?.id || v.person_id,
      name,
      person?.category || v.type,
      person?.household_id || '',
      input.village || person?.address || '',
      person?.phone || '',
      person?.dob || '',
      person?.lmp || '',
      person?.edd || '',
      v.date,
      v.type.toUpperCase(),
      v.alert_level.toUpperCase(),
      bp,
      vitals.weight_kg != null ? String(vitals.weight_kg) : '',
      vitals.temperature_c != null ? String(vitals.temperature_c) : '',
      dangerSigns,
      (v.extraction?.medicines_given || []).join('; '),
      ref?.facility || (v.alert_level === 'red' ? 'Nearest PHC' : ''),
      ref?.status || (v.alert_level === 'red' ? 'Pending' : ''),
      v.extraction?.next_visit || '',
      input.ashaName || 'ASHA',
    ]);
  }

  // Include standalone voiceVisits not already mirrored into visits
  for (const vv of input.voiceVisits ?? []) {
    const date = vv.created_at.slice(0, 10);
    const name = vv.patient_name || 'Patient';
    const sig = `${date}|${name.trim().toLowerCase()}`;
    if (seenSignatures.has(sig)) continue;
    const person = personByName.get(name.trim().toLowerCase());
    const ref = person ? latestRefByPersonId.get(person.id) : undefined;

    rows.push([
      person?.id || vv.id,
      name,
      person?.category || 'voice',
      person?.household_id || '',
      input.village || person?.address || '',
      person?.phone || '',
      person?.dob || '',
      person?.lmp || '',
      person?.edd || '',
      date,
      'VOICE',
      vv.danger_flag ? 'RED' : 'GREEN',
      vv.readings.bp,
      vv.readings.weight,
      vv.readings.temperature,
      vv.danger_reason || vv.symptoms.join('; '),
      vv.given.join('; '),
      ref?.facility || (vv.referral_advised ? 'Nearest PHC' : ''),
      ref?.status || (vv.referral_advised ? 'Pending' : ''),
      vv.next_visit,
      input.ashaName || 'ASHA',
    ]);
  }

  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\n');
}
