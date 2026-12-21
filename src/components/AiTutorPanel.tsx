import React, {useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  aiApi,
  type AiChatMessage,
  type AiCitation,
  type AiDraftAction,
  type AiPracticeItem,
  type AiStudySession,
} from '../api/ai';
import {session} from '../api/session';
import {Icon} from './Icon';
import {PrimaryAction} from './Layout';
import {colors, fonts, radius, type} from '../theme/tokens';

type SubTab = 'chat' | 'practice' | 'plan';
type ChatEntry = AiChatMessage & {
  citations?: AiCitation[];
  draftAction?: AiDraftAction | null;
  handoff?: boolean;
  handoffReason?: string | null;
};

const font = {fontFamily: fonts.family};

function currentLearnerId(): string {
  try {
    const token = session.get()?.accessToken;
    const atobFn = (globalThis as {atob?: (s: string) => string}).atob;
    if (!token || typeof atobFn !== 'function') return 'mobile-learner';
    const part = token.split('.')[1];
    if (!part) return 'mobile-learner';
    const decoded = JSON.parse(atobFn(part.replace(/-/g, '+').replace(/_/g, '/')));
    return String(decoded?.sub || decoded?.userId || decoded?.id || 'mobile-learner');
  } catch {
    return 'mobile-learner';
  }
}

export function AiTutorPanel({
  courseId,
  courseTitle,
  lessonTitle,
}: {
  courseId: string;
  courseTitle: string;
  lessonTitle?: string;
}) {
  const [subTab, setSubTab] = useState<SubTab>('chat');

  // Chat state
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [prompt, setPrompt] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');

  // Practice state
  const [topic, setTopic] = useState(lessonTitle || courseTitle);
  const [weakAreas, setWeakAreas] = useState('');
  const [count, setCount] = useState('4');
  const [items, setItems] = useState<AiPracticeItem[]>([]);
  const [selectedOpts, setSelectedOpts] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [practiceBusy, setPracticeBusy] = useState(false);
  const [practiceError, setPracticeError] = useState('');

  // Study plan state
  const [goal, setGoal] = useState(`Master ${courseTitle}`);
  const [deadline, setDeadline] = useState('2026-12-31');
  const [hoursPerWeek, setHoursPerWeek] = useState('5');
  const [plan, setPlan] = useState<AiStudySession[]>([]);
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');

  const sendChat = async (override?: string) => {
    const text = (override ?? prompt).trim();
    if (!text || chatBusy) return;
    setChatError('');
    const history: AiChatMessage[] = messages.map(m => ({role: m.role, content: m.content}));
    setMessages(prev => [...prev, {role: 'user', content: text}]);
    if (!override) setPrompt('');
    setChatBusy(true);
    try {
      const res = await aiApi.chat({
        user_id: currentLearnerId(),
        role: 'learner',
        course_id: courseId,
        message: text,
        history,
      });
      if (res.skipped_reason) {
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content:
              res.skipped_reason === 'human_taken_over'
                ? 'An instructor has taken over this thread and will reply directly.'
                : 'AI assistance is currently disabled for this session.',
          },
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: res.reply || 'I could not generate a response.',
            citations: res.citations,
            draftAction: res.draft_action,
            handoff: res.handoff,
            handoffReason: res.handoff_reason,
          },
        ]);
      }
    } catch (e) {
      setChatError(e instanceof Error ? e.message : 'Could not reach AI tutor.');
    } finally {
      setChatBusy(false);
    }
  };

  const generatePractice = async (topicOverride?: string) => {
    const t = (topicOverride ?? topic).trim() || courseTitle;
    if (practiceBusy) return;
    setPracticeError('');
    setPracticeBusy(true);
    setSelectedOpts({});
    setRevealed({});
    try {
      const qCount = Math.max(1, Math.min(20, Number(count) || 4));
      const res = await aiApi.practice({
        course_id: courseId,
        topic: t,
        weak_areas: weakAreas
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
        question_count: qCount,
      });
      setItems(res.items ?? []);
    } catch (e) {
      setPracticeError(e instanceof Error ? e.message : 'Could not generate practice.');
    } finally {
      setPracticeBusy(false);
    }
  };

  const generatePlan = async () => {
    if (!goal.trim() || !deadline.trim() || planBusy) return;
    setPlanError('');
    setPlanBusy(true);
    try {
      const hrs = Math.max(0.5, Math.min(168, Number(hoursPerWeek) || 5));
      const res = await aiApi.studyPlan({
        user_id: currentLearnerId(),
        course_id: courseId,
        goal: goal.trim(),
        deadline: deadline.trim(),
        free_hours_per_week: hrs,
      });
      setPlan(res.weekly_schedule ?? []);
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : 'Could not generate study plan.');
    } finally {
      setPlanBusy(false);
    }
  };

  const triggerDraftAction = (action: AiDraftAction) => {
    if (action.action_type === 'generate_practice') {
      const suggested =
        typeof action.payload?.topic === 'string' && action.payload.topic
          ? action.payload.topic
          : lessonTitle || courseTitle;
      setTopic(suggested);
      setSubTab('practice');
      void generatePractice(suggested);
    } else if (action.action_type === 'propose_study_plan') {
      setSubTab('plan');
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.pillRow}>
        {(
          [
            {id: 'chat', label: 'Ask Tutor'},
            {id: 'practice', label: 'Practice'},
            {id: 'plan', label: 'Study Plan'},
          ] as const
        ).map(item => (
          <Pressable
            key={item.id}
            onPress={() => setSubTab(item.id)}
            style={[styles.pill, subTab === item.id && styles.pillActive]}>
            <Text style={[font, styles.pillText, subTab === item.id && styles.pillTextActive]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {subTab === 'chat' && (
        <View style={styles.card}>
          {messages.length === 0 ? (
            <View style={styles.emptyPrompts}>
              <Text style={[font, styles.helper]}>
                Ask about any concept in {lessonTitle || courseTitle}. Answers cite indexed lesson notes when available.
              </Text>
              <View style={styles.chipWrap}>
                {[
                  `Summarize ${lessonTitle || 'this lesson'}`,
                  'Explain the key takeaway simply',
                  'Give me practice questions',
                ].map(q => (
                  <Pressable key={q} onPress={() => void sendChat(q)} style={styles.chip}>
                    <Text style={[font, styles.chipText]}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.thread}>
              {messages.map((m, idx) => (
                <View
                  key={idx}
                  style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleBot]}>
                  <Text style={[font, styles.bubbleRole]}>
                    {m.role === 'user' ? 'You' : 'Yizelearn AI'}
                  </Text>
                  <Text style={[font, styles.bubbleText]}>{m.content}</Text>
                  {m.handoff && (
                    <Text style={[font, styles.notice]}>
                      Recommended for instructor follow-up{m.handoffReason ? `: ${m.handoffReason}` : '.'}
                    </Text>
                  )}
                  {m.citations && m.citations.length > 0 && (
                    <View style={styles.citations}>
                      {m.citations.map((c, ci) => (
                        <Text key={`${c.doc_id}-${ci}`} style={[font, styles.citationText]}>
                          Source: {c.lesson_title} — {c.snippet}
                        </Text>
                      ))}
                    </View>
                  )}
                  {m.draftAction && m.draftAction.action_type !== 'escalate_to_human' && (
                    <Pressable onPress={() => triggerDraftAction(m.draftAction!)} style={styles.actionChip}>
                      <Text style={[font, styles.actionChipText]}>
                        {m.draftAction.action_type === 'generate_practice'
                          ? 'Open practice drill'
                          : 'Open study plan'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
          )}

          {!!chatError && <Text style={[font, styles.error]}>{chatError}</Text>}
          {chatBusy && <ActivityIndicator color={colors.blue700} style={{marginVertical: 8}} />}

          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder={`Ask about ${lessonTitle || courseTitle}…`}
            placeholderTextColor={colors.muted}
            multiline
            style={[font, styles.input]}
          />
          <PrimaryAction label={chatBusy ? 'Thinking…' : 'Ask tutor'} disabled={chatBusy} onPress={() => void sendChat()} />
        </View>
      )}

      {subTab === 'practice' && (
        <View style={styles.card}>
          <Text style={[font, styles.label]}>Topic</Text>
          <TextInput
            value={topic}
            onChangeText={setTopic}
            placeholder="e.g. Core principles"
            placeholderTextColor={colors.muted}
            style={[font, styles.input]}
          />
          <Text style={[font, styles.label]}>Focus areas (optional, comma-separated)</Text>
          <TextInput
            value={weakAreas}
            onChangeText={setWeakAreas}
            placeholder="e.g. handling objections"
            placeholderTextColor={colors.muted}
            style={[font, styles.input]}
          />
          <Text style={[font, styles.label]}>Question count (1–20)</Text>
          <TextInput
            value={count}
            onChangeText={setCount}
            keyboardType="number-pad"
            style={[font, styles.input]}
          />
          {!!practiceError && <Text style={[font, styles.error]}>{practiceError}</Text>}
          <PrimaryAction
            label={practiceBusy ? 'Generating…' : 'Generate ungraded practice'}
            disabled={practiceBusy}
            onPress={() => void generatePractice()}
          />

          {items.map((item, idx) => {
            const picked = selectedOpts[idx];
            const isShown = !!revealed[idx];
            return (
              <View key={idx} style={styles.itemCard}>
                <Text style={[font, styles.itemType]}>{item.item_type.toUpperCase()} · {idx + 1}</Text>
                <Text style={[font, styles.itemQuestion]}>{item.question}</Text>
                {item.options?.length ? (
                  <View style={styles.optList}>
                    {item.options.map((opt, oi) => (
                      <Pressable
                        key={oi}
                        onPress={() => {
                          setSelectedOpts(prev => ({...prev, [idx]: opt}));
                          setRevealed(prev => ({...prev, [idx]: true}));
                        }}
                        style={[styles.optBtn, picked === opt && styles.optBtnPicked]}>
                        <Text style={[font, styles.optText]}>{opt}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                <Pressable onPress={() => setRevealed(prev => ({...prev, [idx]: !prev[idx]}))} style={styles.revealBtn}>
                  <Text style={[font, styles.revealText]}>
                    {isShown ? 'Hide answer' : 'Reveal answer & explanation'}
                  </Text>
                </Pressable>
                {isShown && (
                  <View style={styles.answerBox}>
                    <Text style={[font, styles.answerLabel]}>Answer: {item.answer}</Text>
                    <Text style={[font, styles.answerExp]}>{item.explanation}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {subTab === 'plan' && (
        <View style={styles.card}>
          <Text style={[font, styles.label]}>Learning goal</Text>
          <TextInput
            value={goal}
            onChangeText={setGoal}
            placeholder={`Master ${courseTitle}`}
            placeholderTextColor={colors.muted}
            style={[font, styles.input]}
          />
          <Text style={[font, styles.label]}>Target deadline (YYYY-MM-DD)</Text>
          <TextInput
            value={deadline}
            onChangeText={setDeadline}
            placeholder="2026-12-31"
            placeholderTextColor={colors.muted}
            style={[font, styles.input]}
          />
          <Text style={[font, styles.label]}>Study hours per week</Text>
          <TextInput
            value={hoursPerWeek}
            onChangeText={setHoursPerWeek}
            keyboardType="decimal-pad"
            style={[font, styles.input]}
          />
          {!!planError && <Text style={[font, styles.error]}>{planError}</Text>}
          <PrimaryAction
            label={planBusy ? 'Planning…' : 'Build weekly study plan'}
            disabled={planBusy}
            onPress={() => void generatePlan()}
          />

          {plan.map((sItem, i) => (
            <View key={`${sItem.day}-${i}`} style={styles.itemCard}>
              <Text style={[font, styles.itemQuestion]}>
                {sItem.day} · {sItem.duration_minutes} min
              </Text>
              <Text style={[font, styles.answerLabel]}>{sItem.focus_topic}</Text>
              <Text style={[font, styles.answerExp]}>{sItem.task_summary}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function FloatingAiTutor({
  courseId,
  courseTitle,
  lessonTitle,
}: {
  courseId: string;
  courseTitle: string;
  lessonTitle?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({pressed}) => [styles.fab, pressed && {transform: [{scale: 0.94}]}]}
        accessibilityRole="button"
        accessibilityLabel="Open Yizelearn AI tutor">
        <Icon name="ai" size={24} color={colors.onAccent} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalRoot}>
          <Pressable style={styles.modalScrim} onPress={() => setOpen(false)} accessibilityLabel="Close AI tutor" />
          <View style={styles.modalSheet}>
            <View style={styles.grabber} />
            <View style={styles.modalHead}>
              <View style={{flex: 1}}>
                <Text style={[font, styles.modalEyebrow]}>Yizelearn AI</Text>
                <Text style={[font, styles.modalTitle]} numberOfLines={1}>
                  {lessonTitle || courseTitle}
                </Text>
              </View>
              <Pressable onPress={() => setOpen(false)} hitSlop={10} style={styles.closeBtn} accessibilityLabel="Close">
                <Icon name="close" size={18} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom: 28}}>
              <AiTutorPanel courseId={courseId} courseTitle={courseTitle} lessonTitle={lessonTitle} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {gap: 12},
  pillRow: {flexDirection: 'row', gap: 8},
  pill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  pillActive: {backgroundColor: colors.blue50, borderColor: colors.blue700},
  pillText: {fontSize: type.small, color: colors.muted, fontFamily: fonts.bold},
  pillTextActive: {color: colors.blue700},
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 10,
  },
  helper: {fontSize: type.small, color: colors.muted, lineHeight: 20},
  emptyPrompts: {gap: 10},
  chipWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  chipText: {fontSize: type.small, color: colors.ink},
  thread: {gap: 10},
  bubble: {borderRadius: radius.field, padding: 12, gap: 4},
  bubbleUser: {backgroundColor: colors.blue50},
  bubbleBot: {backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line},
  bubbleRole: {fontSize: 11, color: colors.muted, fontFamily: fonts.bold, textTransform: 'uppercase'},
  bubbleText: {fontSize: type.body, color: colors.ink, lineHeight: 22},
  notice: {fontSize: type.small, color: colors.warning, fontFamily: fonts.bold},
  citations: {marginTop: 6, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6, gap: 4},
  citationText: {fontSize: 12, color: colors.muted},
  actionChip: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: colors.blue700,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionChipText: {fontSize: type.small, color: colors.onAccent, fontFamily: fonts.bold},
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.field,
    backgroundColor: colors.cream,
    padding: 10,
    color: colors.ink,
    fontSize: type.body,
  },
  label: {fontSize: type.small, color: colors.ink, fontFamily: fonts.bold},
  error: {fontSize: type.small, color: colors.danger},
  itemCard: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.field,
    backgroundColor: colors.cream,
    padding: 12,
    gap: 6,
  },
  itemType: {fontSize: 11, color: colors.muted, fontFamily: fonts.bold},
  itemQuestion: {fontSize: type.body, color: colors.ink, fontFamily: fonts.bold},
  optList: {gap: 6, marginTop: 4},
  optBtn: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: radius.field,
    padding: 10,
  },
  optBtnPicked: {borderColor: colors.blue700, backgroundColor: colors.blue50},
  optText: {fontSize: type.small, color: colors.ink},
  revealBtn: {alignSelf: 'flex-start', paddingVertical: 4},
  revealText: {fontSize: type.small, color: colors.blue700, fontFamily: fonts.bold},
  answerBox: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
    gap: 4,
  },
  answerLabel: {fontSize: type.small, color: colors.success, fontFamily: fonts.bold},
  answerExp: {fontSize: type.small, color: colors.ink, lineHeight: 20},
  fab: {
    position: 'absolute',
    right: 16,
    bottom: '30%',
    zIndex: 50,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.blue700,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A1E3D',
    shadowOpacity: 0.28,
    shadowOffset: {width: 0, height: 6},
    shadowRadius: 12,
    elevation: 8,
  },
  modalRoot: {flex: 1, justifyContent: 'flex-end'},
  modalScrim: {flex: 1, backgroundColor: colors.scrim},
  modalSheet: {
    maxHeight: '86%',
    backgroundColor: colors.cream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  grabber: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.sandLine,
    marginBottom: 12,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  modalEyebrow: {
    fontSize: 11,
    color: colors.blue700,
    fontFamily: fonts.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  modalTitle: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.display},
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
