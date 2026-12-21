import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop, Button, P } from '@/components/ui';
import { COMMUNITY_ON, ROOMS, roomOpen, useRoom } from '@/lib/community';
import { useStore } from '@/lib/store';
import { C, F, MAX_W, STAGE_LOOK } from '@/lib/theme';

export default function RoomRoute() {
  return COMMUNITY_ON ? <RoomScreen /> : <Redirect href="/tools" />;
}

function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const room = ROOMS.find((r) => r.id === id) ?? ROOMS[0];
  const { state } = useStore();
  const { msgs, send, live } = useRoom(room.id);
  const [text, setText] = useState('');
  const ref = useRef<ScrollViewInstance>(null);
  const color = room.stage ? STAGE_LOOK[room.stage].color : C.gold;
  const open = roomOpen(state, room);

  useEffect(() => { setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 50); }, [msgs.length]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop glow="rgba(255,43,214,0.12)" />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/community'))} hitSlop={12}><Text style={{ color: C.mute, fontSize: 24 }}>‹</Text></Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.display, fontSize: 19, color }}>{room.name}</Text>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.mute }}>📌 {room.pinned}{live ? '' : ' · sample chat'}</Text>
          </View>
        </View>
        {!open ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}><P muted>This room opens when you reach its stage.</P></View>
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView ref={ref} contentContainerStyle={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', padding: 16, gap: 10 }}>
              {msgs.map((m) => (
                <View key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
                  {!m.mine ? <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: m.leader ? C.magenta : C.mute, marginBottom: 3 }}>{m.author}{m.leader ? ' · Leader' : ''}</Text> : null}
                  <View style={{ backgroundColor: m.mine ? 'rgba(255,43,214,0.18)' : C.glass2, borderColor: m.mine ? 'rgba(255,43,214,0.4)' : C.line, borderWidth: 1, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14 }}>
                    <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.ink }}>{m.body}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', flexDirection: 'row', gap: 8, padding: 12 }}>
              <TextInput value={text} onChangeText={setText} placeholder="Say something encouraging" placeholderTextColor={C.faint}
                onSubmitEditing={() => { send(text); setText(''); }}
                style={{ flex: 1, fontFamily: F.body, fontSize: 15, color: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'rgba(0,0,0,0.35)' }} />
              <Button kind="magenta" small title="Send" disabled={!text.trim()} onPress={() => { send(text); setText(''); }} />
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}
