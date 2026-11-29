import { useCallback, useEffect, useState } from 'react';
import {
  filterAndSortTodayVisits,
  listVoiceVisits,
  markVoiceVisitsSynced,
  type VoiceVisit,
} from './voiceVisits';

export type SyncBadgeKind = 'offline' | 'pending' | 'synced';

export type SyncSummary = {
  kind: SyncBadgeKind;
  pendingCount: number;
  todayCount: number;
  flaggedTodayCount: number;
  label: string;
};

export function computeSyncSummary(
  visits: VoiceVisit[],
  online: boolean,
  now: Date = new Date(),
): SyncSummary {
  const todayVisits = filterAndSortTodayVisits(visits, now);
  const todayCount = todayVisits.length;
  const flaggedTodayCount = todayVisits.filter((v) => v.danger_flag).length;
  const pendingCount = visits.filter((v) => v.sync_status === 'pending').length;

  if (!online) {
    return {
      kind: 'offline',
      pendingCount,
      todayCount,
      flaggedTodayCount,
      label: pendingCount > 0 ? `Waiting for network (${pendingCount})` : 'Offline',
    };
  }

  if (pendingCount > 0) {
    return {
      kind: 'pending',
      pendingCount,
      todayCount,
      flaggedTodayCount,
      label: `Waiting for network (${pendingCount})`,
    };
  }

  return {
    kind: 'synced',
    pendingCount: 0,
    todayCount,
    flaggedTodayCount,
    label: 'Synced',
  };
}

export type SyncDeps = {
  isOnline: () => boolean;
  loadVisits: () => Promise<VoiceVisit[]>;
  markSynced: (ids: string[]) => Promise<void>;
  postSync: (visits: VoiceVisit[]) => Promise<string[]>;
};

const defaultDeps: SyncDeps = {
  isOnline: () => (typeof navigator !== 'undefined' ? navigator.onLine : false),
  loadVisits: listVoiceVisits,
  markSynced: markVoiceVisitsSynced,
  postSync: async (visits) => {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visits }),
    });
    if (!res.ok) throw new Error(`sync HTTP ${res.status}`);
    const data = await res.json();
    if (!data?.ok || !Array.isArray(data.synced)) {
      throw new Error('Invalid sync response');
    }
    return data.synced.map(String);
  },
};

let inflightSync: Promise<{ synced: number }> | null = null;

export async function syncPending(deps: SyncDeps = defaultDeps): Promise<{ synced: number }> {
  if (!deps.isOnline()) return { synced: 0 };
  if (deps === defaultDeps && inflightSync) return inflightSync;

  const task = (async () => {
    const visits = await deps.loadVisits();
    const pending = visits.filter((v) => v.sync_status === 'pending');
    if (pending.length === 0) return { synced: 0 };
    try {
      const syncedIds = await deps.postSync(pending);
      await deps.markSynced(syncedIds);
      return { synced: syncedIds.length };
    } catch {
      return { synced: 0 };
    }
  })();

  if (deps === defaultDeps) {
    inflightSync = task.finally(() => {
      inflightSync = null;
    });
    return inflightSync;
  }

  return task;
}

export function useSyncState(): SyncSummary & { syncNow: () => Promise<void> } {
  const [summary, setSummary] = useState<SyncSummary>({
    kind: typeof navigator !== 'undefined' && navigator.onLine ? 'synced' : 'offline',
    pendingCount: 0,
    todayCount: 0,
    flaggedTodayCount: 0,
    label: typeof navigator !== 'undefined' && navigator.onLine ? 'Synced' : 'Offline',
  });

  const refresh = useCallback(async () => {
    try {
      const visits = await listVoiceVisits();
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      setSummary(computeSyncSummary(visits, online));
    } catch {
      /* ignore initial db startup */
    }
  }, []);

  const syncNow = useCallback(async () => {
    await syncPending();
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      void syncPending().then(refresh);
    }

    const onOnline = () => {
      void refresh();
      void syncPending().then(refresh);
    };
    const onOffline = () => void refresh();
    const onChanged = () => {
      void refresh();
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        void syncPending().then(refresh);
      }
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('focus', onChanged);
    window.addEventListener('sahayak-visits-changed', onChanged);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('focus', onChanged);
      window.removeEventListener('sahayak-visits-changed', onChanged);
    };
  }, [refresh]);

  return { ...summary, syncNow };
}
