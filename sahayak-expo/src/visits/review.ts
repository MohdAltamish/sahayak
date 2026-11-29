// Shared "review then save" flow used by the Speak tab and the Record screen.
// Nothing here saves a visit unless the ASHA has confirmed it (spec F2).

import { extractVisit } from '../ai/client';
import type { Extraction } from '../ai/schemas';
import { all, put, uid, type Person, type Referral, type Visit } from '../db';
import { inferVisitType } from '../extract/inferVisitType';
import { mergeLlmExtraction } from '../extract/mergeLlmExtraction';
import { voiceExtract } from '../extract/voiceExtract';
import type { Result } from '../rules/engine';
import type { VisitType } from '../rules/vocabulary';
import { evaluateVoice } from '../safety/voiceDanger';
import { isDeviceOnline, syncPending } from '../store/syncQueue';
import {
  buildConfirmedVoiceVisit,
  saveConfirmedVisit,
  type VoiceVisit,
} from '../store/voiceVisits';
import type { VoiceLang } from '../voice/langs';
import { buildReadback } from '../voice/readback';

export const DEFAULT_REFERRAL_FACILITY = 'PHC Rampur';

export type ReviewData = {
  extraction: Extraction;
  visitType: VisitType;
  safety: Result;
  readback: string;
  usedFallback: boolean;
};

export function toVisitType(v: string | null | undefined): VisitType | null {
  return v === 'anc' || v === 'postnatal' || v === 'newborn' || v === 'child' || v === 'other'
    ? v
    : null;
}

/** Danger check and spoken read-back for an extraction the ASHA may have edited. */
export function assessExtraction(
  extraction: Extraction,
  visitType: VisitType,
  lang: VoiceLang,
): { safety: Result; readback: string } {
  const withType: Extraction = { ...extraction, visit_type: visitType };
  return {
    safety: evaluateVoice(withType, visitType),
    readback: buildReadback(withType, lang),
  };
}

/**
 * Extract a visit from a transcript: on-device rules first, then the server LLM
 * (when reachable) fills only the gaps. Danger rules always run on the device.
 */
export async function reviewTranscript(params: {
  text: string;
  lang: VoiceLang;
  preferredType?: VisitType | null;
  knownNames: string[];
  context?: { category?: string; gestational_weeks?: number; age_days?: number; birth_weight_g?: number };
}): Promise<ReviewData> {
  const clean = params.text.trim();
  const localExt = voiceExtract(clean, params.lang);
  const inferred = params.preferredType ?? inferVisitType(clean, localExt);
  const visitType: VisitType = inferred === 'unknown' ? 'other' : inferred;

  const res = await extractVisit({
    transcript: clean,
    visit_type: visitType,
    language: params.lang,
    context: params.context ?? {},
    knownNames: params.knownNames,
    offline: !isDeviceOnline(),
  });

  const merged: Extraction = {
    ...mergeLlmExtraction(localExt, res.extraction),
    visit_type: visitType,
  };
  const { safety, readback } = assessExtraction(merged, visitType, params.lang);
  return { extraction: merged, visitType, safety, readback, usedFallback: res.usedFallback };
}

/** Find the registered person a spoken name refers to (case and spacing insensitive). */
export function matchPerson(name: string, persons: Person[]): Person | undefined {
  const key = name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key) return undefined;
  return persons.find((p) => p.name.trim().toLowerCase().replace(/\s+/g, ' ') === key);
}

/** Same date convention as the planner and demo data (UTC ISO date). */
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Pure: build the rows a confirmed visit writes. Throws when not confirmed. */
export function buildVisitRecords(params: {
  extraction: Extraction;
  visitType: VisitType;
  safety: Result;
  transcript: string;
  lang: VoiceLang;
  person?: Person;
  confirmed: boolean;
  offline: boolean;
  now?: Date;
  makeId?: () => string;
}): { voiceVisit: VoiceVisit; visit: Visit; referral: Referral | null } {
  if (!params.confirmed) {
    throw new Error('A visit can only be saved after the ASHA confirms it');
  }
  const makeId = params.makeId ?? uid;
  const now = params.now ?? new Date();
  const extraction: Extraction = {
    ...params.extraction,
    visit_type: params.visitType,
    patient_name: params.extraction.patient_name.trim() || params.person?.name || 'Patient',
  };

  const voiceVisit = buildConfirmedVoiceVisit({
    extraction,
    language: params.lang,
    safetyResult: params.safety,
    confirmed: true,
    now,
  });

  const visitId = makeId();
  const visit: Visit = {
    id: visitId,
    person_id: params.person?.id ?? `ad_hoc_${makeId()}`,
    type: params.visitType,
    date: todayIso(now),
    transcript: params.transcript.trim(),
    extraction,
    alert_level: params.safety.level,
    triggers: params.safety.triggers,
    confirmed_by_asha: true,
    created_offline: params.offline,
  };

  const referral: Referral | null =
    params.safety.level === 'red'
      ? {
        id: `ref_${makeId()}`,
        person_id: params.person?.id ?? visit.person_id,
        visit_id: visitId,
        facility: DEFAULT_REFERRAL_FACILITY,
        reason: voiceVisit.danger_reason || 'Red alert triggered during home visit',
        status: 'Pending',
        history: [{ at: now.getTime(), status: 'Pending' }],
      }
      : null;

  return { voiceVisit, visit, referral };
}

/** Save a confirmed visit to the device and try to sync it. */
export async function saveReviewedVisit(params: {
  extraction: Extraction;
  visitType: VisitType;
  safety: Result;
  transcript: string;
  lang: VoiceLang;
  personId?: string | null;
  confirmed: boolean;
}): Promise<{ voiceVisit: VoiceVisit; visit: Visit; referral: Referral | null }> {
  const persons = await all<Person>('persons');
  const person =
    (params.personId ? persons.find((p) => p.id === params.personId) : undefined) ??
    matchPerson(params.extraction.patient_name, persons);

  const records = buildVisitRecords({
    ...params,
    person,
    offline: !isDeviceOnline(),
  });

  await saveConfirmedVisit(records.voiceVisit);
  await put('visits', records.visit);
  if (records.referral) await put('referrals', records.referral);
  void syncPending();
  return records;
}
