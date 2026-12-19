import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Eyebrow, Field, Glass } from '@/components/ui';
import { MOMENT_BY_ID, momentFor } from '@/content/moments';
import { success, tap } from '@/lib/feel';
import { currentLesson, localDay, useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';

// The daily 60-second moment: one verse, a one-line prayer and one question.
export function DailyMoment() {
  const { state, saveMoment } = useStore();
  const day = localDay();
  const done = state.moments[day];
  const stage = currentLesson(state).stage;
  const m = (done && MOMENT_BY_ID[done.id]) || momentFor(stage, day);
  const look = STAGE_LOOK[m.stage];
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState(done?.answer ?? '');

  if (done && !open) {
    return (
      <Pressable onPress={() => { tap(); setOpen(true); }}>
        <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: look.color, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: C.bg, fontFamily: F.bodyBold }}>✓</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.bodyBold, color: C.ink }}>Today’s moment is done</Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }} numberOfLines={1}>{m.ref} · see you tomorrow</Text>
          </View>
        </Glass>
      </Pressable>
    );
  }

  if (!open) {
    return (
      <Pressable onPress={() => { tap(); setOpen(true); }}>
        <Glass accent={`rgba(${look.rgb},0.4)`} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Eyebrow color={look.color}>Today’s moment · 60 sec</Eyebrow>
            <Text style={{ fontFamily: F.bodyBold, color: C.cyan, fontSize: 13 }}>Open →</Text>
          </View>
          <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 17, lineHeight: 26 }} numberOfLines={2}>“{m.text}”</Text>
          <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>{m.ref}</Text>
        </Glass>
      </Pressable>
    );
  }

  return (
    <Glass accent={`rgba(${look.rgb},0.5)`} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Eyebrow color={look.color}>Today’s moment · 60 sec</Eyebrow>
        <Pressable onPress={() => setOpen(false)} hitSlop={10}><Text style={{ color: C.mute, fontSize: 20 }}>×</Text></Pressable>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.2 }}>READ · {m.ref.toUpperCase()}</Text>
        <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 19, lineHeight: 30 }}>“{m.text}”</Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.2 }}>PRAY</Text>
        <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 17, lineHeight: 26 }}>{m.prayer} Amen.</Text>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.2 }}>ASK YOURSELF</Text>
        <Text style={{ fontFamily: F.bodySemi, color: C.ink, fontSize: 16, lineHeight: 23 }}>{m.question}</Text>
        <Field value={answer} onChangeText={setAnswer} placeholder="One line is enough (optional, only you see this)" maxLength={500} />
      </View>
      <Button title={done ? 'Save' : 'Amen, done for today'} onPress={() => { saveMoment(m.id, answer.trim()); if (!done) success(); setOpen(false); }} />
    </Glass>
  );
}
