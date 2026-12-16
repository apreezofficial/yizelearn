import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {InAppBrowser} from 'react-native-inappbrowser-reborn';
import {learningApi, type PlaybackInfo} from '../api/endpoints';
import type {Lesson} from '../api/types';
import {colors, fonts, radius, type} from '../theme/tokens';
import {Icon} from './Icon';
import {Sheet} from './Sheet';

const font = {fontFamily: fonts.family};
const WEB_PREVIEW_BASE = 'https://yizelearn.com/lessons';

type Props = {
  visible: boolean;
  courseTitle: string;
  lessons: Lesson[];
  initialLessonId?: string;
  onClose: () => void;
};

/**
 * In-page course preview bottom sheet so learners stay on the course page
 * instead of navigating away to a separate screen.
 */
export function CoursePreviewSheet({visible, courseTitle, lessons, initialLessonId, onClose}: Props) {
  const [selectedId, setSelectedId] = useState<string>(initialLessonId ?? lessons[0]?.id ?? '');
  const [playback, setPlayback] = useState<PlaybackInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setSelectedId(initialLessonId ?? lessons[0]?.id ?? '');
    }
  }, [visible, initialLessonId, lessons]);

  const active = lessons.find(l => l.id === selectedId) ?? lessons[0];

  useEffect(() => {
    if (!visible || !active?.id) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setPlayback(null);
    learningApi
      .playback(active.id)
      .then(info => {
        if (!cancelled) setPlayback(info);
      })
      .catch(e => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Preview stream is unavailable right now.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, active?.id]);

  async function watchHd() {
    if (!active) return;
    const url = `${WEB_PREVIEW_BASE}/${encodeURIComponent(active.id)}`;
    try {
      if (await InAppBrowser.isAvailable()) {
        await InAppBrowser.open(url, {
          dismissButtonStyle: 'done',
          preferredBarTintColor: '#132A46',
          preferredControlTintColor: '#FFFFFF',
          toolbarColor: '#132A46',
          navigationBarColor: '#132A46',
          showTitle: true,
        });
      } else {
        await Linking.openURL(url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open video preview.');
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[font, styles.eyebrow]}>COURSE PREVIEW</Text>
          <Text style={[font, styles.title]} numberOfLines={2}>{courseTitle}</Text>
        </View>
        <Pressable
          onPress={onClose}
          style={({pressed}) => [styles.closeBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Close course preview">
          <Icon name="close" size={18} color={colors.ink} />
        </Pressable>
      </View>

      {active && (
        <View style={styles.stage}>
          <View style={styles.stageBadge}>
            <Text style={[font, styles.stageBadgeText]}>HD Preview</Text>
          </View>
          <Text style={[font, styles.stageLesson]} numberOfLines={2}>{active.title}</Text>
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.onAccent} />
              <Text style={[font, styles.loadingText]}>Preparing HD preview…</Text>
            </View>
          ) : error ? (
            <Text style={[font, styles.errorText]}>{error}</Text>
          ) : (
            <>
              <Text style={[font, styles.stageMeta]}>
                {playback?.durationSec
                  ? `${Math.max(1, Math.round(playback.durationSec / 60))} min`
                  : active.durationMinutes
                  ? `${active.durationMinutes} min`
                  : 'Free sample'} · Adaptive HD stream ready
              </Text>
              <Pressable
                onPress={watchHd}
                style={({pressed}) => [styles.watchBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`Watch ${active.title} in HD`}>
                <Icon name="play" size={18} color={colors.onAccent} />
                <Text style={[font, styles.watchBtnText]}>Watch HD preview</Text>
              </Pressable>
            </>
          )}
        </View>
      )}

      {lessons.length > 0 && (
        <View style={styles.listSection}>
          <Text style={[font, styles.listHeading]}>Free sample lessons ({lessons.length})</Text>
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {lessons.map(item => {
              const isSelected = item.id === active?.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedId(item.id)}
                  style={({pressed}) => [styles.row, isSelected && styles.rowActive, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityState={{selected: isSelected}}>
                  <View style={[styles.rowIcon, isSelected && styles.rowIconActive]}>
                    <Icon name="play" size={14} color={isSelected ? colors.onAccent : colors.blue700} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={[font, styles.rowTitle, isSelected && styles.rowTitleActive]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {item.durationMinutes ? (
                      <Text style={[font, styles.rowDuration]}>{item.durationMinutes} min</Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 16},
  headerCopy: {flex: 1},
  eyebrow: {fontSize: 11, letterSpacing: 1.1, color: colors.blue700, fontFamily: fonts.bold, marginBottom: 4},
  title: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.display},
  closeBtn: {width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  pressed: {opacity: 0.8},
  stage: {borderRadius: radius.card, backgroundColor: '#132036', padding: 20, gap: 10, marginBottom: 18},
  stageBadge: {alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(116, 167, 227, 0.22)'},
  stageBadgeText: {fontSize: 11, color: '#9CC6E0', fontFamily: fonts.bold},
  stageLesson: {fontSize: type.subheading, color: colors.onAccent, fontFamily: fonts.bold},
  stageMeta: {fontSize: type.caption, color: 'rgba(255,255,255,0.75)'},
  loadingRow: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8},
  loadingText: {fontSize: type.small, color: 'rgba(255,255,255,0.88)'},
  errorText: {fontSize: type.small, color: '#F7A8A8'},
  watchBtn: {marginTop: 6, minHeight: 46, borderRadius: 12, backgroundColor: colors.blue700, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18},
  watchBtnText: {fontSize: type.label, color: colors.onAccent, fontFamily: fonts.bold},
  listSection: {maxHeight: 220},
  listHeading: {fontSize: type.caption, color: colors.muted, fontFamily: fonts.bold, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8},
  list: {maxHeight: 190},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, marginBottom: 8},
  rowActive: {borderColor: colors.blue700, backgroundColor: colors.blue50},
  rowIcon: {width: 32, height: 32, borderRadius: 16, backgroundColor: colors.blue100, alignItems: 'center', justifyContent: 'center'},
  rowIconActive: {backgroundColor: colors.blue700},
  rowCopy: {flex: 1},
  rowTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.semibold},
  rowTitleActive: {color: colors.blue900, fontFamily: fonts.bold},
  rowDuration: {fontSize: type.caption, color: colors.muted, marginTop: 2},
});
