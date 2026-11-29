import { emptyExtraction, type Extraction } from '../ai/schemas';
import type { Person, Referral, Visit } from '../db';
import type { VoiceVisit } from '../store/voiceVisits';
import {
  applyExtractionToForm,
  formToExtraction,
  initialRecordForm,
  symptomChoices,
  validateForm,
} from './recordDraft';
import { assessExtraction, buildVisitRecords, matchPerson } from './review';
import {
  buildReportText,
  gestationalWeeks,
  selectFlaggedCases,
  summariseVisits,
  updateReferralStatus,
  visitsForPerson,
} from './selectors';

const sunita: Person = {
  id: 'p1',
  household_id: 'H1',
  name: 'Sunita Devi',
  sex: 'F',
  category: 'pregnant',
};

function ext(patch: Partial<Extraction> = {}): Extraction {
  return { ...emptyExtraction('anc'), ...patch };
}

describe('initialRecordForm', () => {
  it('reads prefill, person and visit type from route params', () => {
    const f = initialRecordForm({ prefill: '  Sunita BP 150 by 100 ', personId: 'p1' }, [sunita]);
    expect(f.transcript).toBe('Sunita BP 150 by 100');
    expect(f.personId).toBe('p1');
    expect(f.name).toBe('Sunita Devi');
    expect(f.visitType).toBe('anc');
  });

  it('ignores unknown people and invalid visit types', () => {
    const f = initialRecordForm({ personId: 'nope', visitType: 'surgery' }, [sunita]);
    expect(f.personId).toBeNull();
    expect(f.visitType).toBe('other');
    expect(initialRecordForm({ visitType: ['newborn'] }, []).visitType).toBe('newborn');
  });
});

describe('form <-> extraction', () => {
  it('converts typed readings into numbers the danger rules use', () => {
    const f = { ...initialRecordForm({ personId: 'p1' }, [sunita]), bpSys: '160', bpDia: '110', temp: '37,5' };
    const e = formToExtraction(f);
    expect(e.vitals.bp_systolic).toBe(160);
    expect(e.vitals.temperature_c).toBe(37.5);
    expect(e.is_pregnant).toBe(true);
    expect(assessExtraction(e, 'anc', 'en').safety.level).toBe('red');
  });

  it('keeps a chosen person name when filling from a note', () => {
    const f = initialRecordForm({ personId: 'p1' }, [sunita]);
    const filled = applyExtractionToForm(
      f,
      ext({ patient_name: 'Someone Else', vitals: { bp_systolic: 120, bp_diastolic: 80 }, symptoms: ['fever'] }),
      'anc',
    );
    expect(filled.name).toBe('Sunita Devi');
    expect(filled.bpSys).toBe('120');
    expect(filled.symptoms).toEqual(['fever']);
  });

  it('validates missing names and impossible readings', () => {
    const f = initialRecordForm({}, []);
    expect(validateForm(f)).toContain('Add the patient name or pick a person.');
    const bad = { ...f, name: 'A', bpSys: '400', bpDia: '', temp: '101' };
    const errs = validateForm(bad);
    expect(errs.some((e) => e.includes('both BP'))).toBe(true);
    expect(errs.some((e) => e.includes('°C'))).toBe(true);
    expect(validateForm({ ...f, name: 'A', bpSys: '120', bpDia: '80' })).toEqual([]);
  });

  it('shows selected symptoms even when outside the visit type list', () => {
    expect(symptomChoices('child', ['vaginal_bleeding'])).toContain('vaginal_bleeding');
  });
});

describe('buildVisitRecords', () => {
  const now = new Date('2026-11-29T08:00:00Z');
  let n = 0;
  const makeId = () => `id${++n}`;

  it('refuses to build anything without confirmation', () => {
    const e = ext({ patient_name: 'Sunita Devi' });
    expect(() =>
      buildVisitRecords({
        extraction: e,
        visitType: 'anc',
        safety: assessExtraction(e, 'anc', 'en').safety,
        transcript: '',
        lang: 'en',
        confirmed: false,
        offline: false,
      }),
    ).toThrow();
  });

  it('creates a referral for a red visit of a registered person', () => {
    const e = ext({ patient_name: 'Sunita Devi', is_pregnant: true, vitals: { bp_systolic: 160, bp_diastolic: 110 } });
    const safety = assessExtraction(e, 'anc', 'en').safety;
    const r = buildVisitRecords({
      extraction: e,
      visitType: 'anc',
      safety,
      transcript: ' note ',
      lang: 'en',
      person: sunita,
      confirmed: true,
      offline: true,
      now,
      makeId,
    });
    expect(r.visit.person_id).toBe('p1');
    expect(r.visit.date).toBe('2026-11-29');
    expect(r.visit.alert_level).toBe('red');
    expect(r.visit.created_offline).toBe(true);
    expect(r.voiceVisit.danger_flag).toBe(true);
    expect(r.voiceVisit.confirmed_by_user).toBe(true);
    expect(r.referral?.status).toBe('Pending');
  });

  it('uses an ad hoc person id and no referral for a green visit of an unknown person', () => {
    const e = ext({ patient_name: 'New Person' });
    const r = buildVisitRecords({
      extraction: e,
      visitType: 'anc',
      safety: assessExtraction(e, 'anc', 'en').safety,
      transcript: '',
      lang: 'en',
      confirmed: true,
      offline: false,
      now,
      makeId,
    });
    expect(r.visit.person_id.startsWith('ad_hoc_')).toBe(true);
    expect(r.referral).toBeNull();
  });

  it('matches spoken names to registered people ignoring case and spaces', () => {
    expect(matchPerson('  sunita   devi ', [sunita])?.id).toBe('p1');
    expect(matchPerson('', [sunita])).toBeUndefined();
  });
});

describe('selectors', () => {
  const visit = (id: string, date: string, level: Visit['alert_level'], person_id = 'p1'): Visit => ({
    id,
    person_id,
    type: 'anc',
    date,
    transcript: '',
    extraction: ext(),
    alert_level: level,
    triggers: level === 'green' ? [] : [{ label: { en: 'High BP' } }],
    confirmed_by_asha: true,
    created_offline: false,
  });

  it('sorts a person\u2019s visits newest first', () => {
    const list = visitsForPerson([visit('a', '2026-11-01', 'green'), visit('b', '2026-11-20', 'red'), visit('c', '2026-11-05', 'green', 'p2')], 'p1');
    expect(list.map((v) => v.id)).toEqual(['b', 'a']);
  });

  it('records referral status history', () => {
    const r: Referral = { id: 'r', person_id: 'p1', visit_id: 'v', facility: 'PHC', reason: 'x', status: 'Pending', history: [{ at: 1, status: 'Pending' }] };
    const next = updateReferralStatus(r, 'Treated', 5);
    expect(next.status).toBe('Treated');
    expect(next.history).toHaveLength(2);
    expect(updateReferralStatus(next, 'Treated')).toBe(next);
  });

  it('summarises visits in a period', () => {
    const s = summariseVisits([visit('a', '2026-11-01', 'green'), visit('b', '2026-11-20', 'red'), visit('c', '2026-11-25', 'amber')], [], '2026-11-15');
    expect(s).toMatchObject({ total: 2, red: 1, amber: 1, green: 0, byType: { anc: 2 } });
    expect(buildReportText({ periodLabel: 'Week', summary: s })).toContain('Visits: 2 (red 1, amber 1, green 0)');
  });

  it('lists flagged cases red first and skips voice visits already recorded as visits', () => {
    const vv = (id: string, name: string, created: string): VoiceVisit => ({
      id,
      patient_name: name,
      age_or_pregnancy_month: '',
      symptoms: [],
      readings: { bp: '', weight: '', temperature: '', sugar: '' },
      given: [],
      danger_flag: true,
      danger_reason: 'Fits',
      referral_advised: true,
      next_visit: '',
      language: 'hi',
      confirmed_by_user: true,
      created_at: created,
      sync_status: 'pending',
    });
    const cases = selectFlaggedCases({
      visits: [visit('a', '2026-11-29', 'amber'), visit('b', '2026-11-29', 'red', 'p9'), visit('old', '2026-10-01', 'red')],
      voiceVisits: [vv('v1', 'Sunita Devi', '2026-11-29T07:00:00Z'), vv('v2', 'Meena', '2026-11-29T06:00:00Z')],
      persons: [sunita],
      sinceIso: '2026-11-29',
    });
    expect(cases.map((c) => c.level)).toEqual(['red', 'red', 'amber']);
    expect(cases.find((c) => c.name === 'Meena')?.source).toBe('voice');
    expect(cases.some((c) => c.key === 'voice_v1')).toBe(false);
    expect(cases.some((c) => c.key === 'visit_old')).toBe(false);
  });

  it('computes gestational weeks from LMP', () => {
    expect(gestationalWeeks('2026-09-06', new Date('2026-11-29'))).toBe(12);
    expect(gestationalWeeks(undefined)).toBeNull();
  });
});
