import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { TabIcon } from '@/components/tab-icon';
import { tap } from '@/lib/feel';
import { currentLesson, useStore } from '@/lib/store';
import { C, F, MAX_W, STAGE_LOOK } from '@/lib/theme';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const LABELS: Record<string, string> = { today: 'Today', journey: 'Journey', community: 'Community', me: 'Me' };

function NeonTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { state: app } = useStore();
  const accent = STAGE_LOOK[currentLesson(app).stage].color;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(insets.bottom, 10), paddingHorizontal: 14 }} pointerEvents="box-none">
      <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', flexDirection: 'row', backgroundColor: 'rgba(4,10,18,0.92)', borderColor: C.line, borderWidth: 1, borderRadius: 26, paddingVertical: 8 }}>
        {state.routes.map((r, i) => {
          const on = i === state.index;
          const color = on ? (r.name === 'community' ? C.magenta : r.name === 'journey' ? accent : C.cyan) : C.mute;
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }}
              onPress={() => { tap(); navigateToTab(r.key); }}
              style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 }}>
              <View style={on && Platform.OS !== 'web' ? { shadowColor: color, shadowOpacity: 0.9, shadowRadius: 10 } : undefined}>
                <TabIcon name={r.name} color={color} />
              </View>
              <Text style={{ fontFamily: on ? F.bodyBold : F.bodySemi, fontSize: 11, color }}>{LABELS[r.name] ?? r.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { state } = useStore();
  if (!state.onboarded) return <Redirect href="/" />;
  return (
    <Tabs tabBar={(p) => <NeonTabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="today" />
      <Tabs.Screen name="journey" />
      <Tabs.Screen name="community" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
