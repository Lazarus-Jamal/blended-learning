import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { db } from '../../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { updateSubmission, Submission, Assessment } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Check, Award, MessageCircle, Info } from 'lucide-react-native';

export default function GradeSubmissionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [manualPoints, setManualPoints] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!id) return;
    async function fetchData() {
      const sSnap = await getDoc(doc(db, 'submissions', id!));
      if (sSnap.exists()) {
        const sData = { id: sSnap.id, ...sSnap.data() } as Submission;
        setSubmission(sData);
        setFeedback(sData.teacherFeedback || '');
        
        const aSnap = await getDoc(doc(db, 'assessments', sData.assessmentId));
        if (aSnap.exists()) {
          const aData = { id: aSnap.id, ...aSnap.data() } as Assessment;
          setAssessment(aData);
          
          // Initialiser les points manuels (ceux déjà enregistrés ou 0)
          // Dans une version simplifiée, on va juste permettre d'ajuster le score total
          // Mais ici on veut quelque chose de propre.
        }
      }
      setLoading(false);
    }
    fetchData();
  }, [id]);

  const handleSaveGrade = async () => {
    if (!submission || !assessment) return;
    
    setSaving(true);
    try {
      // Calcul du nouveau score (on additionne les points auto + manuels si on gérait par question)
      // Pour faire simple ici, on demande le score final ajusté ou on ajoute les points manuels.
      // Mettons à jour le statut et le feedback.
      
      const totalScore = submission.score; // À améliorer si on veut recalculer
      const passed = (totalScore / submission.totalPoints) * 100 >= assessment.passingScore;

      await updateSubmission(submission.id, {
        status: 'graded',
        teacherFeedback: feedback,
        isPassed: passed,
        gradedBy: user!.uid,
      });

      Alert.alert('✅ Terminé', 'La note et les commentaires ont été enregistrés.');
      router.back();
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  if (!submission || !assessment) return <View style={styles.errorBox}><Text>Données introuvables.</Text></View>;

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Correction : {submission.studentName}</Text>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveGrade} disabled={saving}>
          {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Valider</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Score actuel (auto)</Text>
          <Text style={styles.infoValue}>{submission.score} / {submission.totalPoints}</Text>
        </View>

        <Text style={styles.sectionTitle}>Réponses de l'élève</Text>
        {assessment.questions.map((q, idx) => (
          <View key={q.id} style={styles.qCard}>
            <View style={styles.qHeader}>
              <Text style={styles.qIndex}>Question {idx + 1} ({q.points} pts)</Text>
              <Text style={styles.qType}>{q.type === 'mcq' ? 'QCM' : 'Texte libre'}</Text>
            </View>
            <Text style={styles.qText}>{q.text}</Text>
            
            <View style={styles.answerBox}>
              <Text style={styles.answerLabel}>Réponse donnée :</Text>
              {q.type === 'mcq' ? (
                <Text style={[styles.answerValue, submission.answers[idx] === q.correctAnswer ? { color: COLORS.success } : { color: COLORS.error }]}>
                  {q.options?.[submission.answers[idx]] || 'Aucune'} 
                  {submission.answers[idx] === q.correctAnswer ? ' (Correct)' : ' (Incorrect)'}
                </Text>
              ) : (
                <Text style={styles.answerValue}>{submission.answers[idx] || 'Pas de réponse'}</Text>
              )}
            </View>
          </View>
        ))}

        <View style={styles.feedbackSection}>
          <Text style={styles.sectionTitle}>Commentaires du formateur</Text>
          <TextInput
            style={styles.feedbackInput}
            value={feedback}
            onChangeText={setFeedback}
            placeholder="Conseils, encouragements ou explications pour l'élève..."
            multiline
            numberOfLines={4}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.md, 
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border 
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, flex: 1, marginHorizontal: 12 },
  saveBtn: { backgroundColor: COLORS.success, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  scroll: { padding: SPACING.md },
  infoBox: { backgroundColor: COLORS.primaryLight, padding: SPACING.md, borderRadius: 16, marginBottom: SPACING.lg, alignItems: 'center' },
  infoLabel: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginBottom: 4 },
  infoValue: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 12, marginTop: 8 },
  qCard: { backgroundColor: COLORS.surface, padding: SPACING.md, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  qIndex: { fontSize: 12, fontWeight: '700', color: COLORS.textSec },
  qType: { fontSize: 11, color: COLORS.textLight, textTransform: 'uppercase' },
  qText: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  answerBox: { backgroundColor: COLORS.surfaceAlt, padding: 12, borderRadius: 8 },
  answerLabel: { fontSize: 11, color: COLORS.textLight, marginBottom: 4 },
  answerValue: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  feedbackSection: { marginTop: SPACING.md, marginBottom: 40 },
  feedbackInput: { 
    backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, fontSize: 14, 
    color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, textAlignVertical: 'top' 
  },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
