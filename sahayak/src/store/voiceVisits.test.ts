import { describe, it, expect, vi } from 'vitest';
import {
  buildConfirmedVoiceVisit,
  filterAndSortTodayVisits,
  saveConfirmedVisit,
  type VoiceVisit,
} from './voiceVisits';
import { STORES } from '../db';
import { emptyExtraction } from '../ai/schemas';

describe('voiceVisits pure logic', () => {
  it('refuses to build or save an unconfirmed draft', async () => {
    const ext = emptyExtraction('anc');
    expect(() =>
      buildConfirmedVoiceVisit({ extraction: ext, language: 'hi', confirmed: false }),
    ).toThrow();

    const unconfirmed: VoiceVisit = {
      id: 'v1',
      patient_name: 'Sunita Devi',
      age_or_pregnancy_month: '8 months pregnant',
      symptoms: [],
      readings: { bp: '150/100', weight: '', temperature: '', sugar: '' },
      given: [],
      danger_flag: false,
      danger_reason: '',
      referral_advised: false,
      next_visit: '',
      language: 'hi',
      confirmed_by_user: false,
      created_at: new Date().toISOString(),
      sync_status: 'pending',
    };
    await expect(saveConfirmedVisit(unconfirmed)).rejects.toThrow();
  });

  it('builds a confirmed visit in the exact schema shape', () => {
    const ext = {
      ...emptyExtraction('anc'),
      patient_name: 'Sunita Devi',
      age_or_pregnancy_month: '8 months pregnant',
      is_pregnant: true,
      vitals: { bp_systolic: 150, bp_diastolic: 100 },
      other_symptoms: ['headache for 2 days'],
      medicines_given: ['iron tablets'],
    };

    const visit = buildConfirmedVoiceVisit({
      extraction: ext,
      language: 'hi',
      confirmed: true,
      now: new Date('2026-11-29T10:00:00.000Z'),
    });

    expect(visit.patient_name).toBe('Sunita Devi');
    expect(visit.readings).toEqual({ bp: '150/100', weight: '', temperature: '', sugar: '' });
    expect(visit.given).toEqual(['iron tablets']);
    expect(visit.confirmed_by_user).toBe(true);
    expect(visit.sync_status).toBe('pending');
  });

  it('sorts today visits with flagged cases on top', () => {
    const now = new Date('2026-11-29T12:00:00.000Z');
    const base: Omit<VoiceVisit, 'id' | 'danger_flag' | 'created_at'> = {
      patient_name: 'A',
      age_or_pregnancy_month: '',
      symptoms: [],
      readings: { bp: '', weight: '', temperature: '', sugar: '' },
      given: [],
      danger_reason: '',
      referral_advised: false,
      next_visit: '',
      language: 'hi',
      confirmed_by_user: true,
      sync_status: 'pending',
    };
    const list: VoiceVisit[] = [
      { ...base, id: '1', patient_name: 'Normal newer', danger_flag: false, created_at: '2026-11-29T11:30:00.000Z' },
      { ...base, id: '2', patient_name: 'Flagged older', danger_flag: true, created_at: '2026-11-29T09:00:00.000Z' },
      { ...base, id: '3', patient_name: 'Yesterday', danger_flag: true, created_at: '2026-11-28T09:00:00.000Z' },
    ];

    const sorted = filterAndSortTodayVisits(list, now);
    expect(sorted.map((v) => v.id)).toEqual(['2', '1']);
  });

  it('includes voiceVisits in STORES so wipeAllData and export clear it', async () => {
    expect(STORES).toContain('voiceVisits');
    const clearMock = vi.fn(async (_store: string) => {});
    for (const store of STORES) {
      await clearMock(store);
    }
    expect(clearMock).toHaveBeenCalledWith('voiceVisits');
  });
});
