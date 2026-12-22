import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { BackRow } from '@/components/tools-ui';
import { Button, Glass, H1, P, Screen } from '@/components/ui';
import { CALM, CALM_GLOW, HELP_LINES } from '@/content/struggles';
import { C, F } from '@/lib/theme';

// Real help for someone in crisis. No animation and no sign-in: it has to be there right away.
export default function Help() {
  const [failed, setFailed] = useState(false);
  const open = (url: string) => { setFailed(false); Linking.openURL(url).catch(() => setFailed(true)); };

  return (
    <Screen glow={CALM_GLOW} glow2="rgba(157,196,255,0.05)">
      <BackRow />
      <H1 style={{ marginBottom: 6 }}>You don’t have to face this alone</H1>
      <P style={{ marginBottom: 18 }}>Your life matters to God, and it matters to us. Asking for help is not a lack of faith. Please talk to someone now.</P>
      {failed ? <P style={{ color: C.danger, marginBottom: 14 }}>This device couldn’t open that. Please use the number shown from any phone.</P> : null}
      <View style={{ gap: 12 }}>
        {HELP_LINES.map((h, i) => (
          <Glass key={h.title} accent={i === 0 ? CALM : undefined} style={{ gap: 6 }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17, lineHeight: 23 }}>{h.title}</Text>
            <P muted style={{ fontSize: 15, lineHeight: 22 }}>{h.line}</P>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              {h.actions.map((a) => <Button key={a.label} small kind={i === 0 ? 'primary' : 'ghost'} title={a.label} onPress={() => open(a.url)} style={{ flex: 1 }} />)}
            </View>
          </Glass>
        ))}
      </View>
      <P muted style={{ marginTop: 18 }}>Then tell a person near you: a friend, family member or pastor. Ask them to stay with you.</P>
    </Screen>
  );
}
