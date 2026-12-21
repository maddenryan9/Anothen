import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeReveal } from '@/components/badge';
import { LessonVideo } from '@/components/lesson-video';
import { StepRing } from '@/components/step-ring';
import { Backdrop, Button, Check, Eyebrow, Field, Glass, H2, P, Serif } from '@/components/ui';
import { LESSON_BY_ID, LESSONS, STAGE_BY_ID, STAGES, STEPS, TRANSLATION, memoryOf, teachingOf, type Lesson, type Passage, type StepKey } from '@/content';
import { badgeFor } from '@/lib/badges';
import { COMMUNITY_ON } from '@/lib/community';
import { success, tap } from '@/lib/feel';
import { canComplete, isDone, useStore } from '@/lib/store';
import { C, F, MAX_W, STAGE_LOOK } from '@/lib/theme';

export default function LessonScreen() {
  const { id, step } = useLocalSearchParams<{ id: string; step?: string }>();
  const l = LESSON_BY_ID[id];
  const { state, progressOf, setStep, completeLesson } = useStore();
  const startIdx = Math.max(0, STEPS.findIndex((x) => x.key === step));
  const [idx, setIdx] = useState(startIdx);
  const [celebrate, setCelebrate] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);

  useEffect(() => { scroller.current?.scrollTo({ y: 0, animated: false }); }, [idx]);

  if (!l) {
    return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><P>Lesson not found.</P><Button title="Back" onPress={() => router.back()} /></View>;
  }
  const look = STAGE_LOOK[l.stage];
  const p = progressOf(l.id);
  const key = STEPS[idx].key;
  const done = isDone(state, l.id);
  const last = idx === STEPS.length - 1;
  const stepComplete = !!p.steps[key];

  function next() {
    tap();
    if (!last) setIdx(idx + 1);
  }
  function finish() {
    completeLesson(l.id);
    success();
    setCelebrate(true);
  }
  const close = () => (router.canGoBack() ? router.back() : router.replace('/today'));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop glow={look.glow} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 16, gap: 10, paddingTop: 6 }}>
          <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="tablist">
            {STEPS.map((x, j) => (
              <Pressable key={x.key} onPress={() => { tap(); setIdx(j); }} style={{ flex: 1, paddingVertical: 6 }} accessibilityLabel={`Step ${j + 1}, ${x.label}${p.steps[x.key] ? ', done' : ''}`}>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: p.steps[x.key] || done ? look.color : j === idx ? 'rgba(255,255,255,0.55)' : 'rgba(190,255,150,0.16)' }} />
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <StepRing done={done ? Object.fromEntries(STEPS.map((x) => [x.key, true])) : p.steps} color={look.color} size={52} label={String(idx + 1)} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1.4, color: look.color }}>
                {STAGE_BY_ID[l.stage].land.toUpperCase()} · LESSON {l.num} · STEP {idx + 1} OF {STEPS.length}
              </Text>
              <Text style={{ fontFamily: F.display, fontSize: 20, color: C.ink }} numberOfLines={1}>{l.title} · {STEPS[idx].label}</Text>
            </View>
            <Pressable onPress={close} hitSlop={12} accessibilityLabel="Close lesson">
              <Text style={{ color: C.mute, fontSize: 26, fontFamily: F.body }}>×</Text>
            </Pressable>
          </View>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView ref={scroller} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, gap: 16 }}>
              <StepBody lesson={l} k={key} />
            </View>
          </ScrollView>

          <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', gap: 10 }}>
            {idx > 0 ? <Button kind="ghost" title="Back" onPress={() => setIdx(idx - 1)} style={{ flex: 1 }} /> : null}
            {!stepComplete && !done ? (
              <Button title={doneLabel(key)} onPress={() => { setStep(l.id, key, true); if (!last) next(); }} disabled={!stepReady(state, l, key)} style={{ flex: 2 }} />
            ) : last && !done ? (
              <Button kind="gold" title="Complete lesson" disabled={!canComplete(state, l)} onPress={finish} style={{ flex: 2 }} />
            ) : last ? (
              <Button title="Back to Today" onPress={() => router.replace('/today')} style={{ flex: 2 }} />
            ) : (
              <Button title="Next" onPress={next} style={{ flex: 2 }} />
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <Celebrate lesson={l} visible={celebrate} onClose={() => { setCelebrate(false); router.replace('/today'); }} />
    </View>
  );
}

function doneLabel(k: StepKey) {
  return ({ watch: 'I watched and read it', memorize: 'I’ve got it', quiz: 'Done with the quiz', journal: 'Save to My Story', pray: 'Amen', challenge: 'I’m taking this challenge' } as Record<StepKey, string>)[k];
}

// Some steps need input before they can be marked done.
function stepReady(state: ReturnType<typeof useStore>['state'], l: Lesson, k: StepKey) {
  const p = state.progress[l.id];
  if (k === 'quiz') return l.quiz.every((_, j) => p?.quiz[String(j)] !== undefined);
  if (k === 'memorize') return !!p?.quiz.mem;
  if (k === 'journal') return !!state.journal[l.id]?.reflection?.trim();
  if (k === 'challenge') return !!p?.challenge.level && (!l.challenge.required || !!p?.challenge.required);
  return true;
}

function StepBody({ lesson: l, k }: { lesson: Lesson; k: StepKey }) {
  const look = STAGE_LOOK[l.stage];
  switch (k) {
    case 'watch':
      return (
        <>
          <LessonVideo lessonId={l.id} hook={l.hook} color={look.color} />
          <Glass style={{ gap: 6 }}>
            <Eyebrow color={look.color}>Big idea</Eyebrow>
            <P>{l.bigIdea}</P>
          </Glass>
          <Eyebrow color={look.color}>The Scriptures for this lesson</Eyebrow>
          {teachingOf(l.id).map((ps) => <PassageCard key={ps.ref} passage={ps} color={look.color} />)}
          <Glass style={{ gap: 8 }}>
            <Eyebrow color={look.color}>What to see</Eyebrow>
            {l.keyPoints.map((kp) => <P key={kp} style={{ fontSize: 15 }}>• {kp}</P>)}
          </Glass>
          <Text style={{ fontFamily: F.body, fontSize: 12, color: C.faint }}>{TRANSLATION.notice}</Text>
        </>
      );
    case 'memorize':
      return <MemoryStep lesson={l} />;
    case 'quiz':
      return <QuizStep lesson={l} />;
    case 'journal':
      return <JournalStep lesson={l} />;
    case 'pray':
      return (
        <>
          <Eyebrow color={look.color}>Pray it</Eyebrow>
          <Serif style={{ fontSize: 19, lineHeight: 32 }}>{l.prayer}</Serif>
        </>
      );
    case 'challenge':
      return <ChallengeStep lesson={l} />;
  }
}

// One Bible passage on its own card. Long chapters fold to the first few verses.
function PassageCard({ passage: ps, color }: { passage: Passage; color: string }) {
  const long = ps.verses.length > 8;
  const [open, setOpen] = useState(!long);
  const shown = open ? ps.verses : ps.verses.slice(0, 5);
  return (
    <Glass style={{ gap: 10 }}>
      <Text style={{ fontFamily: F.display, fontSize: 17, color }}>{ps.ref}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 17, lineHeight: 28, color: C.ink }}>
        {shown.map((v, i) => {
          const newC = i > 0 && v.c !== shown[i - 1].c;
          return (
            <Text key={`${v.c}:${v.v}`}>
              {newC ? '\n' : ''}
              <Text style={{ fontFamily: F.bodyBold, fontSize: 11, color }}>{i === 0 || newC ? `${v.c}:${v.v}` : v.v}{' '}</Text>
              {v.t}{' '}
            </Text>
          );
        })}
      </Text>
      {long ? <Button kind="ghost" small title={open ? 'Show less' : `Read all ${ps.verses.length} verses`} onPress={() => setOpen(!open)} /> : null}
    </Glass>
  );
}

// Pick the words to blank out: the longer, meaningful ones, spread through the verse.
const SKIP = new Set(['the', 'and', 'that', 'with', 'for', 'you', 'your', 'are', 'was', 'his', 'her', 'him', 'this', 'from', 'have', 'has', 'not', 'but', 'into', 'who', 'all', 'they', 'them', 'will', 'shall', 'been', 'what', 'were', 'which', 'when', 'than', 'then', 'also', 'one', 'our', 'out', 'any', 'may']);
const bare = (w: string) => w.replace(/[^A-Za-z’']/g, '');
function pickBlanks(words: string[], n: number) {
  const scored = words.map((w, i) => ({ i, w: bare(w) })).filter((x) => x.w.length > 3 && !SKIP.has(x.w.toLowerCase()));
  const step = Math.max(1, scored.length / n);
  const out: number[] = [];
  for (let k = 0; k < n && Math.floor(k * step) < scored.length; k++) {
    const chunk = scored.slice(Math.floor(k * step), Math.floor((k + 1) * step));
    const best = chunk.sort((a, b) => b.w.length - a.w.length)[0];
    if (best) out.push(best.i);
  }
  return out.sort((a, b) => a - b);
}

function MemoryStep({ lesson: l }: { lesson: Lesson }) {
  const look = STAGE_LOOK[l.stage];
  const { patchProgress } = useStore();
  const mem = memoryOf(l);
  const words = mem.text.split(/\s+/);
  const [level, setLevel] = useState(0); // 0 read it, 1 a few blanks, 2 more blanks
  const blanks = level === 0 ? [] : pickBlanks(words, level === 1 ? Math.min(4, Math.ceil(words.length / 6)) : Math.ceil(words.length / 3));
  const [filled, setFilled] = useState<Record<number, string>>({});
  const [wrong, setWrong] = useState<string | null>(null);
  const bank = [...blanks].sort((a, b) => bare(words[a]).localeCompare(bare(words[b])));
  const nextBlank = blanks.find((i) => !filled[i]);
  const allIn = level > 0 && nextBlank === undefined;
  const choose = (i: number) => {
    if (nextBlank === undefined) return;
    if (bare(words[i]).toLowerCase() === bare(words[nextBlank]).toLowerCase()) {
      tap();
      const f = { ...filled, [nextBlank]: words[nextBlank] };
      setFilled(f);
      setWrong(null);
      if (blanks.every((b) => f[b])) {
        success();
        patchProgress(l.id, (p) => { p.quiz.mem = true; });
      }
    } else {
      setWrong(bare(words[i]));
    }
  };
  const go = (lv: number) => { tap(); setLevel(lv); setFilled({}); setWrong(null); };
  return (
    <>
      <Glass accent="rgba(255,210,122,0.45)" style={{ gap: 12 }}>
        <Eyebrow color={C.gold}>Memory verse · {mem.ref}</Eyebrow>
        <Text style={{ fontFamily: F.serif, fontSize: 21, lineHeight: 34, color: C.ink }}>
          {words.map((w, i) => {
            const isBlank = blanks.includes(i);
            if (!isBlank) return <Text key={i}>{w} </Text>;
            const got = filled[i];
            const lead = w.match(/^[^A-Za-z’']*/)?.[0] ?? '';
            const trail = w.match(/[^A-Za-z’']*$/)?.[0] ?? '';
            return (
              <Text key={i}>
                {lead}
                <Text style={{ color: got ? C.gold : i === nextBlank ? look.color : C.faint, textDecorationLine: got ? 'none' : 'underline', fontFamily: got ? F.serif : F.bodyBold }}>
                  {got ? bare(got) : '\u00a0'.repeat(Math.max(4, bare(w).length)) }
                </Text>
                {trail}{' '}
              </Text>
            );
          })}
        </Text>
        {level > 0 && !allIn ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {bank.map((i) => (filled[i] ? null : (
              <Pressable key={i} onPress={() => choose(i)}
                style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: wrong === bare(words[i]) ? C.faint : look.color, backgroundColor: `rgba(${look.rgb},0.10)` }}>
                <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 15 }}>{bare(words[i])}</Text>
              </Pressable>
            )))}
          </View>
        ) : null}
        {wrong ? <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>Not that one. Say the verse out loud and try again.</Text> : null}
        {allIn ? <Text style={{ fontFamily: F.bodyBold, color: C.gold, fontSize: 15 }}>✓ You’ve got it{level === 1 ? '. Try it with more blanks.' : '!'}</Text> : null}
      </Glass>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button small kind={level === 0 ? 'primary' : 'ghost'} title="Read it" onPress={() => go(0)} style={{ flex: 1 }} />
        <Button small kind={level === 1 ? 'primary' : 'ghost'} title="Blanks" onPress={() => go(1)} style={{ flex: 1 }} />
        <Button small kind={level === 2 ? 'primary' : 'ghost'} title="Harder" onPress={() => go(2)} style={{ flex: 1 }} />
      </View>
      <P muted style={{ fontSize: 14 }}>Read it out loud three times, then fill in the blanks by tapping the missing words in order.</P>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.faint }}>{TRANSLATION.notice}</Text>
    </>
  );
}

function QuizCard({ lesson: l, j }: { lesson: Lesson; j: number }) {
  const { progressOf, patchProgress } = useStore();
  const val = progressOf(l.id).quiz[String(j)];
  const [shown, setShown] = useState(val !== undefined);
  const item = l.quiz[j];
  return (
    <Glass style={{ gap: 10 }}>
      <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12 }}>QUESTION {j + 1}</Text>
      <P style={{ fontFamily: F.bodySemi, fontSize: 17 }}>{item.q}</P>
      {shown ? (
        <>
          <View style={{ borderLeftWidth: 3, borderLeftColor: C.cyan, paddingLeft: 12 }}><P>{item.a}</P></View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button small kind={val === true ? 'primary' : 'ghost'} title="I got it" onPress={() => patchProgress(l.id, (p) => { p.quiz[String(j)] = true; })} style={{ flex: 1 }} />
            <Button small kind={val === false ? 'primary' : 'ghost'} title="Still learning" onPress={() => patchProgress(l.id, (p) => { p.quiz[String(j)] = false; })} style={{ flex: 1 }} />
          </View>
        </>
      ) : (
        <Button small kind="ghost" title="Think about it, then show the answer" onPress={() => setShown(true)} />
      )}
    </Glass>
  );
}

function QuizStep({ lesson: l }: { lesson: Lesson }) {
  return (
    <>
      <P muted>Answer in your head (or out loud), then check yourself.</P>
      {l.quiz.map((_, j) => <QuizCard key={j} lesson={l} j={j} />)}
    </>
  );
}

function JournalStep({ lesson: l }: { lesson: Lesson }) {
  const { state, saveJournal } = useStore();
  const j = state.journal[l.id];
  return (
    <>
      <H2>{l.journal}</H2>
      <Field multiline value={j?.reflection ?? ''} onChangeText={(t) => saveJournal(l.id, { reflection: t })} placeholder="Write freely. Only you can see this." />
      <P style={{ fontFamily: F.bodySemi }}>What did God do through this lesson?</P>
      <Field multiline value={j?.testimony ?? ''} onChangeText={(t) => saveJournal(l.id, { testimony: t })} placeholder="Your testimony. It saves to My Story." />
    </>
  );
}

function ChallengeStep({ lesson: l }: { lesson: Lesson }) {
  const { state, progressOf, patchProgress } = useStore();
  const p = progressOf(l.id);
  const look = STAGE_LOOK[l.stage];
  const useAlt = !!l.challenge.alt && state.answers.bapt === 'yes';
  const req = useAlt ? l.challenge.alt : l.challenge.required;
  return (
    <>
      <P muted>Pick one for this week. No proof needed. This is between you and God.</P>
      {req ? (
        <Glass accent="rgba(255,210,122,0.5)" style={{ gap: 8 }}>
          <Eyebrow color={C.gold}>{useAlt ? 'Already baptized? Do this' : 'Required step'}</Eyebrow>
          <P>{req}</P>
          <Check color={C.gold} on={!!p.challenge.required} label="I’ll take this step" onPress={() => patchProgress(l.id, (x) => { x.challenge.required = !x.challenge.required; })} />
        </Glass>
      ) : null}
      {l.challenge.options.map((o) => {
        const on = p.challenge.level === o.level;
        return (
          <Pressable key={o.level} onPress={() => { tap(); patchProgress(l.id, (x) => { x.challenge.level = o.level; }); }}>
            <Glass accent={on ? look.color : undefined} style={[{ gap: 4 }, on && { backgroundColor: `rgba(${look.rgb},0.10)` }]}>
              <Text style={{ fontFamily: F.bodyBold, color: on ? look.color : C.mute, fontSize: 12, letterSpacing: 1.2 }}>{o.level.toUpperCase()}</Text>
              <P>{o.text}</P>
            </Glass>
          </Pressable>
        );
      })}
    </>
  );
}

function Celebrate({ lesson: l, visible, onClose }: { lesson: Lesson; visible: boolean; onClose: () => void }) {
  const look = STAGE_LOOK[l.stage];
  const stage = STAGE_BY_ID[l.stage];
  const nextStage = l.finale ? STAGES[STAGES.findIndex((s) => s.id === l.stage) + 1] : undefined;
  const nextLesson = LESSONS[LESSONS.findIndex((x) => x.id === l.id) + 1];
  const badge = badgeFor(l.id);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Glass accent={l.milestone || l.finale ? C.gold : look.color} style={{ width: '100%', maxWidth: 420, alignItems: 'center', gap: 12, paddingVertical: 32, backgroundColor: 'rgba(4,10,18,0.96)' }}>
          {badge && visible ? <BadgeReveal badge={badge} size={130} /> : <Text style={{ fontSize: 54 }}>{l.finale ? '🏔️' : l.milestone ? '✨' : '🌱'}</Text>}
          <Eyebrow color={l.milestone || l.finale ? C.gold : look.color}>{l.finale ? `${stage.name} complete` : l.milestone ? 'Milestone reached' : 'Lesson complete'}</Eyebrow>
          <H2 style={{ textAlign: 'center' }}>{l.title}</H2>
          {badge ? (
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Text style={{ fontFamily: F.bodyBold, color: C.cyan, fontSize: 12, letterSpacing: 2 }}>BADGE EARNED</Text>
              <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 20 }}>{badge.name}</Text>
              {badge.ref ? <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>{badge.ref}</Text> : null}
            </View>
          ) : null}
          {nextStage ? <P muted style={{ textAlign: 'center' }}>{nextStage.land} is now open{COMMUNITY_ON ? ', and so is its room' : ''}.</P> : nextLesson ? <P muted style={{ textAlign: 'center' }}>Next up: {nextLesson.title}</P> : null}
          <Button title="Continue" onPress={onClose} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </Glass>
      </View>
    </Modal>
  );
}
