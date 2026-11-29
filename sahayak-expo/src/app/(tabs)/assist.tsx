import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { askDidi, transcribeAudioClip, type AskHistoryItem } from '../../ai/client';
import { AppHeader } from '../../components/AppHeader';
import { AppIcon } from '../../components/AppIcon';
import { ASSIST_STRINGS } from '../../components/assist/assistLocales';
import { Button, Card, Notice } from '../../components/ui';
import { all, subscribeDb, uid, type Person } from '../../db';
import { speak, stopSpeaking } from '../../speech/SpeechOutput';
import { appendTranscript } from '../../speech/audioClip';
import { useVoiceRecorder } from '../../speech/useVoiceRecorder';
import { useVoiceLang } from '../../store/language';
import { listTodayVoiceVisits } from '../../store/voiceVisits';
import { useTheme } from '../../theme/tokens';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
};

export default function AssistScreen() {
  const { palette } = useTheme();
  const { voiceLang } = useVoiceLang();
  const strings = ASSIST_STRINGS[voiceLang] ?? ASSIST_STRINGS.en;

  const [mode, setMode] = useState<'chat' | 'transcribe'>('chat');
  const [speed, setSpeed] = useState<'general' | 'fast'>('general');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: 'welcome', role: 'assistant', text: strings.welcome },
  ]);
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);

  const [knownNames, setKnownNames] = useState<string[]>([]);
  const [todaySummary, setTodaySummary] = useState({
    todayCount: 0,
    flaggedCount: 0,
    flaggedSummaries: [] as string[],
  });

  // Transcribe tab state
  const recorder = useVoiceRecorder();
  const recording = recorder.recording;
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [transcribeNote, setTranscribeNote] = useState<string | null>(null);

  const loadCtx = useCallback(async () => {
    const [persons, visits] = await Promise.all([all<Person>('persons'), listTodayVoiceVisits()]);
    setKnownNames(persons.map((p) => p.name));
    const flagged = visits.filter((v) => v.danger_flag);
    setTodaySummary({
      todayCount: visits.length,
      flaggedCount: flagged.length,
      flaggedSummaries: flagged
        .slice(0, 3)
        .map((v) => `${v.patient_name}: ${v.danger_reason || 'danger flag'}`),
    });
  }, []);

  useEffect(() => {
    void loadCtx();
    return subscribeDb(() => void loadCtx());
  }, [loadCtx]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ id: 'welcome', role: 'assistant', text: strings.welcome }]
        : prev,
    );
  }, [strings.welcome]);

  const sendQuestion = async (raw?: string) => {
    const clean = (raw ?? query).trim();
    if (!clean || sending) return;
    setQuery('');
    const userMsg: ChatMessage = { id: uid(), role: 'user', text: clean };
    const history: AskHistoryItem[] = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    try {
      const res = await askDidi({
        question: clean,
        language: voiceLang,
        speed,
        history,
        visitContext: todaySummary,
        knownNames,
      });
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: 'assistant', text: res.answer, sources: res.sources },
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleAudioRecord = async () => {
    setTranscribeNote(null);
    if (recording) {
      setTranscribing(true);
      try {
        const stopped = await recorder.stop();
        if (!stopped.ok) {
          setTranscribeNote(stopped.error);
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
          setTranscribeNote(res.error || 'Could not transcribe audio.');
        }
      } finally {
        setTranscribing(false);
      }
      return;
    }
    const started = await recorder.start();
    if (!started.ok) setTranscribeNote(started.error ?? 'Could not start audio recorder on this device.');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Sahayak" />
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.title, { color: palette.ink }]}>Sahayak Assist</Text>
          <View style={[styles.modeTrack, { backgroundColor: palette.container }]}>
            {(['chat', 'transcribe'] as const).map((k) => {
              const active = mode === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setMode(k)}
                  style={[
                    styles.modeBtn,
                    active ? { backgroundColor: palette.ink } : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeText,
                      { color: active ? palette.alabaster : palette.ink },
                    ]}
                  >
                    {k === 'chat' ? 'Chat (Q&A)' : 'Transcribe'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {mode === 'chat' ? (
          <View style={styles.flex1}>
            <View style={styles.chatToolbar}>
              <View style={styles.speedRow}>
                {(['general', 'fast'] as const).map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => setSpeed(s)}
                    style={[
                      styles.speedChip,
                      { backgroundColor: speed === s ? palette.sand : palette.container },
                    ]}
                  >
                    <Text style={[styles.speedText, { color: palette.ink }]}>
                      {s === 'general' ? strings.general : strings.fast}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => {
                  stopSpeaking();
                  setMessages([{ id: 'welcome', role: 'assistant', text: strings.welcome }]);
                }}
              >
                <Text style={[styles.clearText, { color: palette.muted }]}>{strings.clearChat}</Text>
              </Pressable>
            </View>

            <FlatList
              data={messages}
              keyExtractor={(m) => m.id}
              contentContainerStyle={styles.chatList}
              renderItem={({ item }) => {
                const isUser = item.role === 'user';
                return (
                  <View
                    style={[
                      styles.bubble,
                      isUser
                        ? [styles.bubbleUser, { backgroundColor: palette.ink }]
                        : [
                            styles.bubbleBot,
                            { backgroundColor: palette.field, borderColor: palette.hairline },
                          ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleText,
                        { color: isUser ? palette.alabaster : palette.ink },
                      ]}
                    >
                      {item.text}
                    </Text>
                    {!isUser ? (
                      <View style={styles.botFooter}>
                        {item.sources && item.sources.length > 0 ? (
                          <Text style={[styles.sources, { color: palette.muted }]}>
                            Sources: {item.sources.join(', ')}
                          </Text>
                        ) : (
                          <View />
                        )}
                        <Pressable
                          onPress={() => void speak(item.text, voiceLang)}
                          style={[styles.playMini, { backgroundColor: palette.container }]}
                        >
                          <AppIcon name="play" size={12} color={palette.ink} />
                          <Text style={[styles.playText, { color: palette.ink }]}>Speak</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              }}
              ListFooterComponent={
                <View style={styles.starterWrap}>
                  {strings.starters.map((st) => (
                    <Pressable
                      key={st}
                      onPress={() => void sendQuestion(st)}
                      style={[
                        styles.starterChip,
                        { backgroundColor: palette.sand, borderColor: palette.hairline },
                      ]}
                    >
                      <Text style={[styles.starterText, { color: palette.ink }]}>{st}</Text>
                    </Pressable>
                  ))}
                </View>
              }
            />

            <View
              style={[
                styles.composer,
                { backgroundColor: palette.alabaster, borderTopColor: palette.hairline },
              ]}
            >
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={strings.placeholder}
                placeholderTextColor={palette.outline}
                style={[
                  styles.composerInput,
                  {
                    backgroundColor: palette.field,
                    borderColor: palette.outlineVariant,
                    color: palette.ink,
                  },
                ]}
              />
              <Pressable
                onPress={() => void sendQuestion()}
                disabled={sending || !query.trim()}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: query.trim() ? palette.ink : palette.container,
                  },
                ]}
                accessibilityLabel={strings.send}
              >
                <AppIcon
                  name="send"
                  size={18}
                  color={query.trim() ? palette.alabaster : palette.muted}
                />
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.transcribeWrap}>
            {transcribeNote ? <Notice tone="warn" icon="alert">{transcribeNote}</Notice> : null}
            <Card variant="sky">
              <Text style={[styles.transcribeTitle, { color: palette.ink }]}>
                {strings.transcribeTitle}
              </Text>
              <Text style={[styles.transcribeSub, { color: palette.muted }]}>
                Record audio via Android microphone to convert speech to text via Sahayak server.
              </Text>
              <Button
                variant={recording ? 'danger' : 'primary'}
                disabled={transcribing}
                icon={recording ? 'stop' : 'mic'}
                onPress={() => void toggleAudioRecord()}
              >
                {transcribing
                  ? 'Transcribing…'
                  : recording
                    ? strings.stopRecording
                    : strings.recordAudio}
              </Button>
            </Card>

            <TextInput
              value={transcript}
              onChangeText={setTranscript}
              multiline
              placeholder={strings.transcriptPlaceholder}
              placeholderTextColor={palette.outline}
              style={[
                styles.transcriptBox,
                {
                  backgroundColor: palette.field,
                  borderColor: palette.outlineVariant,
                  color: palette.ink,
                },
              ]}
            />

            <View style={styles.transcribeActions}>
              <View style={styles.flex1}>
                <Button
                  variant="outline"
                  disabled={!transcript.trim()}
                  onPress={() => {
                    setMode('chat');
                    void sendQuestion(transcript.trim());
                  }}
                >
                  Ask Sahayak
                </Button>
              </View>
              <View style={styles.flex1}>
                <Button
                  variant="primary"
                  disabled={!transcript.trim()}
                  onPress={() =>
                    router.push({ pathname: '/record', params: { prefill: transcript.trim() } })
                  }
                >
                  New visit
                </Button>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex1: { flex: 1 },
  headerBlock: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  title: { fontSize: 22, fontWeight: '700' },
  modeTrack: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  modeBtn: { flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  modeText: { fontSize: 13, fontWeight: '700' },
  chatToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  speedRow: { flexDirection: 'row', gap: 6 },
  speedChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9 },
  speedText: { fontSize: 12, fontWeight: '700' },
  clearText: { fontSize: 12, fontWeight: '600' },
  chatList: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  bubble: { borderRadius: 16, padding: 13, maxWidth: '90%' },
  bubbleUser: { alignSelf: 'flex-end' },
  bubbleBot: { alignSelf: 'flex-start', borderWidth: 1, gap: 8 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  botFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sources: { fontSize: 11 },
  playMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  playText: { fontSize: 11, fontWeight: '700' },
  starterWrap: { gap: 8, marginTop: 8 },
  starterChip: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  starterText: { fontSize: 13, fontWeight: '600' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  composerInput: {
    flex: 1,
    minHeight: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcribeWrap: { padding: 16, gap: 14, flex: 1 },
  transcribeTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  transcribeSub: { fontSize: 13, lineHeight: 18, marginBottom: 12 },
  transcriptBox: {
    minHeight: 130,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  transcribeActions: { flexDirection: 'row', gap: 10 },
});
