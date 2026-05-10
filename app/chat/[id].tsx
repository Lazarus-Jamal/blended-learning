import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, SafeAreaView, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useMessages, sendMessage, doc, getDoc } from '../../hooks/useFirestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Send, Phone, Video } from 'lucide-react-native';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { messages, loading } = useMessages(id || '');
  const [text, setText] = useState('');
  const [otherName, setOtherName] = useState('Discussion');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    async function fetchConv() {
      if (!id) return;
      const snap = await getDoc(doc(db, 'conversations', id));
      if (snap.exists()) {
        const data = snap.data();
        const otherId = data.participants.find((p: string) => p !== user?.uid);
        setOtherName(data.participantNames[otherId] || 'Utilisateur');
      }
    }
    fetchConv();
  }, [id]);

  const handleSend = async () => {
    if (!text.trim() || !id || !user) return;
    const msgText = text.trim();
    setText('');
    try {
      await sendMessage(id, user.uid, user.name || 'Anonyme', msgText);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={20} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <View style={styles.smallAvatar}>
              <Text style={styles.smallAvatarText}>{otherName.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.headerTitle}>{otherName}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconBtn}><Phone size={18} color={COLORS.textSec} /></TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn}><Video size={18} color={COLORS.textSec} /></TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.messageList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
            renderItem={({ item }) => {
              const isMine = item.senderId === user?.uid;
              return (
                <View style={[styles.messageRow, isMine ? styles.myRow : styles.theirRow]}>
                  <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble]}>
                    <Text style={[styles.messageText, isMine ? styles.myText : styles.theirText]}>
                      {item.text}
                    </Text>
                    <Text style={[styles.timeText, isMine ? styles.myTime : styles.theirTime]}>
                      {new Date(item.createdAt).toLocaleTimeString([], { hour: '2h', minute: '2h' })}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        <View style={styles.inputArea}>
          <TextInput
            style={styles.input}
            placeholder="Écrivez votre message..."
            value={text}
            onChangeText={setText}
            multiline
          />
          <TouchableOpacity 
            style={[styles.sendBtn, !text.trim() && { opacity: 0.5 }]} 
            onPress={handleSend}
            disabled={!text.trim()}
          >
            <Send size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f5f7fb' },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    padding: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border 
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  headerInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, marginLeft: 10 },
  smallAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  smallAvatarText: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  headerTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  headerActions: { flexDirection: 'row', gap: 15 },
  iconBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  messageList: { padding: SPACING.md },
  messageRow: { marginBottom: 12, width: '100%', flexDirection: 'row' },
  myRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 20 },
  myBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  theirBubble: { backgroundColor: COLORS.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: COLORS.border },
  messageText: { fontSize: 14, lineHeight: 20 },
  myText: { color: '#fff' },
  theirText: { color: COLORS.text },
  timeText: { fontSize: 9, marginTop: 4, alignSelf: 'flex-end' },
  myTime: { color: 'rgba(255,255,255,0.7)' },
  theirTime: { color: COLORS.textLight },
  inputArea: { 
    flexDirection: 'row', padding: SPACING.md, backgroundColor: COLORS.surface, 
    borderTopWidth: 1, borderTopColor: COLORS.border, alignItems: 'flex-end', gap: 10 
  },
  input: { 
    flex: 1, backgroundColor: COLORS.surfaceAlt, borderRadius: 24, 
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, maxHeight: 100 
  },
  sendBtn: { 
    width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', ...SHADOWS.md 
  },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
