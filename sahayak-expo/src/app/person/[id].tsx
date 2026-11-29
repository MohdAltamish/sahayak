import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { AppHeader } from '../../components/AppHeader';
import { AppIcon } from '../../components/AppIcon';
import { Button, Card, Initials, Notice, StatusPill, planActionLabel, type InitialsTone } from '../../components/ui';
import {
  all,
  get,
  put,
  subscribeDb,
  type Household,
  type Immunisation,
  type Person,
  type Referral,
  type Visit,
} from '../../db';
import { buildPlan, type PlanItem } from '../../planner/planner';
import { SYMPTOM_LABELS, type Symptom } from '../../rules/vocabulary';
import { useTheme } from '../../theme/tokens';
import { visitTypeForCategory } from '../../visits/recordDraft';
import {
  ageInDays,
  gestationalWeeks,
  referralsForPerson,
  updateReferralStatus,
  visitsForPerson,
} from '../../visits/selectors';

const REFERRAL_STATUSES: Referral['status'][] = ['Pending', 'Reached facility', 'Treated', 'Lost'];

function tone(c: Person['category']): InitialsTone {
  if (c === 'newborn') return 'newborn';
  if (c === 'mother') return 'postnatal';
  if (c === 'child') return 'child';
  return 'anc';
}

type Data = {
  person: Person | null;
  household: Household | null;
  visits: Visit[];
  referrals: Referral[];
  immunisations: Immunisation[];
  plan: PlanItem[];
};

export default function PersonScreen() {
  const { palette } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const personId = Array.isArray(id) ? id[0] : id;
  const [data, setData] = useState<Data | null>(null);

  const load = useCallback(async () => {
    const [person, persons, visits, referrals, immunisations] = await Promise.all([
      get<Person>('persons', personId),
      all<Person>('persons'),
      all<Visit>('visits'),
      all<Referral>('referrals'),
      all<Immunisation>('immunisations'),
    ]);
    const household = person ? ((await get<Household>('households', person.household_id)) ?? null) : null;
    setData({
      person: person ?? null,
      household,
      visits: visitsForPerson(visits, personId),
      referrals: referralsForPerson(referrals, personId),
      immunisations: immunisations.filter((i) => i.person_id === personId),
      plan: buildPlan(new Date(), persons, visits, referrals, immunisations).filter(
        (p) => p.person_id === personId,
      ),
    });
  }, [personId]);

  useEffect(() => {
    void load();
    return subscribeDb(() => void load());
  }, [load]);

  const facts = useMemo(() => {
    const p = data?.person;
    if (!p) return [];
    const out: { label: string; value: string }[] = [];
    const gw = p.category === 'pregnant' ? gestationalWeeks(p.lmp) : null;
    if (gw != null) out.push({ label: 'Pregnancy', value: `${gw} weeks` });
    if (p.edd) out.push({ label: 'Due date', value: p.edd });
    if (p.delivery_date) out.push({ label: 'Delivered', value: p.delivery_date });
    const ageDays = ageInDays(p.dob);
    if (ageDays != null) {
      out.push({
        label: 'Age',
        value: ageDays < 60 ? `${ageDays} days` : ageDays < 730 ? `${Math.floor(ageDays / 30)} months` : `${Math.floor(ageDays / 365)} years`,
      });
    }
    if (p.birth_weight_g) out.push({ label: 'Birth weight', value: `${p.birth_weight_g} g` });
    if (p.gravida != null) out.push({ label: 'G / P / A', value: `${p.gravida} / ${p.para ?? 0} / ${p.abortus ?? 0}` });
    if (p.address) out.push({ label: 'Address', value: p.address });
    return out;
  }, [data?.person]);

  if (!data) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
        <AppHeader title="Person" showBack />
      </SafeAreaView>
    );
  }

  const { person } = data;
  if (!person) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
        <AppHeader title="Person" showBack />
        <View style={styles.scroll}>
          <Notice tone="warn" icon="alert">
            This person is not on this phone. They may have been removed when data was cleared.
          </Notice>
        </View>
      </SafeAreaView>
    );
  }

  const setStatus = async (r: Referral, status: Referral['status']) => {
    await put('referrals', updateReferralStatus(r, status));
  };

  const markVaccineGiven = async (imm: Immunisation) => {
    await put('immunisations', { ...imm, given_date: new Date().toISOString().slice(0, 10) });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Person" showBack />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Initials name={person.name} tone={tone(person.category)} />
          <View style={styles.flex1}>
            <Text style={[styles.name, { color: palette.ink }]}>{person.name}</Text>
            <Text style={[styles.sub, { color: palette.muted }]}>
              {person.category} · {data.household ? `${data.household.village}, ${data.household.head_name}` : person.household_id}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Button
              icon="plus"
              onPress={() =>
                router.push({
                  pathname: '/record',
                  params: { personId: person.id, visitType: visitTypeForCategory(person.category) },
                })
              }
            >
              Record visit
            </Button>
          </View>
          {person.phone ? (
            <Button variant="outline" icon="phone" onPress={() => void Linking.openURL(`tel:${person.phone}`)}>
              Call
            </Button>
          ) : null}
        </View>

        {facts.length ? (
          <Card style={styles.gap}>
            {facts.map((f) => (
              <View key={f.label} style={styles.fact}>
                <Text style={[styles.factLabel, { color: palette.muted }]}>{f.label}</Text>
                <Text style={[styles.factValue, { color: palette.ink }]}>{f.value}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        {data.plan.length ? (
          <View style={styles.gap}>
            <Text style={[styles.section, { color: palette.ink }]}>Due now</Text>
            {data.plan.map((item) => (
              <Card key={item.id} variant={item.level === 'red' ? 'warn' : 'lavender'} style={styles.gapSm}>
                <View style={styles.spread}>
                  <Text style={[styles.itemTitle, { color: palette.ink }]}>{item.title}</Text>
                  <StatusPill kind={item.level === 'red' ? 'danger' : item.level === 'amber' ? 'watch' : 'safe'} label={planActionLabel(item.action)} />
                </View>
                <Text style={[styles.body, { color: palette.ink }]}>{item.reason}</Text>
              </Card>
            ))}
          </View>
        ) : null}

        {data.referrals.length ? (
          <View style={styles.gap}>
            <Text style={[styles.section, { color: palette.ink }]}>Referrals</Text>
            {data.referrals.map((r) => (
              <Card key={r.id} style={styles.gapSm}>
                <Text style={[styles.itemTitle, { color: palette.ink }]}>{r.facility}</Text>
                <Text style={[styles.body, { color: palette.muted }]}>{r.reason}</Text>
                <View style={styles.chips}>
                  {REFERRAL_STATUSES.map((s) => {
                    const active = r.status === s;
                    return (
                      <Pressable
                        key={s}
                        onPress={() => void setStatus(r, s)}
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.chip,
                          { backgroundColor: active ? palette.sand : palette.container, borderColor: active ? palette.ink : palette.hairline },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: palette.ink }]}>{s}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        {data.immunisations.length ? (
          <View style={styles.gap}>
            <Text style={[styles.section, { color: palette.ink }]}>Vaccines</Text>
            {data.immunisations.map((imm) => (
              <Card key={imm.id} style={styles.spread}>
                <View style={styles.flex1}>
                  <Text style={[styles.itemTitle, { color: palette.ink }]}>{imm.vaccine}</Text>
                  <Text style={[styles.small, { color: palette.muted }]}>
                    {imm.given_date ? `Given ${imm.given_date}` : `Due ${imm.due_date}`}
                  </Text>
                </View>
                {imm.given_date ? (
                  <StatusPill kind="synced" label="Given" />
                ) : (
                  <Pressable onPress={() => void markVaccineGiven(imm)} accessibilityLabel={`Mark ${imm.vaccine} given`}>
                    <Text style={[styles.link, { color: palette.tertiary }]}>Mark given</Text>
                  </Pressable>
                )}
              </Card>
            ))}
          </View>
        ) : null}

        <View style={styles.gap}>
          <Text style={[styles.section, { color: palette.ink }]}>Visit history</Text>
          {data.visits.length === 0 ? (
            <Text style={[styles.body, { color: palette.muted }]}>No visits recorded yet.</Text>
          ) : (
            data.visits.map((v) => {
              const e = v.extraction;
              const bp = e?.vitals?.bp_systolic != null ? `BP ${e.vitals.bp_systolic}/${e.vitals.bp_diastolic ?? '?'}` : '';
              const symptoms = (e?.symptoms ?? []).map((s) => SYMPTOM_LABELS[s as Symptom]?.en || s).join(', ');
              return (
                <Card key={v.id} variant={v.alert_level === 'red' ? 'warn' : 'plain'} style={styles.gapSm}>
                  <View style={styles.spread}>
                    <Text style={[styles.itemTitle, { color: palette.ink }]}>
                      {v.date} · {v.type}
                    </Text>
                    <StatusPill
                      kind={v.alert_level === 'red' ? 'danger' : v.alert_level === 'amber' ? 'watch' : 'safe'}
                      label={v.alert_level.toUpperCase()}
                    />
                  </View>
                  {[bp, symptoms].filter(Boolean).length ? (
                    <Text style={[styles.body, { color: palette.ink }]}>{[bp, symptoms].filter(Boolean).join(' · ')}</Text>
                  ) : null}
                  {e?.next_visit ? (
                    <View style={styles.inline}>
                      <AppIcon name="info" size={14} color={palette.muted} />
                      <Text style={[styles.small, { color: palette.muted }]}>Next visit: {e.next_visit}</Text>
                    </View>
                  ) : null}
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex1: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 22, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2, textTransform: 'capitalize' },
  row: { flexDirection: 'row', gap: 10 },
  gap: { gap: 10 },
  gapSm: { gap: 6 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  factLabel: { fontSize: 13, fontWeight: '600' },
  factValue: { fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  section: { fontSize: 16, fontWeight: '700' },
  itemTitle: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  body: { fontSize: 13.5, lineHeight: 19 },
  small: { fontSize: 12, fontWeight: '600' },
  link: { fontSize: 13, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
  chipText: { fontSize: 12, fontWeight: '600' },
});
