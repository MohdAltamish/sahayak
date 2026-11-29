import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppHeader } from '../../components/AppHeader';
import { AppIcon } from '../../components/AppIcon';
import { BottomModal, Button, Card, Initials, StatusPill, type InitialsTone } from '../../components/ui';
import { all, put, subscribeDb, uid, type Person } from '../../db';
import { useTheme } from '../../theme/tokens';

const CATEGORIES: { key: 'all' | Person['category']; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pregnant', label: 'Pregnant' },
  { key: 'newborn', label: 'Newborn' },
  { key: 'mother', label: 'Mother' },
  { key: 'child', label: 'Child' },
];

function categoryTone(c: Person['category']): InitialsTone {
  if (c === 'newborn') return 'newborn';
  if (c === 'mother') return 'postnatal';
  if (c === 'child') return 'child';
  return 'anc';
}

const PersonRow = memo(function PersonRow({ person }: { person: Person }) {
  const { palette } = useTheme();
  return (
    <Card onPress={() => router.push(`/person/${person.id}`)} style={styles.personCard}>
      <View style={styles.personRow}>
        <Initials name={person.name} tone={categoryTone(person.category)} />
        <View style={styles.personBody}>
          <View style={styles.personTop}>
            <Text style={[styles.personName, { color: palette.ink }]} numberOfLines={1}>
              {person.name}
            </Text>
            <StatusPill
              kind={person.category === 'pregnant' ? 'watch' : 'safe'}
              label={person.category}
            />
          </View>
          <Text style={[styles.personSub, { color: palette.muted }]} numberOfLines={1}>
            {[person.address, person.phone].filter(Boolean).join(' · ') || 'No address added'}
          </Text>
        </View>
        <AppIcon name="chevronRight" size={18} color={palette.muted} />
      </View>
    </Card>
  );
});

export default function PeopleScreen() {
  const { palette } = useTheme();
  const [persons, setPersons] = useState<Person[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | Person['category']>('all');

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<Person['category']>('pregnant');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const loadPersons = useCallback(async () => {
    const rows = await all<Person>('persons');
    setPersons(rows.sort((a, b) => a.name.localeCompare(b.name)));
  }, []);

  useEffect(() => {
    void loadPersons();
    return subscribeDb(() => void loadPersons());
  }, [loadPersons]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return persons.filter((p) => {
      if (filter !== 'all' && p.category !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q) ||
        (p.phone || '').includes(q)
      );
    });
  }, [persons, search, filter]);

  const saveNewPerson = async () => {
    const cleanName = newName.trim();
    if (!cleanName) return;
    const person: Person = {
      id: `p_${uid()}`,
      household_id: 'H1',
      name: cleanName,
      sex: newCategory === 'pregnant' || newCategory === 'mother' ? 'F' : 'O',
      category: newCategory,
      phone: newPhone.trim() || undefined,
      address: newAddress.trim() || undefined,
    };
    await put('persons', person);
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setAddOpen(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Sahayak" />
      <View style={styles.topBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.ink }]}>People ({persons.length})</Text>
          <View style={styles.headActions}>
            <Pressable
              onPress={() => router.push('/supervisor')}
              style={[styles.headBtn, { backgroundColor: palette.container }]}
            >
              <Text style={[styles.headBtnText, { color: palette.ink }]}>Follow-ups</Text>
            </Pressable>
            <Pressable
              onPress={() => setAddOpen(true)}
              style={[styles.headBtn, { backgroundColor: palette.ink }]}
            >
              <Text style={[styles.headBtnText, { color: palette.alabaster }]}>+ Add</Text>
            </Pressable>
          </View>
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.field, borderColor: palette.hairline },
          ]}
        >
          <AppIcon name="search" size={16} color={palette.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, phone, or ward…"
            placeholderTextColor={palette.outline}
            style={[styles.searchInput, { color: palette.ink }]}
          />
        </View>

        <View style={styles.filterRow}>
          {CATEGORIES.map((c) => {
            const active = filter === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => setFilter(c.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? palette.sand : palette.container,
                    borderColor: active ? palette.ink : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.filterText, { color: palette.ink }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => <PersonRow person={item} />}
        ListEmptyComponent={
          <Card>
            <Text style={[styles.emptyText, { color: palette.muted }]}>
              No matching people found.
            </Text>
          </Card>
        }
      />

      <BottomModal visible={addOpen} title="Add person" onClose={() => setAddOpen(false)}>
        <View style={styles.modalStack}>
          <Text style={[styles.fieldLabel, { color: palette.muted }]}>Full name</Text>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Meena Devi"
            placeholderTextColor={palette.outline}
            style={[
              styles.modalInput,
              {
                backgroundColor: palette.field,
                borderColor: palette.outlineVariant,
                color: palette.ink,
              },
            ]}
          />

          <Text style={[styles.fieldLabel, { color: palette.muted }]}>Category</Text>
          <View style={styles.filterRow}>
            {(['pregnant', 'newborn', 'mother', 'child', 'other'] as const).map((cat) => {
              const active = newCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setNewCategory(cat)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? palette.sand : palette.container,
                      borderColor: active ? palette.ink : 'transparent',
                    },
                  ]}
                >
                  <Text style={[styles.filterText, { color: palette.ink }]}>{cat}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.fieldLabel, { color: palette.muted }]}>Phone</Text>
          <TextInput
            value={newPhone}
            onChangeText={setNewPhone}
            keyboardType="phone-pad"
            placeholder="9000000109"
            placeholderTextColor={palette.outline}
            style={[
              styles.modalInput,
              {
                backgroundColor: palette.field,
                borderColor: palette.outlineVariant,
                color: palette.ink,
              },
            ]}
          />

          <Text style={[styles.fieldLabel, { color: palette.muted }]}>Address / Ward</Text>
          <TextInput
            value={newAddress}
            onChangeText={setNewAddress}
            placeholder="Ward 2, Rampur"
            placeholderTextColor={palette.outline}
            style={[
              styles.modalInput,
              {
                backgroundColor: palette.field,
                borderColor: palette.outlineVariant,
                color: palette.ink,
              },
            ]}
          />

          <Button
            variant="primary"
            disabled={!newName.trim()}
            onPress={() => void saveNewPerson()}
          >
            Save person
          </Button>
        </View>
      </BottomModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBlock: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '700' },
  headActions: { flexDirection: 'row', gap: 8 },
  headBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headBtnText: { fontSize: 13, fontWeight: '700' },
  searchBox: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  listContent: { paddingHorizontal: 16, paddingBottom: 28, gap: 10 },
  personCard: { marginBottom: 2 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personBody: { flex: 1, gap: 3 },
  personTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  personName: { fontSize: 15, fontWeight: '700', flex: 1 },
  personSub: { fontSize: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  modalStack: { gap: 10, paddingBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  modalInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    fontSize: 14,
  },
});
