import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {messagesApi, type MessageApi} from '../../api/endpoints';
import {Icon} from '../../components/Icon';
import {TitleBar} from '../../components/Layout';
import {colors, fonts, radius, spacing, type} from '../../theme/tokens';

const font = {fontFamily: fonts.family};

export function ConversationScreen({conversationId, onBack}: {conversationId: string; onBack: () => void}) {
  const [messages, setMessages] = useState<MessageApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await messagesApi.messages(conversationId);
      setMessages(res.data);
    } catch {
      // Keep empty
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const sent = await messagesApi.send(conversationId, text);
      setMessages(prev => [...prev, sent]);
      setDraft('');
    } catch (e) {
      Alert.alert('Message not sent', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TitleBar title="Conversation" onBack={onBack} />
      {loading && !messages.length ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.blue700} />
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={styles.list}
          renderItem={({item}) => (
            <View style={[styles.bubble, item.isMine ? styles.bubbleMe : styles.bubbleThem]}>
              <Text style={[font, styles.text, item.isMine && styles.textMe]}>{item.text}</Text>
              <Text style={[font, styles.time, item.isMine && styles.timeMe]}>
                {new Date(item.sentAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
              </Text>
            </View>
          )}
        />
      )}
      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message…"
          placeholderTextColor={colors.muted}
          style={[font, styles.input]}
          onSubmitEditing={() => void send()}
        />
        <Pressable onPress={() => void send()} disabled={sending || !draft.trim()} style={[styles.sendBtn, (!draft.trim() || sending) && styles.sendDisabled]}>
          <Icon name="send" size={18} color={colors.onAccent} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  list: {padding: spacing.screen, gap: 10, paddingBottom: 20},
  bubble: {maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16},
  bubbleMe: {alignSelf: 'flex-end', backgroundColor: colors.bubbleMe, borderBottomRightRadius: 4},
  bubbleThem: {alignSelf: 'flex-start', backgroundColor: colors.bubble, borderBottomLeftRadius: 4},
  text: {fontSize: type.small, color: colors.ink, lineHeight: 20},
  textMe: {color: colors.onAccent},
  time: {fontSize: 10, color: colors.muted, marginTop: 4, alignSelf: 'flex-end'},
  timeMe: {color: 'rgba(255,255,255,0.75)'},
  composer: {flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.sand, borderTopWidth: 1, borderTopColor: colors.line},
  input: {flex: 1, minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sandLine, paddingHorizontal: 16, fontSize: type.small, color: colors.ink},
  sendBtn: {width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blue700, alignItems: 'center', justifyContent: 'center'},
  sendDisabled: {opacity: 0.45},
});
