import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {instructorApi, type InstructorDashboardData, type InstructorSubmissionItem} from '../../api/endpoints';
import {ApiConnectionBanner} from '../../components/ApiConnectionBanner';
import {ListRow, PrimaryButton, ScreenHeader} from '../../components/Primitives';
import {colors, fonts} from '../../theme/tokens';

export function InstructorDashboardScreen({onOpenGrading}: {onOpenGrading: () => void}) {
  const [range, setRange] = useState<'7d' | '30d'>('30d');
  const [data, setData] = useState<InstructorDashboardData | null>(null);
  const [submissions, setSubmissions] = useState<InstructorSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, subs] = await Promise.all([
        instructorApi.dashboard(range),
        instructorApi.submissions().catch(() => ({data: [] as InstructorSubmissionItem[]})),
      ]);
      setData(dash);
      setSubmissions(subs.data.slice(0, 5));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load instructor dashboard.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  const points = data?.engagement ?? [];
  const maxVal = Math.max(1, ...points.map(p => p.value));
  const metrics = [
    ['Active learners', String(data?.activeLearners?.value ?? 0), range === '7d' ? 'Last 7 days' : 'Last 30 days'],
    ['Completion', `${data?.completion?.value ?? 0}%`, 'Server-reported'],
    ['Work to grade', String(data?.toGrade?.count ?? 0), 'Awaiting feedback'],
    ['Overdue grading', String(data?.toGrade?.overdue ?? 0), 'Needs attention'],
  ];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="INSTRUCTOR" title="Dashboard" />
      <ApiConnectionBanner />

      <View style={styles.rangeRow}>
        {(['7d', '30d'] as const).map(r => (
          <Pressable key={r} onPress={() => setRange(r)} style={[styles.chip, range === r && styles.chipOn]}>
            <Text style={[styles.chipText, range === r && styles.chipTextOn]}>
              {r === '7d' ? 'Last 7 days' : 'Last 30 days'}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading && !data ? (
        <ActivityIndicator color={colors.blue700} style={styles.spinner} />
      ) : error && !data ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <>
          <View style={styles.grid}>
            {metrics.map(item => (
              <View key={item[0]} style={styles.metric}>
                <Text style={styles.label}>{item[0]}</Text>
                <Text style={styles.value}>{item[1]}</Text>
                <Text style={styles.note}>{item[2]}</Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Learner engagement ({range === '7d' ? '7 days' : '30 days'})</Text>
            {points.length > 0 ? (
              <View style={styles.chart}>
                {points.slice(-10).map(point => (
                  <View key={point.date} style={styles.track}>
                    <View style={[styles.bar, {height: Math.max(4, Math.round((point.value / maxVal) * 80))}]} />
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyChart}>No engagement activity recorded in this period.</Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Grading queue</Text>
            <Pressable onPress={onOpenGrading} style={styles.linkBtn}>
              <Text style={styles.link}>See all →</Text>
            </Pressable>
          </View>

          {submissions.length > 0 ? (
            submissions.map(sub => (
              <ListRow
                key={sub.id}
                title={sub.title}
                detail={`${sub.learner?.fullName ?? 'Learner'} · ${new Date(sub.submittedAt).toLocaleDateString()}`}
                badge={sub.status.replaceAll('_', ' ')}
                onPress={onOpenGrading}
              />
            ))
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyChart}>No submissions waiting for review.</Text>
            </View>
          )}
        </>
      )}

      <PrimaryButton label={loading ? 'Refreshing…' : 'Refresh dashboard'} outline onPress={() => void load()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 16, paddingBottom: 32},
  spinner: {marginVertical: 32},
  error: {color: colors.danger, marginVertical: 14, fontSize: 13},
  rangeRow: {flexDirection: 'row', gap: 8, marginBottom: 16},
  chip: {borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.white},
  chipOn: {backgroundColor: colors.ink, borderColor: colors.ink},
  chipText: {fontSize: 12, color: colors.ink, fontFamily: fonts.semibold},
  chipTextOn: {color: colors.white},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24},
  metric: {width: '47.8%', minHeight: 92, padding: 12, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line},
  label: {fontSize: 12, color: colors.muted, marginBottom: 8},
  value: {fontSize: 24, color: colors.ink, fontWeight: '800'},
  note: {fontSize: 11, color: colors.blue700, marginTop: 4},
  card: {backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 24},
  cardTitle: {fontSize: 14, color: colors.ink, fontWeight: '700'},
  chart: {height: 112, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 18},
  track: {height: 84, width: 20, justifyContent: 'flex-end', backgroundColor: colors.blue50, borderRadius: 5},
  bar: {width: '100%', backgroundColor: colors.blue600, borderRadius: 5},
  emptyChart: {fontSize: 13, color: colors.muted, marginTop: 10},
  emptyBox: {padding: 16, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sandLine, alignItems: 'center', marginBottom: 14},
  section: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10},
  sectionTitle: {fontSize: 18, color: colors.ink, fontWeight: '800'},
  linkBtn: {minHeight: 36, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, justifyContent: 'center'},
  link: {fontSize: 12, color: colors.blue700, fontWeight: '700'},
});
