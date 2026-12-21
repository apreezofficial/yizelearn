import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import Video from 'react-native-video';
import {
  catalogApi,
  configApi,
  learningApi,
  type CertificationProgressApi,
  type CertificationRulesApi,
  type DiscussionThreadItem,
  type LessonDetailApi,
  type LessonResourceApi,
  type PlaybackInfo,
} from '../../api/endpoints';
import {toModules} from '../../api/mappers';
import type {Course, Lesson, Module} from '../../api/types';
import {RoundButton} from '../../components/Catalog';
import {AiTutorPanel} from '../../components/AiTutorPanel';
import {ChalkCard} from '../../components/Chalkboard';
import {Icon} from '../../components/Icon';
import {PrimaryAction} from '../../components/Layout';
import {EmptyState} from '../../components/States';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {haptic} from '../../theme/system';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

type Tab = 'Lessons' | 'Discussion' | 'Resources' | 'AI Tutor';
const tabs: Tab[] = ['Lessons', 'Discussion', 'Resources', 'AI Tutor'];
const font = {fontFamily: fonts.family};

type Props = {
  course?: Course;
  enrollmentId?: string;
  initialModules?: Module[];
  onRefresh?: () => Promise<unknown> | void;
  onProgressChange?: () => void;
  onCertificates?: () => void;
  onBack: () => void;
  onQuiz: (quizId: string) => void;
  onAssignment: (assignmentId: string) => void;
  onReport: () => void;
};

const CERT_STEP_LABELS: Record<string, string> = {
  learn: 'Complete all lessons',
  revision_class: 'Attend live revision class',
  assessments: 'Pass required assessments',
  certificate: 'Certificate issued',
};

export function CoursePlayerScreen({course, enrollmentId, initialModules, onRefresh, onProgressChange, onCertificates, onBack, onQuiz, onAssignment, onReport}: Props) {
  const [tab, setTab] = useState<Tab>('Lessons');
  const [modules, setModules] = useState<Module[]>(initialModules ?? []);
  const [activeLessonId, setActiveLessonId] = useState<string>('');
  const [lessonDetail, setLessonDetail] = useState<LessonDetailApi | null>(null);
  const [playback, setPlayback] = useState<PlaybackInfo | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [discussions, setDiscussions] = useState<DiscussionThreadItem[]>([]);
  const [resources, setResources] = useState<LessonResourceApi[]>([]);
  const [questionText, setQuestionText] = useState('');
  const [posting, setPosting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [courseDone, setCourseDone] = useState(false);
  const [certification, setCertification] = useState<CertificationProgressApi | null>(null);
  const [certRules, setCertRules] = useState<CertificationRulesApi | null>(null);
  const lastBeat = useRef<{at: number; pos: number}>({at: 0, pos: 0});

  const loadCurriculum = useCallback(async () => {
    if (!course?.id) return;
    try {
      const cur = await catalogApi.curriculum(course.id);
      const list = toModules(cur);
      setModules(list);
      const all = list.flatMap(m => m.lessons);
      const firstIncomplete = all.find(l => !l.completed) ?? all[0];
      setActiveLessonId(prev => prev || firstIncomplete?.id || '');
    } catch {
      /* keep current modules */
    }
  }, [course?.id]);

  const loadCertification = useCallback(async () => {
    if (!enrollmentId) return;
    try {
      const cert = await learningApi.certification(enrollmentId);
      setCertification(cert);
      if (cert.lessonsCompletedAt || cert.certificate) setCourseDone(true);
    } catch {
      /* optional */
    }
  }, [enrollmentId]);

  useEffect(() => {
    void loadCurriculum();
    void loadCertification();
    configApi.get().then(c => setCertRules(c.certification ?? null)).catch(() => {});
  }, [loadCurriculum, loadCertification]);

  const allLessons = modules.flatMap(m => m.lessons);
  const currentId = activeLessonId || allLessons[0]?.id || '';

  const loadLesson = useCallback(async (id: string) => {
    if (!id) return;
    setVideoLoading(true);
    setVideoError('');
    setPlayback(null);
    try {
      const detail = await learningApi.lessonDetail(id);
      setLessonDetail(detail);
      if (detail.state === 'completed') {
        setCompletedIds(prev => (prev.includes(id) ? prev : [...prev, id]));
      }
      if (detail.type === 'video') {
        try {
          setPlayback(await learningApi.playback(id));
        } catch (e) {
          setVideoError(e instanceof Error ? e.message : 'Video could not load.');
        }
      }
      learningApi.lessonDiscussion(id).then(r => setDiscussions(r.data)).catch(() => setDiscussions([]));
      if (detail.hasResources) {
        learningApi.lessonResources(id).then(r => setResources(r.data)).catch(() => setResources([]));
      } else {
        setResources([]);
      }
    } catch (e) {
      setVideoError(e instanceof Error ? e.message : 'Could not load lesson.');
    } finally {
      setVideoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentId) void loadLesson(currentId);
  }, [currentId, loadLesson]);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadCurriculum(),
      loadCertification(),
      currentId ? loadLesson(currentId) : Promise.resolve(),
      onRefresh?.(),
    ]);
  }, [loadCurriculum, loadCertification, currentId, loadLesson, onRefresh]);

  const refreshControl = usePullToRefresh(refreshAll);

  const markComplete = async () => {
    if (!currentId || completing) return;
    setCompleting(true);
    try {
      const res = await learningApi.completeLesson(course?.id ?? '', currentId);
      setCompletedIds(prev => (prev.includes(currentId) ? prev : [...prev, currentId]));
      if (res?.certification) setCertification(res.certification);
      if (res?.courseCompleted) setCourseDone(true);
      haptic.success();
      await Promise.all([loadCurriculum(), loadLesson(currentId), loadCertification()]);
      onProgressChange?.();
      if (res?.courseCompleted) {
        const hasCert = !!res.certification?.certificate;
        Alert.alert(
          'Course completed!',
          hasCert
            ? `Congratulations! You finished ${course?.title ?? 'this course'} and earned your certificate (${res.certification?.certificate?.code}).`
            : `Congratulations! You finished 100% of ${course?.title ?? 'this course'}. Check your certificate status in Certificates.`,
          [
            ...(onCertificates ? [{text: 'View certificate', onPress: onCertificates}] : []),
            {text: 'OK', style: 'cancel' as const},
          ],
        );
      } else if (res) {
        Alert.alert('Progress saved', `Lesson marked complete (${res.courseProgressPct}% of course done).`);
      }
    } catch (e) {
      Alert.alert('Could not save progress', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setCompleting(false);
    }
  };

  const handleVideoProgress = (currentTime: number) => {
    if (!currentId) return;
    const now = Date.now();
    if (now - lastBeat.current.at < 15000) return;
    const delta = lastBeat.current.at === 0 ? 5 : Math.max(1, Math.min(60, Math.floor((now - lastBeat.current.at) / 1000)));
    lastBeat.current = {at: now, pos: currentTime};
    void learningApi.saveProgress(currentId, Math.floor(currentTime), delta).catch(() => {});
  };

  const postQuestion = async () => {
    if (!currentId || !questionText.trim() || posting) return;
    setPosting(true);
    try {
      await learningApi.postLessonDiscussion(currentId, questionText.trim());
      setQuestionText('');
      const r = await learningApi.lessonDiscussion(currentId);
      setDiscussions(r.data);
    } catch (e) {
      Alert.alert('Could not post question', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setPosting(false);
    }
  };

  const cookieHeader = playback?.cookies?.length
    ? {Cookie: playback.cookies.map(c => `${c.name}=${c.value}`).join('; ')}
    : undefined;

  const isCompleted = lessonDetail?.state === 'completed' || completedIds.includes(currentId);
  const activeIndex = allLessons.findIndex(l => l.id === currentId);
  const nextLessonId = lessonDetail?.nextLessonId || (activeIndex >= 0 ? allLessons[activeIndex + 1]?.id : undefined);
  const allLessonsCompleted = courseDone || (allLessons.length > 0 && allLessons.every(l => l.completed || completedIds.includes(l.id)));

  return (
    <View style={styles.screen}>
      <ScrollView refreshControl={refreshControl} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.video}>
          {videoLoading ? (
            <View style={styles.stageCenter}>
              <ActivityIndicator color={colors.onAccent} />
              <Text style={[font, styles.stageText]}>Loading lesson…</Text>
            </View>
          ) : playback ? (
            <Video
              key={playback.hlsUrl}
              source={{
                uri: playback.hlsUrl,
                ...(cookieHeader ? {headers: cookieHeader} : {}),
              }}
              style={styles.videoEl}
              controls
              resizeMode="contain"
              onProgress={({currentTime}) => handleVideoProgress(currentTime)}
              onEnd={() => {
                if (!isCompleted && lessonDetail?.type === 'video') {
                  void markComplete();
                }
              }}
              onError={() => {
                haptic.warning();
                setVideoError('This video stopped loading. Check your connection and try again.');
              }}
            />
          ) : (
            <View style={styles.stageCenter}>
              <Text style={[font, styles.failedTitle]}>
                {videoError || (lessonDetail?.type === 'quiz' ? 'Quiz lesson' : lessonDetail?.type === 'assignment' ? 'Assignment lesson' : 'Ready to learn')}
              </Text>
              {!!videoError && (
                <Pressable onPress={() => void loadLesson(currentId)} style={styles.retryBtn}>
                  <Text style={[font, styles.retryText]}>Reload video</Text>
                </Pressable>
              )}
              {!videoError && !!lessonDetail?.quizId && (
                <Pressable onPress={() => onQuiz(lessonDetail.quizId!)} style={styles.retryBtn}>
                  <Text style={[font, styles.retryText]}>Open quiz</Text>
                </Pressable>
              )}
              {!videoError && !!lessonDetail?.assignmentId && (
                <Pressable onPress={() => onAssignment(lessonDetail.assignmentId!)} style={styles.retryBtn}>
                  <Text style={[font, styles.retryText]}>Open assignment</Text>
                </Pressable>
              )}
              {!videoError && lessonDetail?.type === 'document' && !!lessonDetail.document?.downloadUrl && (
                <Pressable onPress={() => Linking.openURL(lessonDetail.document!.downloadUrl)} style={styles.retryBtn}>
                  <Text style={[font, styles.retryText]}>Open {lessonDetail.document.fileName || 'document'}</Text>
                </Pressable>
              )}
            </View>
          )}
          <RoundButton icon="back" onPress={onBack} label="Back" style={styles.back} />
        </View>

        <View style={styles.body}>
          <Text style={[font, styles.lessonTitle]}>{lessonDetail?.title ?? course?.title ?? 'Lesson'}</Text>
          <Text style={[font, styles.meta]}>
            {lessonDetail?.module?.title ?? course?.title ?? ''}
            {allLessons.length > 0 && activeIndex >= 0 ? ` · Lesson ${activeIndex + 1} of ${allLessons.length}` : ''}
          </Text>

          {!!videoError && (
            <View style={styles.failedActions}>
              <View style={styles.half}><PrimaryAction label="Reload video" onPress={() => void loadLesson(currentId)} /></View>
              <View style={styles.half}><PrimaryAction label="Report a problem" outline onPress={onReport} /></View>
            </View>
          )}

          {(allLessonsCompleted || certification || certRules) && (
            <ChalkCard style={styles.board}>
              <Text style={[font, styles.boardTitle]}>
                {certification?.certificate
                  ? 'Certificate ready!'
                  : allLessonsCompleted
                    ? 'Lessons completed — certificate checklist'
                    : 'How to earn your certificate'}
              </Text>
              <Text style={[font, styles.pointText]}>
                {certification?.certificate
                  ? `Your certificate (${certification.certificate.code}) has been issued.`
                  : 'Complete every requirement below to unlock your certificate:'}
              </Text>
              {certification?.steps?.length ? (
                certification.steps.map(st => {
                  const done = st.status === 'done';
                  const label = CERT_STEP_LABELS[st.key] ?? st.key.replaceAll('_', ' ');
                  return (
                    <Text key={st.key} style={[font, styles.certStep]}>
                      {done ? '✓' : '○'} {label}{st.detail ? ` — ${st.detail}` : done ? ' (Done)' : ''}
                    </Text>
                  );
                })
              ) : certRules ? (
                <>
                  <Text style={[font, styles.certStep]}>{allLessonsCompleted ? '✓' : '○'} Finish all course lessons</Text>
                  {certRules.attendancePct > 0 && (
                    <Text style={[font, styles.certStep]}>○ Attend live revision class ({certRules.attendancePct}%+ attendance)</Text>
                  )}
                  {certRules.assessmentsRequired > 0 && (
                    <Text style={[font, styles.certStep]}>○ Pass {certRules.assessmentsRequired} required assessments</Text>
                  )}
                  {certRules.signoffRequired && (
                    <Text style={[font, styles.certStep]}>○ Receive instructor sign-off</Text>
                  )}
                </>
              ) : null}
              {onCertificates && (
                <View style={{marginTop: 12}}>
                  <PrimaryAction
                    label={certification?.certificate ? 'View my certificate' : 'Check certificates'}
                    onPress={onCertificates}
                  />
                </View>
              )}
            </ChalkCard>
          )}

          {lessonDetail?.boardNotes && lessonDetail.boardNotes.length > 0 && (
            <ChalkCard style={styles.board}>
              <Text style={[font, styles.boardTitle]}>On the board</Text>
              {lessonDetail.boardNotes.map((point, idx) => (
                <View key={idx} style={styles.point}>
                  <Icon name="check" size={18} color={colors.chalkText} />
                  <Text style={[font, styles.pointText]}>{point}</Text>
                </View>
              ))}
            </ChalkCard>
          )}

          <View style={styles.tabs}>
            {tabs.map(t => (
              <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]} accessibilityRole="tab" accessibilityState={{selected: tab === t}}>
                <Text style={[font, styles.tabText, tab === t && styles.tabTextOn]}>{t}</Text>
              </Pressable>
            ))}
          </View>

          {tab === 'Lessons' && (
            allLessons.length === 0 ? (
              <EmptyState title="No lessons yet" message="Lessons for this course will appear here." />
            ) : (
              modules.map(mod => (
                <View key={mod.id} style={styles.modGroup}>
                  <Text style={[font, styles.modHeading]}>{mod.title}</Text>
                  {mod.lessons.map((lesson: Lesson) => {
                    const done = lesson.completed || completedIds.includes(lesson.id);
                    const isCurrent = lesson.id === currentId;
                    return (
                      <Pressable
                        key={lesson.id}
                        onPress={() => {
                          if (isCurrent && lessonDetail?.quizId) {
                            onQuiz(lessonDetail.quizId);
                          } else if (isCurrent && lessonDetail?.assignmentId) {
                            onAssignment(lessonDetail.assignmentId);
                          } else {
                            setActiveLessonId(lesson.id);
                          }
                        }}
                        style={[styles.lesson, isCurrent && styles.lessonCurrent]}
                        accessibilityRole="button">
                        <View style={[styles.marker, done && styles.markerDone, isCurrent && styles.markerCurrent]}>
                          {done ? <Icon name="check" size={16} color={colors.onSky} /> : <Icon name="play" size={12} color={colors.blue700} />}
                        </View>
                        <View style={styles.lessonCopy}>
                          <Text style={[font, styles.rowTitle]}>{lesson.title}</Text>
                          <Text style={[font, styles.rowDetail]}>
                            {lesson.type}{lesson.durationMinutes ? ` · ${lesson.durationMinutes} min` : ''}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))
            )
          )}

          {tab === 'Discussion' && (
            <View>
              <View style={styles.askBox}>
                <TextInput
                  value={questionText}
                  onChangeText={setQuestionText}
                  placeholder="Ask a question about this lesson…"
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[font, styles.askInput]}
                />
                <PrimaryAction label={posting ? 'Posting…' : 'Post question'} onPress={() => void postQuestion()} />
              </View>
              {discussions.length === 0 ? (
                <EmptyState title="No discussion yet" message="Be the first to ask a question about this lesson." />
              ) : (
                discussions.map(d => (
                  <View key={d.id} style={styles.threadCard}>
                    <Text style={[font, styles.rowTitle]}>{d.title || d.author.fullName}</Text>
                    <Text style={[font, styles.rowDetail]}>{d.body}</Text>
                    <Text style={[font, styles.threadMeta]}>
                      {d.author.fullName} · {d.replyCount} {d.replyCount === 1 ? 'reply' : 'replies'}
                    </Text>
                  </View>
                ))
              )}
            </View>
          )}

          {tab === 'Resources' && (
            resources.length === 0 ? (
              <EmptyState title="No resources yet" message="The instructor has not added downloadable files for this lesson." />
            ) : (
              resources.map(file => (
                <Pressable key={file.id} onPress={() => Linking.openURL(file.downloadUrl)} style={styles.lesson}>
                  <View style={styles.marker}><Icon name="book" size={16} color={colors.blue700} /></View>
                  <View style={styles.lessonCopy}>
                    <Text style={[font, styles.rowTitle]}>{file.title}</Text>
                    <Text style={[font, styles.rowDetail]}>{file.fileName}</Text>
                  </View>
                </Pressable>
              ))
            )
          )}

          {tab === 'AI Tutor' && course?.id && (
            <AiTutorPanel
              courseId={course.id}
              courseTitle={course.title}
              lessonTitle={lessonDetail?.title}
            />
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {isCompleted ? (
          nextLessonId ? (
            <PrimaryAction
              label="Next lesson"
              onPress={() => setActiveLessonId(nextLessonId)}
            />
          ) : (
            <PrimaryAction label="Lesson completed ✓" disabled onPress={() => {}} />
          )
        ) : lessonDetail?.type === 'quiz' && lessonDetail.quizId ? (
          <PrimaryAction label="Take quiz to complete" onPress={() => onQuiz(lessonDetail.quizId!)} />
        ) : lessonDetail?.type === 'assignment' && lessonDetail.assignmentId ? (
          <PrimaryAction label="Submit assignment to complete" onPress={() => onAssignment(lessonDetail.assignmentId!)} />
        ) : (
          <PrimaryAction
            label={completing ? 'Saving…' : 'Mark as complete'}
            disabled={completing || !currentId}
            onPress={() => void markComplete()}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  content: {paddingBottom: 24},
  video: {width: '100%', aspectRatio: 16 / 9, backgroundColor: '#0A0F1A', overflow: 'hidden', justifyContent: 'center'},
  videoEl: {width: '100%', height: '100%'},
  stageCenter: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 10},
  stageText: {fontSize: type.small, color: colors.onAccent},
  back: {position: 'absolute', left: 14, top: 14, backgroundColor: colors.white},
  failedTitle: {fontSize: type.label, color: colors.onAccent, fontFamily: fonts.bold, textAlign: 'center'},
  retryBtn: {paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.blue700},
  retryText: {fontSize: type.small, color: colors.onAccent, fontFamily: fonts.bold},
  failedActions: {flexDirection: 'row', gap: 12, marginBottom: 22},
  half: {flex: 1},
  body: {paddingHorizontal: spacing.screen, paddingTop: 20},
  lessonTitle: {fontSize: type.title, color: colors.ink, fontFamily: fonts.bold},
  meta: {fontSize: type.small, color: colors.muted, marginTop: 6, marginBottom: 18},
  board: {marginBottom: 22},
  boardTitle: {fontSize: type.title, color: colors.chalkText, fontFamily: fonts.bold, marginBottom: 12},
  point: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10},
  pointText: {flex: 1, fontSize: type.label, color: colors.chalkText},
  certStep: {fontSize: type.small, color: colors.chalkText, opacity: 0.9, marginTop: 6},
  tabs: {flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line, marginBottom: 12, gap: 14},
  tab: {paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent'},
  tabOn: {borderBottomColor: colors.sky},
  tabText: {fontSize: type.label, color: colors.muted, fontFamily: fonts.semibold},
  tabTextOn: {color: colors.ink, fontFamily: fonts.bold},
  modGroup: {marginBottom: 14},
  modHeading: {fontSize: type.small, color: colors.muted, fontFamily: fonts.bold, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.6},
  lesson: {flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 6},
  lessonCurrent: {backgroundColor: colors.blue50, borderRadius: 10},
  marker: {width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: colors.sandLine, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  markerDone: {backgroundColor: colors.sky, borderColor: colors.sky},
  markerCurrent: {borderColor: colors.blue700, borderWidth: 2},
  lessonCopy: {flex: 1},
  rowTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  rowDetail: {fontSize: type.caption, color: colors.muted, marginTop: 3},
  askBox: {gap: 10, marginBottom: 18},
  askInput: {minHeight: 74, borderWidth: 1, borderColor: colors.sandLine, borderRadius: 12, padding: 12, color: colors.ink, backgroundColor: colors.white, textAlignVertical: 'top'},
  threadCard: {padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, marginBottom: 10},
  threadMeta: {fontSize: 11, color: colors.muted, marginTop: 8},
  footer: {paddingHorizontal: spacing.screen, paddingVertical: 14, backgroundColor: colors.barBg, borderTopWidth: 1, borderTopColor: colors.line},
});
