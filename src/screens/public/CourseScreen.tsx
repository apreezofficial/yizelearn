import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View, type LayoutRectangle, type ScrollViewInstance} from 'react-native';
import type {Course, Lesson, Module} from '../../api/types';
import {configApi, type CertificationRulesApi} from '../../api/endpoints';
import {EnrolBar, Rating, RoundButton, Stars} from '../../components/Catalog';
import {CoursePreviewSheet} from '../../components/CoursePreviewSheet';
import {InstructorProfileSheet} from '../../components/InstructorProfileSheet';
import {Icon, type IconName} from '../../components/Icon';
import {TitleBar} from '../../components/Layout';
import {ModuleList} from '../../components/ModuleList';
import {EmptyState} from '../../components/States';
import type {UiReview} from '../../api/mappers';
import {formatDuration, formatNumber} from '../../data/catalog';
import {usePullToRefresh} from '../../hooks/usePullToRefresh';
import {colors, fonts, motion, radius, spacing, type} from '../../theme/tokens';

type Props = {course: Course; modules: Module[]; reviews: UiReview[]; breakdown: number[]; loading?: boolean; saved: boolean; enrolled?: boolean; onRefresh?: () => Promise<unknown> | void; onBack: () => void; onToggleSave: () => void; onPreview: (lesson: Lesson) => void; onEnrol: () => void; onSelectCourse?: (course: Course) => void};
const tabs = ['Overview', 'Curriculum', 'Reviews'] as const;
type Tab = (typeof tabs)[number];
const outExpo = Easing.bezier(...motion.outExpo);

/** Shown in place of the course page when the instructor has unpublished it. */
export function CourseUnavailableScreen({onBack, onBrowse, onSupport}: {onBack: () => void; onBrowse: () => void; onSupport: () => void}) {
  return <View style={styles.screen}>
    <TitleBar title="Course" onBack={onBack} />
    <EmptyState icon="lock" tone="gold" title="This course is no longer available" message={'The instructor has unpublished it.\nYour progress and certificate are kept.'} actionLabel="Browse similar courses" onAction={onBrowse} secondaryLabel="Contact support" onSecondary={onSupport} />
  </View>;
}

export function CourseScreen({course, modules, reviews, breakdown, loading, saved, enrolled, onRefresh, onBack, onToggleSave, onPreview, onEnrol, onSelectCourse}: Props) {
  const [tab, setTab] = useState<Tab>('Overview');
  const refreshControl = usePullToRefresh(onRefresh);
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [authorOpen, setAuthorOpen] = useState(false);
  const [certRules, setCertRules] = useState<CertificationRulesApi | null>(null);
  const [tabLayouts, setTabLayouts] = useState<Partial<Record<Tab, LayoutRectangle>>>({});

  useEffect(() => {
    configApi.get().then(c => setCertRules(c.certification ?? null)).catch(() => {});
  }, []);
  const indicator = useRef({x: new Animated.Value(0), w: new Animated.Value(0)}).current;
  const content = useRef(new Animated.Value(1)).current;
  const scroll = useRef<ScrollViewInstance>(null);
  const tabsY = useRef(0);
  const initials = (course.instructorName || '?').split(' ').map(p => p[0]).join('').slice(0, 2);
  const lessons = modules.reduce((n, m) => n + m.lessons.length, 0);
  const previewLessons = modules.flatMap(m => m.lessons).filter(l => l.preview);
  const openPreview = (lesson: Lesson) => {
    setPreviewLesson(lesson);
    onPreview(lesson);
  };

  // Slide the underline to the active tab once its position is known.
  useEffect(() => {
    const layout = tabLayouts[tab]; if (!layout) return;
    Animated.parallel([
      Animated.timing(indicator.x, {toValue: layout.x, duration: motion.base, easing: outExpo, useNativeDriver: false}),
      Animated.timing(indicator.w, {toValue: layout.width, duration: motion.base, easing: outExpo, useNativeDriver: false}),
    ]).start();
  }, [tab, tabLayouts, indicator]);

  const select = (next: Tab) => {
    if (next === tab) return;
    setTab(next);
    content.setValue(0);
    Animated.timing(content, {toValue: 1, duration: motion.base, easing: outExpo, useNativeDriver: true}).start();
    scroll.current?.scrollTo({y: Math.max(0, tabsY.current - 8), animated: true});
  };

  return <View style={styles.screen}>
    <ScrollView ref={scroll} refreshControl={refreshControl} stickyHeaderIndices={[2]} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        {course.thumbnailUrl && <Image source={{uri: course.thumbnailUrl}} style={StyleSheet.absoluteFill} resizeMode="cover" />}
        <View style={styles.heroScrim} pointerEvents="none" />
        <RoundButton icon="back" onPress={onBack} style={styles.heroLeft} label="Back" />
        <RoundButton icon={saved ? 'heartFilled' : 'heart'} color={saved ? colors.danger : colors.ink} onPress={onToggleSave} style={styles.heroRight} label={saved ? 'Remove from wishlist' : 'Save to wishlist'} />
        {previewLessons[0] && (
          <Pressable
            onPress={() => openPreview(previewLessons[0])}
            style={({pressed}) => [styles.previewPill, pressed && {opacity: 0.85}]}
            accessibilityRole="button"
            accessibilityLabel="Preview this course">
            <View style={styles.previewPlayCircle}>
              <Icon name="play" size={14} color="#17335A" />
            </View>
            <Text style={[font, styles.previewPillText]}>Preview this course</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.head}>
        <Text style={[font, styles.title]}>{course.title}</Text>
        <Rating value={course.rating} count={course.ratingsCount} />
        <Pressable
          onPress={() => setAuthorOpen(true)}
          style={({pressed}) => [styles.instructor, pressed && {opacity: 0.75}]}
          accessibilityRole="button"
          accessibilityLabel={`View ${course.instructorName}'s instructor profile`}>
          <View style={styles.avatar}><Text style={[font, styles.avatarText]}>{initials}</Text></View>
          <Text style={[font, styles.instructorName]}>{course.instructorName}</Text>
          <Text style={[font, styles.facts]}>{course.durationMinutes ? formatDuration(course.durationMinutes) + ' · ' : ''}{course.lessonsCount} lessons</Text>
        </Pressable>
      </View>

      <View style={styles.tabsWrap} onLayout={e => { tabsY.current = e.nativeEvent.layout.y; }}>
        <View style={styles.tabs}>
          {tabs.map(t => <Pressable key={t} onPress={() => select(t)} onLayout={e => { const l = e.nativeEvent.layout; setTabLayouts(prev => ({...prev, [t]: l})); }} style={styles.tab} accessibilityRole="tab" accessibilityState={{selected: tab === t}}><Text style={[font, styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text></Pressable>)}
          <Animated.View style={[styles.indicator, {left: indicator.x, width: indicator.w}]} />
        </View>
      </View>

      <Animated.View style={[styles.body, {opacity: content, transform: [{translateY: content.interpolate({inputRange: [0, 1], outputRange: [14, 0]})}]}]}>
        {tab === 'Overview' && <>
          <Text style={[font, styles.heading]}>What you will learn</Text>
          {(course.outcomes || []).map(o => <View key={o} style={styles.outcome}><View style={styles.tick}><Icon name="check" size={14} color={colors.onSky} /></View><Text style={[font, styles.outcomeText]}>{o}</Text></View>)}
          <Text style={[styles.heading, styles.gap, font]}>This course includes</Text>
          <View style={styles.includes}>
            <Include icon="play" label={course.durationMinutes ? `${formatDuration(course.durationMinutes)} of learning content` : `${course.lessonsCount} lessons at your own pace`} />
            <Include icon="book" label={`${course.lessonsCount} lessons in ${modules.length} modules`} />
            <Include icon="certificate" label="Certificate of completion" />
            <Include icon="infinity" label="Lifetime access" />
          </View>
          {certRules && (
            <View style={styles.certCard}>
              <Text style={[font, styles.certTitle]}>How to earn your certificate</Text>
              <Text style={[font, styles.certItem]}>• Finish all lessons in this course</Text>
              {certRules.attendancePct > 0 && (
                <Text style={[font, styles.certItem]}>• Attend live revision class ({certRules.attendancePct}%+ attendance)</Text>
              )}
              {certRules.assessmentsRequired > 0 && (
                <Text style={[font, styles.certItem]}>• Pass {certRules.assessmentsRequired} required assessments</Text>
              )}
              {certRules.signoffRequired && (
                <Text style={[font, styles.certItem]}>• Receive instructor sign-off</Text>
              )}
            </View>
          )}
          <Text style={[styles.heading, styles.gap, font]}>About this course</Text>
          <Text style={[font, styles.about]}>{course.summary}</Text>
          <Text style={[styles.heading, styles.gap, font]}>Your instructor</Text>
          <Pressable
            onPress={() => setAuthorOpen(true)}
            style={({pressed}) => [styles.teacher, pressed && {opacity: 0.8}]}
            accessibilityRole="button"
            accessibilityLabel={`View ${course.instructorName}'s instructor profile`}>
            <View style={[styles.avatar, styles.avatarLarge]}>
              <Text style={[styles.avatarText, styles.avatarTextLarge, font]}>{initials}</Text>
            </View>
            <View style={styles.teacherCopy}>
              <Text style={[font, styles.teacherName]}>{course.instructorName}</Text>
              <Text style={[font, styles.facts]}>{course.category} instructor · Tap to view profile →</Text>
            </View>
          </Pressable>
        </>}
        {tab === 'Curriculum' && <>
          <Text style={[font, styles.summary]}>{loading && !modules.length ? 'Loading the curriculum…' : `${modules.length} modules · ${lessons} lessons · ${formatDuration(course.durationMinutes)}`}</Text>
          <ModuleList modules={modules} onPreview={openPreview} />
        </>}
        {tab === 'Reviews' && <>
          <View style={styles.score}>
            <View style={styles.scoreBig}><Text style={[font, styles.scoreValue]}>{(course.rating || 0).toFixed(1)}</Text><Stars value={course.rating} size={16} /><Text style={[font, styles.facts]}>{formatNumber(course.ratingsCount)} ratings</Text></View>
            <View style={styles.bars}>{breakdown.map((share, i) => <View key={i} style={styles.barRow}><Text style={[font, styles.barLabel]}>{5 - i}</Text><View style={styles.barTrack}><View style={[styles.barFill, {width: `${share * 100}%`}]} /></View></View>)}</View>
          </View>
          {reviews.length === 0 && <Text style={[font, styles.facts]}>{loading ? 'Loading reviews…' : 'No written reviews yet.'}</Text>}
          {reviews.map(r => <View key={r.id} style={styles.review}>
            <View style={styles.reviewHead}><View style={styles.avatar}><Text style={[font, styles.avatarText]}>{r.name.split(' ').map(p => p[0]).join('')}</Text></View><View style={styles.teacherCopy}><Text style={[font, styles.reviewName]}>{r.name}</Text><View style={styles.reviewMeta}><Stars value={r.rating} size={13} /><Text style={[font, styles.facts]}>{r.when}</Text></View></View></View>
            <Text style={[font, styles.about]}>{r.text}</Text>
          </View>)}
        </>}
      </Animated.View>
    </ScrollView>
    <EnrolBar price={course.price} enrolled={enrolled} onEnrol={onEnrol} />
    <CoursePreviewSheet
      visible={!!previewLesson}
      courseTitle={course.title}
      lessons={previewLessons}
      initialLessonId={previewLesson?.id}
      onClose={() => setPreviewLesson(null)}
    />
    <InstructorProfileSheet
      visible={authorOpen}
      instructorId={course.instructorId}
      fallbackName={course.instructorName}
      onSelectCourse={onSelectCourse}
      onClose={() => setAuthorOpen(false)}
    />
  </View>;
}

function Include({icon, label}: {icon: IconName; label: string}) {
  return <View style={styles.include}><Icon name={icon} size={20} color={colors.blue700} /><Text style={[font, styles.includeText]}>{label}</Text></View>;
}

const font = {fontFamily: fonts.family};
const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  scroll: {paddingBottom: 32},
  hero: {height: 240, backgroundColor: '#17335A', overflow: 'hidden'},
  heroScrim: {position: 'absolute', left: 0, right: 0, bottom: 0, height: 110, backgroundColor: 'rgba(12, 22, 38, 0.35)'},
  heroLeft: {position: 'absolute', left: 16, top: 16},
  heroRight: {position: 'absolute', right: 16, top: 16},
  previewPill: {position: 'absolute', bottom: 16, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: 'rgba(20, 31, 51, 0.9)'},
  previewPlayCircle: {width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingLeft: 2},
  previewPillText: {fontSize: type.small, color: colors.onAccent, fontFamily: fonts.bold},
  head: {paddingHorizontal: spacing.screen, paddingTop: 20},
  title: {fontSize: type.title, lineHeight: 32, color: colors.ink, fontFamily: fonts.display, marginBottom: 10},
  instructor: {flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 10},
  avatar: {width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blue100, alignItems: 'center', justifyContent: 'center'},
  avatarLarge: {width: 56, height: 56, borderRadius: 28},
  avatarText: {fontSize: type.caption, color: colors.blue900, fontFamily: fonts.bold},
  avatarTextLarge: {fontSize: type.subheading},
  instructorName: {flex: 1, fontSize: type.body, color: colors.ink, fontFamily: fonts.bold},
  facts: {fontSize: type.caption, color: colors.muted},
  tabsWrap: {backgroundColor: colors.cream, paddingTop: 8},
  tabs: {flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: spacing.screen, gap: 28},
  tab: {paddingVertical: 14},
  tabText: {fontSize: type.body, color: colors.muted, fontFamily: fonts.semibold},
  tabTextActive: {color: colors.ink, fontFamily: fonts.bold},
  indicator: {position: 'absolute', bottom: -1, height: 3, borderRadius: 2, backgroundColor: colors.sky},
  body: {paddingHorizontal: spacing.screen, paddingTop: 22},
  heading: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.bold, marginBottom: 14},
  gap: {marginTop: 26},
  outcome: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14},
  tick: {width: 24, height: 24, borderRadius: 12, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center'},
  outcomeText: {flex: 1, fontSize: type.body, color: colors.ink},
  includes: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine, borderRadius: radius.card, padding: 16, gap: 14},
  certCard: {marginTop: 14, padding: 14, borderRadius: radius.card, backgroundColor: colors.blue50, borderWidth: 1, borderColor: colors.blue100, gap: 6},
  certTitle: {fontSize: type.small, color: colors.ink, fontFamily: fonts.bold, marginBottom: 2},
  certItem: {fontSize: type.caption, color: colors.ink, lineHeight: 19},
  include: {flexDirection: 'row', alignItems: 'center', gap: 12},
  includeText: {fontSize: type.label, color: colors.ink},
  about: {fontSize: type.body, lineHeight: 24, color: colors.ink},
  teacher: {flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.sand, borderRadius: radius.card, padding: 16},
  teacherCopy: {flex: 1},
  teacherName: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.bold, marginBottom: 4},
  summary: {fontSize: type.small, color: colors.muted, marginBottom: 14},
  score: {flexDirection: 'row', gap: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine, borderRadius: radius.card, padding: 18, marginBottom: 18},
  scoreBig: {alignItems: 'center', gap: 6},
  scoreValue: {fontSize: 44, color: colors.ink, fontFamily: fonts.bold, lineHeight: 50},
  bars: {flex: 1, justifyContent: 'center', gap: 6},
  barRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  barLabel: {fontSize: type.caption, color: colors.muted, width: 10},
  barTrack: {flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.sand, overflow: 'hidden'},
  barFill: {height: '100%', borderRadius: 4, backgroundColor: colors.marigold},
  review: {borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 16},
  reviewHead: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10},
  reviewName: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold, marginBottom: 3},
  reviewMeta: {flexDirection: 'row', alignItems: 'center', gap: 8},
});
