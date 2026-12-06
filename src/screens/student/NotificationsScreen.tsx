import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Icon, type IconName} from '../../components/Icon';
import {TitleBar} from '../../components/Layout';
import {Rise} from '../../components/Motion';
import {EmptyState} from '../../components/States';
import {useNotificationFeed} from '../../realtime/useNotificationFeed';
type NotificationKind='learning'|'messages'|'other';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};
type Filter = 'All' | 'Learning' | 'Messages';
const filters: Filter[] = ['All', 'Learning', 'Messages'];
const kindIcon: Record<NotificationKind, IconName> = {learning: 'book', messages: 'message', other: 'bell'};
const kindOf: Record<Filter, NotificationKind | undefined> = {All: undefined, Learning: 'learning', Messages: 'messages'};

export function NotificationsScreen({onBack}: {onBack: () => void}) {
  const [filter, setFilter] = useState<Filter>('All');
  const feed=useNotificationFeed();
  const shown = feed.items.filter(n => !kindOf[filter] || n.category === kindOf[filter]);
  return <View style={styles.screen}>
    <TitleBar title="Notifications" onBack={onBack} />
    <Rise style={styles.filters}>
      {filters.map(f => <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, filter === f && styles.chipOn]} accessibilityRole="tab" accessibilityState={{selected: filter === f}}>
        <Text style={[font, styles.chipText, filter === f && styles.chipTextOn]}>{f}</Text>
      </Pressable>)}
    </Rise>
    <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
      {feed.loading&&<Text style={[font,styles.time]}>Loading notifications…</Text>}
      {!!feed.error&&<Pressable onPress={feed.reload} accessibilityRole="button"><Text style={[font,styles.title]}>{feed.error} Tap to retry.</Text></Pressable>}
      {!feed.loading&&!feed.error&&feed.items.some(n=>!n.read)&&<Pressable onPress={()=>feed.mark()} disabled={feed.busy} accessibilityRole="button"><Text style={[font,styles.title]}>Mark all read</Text></Pressable>}
      {!feed.loading&&!feed.error&&shown.length === 0 && <EmptyState key={filter} icon="bell" title="You are all caught up" message="New grades, replies and lessons will show here." />}
      {shown.map((n, i) => <Rise key={`${filter}-${n.id}`} delay={80 + i * 70} style={[styles.row, !n.read && styles.unread]} ><View style={styles.rowInner}>
        <View style={styles.icon}><Icon name={kindIcon[(n.category in kindIcon?n.category:'other') as NotificationKind]} size={20} color={colors.blue700} /></View>
        <View style={styles.copy}>
          <Text style={[font, styles.title, !n.read && styles.bold]}>{n.title}</Text>
          <Text style={[font, styles.time]}>{new Date(n.createdAt).toLocaleString()}</Text>{n.body&&<Text style={[font,styles.time]}>{n.body}</Text>}{!n.read&&<Pressable disabled={feed.busy} onPress={()=>feed.mark(n.id)} accessibilityRole="button"><Text style={[font,styles.title]}>Mark read</Text></Pressable>}
        </View>
        {!n.read && <View style={styles.dot} />}
      </View></Rise>)}
      {feed.hasMore&&<Pressable onPress={feed.more} disabled={feed.moreBusy} accessibilityRole="button"><Text style={[font,styles.title]}>Load more notifications</Text></Pressable>}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  filters: {flexDirection: 'row', gap: 10, paddingHorizontal: spacing.screen, marginVertical: 14},
  chip: {height: 40, paddingHorizontal: 18, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, justifyContent: 'center'},
  chipOn: {backgroundColor: colors.sky, borderColor: colors.sky},
  chipText: {fontSize: type.small, color: colors.ink, fontFamily: fonts.semibold},
  chipTextOn: {color: colors.onSky, fontFamily: fonts.bold},
  list: {flexGrow: 1, paddingHorizontal: spacing.screen, paddingBottom: 28},
  row: {borderRadius: radius.card, borderWidth: 1, borderColor: colors.sandLine, backgroundColor: colors.white, marginBottom: 10},
  unread: {backgroundColor: colors.blue50, borderColor: colors.blue100},
  rowInner: {flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingHorizontal: 14},
  icon: {width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blue100, alignItems: 'center', justifyContent: 'center'},
  copy: {flex: 1},
  title: {fontSize: type.label, color: colors.ink, lineHeight: 21},
  bold: {fontFamily: fonts.bold},
  time: {fontSize: type.caption, color: colors.muted, marginTop: 4},
  dot: {width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blue700},
});
