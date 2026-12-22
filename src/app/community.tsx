import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BackRow } from '@/components/tools-ui';
import { Button, Chip, Eyebrow, Field, Glass, H1, P, Screen } from '@/components/ui';
import { LESSON_BY_ID } from '@/content';
import { COMMUNITY_ON, ROOMS, roomOpen, useWall } from '@/lib/community';
import { tap } from '@/lib/feel';
import { currentLesson, useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';

export default function CommunityRoute() {
  return COMMUNITY_ON ? <Community /> : <Redirect href="/tools" />;
}

function Community() {
  const [view, setView] = useState<'rooms' | 'wall'>('rooms');
  return (
    <Screen glow="rgba(255,43,214,0.14)" glow2="rgba(198,255,58,0.06)">
      <BackRow />
      <Eyebrow color={C.magenta}>Community</Eyebrow>
      <H1 style={{ marginTop: 6, marginBottom: 14 }}>You’re not alone</H1>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        <Chip label="Rooms" on={view === 'rooms'} color={C.magenta} onPress={() => setView('rooms')} />
        <Chip label="Testimony wall" on={view === 'wall'} color={C.magenta} onPress={() => setView('wall')} />
      </View>
      {view === 'rooms' ? <Rooms /> : <Wall />}
    </Screen>
  );
}

function Rooms() {
  const { state } = useStore();
  return (
    <View style={{ gap: 12 }}>
      {ROOMS.map((r) => {
        const open = roomOpen(state, r);
        const color = r.stage ? STAGE_LOOK[r.stage].color : C.gold;
        return (
          <Pressable key={r.id} disabled={!open} onPress={() => { tap(); router.push({ pathname: '/room/[id]', params: { id: r.id } }); }}>
            <Glass accent={open ? 'rgba(255,43,214,0.35)' : undefined} style={{ opacity: open ? 1 : 0.5, gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: F.display, fontSize: 18, color }}>{r.name}</Text>
                <Text style={{ fontFamily: F.bodySemi, color: open ? C.magenta : C.mute }}>{open ? 'Open →' : '🔒'}</Text>
              </View>
              <P muted style={{ fontSize: 14 }}>{open ? r.pinned : r.stage ? 'Opens when you reach this stage.' : 'Opens when you finish Summit Story.'}</P>
            </Glass>
          </Pressable>
        );
      })}
    </View>
  );
}

function Wall() {
  const { state } = useStore();
  const { items, praise, post } = useWall();
  const [text, setText] = useState('');
  const cur = currentLesson(state);
  return (
    <View style={{ gap: 12 }}>
      <Glass style={{ gap: 10 }}>
        <Field multiline value={text} onChangeText={setText} placeholder="What has God done? Share a testimony." style={{ minHeight: 80 }} />
        <Button kind="magenta" small title="Share" disabled={!text.trim()} onPress={() => { post(text, cur.id, cur.stage); setText(''); }} />
      </Glass>
      {items.map((t) => {
        const color = t.stage ? STAGE_LOOK[t.stage].color : C.mute;
        return (
          <Glass key={t.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.bodyBold, color: C.ink }}>{t.author}</Text>
              {t.lessonId ? <Text style={{ fontFamily: F.bodySemi, color, fontSize: 13 }}>{LESSON_BY_ID[t.lessonId]?.title}</Text> : null}
            </View>
            <P>{t.body}</P>
            <Pressable onPress={() => { tap(); praise(t); }} style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 999, borderWidth: 1, borderColor: t.praised ? C.magenta : C.line, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: t.praised ? 'rgba(255,43,214,0.12)' : 'transparent' }}>
              <Text>🙌</Text>
              <Text style={{ fontFamily: F.bodyBold, color: t.praised ? C.magenta : C.mute, fontSize: 13 }}>Praise God · {t.praise}</Text>
            </Pressable>
          </Glass>
        );
      })}
      {!items.length ? <P muted>No testimonies yet. Be the first.</P> : null}
    </View>
  );
}
