import React, { useState } from 'react';
import {
  StyleSheet, View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useSubmissions, Submission } from '../../hooks/useFirestore';
import { ArrowLeft, User, Book, Award, Clock, ChevronRight, Filter } from 'lucide-react-native';

export default function AdminTrackingScreen() {
  const router = useRouter();
  const { submissions, loading } = useSubmissions();
  const [filter, setFilter] = useState<'all' | 'passed' | 'failed'>('all');

  const filteredData = submissions.filter(s => {
    if (filter === 'passed') return s.isPassed;
    if (filter === 'failed') return !s.isPassed;
    return true;
  });

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Suivi des Évaluations</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.filterBar}>
        <FilterTab label="Tous" active={filter === 'all'} onPress={() => setFilter('all')} />
        <FilterTab label="Réussis" active={filter === 'passed'} onPress={() => setFilter('passed')} />
        <FilterTab label="Échecs" active={filter === 'failed'} onPress={() => setFilter('failed')} />
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredData}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <SubmissionCard submission={item} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Award size={48} color={COLORS.textLight} />
              <Text style={styles.emptyText}>Aucune évaluation soumise pour le moment.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

function FilterTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity 
      style={[styles.filterTab, active && styles.filterTabActive]} 
      onPress={onPress}
    >
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function SubmissionCard({ submission }: { submission: Submission }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{submission.studentName.charAt(0)}</Text>
          </View>
          <View>
            <Text style={styles.studentName}>{submission.studentName}</Text>
            <Text style={styles.date}>{new Date(submission.createdAt).toLocaleDateString()}</Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: submission.isPassed ? COLORS.successBg : COLORS.errorBg }]}>
          <Text style={[styles.badgeText, { color: submission.isPassed ? COLORS.success : COLORS.error }]}>
            {submission.isPassed ? 'Réussi' : 'Échec'}
          </Text>
        </View>
      </View>

      <View style={styles.courseInfo}>
        <Book size={14} color={COLORS.textLight} />
        <Text style={styles.courseName} numberOfLines={1}>Cours ID: {submission.courseId.substring(0, 8)}...</Text>
      </View>

      <View style={styles.scoreRow}>
        <View style={styles.scoreInfo}>
          <Text style={styles.scoreLabel}>Score final</Text>
          <Text style={[styles.scoreValue, { color: submission.isPassed ? COLORS.success : COLORS.error }]}>
            {submission.score} / {submission.totalPoints}
          </Text>
        </View>
        <View style={styles.scoreInfo}>
          <Text style={styles.scoreLabel}>Statut</Text>
          <Text style={[styles.scoreValue, { color: submission.status === 'pending' ? COLORS.warning : COLORS.info }]}>
            {submission.status === 'pending' ? '⏳ À corriger' : '✅ Corrigé'}
          </Text>
        </View>
        
        <TouchableOpacity 
          style={styles.gradeBtn}
          onPress={() => router.push({ pathname: '/admin/grade-submission', params: { id: submission.id } })}
        >
          <Text style={styles.gradeBtnText}>{submission.status === 'pending' ? 'Corriger' : 'Voir'}</Text>
          <ChevronRight size={14} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  filterBar: { flexDirection: 'row', padding: SPACING.md, gap: SPACING.sm },
  filterTab: { 
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, 
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border 
  },
  filterTabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.textSec },
  filterTextActive: { color: '#fff' },
  list: { padding: SPACING.md, gap: SPACING.md },
  card: { 
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.md, 
    borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm 
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.md },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  studentName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  date: { fontSize: 11, color: COLORS.textLight },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  courseInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.md, opacity: 0.7 },
  courseName: { fontSize: 12, color: COLORS.textSec },
  scoreRow: { flexDirection: 'row', gap: 40, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border },
  scoreLabel: { fontSize: 11, color: COLORS.textLight, marginBottom: 2 },
  scoreValue: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  gradeBtn: { 
    flexDirection: 'row', alignItems: 'center', gap: 4, 
    backgroundColor: COLORS.text, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
    marginLeft: 'auto', alignSelf: 'center'
  },
  gradeBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { alignItems: 'center', padding: 60, opacity: 0.5 },
  emptyText: { marginTop: 16, textAlign: 'center', color: COLORS.textLight },
});
