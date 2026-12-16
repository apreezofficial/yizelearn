import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {messagesApi, type ConversationApi} from '../../api/endpoints';
import {session} from '../../api/session';
import {SearchField, TabBarSpacer} from '../../components/Catalog';
import {EmptyState} from '../../components/States';
import {Icon} from '../../components/Icon';
import {colors, fonts, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};

function formatTime(iso: string) {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString([], {month: 'short', day: 'numeric'});
}

export function MessagesScreen({onOpen, onExplore}: {onOpen: (id: string) => void; onExplore: () => void}) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ConversationApi[]>([]);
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
      const res = await messagesApi.list();
      setItems(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(
    () => items.filter(c => c.counterpart.fullName.toLowerCase().includes(query.trim().toLowerCase())),
    [items, query],
  );

  return (
    <View style={styles.screen}>
      <Text style={[font, styles.title]}>Messages</Text>
      <View style={styles.search}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search messages" />
      </View>
      {loading && !items.length ? (
        <ActivityIndicator color={colors.blue700} style={{marginTop: 32}} />
      ) : error && !items.length ? (
        <EmptyState icon="alert" title="Could not load messages" message={error} actionLabel="Try again" onAction={() => void load()} />
      ) : (
        <FlatList
          ListFooterComponent={<TabBarSpacer />}
          data={rows}
          keyExtractor={c => c.id}
          contentContainerStyle={styles.list}
          onRefresh={() => void load()}
          refreshing={loading}
          renderItem={({item}) => <Row conversation={item} onPress={() => onOpen(item.id)} />}
          ListEmptyComponent={
            items.length === 0 ? (
              <EmptyState
                icon="message"
                title="No messages yet"
                message="Conversations with instructors and support will appear here."
                actionLabel="Explore courses"
                onAction={onExplore}
              />
            ) : (
              <EmptyState
                icon="search"
                title={`No chats with “${query.trim()}”`}
                message="Try a different name."
                actionLabel="Clear search"
                onAction={() => setQuery('')}
              />
            )
          }
        />
      )}
    </View>
  );
}

function Row({conversation, onPress}: {conversation: ConversationApi; onPress: () => void}) {
  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${conversation.counterpart.fullName}${conversation.unread ? ', unread' : ''}`}>
      <View style={styles.avatar}>
        <Text style={[font, styles.avatarText]}>{conversation.counterpart.initials || '?'}</Text>
      </View>
      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <Text style={[font, styles.name, conversation.unread && styles.bold]} numberOfLines={1}>
            {conversation.counterpart.fullName}
          </Text>
          {conversation.kind === 'support' && (
            <View accessibilityLabel="Support">
              <Icon name="verified" size={17} color={colors.blue700} />
            </View>
          )}
        </View>
        <Text style={[font, styles.last, conversation.unread && styles.lastUnread]} numberOfLines={1}>
          {conversation.lastMessage?.text ?? 'No messages yet'}
        </Text>
      </View>
      <View style={styles.meta}>
        <Text style={[font, styles.time]}>{formatTime(conversation.lastMessage?.sentAt ?? conversation.updatedAt)}</Text>
        {conversation.unread && <View style={styles.dot} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream, paddingTop: 12},
  title: {fontSize: type.display, color: colors.ink, fontFamily: fonts.display, paddingHorizontal: spacing.screen, marginBottom: 16},
  search: {paddingHorizontal: spacing.screen, marginBottom: 12},
  list: {paddingHorizontal: spacing.screen, paddingBottom: 24},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, borderBottomWidth: 1, borderBottomColor: colors.line},
  pressed: {opacity: 0.7},
  avatar: {width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blue100, alignItems: 'center', justifyContent: 'center'},
  avatarText: {fontSize: type.caption, color: colors.blue900, fontFamily: fonts.bold},
  copy: {flex: 1},
  nameRow: {flexDirection: 'row', alignItems: 'center', gap: 5},
  name: {flexShrink: 1, fontSize: type.label, color: colors.ink, fontFamily: fonts.semibold},
  bold: {fontFamily: fonts.bold},
  last: {fontSize: type.small, color: colors.muted, marginTop: 4},
  lastUnread: {color: colors.ink, fontFamily: fonts.semibold},
  meta: {alignItems: 'flex-end', gap: 8},
  time: {fontSize: type.caption, color: colors.muted},
  dot: {width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blue700},
});
