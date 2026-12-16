import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {quizApi, type QuizAttemptApi, type QuizInfoApi, type QuizResultApi} from '../../api/endpoints';
import {ChalkCard} from '../../components/Chalkboard';
import {PrimaryAction, TitleBar} from '../../components/Layout';
import {EmptyState, Notice} from '../../components/States';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {haptic, useOnline} from '../../theme/system';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

type Props = {quizId?: string; onBack: () => void; onSubmitted?: () => void; onNext?: () => void};
const font = {fontFamily: fonts.family};

export function QuizQuestionScreen({quizId, onBack, onSubmitted}: Props) {
  const online = useOnline();
  const [info, setInfo] = useState<QuizInfoApi | null>(null);
  const [attempt, setAttempt] = useState<QuizAttemptApi | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<QuizResultApi | null>(null);
  const [loading, setLoading] = useState(!!quizId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadQuiz = useCallback(async () => {
    if (!quizId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const q = await quizApi.get(quizId);
      setInfo(q);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load quiz.');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  const refreshControl = usePullToRefresh(loadQuiz);

  const startOrResume = async () => {
    if (!quizId || !info || busy) return;
    setBusy(true);
    setError('');
    try {
      const att = info.inProgressAttemptId
        ? await quizApi.getAttempt(info.inProgressAttemptId)
        : await quizApi.startAttempt(quizId);
      setAttempt(att);
      const map: Record<string, string> = {};
      for (const a of att.answers ?? []) {
        const val = a.optionId ?? a.text ?? '';
        if (val) map[a.questionId] = val;
      }
      setAnswers(map);
      setIndex(0);
      if (att.result) setResult(att.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start quiz.');
    } finally {
      setBusy(false);
    }
  };

  const questions = attempt?.questions ?? [];
  const current = questions[index];
  const answeredCount = questions.filter(q => (answers[q.id] ?? '').trim().length > 0).length;

  const saveCurrentAndAdvance = async () => {
    if (!attempt || !current || busy) return;
    const val = answers[current.id];
    setBusy(true);
    setError('');
    try {
      if (val !== undefined && val !== '') {
        await quizApi.saveAnswer(
          attempt.id,
          current.id,
          current.type === 'short_answer'
            ? {text: val, answeredAt: new Date().toISOString()}
            : {optionId: val, answeredAt: new Date().toISOString()},
        );
      }
      if (index < questions.length - 1) {
        setIndex(i => i + 1);
      } else {
        const res = await quizApi.submitAttempt(attempt.id);
        setResult(res);
        onSubmitted?.();
        haptic.success();
      }
    } catch (e) {
      Alert.alert('Could not save answer', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <TitleBar title={info?.title ?? 'Quiz'} onBack={onBack} />
      <ScrollView refreshControl={refreshControl} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!online && (
          <View style={styles.offline}>
            <Notice tone="warning" title="You are offline" message="Reconnect to save and submit your quiz." />
          </View>
        )}

        {!quizId ? (
          <EmptyState title="No quiz selected" message="Open a quiz lesson from your course to begin." />
        ) : loading ? (
          <ActivityIndicator color={colors.blue700} style={{marginTop: 40}} />
        ) : error && !info ? (
          <EmptyState title="Could not load quiz" message={error} actionLabel="Try again" onAction={() => void loadQuiz()} />
        ) : result ? (
          <View style={styles.resultWrap}>
            <ChalkCard>
              <Text style={[font, styles.count]}>Quiz result</Text>
              <Text style={[font, styles.question]}>
                {result.pendingManual ? 'Awaiting instructor grading' : result.passed ? 'You passed!' : 'Not passed yet'}
              </Text>
              <Text style={[font, styles.resultMeta]}>
                {result.scorePct}% · {result.correct} of {result.total} correct
              </Text>
            </ChalkCard>
            <View style={styles.actionGap}>
              <PrimaryAction label="Back to course" onPress={onBack} />
            </View>
          </View>
        ) : !attempt && info ? (
          <View style={styles.resultWrap}>
            <ChalkCard>
              <Text style={[font, styles.count]}>
                {info.questionCount} {info.questionCount === 1 ? 'question' : 'questions'} · Pass mark {info.passMarkPct}%
                {info.timeLimitMinutes ? ` · ${info.timeLimitMinutes} min` : ''}
              </Text>
              <Text style={[font, styles.question]}>{info.title}</Text>
              {!info.unlocked && info.lockedReason ? (
                <Text style={[font, styles.resultMeta]}>{info.lockedReason}</Text>
              ) : null}
            </ChalkCard>
            {!!error && <Text style={[font, styles.errText]}>{error}</Text>}
            <View style={styles.actionGap}>
              <PrimaryAction
                label={busy ? 'Starting…' : info.inProgressAttemptId ? 'Resume attempt' : 'Start quiz'}
                disabled={!online || busy || !info.unlocked}
                onPress={() => void startOrResume()}
              />
            </View>
          </View>
        ) : current ? (
          <>
            <ChalkCard>
              <Text style={[font, styles.count]}>
                Question {index + 1} of {questions.length}
              </Text>
              <View style={styles.dots} accessibilityLabel={`${answeredCount} of ${questions.length} answered`}>
                {questions.map((q, i) => {
                  const answered = (answers[q.id] ?? '').trim().length > 0;
                  const isCurrent = i === index;
                  return (
                    <View
                      key={q.id}
                      style={[styles.dot, answered && styles.dotAnswered, isCurrent && styles.dotCurrent]}
                    />
                  );
                })}
              </View>
              <Text style={[font, styles.question]}>{current.prompt}</Text>
            </ChalkCard>

            {current.type === 'short_answer' ? (
              <View style={styles.options}>
                <TextInput
                  value={answers[current.id] ?? ''}
                  onChangeText={val => setAnswers(prev => ({...prev, [current.id]: val}))}
                  placeholder="Write your answer"
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[font, styles.shortInput]}
                />
              </View>
            ) : (
              <View style={styles.options}>
                {current.options.map(option => {
                  const on = answers[current.id] === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => {
                        haptic.select();
                        setAnswers(prev => ({...prev, [current.id]: option.id}));
                      }}
                      style={[styles.option, on && styles.optionOn]}
                      accessibilityRole="radio"
                      accessibilityState={{selected: on}}>
                      <View style={[styles.radio, on && styles.radioOn]}>
                        {on && <View style={styles.radioDot} />}
                      </View>
                      <Text style={[font, styles.optionText, on && styles.optionTextOn]}>{option.text}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <View style={styles.navRow}>
              {index > 0 && (
                <View style={styles.half}>
                  <PrimaryAction label="Previous" outline disabled={busy} onPress={() => setIndex(i => Math.max(0, i - 1))} />
                </View>
              )}
              <View style={styles.half}>
                <PrimaryAction
                  label={
                    !online
                      ? 'Reconnecting…'
                      : busy
                        ? 'Saving…'
                        : index === questions.length - 1
                          ? 'Submit quiz'
                          : 'Next question'
                  }
                  disabled={!online || busy}
                  onPress={() => void saveCurrentAndAdvance()}
                />
              </View>
            </View>
            <Pressable onPress={onBack} style={styles.exit} accessibilityRole="button">
              <Text style={[font, styles.exitText]}>Save and exit</Text>
            </Pressable>
          </>
        ) : (
          <EmptyState title="No questions yet" message="This quiz does not have any questions yet." />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  content: {padding: spacing.screen, paddingBottom: 28},
  offline: {marginBottom: 16},
  resultWrap: {gap: 16},
  resultMeta: {fontSize: type.body, color: colors.chalkText, marginTop: 10, opacity: 0.9},
  actionGap: {marginTop: 8},
  errText: {fontSize: type.small, color: colors.danger, fontFamily: fonts.semibold},
  count: {fontSize: type.small, color: colors.chalkText, fontFamily: fonts.bold, marginBottom: 12},
  dots: {flexDirection: 'row', gap: 6, marginBottom: 18},
  dot: {flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(254, 249, 242, 0.25)'},
  dotAnswered: {backgroundColor: colors.sky},
  dotCurrent: {backgroundColor: colors.chalkText},
  question: {fontSize: type.title, lineHeight: 32, color: colors.chalkText, fontFamily: fonts.bold},
  options: {gap: 12, marginTop: 22},
  option: {flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: spacing.target + 8, borderRadius: radius.card, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 12},
  optionOn: {borderColor: colors.blue700, borderWidth: 2, backgroundColor: colors.blue50},
  radio: {width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center'},
  radioOn: {borderColor: colors.blue700},
  radioDot: {width: 12, height: 12, borderRadius: 6, backgroundColor: colors.blue700},
  optionText: {flex: 1, fontSize: type.body, color: colors.ink, fontFamily: fonts.semibold},
  optionTextOn: {fontFamily: fonts.bold},
  shortInput: {minHeight: 110, borderRadius: radius.card, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, padding: 16, fontSize: type.body, color: colors.ink, textAlignVertical: 'top'},
  navRow: {flexDirection: 'row', gap: 10, marginTop: 18},
  half: {flex: 1},
  exit: {alignSelf: 'center', padding: 12, marginTop: 6},
  exitText: {fontSize: type.label, color: colors.blue700, fontFamily: fonts.bold},
});
