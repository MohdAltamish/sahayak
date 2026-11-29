import React, { memo, useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppHeader } from '../../components/AppHeader';
import { Card, Initials, planActionLabel, planActionTone, StatusPill } from '../../components/ui';
import { all, subscribeDb, type Immunisation, type Person, type Referral, type Visit } from '../../db';
import { buildPlan, type PlanItem } from '../../planner/planner';
import { listTodayVoiceVisits, type VoiceVisit } from '../../store/voiceVisits';
import { useTheme } from '../../theme/tokens';

const VoiceVisitRow = memo(function VoiceVisitRow({
  item,
  expanded,
  onToggle,
}: {
  item: VoiceVisit;
  expanded: boolean;
  onToggle: (id: string) => void;
}) {
  const { palette } = useTheme();
  const timeStr = item.created_at.slice(11, 16);

  return (
    <Card
      variant={item.danger_flag ? 'warn' : 'plain'}
      onPress={() => onToggle(item.id)}
      style={styles.rowCard}
    >
      <View style={styles.rowTop}>
        <Initials name={item.patient_name || 'Patient'} />
        <View style={styles.rowBody}>
          <View style={styles.rowTitleLine}>
            <Text style={[styles.rowName, { color: palette.ink }]} numberOfLines={1}>
              {item.patient_name || 'Patient'}
            </Text>
            <StatusPill
              kind={item.danger_flag ? 'danger' : item.sync_status === 'synced' ? 'synced' : 'waiting'}
              label={
                item.danger_flag
                  ? 'RED'
                  : item.sync_status === 'synced'
                    ? 'Synced'
                    : 'Waiting'
              }
            />
          </View>
          <Text style={[styles.rowSub, { color: palette.muted }]} numberOfLines={1}>
            {[item.age_or_pregnancy_month, item.readings.bp ? `BP ${item.readings.bp}` : '', timeStr]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
      </View>

      {expanded ? (
        <View style={[styles.expandedBox, { borderTopColor: palette.hairline }]}>
          {item.danger_reason ? (
            <Text style={[styles.dangerText, { color: palette.dangerInk }]}>
              Alert: {item.danger_reason}
            </Text>
          ) : null}
          {item.symptoms.length > 0 ? (
            <Text style={[styles.detailText, { color: palette.ink }]}>
              Symptoms: {item.symptoms.join(', ')}
            </Text>
          ) : null}
          {item.next_visit ? (
            <Text style={[styles.detailText, { color: palette.muted }]}>
              Next visit: {item.next_visit}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
});

const PlanRow = memo(function PlanRow({ item }: { item: PlanItem }) {
  const { palette } = useTheme();
  return (
    <Card
      variant={item.level === 'red' ? 'warn' : 'plain'}
      onPress={() =>
        router.push({
          pathname: '/record',
          params: {
            personId: item.person_id,
            visitType: item.action === 'newborn' ? 'newborn' : item.action === 'postnatal' ? 'postnatal' : item.action === 'child' || item.action === 'vaccine' ? 'child' : 'anc',
          },
        })
      }
      style={styles.rowCard}
    >
      <View style={styles.rowTop}>
        <Initials name={item.person_name} tone={planActionTone(item.action)} />
        <View style={styles.rowBody}>
          <View style={styles.rowTitleLine}>
            <Text style={[styles.rowName, { color: palette.ink }]} numberOfLines={1}>
              {item.person_name}
            </Text>
            <StatusPill
              kind={item.level === 'red' ? 'danger' : item.level === 'amber' ? 'watch' : 'safe'}
              label={planActionLabel(item.action)}
            />
          </View>
          <Text style={[styles.rowSub, { color: palette.ink }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.planReason, { color: palette.muted }]} numberOfLines={2}>
            {item.reason}
          </Text>
        </View>
      </View>
    </Card>
  );
});

export default function VisitsScreen() {
  const { palette } = useTheme();
  const [segment, setSegment] = useState<'today' | 'due'>('today');
  const [todayVisits, setTodayVisits] = useState<VoiceVisit[]>([]);
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [vv, persons, visits, referrals, immunisations] = await Promise.all([
      listTodayVoiceVisits(),
      all<Person>('persons'),
      all<Visit>('visits'),
      all<Referral>('referrals'),
      all<Immunisation>('immunisations'),
    ]);
    setTodayVisits(vv);
    setPlanItems(buildPlan(new Date(), persons, visits, referrals, immunisations));
  }, []);

  useEffect(() => {
    void loadData();
    return subscribeDb(() => void loadData());
  }, [loadData]);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Sahayak" />
      <View style={styles.topSection}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.ink }]}>Visits</Text>
          <View style={styles.headBtns}>
            <Pressable
              onPress={() => router.push('/report')}
              style={[styles.smallBtn, { backgroundColor: palette.container }]}
            >
              <Text style={[styles.smallBtnText, { color: palette.ink }]}>Report</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/record')}
              style={[styles.smallBtn, { backgroundColor: palette.ink }]}
            >
              <Text style={[styles.smallBtnText, { color: palette.alabaster }]}>+ Record</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.segmentTrack, { backgroundColor: palette.container }]}>
          <Pressable
            onPress={() => setSegment('today')}
            style={[
              styles.segmentBtn,
              segment === 'today' ? { backgroundColor: palette.sand } : null,
            ]}
          >
            <Text style={[styles.segmentText, { color: palette.ink }]}>
              Logged today ({todayVisits.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSegment('due')}
            style={[
              styles.segmentBtn,
              segment === 'due' ? { backgroundColor: palette.sand } : null,
            ]}
          >
            <Text style={[styles.segmentText, { color: palette.ink }]}>
              Due next ({planItems.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {segment === 'today' ? (
        <FlatList
          data={todayVisits}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <VoiceVisitRow
              item={item}
              expanded={expandedId === item.id}
              onToggle={toggleExpanded}
            />
          )}
          ListEmptyComponent={
            <Card>
              <Text style={[styles.emptyTitle, { color: palette.ink }]}>No visits logged today</Text>
              <Text style={[styles.emptySub, { color: palette.muted }]}>
                Tap Speak to dictate a home visit or switch to Due next to see today’s priority queue.
              </Text>
            </Card>
          }
        />
      ) : (
        <FlatList
          data={planItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <PlanRow item={item} />}
          ListEmptyComponent={
            <Card>
              <Text style={[styles.emptyTitle, { color: palette.ink }]}>All caught up</Text>
              <Text style={[styles.emptySub, { color: palette.muted }]}>
                No overdue referrals or scheduled home visits due right now.
              </Text>
            </Card>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topSection: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '700' },
  headBtns: { flexDirection: 'row', gap: 8 },
  smallBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: { fontSize: 13, fontWeight: '700' },
  segmentTrack: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segmentBtn: {
    flex: 1,
    height: 40,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 13, fontWeight: '700' },
  listContent: { paddingHorizontal: 16, paddingBottom: 28, gap: 10 },
  rowCard: { marginBottom: 2 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBody: { flex: 1, gap: 3 },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowName: { fontSize: 15, fontWeight: '700', flex: 1 },
  rowSub: { fontSize: 13 },
  planReason: { fontSize: 12, lineHeight: 17 },
  expandedBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, gap: 4 },
  dangerText: { fontSize: 13, fontWeight: '700' },
  detailText: { fontSize: 13 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  emptySub: { fontSize: 13, lineHeight: 19 },
});
