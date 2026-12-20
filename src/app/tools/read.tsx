import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { BackRow, Burst, Rise } from '@/components/tools-ui';
import { Button, P, Screen } from '@/components/ui';
import { TRANSLATION } from '@/content';
import { CHAPTERS, PHASES, chapterRef } from '@/content/bible';
import { useChapter } from '@/lib/bible';
import { success } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { markRead, readSet, readToday } from '@/lib/tools';

const GREEN = '#7dffa8';

// One chapter of the whole-Bible plan.
export default function Read() {
  const p = useLocalSearchParams<{ ch?: string }>();
  const idx = Math.max(0, Math.min(CHAPTERS.length - 1, Number(p.ch) || 0));
  const c = CHAPTERS[idx];
  const { state, updateTools } = useStore();
  const { verses, error } = useChapter(c.slug, c.ch);
  const read = readSet(state).has(idx);
  const [fire, setFire] = useState(0);
  const next = CHAPTERS[idx + 1];
  const pace = state.tools.pace;
  const today = readToday(state);

  const mark = () => {
    success();
    setFire((f) => f + 1);
    updateTools((t) => markRead(t, [idx]));
  };
  const goTo = (i: number) => router.replace({ pathname: '/tools/read', params: { ch: String(i) } });

  return (
    <Screen glow="rgba(125,255,168,0.12)" glow2="rgba(125,255,168,0.04)" light={0.2}>
      <BackRow title={`Phase ${c.phase + 1} · ${PHASES[c.phase].title}`} color={GREEN} />
      <Rise key={idx}>
        <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 34, lineHeight: 40, marginTop: 6, marginBottom: 18 }}>{chapterRef(c)}</Text>
        {verses ? (
          <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 19, lineHeight: 33 }}>
            {verses.map(([n, t]) => (
              <Text key={n}>
                <Text style={{ fontFamily: F.bodyBold, color: GREEN, fontSize: 12 }}>{n} </Text>
                {t}{' '}
              </Text>
            ))}
          </Text>
        ) : error ? (
          <P muted>Couldn’t load this chapter. Check your connection and try again.</P>
        ) : (
          <ActivityIndicator color={GREEN} style={{ marginVertical: 40 }} />
        )}
        <Text style={{ fontFamily: F.body, color: C.faint, fontSize: 12, marginTop: 18 }}>{TRANSLATION.notice}</Text>
      </Rise>

      <View style={{ marginTop: 26, gap: 10 }}>
        <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13, textAlign: 'center' }}>
          Today: {Math.min(today, pace)} of {pace} {pace === 1 ? 'chapter' : 'chapters'}{today > pace ? ` (+${today - pace} extra)` : ''}
        </Text>
        <View>
          <Burst fire={fire} color={GREEN} size={220} count={18} />
          {read ? (
            <View style={{ borderRadius: 999, borderWidth: 1, borderColor: GREEN, paddingVertical: 15, alignItems: 'center', backgroundColor: 'rgba(125,255,168,0.12)' }}>
              <Text style={{ fontFamily: F.display, color: GREEN, fontSize: 16 }}>✓ Read</Text>
            </View>
          ) : <Button title="I read it ✓" disabled={!verses} onPress={mark} />}
        </View>
        {read && next ? <Button kind="ghost" title={`Next: ${chapterRef(next)} →`} onPress={() => goTo(idx + 1)} /> : null}
        {read && !next ? <Button kind="gold" title="You read the whole Bible 🎉" onPress={() => router.back()} /> : null}
      </View>
    </Screen>
  );
}
