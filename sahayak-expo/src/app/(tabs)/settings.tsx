import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { getServerCaps, queueSize, type ServerCaps } from '../../ai/client';
import { AppHeader } from '../../components/AppHeader';
import { AppIcon, type IconName } from '../../components/AppIcon';
import { AuthSheet } from '../../components/AuthSheet';
import { Button, Card, Notice, StatusPill } from '../../components/ui';
import { wipeAllData } from '../../db';
import { loadDemoVillage } from '../../demo/demoVillage';
import { speak } from '../../speech/SpeechOutput';
import { checkOfflineVoiceInstalled, downloadOfflineVoicePack } from '../../speech/useVoiceRecorder';
import {
  envApiUrl,
  getApiBaseUrl,
  hasCustomApiUrl,
  normalizeApiUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
} from '../../store/apiConfig';
import { signOutAccount, useAuth } from '../../store/firebaseAuth';
import { useVoiceLang } from '../../store/language';
import {
  setCloudVoice,
  setVoiceRate,
  useVoicePrefs,
  VOICE_RATE_MAX,
  VOICE_RATE_MIN,
} from '../../store/preferences';
import { useSyncState } from '../../store/syncQueue';
import { useTheme, type ThemeMode } from '../../theme/tokens';
import { ALL_VOICE_LANGS } from '../../voice/langs';
import { SPOKEN_LINES } from '../../voice/lines';

type ConnState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'done'; caps: ServerCaps };

const THEME_OPTIONS: { key: ThemeMode; label: string }[] = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
  { key: 'system', label: 'System' },
];

export default function SettingsScreen() {
  const { palette, mode, setMode } = useTheme();
  const { voiceLang, setVoiceLang } = useVoiceLang();
  const prefs = useVoicePrefs();
  const auth = useAuth();
  const sync = useSyncState();

  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState(false);
  const [conn, setConn] = useState<ConnState>({ kind: 'idle' });
  const [queued, setQueued] = useState(0);
  const [rateDraft, setRateDraft] = useState(prefs.rate);
  const [authOpen, setAuthOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [offlinePack, setOfflinePack] = useState<{
    available: boolean;
    onDeviceSupported: boolean;
    installed: boolean;
    locale: string;
  } | null>(null);
  const [downloadingPack, setDownloadingPack] = useState(false);

  const checkConnection = useCallback(async () => {
    setConn({ kind: 'checking' });
    const caps = await getServerCaps();
    setConn({ kind: 'done', caps });
  }, []);

  useEffect(() => {
    void (async () => {
      setUrlInput(await getApiBaseUrl());
      setCustomUrl(await hasCustomApiUrl());
      setQueued(await queueSize());
    })();
    void checkConnection();
  }, [checkConnection]);

  useEffect(() => {
    setRateDraft(prefs.rate);
  }, [prefs.rate]);

  useEffect(() => {
    let cancelled = false;
    void checkOfflineVoiceInstalled(voiceLang).then((res) => {
      if (!cancelled) setOfflinePack(res);
    });
    return () => {
      cancelled = true;
    };
  }, [voiceLang]);

  const handleDownloadOfflinePack = async () => {
    setDownloadingPack(true);
    try {
      const res = await downloadOfflineVoicePack(voiceLang);
      if (res.ok) {
        setNotice(res.message || 'Offline voice pack ready.');
        setOfflinePack(await checkOfflineVoiceInstalled(voiceLang));
      } else {
        setNotice(res.error);
      }
    } finally {
      setDownloadingPack(false);
    }
  };

  const saveUrl = async () => {
    const n = normalizeApiUrl(urlInput);
    if (!n.ok) {
      setUrlError(n.error);
      return;
    }
    setUrlError(null);
    const saved = await setApiBaseUrl(n.url);
    setUrlInput(saved);
    setCustomUrl(true);
    await checkConnection();
  };

  const resetUrl = async () => {
    setUrlError(null);
    setUrlInput(await resetApiBaseUrl());
    setCustomUrl(false);
    await checkConnection();
  };

  const confirmClear = () => {
    Alert.alert(
      'Clear all data?',
      'This deletes every person, visit, referral and queued request stored on this phone. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear all data',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await wipeAllData();
              setQueued(0);
              setNotice('All data on this phone was cleared.');
            })();
          },
        },
      ],
    );
  };

  const reloadDemo = async () => {
    await loadDemoVillage();
    setNotice('Demo village loaded: 12 households with sample people.');
  };

  const stt = conn.kind === 'done' && conn.caps.reachable && conn.caps.stt;
  const envUrl = envApiUrl();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.alabaster }]} edges={['top']}>
      <AppHeader title="Sahayak" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: palette.ink }]}>Settings</Text>

        {notice ? (
          <Notice tone="sky" icon="check">
            {notice}
          </Notice>
        ) : null}

        {/* Server */}
        <Section title="Sahayak server" icon="send">
          <Text style={[styles.help, { color: palette.muted }]}>
            Used for AI extraction, Assist answers, voice transcription and sync. Everything else
            works offline. On a phone, use your computer&apos;s Wi-Fi address, e.g.
            http://192.168.1.20:3000
          </Text>
          <TextInput
            value={urlInput}
            onChangeText={(v) => {
              setUrlInput(v);
              setUrlError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="http://192.168.1.20:3000"
            placeholderTextColor={palette.outline}
            style={[
              styles.input,
              { backgroundColor: palette.container, borderColor: urlError ? palette.danger : palette.hairline, color: palette.ink },
            ]}
            accessibilityLabel="Server address"
          />
          {urlError ? <Text style={[styles.error, { color: palette.dangerInk }]}>{urlError}</Text> : null}
          <View style={styles.row}>
            <View style={styles.flex1}>
              <Button onPress={() => void saveUrl()} icon="check">
                Save & test
              </Button>
            </View>
            {customUrl ? (
              <Button variant="outline" onPress={() => void resetUrl()}>
                Reset
              </Button>
            ) : null}
          </View>
          <Text style={[styles.help, { color: palette.muted }]}>
            {customUrl
              ? 'Using the address saved on this phone.'
              : envUrl
                ? 'Using the address built into the app (EXPO_PUBLIC_SAHAYAK_API_URL).'
                : 'No address configured. Defaulting to localhost, which only works in a simulator.'}
          </Text>
          <View style={styles.statusRow}>
            {conn.kind === 'checking' ? (
              <StatusPill kind="waiting" label="Checking…" />
            ) : conn.kind === 'done' ? (
              conn.caps.reachable ? (
                <>
                  <StatusPill kind="synced" label="Reachable" />
                  <StatusPill kind={conn.caps.llm ? 'safe' : 'offline'} label={conn.caps.llm ? 'LLM on' : 'LLM off'} />
                  <StatusPill kind={conn.caps.stt ? 'safe' : 'offline'} label={conn.caps.stt ? 'Speech-to-text on' : 'Speech-to-text off'} />
                </>
              ) : (
                <StatusPill kind="offline" label="Not reachable" />
              )
            ) : null}
            <Pressable onPress={() => void checkConnection()} accessibilityLabel="Check connection again">
              <Text style={[styles.link, { color: palette.tertiary }]}>Check again</Text>
            </Pressable>
          </View>
          {conn.kind === 'done' && conn.caps.reachable && !conn.caps.llm ? (
            <Notice tone="lavender">LLM key not set on the server, using the offline extractor.</Notice>
          ) : null}
        </Section>

        {/* Sync */}
        <Section title="Sync" icon="share">
          <Text style={[styles.body, { color: palette.ink }]}>
            {sync.pendingCount} visit(s) waiting to sync · {queued} queued AI request(s)
          </Text>
          <Button variant="outline" onPress={() => void sync.syncNow()} icon="send">
            Sync now
          </Button>
        </Section>

        {/* Voice */}
        <Section title="Voice" icon="mic">
          <Text style={[styles.label, { color: palette.ink }]}>Language</Text>
          <View style={styles.chips}>
            {ALL_VOICE_LANGS.map((l) => {
              const active = l.code === voiceLang;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => setVoiceLang(l.code)}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? palette.sand : palette.container, borderColor: active ? palette.ink : palette.hairline },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, { color: palette.ink }]}>{l.native}</Text>
                  <Text style={[styles.chipSub, { color: palette.muted }]}>{l.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rateHeader}>
            <Text style={[styles.label, { color: palette.ink }]}>Voice speed</Text>
            <Text style={[styles.rateValue, { color: palette.ink }]}>{rateDraft.toFixed(2)}×</Text>
          </View>
          <Slider
            minimumValue={VOICE_RATE_MIN}
            maximumValue={VOICE_RATE_MAX}
            step={0.05}
            value={prefs.rate}
            onValueChange={setRateDraft}
            onSlidingComplete={(v) => void setVoiceRate(v)}
            minimumTrackTintColor={palette.ink}
            maximumTrackTintColor={palette.outlineVariant}
            thumbTintColor={palette.ink}
            accessibilityLabel="Voice speed"
          />
          <Button
            variant="outline"
            icon="play"
            onPress={() => void speak(SPOKEN_LINES[voiceLang].start, voiceLang, { rate: rateDraft })}
          >
            Play sample
          </Button>

          {offlinePack?.available && offlinePack.onDeviceSupported ? (
            <View style={styles.statusRow}>
              <StatusPill
                kind={offlinePack.installed ? 'safe' : 'watch'}
                label={
                  offlinePack.installed
                    ? `Offline voice ready (${offlinePack.locale})`
                    : `Offline voice not downloaded (${offlinePack.locale})`
                }
              />
              {!offlinePack.installed ? (
                <Button
                  variant="outline"
                  disabled={downloadingPack}
                  onPress={() => void handleDownloadOfflinePack()}
                >
                  {downloadingPack ? 'Downloading…' : 'Download offline voice pack'}
                </Button>
              ) : null}
            </View>
          ) : null}

          <View style={styles.switchRow}>
            <View style={styles.flex1}>
              <Text style={[styles.label, { color: palette.ink }]}>Use cloud voice</Text>
              <Text style={[styles.help, { color: palette.muted }]}>
                Sends recorded audio to the Sahayak server and its speech provider for transcription.
                Audio is not stored on this phone. Off uses on-device Android speech recognition (or typed notes).
              </Text>
              {conn.kind === 'done' && !stt ? (
                <Text style={[styles.help, { color: palette.watch }]}>
                  {conn.caps.reachable ? 'Key not set on the server.' : 'Server not reachable right now.'}
                </Text>
              ) : null}
            </View>
            <Switch
              value={prefs.cloudVoice}
              onValueChange={(v) => void setCloudVoice(v)}
              trackColor={{ true: palette.ink, false: palette.outlineVariant }}
              thumbColor={palette.field}
              accessibilityLabel="Use cloud voice"
            />
          </View>
        </Section>

        {/* Appearance */}
        <Section title="Appearance" icon="sun">
          <View style={styles.chips}>
            {THEME_OPTIONS.map((o) => {
              const active = o.key === mode;
              return (
                <Pressable
                  key={o.key}
                  onPress={() => setMode(o.key)}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? palette.sand : palette.container, borderColor: active ? palette.ink : palette.hairline },
                  ]}
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, { color: palette.ink }]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        {/* Account */}
        <Section title="Account" icon="user">
          {auth.status === 'signed_in' && auth.user ? (
            <>
              <Text style={[styles.body, { color: palette.ink }]}>
                Signed in as {auth.user.displayName} ({auth.user.email})
              </Text>
              <Button variant="outline" onPress={() => void signOutAccount()}>
                Sign out
              </Button>
            </>
          ) : auth.status === 'unconfigured' ? (
            <Text style={[styles.help, { color: palette.muted }]}>
              Sign-in is optional and not configured. Add the EXPO_PUBLIC_FIREBASE_* values, or set
              Firebase on the server. The app works fully without an account.
            </Text>
          ) : (
            <Button variant="outline" icon="user" onPress={() => setAuthOpen(true)}>
              {auth.status === 'loading' ? 'Loading…' : 'Sign in'}
            </Button>
          )}
        </Section>

        {/* More */}
        <Section title="More" icon="list">
          <LinkRow icon="alert" label="Supervisor view" onPress={() => router.push('/supervisor')} />
          <LinkRow icon="clipboard" label="Report" onPress={() => router.push('/report')} />
          <LinkRow icon="plus" label="Record a visit with the form" onPress={() => router.push('/record')} />
        </Section>

        {/* Data */}
        <Section title="Data on this phone" icon="clipboard">
          <Button variant="outline" onPress={() => void reloadDemo()}>
            Load demo village
          </Button>
          <Button variant="danger" onPress={confirmClear}>
            Clear all data
          </Button>
        </Section>

        {/* About */}
        <Card variant="lavender">
          <Text style={[styles.label, { color: palette.ink }]}>About and safety</Text>
          <Text style={[styles.body, { color: palette.ink }]}>
            Sahayak flags danger signs and advises referral. It never diagnoses and never gives
            treatment or dose advice. The danger-sign thresholds are not clinically validated and
            need review by a doctor before real use.
          </Text>
          <Text style={[styles.help, { color: palette.muted }]}>In an emergency, call 108.</Text>
        </Card>
      </ScrollView>
      <AuthSheet visible={authOpen} onClose={() => setAuthOpen(false)} />
    </SafeAreaView>
  );
}

function Section({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  const { palette } = useTheme();
  return (
    <Card style={styles.section}>
      <View style={styles.sectionHead}>
        <AppIcon name={icon} size={18} color={palette.ink} />
        <Text style={[styles.sectionTitle, { color: palette.ink }]}>{title}</Text>
      </View>
      {children}
    </Card>
  );
}

function LinkRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.linkRow, { borderColor: palette.hairline, opacity: pressed ? 0.8 : 1 }]}
      accessibilityRole="link"
    >
      <AppIcon name={icon} size={18} color={palette.ink} />
      <Text style={[styles.linkRowText, { color: palette.ink }]}>{label}</Text>
      <AppIcon name="chevronRight" size={18} color={palette.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700' },
  section: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20 },
  help: { fontSize: 12.5, lineHeight: 18 },
  error: { fontSize: 13, fontWeight: '600' },
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 15 },
  row: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  link: { fontSize: 13, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '700' },
  chipSub: { fontSize: 11 },
  rateHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  rateValue: { fontSize: 14, fontWeight: '700' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderBottomWidth: 1 },
  linkRowText: { flex: 1, fontSize: 15, fontWeight: '600' },
});
