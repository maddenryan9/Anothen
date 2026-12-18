import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { STAGES, cap } from '@/content';
import { pathNotes, stageWeeks } from '@/content/onboarding';
import { useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';

export default function Path() {
  const { state, update } = useStore();
  const weeks = stageWeeks(state.answers.pace);
  const toEstablished = weeks.slice(0, 3).reduce((a, b) => a + b, 0);
  const d = new Date();
  d.setDate(d.getDate() + toEstablished * 7);
  const arrive = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ marginTop: 32, gap: 16 }}>
        <Eyebrow>Step 3 of 3 · Your path</Eyebrow>
        <H1>{state.name ? `${state.name}, here’s your path.` : 'Here’s your path.'}</H1>
        <P muted>At your pace you could reach Established around <Text style={{ color: C.gold, fontFamily: F.bodyBold }}>{arrive}</Text>.</P>
        {STAGES.map((st, i) => {
          const look = STAGE_LOOK[st.id];
          return (
            <Glass key={st.id} accent={`rgba(${look.rgb},0.4)`} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: F.display, color: look.color, fontSize: 17 }}>{st.land} · {st.name}</Text>
                <Text style={{ fontFamily: F.bodySemi, color: C.mute }}>{i < 3 ? `~${weeks[i]} weeks` : 'Ongoing'}</Text>
              </View>
              <P muted style={{ fontSize: 14 }}>{cap(st.goal)}</P>
            </Glass>
          );
        })}
        {pathNotes(state.answers).map((n) => (
          <P key={n} style={{ fontSize: 15 }}>• {n}</P>
        ))}
        <Button title="Enter the Garden" style={{ marginTop: 8 }} onPress={() => { update((s) => { s.onboarded = true; }); router.replace('/today'); }} />
      </View>
    </Screen>
  );
}
