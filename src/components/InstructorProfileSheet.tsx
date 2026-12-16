import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {catalogApi, type PublicInstructorProfile} from '../api/endpoints';
import {toCourse} from '../api/mappers';
import type {Course} from '../api/types';
import {formatNaira} from '../data/catalog';
import {colors, fonts, radius, type} from '../theme/tokens';
import {Icon} from './Icon';
import {Sheet} from './Sheet';

const font = {fontFamily: fonts.family};

type Props = {
  visible: boolean;
  instructorId?: string;
  fallbackName?: string;
  onSelectCourse?: (course: Course) => void;
  onClose: () => void;
};

export function InstructorProfileSheet({visible, instructorId, fallbackName, onSelectCourse, onClose}: Props) {
  const [profile, setProfile] = useState<PublicInstructorProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible || !instructorId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setProfile(null);
    setCourses([]);
    Promise.all([
      catalogApi.instructor(instructorId),
      catalogApi.instructorCourses(instructorId).catch(() => ({data: []})),
    ])
      .then(([p, c]) => {
        if (cancelled) return;
        setProfile(p);
        setCourses(c.data.map(item => toCourse(item)));
      })
      .catch(e => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load instructor profile.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, instructorId]);

  const name = profile?.fullName ?? fallbackName ?? 'Instructor';
  const initials = name
    .split(/\s+/)
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Sheet visible={visible} onClose={onClose} tall>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[font, styles.eyebrow]}>INSTRUCTOR PROFILE</Text>
          <Text style={[font, styles.title]} numberOfLines={2}>{name}</Text>
        </View>
        <Pressable
          onPress={onClose}
          style={({pressed}) => [styles.closeBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Close instructor profile">
          <Icon name="close" size={18} color={colors.ink} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {loading ? (
          <ActivityIndicator color={colors.blue700} style={styles.spinner} />
        ) : error ? (
          <Text style={[font, styles.err]}>{error}</Text>
        ) : profile ? (
          <>
            <View style={styles.identity}>
              {profile.avatarUrl ? (
                <Image source={{uri: profile.avatarUrl}} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatar}>
                  <Text style={[font, styles.avatarText]}>{initials}</Text>
                </View>
              )}
              <View style={styles.identityCopy}>
                <Text style={[font, styles.name]}>{profile.fullName}</Text>
                {profile.headline ? <Text style={[font, styles.headline]}>{profile.headline}</Text> : null}
              </View>
            </View>

            <View style={styles.stats}>
              {[
                ['Courses', String(profile.stats.coursesCount)],
                ['Learners', profile.stats.learnersCount.toLocaleString()],
                ['Rating', profile.stats.ratingAvg != null ? profile.stats.ratingAvg.toFixed(1) : 'New'],
              ].map(([label, val]) => (
                <View key={label} style={styles.statCard}>
                  <Text style={[font, styles.statLabel]}>{label}</Text>
                  <Text style={[font, styles.statVal]}>{val}</Text>
                </View>
              ))}
            </View>

            {profile.bio ? (
              <View style={styles.section}>
                <Text style={[font, styles.sectionTitle]}>About</Text>
                <Text style={[font, styles.bio]}>{profile.bio}</Text>
              </View>
            ) : null}

            {profile.website && /^https?:\/\//i.test(profile.website) ? (
              <Pressable
                onPress={() => Linking.openURL(profile.website!)}
                style={({pressed}) => [styles.linkBtn, pressed && styles.pressed]}>
                <Text style={[font, styles.linkBtnText]}>Visit website ↗</Text>
              </Pressable>
            ) : null}

            {courses.length > 0 && (
              <View style={styles.section}>
                <Text style={[font, styles.sectionTitle]}>Courses ({courses.length})</Text>
                {courses.map(c => (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      onClose();
                      onSelectCourse?.(c);
                    }}
                    style={({pressed}) => [styles.courseRow, pressed && styles.pressed]}>
                    {c.thumbnailUrl ? (
                      <Image source={{uri: c.thumbnailUrl}} style={styles.courseThumb} />
                    ) : (
                      <View style={styles.courseThumbFallback}>
                        <Icon name="book" size={20} color={colors.blue700} />
                      </View>
                    )}
                    <View style={styles.courseCopy}>
                      <Text style={[font, styles.courseTitle]} numberOfLines={2}>{c.title}</Text>
                      <Text style={[font, styles.courseMeta]}>
                        {c.level} · {formatNaira(c.price)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : (
          <Text style={[font, styles.bio]}>Instructor profile details are not available yet.</Text>
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 14},
  headerCopy: {flex: 1},
  eyebrow: {fontSize: 11, letterSpacing: 1.1, color: colors.blue700, fontFamily: fonts.bold, marginBottom: 4},
  title: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.display},
  closeBtn: {width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  pressed: {opacity: 0.8},
  scroll: {paddingBottom: 24},
  spinner: {marginVertical: 32},
  err: {color: colors.danger, fontSize: type.small, marginVertical: 12},
  identity: {flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18},
  avatar: {width: 64, height: 64, borderRadius: 32, backgroundColor: '#1C1F33', alignItems: 'center', justifyContent: 'center'},
  avatarImg: {width: 64, height: 64, borderRadius: 32},
  avatarText: {fontSize: 22, color: '#F0B74A', fontFamily: fonts.bold},
  identityCopy: {flex: 1},
  name: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.bold},
  headline: {fontSize: type.small, color: colors.muted, marginTop: 3},
  stats: {flexDirection: 'row', gap: 10, marginBottom: 18},
  statCard: {flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white},
  statLabel: {fontSize: 11, color: colors.muted},
  statVal: {fontSize: 20, color: colors.ink, fontFamily: fonts.bold, marginTop: 4},
  section: {marginTop: 14},
  sectionTitle: {fontSize: type.subheading, color: colors.ink, fontFamily: fonts.bold, marginBottom: 10},
  bio: {fontSize: type.small, color: colors.ink, lineHeight: 22},
  linkBtn: {alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white},
  linkBtnText: {fontSize: type.small, color: colors.blue700, fontFamily: fonts.bold},
  courseRow: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, marginBottom: 10},
  courseThumb: {width: 64, height: 48, borderRadius: 8},
  courseThumbFallback: {width: 64, height: 48, borderRadius: 8, backgroundColor: colors.blue50, alignItems: 'center', justifyContent: 'center'},
  courseCopy: {flex: 1},
  courseTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold},
  courseMeta: {fontSize: type.caption, color: colors.muted, marginTop: 3},
});
