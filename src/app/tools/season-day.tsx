import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { LessonVideo } from '@/components/lesson-video';
import { BackRow, Burst, Rise } from '@/components/tools-ui';
import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { dateOfDay, longDate, runFor, seasonById } from '@/content/seasons';
import { success } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

// One day of a season: video, reading, a short word, a prayer and one step.
// The video slot plays once a Stream id is set in videos.ts under "<season>-<day>", e.g. "fire-1".
export default function SeasonDay() {
  const { id, n: nStr, preview } = useLocalSearchParams<{ id: string; n: string; preview?: string }>();
  const { state, updateTools } = useStore();
  const [fire, setFire] = useState(0);
  const season = seasonById(id);
  const run = runFor(id);
  const n = Number(nStr);
  const day = season?.days.find((d) => d.n === n);
  const open = !!run && (!!preview || (run.status !== 'soon' && (run.status === 'done' || n <= run.today)));
  if (!season || !run || !day || !open) {
    return (
      <Screen>
        <BackRow title="Seasons" />
        <P muted>{run && season && day ? `Day ${n} opens ${longDate(dateOfDay(run, n))}.` : 'This day isn’t here yet.'}</P>
      </Screen>
    );
  }
  const c = season.color;
  const done = state.tools.seasons[run.key]?.done.includes(n);

  const finish = () => {
    success(); setFire((f) => f + 1);
    updateTools((t) => {
      const p = t.seasons[run.key] ?? { done: [] };
      p.joined ??= new Date().toISOString();
      if (!p.done.includes(n)) p.done = [...p.done, n].sort((a, b) => a - b);
      t.seasons[run.key] = p;
    });
    setTimeout(() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/tools/season/[id]', params: { id: season.id } })), 900);
  };

  return (
    <Screen glow={`rgba(${season.rgb},0.16)`} glow2="rgba(198,255,58,0.04)">
      <BackRow title={`${season.title} · Day ${n}`} color={c} />
      <Rise>
        <H1 style={{ marginBottom: 2 }}>{day.title}</H1>
        <P muted style={{ marginBottom: 16 }}>{longDate(dateOfDay(run, n))}</P>
      </Rise>

      <Rise delay={80}><LessonVideo lessonId={`${season.id}-${n}`} hook={day.title} color={c} maxHeight={440} /></Rise>

      <Rise delay={140} style={{ marginTop: 20, gap: 14 }}>
        <Glass style={{ gap: 8, borderLeftWidth: 3, borderLeftColor: c }}>
          <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 12, letterSpacing: 1.4 }}>READ · {day.reading.ref.toUpperCase()}</Text>
          <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 17, lineHeight: 28 }}>{day.reading.text}</Text>
        </Glass>

        <View style={{ gap: 6 }}>
          <Eyebrow color={c}>The word</Eyebrow>
          <P style={{ lineHeight: 26 }}>{day.word}</P>
        </View>

        <Glass style={{ gap: 6 }}>
          <Eyebrow color={c}>Pray</Eyebrow>
          <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 16, lineHeight: 26 }}>{day.prayer}</Text>
        </Glass>

        <Glass accent={c} style={{ gap: 6 }}>
          <Eyebrow color={c}>Today</Eyebrow>
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17, lineHeight: 24 }}>{day.step}</Text>
        </Glass>
      </Rise>

      <View style={{ marginTop: 22 }}>
        {done ? (
          <Glass accent={c} style={{ alignItems: 'center', paddingVertical: 14 }}>
            <Text style={{ fontFamily: F.display, color: c, fontSize: 15 }}>Day {n} done ✓</Text>
          </Glass>
        ) : <Button title={`Amen. Day ${n} done`} onPress={finish} />}
        <Burst fire={fire} color={c} size={260} count={18} />
      </View>
      <View style={{ height: 30 }} />
    </Screen>
  );
}
