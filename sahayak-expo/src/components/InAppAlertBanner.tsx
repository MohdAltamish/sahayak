import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { all, subscribeDb, type Person, type Referral } from '../db';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../safety/anmAlert';
import { sendPatientInAppNotification } from '../safety/patientNotify';
import { listTodayVoiceVisits, type VoiceVisit } from '../store/voiceVisits';
import { useTheme } from '../theme/tokens';
import { AppIcon } from './AppIcon';

type UrgentItem = {
  id: string;
  patientName: string;
  phone?: string;
  reason: string;
  bp?: string;
};

const STORAGE_KEY = 'sahayak_acked_alert_ids';
let cachedAckedIds: Set<string> = new Set();
let loadedAcked = false;

export function InAppAlertBanner() {
  const { palette } = useTheme();
  const pathname = usePathname();
  const [urgent, setUrgent] = useState<UrgentItem[]>([]);
  const [ackedIds, setAckedIds] = useState<Set<string>>(() => cachedAckedIds);
  const [notifiedId, setNotifiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!loadedAcked) {
      loadedAcked = true;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            cachedAckedIds = new Set(arr.map(String));
            setAckedIds(new Set(cachedAckedIds));
          }
        }
      } catch {
        // Ignore storage read errors
      }
    }

    const [referrals, persons, voiceVisits] = await Promise.all([
      all<Referral>('referrals'),
      all<Person>('persons'),
      listTodayVoiceVisits(),
    ]);
    const nameMap = new Map(persons.map((p) => [p.id, p.name]));
    const phoneById = new Map(persons.map((p) => [p.id, p.phone?.trim()]));
    const phoneByName = new Map(
      persons.map((p) => [p.name.trim().toLowerCase(), p.phone?.trim()]),
    );
    const items: UrgentItem[] = [];
    const seen = new Set<string>();

    for (const v of voiceVisits as VoiceVisit[]) {
      if (!v.danger_flag) continue;
      const key = (v.patient_name || 'Patient').toLowerCase();
      seen.add(key);
      items.push({
        id: `vv_${v.id}`,
        patientName: v.patient_name || 'Patient',
        phone: phoneByName.get(key),
        reason: v.danger_reason || v.symptoms.join(', ') || 'Danger sign flagged',
        bp: v.readings.bp || undefined,
      });
    }

    for (const r of referrals) {
      if (r.status !== 'Pending') continue;
      const pName = nameMap.get(r.person_id) || r.person_id || 'Patient';
      if (seen.has(pName.toLowerCase())) continue;
      items.push({
        id: `ref_${r.id}`,
        patientName: pName,
        phone: phoneById.get(r.person_id) || phoneByName.get(pName.trim().toLowerCase()),
        reason: r.reason || 'Pending PHC referral',
      });
    }

    setUrgent(items);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    const unsub = subscribeDb(() => void load());
    return () => {
      clearTimeout(t);
      unsub();
    };
  }, [load]);

  if (pathname.includes('/supervisor')) return null;

  const unacked = urgent.filter((item) => !ackedIds.has(item.id));
  if (unacked.length === 0) return null;

  const top = unacked[0];
  const slip = buildAnmAlertSlip({
    patientName: top.patientName,
    reasons: [top.reason],
    bp: top.bp,
  });

  const acknowledgeAll = () => {
    const next = new Set(cachedAckedIds);
    for (const u of unacked) next.add(u.id);
    cachedAckedIds = next;
    setAckedIds(next);
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...next])).catch(() => {});
  };

  return (
    <View style={[styles.banner, { backgroundColor: palette.danger }]}>
      <View style={styles.topRow}>
        <AppIcon name="alert" size={16} color={palette.white} />
        <View style={styles.textWrap}>
          <Text style={[styles.kicker, { color: palette.white }]}>
            IN-APP ALERT · {unacked.length} URGENT {unacked.length === 1 ? 'CASE' : 'CASES'}
          </Text>
          <Text style={[styles.detail, { color: palette.white }]} numberOfLines={1}>
            {top.patientName}: {top.reason}
          </Text>
        </View>
        <Pressable
          onPress={acknowledgeAll}
          accessibilityLabel="Dismiss in-app alert"
          style={styles.closeBtn}
        >
          <AppIcon name="close" size={15} color={palette.white} />
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => {
            void sendPatientInAppNotification({
              patientName: top.patientName,
              phone: top.phone,
              reasons: [top.reason],
              level: 'red',
              bp: top.bp,
            }).then(() => setNotifiedId(top.id));
          }}
          style={[styles.primaryChip, { backgroundColor: palette.white }]}
        >
          <Text style={[styles.primaryText, { color: palette.danger }]}>
            {notifiedId === top.id ? 'Notified ✓' : 'Notify Patient'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void Linking.openURL(buildAnmWhatsAppUrl(slip))}
          style={[styles.outlineChip, { borderColor: 'rgba(255,255,255,0.65)' }]}
        >
          <Text style={[styles.outlineText, { color: palette.white }]}>Alert ANM</Text>
        </Pressable>
        <Pressable
          onPress={() => void Linking.openURL(buildAnmSmsUrl(slip))}
          style={[styles.outlineChip, { borderColor: 'rgba(255,255,255,0.65)' }]}
        >
          <Text style={[styles.outlineText, { color: palette.white }]}>SMS</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/supervisor')}
          style={[styles.outlineChip, { borderColor: 'rgba(255,255,255,0.65)' }]}
        >
          <Text style={[styles.outlineText, { color: palette.white }]}>Follow-ups</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: 14,
    marginTop: 8,
    marginBottom: 2,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textWrap: {
    flex: 1,
    gap: 1,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  detail: {
    fontSize: 13,
    fontWeight: '700',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  primaryText: {
    fontSize: 12,
    fontWeight: '800',
  },
  outlineChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  outlineText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
