import React from 'react';
import {
  StyleSheet, View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, SafeAreaView, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useConversations, Conversation } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, MessageSquare, ChevronRight, Search } from 'lucide-react-native';

export default function InboxScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { conversations, loading } = useConversations(user?.uid || '');

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const otherId = item.participants.find(p => p !== user?.uid);
            const otherName = item.participantNames[otherId || ''] || 'Utilisateur';
            
            return (
              <TouchableOpacity 
                style={styles.convCard}
                onPress={() => router.push(`/chat/${item.id}`)}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{otherName.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.convHeader}>
                    <Text style={styles.convName}>{otherName}</Text>
                    {item.lastMessageAt && (
                      <Text style={styles.convTime}>
                        {new Date(item.lastMessageAt).toLocaleTimeString([], { hour: '2h', minute: '2h' })}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.lastMsg} numberOfLines={1}>
                    {item.lastMessage || 'Démarrer la discussion...'}
                  </Text>
                </View>
                <ChevronRight size={16} color={COLORS.textLight} />
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <MessageSquare size={48} color={COLORS.textLight} opacity={0.3} />
              <Text style={styles.emptyText}>Vous n'avez pas encore de conversations.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    padding: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border 
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  list: { padding: SPACING.md },
  convCard: { 
    flexDirection: 'row', gap: 12, padding: 16, backgroundColor: COLORS.surface, 
    borderRadius: 16, marginBottom: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border
  },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  convHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  convName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  convTime: { fontSize: 10, color: COLORS.textLight },
  lastMsg: { fontSize: 13, color: COLORS.textSec },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, padding: 80, alignItems: 'center', opacity: 0.5 },
  emptyText: { marginTop: 16, textAlign: 'center', color: COLORS.textLight },
});
