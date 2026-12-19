import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Eyebrow, H2, Screen } from '@/components/ui';
import { QUESTIONS } from '@/content/onboarding';
import { tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function Quiz() {
  const { state, update } = useStore();
  const [i, setI] = useState(0);
  const q = QUESTIONS[i];
  const v = state.answers[q.id];

  function pick(val: string) {
    tap();
    update((s) => { s.answers[q.id] = val; });
  }
  function next() {
    if (i < QUESTIONS.length - 1) setI(i + 1);
    else router.replace('/path');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ marginTop: 32, gap: 18 }}>
        <Eyebrow>Step 2 of 3 · Question {i + 1} of {QUESTIONS.length}</Eyebrow>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {QUESTIONS.map((_, k) => (
            <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? C.cyan : C.line }} />
          ))}
        </View>
        <H2 style={{ fontSize: 26, lineHeight: 32 }}>{q.q}</H2>
        <View style={{ gap: 10 }}>
          {q.options.map((o) => {
            const on = v === o.v;
            return (
              <Pressable key={o.v} onPress={() => pick(o.v)}
                style={{ borderWidth: 1, borderColor: on ? C.cyan : C.line, backgroundColor: on ? 'rgba(198,255,58,0.10)' : C.glass, borderRadius: 18, padding: 16 }}>
                <Text style={{ fontFamily: F.bodySemi, fontSize: 16, color: C.ink }}>{o.label}</Text>
                {o.hint ? <Text style={{ fontFamily: F.body, fontSize: 13, color: C.mute, marginTop: 2 }}>{o.hint}</Text> : null}
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          {i > 0 ? <Button kind="ghost" title="Back" onPress={() => setI(i - 1)} style={{ flex: 1 }} /> : null}
          <Button title={i === QUESTIONS.length - 1 ? 'See my path' : 'Next'} disabled={!v} onPress={next} style={{ flex: 2 }} />
        </View>
      </View>
    </Screen>
  );
}
