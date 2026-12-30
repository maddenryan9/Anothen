import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, F, MAX_W } from '@/lib/theme';
import { tap } from '@/lib/feel';

// Near-black background with soft colored auras from the current stage.
export function Backdrop({ glow = 'rgba(198,255,58,0.16)', glow2 = 'rgba(34,245,154,0.08)', light = 0.4 }: { glow?: string; glow2?: string; light?: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={[C.bg2, C.bg]} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[glow, 'transparent']} start={{ x: 0.1, y: 0 }} end={{ x: 0.55, y: 0.45 }} style={[StyleSheet.absoluteFill, { opacity: 0.35 + light * 0.65 }]} />
      <LinearGradient colors={['transparent', glow2]} start={{ x: 0.3, y: 0.5 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
    </View>
  );
}

export function Screen({ children, scroll = true, glow, glow2, light, edges = ['top'] }: {
  children: ReactNode; scroll?: boolean; glow?: string; glow2?: string; light?: number; edges?: ('top' | 'bottom')[];
}) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop glow={glow} glow2={glow2} light={light} />
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        {scroll ? (
          <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
            <View style={s.wrap}>{children}</View>
          </ScrollView>
        ) : (
          <View style={[s.wrap, { flex: 1 }]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.h2, style]}>{children}</Text>;
}
export function Eyebrow({ children, color = C.cyan }: { children: ReactNode; color?: string }) {
  return <Text style={[s.eyebrow, { color }]}>{children}</Text>;
}
export function P({ children, style, muted }: { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean }) {
  return <Text style={[s.p, muted && { color: C.mute }, style]}>{children}</Text>;
}
export function Serif({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.serif, style]}>{children}</Text>;
}

export function Glass({ children, style, accent }: { children: ReactNode; style?: StyleProp<ViewStyle>; accent?: string }) {
  return <View style={[s.glass, accent ? { borderColor: accent } : null, style]}>{children}</View>;
}

type BtnKind = 'primary' | 'ghost' | 'gold' | 'magenta' | 'danger';
export function Button({ title, onPress, kind = 'primary', disabled, loading, style, small }: {
  title: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  const grad: Record<BtnKind, [string, string]> = {
    primary: ['#f2ff3d', '#5cf77a'], gold: ['#ffe7a8', '#ffc44d'], magenta: ['#ff6be6', '#ff2bd6'], danger: ['#ff9aa8', '#ff6b81'], ghost: ['transparent', 'transparent'],
  };
  const ghost = kind === 'ghost';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={() => { tap(); onPress?.(); }}
      style={({ pressed }) => [{ opacity: disabled ? 0.4 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      <LinearGradient
        colors={grad[kind]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.btn, small && s.btnSmall, ghost && s.btnGhost, !ghost && { shadowColor: grad[kind][1] }]}>
        {loading ? <ActivityIndicator color={ghost ? C.cyan : C.bg} /> : (
          <Text style={[s.btnText, small && { fontSize: 14 }, { color: ghost ? C.ink : '#00121a' }]}>{title}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function Chip({ label, on, onPress, color = C.cyan }: { label: string; on?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} style={[s.chip, on && { borderColor: color, backgroundColor: 'rgba(198,255,58,0.10)' }]}>
      <Text style={[s.chipText, on && { color: C.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={C.faint} {...rest} style={[s.input, rest.multiline && { minHeight: 110, textAlignVertical: 'top' }, style]} />
    </View>
  );
}

export function Check({ label, on, onPress, color = C.cyan }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={s.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
      <View style={[s.checkBox, on && { backgroundColor: color, borderColor: color }]}>{on ? <Text style={{ color: C.bg, fontFamily: F.bodyBold }}>✓</Text> : null}</View>
      <Text style={[s.p, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: 120 },
  wrap: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12 },
  h1: { fontFamily: F.displayHeavy, fontSize: 32, lineHeight: 38, color: C.ink, letterSpacing: -0.5 },
  h2: { fontFamily: F.display, fontSize: 22, lineHeight: 28, color: C.ink },
  eyebrow: { fontFamily: F.bodyBold, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' },
  p: { fontFamily: F.body, fontSize: 16, lineHeight: 24, color: C.ink },
  serif: { fontFamily: F.serif, fontSize: 18, lineHeight: 30, color: C.ink },
  label: { fontFamily: F.bodySemi, fontSize: 13, color: C.mute },
  glass: { backgroundColor: C.glass, borderColor: C.line, borderWidth: 1, borderRadius: 22, padding: 18 },
  btn: { borderRadius: 999, paddingVertical: 16, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 16 },
  btnGhost: { borderWidth: 1, borderColor: C.line, backgroundColor: C.glass },
  btnText: { fontFamily: F.display, fontSize: 16, letterSpacing: 0.2 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: C.glass },
  chipText: { fontFamily: F.bodySemi, fontSize: 14, color: C.mute },
  input: { fontFamily: F.body, fontSize: 16, color: C.ink, backgroundColor: 'rgba(0,0,0,0.35)', borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 14 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  checkBox: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
});
