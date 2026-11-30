import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, Tabs, usePathname } from 'expo-router';
import { AppIcon, type IconName } from '../../components/AppIcon';
import { useTheme } from '../../theme/tokens';

function TabGlyph({
  icon,
  focused,
}: {
  icon: IconName;
  focused: boolean;
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.pill,
        focused ? { backgroundColor: palette.sand } : null,
      ]}
    >
      <AppIcon
        name={icon}
        size={19}
        color={focused ? palette.ink : palette.muted}
        strokeWidth={focused ? 2.2 : 1.75}
      />
    </View>
  );
}

export default function TabsLayout() {
  const { palette } = useTheme();
  const pathname = usePathname();
  const isAssist = pathname.includes('/assist');
  const isSpeak = pathname === '/' || pathname === '/index';

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: palette.ink,
          tabBarInactiveTintColor: palette.muted,
          tabBarStyle: {
            backgroundColor: palette.alabaster,
            borderTopColor: palette.hairline,
            borderTopWidth: 1,
            height: 66,
            paddingTop: 6,
            paddingBottom: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Speak',
            tabBarIcon: ({ focused }) => <TabGlyph icon="mic" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="visits"
          options={{
            title: 'Visits',
            tabBarIcon: ({ focused }) => <TabGlyph icon="list" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="assist"
          options={{
            title: 'Assist',
            tabBarIcon: ({ focused }) => <TabGlyph icon="message" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="people"
          options={{
            title: 'People',
            tabBarIcon: ({ focused }) => <TabGlyph icon="people" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ focused }) => <TabGlyph icon="settings" focused={focused} />,
          }}
        />
      </Tabs>

      <View style={styles.fabStack} pointerEvents="box-none">
        {!isAssist ? (
          <Pressable
            onPress={() => router.push('/(tabs)/assist')}
            accessibilityLabel="Open AI Assist Chatbot"
            style={({ pressed }) => [
              styles.fab,
              {
                backgroundColor: palette.lavender,
                borderColor: palette.hairline,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <AppIcon name="message" size={20} color={palette.ink} />
          </Pressable>
        ) : null}

        {!isSpeak && !isAssist ? (
          <Pressable
            onPress={() => router.push('/(tabs)')}
            accessibilityLabel="Quick Voice Record"
            style={({ pressed }) => [
              styles.fab,
              {
                backgroundColor: palette.ink,
                borderColor: palette.hairline,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <AppIcon name="mic" size={20} color={palette.alabaster} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  pill: {
    width: 44,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabStack: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    gap: 10,
    alignItems: 'center',
  },
  fab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
});
