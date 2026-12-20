import { useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';

import { BackRow, Burst, ND, Ripples, Rise } from '@/components/tools-ui';
import { Button, Chip, Field, Glass, H1, P, Screen } from '@/components/ui';
import { success, tap } from '@/lib/feel';
import { useStore, type PrayerItem, type PrayerTag } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { TAGS, activePrayers, ago, answeredPrayers, prayedToday, uid } from '@/lib/tools';

const AMBER = '#ffb347';
const TAG = Object.fromEntries(TAGS.map((t) => [t.id, t])) as Record<PrayerTag, (typeof TAGS)[number]>;

export default function Prayer() {
  const { state, updateTools } = useStore();
  const [view, setView] = useState<'praying' | 'answered'>('praying');
  const [adding, setAdding] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const active = activePrayers(state);
  const answered = answeredPrayers(state);

  const prayed = (id: string) => updateTools((t) => {
    const p = t.prayers.find((x) => x.id === id);
    if (p) { p.prayed += 1; p.lastPrayed = new Date().toISOString(); }
  });

  if (focus !== null && active.length) {
    return <PrayThrough list={active} start={focus} onPrayed={prayed} onDone={() => setFocus(null)} />;
  }

  return (
    <Screen glow="rgba(255,179,71,0.16)" glow2="rgba(255,210,122,0.06)">
      <BackRow title="Prayer list" color={AMBER} />
      <H1 style={{ marginBottom: 4 }}>Who are you carrying?</H1>
      <P muted style={{ marginBottom: 16 }}>Keep their names before God. Tap 🙏 each time you pray, and mark it when He answers.</P>

      {active.length ? (
        <Button title={`Pray through my list (${active.length})`} onPress={() => setFocus(0)} style={{ marginBottom: 14 }} />
      ) : null}

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <Chip label={`Praying · ${active.length}`} on={view === 'praying'} color={AMBER} onPress={() => setView('praying')} />
        <Chip label={`Answered · ${answered.length}`} on={view === 'answered'} color={C.gold} onPress={() => setView('answered')} />
      </View>

      {view === 'praying' ? (
        <View style={{ gap: 12 }}>
          {adding ? <AddForm onClose={() => setAdding(false)} /> : (
            <Pressable onPress={() => { tap(); setAdding(true); }} style={{ borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,179,71,0.5)', padding: 18, alignItems: 'center' }}>
              <Text style={{ fontFamily: F.display, color: AMBER, fontSize: 16 }}>＋ Add someone</Text>
            </Pressable>
          )}
          {active.map((p, i) => <Rise key={p.id} delay={i * 60}><PrayerCard p={p} onPrayed={() => prayed(p.id)} /></Rise>)}
          {!active.length && !adding ? <Empty /> : null}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {answered.map((p) => <AnsweredCard key={p.id} p={p} />)}
          {!answered.length ? <P muted>When God answers a prayer, mark it answered. It will be kept here as a record of His faithfulness.</P> : null}
        </View>
      )}
    </Screen>
  );
}

function Empty() {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 30, gap: 10 }}>
      <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <Ripples color={AMBER} size={120} />
        <Text style={{ fontSize: 40 }}>🙏</Text>
      </View>
      <P muted style={{ textAlign: 'center' }}>Start with one name. Who is someone you know who needs Jesus?</P>
    </View>
  );
}

function AddForm({ onClose }: { onClose: () => void }) {
  const { updateTools } = useStore();
  const [name, setName] = useState('');
  const [req, setReq] = useState('');
  const [tag, setTag] = useState<PrayerTag>('lost');
  const save = () => {
    if (!name.trim()) return;
    success();
    updateTools((t) => {
      t.prayers.unshift({ id: uid(), name: name.trim(), request: req.trim(), tag, createdAt: new Date().toISOString(), prayed: 0 });
    });
    onClose();
  };
  return (
    <Glass accent="rgba(255,179,71,0.5)" style={{ gap: 12 }}>
      <Field label="Name" value={name} onChangeText={setName} placeholder="Who are you praying for?" autoFocus returnKeyType="next" />
      <Field label="What to pray (optional)" value={req} onChangeText={setReq} placeholder="Salvation, healing, a new job…" multiline style={{ minHeight: 70 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TAGS.map((t) => <Chip key={t.id} label={t.label} on={tag === t.id} color={t.color} onPress={() => setTag(t.id)} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button kind="ghost" small title="Cancel" onPress={onClose} style={{ flex: 1 }} />
        <Button small title="Add to my list" disabled={!name.trim()} onPress={save} style={{ flex: 2 }} />
      </View>
    </Glass>
  );
}

function PrayerCard({ p, onPrayed }: { p: PrayerItem; onPrayed: () => void }) {
  const { updateTools } = useStore();
  const [fire, setFire] = useState(0);
  const [answering, setAnswering] = useState(false);
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const pop = useState(() => new Animated.Value(1))[0];
  const t = TAG[p.tag];
  const done = prayedToday(p);

  const pray = () => {
    tap();
    setFire((f) => f + 1);
    Animated.sequence([
      Animated.timing(pop, { toValue: 1.25, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
      Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: ND }),
    ]).start();
    onPrayed();
  };
  const markAnswered = () => {
    success();
    updateTools((s) => {
      const x = s.prayers.find((y) => y.id === p.id);
      if (x) { x.answeredAt = new Date().toISOString(); x.answer = note.trim(); }
    });
  };

  return (
    <Glass style={{ gap: 10, borderColor: done ? 'rgba(255,179,71,0.45)' : C.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t.color, backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <Text style={{ fontFamily: F.displayHeavy, color: t.color, fontSize: 18 }}>{p.name[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17 }}>{p.name}</Text>
          <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 12 }}>
            <Text style={{ color: t.color }}>{t.label}</Text> · {p.lastPrayed ? `prayed ${p.prayed}× · last ${ago(p.lastPrayed)}` : 'not prayed for yet'}
          </Text>
        </View>
        <Pressable onPress={pray} accessibilityLabel={`I prayed for ${p.name}`} hitSlop={8}>
          <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Burst fire={fire} color={AMBER} size={90} />
            <Animated.View style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? 'rgba(255,179,71,0.22)' : 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: done ? AMBER : C.line, transform: [{ scale: pop }] }}>
              <Text style={{ fontSize: 22 }}>🙏</Text>
            </Animated.View>
          </View>
        </Pressable>
      </View>
      {p.request ? <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 16, lineHeight: 24 }}>{p.request}</Text> : null}
      {answering ? (
        <View style={{ gap: 10 }}>
          <Field value={note} onChangeText={setNote} placeholder="How did God answer? (optional)" multiline style={{ minHeight: 60 }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button kind="ghost" small title="Cancel" onPress={() => setAnswering(false)} style={{ flex: 1 }} />
            <Button kind="gold" small title="Praise God! 🙌" onPress={markAnswered} style={{ flex: 2 }} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Pressable onPress={() => { tap(); setAnswering(true); }} hitSlop={8}>
            <Text style={{ fontFamily: F.bodyBold, color: C.gold, fontSize: 13 }}>✓ God answered</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable hitSlop={8} onPress={() => {
            tap();
            if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return; }
            updateTools((s) => { s.prayers = s.prayers.filter((x) => x.id !== p.id); });
          }}>
            <Text style={{ fontFamily: F.bodySemi, color: sure ? C.danger : C.faint, fontSize: 13 }}>{sure ? 'Tap again to remove' : 'Remove'}</Text>
          </Pressable>
        </View>
      )}
    </Glass>
  );
}

function AnsweredCard({ p }: { p: PrayerItem }) {
  return (
    <Glass accent="rgba(255,210,122,0.4)" style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>🙌 {p.name}</Text>
        <Text style={{ fontFamily: F.bodySemi, color: C.gold, fontSize: 12 }}>Answered {ago(p.answeredAt)}</Text>
      </View>
      {p.request ? <P muted style={{ fontSize: 14 }}>{p.request}</P> : null}
      {p.answer ? <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 15, lineHeight: 22 }}>{p.answer}</Text> : null}
      <Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 12 }}>Prayed {p.prayed}× before the answer</Text>
    </Glass>
  );
}

// Full screen: one name at a time, "Amen" moves to the next.
function PrayThrough({ list, start, onPrayed, onDone }: { list: PrayerItem[]; start: number; onPrayed: (id: string) => void; onDone: () => void }) {
  const [order] = useState(() => list.map((p) => p.id));
  const [i, setI] = useState(start);
  const [fire, setFire] = useState(0);
  const { state } = useStore();
  const finished = i >= order.length;
  const p = state.tools.prayers.find((x) => x.id === order[Math.min(i, order.length - 1)]);
  const t = p ? TAG[p.tag] : TAG.other;
  const amen = () => {
    if (!p) return;
    success();
    onPrayed(p.id);
    setFire((f) => f + 1);
    setTimeout(() => setI((n) => n + 1), 350);
  };
  return (
    <Screen scroll={false} glow="rgba(255,179,71,0.22)" glow2="rgba(255,210,122,0.08)" edges={['top', 'bottom']}>
      <BackRow title={finished ? 'Prayer list' : `${i + 1} of ${order.length}`} color={AMBER} onBack={onDone} />
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 10 }}>
        {order.map((id, k) => <View key={id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: k < i ? AMBER : 'rgba(255,255,255,0.14)' }} />)}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        {finished ? (
          <Rise key="done" style={{ alignItems: 'center', gap: 14 }}>
            <View style={{ width: 180, height: 180, alignItems: 'center', justifyContent: 'center' }}>
              <Ripples color={C.gold} size={180} />
              <Text style={{ fontSize: 56 }}>🙌</Text>
            </View>
            <H1 style={{ textAlign: 'center' }}>Amen.</H1>
            <P muted style={{ textAlign: 'center' }}>You carried {order.length} {order.length === 1 ? 'person' : 'people'} to God today. He heard every word.</P>
            <Button title="Done" onPress={onDone} style={{ alignSelf: 'stretch', marginTop: 10 }} />
          </Rise>
        ) : p ? (
          <Rise key={p.id} style={{ alignItems: 'center', gap: 14, alignSelf: 'stretch' }}>
            <View style={{ width: 170, height: 170, alignItems: 'center', justifyContent: 'center' }}>
              <Ripples color={t.color} size={170} />
              <Burst fire={fire} color={AMBER} size={200} count={18} />
              <View style={{ width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.color, backgroundColor: 'rgba(0,0,0,0.5)' }}>
                <Text style={{ fontFamily: F.displayHeavy, color: t.color, fontSize: 40 }}>{p.name[0]?.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: F.bodyBold, color: t.color, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' }}>{t.label}</Text>
            <H1 style={{ textAlign: 'center' }}>{p.name}</H1>
            {p.request ? <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 19, lineHeight: 29, textAlign: 'center' }}>{p.request}</Text> : null}
            {p.tag === 'lost' ? <P muted style={{ textAlign: 'center', fontSize: 14 }}>Pray God opens their eyes, softens their heart, and gives you a chance to share.</P> : null}
            <Button title="Amen 🙏" onPress={amen} style={{ alignSelf: 'stretch', marginTop: 16 }} />
            <Pressable onPress={() => { tap(); setI((n) => n + 1); }} hitSlop={10}><Text style={{ fontFamily: F.bodySemi, color: C.mute }}>Skip</Text></Pressable>
          </Rise>
        ) : null}
      </View>
    </Screen>
  );
}
