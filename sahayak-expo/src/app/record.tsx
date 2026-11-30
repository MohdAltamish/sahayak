import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { AppHeader } from '../components/AppHeader';
import { AppIcon } from '../components/AppIcon';
import { AlertModal } from '../components/AlertModal';
import { Button, Card, Initials, Notice, StatusPill } from '../components/ui';
import { all, type Person } from '../db';
import { SYMPTOM_LABELS, VISIT_TYPES, VISIT_TYPE_LABELS, type Symptom, type VisitType } from '../rules/vocabulary';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../safety/anmAlert';
import {
  buildPatientAlertMessage,
  buildPatientSmsUrl,
  buildPatientWhatsAppUrl,
  sendPatientInAppNotification,
} from '../safety/patientNotify';
import { speak, stopSpeaking } from '../speech/SpeechOutput';
import { useVoiceLang } from '../store/language';
import { useTheme } from '../theme/tokens';
import { toUiLang } from '../voice/langs';
import {
  applyExtractionToForm,
  formToExtraction,
  initialRecordForm,
  symptomChoices,
  validateForm,
  visitTypeForCategory,
  type RecordForm,
  type RecordParams,
} from '../visits/recordDraft';
import { assessExtraction, reviewTranscript, saveReviewedVisit } from '../visits/review';
import type { Extraction } from '../ai/schemas';

export default function RecordScreen() {
  const { palette } = useTheme();
  const { voiceLang } = useVoiceLang();
  const uiLang = toUiLang(voiceLang);
  const params = useLocalSearchParams<RecordParams>();

  const [persons, setPersons] = useState<Person[]>([]);
  const [form, setForm] = useState<RecordForm>(() => initialRecordForm(params, []));
  const [base, setBase] = useState<Extraction | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractNote, setExtractNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ name: string; level: string } | null>(null);
  const [redModalOpen, setRedModalOpen] = useState(false);
  const initialised = useRef(false);

  useEffect(() => {
    void all<Person>('persons').then((list) => {
      setPersons(list);
      if (!initialised.current) {
        initialised.current = true;
        setForm((prev) => {
          const fromParams = initialRecordForm(params, list);
          // Keep anything typed while persons were loading.
          return prev.name || prev.bpSys ? prev : fromParams;
        });
      }
    });
    return () => stopSpeaking();
    // Params are read once when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<RecordForm>) => {
    setErrors([]);
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const extraction = useMemo(() => formToExtraction(form, base), [form, base]);
  const { safety, readback } = useMemo(
    () => assessExtraction(extraction, form.visitType, voiceLang),
    [extraction, form.visitType, voiceLang],
  );

  const suggestions = useMemo(() => {
    const q = form.name.trim().toLowerCase();
    if (!q || form.personId) return [];
    return persons.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 4);
  }, [form.name, form.personId, persons]);

  const selectedPerson = form.personId ? persons.find((p) => p.id === form.personId) : undefined;

  const extractFromNote = async () => {
    if (!form.transcript.trim()) {
      setExtractNote('Type or paste the visit note first.');
      return;
    }
    setExtracting(true);
    setExtractNote(null);
    try {
      const review = await reviewTranscript({
        text: form.transcript,
        lang: voiceLang,
        preferredType: form.visitType === 'other' ? null : form.visitType,
        knownNames: persons.map((p) => p.name),
      });
      setBase(review.extraction);
      setForm((prev) => applyExtractionToForm(prev, review.extraction, review.visitType));
      setExtractNote(
        review.usedFallback
          ? 'Filled in with the on-device extractor. Check every field.'
          : 'Filled in from the note. Check every field.',
      );
    } finally {
      setExtracting(false);
    }
  };

  const save = async () => {
    const problems = validateForm(form);
    if (problems.length) {
      setErrors(problems);
      return;
    }
    setSaving(true);
    try {
      stopSpeaking();
      await saveReviewedVisit({
        extraction,
        visitType: form.visitType,
        safety,
        transcript: form.transcript,
        lang: voiceLang,
        personId: form.personId,
        confirmed: true,
      });
      setSaved({ name: extraction.patient_name, level: safety.level });
      if (safety.level === 'red') setRedModalOpen(true);
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
        <AppHeader title="Record visit" showBack />
        <View style={styles.savedWrap}>
          <View style={[styles.savedCircle, { backgroundColor: palette.sky }]}>
            <AppIcon name="check" size={40} color={palette.safe} />
          </View>
          <Text style={[styles.savedTitle, { color: palette.ink }]}>Saved</Text>
          <Text style={[styles.savedSub, { color: palette.muted }]}>
            {saved.name} · {saved.level.toUpperCase()}
          </Text>
          <View style={styles.savedActions}>
            <Button onPress={() => router.back()}>Done</Button>
            <Button
              variant="outline"
              onPress={() => {
                setSaved(null);
                setBase(null);
                setForm(initialRecordForm({}, persons));
              }}
            >
              Record another
            </Button>
          </View>
        </View>
        <AlertModal
          visible={redModalOpen}
          result={safety}
          lang={voiceLang}
          patientName={saved.name}
          bp={
            extraction.vitals.bp_systolic != null
              ? `${extraction.vitals.bp_systolic}/${extraction.vitals.bp_diastolic ?? '?'}`
              : undefined
          }
          symptomsSummary={extraction.symptoms.join(', ') || undefined}
          phone={selectedPerson?.phone}
          onClose={() => setRedModalOpen(false)}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Record visit" showBack />
      <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: palette.ink }]}>Record a visit</Text>
          <Text style={[styles.sub, { color: palette.muted }]}>
            Fill the form, or paste a note and tap “Fill from note”. Nothing is saved until you
            confirm.
          </Text>

          {/* Person */}
          <Card style={styles.gap}>
            <Text style={[styles.label, { color: palette.ink }]}>Patient</Text>
            {selectedPerson ? (
              <View style={styles.personRow}>
                <Initials name={selectedPerson.name} />
                <View style={styles.flex1}>
                  <Text style={[styles.personName, { color: palette.ink }]}>{selectedPerson.name}</Text>
                  <Text style={[styles.small, { color: palette.muted }]}>{selectedPerson.category}</Text>
                </View>
                <Pressable onPress={() => update({ personId: null })} accessibilityLabel="Change patient">
                  <Text style={[styles.link, { color: palette.tertiary }]}>Change</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Field
                  value={form.name}
                  onChange={(v) => update({ name: v })}
                  placeholder="Name, e.g. Sunita Devi"
                />
                {suggestions.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() =>
                      update({ personId: p.id, name: p.name, visitType: visitTypeForCategory(p.category) })
                    }
                    style={[styles.suggestion, { borderColor: palette.hairline }]}
                  >
                    <AppIcon name="user" size={16} color={palette.muted} />
                    <Text style={[styles.body, { color: palette.ink }]}>{p.name}</Text>
                    <Text style={[styles.small, { color: palette.muted }]}>{p.category}</Text>
                  </Pressable>
                ))}
              </>
            )}
            <Field
              value={form.ageOrMonth}
              onChange={(v) => update({ ageOrMonth: v })}
              placeholder="Age or pregnancy month, e.g. 8 months pregnant"
            />
          </Card>

          {/* Visit type */}
          <Card style={styles.gap}>
            <Text style={[styles.label, { color: palette.ink }]}>Visit type</Text>
            <View style={styles.chips}>
              {VISIT_TYPES.map((vt) => (
                <Chip
                  key={vt}
                  active={form.visitType === vt}
                  label={VISIT_TYPE_LABELS[vt][uiLang] || VISIT_TYPE_LABELS[vt].en}
                  onPress={() => update({ visitType: vt as VisitType })}
                />
              ))}
            </View>
          </Card>

          {/* Note */}
          <Card style={styles.gap}>
            <Text style={[styles.label, { color: palette.ink }]}>Visit note (optional)</Text>
            <TextInput
              value={form.transcript}
              onChangeText={(v) => update({ transcript: v })}
              multiline
              placeholder="e.g. Sunita, 8 months pregnant, BP 150 by 100, headache 2 days"
              placeholderTextColor={palette.outline}
              style={[styles.textarea, { backgroundColor: palette.container, borderColor: palette.hairline, color: palette.ink }]}
            />
            <Button variant="outline" icon="clipboard" disabled={extracting} onPress={() => void extractFromNote()}>
              {extracting ? 'Reading note…' : 'Fill from note'}
            </Button>
            {extractNote ? <Notice tone="lavender">{extractNote}</Notice> : null}
          </Card>

          {/* Readings */}
          <Card style={styles.gap}>
            <Text style={[styles.label, { color: palette.ink }]}>Readings</Text>
            <View style={styles.row}>
              <Field label="BP top" value={form.bpSys} onChange={(v) => update({ bpSys: v })} placeholder="120" keyboardType="number-pad" />
              <Field label="BP bottom" value={form.bpDia} onChange={(v) => update({ bpDia: v })} placeholder="80" keyboardType="number-pad" />
            </View>
            <View style={styles.row}>
              <Field label="Weight (kg)" value={form.weight} onChange={(v) => update({ weight: v })} placeholder="55" keyboardType="decimal-pad" />
              <Field label="Temp (°C)" value={form.temp} onChange={(v) => update({ temp: v })} placeholder="37" keyboardType="decimal-pad" />
            </View>
          </Card>

          {/* Symptoms */}
          <Card style={styles.gap}>
            <Text style={[styles.label, { color: palette.ink }]}>Symptoms seen</Text>
            <View style={styles.chips}>
              {symptomChoices(form.visitType, form.symptoms).map((s) => {
                const active = form.symptoms.includes(s);
                const label = SYMPTOM_LABELS[s as Symptom];
                return (
                  <Chip
                    key={s}
                    active={active}
                    label={label ? label[uiLang] || label.en : s.replace(/_/g, ' ')}
                    onPress={() =>
                      update({
                        symptoms: active ? form.symptoms.filter((x) => x !== s) : [...form.symptoms, s],
                      })
                    }
                  />
                );
              })}
            </View>
          </Card>

          {/* Given and next */}
          <Card style={styles.gap}>
            <Field label="Given (comma separated)" value={form.medicines} onChange={(v) => update({ medicines: v })} placeholder="iron tablets, ORS" />
            <Field label="Next visit" value={form.nextVisit} onChange={(v) => update({ nextVisit: v })} placeholder="e.g. next week" />
          </Card>

          {/* Safety */}
          <Card variant={safety.level === 'red' ? 'warn' : 'plain'} style={styles.gap}>
            <View style={styles.spread}>
              <Text style={[styles.label, { color: palette.ink }]}>Danger check</Text>
              <StatusPill
                kind={safety.level === 'red' ? 'danger' : safety.level === 'amber' ? 'watch' : 'safe'}
                label={safety.level === 'red' ? 'Danger sign' : safety.level === 'amber' ? 'Watch' : 'No danger sign'}
              />
            </View>
            {safety.triggers.length === 0 ? (
              <Text style={[styles.small, { color: palette.muted }]}>
                No danger sign in what was entered. This updates as you fill the form.
              </Text>
            ) : (
              safety.triggers.map((t) => (
                <Text key={t.id} style={[styles.body, { color: palette.ink }]}>
                  • {t.label[uiLang] || t.label.en}: {t.reason[uiLang] || t.reason.en}
                </Text>
              ))
            )}
            {safety.level === 'red' || safety.level === 'amber' ? (
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Button
                    variant="primary"
                    icon="alert"
                    onPress={() => {
                      void sendPatientInAppNotification({
                        patientName: extraction.patient_name || selectedPerson?.name || 'Patient',
                        phone: selectedPerson?.phone,
                        reasons: safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                        level: safety.level === 'amber' ? 'amber' : 'red',
                        lang: uiLang,
                        bp:
                          extraction.vitals.bp_systolic != null
                            ? `${extraction.vitals.bp_systolic}/${extraction.vitals.bp_diastolic ?? '?'}`
                            : undefined,
                      });
                    }}
                  >
                    Notify Patient
                  </Button>
                </View>
                <View style={styles.flex1}>
                  <Button
                    variant="outline"
                    icon="message"
                    onPress={() => {
                      const msg = buildPatientAlertMessage({
                        patientName: extraction.patient_name || selectedPerson?.name || 'Patient',
                        reasons: safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                        level: safety.level === 'amber' ? 'amber' : 'red',
                        lang: uiLang,
                      });
                      void Linking.openURL(buildPatientWhatsAppUrl(msg, selectedPerson?.phone));
                    }}
                  >
                    Patient WA
                  </Button>
                </View>
                <View style={styles.flex1}>
                  <Button
                    variant="outline"
                    icon="send"
                    onPress={() => {
                      const msg = buildPatientAlertMessage({
                        patientName: extraction.patient_name || selectedPerson?.name || 'Patient',
                        reasons: safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                        level: safety.level === 'amber' ? 'amber' : 'red',
                        lang: uiLang,
                      });
                      void Linking.openURL(buildPatientSmsUrl(msg, selectedPerson?.phone));
                    }}
                  >
                    Patient SMS
                  </Button>
                </View>
              </View>
            ) : null}

            {safety.level === 'red' ? (
              <>
                <Text style={[styles.body, styles.bold, { color: palette.dangerInk }]}>
                  Send {extraction.patient_name || 'the patient'} to the health centre now.
                </Text>
                <Button variant="danger" icon="phone" onPress={() => void Linking.openURL('tel:108')}>
                  Call 108
                </Button>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <Button
                      variant="outline"
                      icon="message"
                      onPress={() => {
                        const slip = buildAnmAlertSlip({
                          patientName: extraction.patient_name || 'Patient',
                          reasons: safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                          bp:
                            extraction.vitals.bp_systolic != null
                              ? `${extraction.vitals.bp_systolic}/${extraction.vitals.bp_diastolic ?? '?'}`
                              : undefined,
                        });
                        void Linking.openURL(buildAnmWhatsAppUrl(slip, selectedPerson?.phone));
                      }}
                    >
                      Alert ANM (WhatsApp)
                    </Button>
                  </View>
                  <View style={styles.flex1}>
                    <Button
                      variant="outline"
                      icon="send"
                      onPress={() => {
                        const slip = buildAnmAlertSlip({
                          patientName: extraction.patient_name || 'Patient',
                          reasons: safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                          bp:
                            extraction.vitals.bp_systolic != null
                              ? `${extraction.vitals.bp_systolic}/${extraction.vitals.bp_diastolic ?? '?'}`
                              : undefined,
                        });
                        void Linking.openURL(buildAnmSmsUrl(slip, selectedPerson?.phone));
                      }}
                    >
                      Alert ANM (SMS)
                    </Button>
                  </View>
                </View>
              </>
            ) : null}
            <Text style={[styles.small, { color: palette.muted }]}>
              I flag danger signs. I do not give treatment advice.
            </Text>
          </Card>

          {errors.length ? (
            <Notice tone="warn" icon="alert">
              {errors.join('\n')}
            </Notice>
          ) : null}

          <View style={styles.row}>
            <View style={styles.flex1}>
              <Button icon="check" disabled={saving} onPress={() => void save()}>
                {saving ? 'Saving…' : 'Confirm & save'}
              </Button>
            </View>
            <Button variant="outline" icon="play" onPress={() => void speak(readback, voiceLang)}>
              Read back
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  keyboardType,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.field}>
      {label ? <Text style={[styles.small, { color: palette.muted }]}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={palette.outline}
        keyboardType={keyboardType}
        accessibilityLabel={label ?? placeholder}
        style={[styles.input, { backgroundColor: palette.container, borderColor: palette.hairline, color: palette.ink }]}
      />
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        { backgroundColor: active ? palette.sand : palette.container, borderColor: active ? palette.ink : palette.hairline },
      ]}
    >
      <Text style={[styles.chipText, { color: palette.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex1: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '700' },
  sub: { fontSize: 13, lineHeight: 19 },
  gap: { gap: 10 },
  label: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20 },
  bold: { fontWeight: '800' },
  small: { fontSize: 12, fontWeight: '600' },
  link: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  field: { flex: 1, gap: 4 },
  input: { minHeight: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 15 },
  textarea: { minHeight: 90, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 15, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600' },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personName: { fontSize: 16, fontWeight: '700' },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderBottomWidth: 1 },
  savedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  savedCircle: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  savedTitle: { fontSize: 26, fontWeight: '700' },
  savedSub: { fontSize: 15 },
  savedActions: { alignSelf: 'stretch', gap: 10, marginTop: 16 },
});
