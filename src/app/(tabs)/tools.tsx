import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MiniCountdown, SeasonOrb } from '@/components/seasons-ui';
import { BookIcon, CardsIcon, CrownIcon, HandsIcon, HeartIcon, Rise } from '@/components/tools-ui';
import { Eyebrow, Glass, H1, Screen } from '@/components/ui';
import { COMMUNITY_ON } from '@/lib/community';
import { tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { TOTAL_CHAPTERS } from '@/content/bible';
import { featured } from '@/content/seasons';
import { CALM } from '@/content/struggles';
import { DECLARATIONS } from '@/content/tools';
import { MASTERED, activePrayers, answeredPrayers, readSet, verseDeck } from '@/lib/tools';

export default function Tools() {
  const { state } = useStore();
  const g = state.tools.gospel;
  const praying = activePrayers(state).length;
  const answered = answeredPrayers(state).length;
  const deck = verseDeck(state);
  const mastered = deck.filter((d) => d.level >= MASTERED).length;
  const read = readSet(state).size;

  return (
    <Screen glow="rgba(198,255,58,0.14)" glow2="rgba(255,179,71,0.07)">
      <Rise><Eyebrow>Tools</Eyebrow></Rise>
      <Rise delay={80}><H1 style={{ marginTop: 6, marginBottom: 16 }}>Equipped to go</H1></Rise>

      <Rise delay={160}><SeasonHero /></Rise>

      <View style={{ gap: 12, marginTop: 14 }}>
        <Rise delay={240}>
          <ToolCard href="/tools/declarations" color="#ffd27a" title="Who I am in Christ" icon={<CrownIcon c="#ffd27a" />}
            line={`${DECLARATIONS.length} declarations to speak over your life`} />
        </Rise>
        <Rise delay={260}>
          <ToolCard href="/tools/struggles" color={CALM} title="I’m struggling with…" icon={<HeartIcon c={CALM} />}
            line="Scripture, a prayer and a next step for hard days" />
        </Rise>
        <Rise delay={280}>
          <ToolCard href="/tools/gospel" color={C.gold} title="Share the gospel" icon={<CrossIcon c={C.gold} />}
            line={`Seven swipes to show a friend who Jesus is${g.shown ? ` · shared ${g.shown}×` : ''}${g.yes ? ` · ${g.yes} said yes 🎉` : ''}`} />
        </Rise>
        <Rise delay={320}>
          <ToolCard href="/tools/prayer" color="#ffb347" title="Prayer list" icon={<HandsIcon c="#ffb347" />}
            line={praying ? `${praying} praying${answered ? ` · ${answered} answered 🙌` : ''}` : 'Keep the people on your heart in one place'} />
        </Rise>
        <Rise delay={400}>
          <ToolCard href="/tools/verses" color="#7df9ff" title="Verse memory" icon={<CardsIcon c="#7df9ff" />}
            line={`${mastered} of ${deck.length} verses mastered`} />
        </Rise>
        <Rise delay={480}>
          <ToolCard href="/tools/reading" color="#7dffa8" title="Bible reading plan" icon={<BookIcon c="#7dffa8" />}
            line={`All 66 books · ${read.toLocaleString()} of ${TOTAL_CHAPTERS.toLocaleString()} chapters`} />
        </Rise>
        {COMMUNITY_ON ? (
          <Rise delay={560}>
            <Pressable onPress={() => { tap(); router.push('/community'); }}>
              <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
                <Text style={{ fontSize: 20 }}>💬</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 15 }}>Community</Text>
                  <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>Stage rooms and the testimony wall</Text>
                </View>
                <Text style={{ color: C.magenta, fontFamily: F.bodyBold }}>→</Text>
              </Glass>
            </Pressable>
          </Rise>
        ) : null}
      </View>
    </Screen>
  );
}

// Seasons come first: the one running now, or a live countdown to the next.
function SeasonHero() {
  const { state } = useStore();
  const r = featured();
  const c = r.season.color;
  const live = r.status === 'live';
  const doneToday = state.tools.seasons[r.key]?.done.includes(r.today);
  return (
    <Pressable onPress={() => { tap(); router.push('/tools/seasons'); }} accessibilityRole="button" accessibilityLabel={`Seasons: ${r.season.title}`}>
      {({ pressed }) => (
        <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: c, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
          <LinearGradient colors={[`rgba(${r.season.rgb},0.26)`, 'rgba(5,11,20,0.7)', 'rgba(1,2,6,0.9)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Eyebrow color={c}>{live ? 'Seasons · live now' : 'Seasons · next up'}</Eyebrow>
              <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 25, lineHeight: 30 }}>{r.season.title}</Text>
              {live ? (
                <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 14, marginTop: 4 }}>
                  Day {r.today} of {r.season.length}{doneToday ? ' · done ✓' : ' · open today →'}
                </Text>
              ) : (
                <View style={{ marginTop: 4 }}>
                  <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 12 }}>Starts in</Text>
                  <MiniCountdown to={r.start} color={c} />
                </View>
              )}
            </View>
            <SeasonOrb color={c} size={88} />
          </LinearGradient>
        </View>
      )}
    </Pressable>
  );
}

function CrossIcon({ c, size = 26 }: { c: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 3v18M6 8.5h12" stroke={c} strokeWidth={2.2} strokeLinecap="round" fill="none" /></Svg>;
}

function ToolCard({ href, color, title, line, icon }: { href: Href; color: string; title: string; line: string; icon: ReactNode }) {
  return (
    <Pressable onPress={() => { tap(); router.push(href); }} accessibilityRole="button" accessibilityLabel={title}>
      {({ pressed }) => (
        <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 14, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color, backgroundColor: 'rgba(0,0,0,0.35)', shadowColor: color, shadowOpacity: 0.6, shadowRadius: 12 }}>
            {icon}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17 }}>{title}</Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13, lineHeight: 18 }}>{line}</Text>
          </View>
          <Text style={{ color, fontFamily: F.bodyBold, fontSize: 18 }}>→</Text>
        </Glass>
      )}
    </Pressable>
  );
}

