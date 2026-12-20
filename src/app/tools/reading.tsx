import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { BackRow, Bar, Rise } from '@/components/tools-ui';
import { Button, Glass, H1, P, Screen } from '@/components/ui';
import { STAGE_BY_ID } from '@/content';
import { PLANS, PLAN_BY_ID } from '@/content/tools';
import { tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';
import { daysRead, nextDay, planFor } from '@/lib/tools';

export default function Reading() {
  const { state } = useStore();
  const params = useLocalSearchParams<{ plan?: string }>();
  const mine = planFor(state);
  const [planId, setPlanId] = useState(params.plan && PLAN_BY_ID[params.plan] ? params.plan : mine.id);
  const plan = PLAN_BY_ID[planId];
  const look = STAGE_LOOK[plan.stage];
  const done = new Set(daysRead(state, plan.id));
  const nd = nextDay(state, plan);
  const finished = done.size >= plan.days.length;
  const open = (day: number) => { tap(); router.push({ pathname: '/tools/read', params: { plan: plan.id, day: String(day) } }); };

  return (
    <Screen glow={look.glow} glow2={`rgba(${look.rgb},0.06)`}>
      <BackRow title="Bible reading" color={look.color} />
      <H1 style={{ marginBottom: 4 }}>One chapter a day</H1>
      <P muted style={{ marginBottom: 14 }}>Each stage has its own plan. Yours is {mine.title}.</P>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginBottom: 16 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {PLANS.map((p) => {
          const lk = STAGE_LOOK[p.stage];
          const on = p.id === planId;
          return (
            <Pressable key={p.id} onPress={() => { tap(); setPlanId(p.id); }}
              style={{ borderRadius: 999, borderWidth: 1, borderColor: on ? lk.color : C.line, backgroundColor: on ? `rgba(${lk.rgb},0.14)` : C.glass, paddingVertical: 8, paddingHorizontal: 14 }}>
              <Text style={{ fontFamily: F.bodyBold, color: on ? lk.color : C.mute, fontSize: 13 }}>{lk.world} · {p.title}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Rise key={plan.id}>
        <Glass accent={`rgba(${look.rgb},0.45)`} style={{ gap: 12 }}>
          <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' }}>{STAGE_BY_ID[plan.stage].land} · {plan.days.length} days</Text>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 28, lineHeight: 34 }}>{plan.title}</Text>
          <P muted style={{ fontSize: 15 }}>{plan.why}</P>
          <Bar value={done.size / plan.days.length} color={look.color} />
          <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>{done.size} of {plan.days.length} days read</Text>
          <Button title={finished ? 'Plan complete 🎉 Read again' : `Day ${nd + 1}: read ${plan.days[nd].ref}`} onPress={() => open(finished ? 0 : nd)} />
        </Glass>
      </Rise>

      <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 24, marginBottom: 10 }}>Every day</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {plan.days.map((d, k) => {
          const isDone = done.has(k);
          const isNext = k === nd && !finished;
          return (
            <Pressable key={d.ref} onPress={() => open(k)} accessibilityLabel={`Day ${k + 1}, ${d.ref}${isDone ? ', read' : ''}`}
              style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
                borderColor: isDone || isNext ? look.color : C.line, backgroundColor: isDone ? look.color : isNext ? `rgba(${look.rgb},0.16)` : C.glass }}>
              <Text style={{ fontFamily: F.bodyBold, color: isDone ? C.bg : isNext ? look.color : C.mute, fontSize: 14 }}>{isDone ? '✓' : k + 1}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
