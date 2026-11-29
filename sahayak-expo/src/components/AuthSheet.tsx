import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  sendPasswordReset,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  useAuth,
} from '../store/firebaseAuth';
import { useTheme } from '../theme/tokens';
import { BottomModal, Button, Card, Initials, Notice } from './ui';

export function AuthSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const auth = useAuth();
  const { palette } = useTheme();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Enter both email and password.');
      return;
    }
    setBusy(true);
    try {
      if (tab === 'signup') {
        await signUpWithEmail(email, password, name);
      } else {
        await signInWithEmail(email, password);
      }
      setPassword('');
      onClose();
    } catch (err: any) {
      setErrorMsg(String(err?.message || 'Sign-in failed'));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address first to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err: any) {
      setErrorMsg(String(err?.message || 'Could not send reset email'));
    } finally {
      setBusy(false);
    }
  };

  const title =
    auth.status === 'signed_in' && auth.user
      ? 'Account'
      : tab === 'signup'
        ? 'Create account'
        : 'Sign in to Sahayak';

  return (
    <BottomModal visible={visible} title={title} onClose={onClose}>
      {auth.status === 'signed_in' && auth.user ? (
        <View style={styles.stack}>
          <Card>
            <View style={styles.profileRow}>
              <Initials name={auth.user.displayName} />
              <View style={styles.profileMeta}>
                <Text style={[styles.profileName, { color: palette.ink }]}>
                  {auth.user.displayName}
                </Text>
                {auth.user.email ? (
                  <Text style={[styles.profileEmail, { color: palette.muted }]}>
                    {auth.user.email}
                  </Text>
                ) : null}
                <Text style={[styles.profileProvider, { color: palette.muted }]}>
                  Signed in via Firebase Email
                </Text>
              </View>
            </View>
          </Card>

          <Button
            variant="outline"
            disabled={busy}
            onPress={() => {
              setBusy(true);
              void signOutAccount().finally(() => {
                setBusy(false);
                onClose();
              });
            }}
          >
            Sign out
          </Button>
        </View>
      ) : (
        <View style={styles.stack}>
          {auth.status === 'loading' ? (
            <Notice tone="lavender" icon="info">
              Connecting to sign-in service…
            </Notice>
          ) : null}
          {auth.status === 'unconfigured' ? (
            <Notice tone="warn" icon="alert">
              {auth.error ||
                'Sign-in is not set up on this build. Add EXPO_PUBLIC_FIREBASE_* to .env.local or configure your Sahayak server.'}
            </Notice>
          ) : null}
          {errorMsg ? <Notice tone="warn" icon="alert">{errorMsg}</Notice> : null}
          {infoMsg ? <Notice tone="lavender" icon="info">{infoMsg}</Notice> : null}

          <View style={[styles.tabRow, { backgroundColor: palette.container }]}>
            {(['signin', 'signup'] as const).map((k) => {
              const active = tab === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    setTab(k);
                    setErrorMsg(null);
                  }}
                  style={[
                    styles.tabBtn,
                    active ? { backgroundColor: palette.sand } : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      { color: active ? palette.ink : palette.muted },
                    ]}
                  >
                    {k === 'signin' ? 'Sign in' : 'Create account'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'signup' ? (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.muted }]}>Your name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Sunita Devi"
                placeholderTextColor={palette.outline}
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.field,
                    borderColor: palette.outlineVariant,
                    color: palette.ink,
                  },
                ]}
              />
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: palette.muted }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="asha@example.com"
              placeholderTextColor={palette.outline}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                {
                  backgroundColor: palette.field,
                  borderColor: palette.outlineVariant,
                  color: palette.ink,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: palette.muted }]}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              placeholderTextColor={palette.outline}
              secureTextEntry
              style={[
                styles.input,
                {
                  backgroundColor: palette.field,
                  borderColor: palette.outlineVariant,
                  color: palette.ink,
                },
              ]}
            />
          </View>

          <Button
            variant="primary"
            disabled={!auth.configured || busy}
            onPress={() => void handleSubmit()}
          >
            {busy ? 'Please wait…' : tab === 'signup' ? 'Create account' : 'Sign in'}
          </Button>

          {tab === 'signin' ? (
            <Pressable
              disabled={!auth.configured || busy}
              onPress={() => void handleReset()}
              style={styles.resetBtn}
            >
              <Text style={[styles.resetText, { color: palette.muted }]}>
                Forgot password?
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </BottomModal>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 14,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
  },
  profileEmail: {
    fontSize: 13,
  },
  profileProvider: {
    fontSize: 12,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  resetBtn: {
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
