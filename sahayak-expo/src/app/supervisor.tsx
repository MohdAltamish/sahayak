import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppHeader } from '../components/AppHeader';
import { AppIcon } from '../components/AppIcon';
import { Card, Notice, StatusPill } from '../components/ui';
import { all, subscribeDb, type Person, type Referral, type Visit } from '../db';
import { listVoiceVisits, type VoiceVisit } from '../store/voiceVisits';
import { useTheme } from '../theme/tokens';
import { todayIso } from '../visits/review';
import { isoDaysAgo, selectFlaggedCases, type FlaggedCase } from '../visits/selectors';

type Range = 'today' | 'week';

export default function SupervisorScreen() {
  const { palette } = useTheme();
  const [range, setRange] = useState<Range>('today');
  const [visits, setVisits] = useState<Visit[]>([]);
  const [voiceVisits, setVoiceVisits] = useState<VoiceVisit[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);

  const load = useCallback(async () => {
    const [v, vv, p, r] = await Promise.all([
      all<Visit>('visits'),
      listVoiceVisits(),
      all<Person>('persons'),
      all<Referral>('referrals'),
    ]);
    setVisits(v);
    setVoiceVisits(vv);
    setPersons(p);
    setReferrals(r);
  }, []);

  useEffect(() => {
    void load();
    return subscribeDb(() => void load());
  }, [load]);

  const cases = useMemo(
    () =>
      selectFlaggedCases({
        visits,
        voiceVisits,
        persons,
        sinceIso: range === 'today' ? todayIso() : isoDaysAgo(6),
      }),
    [visits, voiceVisits, persons, range],
  );
  const pendingReferrals = referrals.filter((r) => r.status === 'Pending').length;
  const redCount = cases.filter((c) => c.level === 'red').length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Supervisor" showBack />
      <FlatList
        data={cases}
        keyExtractor={(c) => c.key}
        contentContainerStyle={styles.scroll}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={[styles.title, { color: palette.ink }]}>Flagged cases</Text>
            <Text style={[styles.sub, { color: palette.muted }]}>
              {cases.length} flagged · {redCount} red · {pendingReferrals} referral(s) pending
            </Text>
            <View style={[styles.segment, { backgroundColor: palette.container }]}>
              {(['today', 'week'] as const).map((k) => {
                const active = range === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setRange(k)}
                    style={[styles.segmentBtn, active && { backgroundColor: palette.field }]}
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.segmentText, { color: active ? palette.ink : palette.muted }]}>
                      {k === 'today' ? 'Today' : 'Last 7 days'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.note, { color: palette.muted }]}>
              Cases on this phone only. Red first, then newest.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Notice tone="sky" icon="check">
            {range === 'today' ? 'No flagged cases today.' : 'No flagged cases in the last 7 days.'}
          </Notice>
        }
        renderItem={({ item }) => <CaseRow item={item} />}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
      />
    </SafeAreaView>
  );
}

function CaseRow({ item }: { item: FlaggedCase }) {
  const { palette } = useTheme();
  const open = item.personId ? () => router.push(`/person/${item.personId}`) : undefined;
  return (
    <Card variant={item.level === 'red' ? 'warn' : 'plain'} onPress={open} style={styles.case}>
      <View style={styles.caseTop}>
        <AppIcon name="alert" size={18} color={item.level === 'red' ? palette.dangerInk : palette.watch} />
        <Text style={[styles.caseName, { color: palette.ink }]} numberOfLines={1}>
          {item.name}
        </Text>
        <StatusPill kind={item.level === 'red' ? 'danger' : 'watch'} label={item.level === 'red' ? 'Flagged' : 'Watch'} />
      </View>
      <Text style={[styles.reason, { color: palette.ink }]}>{item.reason}</Text>
      <View style={styles.caseTop}>
        <Text style={[styles.meta, { color: palette.muted }]}>{item.date}</Text>
        {open ? <AppIcon name="chevronRight" size={16} color={palette.muted} /> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  headerBlock: { gap: 10, marginBottom: 14 },
  title: { fontSize: 24, fontWeight: '700' },
  sub: { fontSize: 13 },
  note: { fontSize: 12 },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4 },
  segmentBtn: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 13, fontWeight: '700' },
  sep: { height: 10 },
  case: { gap: 6 },
  caseTop: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' },
  caseName: { flex: 1, fontSize: 15, fontWeight: '700' },
  reason: { fontSize: 13.5, lineHeight: 19 },
  meta: { fontSize: 12, fontWeight: '600' },
});
