import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useStore } from '@/lib/store';
import { C } from '@/lib/theme';

export default function Index() {
  const { state, synced } = useStore();
  if (!synced) return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.cyan} /></View>;
  if (!state.onboarded) return <Redirect href={state.name ? '/quiz' : '/welcome'} />;
  return <Redirect href="/today" />;
}
