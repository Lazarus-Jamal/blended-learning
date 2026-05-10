import React from 'react';
import {
  StyleSheet, View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useNotifications, markNotificationRead, Notification } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Bell, MessageSquare, BookOpen, Award, CheckCircle } from 'lucide-react-native';

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { notifications, loading } = useNotifications(user?.uid || '');

  const getIcon = (type: string) => {
    switch (type) {
      case 'message': return <MessageSquare size={18} color={COLORS.info} />;
      case 'course': return <BookOpen size={18} color={COLORS.primary} />;
      case 'grade': return <Award size={18} color={COLORS.accent} />;
      default: return <Bell size={18} color={COLORS.textLight} />;
    }
  };

  const handlePress = async (notif: Notification) => {
    await markNotificationRead(notif.id);
    if (notif.link) {
      router.push(notif.link as any);
    }
  };

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.notifCard, !item.read && styles.notifUnread]}
              onPress={() => handlePress(item)}
            >
              <View style={styles.iconContainer}>
                {getIcon(item.type)}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.notifHeader}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  {!item.read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifBody}>{item.body}</Text>
                <Text style={styles.notifDate}>{new Date(item.createdAt).toLocaleDateString()} à {new Date(item.createdAt).toLocaleTimeString([], { hour: '2h', minute: '2h' })}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Bell size={48} color={COLORS.textLight} opacity={0.3} />
              <Text style={styles.emptyText}>Aucune notification pour le moment.</Text>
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
  notifCard: { 
    flexDirection: 'row', gap: 12, padding: 16, backgroundColor: COLORS.surface, 
    borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border 
  },
  notifUnread: { backgroundColor: '#f0f9ff', borderColor: '#bae6fd' },
  iconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  notifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  notifTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.info },
  notifBody: { fontSize: 13, color: COLORS.textSec, lineHeight: 18 },
  notifDate: { fontSize: 10, color: COLORS.textLight, marginTop: 8 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, padding: 80, alignItems: 'center', opacity: 0.5 },
  emptyText: { marginTop: 16, textAlign: 'center', color: COLORS.textLight },
});
