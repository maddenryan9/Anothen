import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { BackRow, Burst, Rise } from '@/components/tools-ui';
import { Button, Screen } from '@/components/ui';
import { TRANSLATION } from '@/content';
import { PLAN_BY_ID, PLANS } from '@/content/tools';
import { success } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';
import { daysRead } from '@/lib/tools';

// One chapter of a reading plan, written out in full.
export default function Read() {
  const p = useLocalSearchParams<{ plan?: string; day?: string }>();
  const plan = PLAN_BY_ID[p.plan ?? ''] ?? PLANS[0];
  const day = Math.max(0, Math.min(plan.days.length - 1, Number(p.day) || 0));
  const ch = plan.days[day];
  const look = STAGE_LOOK[plan.stage];
  const { state, updateTools } = useStore();
  const read = daysRead(state, plan.id).includes(day);
  const [fire, setFire] = useState(0);
  const last = day >= plan.days.length - 1;

  const markRead = () => {
    success();
    setFire((f) => f + 1);
    updateTools((t) => {
      const cur = new Set(t.reading[plan.id] ?? []);
      cur.add(day);
      t.reading[plan.id] = [...cur].sort((a, b) => a - b);
    });
  };
  const goTo = (d: number) => router.replace({ pathname: '/tools/read', params: { plan: plan.id, day: String(d) } });

  return (
    <Screen glow={look.glow} glow2={`rgba(${look.rgb},0.05)`} light={0.2}>
      <BackRow title={`${plan.title} · Day ${day + 1} of ${plan.days.length}`} color={look.color} />
      <Rise key={ch.ref}>
        <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 34, lineHeight: 40, marginTop: 6, marginBottom: 18 }}>{ch.ref}</Text>
        <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 19, lineHeight: 33 }}>
          {ch.verses.map(([n, t]) => (
            <Text key={n}>
              <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 12 }}>{n} </Text>
              {t}{' '}
            </Text>
          ))}
        </Text>
        <Text style={{ fontFamily: F.body, color: C.faint, fontSize: 12, marginTop: 18 }}>{TRANSLATION.notice}</Text>
      </Rise>

      <View style={{ marginTop: 26, gap: 10 }}>
        <View>
          <Burst fire={fire} color={look.color} size={220} count={18} />
          {read ? (
            <View style={{ borderRadius: 999, borderWidth: 1, borderColor: look.color, paddingVertical: 15, alignItems: 'center', backgroundColor: `rgba(${look.rgb},0.12)` }}>
              <Text style={{ fontFamily: F.display, color: look.color, fontSize: 16 }}>✓ Read</Text>
            </View>
          ) : <Button title="I read it ✓" onPress={markRead} />}
        </View>
        {read && !last ? <Button kind="ghost" title={`Next: ${plan.days[day + 1].ref} →`} onPress={() => goTo(day + 1)} /> : null}
        {read && last ? <Button kind="gold" title="Plan complete 🎉" onPress={() => router.back()} /> : null}
      </View>
    </Screen>
  );
}
