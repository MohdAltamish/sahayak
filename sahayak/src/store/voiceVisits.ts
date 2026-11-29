import type { Extraction } from '../ai/schemas';
import { all, clearStore, get, put, uid } from '../db';
import { toUiLang, type VoiceLang } from '../voice/langs';
import type { Result } from '../rules/engine';

export type VoiceVisitReadings = {
  bp: string;
  weight: string;
  temperature: string;
  sugar: string;
};

export type VoiceVisit = {
  id: string;
  patient_name: string;
  age_or_pregnancy_month: string;
  symptoms: string[];
  readings: VoiceVisitReadings;
  given: string[];
  danger_flag: boolean;
  danger_reason: string;
  referral_advised: boolean;
  next_visit: string;
  language: VoiceLang;
  confirmed_by_user: boolean;
  created_at: string;
  sync_status: 'pending' | 'synced';
};

function formatReadings(extraction: Extraction): VoiceVisitReadings {
  const { bp_systolic, bp_diastolic, weight_kg, temperature_c, sugar } = extraction.vitals;
  return {
    bp: bp_systolic != null && bp_diastolic != null ? `${bp_systolic}/${bp_diastolic}` : '',
    weight: weight_kg != null ? `${weight_kg} kg` : '',
    temperature: temperature_c != null ? `${temperature_c} °C` : '',
    sugar: sugar != null ? String(sugar) : '',
  };
}

export function buildConfirmedVoiceVisit(params: {
  extraction: Extraction;
  language: VoiceLang;
  safetyResult?: Result;
  confirmed: boolean;
  now?: Date;
}): VoiceVisit {
  if (!params.confirmed) {
    throw new Error('Cannot build a voice visit without user confirmation');
  }
  const { extraction, language, safetyResult } = params;
  const uiLang = toUiLang(language);
  const redTriggers = safetyResult?.triggers.filter((t) => t.level === 'red') ?? [];
  const dangerFlag = safetyResult?.level === 'red' || redTriggers.length > 0;
  const dangerReason = dangerFlag
    ? redTriggers.map((t) => t.label[uiLang] || t.label.en).join(', ')
    : '';

  const symptoms = [...extraction.symptoms, ...extraction.other_symptoms].filter(Boolean);

  return {
    id: uid(),
    patient_name: extraction.patient_name,
    age_or_pregnancy_month: extraction.age_or_pregnancy_month,
    symptoms,
    readings: formatReadings(extraction),
    given: [...extraction.medicines_given],
    danger_flag: dangerFlag,
    danger_reason: dangerReason,
    referral_advised: dangerFlag,
    next_visit: extraction.next_visit,
    language,
    confirmed_by_user: true,
    created_at: (params.now ?? new Date()).toISOString(),
    sync_status: 'pending',
  };
}

function notifyVisitsChanged(): void {
  try {
    window.dispatchEvent(new Event('sahayak-visits-changed'));
  } catch {
    /* non-browser test env */
  }
}

export async function saveConfirmedVisit(visit: VoiceVisit): Promise<VoiceVisit> {
  if (!visit.confirmed_by_user) {
    throw new Error('Refusing to save unconfirmed draft visit');
  }
  await put('voiceVisits', visit);
  notifyVisitsChanged();
  return visit;
}

export async function listVoiceVisits(): Promise<VoiceVisit[]> {
  const items = await all<VoiceVisit>('voiceVisits');
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function filterAndSortTodayVisits(visits: VoiceVisit[], now: Date = new Date()): VoiceVisit[] {
  const todayPrefix = now.toISOString().slice(0, 10);
  return visits
    .filter((v) => v.created_at.startsWith(todayPrefix))
    .sort((a, b) => {
      if (a.danger_flag !== b.danger_flag) return a.danger_flag ? -1 : 1;
      return b.created_at.localeCompare(a.created_at);
    });
}

export async function listTodayVoiceVisits(now: Date = new Date()): Promise<VoiceVisit[]> {
  const items = await all<VoiceVisit>('voiceVisits');
  return filterAndSortTodayVisits(items, now);
}

export async function updateVoiceVisitNextVisit(id: string, nextVisit: string): Promise<void> {
  const existing = await get<VoiceVisit>('voiceVisits', id);
  if (!existing) return;
  await put('voiceVisits', {
    ...existing,
    next_visit: nextVisit,
    sync_status: 'pending',
  });
  notifyVisitsChanged();
}

export async function markVoiceVisitsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const set = new Set(ids);
  const allVisits = await all<VoiceVisit>('voiceVisits');
  for (const v of allVisits) {
    if (set.has(v.id) && v.sync_status !== 'synced') {
      await put('voiceVisits', { ...v, sync_status: 'synced' });
    }
  }
  notifyVisitsChanged();
}

export async function clearVoiceVisits(): Promise<void> {
  await clearStore('voiceVisits');
  notifyVisitsChanged();
}
