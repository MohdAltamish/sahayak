import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import Svg, { Path } from 'react-native-svg';
import {
  getGoogleClientIds,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogleIdToken,
  signOutAccount,
  signUpWithEmail,
  useAuth,
} from '../store/firebaseAuth';
import { useTheme } from '../theme/tokens';
import { BottomModal, Button, Card, Initials, Notice } from './ui';

WebBrowser.maybeCompleteAuthSession();

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.73-2.47 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.03 14.01a7.21 7.21 0 0 1 0-4.02V6.85H1.03a11.99 11.99 0 0 0 0 10.3l4-3.14Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.85c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.85l4 3.14c.98-2.95 3.73-5.14 6.97-5.14Z"
      />
    </Svg>
  );
}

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

  const googleClients = getGoogleClientIds();
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: googleClients.webClientId || 'unconfigured-web-client-id',
    androidClientId: googleClients.androidClientId,
    iosClientId: googleClients.iosClientId,
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success') {
      const idToken = response.params?.id_token;
      if (!idToken) {
        setErrorMsg('Google sign-in did not return an ID token.');
        return;
      }
      setBusy(true);
      setErrorMsg(null);
      void signInWithGoogleIdToken(idToken)
        .then(() => onClose())
        .catch((err: any) => setErrorMsg(String(err?.message || 'Google sign-in failed')))
        .finally(() => setBusy(false));
    } else if (response.type === 'error') {
      setErrorMsg(response.error?.message || 'Google sign-in failed.');
    }
  }, [response, onClose]);

  const handleGooglePress = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!googleClients.configured) {
      setInfoMsg(
        'Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in sahayak-expo/.env.local (from Firebase Console → Authentication → Google → Web SDK configuration) to enable Google sign-in, or use Email below.',
      );
      return;
    }
    if (!request) {
      setErrorMsg('Google sign-in is initializing. Please try again in a moment.');
      return;
    }
    await promptAsync();
  };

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
                  Signed in via {auth.user.provider === 'google' ? 'Google' : 'Email'}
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

          <Pressable
            disabled={!auth.configured || busy}
            onPress={() => void handleGooglePress()}
            style={({ pressed }) => [
              styles.googleBtn,
              {
                backgroundColor: palette.field,
                borderColor: palette.ink,
                opacity: !auth.configured || busy ? 0.5 : pressed ? 0.85 : 1,
              },
            ]}
          >
            <GoogleMark />
            <Text style={[styles.googleText, { color: palette.ink }]}>
              Continue with Google
            </Text>
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: palette.hairline }]} />
            <Text style={[styles.dividerText, { color: palette.muted }]}>or use email</Text>
            <View style={[styles.dividerLine, { backgroundColor: palette.hairline }]} />
          </View>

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
  googleBtn: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: {
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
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
