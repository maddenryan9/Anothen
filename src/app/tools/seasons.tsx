import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Countdown, DayBar, SeasonOrb } from '@/components/seasons-ui';
import { BackRow, Rise } from '@/components/tools-ui';
import { Eyebrow, H1, P, Screen } from '@/components/ui';
import { featured, shortDate, year, type Run } from '@/content/seasons';
import { tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

const open = (id: string) => { tap(); router.push({ pathname: '/tools/season/[id]', params: { id } }); };

// The year of set-apart seasons: the one running (or next) on top, then the rest in order.
export default function Seasons() {
  const { state } = useStore();
  const top = featured();
  const rest = year().filter((r) => r.key !== top.key);
  const c = top.season.color;
  const prog = state.tools.seasons[top.key];

  return (
    <Screen glow={`rgba(${top.season.rgb},0.16)`} glow2="rgba(198,255,58,0.05)">
      <BackRow title="Seasons" color={c} />
      <H1 style={{ marginBottom: 4 }}>Set apart</H1>
      <P muted style={{ marginBottom: 16 }}>Ten seasons a year. Everyone starts on the same day.</P>

      <Rise>
        <Pressable onPress={() => open(top.season.id)} accessibilityRole="button" accessibilityLabel={top.season.title}>
          {({ pressed }) => (
            <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: c, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
              <LinearGradient colors={[`rgba(${top.season.rgb},0.24)`, 'rgba(5,11,20,0.85)', 'rgba(1,2,6,0.95)']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={{ padding: 20, gap: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Eyebrow color={c}>{top.status === 'live' ? 'Live now' : `Next · ${shortDate(top.start)}`}</Eyebrow>
                    <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 26, lineHeight: 31 }}>{top.season.title}</Text>
                    <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14 }}>{top.season.promise}</Text>
                  </View>
                  <SeasonOrb color={c} size={78} />
                </View>
                {top.status === 'live' ? (
                  <View style={{ gap: 8 }}>
                    <DayBar length={top.season.length} done={prog?.done ?? []} today={top.today} color={c} />
                    <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 13 }}>Day {top.today} of {top.season.length} →</Text>
                  </View>
                ) : <Countdown to={top.start} color={c} />}
              </LinearGradient>
            </View>
          )}
        </Pressable>
      </Rise>

      <View style={{ marginTop: 26, marginBottom: 10 }}><Eyebrow color={C.mute}>The year</Eyebrow></View>
      <View style={{ gap: 8 }}>
        {rest.map((r, i) => <Rise key={r.key} delay={60 + i * 40}><Row r={r} /></Rise>)}
      </View>
      <View style={{ height: 30 }} />
    </Screen>
  );
}

function Row({ r }: { r: Run }) {
  return (
    <Pressable onPress={() => open(r.season.id)} accessibilityRole="button" accessibilityLabel={r.season.title}>
      {({ pressed }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.glass2 : C.glass }}>
          <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: r.season.color, shadowColor: r.season.color, shadowOpacity: 0.9, shadowRadius: 6 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{r.season.title}</Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>{shortDate(r.start)} – {shortDate(r.end)} · {r.season.length} days</Text>
          </View>
          <Text style={{ fontFamily: F.bodyBold, color: r.status === 'live' ? r.season.color : C.faint, fontSize: 12 }}>
            {r.status === 'live' ? 'LIVE' : `${r.daysAway}d`}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
