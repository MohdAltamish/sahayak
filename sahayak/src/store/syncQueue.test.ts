import { describe, it, expect, vi } from 'vitest';
import { computeSyncSummary, syncPending } from './syncQueue';
import type { VoiceVisit } from './voiceVisits';

function sampleVisit(over: Partial<VoiceVisit> = {}): VoiceVisit {
  return {
    id: 'v-1',
    patient_name: 'Sunita Devi',
    age_or_pregnancy_month: '8 months pregnant',
    symptoms: ['severe_headache'],
    readings: { bp: '140/90', weight: '', temperature: '', sugar: '' },
    given: ['iron tablets'],
    danger_flag: true,
    danger_reason: 'High BP',
    referral_advised: true,
    next_visit: '',
    language: 'hi',
    confirmed_by_user: true,
    created_at: new Date().toISOString(),
    sync_status: 'pending',
    ...over,
  };
}

describe('syncQueue', () => {
  it('shows Waiting for network when offline with pending visits, then Synced after sync', async () => {
    let store: VoiceVisit[] = [sampleVisit({ id: 'v1', sync_status: 'pending' })];
    const now = new Date();

    const offlineSummary = computeSyncSummary(store, false, now);
    expect(offlineSummary.kind).toBe('offline');
    expect(offlineSummary.label).toContain('Waiting for network');
    expect(offlineSummary.todayCount).toBe(1);

    const postSync = vi.fn(async (visits: VoiceVisit[]) => visits.map((v) => v.id));
    const res = await syncPending({
      isOnline: () => true,
      loadVisits: async () => store,
      postSync,
      markSynced: async (ids) => {
        store = store.map((v) => (ids.includes(v.id) ? { ...v, sync_status: 'synced' } : v));
      },
    });

    expect(res.synced).toBe(1);
    expect(postSync).toHaveBeenCalledTimes(1);

    const onlineSummary = computeSyncSummary(store, true, now);
    expect(onlineSummary.kind).toBe('synced');
    expect(onlineSummary.pendingCount).toBe(0);
    expect(onlineSummary.label).toBe('Synced');
  });

  it('does not post when offline', async () => {
    const postSync = vi.fn(async () => []);
    const res = await syncPending({
      isOnline: () => false,
      loadVisits: async () => [sampleVisit()],
      postSync,
      markSynced: async () => {},
    });
    expect(res.synced).toBe(0);
    expect(postSync).not.toHaveBeenCalled();
  });
});
