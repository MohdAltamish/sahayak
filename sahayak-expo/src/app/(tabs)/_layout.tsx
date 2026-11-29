import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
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

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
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
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 44,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
