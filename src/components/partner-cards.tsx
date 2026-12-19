import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Eyebrow, Glass, P } from '@/components/ui';
import { STEPS } from '@/content';
import { tap } from '@/lib/feel';
import { QUICK_NOTES, statusOf, usePartners, type Disciple } from '@/lib/partners';
import { C, F } from '@/lib/theme';

const STATUS_COLOR = { celebrate: C.gold, nudge: C.magenta, stuck: '#ffb347', ok: C.mint } as const;

// Shown on Today: a new note from your partner, and anyone you walk with who needs you.
export function PartnerToday() {
  const { unread, disciples, markSeen, live } = usePartners();
  const needs = disciples.filter((d) => statusOf(d).kind !== 'ok');
  const note = unread[0];
  if (!note && !needs.length) return null;
  return (
    <View style={{ gap: 12 }}>
      {note ? (
        <Glass accent="rgba(255,43,214,0.45)" style={{ gap: 8 }}>
          <Eyebrow color={C.magenta}>From {note.fromName}, your partner{live ? '' : ' · sample'}</Eyebrow>
          <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 17, lineHeight: 26 }}>“{note.body}”</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button small kind="magenta" title="Amen 🙏" onPress={() => markSeen(note.id)} style={{ flex: 1 }} />
            <Button small kind="ghost" title="Reply" onPress={() => { markSeen(note.id); router.push('/partner'); }} style={{ flex: 1 }} />
          </View>
        </Glass>
      ) : null}
      {needs.length ? <NeedsYou people={needs} live={live} /> : null}
    </View>
  );
}

// One card for everyone you walk with who could use you today.
function NeedsYou({ people, live }: { people: Disciple[]; live: boolean }) {
  const names = people.map((d) => d.name);
  const title = names.length === 1 ? `${names[0]} needs you` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)} need you`;
  return (
    <Pressable onPress={() => { tap(); router.push('/partner'); }}>
      <Glass accent="rgba(255,43,214,0.4)" style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Eyebrow color={C.magenta}>Your people{live ? '' : ' · sample'}</Eyebrow>
          <Text style={{ fontFamily: F.bodyBold, color: C.magenta, fontSize: 13 }}>Encourage →</Text>
        </View>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17 }}>{title}</Text>
        {people.map((d) => {
          const st = statusOf(d);
          return (
            <View key={d.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: STATUS_COLOR[st.kind] }} />
              <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13, flex: 1 }} numberOfLines={1}>
                <Text style={{ fontFamily: F.bodyBold, color: C.ink }}>{d.name}</Text> · {st.detail}
              </Text>
            </View>
          );
        })}
      </Glass>
    </Pressable>
  );
}

export function EncourageCard({ d, compact, send, live }: {
  d: Disciple; compact?: boolean; send: (toId: string, body: string) => Promise<void>; live: boolean;
}) {
  const st = statusOf(d);
  const [custom, setCustom] = useState(false);
  const [sent, setSent] = useState('');
  const [err, setErr] = useState('');
  const color = STATUS_COLOR[st.kind];

  async function go(body: string) {
    setErr('');
    try { await send(d.id, body); setSent(live ? `Sent to ${d.name}.` : `Sample mode: this would go to ${d.name}.`); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not send.'); }
  }
  const quick = st.kind === 'celebrate' ? `Way to go on finishing that lesson! I’m so proud of you.` : QUICK_NOTES[st.kind === 'nudge' ? 0 : 1];

  return (
    <Glass accent={st.kind === 'ok' ? undefined : `${color}88`} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 17 }}>{d.name[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{d.name}</Text>
            <Text style={{ fontFamily: F.bodyBold, color, fontSize: 11, letterSpacing: 1 }}>{st.label.toUpperCase()}{live ? '' : ' · SAMPLE'}</Text>
          </View>
          <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>{st.detail}</Text>
        </View>
      </View>
      {!compact ? (
        <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>
          {d.lessonsDone} lesson{d.lessonsDone === 1 ? '' : 's'} done{d.current ? ` · now on ${d.current.title}, step ${d.current.steps + 1} of ${STEPS.length}` : ''}{d.momentToday ? ' · moment done today' : ''}
        </Text>
      ) : null}
      {sent ? <Text style={{ fontFamily: F.bodySemi, color: C.mint }}>{sent}</Text> : custom ? (
        <View style={{ gap: 8 }}>
          {QUICK_NOTES.map((n) => (
            <Pressable key={n} onPress={() => { tap(); go(n); }} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, backgroundColor: C.glass }}>
              <Text style={{ fontFamily: F.body, color: C.ink, fontSize: 14 }}>{n}</Text>
            </Pressable>
          ))}
          <P muted style={{ fontSize: 13 }}>Or write your own on the partner page.</P>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button small kind="magenta" title={st.kind === 'celebrate' ? 'Celebrate them' : 'Send encouragement'} onPress={() => go(quick)} style={{ flex: 3 }} />
          <Button small kind="ghost" title="More" onPress={() => setCustom(true)} style={{ flex: 1 }} />
        </View>
      )}
      {err ? <Text style={{ fontFamily: F.bodySemi, color: C.danger }}>{err}</Text> : null}
    </Glass>
  );
}
