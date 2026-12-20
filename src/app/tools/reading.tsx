import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BackRow, Bar, Rise } from '@/components/tools-ui';
import { Button, Chip, Glass, H1, P, Screen } from '@/components/ui';
import { CHAPTERS, PHASES, PHASE_START, TOTAL_CHAPTERS, rangeRef } from '@/content/bible';
import { tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { nextChapter, paceLabel, readSet, readToday, todaysChapters } from '@/lib/tools';

const GREEN = '#7dffa8';

// The whole Bible, all 66 books, in an order made for new believers.
export default function Reading() {
  const { state, updateTools } = useStore();
  const read = readSet(state);
  const next = nextChapter(state);
  const today = todaysChapters(state);
  const doneToday = readToday(state);
  const pace = state.tools.pace;
  const finished = read.size >= TOTAL_CHAPTERS;
  const [open, setOpen] = useState<number>(next.phase);
  const openCh = (i: number) => { tap(); router.push({ pathname: '/tools/read', params: { ch: String(i) } }); };

  return (
    <Screen glow="rgba(125,255,168,0.15)" glow2="rgba(198,255,58,0.06)">
      <BackRow title="Bible reading" color={GREEN} />
      <H1 style={{ marginBottom: 4 }}>The whole Bible</H1>
      <P muted style={{ marginBottom: 14 }}>All 66 books in an order made for new believers: Jesus first, then the church, then back to the beginning.</P>

      <Rise>
        <Glass accent="rgba(125,255,168,0.45)" style={{ gap: 12 }}>
          <Text style={{ fontFamily: F.bodyBold, color: GREEN, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' }}>
            Phase {next.phase + 1} of {PHASES.length} · {PHASES[next.phase].title}
          </Text>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 26, lineHeight: 32 }}>
            {finished ? 'You read the whole Bible! 🎉' : today.length ? `Today: ${rangeRef(today)}` : 'Today’s reading is done ✓'}
          </Text>
          <Bar value={read.size / TOTAL_CHAPTERS} color={GREEN} />
          <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>
            {read.size.toLocaleString()} of {TOTAL_CHAPTERS.toLocaleString()} chapters · {doneToday} read today
          </Text>
          {!finished ? (
            <Button title={today.length ? `Read ${today[0].book} ${today[0].ch}` : `Keep going: ${next.book} ${next.ch}`} onPress={() => openCh(today[0]?.i ?? next.i)} />
          ) : null}
        </Glass>
      </Rise>

      <Text style={{ fontFamily: F.bodyBold, color: GREEN, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 22, marginBottom: 8 }}>My pace</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3].map((n) => (
          <Chip key={n} label={`${n} a day`} on={pace === n} color={GREEN} onPress={() => updateTools((t) => { t.pace = n; })} />
        ))}
      </View>
      <P muted style={{ fontSize: 13, marginTop: 6 }}>At {pace} {pace === 1 ? 'chapter' : 'chapters'} a day you’ll finish in {paceLabel(pace)}.</P>

      <Text style={{ fontFamily: F.bodyBold, color: GREEN, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 22, marginBottom: 10 }}>The 12 phases</Text>
      <View style={{ gap: 10 }}>
        {PHASES.map((ph, p) => {
          const start = PHASE_START[p];
          const count = ph.books.reduce((n, b) => n + b.chapters, 0);
          const done = CHAPTERS.slice(start, start + count).filter((c) => read.has(c.i)).length;
          const isOpen = open === p;
          const current = p === next.phase && !finished;
          return (
            <Glass key={ph.title} style={{ gap: 10, padding: 14, borderColor: current ? 'rgba(125,255,168,0.5)' : C.line }}>
              <Pressable onPress={() => { tap(); setOpen(isOpen ? -1 : p); }} style={{ gap: 8 }} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: done === count ? GREEN : 'transparent', borderWidth: 1.5, borderColor: done || current ? GREEN : C.line }}>
                    <Text style={{ fontFamily: F.bodyBold, color: done === count ? C.bg : current ? GREEN : C.mute, fontSize: 13 }}>{done === count ? '✓' : p + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{ph.title}</Text>
                    <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 12 }} numberOfLines={isOpen ? undefined : 1}>{ph.books.map((b) => b.name).join(', ')}</Text>
                  </View>
                  <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 12 }}>{done}/{count}</Text>
                </View>
                <Bar value={done / count} color={GREEN} height={4} />
              </Pressable>
              {isOpen ? (
                <View style={{ gap: 12, marginTop: 4 }}>
                  <P muted style={{ fontSize: 13 }}>{ph.why}</P>
                  {ph.books.map((b) => {
                    const first = CHAPTERS.findIndex((c) => c.slug === b.slug);
                    return (
                      <View key={b.slug} style={{ gap: 6 }}>
                        <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 14 }}>{b.name}</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          {Array.from({ length: b.chapters }, (_, k) => {
                            const i = first + k;
                            const isRead = read.has(i);
                            const isNext = i === next.i && !finished;
                            return (
                              <Pressable key={k} onPress={() => openCh(i)} accessibilityLabel={`${b.name} ${k + 1}${isRead ? ', read' : ''}`}
                                style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
                                  borderColor: isRead || isNext ? GREEN : C.line, backgroundColor: isRead ? GREEN : isNext ? 'rgba(125,255,168,0.16)' : 'transparent' }}>
                                <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: isRead ? C.bg : isNext ? GREEN : C.mute }}>{k + 1}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </Glass>
          );
        })}
      </View>
    </Screen>
  );
}
