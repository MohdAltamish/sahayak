import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { transcribeAudioClip } from '../../ai/client';
import type { Extraction } from '../../ai/schemas';
import { AppHeader } from '../../components/AppHeader';
import { AppIcon } from '../../components/AppIcon';
import { AlertModal } from '../../components/AlertModal';
import { Button, Card, Notice, StatusPill } from '../../components/ui';
import { all, subscribeDb, type Person } from '../../db';
import { SYMPTOM_LABELS, VISIT_TYPES, type Symptom, type VisitType } from '../../rules/vocabulary';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../../safety/anmAlert';
import { speak, stopSpeaking } from '../../speech/SpeechOutput';
import { appendTranscript } from '../../speech/audioClip';
import { useVoiceRecorder } from '../../speech/useVoiceRecorder';
import { useAuth } from '../../store/firebaseAuth';
import { useVoiceLang } from '../../store/language';
import { useSyncState } from '../../store/syncQueue';
import { useTheme } from '../../theme/tokens';
import { ALL_VOICE_LANGS, toUiLang } from '../../voice/langs';

const QUICK_SAMPLE_CHIPS: { label: string; text: string }[] = [
  {
    label: 'Sunita Devi...',
    text: 'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
  },
  {
    label: 'Marathi',
    text: 'Kavita Patil, सातवा महिना गरोदर, BP 110 by 70, वजन 54 किलो, iron tablet दिली.',
  },
  {
    label: 'Tamil',
    text: 'Meena, எட்டு மாதம் கர்ப்பிணி, BP 130 by 85, இரண்டு நாளாக தலைவலி, iron tablet.',
  },
  {
    label: 'Mumble',
    text: 'hmm uh',
  },
];
import { assessExtraction, reviewTranscript, saveReviewedVisit, type ReviewData } from '../../visits/review';

const VISIT_LABEL: Record<VisitType, string> = {
  anc: 'Pregnancy',
  postnatal: 'Postnatal',
  newborn: 'Newborn',
  child: 'Child <5',
  other: 'Other',
};

export default function SpeakScreen() {
  const { palette } = useTheme();
  const { voiceLang } = useVoiceLang();
  const sync = useSyncState();
  const auth = useAuth();

  const [transcript, setTranscript] = useState('');
  const [interimSpeech, setInterimSpeech] = useState('');
  const recorder = useVoiceRecorder();
  const recording = recorder.recording;
  const [transcribing, setTranscribing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [editName, setEditName] = useState('');
  const [editNextVisit, setEditNextVisit] = useState('');
  const [persons, setPersons] = useState<Person[]>([]);
  const [redAlertState, setRedAlertState] = useState<{
    result: ReviewData['safety'];
    name: string;
    bp?: string;
    symptomsSummary?: string;
  } | null>(null);

  const loadPersons = useCallback(async () => {
    setPersons(await all<Person>('persons'));
  }, []);

  useEffect(() => {
    void loadPersons();
    return subscribeDb(() => void loadPersons());
  }, [loadPersons]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const langMeta = useMemo(
    () => ALL_VOICE_LANGS.find((l) => l.code === voiceLang) ?? ALL_VOICE_LANGS[0],
    [voiceLang],
  );

  const firstName =
    auth.status === 'signed_in' && auth.user
      ? auth.user.displayName.split(/\s+/)[0]
      : 'ASHA';

  const toggleRecording = async () => {
    setBanner(null);
    setSavedToast(null);
    if (recording) {
      setTranscribing(true);
      try {
        const stopped = await recorder.stop();
        setInterimSpeech('');
        if (!stopped.ok) {
          setBanner(stopped.error);
          return;
        }
        if (stopped.kind === 'text') {
          setTranscript((prev) => appendTranscript(prev, stopped.text));
          return;
        }
        const res = await transcribeAudioClip({
          audioBase64: stopped.clip.base64,
          mime: stopped.clip.mime,
          language: voiceLang,
        });
        if (res.ok && res.text) {
          setTranscript((prev) => appendTranscript(prev, res.text!));
        } else {
          setBanner(res.error || 'Could not transcribe audio clip.');
        }
      } finally {
        setTranscribing(false);
      }
      return;
    }
    setInterimSpeech('');
    const started = await recorder.start({
      lang: voiceLang,
      onInterim: (text) => setInterimSpeech(text),
      onAutoFinish: (result) => {
        setInterimSpeech('');
        if (result.ok && result.kind === 'text') {
          setTranscript((prev) => appendTranscript(prev, result.text));
        } else if (!result.ok) {
          setBanner(result.error);
        }
      },
    });
    if (!started.ok) setBanner(started.error ?? 'Microphone unavailable.');
  };

  const runReview = async (rawText?: string, preferredType?: VisitType) => {
    const clean = (rawText ?? transcript).trim();
    if (!clean) {
      setBanner('Speak, type a note, or pick a sample first.');
      return;
    }
    setBanner(null);
    setSavedToast(null);
    setReviewing(true);
    try {
      const review = await reviewTranscript({
        text: clean,
        lang: voiceLang,
        preferredType,
        knownNames: persons.map((p) => p.name),
      });
      setEditName(review.extraction.patient_name || 'Patient');
      setEditNextVisit(review.extraction.next_visit || '');
      setReviewData(review);
      void speak(review.readback, voiceLang);
    } finally {
      setReviewing(false);
    }
  };

  const saveVisit = async () => {
    if (!reviewData) return;
    stopSpeaking();
    const extraction: Extraction = {
      ...reviewData.extraction,
      patient_name: editName.trim() || 'Patient',
      next_visit: editNextVisit.trim(),
    };
    // Re-run the danger rules in case the visit type was changed on this card.
    const { safety } = assessExtraction(extraction, reviewData.visitType, voiceLang);
    await saveReviewedVisit({
      extraction,
      visitType: reviewData.visitType,
      safety,
      transcript,
      lang: voiceLang,
      confirmed: true,
    });
    setReviewData(null);
    setTranscript('');
    setSavedToast(`Saved ${extraction.patient_name} (${safety.level.toUpperCase()}). View in Visits.`);
    if (safety.level === 'red') {
      setRedAlertState({
        result: safety,
        name: extraction.patient_name,
        bp:
          extraction.vitals.bp_systolic != null
            ? `${extraction.vitals.bp_systolic}/${extraction.vitals.bp_diastolic ?? '?'}`
            : undefined,
        symptomsSummary: extraction.symptoms.join(', ') || undefined,
      });
    }
  };

  const uiLang = toUiLang(voiceLang);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Sahayak" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.greetingRow}>
          <View>
            <Text style={[styles.greeting, { color: palette.ink }]}>Namaste, {firstName}</Text>
            <Text style={[styles.sub, { color: palette.muted }]}>
              Offline-first ASHA voice copilot ({langMeta.native})
            </Text>
          </View>
          <StatusPill
            kind={sync.flaggedTodayCount > 0 ? 'danger' : 'safe'}
            label={`${sync.todayCount} today · ${sync.flaggedTodayCount} red`}
          />
        </View>

        {savedToast ? (
          <Notice tone="sky" icon="check">
            {savedToast}
          </Notice>
        ) : null}

        {banner ? (
          <Notice tone="warn" icon="alert">
            {banner}
          </Notice>
        ) : null}

        {/* Primary Mic Card */}
        <Card style={styles.micCard}>
          <Pressable
            onPress={() => void toggleRecording()}
            style={({ pressed }) => [
              styles.micBtn,
              {
                backgroundColor: recording ? palette.danger : palette.ink,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
            accessibilityLabel={recording ? 'Stop recording' : 'Tap to speak'}
          >
            <AppIcon name={recording ? 'stop' : 'mic'} size={34} color={palette.alabaster} />
          </Pressable>
          <Text style={[styles.micTitle, { color: palette.ink }]}>
            {recording
              ? 'Listening… tap to stop'
              : transcribing
                ? 'Transcribing speech…'
                : 'Tap mic and describe the visit'}
          </Text>
          <Text style={[styles.micHint, { color: palette.muted }]}>
            {recording && interimSpeech
              ? `“${interimSpeech}”`
              : `Speak in ${langMeta.label} (on-device) or type / tap a demo note below.`}
          </Text>
        </Card>

        {/* Transcript input */}
        <Card>
          <View style={styles.cardHeader}>
            <Text style={[styles.sectionLabel, { color: palette.ink }]}>
              Visit note ({langMeta.native})
            </Text>
            <Pressable onPress={() => router.push('/record')}>
              <Text style={[styles.linkText, { color: palette.tertiary }]}>Guided form →</Text>
            </Pressable>
          </View>
          <TextInput
            value={transcript}
            onChangeText={setTranscript}
            multiline
            numberOfLines={4}
            placeholder="e.g. Lakshmi, 32 weeks pregnant, severe headache, blurred vision, BP 150/100…"
            placeholderTextColor={palette.outline}
            style={[
              styles.textarea,
              {
                backgroundColor: palette.container,
                borderColor: palette.hairline,
                color: palette.ink,
              },
            ]}
          />
          <View style={styles.actionRow}>
            <View style={styles.flex1}>
              <Button
                variant="primary"
                disabled={reviewing || transcribing}
                onPress={() => void runReview()}
                icon="check"
              >
                {reviewing ? 'Checking safety…' : 'Review visit'}
              </Button>
            </View>
            {transcript.trim() ? (
              <Button
                variant="outline"
                onPress={() => {
                  setTranscript('');
                  setReviewData(null);
                  stopSpeaking();
                }}
              >
                Clear
              </Button>
            ) : null}
          </View>
          <View style={styles.chipWrap}>
            {QUICK_SAMPLE_CHIPS.map((chip) => (
              <Pressable
                key={chip.label}
                onPress={() => {
                  setTranscript(chip.text);
                  void runReview(chip.text);
                }}
                style={[
                  styles.chip,
                  { backgroundColor: palette.container, borderColor: palette.hairline },
                ]}
              >
                <Text style={[styles.chipText, { color: palette.ink }]}>{chip.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {/* Review & Confirm Card */}
        {reviewData ? (
          <Card variant={reviewData.safety.level === 'red' ? 'warn' : 'plain'}>
            <View style={styles.cardHeader}>
              <Text style={[styles.sectionLabel, { color: palette.ink }]}>Safety review</Text>
              <StatusPill
                kind={
                  reviewData.safety.level === 'red'
                    ? 'danger'
                    : reviewData.safety.level === 'amber'
                      ? 'watch'
                      : 'safe'
                }
                label={reviewData.safety.level.toUpperCase()}
              />
            </View>

            {reviewData.safety.level === 'red' ? (
              <View style={[styles.redBanner, { backgroundColor: palette.danger }]}>
                <Text style={[styles.redTitle, { color: palette.white }]}>
                  DANGER SIGN — REFER TO PHC IMMEDIATELY
                </Text>
                {reviewData.safety.triggers.map((tr) => (
                  <Text key={tr.id} style={[styles.redLine, { color: palette.white }]}>
                    • {tr.label[uiLang] || tr.label.en}: {tr.reason[uiLang] || tr.reason.en}
                  </Text>
                ))}
                <Pressable
                  onPress={() => void Linking.openURL('tel:108')}
                  style={[styles.callBtn, { backgroundColor: palette.white }]}
                >
                  <AppIcon name="phone" size={16} color={palette.danger} />
                  <Text style={[styles.callText, { color: palette.danger }]}>Call 108 Ambulance</Text>
                </Pressable>
                <View style={styles.anmRow}>
                  <Pressable
                    onPress={() => {
                      const slip = buildAnmAlertSlip({
                        patientName: editName.trim() || 'Patient',
                        reasons: reviewData.safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                        bp:
                          reviewData.extraction.vitals.bp_systolic != null
                            ? `${reviewData.extraction.vitals.bp_systolic}/${reviewData.extraction.vitals.bp_diastolic ?? '?'}`
                            : undefined,
                      });
                      void Linking.openURL(buildAnmWhatsAppUrl(slip));
                    }}
                    style={[styles.anmBtn, { borderColor: palette.white }]}
                  >
                    <Text style={[styles.anmBtnText, { color: palette.white }]}>Alert ANM (WhatsApp)</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const slip = buildAnmAlertSlip({
                        patientName: editName.trim() || 'Patient',
                        reasons: reviewData.safety.triggers.map((tr) => tr.label[uiLang] || tr.label.en),
                        bp:
                          reviewData.extraction.vitals.bp_systolic != null
                            ? `${reviewData.extraction.vitals.bp_systolic}/${reviewData.extraction.vitals.bp_diastolic ?? '?'}`
                            : undefined,
                      });
                      void Linking.openURL(buildAnmSmsUrl(slip));
                    }}
                    style={[styles.anmBtn, { borderColor: palette.white }]}
                  >
                    <Text style={[styles.anmBtnText, { color: palette.white }]}>Alert ANM (SMS)</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            <View style={styles.reviewFields}>
              <Text style={[styles.fieldCaption, { color: palette.muted }]}>Patient name</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={[
                  styles.smallInput,
                  {
                    backgroundColor: palette.field,
                    borderColor: palette.hairline,
                    color: palette.ink,
                  },
                ]}
              />

              <Text style={[styles.fieldCaption, { color: palette.muted }]}>Visit type</Text>
              <View style={styles.chipWrap}>
                {VISIT_TYPES.map((vt) => {
                  const active = reviewData.visitType === vt;
                  return (
                    <Pressable
                      key={vt}
                      onPress={() =>
                        setReviewData((prev) =>
                          prev
                            ? {
                                ...prev,
                                visitType: vt,
                                ...assessExtraction(prev.extraction, vt, voiceLang),
                              }
                            : prev,
                        )
                      }
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? palette.sand : palette.container,
                          borderColor: active ? palette.ink : palette.hairline,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: palette.ink }]}>
                        {VISIT_LABEL[vt]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {reviewData.extraction.symptoms.length > 0 ? (
                <Text style={[styles.metaLine, { color: palette.ink }]}>
                  Symptoms:{' '}
                  {reviewData.extraction.symptoms
                    .map((s) => SYMPTOM_LABELS[s as Symptom]?.en || s)
                    .join(', ')}
                </Text>
              ) : null}

              {reviewData.extraction.vitals.bp_systolic != null ? (
                <Text style={[styles.metaLine, { color: palette.ink }]}>
                  BP: {reviewData.extraction.vitals.bp_systolic}/
                  {reviewData.extraction.vitals.bp_diastolic ?? '?'} mmHg
                </Text>
              ) : null}

              <Text style={[styles.fieldCaption, { color: palette.muted }]}>Next visit reminder</Text>
              <TextInput
                value={editNextVisit}
                onChangeText={setEditNextVisit}
                placeholder="e.g. PHC follow-up Friday 10 AM"
                placeholderTextColor={palette.outline}
                style={[
                  styles.smallInput,
                  {
                    backgroundColor: palette.field,
                    borderColor: palette.hairline,
                    color: palette.ink,
                  },
                ]}
              />
            </View>

            <View style={styles.actionRow}>
              <View style={styles.flex1}>
                <Button variant="primary" onPress={() => void saveVisit()} icon="check">
                  Confirm & save
                </Button>
              </View>
              <Button
                variant="outline"
                icon="play"
                onPress={() => void speak(reviewData.readback, voiceLang)}
              >
                Speak
              </Button>
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <AlertModal
        visible={redAlertState !== null}
        result={redAlertState?.result ?? null}
        lang={voiceLang}
        patientName={redAlertState?.name ?? 'Patient'}
        bp={redAlertState?.bp}
        symptomsSummary={redAlertState?.symptomsSummary}
        onClose={() => setRedAlertState(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  greeting: { fontSize: 22, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2 },
  micCard: { alignItems: 'center', paddingVertical: 22, gap: 10 },
  micBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  micHint: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: { fontSize: 15, fontWeight: '700' },
  linkText: { fontSize: 13, fontWeight: '700' },
  textarea: {
    minHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  flex1: { flex: 1 },
  redBanner: { borderRadius: 14, padding: 14, gap: 6, marginBottom: 12 },
  redTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.3 },
  redLine: { fontSize: 13, lineHeight: 18 },
  callBtn: {
    marginTop: 6,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callText: { fontSize: 14, fontWeight: '800' },
  anmRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  anmBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  anmBtnText: { fontSize: 12, fontWeight: '700' },
  reviewFields: { gap: 8, marginBottom: 4 },
  fieldCaption: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  smallInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  metaLine: { fontSize: 13, fontWeight: '600', marginTop: 2 },
});
