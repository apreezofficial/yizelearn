import React, {useCallback, useEffect, useState} from 'react';
import {Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {
  instructorApi,
  type AnnouncementItem,
  type DiscussionThreadDetail,
  type DiscussionThreadItem,
  type InstructorCourseItem,
  type InstructorStudentItem,
  type LiveSessionItem,
} from '../../api/endpoints';
import {MobileDateTimeField, formatMobileDateTime} from '../../components/DateTimePickerSheet';
import {LoadFailed, SceneEmpty} from '../../components/States';
import {Skeleton} from '../../components/Skeleton';
import {ListRow, PrimaryButton, ScreenHeader} from '../../components/Primitives';
import {colors, fonts, radius, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};

export function InstructorDiscussionsScreen({onBack}: {onBack: () => void}) {
  const [unanswered, setUnanswered] = useState(false);
  const [items, setItems] = useState<DiscussionThreadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<DiscussionThreadDetail | null>(null);
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instructorApi.discussions({unanswered});
      setItems(res.data);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [unanswered]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openThread = useCallback(async (id: string) => {
    setSelectedId(id);
    setDetail(null);
    setError(null);
    try {
      setDetail(await instructorApi.discussion(id));
    } catch (e) {
      setError(e);
    }
  }, []);

  const sendReply = async () => {
    if (!selectedId || !replyText.trim()) return;
    setBusy(true);
    try {
      await instructorApi.replyDiscussion(selectedId, replyText.trim());
      setReplyText('');
      await openThread(selectedId);
    } catch (e) {
      Alert.alert('Reply failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (selectedId) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="DISCUSSIONS" title={detail?.thread.title || 'Discussion thread'} onBack={() => setSelectedId(null)} />
        {!detail ? (
          error ? <LoadFailed error={error} onRetry={() => selectedId ? void openThread(selectedId) : undefined} /> : <Skeleton shape="rows" count={3} />
        ) : (
          <>
            <View style={styles.card}>
              <Text style={[font, styles.meta]}>{detail.thread.author.fullName} · {detail.thread.lessonTitle}</Text>
              <Text style={[font, styles.body]}>{detail.thread.body}</Text>
            </View>
            <Text style={[font, styles.sectionTitle]}>Replies ({detail.replies.length})</Text>
            {detail.replies.map(r => (
              <View key={r.id} style={[styles.card, r.isInstructor && styles.instructorReply]}>
                <View style={styles.rowBetween}>
                  <Text style={[font, styles.replyAuthor]}>{r.author.fullName}{r.isInstructor ? ' · Instructor' : ''}</Text>
                  {r.isMe && (
                    <Pressable
                      onPress={async () => {
                        await instructorApi.deleteReply(selectedId, r.id);
                        await openThread(selectedId);
                      }}
                      style={styles.smallBtn}>
                      <Text style={[font, styles.smallBtnText]}>Delete</Text>
                    </Pressable>
                  )}
                </View>
                <Text style={[font, styles.body]}>{r.body}</Text>
              </View>
            ))}
            <View style={styles.card}>
              <Text style={[font, styles.label]}>Post a reply</Text>
              <TextInput
                multiline
                value={replyText}
                onChangeText={setReplyText}
                placeholder="Write a helpful answer…"
                placeholderTextColor={colors.muted}
                style={styles.textarea}
              />
              <PrimaryButton label={busy ? 'Posting…' : 'Post reply'} onPress={() => void sendReply()} />
            </View>
          </>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="INSTRUCTOR" title="Discussions" onBack={onBack} />
      <View style={styles.chips}>
        <Pressable onPress={() => setUnanswered(false)} style={[styles.chip, !unanswered && styles.chipOn]}>
          <Text style={[font, styles.chipText, !unanswered && styles.chipTextOn]}>All questions</Text>
        </Pressable>
        <Pressable onPress={() => setUnanswered(true)} style={[styles.chip, unanswered && styles.chipOn]}>
          <Text style={[font, styles.chipText, unanswered && styles.chipTextOn]}>Unanswered only</Text>
        </Pressable>
      </View>
      {loading ? (
        <Skeleton shape="rows" />
      ) : error ? (
        <LoadFailed error={error} onRetry={() => void loadList()} />
      ) : items.length === 0 ? (
        <SceneEmpty scene="learnerLiveClass" title="No discussions right now" message="When learners ask questions in your lessons, they will show up here." />
      ) : (
        items.map(t => (
          <ListRow
            key={t.id}
            title={t.title || t.body.slice(0, 60)}
            detail={`${t.author.fullName} · ${t.lessonTitle} · ${t.replyCount} replies`}
            icon="discuss"
            badge={t.hasInstructorReply ? 'Answered' : 'Needs reply'}
            onPress={() => void openThread(t.id)}
          />
        ))
      )}
      <PrimaryButton icon="refresh" label="Refresh discussions" outline onPress={() => void loadList()} />
    </ScrollView>
  );
}

export function InstructorAnnouncementsScreen({onBack}: {onBack: () => void}) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [courses, setCourses] = useState<InstructorCourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [compose, setCompose] = useState(false);
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sendAt, setSendAt] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ann, crs] = await Promise.all([instructorApi.announcements(), instructorApi.courses()]);
      setItems(ann.data);
      setCourses(crs.data);
      if (!courseId && crs.data[0]?.id) setCourseId(crs.data[0].id);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    if (!courseId || title.trim().length < 3 || !body.trim()) {
      Alert.alert('Missing details', 'Choose a course and enter a title and message.');
      return;
    }
    setBusy(true);
    try {
      await instructorApi.createAnnouncement({
        courseId,
        title: title.trim(),
        body: body.trim(),
        ...(sendAt ? {sendAt} : {}),
      });
      setTitle('');
      setBody('');
      setSendAt('');
      setCompose(false);
      await load();
    } catch (e) {
      Alert.alert('Could not send', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="INSTRUCTOR" title="Announcements" onBack={onBack} />
      <PrimaryButton icon={compose ? 'close' : 'add'} label={compose ? 'Close composer' : 'New announcement'} onPress={() => setCompose(c => !c)} />

      {compose && (
        <View style={[styles.card, {marginTop: 14}]}>
          <Text style={[font, styles.label]}>Course</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {courses.map(c => (
              <Pressable key={c.id} onPress={() => setCourseId(c.id)} style={[styles.chip, courseId === c.id && styles.chipOn]}>
                <Text style={[font, styles.chipText, courseId === c.id && styles.chipTextOn]}>{c.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={[font, styles.label]}>Title</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="e.g. New lesson uploaded" placeholderTextColor={colors.muted} style={styles.input} />
          <Text style={[font, styles.label]}>Message</Text>
          <TextInput multiline value={body} onChangeText={setBody} placeholder="Write your update…" placeholderTextColor={colors.muted} style={styles.textarea} />
          <MobileDateTimeField
            label="Schedule for later (optional)"
            value={sendAt}
            onChange={setSendAt}
            placeholder="Send immediately (or pick date & time)"
          />
          <PrimaryButton label={busy ? 'Sending…' : sendAt ? 'Schedule announcement' : 'Send now'} onPress={() => void submit()} />
        </View>
      )}

      {loading ? (
        <Skeleton shape="rows" />
      ) : error ? (
        <LoadFailed error={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <SceneEmpty scene="teacherBoard" title="No announcements yet" message="Share news, deadlines or encouragement with the learners in your courses." />
      ) : (
        items.map(item => (
          <View key={item.id} style={[styles.card, {marginTop: 12}]}>
            <View style={styles.rowBetween}>
              <Text style={[font, styles.replyAuthor]}>{item.title}</Text>
              <Text style={[font, styles.badge]}>{item.status}</Text>
            </View>
            <Text style={[font, styles.meta]}>{item.audienceLabel} · {item.recipientCount} recipients</Text>
            <Text style={[font, styles.body]}>{item.body}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

export function InstructorLiveSessionsScreen({onBack}: {onBack: () => void}) {
  const [items, setItems] = useState<LiveSessionItem[]>([]);
  const [courses, setCourses] = useState<InstructorCourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [compose, setCompose] = useState(false);
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [live, crs] = await Promise.all([instructorApi.liveSessions(), instructorApi.courses()]);
      setItems(live.data);
      setCourses(crs.data);
      if (!courseId && crs.data[0]?.id) setCourseId(crs.data[0].id);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const schedule = async () => {
    if (!courseId || title.trim().length < 3 || !startsAt) {
      Alert.alert('Missing details', 'Choose a course, title, and start date & time.');
      return;
    }
    setBusy(true);
    try {
      await instructorApi.createLiveSession({
        courseId,
        title: title.trim(),
        kind: 'general',
        startsAt,
        durationMin: 60,
        capacity: 20,
      });
      setTitle('');
      setStartsAt('');
      setCompose(false);
      await load();
    } catch (e) {
      Alert.alert('Could not schedule', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="INSTRUCTOR" title="Live classes" onBack={onBack} />
      <PrimaryButton icon={compose ? 'close' : 'add'} label={compose ? 'Close scheduler' : 'Schedule class'} onPress={() => setCompose(c => !c)} />

      {compose && (
        <View style={[styles.card, {marginTop: 14}]}>
          <Text style={[font, styles.label]}>Course</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {courses.map(c => (
              <Pressable key={c.id} onPress={() => setCourseId(c.id)} style={[styles.chip, courseId === c.id && styles.chipOn]}>
                <Text style={[font, styles.chipText, courseId === c.id && styles.chipTextOn]}>{c.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={[font, styles.label]}>Class title</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Q&A and live review" placeholderTextColor={colors.muted} style={styles.input} />
          <MobileDateTimeField
            label="Start date & time"
            value={startsAt}
            onChange={setStartsAt}
            placeholder="Pick date & time"
          />
          <PrimaryButton label={busy ? 'Scheduling…' : 'Schedule class'} onPress={() => void schedule()} />
        </View>
      )}

      {loading ? (
        <Skeleton shape="rows" />
      ) : error ? (
        <LoadFailed error={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <SceneEmpty scene="teacherPython" title="No live classes yet" message="Schedule a class and your learners can book a seat." />
      ) : (
        items.map(s => (
          <View key={s.id} style={[styles.card, {marginTop: 12}]}>
            <View style={styles.rowBetween}>
              <Text style={[font, styles.replyAuthor]}>{s.title}</Text>
              <Text style={[font, styles.badge]}>{s.status}</Text>
            </View>
            <Text style={[font, styles.meta]}>
              {formatMobileDateTime(s.startsAt)} · {s.durationMin} min · {s.bookedCount}/{s.capacity} booked
            </Text>
            {s.status === 'scheduled' && (
              <Pressable
                onPress={async () => {
                  await instructorApi.cancelLiveSession(s.id);
                  await load();
                }}
                style={[styles.smallBtn, {alignSelf: 'flex-start', marginTop: 10}]}>
                <Text style={[font, styles.smallBtnText]}>Cancel class</Text>
              </Pressable>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

export function InstructorStudentsScreen() {
  const [items, setItems] = useState<InstructorStudentItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instructorApi.students();
      setItems(res.data);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = items.filter(s => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.learner.fullName.toLowerCase().includes(q) ||
      s.course.title.toLowerCase().includes(q)
    );
  });

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="INSTRUCTOR" title="Learners" />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search learners or courses…"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
      {loading && !items.length ? (
        <Skeleton shape="rows" />
      ) : error && !items.length ? (
        <LoadFailed error={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <SceneEmpty scene="learnerLiveClass" title="No learners found" message="Learners who enrol in your courses will appear here." />
      ) : (
        filtered.map(item => (
          <ListRow
            key={item.id}
            title={item.learner.fullName}
            icon="user"
            detail={`${item.course.title} · ${item.progressPct}% complete`}
            badge={item.status.replaceAll('_', ' ')}
          />
        ))
      )}
      <PrimaryButton icon="refresh" label={loading ? 'Refreshing…' : 'Refresh learners'} outline onPress={() => void load()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 16, paddingBottom: 36},
  spinner: {marginVertical: 28},
  err: {color: colors.danger, marginVertical: 14, fontSize: type.small},
  chips: {flexDirection: 'row', gap: 8, marginBottom: 14},
  chip: {borderWidth: 1, borderColor: colors.sandLine, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.white},
  chipOn: {backgroundColor: colors.ink, borderColor: colors.ink},
  chipText: {fontSize: 12, color: colors.ink, fontFamily: fonts.semibold},
  chipTextOn: {color: colors.white},
  card: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine, borderRadius: radius.card, padding: 14, marginBottom: 12},
  instructorReply: {backgroundColor: colors.blue50, borderColor: colors.blue100},
  rowBetween: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6},
  replyAuthor: {flex: 1, fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  badge: {fontSize: 11, color: colors.blue700, backgroundColor: colors.blue50, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontFamily: fonts.bold, textTransform: 'capitalize'},
  meta: {fontSize: type.caption, color: colors.muted, marginBottom: 8},
  body: {fontSize: type.small, color: colors.ink, lineHeight: 20},
  sectionTitle: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.bold, marginVertical: 10},
  label: {fontSize: type.caption, color: colors.ink, fontFamily: fonts.bold, marginBottom: 6},
  input: {minHeight: 46, borderWidth: 1, borderColor: colors.sandLine, borderRadius: 12, paddingHorizontal: 12, marginBottom: 12, color: colors.ink, backgroundColor: colors.cream},
  textarea: {minHeight: 90, borderWidth: 1, borderColor: colors.sandLine, borderRadius: 12, padding: 12, marginBottom: 12, color: colors.ink, backgroundColor: colors.cream, textAlignVertical: 'top'},
  smallBtn: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white},
  smallBtnText: {fontSize: 12, color: colors.ink, fontFamily: fonts.bold},
  empty: {padding: 28, borderRadius: radius.card, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sandLine, alignItems: 'center', marginVertical: 16},
  emptyText: {fontSize: type.small, color: colors.muted},
});
