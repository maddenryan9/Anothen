import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LessonVideo } from '@/components/lesson-video';
import { StepRing } from '@/components/step-ring';
import { Backdrop, Button, Check, Eyebrow, Field, Glass, H2, P, Serif } from '@/components/ui';
import { LESSON_BY_ID, LESSONS, QUIZ_DAY, STAGE_BY_ID, STAGES, STEPS, type Lesson, type StepKey } from '@/content';
import { success, tap } from '@/lib/feel';
import { canComplete, isDone, reviewLeft, useStore } from '@/lib/store';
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
                <View style={{ height: 4, borderRadius: 2, backgroundColor: p.steps[x.key] || done ? look.color : j === idx ? 'rgba(255,255,255,0.55)' : 'rgba(120,200,255,0.16)' }} />
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <StepRing done={done ? Object.fromEntries(STEPS.map((x) => [x.key, true])) : p.steps} color={look.color} size={52} label={String(idx + 1)} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1.4, color: look.color }}>
                {STAGE_BY_ID[l.stage].land.toUpperCase()} · LESSON {l.num} · DAY {idx + 1}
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
              <Button kind="gold" title={canComplete(state, l) ? 'Complete lesson' : `Finish review (${reviewLeft(state, l)} left)`} disabled={!canComplete(state, l)} onPress={finish} style={{ flex: 2 }} />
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
  return ({ watch: 'I watched it', read: 'I read it', quiz: 'Done with the quiz', journal: 'Save to My Story', pray: 'Amen', challenge: 'I’m taking this challenge', talk: 'Done' } as Record<StepKey, string>)[k];
}

// Some steps need input before they can be marked done.
function stepReady(state: ReturnType<typeof useStore>['state'], l: Lesson, k: StepKey) {
  const p = state.progress[l.id];
  if (k === 'quiz') return l.quiz.slice(0, QUIZ_DAY).every((_, j) => p?.quiz[String(j)] !== undefined);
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
        </>
      );
    case 'read':
      return <ReadStep lesson={l} />;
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
    case 'talk':
      return <TalkStep lesson={l} />;
  }
}

function ReadStep({ lesson: l }: { lesson: Lesson }) {
  const [practice, setPractice] = useState(false);
  const words = l.memory.text.split(' ');
  const look = STAGE_LOOK[l.stage];
  return (
    <>
      <Glass style={{ gap: 8 }}>
        <Eyebrow color={look.color}>Read in your Bible</Eyebrow>
        {l.teachFrom.map((r) => <P key={r}>• {r}</P>)}
      </Glass>
      <Glass style={{ gap: 8 }}>
        <Eyebrow color={look.color}>What to see</Eyebrow>
        {l.keyPoints.map((kp) => <P key={kp} style={{ fontSize: 15 }}>• {kp}</P>)}
      </Glass>
      <Glass accent="rgba(255,210,122,0.45)" style={{ gap: 10 }}>
        <Eyebrow color={C.gold}>Memory verse · {l.memory.ref}</Eyebrow>
        <Serif style={{ fontSize: 19 }}>
          {practice ? words.map((w, i) => (i % 3 === 1 ? '_'.repeat(Math.min(w.length, 8)) : w)).join(' ') : `“${l.memory.text}”`}
        </Serif>
        <Button kind="ghost" small title={practice ? 'Show the whole verse' : 'Practice: hide some words'} onPress={() => setPractice(!practice)} />
      </Glass>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.faint }}>Scripture quotations from the World English Bible (public domain).</Text>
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
      <P muted>Answer in your head (or out loud), then check yourself. Questions 5 to 7 come back as a short review before you finish the lesson.</P>
      {l.quiz.slice(0, QUIZ_DAY).map((_, j) => <QuizCard key={j} lesson={l} j={j} />)}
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

function TalkStep({ lesson: l }: { lesson: Lesson }) {
  const { state, progressOf, patchProgress } = useStore();
  const p = progressOf(l.id);
  const left = reviewLeft(state, l);
  const room = STAGES.find((s) => s.id === l.stage);
  return (
    <>
      <H2>{l.talk}</H2>
      <P muted>Share in the {room?.land.replace('The ', '')} room or with your circle. Jot your thoughts here first if it helps.</P>
      <Field multiline value={p.talk ?? ''} onChangeText={(t) => patchProgress(l.id, (x) => { x.talk = t; })} placeholder="Your thoughts" />
      <Button kind="magenta" small title="Open the room" onPress={() => router.push({ pathname: '/room/[id]', params: { id: l.stage } })} />
      {l.quiz.length > QUIZ_DAY ? (
        <View style={{ gap: 12, marginTop: 10 }}>
          <Eyebrow color={C.gold}>End-of-lesson review{left ? ` · ${left} left` : ' · done'}</Eyebrow>
          {l.quiz.slice(QUIZ_DAY).map((_, j) => <QuizCard key={j} lesson={l} j={QUIZ_DAY + j} />)}
        </View>
      ) : null}
      {l.deeper ? (
        <Glass style={{ gap: 4 }}>
          <Eyebrow color={C.mute}>Go deeper (optional)</Eyebrow>
          <P muted style={{ fontSize: 14 }}>{l.deeper}</P>
        </Glass>
      ) : null}
    </>
  );
}

function Celebrate({ lesson: l, visible, onClose }: { lesson: Lesson; visible: boolean; onClose: () => void }) {
  const look = STAGE_LOOK[l.stage];
  const stage = STAGE_BY_ID[l.stage];
  const nextStage = l.finale ? STAGES[STAGES.findIndex((s) => s.id === l.stage) + 1] : undefined;
  const nextLesson = LESSONS[LESSONS.findIndex((x) => x.id === l.id) + 1];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Glass accent={l.milestone || l.finale ? C.gold : look.color} style={{ width: '100%', maxWidth: 420, alignItems: 'center', gap: 12, paddingVertical: 32, backgroundColor: 'rgba(4,10,18,0.96)' }}>
          <Text style={{ fontSize: 54 }}>{l.finale ? '🏔️' : l.milestone ? '✨' : '🌱'}</Text>
          <Eyebrow color={l.milestone || l.finale ? C.gold : look.color}>{l.finale ? `${stage.name} complete` : l.milestone ? 'Milestone reached' : 'Lesson complete'}</Eyebrow>
          <H2 style={{ textAlign: 'center' }}>{l.title}</H2>
          {l.badge ? <P style={{ textAlign: 'center' }}>You earned the <Text style={{ color: C.gold, fontFamily: F.bodyBold }}>{l.badge.name}</Text> badge ({l.badge.ref}).</P> : null}
          {nextStage ? <P muted style={{ textAlign: 'center' }}>{nextStage.land} is now open, and so is its room.</P> : nextLesson ? <P muted style={{ textAlign: 'center' }}>Next up: {nextLesson.title}</P> : null}
          <Button title="Continue" onPress={onClose} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </Glass>
      </View>
    </Modal>
  );
}
