import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import { ALL_VOICE_LANGS, type VoiceLang } from '../../voice/langs';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
};

export default function AssistScreen() {
  const { palette } = useTheme();
  const { voiceLang, setVoiceLang } = useVoiceLang();
  const strings = ASSIST_STRINGS[voiceLang] ?? ASSIST_STRINGS.en;

  const [mode, setMode] = useState<'chat' | 'live' | 'transcribe'>('chat');
  const [speed, setSpeed] = useState<'general' | 'fast'>('general');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: 'welcome', role: 'assistant', text: strings.welcome },
  ]);
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);
  const chatRecorder = useVoiceRecorder();
  const [chatVoiceBusy, setChatVoiceBusy] = useState(false);
  const [chatVoiceNote, setChatVoiceNote] = useState<string | null>(null);

  // Live Voice state
  const [liveTurns, setLiveTurns] = useState<ChatMessage[]>([]);
  const [liveInput, setLiveInput] = useState('');
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveNote, setLiveNote] = useState<string | null>(null);
  const liveRecorder = useVoiceRecorder();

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

  const runLiveTurn = async (spokenText: string) => {
    const clean = spokenText.trim();
    if (!clean) return;
    const history: AskHistoryItem[] = liveTurns.slice(-4).map((m) => ({
      role: m.role,
      content: m.text,
    }));
    setLiveTurns((prev) => [...prev, { id: uid(), role: 'user', text: clean }]);
    setLiveBusy(true);
    try {
      const res = await askDidi({
        question: clean,
        language: voiceLang,
        speed: 'fast',
        history,
        visitContext: todaySummary,
        knownNames,
      });
      setLiveTurns((prev) => [
        ...prev,
        { id: uid(), role: 'assistant', text: res.answer, sources: res.sources },
      ]);
      await speak(res.answer, voiceLang);
    } finally {
      setLiveBusy(false);
    }
  };

  const toggleChatVoice = async () => {
    setChatVoiceNote(null);
    if (chatRecorder.recording) {
      setChatVoiceBusy(true);
      try {
        const stopped = await chatRecorder.stop();
        if (!stopped.ok) {
          setChatVoiceNote(stopped.error);
          return;
        }
        if (stopped.kind === 'text') {
          setQuery((prev) => appendTranscript(prev, stopped.text));
          return;
        }
        const res = await transcribeAudioClip({
          audioBase64: stopped.clip.base64,
          mime: stopped.clip.mime,
          language: voiceLang,
        });
        if (res.ok && res.text?.trim()) {
          setQuery((prev) => appendTranscript(prev, res.text!));
        } else {
          setChatVoiceNote(res.error || 'Could not transcribe voice. Type your question.');
        }
      } finally {
        setChatVoiceBusy(false);
      }
      return;
    }
    stopSpeaking();
    const started = await chatRecorder.start({
      lang: voiceLang,
      onAutoFinish: (result) => {
        if (result.ok && result.kind === 'text') {
          setQuery((prev) => appendTranscript(prev, result.text));
        } else if (!result.ok) {
          setChatVoiceNote(result.error);
        }
      },
    });
    if (!started.ok) {
      setChatVoiceNote(started.error ?? 'Microphone unavailable. Type your question.');
    }
  };

  const toggleLiveVoice = async () => {
    setLiveNote(null);
    if (liveRecorder.recording) {
      setLiveBusy(true);
      try {
        const stopped = await liveRecorder.stop();
        if (!stopped.ok) {
          setLiveNote(stopped.error);
          return;
        }
        if (stopped.kind === 'text') {
          await runLiveTurn(stopped.text);
          return;
        }
        const res = await transcribeAudioClip({
          audioBase64: stopped.clip.base64,
          mime: stopped.clip.mime,
          language: voiceLang,
        });
        if (!res.ok || !res.text?.trim()) {
          setLiveNote(res.error || 'Could not transcribe voice turn. Type below to talk.');
          return;
        }
        await runLiveTurn(res.text);
      } finally {
        setLiveBusy(false);
      }
      return;
    }
    stopSpeaking();
    const started = await liveRecorder.start({
      lang: voiceLang,
      onAutoFinish: (result) => {
        if (result.ok && result.kind === 'text') {
          void runLiveTurn(result.text);
        } else if (!result.ok) {
          setLiveNote(result.error);
        }
      },
    });
    if (!started.ok) {
      setLiveNote(started.error ?? 'Microphone unavailable. Type below to talk.');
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
          setTranscribeNote(res.error || 'Could not transcribe audio.');
        }
      } finally {
        setTranscribing(false);
      }
      return;
    }
    const started = await recorder.start({
      lang: voiceLang,
      onAutoFinish: (result) => {
        if (result.ok && result.kind === 'text') {
          setTranscript((prev) => appendTranscript(prev, result.text));
        } else if (!result.ok) {
          setTranscribeNote(result.error);
        }
      },
    });
    if (!started.ok) setTranscribeNote(started.error ?? 'Could not start audio recorder on this device.');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Sahayak" />
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.title, { color: palette.ink }]}>Sahayak Assist</Text>
          <View style={[styles.modeTrack, { backgroundColor: palette.container }]}>
            {(['chat', 'live', 'transcribe'] as const).map((k) => {
              const active = mode === k;
              const label = k === 'chat' ? 'Chat' : k === 'live' ? 'Live Voice' : 'Transcribe';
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
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.langBar}>
            {ALL_VOICE_LANGS.map((l) => {
              const active = voiceLang === l.code;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => setVoiceLang(l.code as VoiceLang)}
                  style={[
                    styles.langPill,
                    {
                      backgroundColor: active ? palette.sand : palette.container,
                      borderColor: active ? palette.ink : palette.hairline,
                    },
                  ]}
                >
                  <Text style={[styles.langPillText, { color: palette.ink }]}>{l.native}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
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

            {chatVoiceNote ? (
              <View style={styles.chatNoteWrap}>
                <Notice tone="warn" icon="alert">{chatVoiceNote}</Notice>
              </View>
            ) : null}

            <View
              style={[
                styles.composer,
                { backgroundColor: palette.alabaster, borderTopColor: palette.hairline },
              ]}
            >
              <Pressable
                onPress={() => void toggleChatVoice()}
                disabled={chatVoiceBusy}
                accessibilityLabel={chatRecorder.recording ? 'Stop voice input' : 'Speak question'}
                style={[
                  styles.voiceBtn,
                  {
                    backgroundColor: chatRecorder.recording ? palette.danger : palette.container,
                    borderColor: palette.hairline,
                  },
                ]}
              >
                <AppIcon
                  name={chatRecorder.recording ? 'stop' : 'mic'}
                  size={18}
                  color={chatRecorder.recording ? palette.white : palette.ink}
                />
              </Pressable>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={
                  chatRecorder.recording
                    ? 'Listening… tap stop when done'
                    : chatVoiceBusy
                      ? 'Transcribing…'
                      : strings.placeholder
                }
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
        ) : mode === 'live' ? (
          <View style={styles.flex1}>
            <View style={styles.liveWrap}>
              {liveNote ? <Notice tone="warn" icon="alert">{liveNote}</Notice> : null}
              <Card variant="lavender" style={styles.liveHero}>
                <Pressable
                  onPress={() => void toggleLiveVoice()}
                  disabled={liveBusy}
                  style={[
                    styles.liveOrb,
                    { backgroundColor: liveRecorder.recording ? palette.danger : palette.ink },
                  ]}
                >
                  <AppIcon
                    name={liveRecorder.recording ? 'stop' : 'mic'}
                    size={28}
                    color={palette.alabaster}
                  />
                </Pressable>
                <Text style={[styles.liveTitle, { color: palette.ink }]}>
                  {liveRecorder.recording
                    ? 'Listening… tap to send'
                    : liveBusy
                      ? 'Sahayak is thinking & speaking…'
                      : strings.liveTitleIdle}
                </Text>
                <Text style={[styles.liveSub, { color: palette.muted }]}>
                  Speak naturally in any regional language — Sahayak answers aloud.
                </Text>
              </Card>

              <FlatList
                data={liveTurns}
                keyExtractor={(m) => m.id}
                contentContainerStyle={styles.liveList}
                renderItem={({ item }) => (
                  <View
                    style={[
                      styles.bubble,
                      item.role === 'user'
                        ? [styles.bubbleUser, { backgroundColor: palette.ink }]
                        : [styles.bubbleBot, { backgroundColor: palette.field, borderColor: palette.hairline }],
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleText,
                        { color: item.role === 'user' ? palette.alabaster : palette.ink },
                      ]}
                    >
                      {item.text}
                    </Text>
                  </View>
                )}
                ListEmptyComponent={
                  <Text style={[styles.liveEmpty, { color: palette.muted }]}>{strings.liveEmpty}</Text>
                }
              />
            </View>

            <View
              style={[
                styles.composer,
                { backgroundColor: palette.alabaster, borderTopColor: palette.hairline },
              ]}
            >
              <TextInput
                value={liveInput}
                onChangeText={setLiveInput}
                placeholder={strings.livePlaceholder}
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
                onPress={() => {
                  const txt = liveInput.trim();
                  if (!txt || liveBusy) return;
                  setLiveInput('');
                  void runLiveTurn(txt);
                }}
                disabled={liveBusy || !liveInput.trim()}
                style={[
                  styles.sendBtn,
                  { backgroundColor: liveInput.trim() ? palette.ink : palette.container },
                ]}
              >
                <AppIcon
                  name="send"
                  size={18}
                  color={liveInput.trim() ? palette.alabaster : palette.muted}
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
  langBar: { gap: 6, paddingVertical: 2 },
  langPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  langPillText: { fontSize: 12, fontWeight: '700' },
  liveWrap: { flex: 1, paddingHorizontal: 16, paddingTop: 10, gap: 12 },
  liveHero: { alignItems: 'center', paddingVertical: 18, gap: 8 },
  liveOrb: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  liveSub: { fontSize: 12, textAlign: 'center', lineHeight: 17 },
  liveList: { gap: 8, paddingBottom: 14 },
  liveEmpty: { fontSize: 13, textAlign: 'center', marginTop: 12 },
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
  chatNoteWrap: { paddingHorizontal: 14, paddingBottom: 6 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  voiceBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
