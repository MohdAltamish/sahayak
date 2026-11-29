import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../store/firebaseAuth';
import { useVoiceLang } from '../store/language';
import { useSyncState } from '../store/syncQueue';
import { useTheme } from '../theme/tokens';
import { ALL_VOICE_LANGS, type VoiceLang } from '../voice/langs';
import { AppIcon } from './AppIcon';
import { AuthSheet } from './AuthSheet';
import { InAppAlertBanner } from './InAppAlertBanner';
import { BottomModal, getInitials, StatusPill } from './ui';

export function AppHeader({ title = 'Sahayak', showBack = false }: { title?: string; showBack?: boolean }) {
  const { palette, resolved, toggle } = useTheme();
  const { voiceLang, setVoiceLang } = useVoiceLang();
  const sync = useSyncState();
  const auth = useAuth();

  const [langOpen, setLangOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const activeMeta = ALL_VOICE_LANGS.find((l) => l.code === voiceLang) ?? ALL_VOICE_LANGS[0];
  const syncKind =
    sync.kind === 'synced' ? 'synced' : sync.kind === 'offline' ? 'offline' : 'waiting';

  return (
    <>
      <View
        style={[
          styles.header,
          { backgroundColor: palette.alabaster, borderBottomColor: palette.hairline },
        ]}
      >
        {/* Left: Back button or Auth/Profile pill */}
        <View style={styles.sideLeft}>
          {showBack ? (
            <Pressable
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: palette.container }]}
              accessibilityLabel="Go back"
            >
              <AppIcon name="chevronLeft" size={18} color={palette.ink} />
              <Text style={[styles.backText, { color: palette.ink }]}>Back</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setAuthOpen(true)}
              style={[
                styles.authPill,
                { backgroundColor: palette.container, borderColor: palette.hairline },
              ]}
              accessibilityLabel="Account"
            >
              <View style={[styles.avatarCircle, { backgroundColor: palette.ink }]}>
                {auth.status === 'signed_in' && auth.user ? (
                  <Text style={[styles.avatarInitials, { color: palette.alabaster }]}>
                    {getInitials(auth.user.displayName)}
                  </Text>
                ) : (
                  <AppIcon name="user" size={13} color={palette.alabaster} />
                )}
              </View>
              <Text style={[styles.authText, { color: palette.ink }]} numberOfLines={1}>
                {auth.status === 'signed_in' && auth.user
                  ? auth.user.displayName.split(/\s+/)[0]
                  : 'Sign in'}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Centre: Brand logo + title */}
        <View style={styles.brandWrap}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.brandLogo}
            accessibilityIgnoresInvertColors
          />
          <Text style={[styles.brand, { color: palette.ink }]} numberOfLines={1}>
            {title}
          </Text>
        </View>

        {/* Right: Sync · Lang · Theme */}
        <View style={styles.sideRight}>
          <Pressable onPress={() => router.push('/(tabs)/visits')} accessibilityLabel="Sync status">
            <StatusPill kind={syncKind} label={sync.label} />
          </Pressable>

          <Pressable
            onPress={() => setLangOpen(true)}
            style={[styles.langBtn, { backgroundColor: palette.sand }]}
            accessibilityLabel={`Language ${activeMeta.label}`}
          >
            <Text style={[styles.langText, { color: palette.ink }]}>{activeMeta.native}</Text>
            <AppIcon name="chevronDown" size={13} color={palette.ink} />
          </Pressable>

          <Pressable
            onPress={toggle}
            style={[
              styles.themeBtn,
              { backgroundColor: palette.container, borderColor: palette.hairline },
            ]}
            accessibilityLabel="Toggle theme"
          >
            <AppIcon name={resolved === 'dark' ? 'sun' : 'moon'} size={16} color={palette.ink} />
          </Pressable>
        </View>
      </View>

      {!showBack ? <InAppAlertBanner /> : null}

      <AuthSheet visible={authOpen} onClose={() => setAuthOpen(false)} />

      <BottomModal visible={langOpen} title="Voice language" onClose={() => setLangOpen(false)}>
        <View style={styles.langList}>
          {ALL_VOICE_LANGS.map((l) => {
            const active = l.code === voiceLang;
            return (
              <Pressable
                key={l.code}
                onPress={() => {
                  setVoiceLang(l.code as VoiceLang);
                  setLangOpen(false);
                }}
                style={[
                  styles.langRow,
                  {
                    backgroundColor: active ? palette.sand : palette.field,
                    borderColor: active ? palette.ink : palette.hairline,
                    borderWidth: active ? 1.5 : 1,
                  },
                ]}
              >
                <View>
                  <Text style={[styles.langNative, { color: palette.ink }]}>{l.native}</Text>
                  <Text style={[styles.langEnglish, { color: palette.muted }]}>{l.label}</Text>
                </View>
                {active ? <AppIcon name="check" size={18} color={palette.ink} /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomModal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 54,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    gap: 8,
  },
  sideLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideRight: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  brandLogo: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  brand: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  authPill: {
    height: 36,
    paddingLeft: 4,
    paddingRight: 10,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 120,
  },
  avatarCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 10,
    fontWeight: '700',
  },
  authText: {
    fontSize: 12,
    fontWeight: '600',
  },
  backBtn: {
    height: 36,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
  },
  langBtn: {
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  langText: {
    fontSize: 12,
    fontWeight: '600',
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langList: {
    gap: 10,
  },
  langRow: {
    minHeight: 54,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langNative: {
    fontSize: 16,
    fontWeight: '700',
  },
  langEnglish: {
    fontSize: 13,
  },
});
