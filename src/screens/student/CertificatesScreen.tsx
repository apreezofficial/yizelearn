import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Linking, ScrollView, Share, StyleSheet, Text, View} from 'react-native';
import {accountApi, type CertificateItem} from '../../api/endpoints';
import {session} from '../../api/session';
import {CertificateTemplate} from '../../components/CertificateTemplate';
import {PrimaryAction, TitleBar} from '../../components/Layout';
import {Rise} from '../../components/Motion';
import {EmptyState} from '../../components/States';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {colors, fonts, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};

export function CertificatesScreen({onBack, onLearn}: {onBack: () => void; onLearn: () => void}) {
  const [items, setItems] = useState<CertificateItem[]>([]);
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
      const res = await accountApi.certificates();
      setItems(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load certificates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshControl = usePullToRefresh(load);

  const downloadPdf = async (cert: CertificateItem) => {
    try {
      const res = await accountApi.certificateDownload(cert.id);
      await Linking.openURL(res.downloadUrl);
    } catch (e) {
      Alert.alert('Download unavailable', e instanceof Error ? e.message : 'Try again shortly.');
    }
  };

  return (
    <View style={styles.screen}>
      <TitleBar title="Certificates" onBack={onBack} />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.blue700} />
        </View>
      ) : error ? (
        <EmptyState icon="alert" title="Could not load certificates" message={error} actionLabel="Try again" onAction={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="award"
          title="No certificates yet"
          message={'To earn a certificate, finish all lessons,\npass the required assessments, attend\nthe revision class, and get instructor sign-off.'}
          actionLabel="Continue learning"
          onAction={onLearn}
        />
      ) : (
        <ScrollView refreshControl={refreshControl} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {items.map((cert, i) => (
            <Rise key={cert.id} delay={i * 80} style={styles.certBlock}>
              <CertificateTemplate learnerName={cert.learnerName} course={cert.courseTitle} />
              <Text style={[font, styles.meta]}>
                {cert.code} · Issued {new Date(cert.issuedAt).toLocaleDateString()}
                {cert.scorePct != null ? ` · ${cert.scorePct}%` : ''}
              </Text>
              <View style={styles.actions}>
                <View style={styles.half}>
                  <PrimaryAction
                    label="Share"
                    onPress={() =>
                      Share.share({
                        message: `I completed ${cert.courseTitle} on yizelearn! Verify: https://yizelearn.com/verify/${cert.code}`,
                      })
                    }
                  />
                </View>
                {cert.pdfReady && (
                  <View style={styles.half}>
                    <PrimaryAction label="Download PDF" outline onPress={() => void downloadPdf(cert)} />
                  </View>
                )}
              </View>
            </Rise>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  content: {padding: spacing.screen, paddingBottom: 28},
  certBlock: {marginBottom: 28},
  meta: {fontSize: type.caption, color: colors.muted, marginTop: 10, textAlign: 'center'},
  actions: {flexDirection: 'row', gap: 12, marginTop: 14},
  half: {flex: 1},
});
