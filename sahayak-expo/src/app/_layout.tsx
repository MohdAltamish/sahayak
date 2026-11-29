import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ensureInitialDemoVillage } from '../demo/demoVillage';
import { I18nProvider } from '../i18n';
import { ensureAuthInitialized } from '../store/firebaseAuth';
import { LanguageProvider } from '../store/language';
import { loadVoicePrefs } from '../store/preferences';
import { ThemeProvider, useTheme } from '../theme/tokens';

WebBrowser.maybeCompleteAuthSession();

function RootNavigator() {
  const { palette, resolved } = useTheme();

  useEffect(() => {
    void ensureInitialDemoVillage();
    void ensureAuthInitialized();
    void loadVoicePrefs();
  }, []);

  return (
    <>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.alabaster },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="person/[id]" />
        <Stack.Screen name="report" />
        <Stack.Screen name="supervisor" />
        <Stack.Screen name="record" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <I18nProvider>
          <LanguageProvider>
            <RootNavigator />
          </LanguageProvider>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
