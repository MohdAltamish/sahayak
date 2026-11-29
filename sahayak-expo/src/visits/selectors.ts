// Pure selectors used by the Person, Report and Supervisor screens.

import type { Person, Referral, Visit } from '../db';
import type { VoiceVisit } from '../store/voiceVisits';

export type AlertLevel = 'red' | 'amber' | 'green';

const LEVEL_RANK: Record<AlertLevel, number> = { red: 0, amber: 1, green: 2 };

export function visitsForPerson(visits: Visit[], personId: string): Visit[] {
  return visits
    .filter((v) => v.person_id === personId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function referralsForPerson(referrals: Referral[], personId: string): Referral[] {
  return referrals
    .filter((r) => r.person_id === personId)
    .sort((a, b) => (b.history.at(-1)?.at ?? 0) - (a.history.at(-1)?.at ?? 0));
}

export function updateReferralStatus(
  referral: Referral,
  status: Referral['status'],
  at: number = Date.now(),
): Referral {
  if (referral.status === status) return referral;
  return { ...referral, status, history: [...referral.history, { at, status }] };
}

/** Whole weeks since the last menstrual period, or null. */
export function gestationalWeeks(lmp: string | undefined, now: Date = new Date()): number | null {
  if (!lmp) return null;
  const t = Date.parse(lmp);
  if (Number.isNaN(t)) return null;
  const weeks = Math.floor((now.getTime() - t) / (7 * 24 * 3600 * 1000));
  return weeks >= 0 && weeks <= 45 ? weeks : null;
}

/** Age in days from an ISO date, or null. */
export function ageInDays(iso: string | undefined, now: Date = new Date()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const days = Math.floor((now.getTime() - t) / (24 * 3600 * 1000));
  return days >= 0 ? days : null;
}

export function isoDaysAgo(days: number, now: Date = new Date()): string {
  return new Date(now.getTime() - days * 24 * 3600 * 1000).toISOString().slice(0, 10);
}

export type ReportSummary = {
  total: number;
  red: number;
  amber: number;
  green: number;
  byType: Record<string, number>;
  referrals: Record<Referral['status'], number>;
};

/** Counts for visits on or after `sinceIso` (inclusive). */
export function summariseVisits(visits: Visit[], referrals: Referral[], sinceIso: string): ReportSummary {
  const inRange = visits.filter((v) => v.date >= sinceIso);
  const byType: Record<string, number> = {};
  for (const v of inRange) byType[v.type] = (byType[v.type] ?? 0) + 1;
  const referralsOut: ReportSummary['referrals'] = {
    Pending: 0,
    'Reached facility': 0,
    Treated: 0,
    Lost: 0,
  };
  for (const r of referrals) referralsOut[r.status] = (referralsOut[r.status] ?? 0) + 1;
  return {
    total: inRange.length,
    red: inRange.filter((v) => v.alert_level === 'red').length,
    amber: inRange.filter((v) => v.alert_level === 'amber').length,
    green: inRange.filter((v) => v.alert_level === 'green').length,
    byType,
    referrals: referralsOut,
  };
}

export type FlaggedCase = {
  key: string;
  personId: string | null;
  name: string;
  level: 'red' | 'amber';
  reason: string;
  date: string;
  source: 'visit' | 'voice';
};

/**
 * Flagged cases for the supervisor: red and amber visits since `sinceIso`, plus
 * flagged voice visits that have no matching visit row. Red first, then newest.
 */
export function selectFlaggedCases(params: {
  visits: Visit[];
  voiceVisits: VoiceVisit[];
  persons: Person[];
  sinceIso: string;
}): FlaggedCase[] {
  const names = new Map(params.persons.map((p) => [p.id, p.name]));
  const out: FlaggedCase[] = [];
  const seen = new Set<string>();

  for (const v of params.visits) {
    if (v.date < params.sinceIso) continue;
    if (v.alert_level !== 'red' && v.alert_level !== 'amber') continue;
    const name = names.get(v.person_id) ?? (v.extraction?.patient_name || 'Patient');
    const reason =
      (v.triggers ?? [])
        .map((t: any) => t?.label?.en)
        .filter(Boolean)
        .join(', ') || 'Danger sign';
    out.push({
      key: `visit_${v.id}`,
      personId: names.has(v.person_id) ? v.person_id : null,
      name,
      level: v.alert_level,
      reason,
      date: v.date,
      source: 'visit',
    });
    seen.add(`${name.toLowerCase()}|${v.date}`);
  }

  for (const vv of params.voiceVisits) {
    if (!vv.danger_flag) continue;
    const date = vv.created_at.slice(0, 10);
    if (date < params.sinceIso) continue;
    if (seen.has(`${vv.patient_name.toLowerCase()}|${date}`)) continue;
    const person = params.persons.find(
      (p) => p.name.toLowerCase() === vv.patient_name.toLowerCase(),
    );
    out.push({
      key: `voice_${vv.id}`,
      personId: person?.id ?? null,
      name: vv.patient_name,
      level: 'red',
      reason: vv.danger_reason || 'Danger sign',
      date,
      source: 'voice',
    });
  }

  return out.sort(
    (a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || b.date.localeCompare(a.date),
  );
}

export function buildReportText(params: {
  periodLabel: string;
  summary: ReportSummary;
  ashaName?: string;
}): string {
  const s = params.summary;
  const lines = [
    `Sahayak report · ${params.periodLabel}${params.ashaName ? ` · ${params.ashaName}` : ''}`,
    `Visits: ${s.total} (red ${s.red}, amber ${s.amber}, green ${s.green})`,
    ...Object.entries(s.byType).map(([t, n]) => `  ${t}: ${n}`),
    `Referrals: pending ${s.referrals.Pending}, reached ${s.referrals['Reached facility']}, treated ${s.referrals.Treated}, lost ${s.referrals.Lost}`,
  ];
  return lines.join('\n');
}
