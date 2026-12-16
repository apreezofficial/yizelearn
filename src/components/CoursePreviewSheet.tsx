import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Video from 'react-native-video';
import {learningApi, type PlaybackInfo} from '../api/endpoints';
import type {Lesson} from '../api/types';
import {colors, fonts, radius, type} from '../theme/tokens';
import {Icon} from './Icon';
import {Sheet} from './Sheet';

const font = {fontFamily: fonts.family};

type Props = {
  visible: boolean;
  courseTitle: string;
  lessons: Lesson[];
  initialLessonId?: string;
  onClose: () => void;
};

/**
 * In-page native course preview bottom sheet using react-native-video (AVPlayer / ExoPlayer).
 * Plays HLS streams right inside the app without ever redirecting to a browser URL.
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

  const loadPlayback = (lessonId: string) => {
    setLoading(true);
    setError('');
    setPlayback(null);
    return learningApi
      .playback(lessonId)
      .then(info => setPlayback(info))
      .catch(e => setError(e instanceof Error ? e.message : 'Preview video is unavailable right now.'))
      .finally(() => setLoading(false));
  };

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
        if (!cancelled) setError(e instanceof Error ? e.message : 'Preview video is unavailable right now.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, active?.id]);

  const cookieHeader = playback?.cookies?.length
    ? {Cookie: playback.cookies.map(c => `${c.name}=${c.value}`).join('; ')}
    : undefined;

  return (
    <Sheet visible={visible} onClose={onClose} tall>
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
        <View style={styles.playerBox}>
          {loading ? (
            <View style={styles.stageCenter}>
              <ActivityIndicator color={colors.onAccent} />
              <Text style={[font, styles.loadingText]}>Loading HD preview…</Text>
            </View>
          ) : error || !playback ? (
            <View style={styles.stageCenter}>
              <Text style={[font, styles.errorText]}>{error || 'Preview stream unavailable.'}</Text>
              <Pressable onPress={() => void loadPlayback(active.id)} style={styles.retryBtn}>
                <Text style={[font, styles.retryBtnText]}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <Video
              key={playback.hlsUrl}
              source={{
                uri: playback.hlsUrl,
                ...(cookieHeader ? {headers: cookieHeader} : {}),
              }}
              style={styles.video}
              controls
              resizeMode="contain"
              paused={!visible}
              onError={() => setError('Video playback stopped. Tap Try again to reload.')}
            />
          )}
        </View>
      )}

      {active && (
        <Text style={[font, styles.nowPlaying]} numberOfLines={2}>
          Playing: {active.title}
        </Text>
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
  header: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 14},
  headerCopy: {flex: 1},
  eyebrow: {fontSize: 11, letterSpacing: 1.1, color: colors.blue700, fontFamily: fonts.bold, marginBottom: 4},
  title: {fontSize: type.heading, color: colors.ink, fontFamily: fonts.display},
  closeBtn: {width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'},
  pressed: {opacity: 0.8},
  playerBox: {width: '100%', aspectRatio: 16 / 9, borderRadius: radius.card, backgroundColor: '#0A0F1A', overflow: 'hidden', marginBottom: 12},
  video: {width: '100%', height: '100%'},
  stageCenter: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 10},
  loadingText: {fontSize: type.small, color: colors.onAccent},
  errorText: {fontSize: type.small, color: '#F7A8A8', textAlign: 'center'},
  retryBtn: {paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.blue700},
  retryBtnText: {fontSize: type.small, color: colors.onAccent, fontFamily: fonts.bold},
  nowPlaying: {fontSize: type.label, color: colors.ink, fontFamily: fonts.bold, marginBottom: 14},
  listSection: {flex: 1},
  listHeading: {fontSize: type.caption, color: colors.muted, fontFamily: fonts.bold, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8},
  list: {flex: 1},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, marginBottom: 8},
  rowActive: {borderColor: colors.blue700, backgroundColor: colors.blue50},
  rowIcon: {width: 32, height: 32, borderRadius: 16, backgroundColor: colors.blue100, alignItems: 'center', justifyContent: 'center'},
  rowIconActive: {backgroundColor: colors.blue700},
  rowCopy: {flex: 1},
  rowTitle: {fontSize: type.label, color: colors.ink, fontFamily: fonts.semibold},
  rowTitleActive: {color: colors.blue900, fontFamily: fonts.bold},
  rowDuration: {fontSize: type.caption, color: colors.muted, marginTop: 2},
});
