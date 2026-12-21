import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { GoalTrack, StreakCore, WeekStrip } from '@/components/streak';
import { BackRow, Rise } from '@/components/tools-ui';
import { Glass, P, Screen } from '@/components/ui';
import { streakInfo, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function Streak() {
  const { state } = useStore();
  const st = streakInfo(state);
  const toGo = st.goal - st.count;
  const headline = st.litToday
    ? 'Lit for today'
    : st.restoring ? 'Grace is holding your streak' : st.count ? 'Keep it alive today' : 'Light your first day';
  const sub = st.litToday
    ? 'You showed up today. Come back tomorrow to keep it burning.'
    : st.restoring
      ? 'You missed yesterday. Do any step today and grace restores it.'
      : 'Any lesson step, verse, prayer or reading lights today.';

  return (
    <Screen glow="rgba(198,255,58,0.16)" light={1}>
      <BackRow title="Streak" onBack={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
      <Rise style={{ alignItems: 'center', marginTop: 4 }}><StreakCore st={st} /></Rise>
      <Rise delay={120} style={{ alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 22 }}>
        <Text style={{ fontFamily: F.displayHeavy, color: st.restoring ? C.gold : C.ink, fontSize: 22, textAlign: 'center' }}>{headline}</Text>
        <P muted style={{ textAlign: 'center', fontSize: 15, maxWidth: 340 }}>{sub}</P>
      </Rise>

      <Rise delay={220}>
        <Glass style={{ gap: 14 }}>
          <WeekStrip st={st} />
          <View style={{ height: 1, backgroundColor: C.line }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, transform: [{ rotate: '45deg' }], backgroundColor: C.gold }} />
            <Text style={{ flex: 1, fontFamily: F.body, color: C.mute, fontSize: 13, lineHeight: 19 }}>
              Miss a day and grace restores it, no reset. <Text style={{ color: C.gold, fontFamily: F.bodyBold }}>{st.restoresLeft} {st.restoresLeft === 1 ? 'restore' : 'restores'} ready.</Text> You earn one more each week.
            </Text>
          </View>
        </Glass>
      </Rise>

      <Rise delay={320} style={{ marginTop: 14 }}>
        <Glass style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: F.bodyBold, color: C.cyan, fontSize: 12, letterSpacing: 1.6 }}>NEXT MARK</Text>
            <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>{toGo} {toGo === 1 ? 'day' : 'days'} to {st.goal}</Text>
          </View>
          <GoalTrack st={st} />
        </Glass>
      </Rise>
    </Screen>
  );
}
