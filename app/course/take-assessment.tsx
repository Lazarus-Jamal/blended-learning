import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Modal, SafeAreaView, Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { getAssessmentByCourse, saveSubmission, Assessment, Question } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, CheckCircle, Clock, ChevronRight, Award, AlertCircle } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function TakeAssessmentScreen() {
  const { courseId, courseTitle } = useLocalSearchParams<{ courseId: string; courseTitle: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<any[]>([]);
  const [finished, setFinished] = useState(false);
  const [scoreInfo, setScoreInfo] = useState<{ score: number, total: number, passed: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (courseId) {
      getAssessmentByCourse(courseId).then(data => {
        if (data) {
          setAssessment(data);
          setAnswers(new Array(data.questions.length).fill(null));
        }
        setLoading(false);
      });
    }
  }, [courseId]);

  const handleSelectOption = (optIdx: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIdx] = optIdx;
    setAnswers(newAnswers);
  };

  const handleTextAnswer = (text: string) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIdx] = text;
    setAnswers(newAnswers);
  };

  const calculateScore = () => {
    if (!assessment) return { score: 0, total: 0, passed: false };
    
    let totalPoints = 0;
    let earnedPoints = 0;

    assessment.questions.forEach((q, idx) => {
      totalPoints += q.points;
      if (q.type === 'mcq') {
        if (answers[idx] === q.correctAnswer) {
          earnedPoints += q.points;
        }
      } else {
        // Pour le texte libre, on met 0 par défaut (nécessite correction manuelle)
        // Ou on pourrait considérer que toute réponse vaut des points si non vide ? 
        // Restons sur 0 points pour les textes (correction prof plus tard)
      }
    });

    const pct = (earnedPoints / totalPoints) * 100;
    return {
      score: earnedPoints,
      total: totalPoints,
      passed: pct >= assessment.passingScore
    };
  };

  const handleSubmit = async () => {
    if (answers.includes(null)) {
      Alert.alert('Incomplet', 'Veuillez répondre à toutes les questions.');
      return;
    }

    setSaving(true);
    const result = calculateScore();
    
    try {
      await saveSubmission({
        assessmentId: assessment!.id,
        courseId: courseId!,
        studentId: user!.uid,
        studentName: user!.name || 'Étudiant',
        answers,
        score: result.score,
        totalPoints: result.total,
        isPassed: result.passed,
        status: assessment!.questions.some(q => q.type === 'text') ? 'pending' : 'graded',
        createdAt: new Date().toISOString(),
      });

      setScoreInfo(result);
      setFinished(true);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <View style={styles.loadingBox}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );

  if (!assessment) return (
    <View style={styles.errorBox}>
      <AlertCircle size={48} color={COLORS.error} />
      <Text style={styles.errorText}>Aucune évaluation trouvée pour ce cours.</Text>
      <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
        <Text style={styles.backLinkText}>Retour au cours</Text>
      </TouchableOpacity>
    </View>
  );

  if (finished && scoreInfo) {
    return (
      <SafeAreaView style={styles.finishedPage}>
        <View style={styles.resultCard}>
          <View style={[styles.resultIcon, { backgroundColor: scoreInfo.passed ? COLORS.successBg : COLORS.errorBg }]}>
            {scoreInfo.passed ? <Award size={60} color={COLORS.success} /> : <AlertCircle size={60} color={COLORS.error} />}
          </View>
          <Text style={styles.resultTitle}>{scoreInfo.passed ? 'Félicitations !' : 'Continuez vos efforts'}</Text>
          <Text style={styles.resultStatus}>
            {scoreInfo.passed ? 'Vous avez réussi l\'épreuve.' : 'Le score minimum n\'a pas été atteint.'}
          </Text>
          
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>Votre Score</Text>
            <Text style={[styles.scoreValue, { color: scoreInfo.passed ? COLORS.success : COLORS.error }]}>
              {scoreInfo.score} / {scoreInfo.total}
            </Text>
            <Text style={styles.scorePct}>{Math.round((scoreInfo.score / scoreInfo.total) * 100)}%</Text>
          </View>

          <TouchableOpacity style={styles.finishBtn} onPress={() => router.back()}>
            <Text style={styles.finishBtnText}>Terminer</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const q = assessment.questions[currentQuestionIdx];

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>Question {currentQuestionIdx + 1} sur {assessment.questions.length}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${((currentQuestionIdx + 1) / assessment.questions.length) * 100}%` }]} />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.qCard}>
          <Text style={styles.qPoints}>{q.points} points</Text>
          <Text style={styles.qText}>{q.text}</Text>

          {q.type === 'mcq' ? (
            <View style={styles.optionsList}>
              {q.options?.map((opt, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  style={[styles.optionItem, answers[currentQuestionIdx] === idx && styles.optionSelected]}
                  onPress={() => handleSelectOption(idx)}
                >
                  <View style={[styles.radio, answers[currentQuestionIdx] === idx && styles.radioSelected]}>
                    {answers[currentQuestionIdx] === idx && <View style={styles.radioInner} />}
                  </View>
                  <Text style={[styles.optionText, answers[currentQuestionIdx] === idx && styles.optionTextSelected]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.textAnswerBox}>
              <Text style={styles.textHint}>Ce type de question sera corrigé manuellement par votre formateur.</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Écrivez votre réponse ici..."
                multiline
                numberOfLines={6}
                value={answers[currentQuestionIdx] || ''}
                onChangeText={handleTextAnswer}
              />
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.navBtn, currentQuestionIdx === 0 && { opacity: 0 }]}
          disabled={currentQuestionIdx === 0}
          onPress={() => setCurrentQuestionIdx(prev => prev - 1)}
        >
          <Text style={styles.navBtnText}>Précédent</Text>
        </TouchableOpacity>

        {currentQuestionIdx === assessment.questions.length - 1 ? (
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.submitBtnText}>Envoyer</Text>}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.navBtn} onPress={() => setCurrentQuestionIdx(prev => prev + 1)}>
            <Text style={styles.navBtnText}>Suivant</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  header: { 
    flexDirection: 'row', alignItems: 'center', padding: SPACING.md, 
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border 
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  progressHeader: { flex: 1, marginLeft: SPACING.md },
  progressText: { fontSize: 12, fontWeight: '700', color: COLORS.textSec, marginBottom: 4 },
  progressBar: { height: 6, backgroundColor: COLORS.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary },
  scroll: { padding: SPACING.md },
  qCard: { backgroundColor: COLORS.surface, padding: SPACING.lg, borderRadius: BORDER_RADIUS.xl, ...SHADOWS.md },
  qPoints: { fontSize: 12, fontWeight: '800', color: COLORS.success, marginBottom: 8, textAlign: 'right' },
  qText: { fontSize: 18, fontWeight: '700', color: COLORS.text, lineHeight: 26, marginBottom: SPACING.xl },
  optionsList: { gap: SPACING.sm },
  optionItem: { 
    flexDirection: 'row', alignItems: 'center', padding: SPACING.md, 
    borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border 
  },
  optionSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.border, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  radioSelected: { borderColor: COLORS.primary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  optionText: { fontSize: 15, color: COLORS.textSec, fontWeight: '500' },
  optionTextSelected: { color: COLORS.primary, fontWeight: '700' },
  textAnswerBox: { marginTop: SPACING.md },
  textHint: { fontSize: 12, color: COLORS.textLight, fontStyle: 'italic', marginBottom: 12 },
  textInput: { 
    backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, 
    fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, textAlignVertical: 'top' 
  },
  footer: { 
    flexDirection: 'row', justifyContent: 'space-between', padding: SPACING.lg, 
    backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border 
  },
  navBtn: { paddingVertical: 12, paddingHorizontal: 24 },
  navBtnText: { color: COLORS.textSec, fontWeight: '700' },
  submitBtn: { backgroundColor: COLORS.primary, paddingVertical: 12, paddingHorizontal: 32, borderRadius: BORDER_RADIUS.lg },
  submitBtnText: { color: '#fff', fontWeight: '800' },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  errorText: { fontSize: 16, color: COLORS.textSec, textAlign: 'center', marginTop: 16 },
  backLink: { marginTop: 20, padding: 10 },
  backLinkText: { color: COLORS.primary, fontWeight: '700' },
  finishedPage: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', padding: SPACING.xl },
  resultCard: { backgroundColor: COLORS.surface, borderRadius: 32, padding: 32, alignItems: 'center', ...SHADOWS.lg },
  resultIcon: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  resultTitle: { fontSize: 24, fontWeight: '900', color: COLORS.text, marginBottom: 8 },
  resultStatus: { fontSize: 15, color: COLORS.textSec, textAlign: 'center', marginBottom: 32 },
  scoreBox: { alignItems: 'center', marginBottom: 40 },
  scoreLabel: { fontSize: 13, color: COLORS.textLight, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  scoreValue: { fontSize: 48, fontWeight: '900' },
  scorePct: { fontSize: 18, color: COLORS.textSec, fontWeight: '600', marginTop: 4 },
  finishBtn: { backgroundColor: COLORS.text, width: '100%', paddingVertical: 18, borderRadius: 18, alignItems: 'center' },
  finishBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
