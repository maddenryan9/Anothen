import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Countdown, DayBar, SeasonOrb } from '@/components/seasons-ui';
import { BackRow, Burst, Rise } from '@/components/tools-ui';
import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { FASTS, FAST_NOTE, dateOfDay, longDate, runFor, seasonById, shortDate } from '@/content/seasons';
import { success, tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function SeasonScreen() {
  const { id, preview } = useLocalSearchParams<{ id: string; preview?: string }>();
  const { state, updateTools } = useStore();
  const [fire, setFire] = useState(0);
  const [fastOpen, setFastOpen] = useState(false);
  const season = seasonById(id);
  const run = runFor(id);
  if (!season || !run) {
    return <Screen><BackRow title="Seasons" /><P muted>This season wasn’t found.</P></Screen>;
  }
  const c = season.color;
  const prog = state.tools.seasons[run.key];
  const done = new Set(prog?.done ?? []);
  const joined = !!prog?.joined;
  // Days open on their date. ?preview=1 opens them all (for checking content).
  const unlocked = (n: number) => !!preview || (run.status !== 'soon' && n <= (run.status === 'done' ? season.length : run.today));

  const join = () => {
    success(); setFire((f) => f + 1);
    updateTools((t) => { t.seasons[run.key] = { done: t.seasons[run.key]?.done ?? [], joined: new Date().toISOString() }; });
  };
  const openDay = (n: number) => { tap(); router.push({ pathname: '/tools/season-day', params: { id: season.id, n: String(n), ...(preview ? { preview } : {}) } }); };

  return (
    <Screen glow={`rgba(${season.rgb},0.18)`} glow2="rgba(198,255,58,0.05)">
      <BackRow title="Seasons" color={c} onBack={() => (router.canGoBack() ? router.back() : router.replace('/tools/seasons'))} />

      <Rise>
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <SeasonOrb color={c} size={110} />
          <Eyebrow color={c}>{season.when} · {season.length} days</Eyebrow>
          <H1 style={{ textAlign: 'center', marginTop: 6, textShadowColor: c, textShadowRadius: 18 }}>{season.title}</H1>
          <P muted style={{ textAlign: 'center', marginTop: 4 }}>{shortDate(run.start)} – {shortDate(run.end)}, {run.year}</P>
        </View>
      </Rise>

      <Rise delay={120} style={{ marginTop: 20, gap: 12 }}>
        {run.status === 'soon' ? (
          <>
            <Countdown to={run.start} color={c} />
            <View>
              {joined ? (
                <Glass accent={c} style={{ alignItems: 'center', paddingVertical: 14 }}>
                  <Text style={{ fontFamily: F.display, color: c, fontSize: 15 }}>You’re in. Day 1 opens {longDate(run.start)}.</Text>
                </Glass>
              ) : <Button title="Join this season" onPress={join} />}
              <Burst fire={fire} color={c} size={240} />
            </View>
          </>
        ) : (
          <Glass accent={c} style={{ gap: 10 }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>
              {run.status === 'live' ? `Day ${run.today} of ${season.length}` : 'Finished'} · {done.size} done
            </Text>
            <DayBar length={season.length} done={[...done]} today={run.status === 'live' ? run.today : 0} color={c} />
            {run.status === 'live' && season.days.length > 0 && !done.has(run.today) ? (
              <Button title={`Open day ${run.today}`} onPress={() => { if (!joined) join(); openDay(run.today); }} style={{ marginTop: 4 }} />
            ) : null}
          </Glass>
        )}
      </Rise>

      <Rise delay={200} style={{ marginTop: 18 }}>
        <View style={{ borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
          <LinearGradient colors={[`rgba(${season.rgb},0.12)`, 'rgba(0,0,0,0.3)']} style={{ padding: 18, gap: 8 }}>
            <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 17, lineHeight: 27 }}>“{season.verse.text}”</Text>
            <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 12, letterSpacing: 1.4 }}>{season.verse.ref.toUpperCase()} · BSB</Text>
          </LinearGradient>
        </View>
        <P muted style={{ marginTop: 14 }}>{season.about}</P>
      </Rise>

      {season.id === 'fire' ? (
        <Rise delay={260} style={{ marginTop: 16 }}>
          <Pressable onPress={() => { tap(); setFastOpen((o) => !o); }} accessibilityRole="button" accessibilityState={{ expanded: fastOpen }}>
            <Glass style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontFamily: F.display, color: C.ink, fontSize: 16 }}>Choose your fast</Text>
                <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 18 }}>{fastOpen ? '–' : '+'}</Text>
              </View>
              {fastOpen ? (
                <View style={{ gap: 12 }}>
                  {FASTS.map((f) => (
                    <View key={f.name} style={{ gap: 2, borderLeftWidth: 2, borderLeftColor: c, paddingLeft: 12 }}>
                      <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 15 }}>{f.name}</Text>
                      <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14, lineHeight: 20 }}>{f.how}</Text>
                      <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 11, letterSpacing: 1.2, marginTop: 2 }}>{f.verse.ref.toUpperCase()}</Text>
                    </View>
                  ))}
                  <Text style={{ fontFamily: F.body, color: C.faint, fontSize: 13, lineHeight: 19 }}>{FAST_NOTE}</Text>
                </View>
              ) : null}
            </Glass>
          </Pressable>
        </Rise>
      ) : null}

      <View style={{ marginTop: 24, marginBottom: 10 }}><Eyebrow color={C.mute}>Day by day</Eyebrow></View>
      {season.days.length ? (
        <View style={{ gap: 8 }}>
          {season.days.map((d) => {
            const on = unlocked(d.n), isDone = done.has(d.n);
            return (
              <Pressable key={d.n} disabled={!on} onPress={() => openDay(d.n)} accessibilityRole="button" accessibilityLabel={`Day ${d.n}: ${on ? d.title : 'locked'}`}>
                {({ pressed }) => (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: isDone ? c : C.line, backgroundColor: pressed ? C.glass2 : C.glass, opacity: on ? 1 : 0.5 }}>
                    <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: isDone ? c : C.line, backgroundColor: isDone ? c : 'transparent' }}>
                      <Text style={{ fontFamily: F.displayHeavy, color: isDone ? C.bg : C.ink, fontSize: 13 }}>{isDone ? '✓' : d.n}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 15 }}>{on ? d.title : `Day ${d.n}`}</Text>
                      <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 12 }}>{on ? d.reading.ref : `Opens ${shortDate(dateOfDay(run, d.n))}`}</Text>
                    </View>
                    <Text style={{ color: on ? c : C.faint, fontFamily: F.bodyBold }}>{on ? '→' : '🔒'}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Glass><P muted>The daily readings and videos for this season will be here before it starts.</P></Glass>
      )}
      <View style={{ height: 30 }} />
    </Screen>
  );
}
