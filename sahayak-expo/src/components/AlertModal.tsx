import React, { useEffect } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Result } from '../rules/engine';
import { buildAnmAlertSlip, buildAnmSmsUrl, buildAnmWhatsAppUrl } from '../safety/anmAlert';
import { speak, stopSpeaking } from '../speech/SpeechOutput';
import { useTheme } from '../theme/tokens';
import { toUiLang, type VoiceLang } from '../voice/langs';
import { SPOKEN_LINES } from '../voice/lines';
import { AppIcon } from './AppIcon';

export function AlertModal({
  visible,
  result,
  lang,
  patientName,
  bp,
  symptomsSummary,
  phone,
  onClose,
}: {
  visible: boolean;
  result: Result | null;
  lang: VoiceLang;
  patientName: string;
  bp?: string;
  symptomsSummary?: string;
  phone?: string;
  onClose: () => void;
}) {
  const { palette } = useTheme();
  const uiLang = toUiLang(lang);
  const redTriggers = (result?.triggers ?? []).filter((t) => t.level === 'red');
  const displayName = patientName.trim() || 'Patient';
  const spokenWarning = SPOKEN_LINES[lang].danger;

  useEffect(() => {
    if (!visible) return;
    Vibration.vibrate([0, 220, 120, 220]);
    void speak(spokenWarning, lang);
    return () => {
      stopSpeaking();
    };
  }, [visible, spokenWarning, lang]);

  const slip = buildAnmAlertSlip({
    patientName: displayName,
    reasons: redTriggers.map((t) => t.label[uiLang] || t.label.en),
    symptomsSummary,
    bp,
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.danger }]}>
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <AppIcon name="alert" size={58} color={palette.white} strokeWidth={2.1} />
            <Text style={[styles.kicker, { color: palette.white }]}>DANGER SIGN FLAGGED</Text>
            <Text style={[styles.headline, { color: palette.white }]}>{spokenWarning}</Text>
            <Text style={[styles.sub, { color: 'rgba(255,255,255,0.9)' }]}>
              Send {displayName} to the nearest PHC / health centre today.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: palette.white }]}>
            {redTriggers.length > 0 ? (
              redTriggers.map((t) => (
                <View key={t.id} style={styles.triggerItem}>
                  <Text style={styles.triggerTitle}>• {t.label[uiLang] || t.label.en}</Text>
                  <Text style={styles.triggerReason}>{t.reason[uiLang] || t.reason.en}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.triggerTitle}>• Urgent PHC danger sign flagged</Text>
            )}
            {bp ? <Text style={styles.meta}>BP: {bp} mmHg</Text> : null}
            {symptomsSummary ? <Text style={styles.meta}>{symptomsSummary}</Text> : null}
            <Text style={styles.savedNote}>
              Saved offline and added to your Follow-ups &amp; In-App Alert queue.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={() => void Linking.openURL('tel:108')}
            style={[styles.primaryBtn, { backgroundColor: palette.white }]}
          >
            <AppIcon name="phone" size={20} color={palette.danger} />
            <Text style={[styles.primaryBtnText, { color: palette.danger }]}>Call 108 Ambulance</Text>
          </Pressable>

          <View style={styles.anmRow}>
            <Pressable
              onPress={() => void Linking.openURL(buildAnmWhatsAppUrl(slip, phone))}
              style={[styles.anmBtn, { borderColor: palette.white }]}
            >
              <Text style={[styles.anmText, { color: palette.white }]}>Alert ANM (WhatsApp)</Text>
            </Pressable>
            <Pressable
              onPress={() => void Linking.openURL(buildAnmSmsUrl(slip, phone))}
              style={[styles.anmBtn, { borderColor: palette.white }]}
            >
              <Text style={[styles.anmText, { color: palette.white }]}>Alert ANM (SMS)</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              stopSpeaking();
              onClose();
            }}
            style={styles.continueBtn}
          >
            <Text style={[styles.continueText, { color: palette.white }]}>Continue</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { padding: 20, gap: 18 },
  hero: { alignItems: 'center', gap: 10, paddingTop: 10 },
  kicker: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  headline: { fontSize: 24, fontWeight: '800', textAlign: 'center', lineHeight: 31 },
  sub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  card: { borderRadius: 18, padding: 16, gap: 10 },
  triggerItem: { gap: 2 },
  triggerTitle: { fontSize: 16, fontWeight: '800', color: '#1D1C1B' },
  triggerReason: { fontSize: 13, color: '#484645', lineHeight: 18 },
  meta: { fontSize: 13, color: '#1D1C1B', fontWeight: '600', paddingTop: 4 },
  savedNote: { fontSize: 12, color: '#484645', paddingTop: 6, fontStyle: 'italic' },
  footer: { padding: 20, paddingTop: 8, gap: 10 },
  primaryBtn: {
    minHeight: 56,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '800' },
  anmRow: { flexDirection: 'row', gap: 10 },
  anmBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  anmText: { fontSize: 13, fontWeight: '700' },
  continueBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  continueText: { fontSize: 15, fontWeight: '700', textDecorationLine: 'underline' },
});
