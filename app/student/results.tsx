import React from 'react';
import {
  StyleSheet, View, Text, FlatList, TouchableOpacity,
  ActivityIndicator, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useSubmissions, Submission } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Award, Calendar, CheckCircle, XCircle } from 'lucide-react-native';

export default function StudentResultsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { submissions, loading } = useSubmissions(user?.uid);

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes Résultats</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={submissions}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <ResultCard submission={item} />}
          ListHeaderComponent={
            <View style={styles.summaryCard}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryVal}>{submissions.length}</Text>
                <Text style={styles.summaryLab}>Épreuves</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryVal, { color: COLORS.success }]}>
                  {submissions.filter(s => s.isPassed).length}
                </Text>
                <Text style={styles.summaryLab}>Réussies</Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Award size={48} color={COLORS.textLight} />
              <Text style={styles.emptyText}>Vous n'avez pas encore passé d'évaluations.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

function ResultCard({ submission }: { submission: Submission }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardMain}>
        <View style={[styles.statusIcon, { backgroundColor: submission.status === 'pending' ? COLORS.warningBg : (submission.isPassed ? COLORS.successBg : COLORS.errorBg) }]}>
          {submission.status === 'pending' ? <Clock size={20} color={COLORS.warning} /> : (submission.isPassed ? <CheckCircle size={20} color={COLORS.success} /> : <XCircle size={20} color={COLORS.error} />)}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.courseName} numberOfLines={1}>Évaluation de cours</Text>
          <View style={styles.dateRow}>
            <Calendar size={12} color={COLORS.textLight} />
            <Text style={styles.dateText}>
              {new Date(submission.createdAt).toLocaleDateString()}
              {submission.status === 'pending' && ' · ⏳ En attente de correction'}
            </Text>
          </View>
        </View>
        <View style={styles.scoreContainer}>
          <Text style={[styles.scoreText, { color: submission.status === 'pending' ? COLORS.textLight : (submission.isPassed ? COLORS.success : COLORS.error) }]}>
            {submission.score}/{submission.totalPoints}
          </Text>
          <Text style={styles.pctText}>{Math.round((submission.score / submission.totalPoints) * 100)}%</Text>
        </View>
      </View>

      {submission.teacherFeedback && (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackTitle}>Commentaire du formateur :</Text>
          <Text style={styles.feedbackText}>"{submission.teacherFeedback}"</Text>
        </View>
      )}

      {submission.isPassed && submission.status === 'graded' && (
        <TouchableOpacity 
          style={styles.certBtn}
          onPress={() => router.push(`/student/certificate/${submission.id}`)}
        >
          <Award size={14} color="#D4AF37" />
          <Text style={styles.certBtnText}>Voir mon certificat</Text>
        </TouchableOpacity>
      )}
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
  list: { padding: SPACING.md },
  summaryCard: {
    flexDirection: 'row', backgroundColor: COLORS.text, padding: 24, borderRadius: 24, marginBottom: SPACING.lg,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 24, fontWeight: '900', color: '#fff' },
  summaryLab: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 4 },
  summaryDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center' },
  card: { 
    backgroundColor: COLORS.surface, borderRadius: 20, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm 
  },
  cardMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  courseName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  dateText: { fontSize: 11, color: COLORS.textLight },
  scoreContainer: { alignItems: 'flex-end' },
  scoreText: { fontSize: 16, fontWeight: '800' },
  pctText: { fontSize: 11, color: COLORS.textLight, fontWeight: '600' },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { alignItems: 'center', padding: 60, opacity: 0.5 },
  emptyText: { marginTop: 16, textAlign: 'center', color: COLORS.textLight, fontSize: 14 },
  feedbackBox: { marginTop: 12, padding: 12, backgroundColor: COLORS.surfaceAlt, borderRadius: 12, borderLeftWidth: 3, borderLeftColor: COLORS.info },
  feedbackTitle: { fontSize: 11, fontWeight: '700', color: COLORS.textSec, marginBottom: 4 },
  feedbackText: { fontSize: 13, color: COLORS.text, fontStyle: 'italic', lineHeight: 18 },
  certBtn: { 
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, 
    padding: 10, borderRadius: 10, backgroundColor: '#fdfcf0', borderWidth: 1, borderColor: '#D4AF37', justifyContent: 'center'
  },
  certBtnText: { color: '#856404', fontSize: 12, fontWeight: '700' },
});
