import React, {useCallback, useEffect, useState} from 'react';
import {Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {instructorApi, type InstructorCourseItem} from '../../api/endpoints';
import {ListRow, PrimaryButton, ScreenHeader} from '../../components/Primitives';
import {Skeleton} from '../../components/Skeleton';
import {LoadFailed, SceneEmpty} from '../../components/States';
import {colors, fonts} from '../../theme/tokens';

export function CoursesScreen({onSetup}: {onSetup: (course?: InstructorCourseItem) => void}) {
  const [filter, setFilter] = useState('All');
  const [courses, setCourses] = useState<InstructorCourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instructorApi.courses();
      setCourses(res.data);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = courses.filter(c => {
    if (filter === 'All') return true;
    return c.status.toLowerCase() === filter.toLowerCase();
  });

  const handleCreate = async () => {
    const trimmed = newTitle.trim();
    if (trimmed.length < 3) {
      Alert.alert('Course title required', 'Enter at least 3 characters for your course title.');
      return;
    }
    setBusy(true);
    try {
      const created = await instructorApi.createCourse(trimmed);
      setNewTitle('');
      setCreating(false);
      await load();
      onSetup(created);
    } catch (e) {
      Alert.alert('Could not create course', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="INSTRUCTOR" title="My courses" />
      <View style={styles.chips}>
        {['All', 'Published', 'Draft', 'In_review'].map(value => (
          <Pressable key={value} onPress={() => setFilter(value)} style={[styles.chip, filter === value && styles.active]}>
            <Text style={[styles.chipText, filter === value && styles.activeText]}>{value.replace('_', ' ')}</Text>
          </Pressable>
        ))}
      </View>

      {creating && (
        <View style={styles.createCard}>
          <Text style={styles.createLabel}>New course title</Text>
          <TextInput
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="e.g. Practical Customer Service"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <PrimaryButton label={busy ? 'Creating…' : 'Create course'} onPress={() => void handleCreate()} />
        </View>
      )}

      {loading && !courses.length ? (
        <Skeleton shape="rows" />
      ) : error && !courses.length ? (
        <LoadFailed error={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        filter === 'All' ? (
          <SceneEmpty
            scene="teacherBoard"
            title="Create your first course"
            message="Start with a title. You can add lessons, quizzes and pricing afterwards."
            action={{label: 'Create course', icon: 'add', onPress: () => setCreating(true)}}
          />
        ) : (
          <SceneEmpty scene="learnerPythonClass" title="Nothing in this view" message="No courses match this filter yet. Try another one." />
        )
      ) : (
        filtered.map(course => (
          <ListRow
            key={course.id}
            title={course.title}
            detail={`${course.lessonCount ?? 0} lessons · ${course.learnersCount ?? 0} learners`}
            icon="book"
            badge={course.status.replaceAll('_', ' ')}
            onPress={() => onSetup(course)}
          />
        ))
      )}

      <PrimaryButton icon={creating ? 'close' : 'add'} label={creating ? 'Close form' : 'Create course'} onPress={() => setCreating(c => !c)} />
      <PrimaryButton icon="refresh" label={loading ? 'Refreshing…' : 'Refresh course list'} outline onPress={() => void load()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 16, paddingBottom: 32},
  spinner: {marginVertical: 28},
  error: {color: colors.danger, marginVertical: 14, fontSize: 13},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16},
  chip: {borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.white},
  active: {backgroundColor: colors.ink, borderColor: colors.ink},
  chipText: {fontSize: 12, color: colors.ink, fontFamily: fonts.semibold},
  activeText: {color: colors.onAccent},
  createCard: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine, borderRadius: 14, padding: 14, marginBottom: 16},
  createLabel: {fontSize: 12, color: colors.ink, fontWeight: '700', marginBottom: 8},
  input: {minHeight: 46, borderWidth: 1, borderColor: colors.sandLine, borderRadius: 10, paddingHorizontal: 12, color: colors.ink, backgroundColor: colors.cream},
  emptyBox: {padding: 24, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sandLine, alignItems: 'center', marginBottom: 12},
  emptyText: {fontSize: 13, color: colors.muted},
});
