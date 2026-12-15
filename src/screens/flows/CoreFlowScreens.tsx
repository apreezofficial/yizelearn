import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {
  instructorApi,
  notificationsApi,
  paymentsApi,
  type InstructorCurriculumData,
  type InstructorSubmissionItem,
} from '../../api/endpoints';
import {useApi} from '../../hooks/useApi';
import {ListRow, PrimaryButton, ScreenHeader} from '../../components/Primitives';
import {colors} from '../../theme/tokens';

export function CurriculumScreen({
  courseId,
  onBack,
  onLesson,
}: {
  courseId?: string;
  onBack: () => void;
  onLesson: (moduleId?: string) => void;
}) {
  const [data, setData] = useState<InstructorCurriculumData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sectionTitle, setSectionTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!courseId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setData(await instructorApi.curriculum(courseId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load curriculum.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const addSection = async () => {
    if (!courseId || sectionTitle.trim().length < 2) return;
    setBusy(true);
    try {
      await instructorApi.addModule(courseId, sectionTitle.trim());
      setSectionTitle('');
      await load();
    } catch (e) {
      Alert.alert('Could not add section', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.content}>
      <ScreenHeader title="Curriculum" onBack={onBack} />
      {loading && !data ? (
        <ActivityIndicator color={colors.blue700} style={s.spinner} />
      ) : error ? (
        <Text style={s.err}>{error}</Text>
      ) : (
        <>
          {(data?.modules ?? []).length === 0 ? (
            <View style={s.empty}><Text style={s.muted}>No sections yet. Add your first section below.</Text></View>
          ) : (
            (data?.modules ?? []).map((module, idx) => (
              <View key={module.id} style={s.module}>
                <Text style={s.moduleTitle}>{idx + 1}. {module.title}</Text>
                {module.lessons.map(lesson => (
                  <ListRow
                    key={lesson.id}
                    title={lesson.title}
                    detail={`${lesson.type}${lesson.isPreview ? ' · Free preview' : ''}`}
                    badge={lesson.isPublished ? 'Live' : 'Draft'}
                  />
                ))}
                <Pressable style={s.add} onPress={() => onLesson(module.id)}>
                  <Text style={s.link}>+ Add lesson</Text>
                </Pressable>
              </View>
            ))
          )}
          {courseId && (
            <View style={s.module}>
              <Text style={s.moduleTitle}>New section</Text>
              <TextInput
                value={sectionTitle}
                onChangeText={setSectionTitle}
                placeholder="e.g. Getting started"
                placeholderTextColor={colors.muted}
                style={s.input}
              />
              <PrimaryButton label={busy ? 'Adding…' : 'Add section'} onPress={() => void addSection()} />
            </View>
          )}
        </>
      )}
      <PrimaryButton label="Refresh curriculum" outline onPress={() => void load()} />
    </ScrollView>
  );
}

export function GradingScreen({onBack}: {onBack: () => void; onGrade?: () => void}) {
  const [rows, setRows] = useState<InstructorSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState<InstructorSubmissionItem | null>(null);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.submissions();
      setRows(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load grading queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submitGrade = async () => {
    if (!active) return;
    const numeric = Number(score);
    if (Number.isNaN(numeric) || numeric < 0) {
      Alert.alert('Invalid score', 'Enter a valid numeric score.');
      return;
    }
    setBusy(true);
    try {
      await instructorApi.gradeSubmission(active.id, numeric, feedback.trim());
      setActive(null);
      setScore('');
      setFeedback('');
      await load();
    } catch (e) {
      Alert.alert('Could not save grade', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (active) {
    return (
      <ScrollView contentContainerStyle={s.content}>
        <ScreenHeader title="Grade submission" onBack={() => setActive(null)} />
        <View style={s.module}>
          <Text style={s.moduleTitle}>{active.title}</Text>
          <Text style={s.muted}>{active.learner?.fullName ?? 'Learner'} · {active.status}</Text>
          <Text style={s.label}>Score{active.maxScore ? ` (out of ${active.maxScore})` : ''}</Text>
          <TextInput
            value={score}
            onChangeText={setScore}
            keyboardType="numeric"
            placeholder="e.g. 85"
            placeholderTextColor={colors.muted}
            style={s.input}
          />
          <Text style={s.label}>Feedback</Text>
          <TextInput
            multiline
            value={feedback}
            onChangeText={setFeedback}
            placeholder="Write feedback for the learner…"
            placeholderTextColor={colors.muted}
            style={[s.input, {minHeight: 90, textAlignVertical: 'top', paddingTop: 10}]}
          />
          <PrimaryButton label={busy ? 'Saving…' : 'Save grade'} onPress={() => void submitGrade()} />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.content}>
      <ScreenHeader title="Grading queue" onBack={onBack} />
      {loading && !rows.length ? (
        <ActivityIndicator color={colors.blue700} style={s.spinner} />
      ) : error && !rows.length ? (
        <Text style={s.err}>{error}</Text>
      ) : rows.length === 0 ? (
        <View style={s.empty}><Text style={s.muted}>No submissions in the grading queue.</Text></View>
      ) : (
        rows.map(row => (
          <ListRow
            key={row.id}
            title={row.title}
            detail={`${row.learner?.fullName ?? 'Learner'} · ${new Date(row.submittedAt).toLocaleDateString()}`}
            badge={row.status.replaceAll('_', ' ')}
            onPress={() => {
              setActive(row);
              setScore(row.score != null ? String(row.score) : '');
              setFeedback(row.feedback ?? '');
            }}
          />
        ))
      )}
      <PrimaryButton label={loading ? 'Refreshing…' : 'Refresh grading queue'} outline onPress={() => void load()} />
    </ScrollView>
  );
}

export function QuizScreen({onBack, onResult}: {onBack: () => void; onResult: () => void}) { const [selected, setSelected] = useState(''); return <ScrollView contentContainerStyle={s.content}><ScreenHeader title="Module 2 quiz" onBack={onBack} /><Text style={s.muted}>Question 3 of 10</Text><View style={s.progress}><View style={s.progressFill} /></View><Text style={s.question}>Which function looks up a value in the first column of a range?</Text>{['XLOOKUP', 'VLOOKUP', 'HLOOKUP', 'INDEX'].map(option => <Pressable key={option} onPress={() => setSelected(option)} style={[s.option, selected === option && s.selected]}><Text style={s.radio}>{selected === option ? 'O' : 'o'}</Text><Text style={s.optionText}>{option}</Text></Pressable>)}<PrimaryButton label="Next question" onPress={onResult} /><PrimaryButton label="Save and exit" outline onPress={onBack} /></ScrollView>; }
export function CheckoutScreen({onReceipt}: {onReceipt: () => void}) { const load = useCallback(() => paymentsApi.checkout('demo-course', 'card'), []); const api = useApi(load, false); return <ScrollView contentContainerStyle={s.content}><ScreenHeader title="Checkout" /><Text style={s.intro}>Payment method</Text>{['Card', 'Bank transfer', 'Wallet'].map((method, i) => <View key={method} style={[s.option, i === 0 && s.selected]}><Text style={s.radio}>{i === 0 ? 'O' : 'o'}</Text><Text style={s.optionText}>{method}</Text></View>)}<View style={s.summary}><Text style={s.cardTitle}>Order summary</Text></View><PrimaryButton label="Continue" onPress={() => {void api.refresh(); onReceipt();}} /></ScrollView>; }
export function NotificationsScreen({onBack}: {onBack: () => void}) { const load = useCallback(() => notificationsApi.list(), []); const api = useApi(load, false); const items = api.data?.data || []; return <ScrollView contentContainerStyle={s.content}><ScreenHeader title="Notifications" onBack={onBack} />{items.map(item => <ListRow key={item.id} title={item.title} detail={item.body} badge={item.read ? undefined : 'New'} onPress={() => void notificationsApi.markRead(item.id)} />)}<PrimaryButton label="Refresh notifications" outline onPress={() => void api.refresh()} /></ScrollView>; }

const s = StyleSheet.create({
  content: {padding: 16, paddingBottom: 32},
  spinner: {marginVertical: 28},
  err: {color: colors.danger, marginVertical: 14, fontSize: 13},
  empty: {padding: 24, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sandLine, alignItems: 'center', marginBottom: 14},
  module: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 14, marginBottom: 16},
  moduleTitle: {fontSize: 15, color: colors.ink, fontWeight: '800', marginBottom: 6},
  label: {fontSize: 12, color: colors.ink, fontWeight: '700', marginTop: 10, marginBottom: 6},
  input: {minHeight: 46, borderWidth: 1, borderColor: colors.sandLine, borderRadius: 10, paddingHorizontal: 12, color: colors.ink, backgroundColor: colors.cream, marginBottom: 8},
  add: {height: 44, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.blue600, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 10},
  link: {fontSize: 12, color: colors.blue700, fontWeight: '700'},
  muted: {fontSize: 13, color: colors.muted},
  progress: {height: 6, backgroundColor: colors.line, borderRadius: 3, marginVertical: 14},
  progressFill: {height: 6, width: '30%', backgroundColor: colors.blue700, borderRadius: 3},
  question: {fontSize: 19, lineHeight: 25, color: colors.ink, fontWeight: '800', marginBottom: 16},
  option: {minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: 10, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 10, backgroundColor: colors.white},
  selected: {borderColor: colors.blue700, backgroundColor: colors.blue50},
  radio: {fontSize: 18, color: colors.blue700, marginRight: 10},
  optionText: {fontSize: 14, color: colors.ink, fontWeight: '600'},
  intro: {fontSize: 16, color: colors.muted, marginBottom: 14},
  summary: {backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line, padding: 16, marginTop: 10},
  cardTitle: {fontSize: 14, color: colors.ink, fontWeight: '700'},
});
