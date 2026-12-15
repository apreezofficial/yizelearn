import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, View} from 'react-native';
import {adminApi, type AdminDashboardData} from '../../api/endpoints';
import {ListRow, PrimaryButton, ScreenHeader} from '../../components/Primitives';
import {colors} from '../../theme/tokens';

export function AdminDashboardScreen({onInstructor}: {onInstructor: () => void}) {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminApi.dashboard());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const metrics = [
    ['People on platform', String(data?.totalUsers ?? 0), 'Registered accounts'],
    ['New people (7d)', String(data?.newUsers7d ?? 0), 'Last 7 days'],
    ['Courses to review', String(data?.courses?.inReview ?? 0), 'Awaiting review'],
    ['Open tickets', String(data?.tickets?.open ?? 0), 'Support queue'],
  ];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="ADMINISTRATOR" title="Dashboard" />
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
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Needs attention</Text>
          </View>
          {data?.attention?.length ? (
            data.attention.map((item, i) => (
              <ListRow key={i} title={item.title} detail={item.subtitle} badge="Action" />
            ))
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No urgent items right now.</Text>
            </View>
          )}
        </>
      )}
      <PrimaryButton label={loading ? 'Refreshing…' : 'Refresh admin data'} outline onPress={() => void load()} />
      <PrimaryButton label="Switch to Instructor workspace" outline onPress={onInstructor} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 16, paddingBottom: 32},
  spinner: {marginVertical: 28},
  error: {color: colors.danger, marginVertical: 14, fontSize: 13},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24},
  metric: {width: '47.8%', minHeight: 92, padding: 12, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line},
  label: {fontSize: 12, color: colors.muted, marginBottom: 8},
  value: {fontSize: 24, color: colors.ink, fontWeight: '800'},
  note: {fontSize: 11, color: colors.blue700, marginTop: 4},
  section: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8},
  sectionTitle: {fontSize: 18, color: colors.ink, fontWeight: '800'},
  emptyBox: {padding: 20, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sandLine, alignItems: 'center', marginBottom: 14},
  emptyText: {fontSize: 13, color: colors.muted},
});
