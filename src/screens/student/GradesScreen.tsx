import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {accountApi, type GradeItemApi} from '../../api/endpoints';
import {session} from '../../api/session';
import {Icon} from '../../components/Icon';
import {ChalkCard, ProgressBar} from '../../components/Chalkboard';
import {TitleBar} from '../../components/Layout';
import {Rise} from '../../components/Motion';
import {EmptyState} from '../../components/States';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};

export function GradesScreen({onBack, onAssessment, onCourses}: {onBack: () => void; onAssessment: () => void; onCourses: () => void}) {
  const [items, setItems] = useState<GradeItemApi[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('All');
  const [loading, setLoading] = useState(session.isSignedIn());
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!session.isSignedIn()) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await accountApi.grades();
      setItems(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load grades.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshControl = usePullToRefresh(load);

  const courseNames = useMemo(
    () => ['All', ...Array.from(new Set(items.map(i => i.courseTitle).filter(Boolean)))],
    [items],
  );
  const filtered = useMemo(
    () => (selectedCourse === 'All' ? items : items.filter(i => i.courseTitle === selectedCourse)),
    [items, selectedCourse],
  );
  const graded = filtered.filter(i => i.status === 'graded' && i.scorePct != null);
  const overall = graded.length
    ? Math.round(graded.reduce((sum, i) => sum + (i.scorePct ?? 0), 0) / graded.length)
    : 0;

  return (
    <View style={styles.screen}>
      <TitleBar title="Grades" onBack={onBack} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.blue700} />
        </View>
      ) : error ? (
        <EmptyState icon="alert" title="Could not load grades" message={error} actionLabel="Try again" onAction={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="chart"
          title="No grades yet"
          message={'Finish a quiz or assignment\nand your score will appear here.'}
          actionLabel="Go to my courses"
          onAction={onCourses}
        />
      ) : (
        <ScrollView refreshControl={refreshControl} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {courseNames.length > 2 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {courseNames.map(c => (
                <Pressable
                  key={c}
                  onPress={() => setSelectedCourse(c)}
                  style={[styles.chip, selectedCourse === c && styles.chipOn]}>
                  <Text style={[font, styles.chipText, selectedCourse === c && styles.chipTextOn]}>{c}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <Rise delay={60}>
            <ChalkCard style={styles.overall}>
              <Text style={[font, styles.overallLabel]}>Overall grade</Text>
              <Text style={[font, styles.overallValue]}>{graded.length ? `${overall}%` : '—'}</Text>
              <ProgressBar value={overall} track="rgba(254, 249, 242, 0.25)" fill={colors.sky} height={8} />
            </ChalkCard>
          </Rise>

          <Rise delay={140}>
            <Text style={[font, styles.section]}>Breakdown ({filtered.length})</Text>
          </Rise>
          {filtered.map((item, i) => {
            const pending = item.status === 'pending' || item.scorePct == null;
            const scoreLabel = pending
              ? 'Pending'
              : item.score != null && item.maxScore != null
              ? `${item.score}/${item.maxScore} (${item.scorePct}%)`
              : `${item.scorePct}%`;
            const isAssignment = item.itemType === 'assignment';
            const row = (
              <>
                <View style={styles.copy}>
                  <Text style={[font, styles.rowTitle]}>{item.title}</Text>
                  <Text style={[font, styles.rowKind]}>
                    {item.courseTitle} · {item.itemType.replaceAll('_', ' ')}
                  </Text>
                </View>
                <Text style={[font, styles.score, pending && styles.scorePending]}>{scoreLabel}</Text>
                {isAssignment && <Icon name="next" size={18} color={colors.muted} />}
              </>
            );
            return (
              <Rise key={item.id} delay={180 + i * 50}>
                {isAssignment ? (
                  <Pressable onPress={onAssessment} style={({pressed}) => [styles.row, pressed && styles.pressed]} accessibilityRole="button">
                    {row}
                  </Pressable>
                ) : (
                  <View style={styles.row}>{row}</View>
                )}
              </Rise>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  content: {padding: spacing.screen, paddingBottom: 28},
  chips: {gap: 8, paddingBottom: 14},
  chip: {paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white},
  chipOn: {backgroundColor: colors.blue700, borderColor: colors.blue700},
  chipText: {fontSize: type.caption, color: colors.ink, fontFamily: fonts.semibold},
  chipTextOn: {color: colors.onAccent, fontFamily: fonts.bold},
  overall: {marginBottom: 6},
  overallLabel: {fontSize: type.small, color: colors.chalkText, opacity: 0.85},
  overallValue: {fontSize: 52, color: colors.chalkText, fontFamily: fonts.bold, marginVertical: 6, marginBottom: 14},
  section: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.display, marginTop: 22, marginBottom: 8},
  row: {flexDirection: 'row', alignItems: 'center', minHeight: 64, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 12},
  pressed: {opacity: 0.7},
  copy: {flex: 1},
  rowTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  rowKind: {fontSize: type.caption, color: colors.muted, marginTop: 3, textTransform: 'capitalize'},
  score: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  scorePending: {color: colors.muted},
});
