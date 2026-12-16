import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {errorCodes, isErrorWithCode, pick as pickFile, types} from '@react-native-documents/picker';
import {assignmentApi, uploadsApi, type AssignmentApi, type PickedFile} from '../../api/endpoints';
import {Icon} from '../../components/Icon';
import {PrimaryAction, TitleBar} from '../../components/Layout';
import {EmptyState} from '../../components/States';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {haptic} from '../../theme/system';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};
const MAX_MB = 25;
type Picked = PickedFile & {mb: number};
const sizeLabel = (mb: number) => (mb < 1 ? `${Math.max(1, Math.round(mb * 1024))} KB` : `${Math.round(mb)} MB`);
const tips = ['Save the document without large embedded media', 'Compress it into a ZIP file', 'Share a link instead, in the note'];

const fmtDue = (iso: string | null) =>
  iso ? `Due ${new Date(iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})}` : 'No due date';

export function AssessmentScreen({assignmentId, onBack, onSubmitted}: {assignmentId?: string; onBack: () => void; onSubmitted?: () => void}) {
  const [data, setData] = useState<AssignmentApi | null>(null);
  const [loading, setLoading] = useState(!!assignmentId);
  const [error, setError] = useState('');
  const [file, setFile] = useState<Picked>();
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!assignmentId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setData(await assignmentApi.get(assignmentId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load assignment.');
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshControl = usePullToRefresh(load);

  const tooBig = !!file && file.mb > MAX_MB;

  const pick = async () => {
    try {
      const [res] = await pickFile({type: [types.pdf, types.xlsx, types.xls, types.csv, types.zip, types.docx, types.doc, types.images]});
      LayoutAnimation.easeInEaseOut();
      const picked: Picked = {
        uri: res.uri,
        name: res.name ?? 'submission',
        type: res.type ?? 'application/octet-stream',
        size: res.size ?? 0,
        mb: (res.size ?? 0) / 1024 / 1024,
      };
      if (picked.mb > MAX_MB) haptic.warning();
      else haptic.success();
      setFile(picked);
    } catch (e) {
      if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) {
        Alert.alert('Could not open the file', 'Try choosing it again.');
      }
    }
  };

  const remove = () => {
    LayoutAnimation.easeInEaseOut();
    setFile(undefined);
  };

  const submit = async () => {
    if (!assignmentId || submitting || tooBig || (!file && !note.trim())) return;
    setSubmitting(true);
    try {
      const uploadIds: string[] = [];
      if (file) {
        const id = await uploadsApi.upload(file, 'assignment_submission', assignmentId);
        uploadIds.push(id);
      }
      await assignmentApi.submit(assignmentId, {uploadIds, note: note.trim()});
      setFile(undefined);
      setNote('');
      onSubmitted?.();
      haptic.success();
      Alert.alert('Assignment submitted', 'Your submission has been sent to your instructor.');
      await load();
    } catch (e) {
      Alert.alert('Could not submit assignment', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const attemptsLabel = data
    ? `${data.attemptsUsed} used${data.maxAttempts === null ? '' : ` of ${data.maxAttempts}`}`
    : '';
  const attemptsExhausted = !!data && data.maxAttempts !== null && data.attemptsUsed >= data.maxAttempts;

  return (
    <View style={styles.screen}>
      <TitleBar title="Assignment" onBack={onBack} />
      <ScrollView refreshControl={refreshControl} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!assignmentId ? (
          <EmptyState title="No assignment selected" message="Open an assignment lesson from your course to submit work." />
        ) : loading ? (
          <ActivityIndicator color={colors.blue700} style={{marginTop: 40}} />
        ) : error && !data ? (
          <EmptyState title="Could not load assignment" message={error} actionLabel="Try again" onAction={() => void load()} />
        ) : data ? (
          <>
            <Text style={[font, styles.title]}>{data.title}</Text>
            <View style={styles.meta}>
              <View style={styles.pill}>
                <Icon name="clock" size={14} color={colors.ink} />
                <Text style={[font, styles.pillText]}>{fmtDue(data.dueAt)}</Text>
              </View>
              <View style={styles.pill}>
                <Text style={[font, styles.pillText]}>{attemptsLabel}</Text>
              </View>
            </View>
            {!!data.brief && <Text style={[font, styles.body]}>{data.brief}</Text>}

            <Text style={[font, styles.section]}>Your submission</Text>
            {file ? (
              <View style={[styles.file, tooBig && styles.fileFailed]}>
                <View style={styles.fileRow}>
                  <View style={styles.fileIcon}>
                    <Icon name="file" size={20} color={tooBig ? colors.danger : colors.blue700} />
                  </View>
                  <View style={styles.fileCopy}>
                    <Text style={[font, styles.fileName]} numberOfLines={1}>{file.name}</Text>
                    <Text style={[font, styles.fileSize]}>{sizeLabel(file.mb)}</Text>
                  </View>
                  <Pressable onPress={remove} hitSlop={12} accessibilityRole="button" accessibilityLabel="Remove file">
                    <Icon name="close" size={18} color={colors.muted} />
                  </Pressable>
                </View>
                {tooBig && (
                  <View style={styles.fileError} accessibilityRole="alert">
                    <Icon name="alert" size={16} color={colors.danger} />
                    <Text style={[font, styles.fileErrorText]}>The file is over the {MAX_MB} MB limit.</Text>
                  </View>
                )}
              </View>
            ) : (
              <Pressable onPress={pick} style={({pressed}) => [styles.drop, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Upload your file">
                <View style={styles.dropIcon}>
                  <Icon name="upload" size={24} color={colors.blue700} />
                </View>
                <Text style={[font, styles.dropTitle]}>Tap to attach a file (optional)</Text>
                <Text style={[font, styles.dropHint]}>PDF, DOCX, XLSX, CSV, ZIP or image · up to {MAX_MB} MB</Text>
              </Pressable>
            )}

            {tooBig && (
              <>
                <Text style={[font, styles.tryTitle]}>Try this</Text>
                {tips.map(tip => (
                  <View key={tip} style={styles.tip}>
                    <View style={styles.bullet} />
                    <Text style={[font, styles.tipText]}>{tip}</Text>
                  </View>
                ))}
                <View style={styles.smaller}>
                  <PrimaryAction label="Choose a smaller file" outline onPress={pick} />
                </View>
              </>
            )}

            <Text style={[font, styles.label]}>Written response or note</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Write your response or add a note for your instructor"
              placeholderTextColor={colors.muted}
              multiline
              style={[font, styles.note]}
            />

            <PrimaryAction
              label={submitting ? 'Submitting…' : attemptsExhausted ? 'Attempt limit reached' : 'Submit assignment'}
              disabled={submitting || attemptsExhausted || tooBig || (!file && !note.trim())}
              onPress={() => void submit()}
            />

            {data.mySubmissions.length > 0 && (
              <View style={styles.historyWrap}>
                <Text style={[font, styles.section]}>Previous submissions</Text>
                {data.mySubmissions.map(sub => (
                  <View key={sub.id} style={styles.subCard}>
                    <View style={styles.subHead}>
                      <Text style={[font, styles.subTitle]}>Attempt {sub.attemptNo}</Text>
                      <Text style={[font, styles.subStatus]}>{sub.status}</Text>
                    </View>
                    {sub.score !== null && (
                      <Text style={[font, styles.subScore]}>
                        Score: {sub.score}{sub.maxScore ? ` / ${sub.maxScore}` : ''}
                      </Text>
                    )}
                    {!!sub.feedback && <Text style={[font, styles.subFeedback]}>{sub.feedback}</Text>}
                  </View>
                ))}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  content: {padding: spacing.screen, paddingBottom: 32},
  title: {fontSize: type.title, color: colors.ink, fontFamily: fonts.display},
  meta: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  pill: {flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.blue50, borderWidth: 1, borderColor: colors.blue100},
  pillText: {fontSize: type.caption, color: colors.ink, fontFamily: fonts.bold},
  body: {fontSize: type.label, color: colors.ink, lineHeight: 22, marginTop: 14},
  section: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.display, marginTop: 24, marginBottom: 12},
  drop: {alignItems: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.blue600, borderRadius: radius.card, backgroundColor: colors.white, paddingVertical: 28, paddingHorizontal: 16, gap: 8},
  dropIcon: {width: 52, height: 52, borderRadius: 26, backgroundColor: colors.blue100, alignItems: 'center', justifyContent: 'center'},
  dropTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  dropHint: {fontSize: type.caption, color: colors.muted, textAlign: 'center'},
  pressed: {opacity: 0.85},
  file: {borderWidth: 1, borderColor: colors.sandLine, borderRadius: radius.card, backgroundColor: colors.white, padding: 14},
  fileFailed: {borderColor: colors.danger, backgroundColor: colors.dangerSoft},
  fileRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  fileIcon: {width: 40, height: 40, borderRadius: 10, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine, alignItems: 'center', justifyContent: 'center'},
  fileCopy: {flex: 1},
  fileName: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  fileSize: {fontSize: type.caption, color: colors.muted, marginTop: 2},
  fileError: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12},
  fileErrorText: {flex: 1, fontSize: type.caption, color: colors.danger, fontFamily: fonts.semibold},
  tryTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold, marginTop: 20, marginBottom: 8},
  tip: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6},
  bullet: {width: 5, height: 5, borderRadius: 3, backgroundColor: colors.ink},
  tipText: {flex: 1, fontSize: type.small, color: colors.ink},
  smaller: {marginTop: 14},
  label: {fontSize: type.small, color: colors.ink, fontFamily: fonts.bold, marginTop: 22, marginBottom: 8},
  note: {minHeight: 84, borderRadius: radius.field, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 14, fontSize: type.body, color: colors.ink, textAlignVertical: 'top', marginBottom: 14},
  historyWrap: {marginTop: 8},
  subCard: {backgroundColor: colors.white, borderRadius: radius.card, borderWidth: 1, borderColor: colors.sandLine, padding: 14, marginBottom: 10},
  subHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  subTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  subStatus: {fontSize: type.caption, color: colors.blue700, fontFamily: fonts.bold, textTransform: 'capitalize'},
  subScore: {fontSize: type.small, color: colors.ink, fontFamily: fonts.semibold, marginTop: 6},
  subFeedback: {fontSize: type.small, color: colors.muted, marginTop: 4, lineHeight: 20},
});
