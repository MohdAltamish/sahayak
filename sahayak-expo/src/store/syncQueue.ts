import { useCallback, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { subscribeDb } from '../db';
import { getApiBaseUrl } from './apiConfig';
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

let onlineCached = true;

export function isDeviceOnline(): boolean {
  return onlineCached;
}

export async function refreshNetworkStatus(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();
    onlineCached = Boolean(state.isConnected && state.isInternetReachable !== false);
  } catch {
    onlineCached = true;
  }
  return onlineCached;
}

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
      label: pendingCount > 0 ? `${pendingCount} waiting` : 'Offline',
    };
  }

  if (pendingCount > 0) {
    return {
      kind: 'pending',
      pendingCount,
      todayCount,
      flaggedTodayCount,
      label: `${pendingCount} waiting`,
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

let inflightSync: Promise<{ synced: number }> | null = null;

export async function syncPending(): Promise<{ synced: number }> {
  const online = await refreshNetworkStatus();
  if (!online) return { synced: 0 };
  if (inflightSync) return inflightSync;

  inflightSync = (async () => {
    const visits = await listVoiceVisits();
    const pending = visits.filter((v) => v.sync_status === 'pending');
    if (pending.length === 0) return { synced: 0 };

    try {
      const base = await getApiBaseUrl();
      const res = await fetch(`${base}/api/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visits: pending }),
      });
      if (!res.ok) return { synced: 0 };
      const data = await res.json();
      if (!data?.ok || !Array.isArray(data.synced)) return { synced: 0 };
      const syncedIds = data.synced.map(String);
      await markVoiceVisitsSynced(syncedIds);
      return { synced: syncedIds.length };
    } catch {
      return { synced: 0 };
    }
  })().finally(() => {
    inflightSync = null;
  });

  return inflightSync;
}

export function useSyncState(): SyncSummary & { syncNow: () => Promise<void> } {
  const [summary, setSummary] = useState<SyncSummary>({
    kind: onlineCached ? 'synced' : 'offline',
    pendingCount: 0,
    todayCount: 0,
    flaggedTodayCount: 0,
    label: onlineCached ? 'Synced' : 'Offline',
  });

  const refresh = useCallback(async () => {
    const [visits, online] = await Promise.all([listVoiceVisits(), refreshNetworkStatus()]);
    setSummary(computeSyncSummary(visits, online));
  }, []);

  const syncNow = useCallback(async () => {
    await syncPending();
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
    const unsubDb = subscribeDb(() => void refresh());
    const unsubNet = NetInfo.addEventListener((state) => {
      onlineCached = Boolean(state.isConnected && state.isInternetReachable !== false);
      void refresh();
      if (onlineCached) void syncPending();
    });
    return () => {
      unsubDb();
      unsubNet();
    };
  }, [refresh]);

  return { ...summary, syncNow };
}
