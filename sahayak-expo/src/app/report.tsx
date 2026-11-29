import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../components/AppHeader';
import { Button, Card, Notice } from '../components/ui';
import { all, subscribeDb, type Immunisation, type Person, type Referral, type Visit } from '../db';
import { computeStats } from '../planner/planner';
import { buildAnmolRchCsv } from '../report/anmolExport';
import { VISIT_TYPE_LABELS, type VisitType } from '../rules/vocabulary';
import { useAuth } from '../store/firebaseAuth';
import { useSyncState } from '../store/syncQueue';
import { listVoiceVisits, type VoiceVisit } from '../store/voiceVisits';
import { useTheme } from '../theme/tokens';
import { todayIso } from '../visits/review';
import { buildReportText, isoDaysAgo, summariseVisits } from '../visits/selectors';

type Period = 'today' | 'week' | 'month';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Last 7 days' },
  { key: 'month', label: 'This month' },
];

function sinceFor(period: Period, now: Date): string {
  if (period === 'today') return todayIso(now);
  if (period === 'week') return isoDaysAgo(6, now);
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)).toISOString().slice(0, 10);
}

export default function ReportScreen() {
  const { palette } = useTheme();
  const sync = useSyncState();
  const auth = useAuth();
  const [period, setPeriod] = useState<Period>('week');
  const [persons, setPersons] = useState<Person[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [voiceVisits, setVoiceVisits] = useState<VoiceVisit[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [immunisations, setImmunisations] = useState<Immunisation[]>([]);

  const load = useCallback(async () => {
    const [p, v, vv, r, i] = await Promise.all([
      all<Person>('persons'),
      all<Visit>('visits'),
      listVoiceVisits(),
      all<Referral>('referrals'),
      all<Immunisation>('immunisations'),
    ]);
    setPersons(p);
    setVisits(v);
    setVoiceVisits(vv);
    setReferrals(r);
    setImmunisations(i);
  }, []);

  useEffect(() => {
    void load();
    return subscribeDb(() => void load());
  }, [load]);

  const now = useMemo(() => new Date(), []);
  const summary = useMemo(
    () => summariseVisits(visits, referrals, sinceFor(period, now)),
    [visits, referrals, period, now],
  );
  const stats = useMemo(() => computeStats(now, visits, referrals), [now, visits, referrals]);
  const vaccinesDue = immunisations.filter((i) => !i.given_date).length;
  const vaccinesGiven = immunisations.filter((i) => i.given_date).length;
  const periodLabel = PERIODS.find((p) => p.key === period)!.label;

  const share = async () => {
    const text = buildReportText({
      periodLabel,
      summary,
      ashaName: auth.status === 'signed_in' ? auth.user?.displayName : undefined,
    });
    await Share.share({ message: text });
  };

  const exportAnmolCsv = async () => {
    const since = sinceFor(period, now);
    const periodVisits = visits.filter((v) => v.date >= since);
    const periodVoice = voiceVisits.filter((vv) => vv.created_at.slice(0, 10) >= since);
    const csv = buildAnmolRchCsv({
      persons,
      visits: periodVisits,
      voiceVisits: periodVoice,
      referrals,
      ashaName: auth.status === 'signed_in' ? auth.user?.displayName : undefined,
    });
    await Share.share({
      title: `sahayak-anmol-rch-${todayIso(now)}.csv`,
      message: csv,
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Report" showBack />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: palette.ink }]}>Report</Text>

        <View style={[styles.segment, { backgroundColor: palette.container }]}>
          {PERIODS.map((p) => {
            const active = p.key === period;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={[styles.segmentBtn, active && { backgroundColor: palette.field }]}
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.segmentText, { color: active ? palette.ink : palette.muted }]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.grid}>
          <Stat label="Visits" value={summary.total} />
          <Stat label="Red alerts" value={summary.red} tone="danger" />
          <Stat label="Amber alerts" value={summary.amber} tone="watch" />
          <Stat label="No danger" value={summary.green} />
        </View>

        <Card style={styles.gap}>
          <Text style={[styles.section, { color: palette.ink }]}>By visit type</Text>
          {Object.keys(summary.byType).length === 0 ? (
            <Text style={[styles.body, { color: palette.muted }]}>No visits in this period.</Text>
          ) : (
            Object.entries(summary.byType).map(([type, n]) => (
              <Row key={type} label={VISIT_TYPE_LABELS[type as VisitType]?.en ?? type} value={String(n)} />
            ))
          )}
        </Card>

        <Card style={styles.gap}>
          <Text style={[styles.section, { color: palette.ink }]}>Referrals (all time)</Text>
          <Row label="Pending" value={String(summary.referrals.Pending)} />
          <Row label="Reached facility" value={String(summary.referrals['Reached facility'])} />
          <Row label="Treated" value={String(summary.referrals.Treated)} />
          <Row label="Lost" value={String(summary.referrals.Lost)} />
        </Card>

        <Card style={styles.gap}>
          <Text style={[styles.section, { color: palette.ink }]}>This month</Text>
          <Row label="Visits this month" value={String(stats.visitsThisMonth)} />
          <Row label="Danger signs caught (all time)" value={String(stats.dangerSignsCaught)} />
          <Row label="Vaccines due" value={String(vaccinesDue)} />
          <Row label="Vaccines given" value={String(vaccinesGiven)} />
        </Card>

        <Notice tone={sync.pendingCount > 0 ? 'warn' : 'sky'} icon={sync.pendingCount > 0 ? 'alert' : 'check'}>
          {sync.pendingCount > 0
            ? `${sync.pendingCount} voice visit(s) waiting for network to sync.`
            : 'All voice visits are synced.'}
        </Notice>

        <View style={styles.btnCol}>
          <Button icon="clipboard" onPress={() => void exportAnmolCsv()}>
            Export ANMOL / RCH CSV
          </Button>
          <Button variant="outline" icon="share" onPress={() => void share()}>
            Share text report
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'danger' | 'watch' }) {
  const { palette } = useTheme();
  const color = tone === 'danger' ? palette.dangerInk : tone === 'watch' ? palette.watch : palette.ink;
  return (
    <Card style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: palette.muted }]}>{label}</Text>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.body, { color: palette.ink }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: palette.ink }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700' },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4 },
  segmentBtn: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 13, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexBasis: '47%', flexGrow: 1, gap: 2 },
  statValue: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12.5, fontWeight: '600' },
  gap: { gap: 8 },
  section: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20, flexShrink: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowValue: { fontSize: 15, fontWeight: '700' },
  btnCol: { gap: 10 },
});
