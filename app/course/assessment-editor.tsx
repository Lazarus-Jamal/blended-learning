import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Modal, FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { saveAssessment, getAssessmentByCourse, Question, Assessment } from '../../hooks/useFirestore';
import {
  ArrowLeft, Plus, Trash2, Check, X, 
  HelpCircle, ChevronDown, List, Type
} from 'lucide-react-native';

export default function AssessmentEditorScreen() {
  const { courseId, courseTitle } = useLocalSearchParams<{ courseId: string; courseTitle: string }>();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assessmentId, setAssessmentId] = useState<string | undefined>();
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState('50');
  const [questions, setQuestions] = useState<Question[]>([]);
  
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  useEffect(() => {
    if (courseId) {
      getAssessmentByCourse(courseId).then(data => {
        if (data) {
          setAssessmentId(data.id);
          setDescription(data.description);
          setPassingScore(String(data.passingScore));
          setQuestions(data.questions);
        }
        setLoading(false);
      });
    }
  }, [courseId]);

  const handleSave = async () => {
    if (questions.length === 0) {
      Alert.alert('Erreur', 'Ajoutez au moins une question.');
      return;
    }
    setSaving(true);
    try {
      await saveAssessment({
        id: assessmentId,
        courseId: courseId!,
        title: `Évaluation: ${courseTitle}`,
        description,
        questions,
        passingScore: parseInt(passingScore) || 50,
      });
      Alert.alert('✅ Succès', 'L\'évaluation a été enregistrée.');
      router.back();
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setSaving(false);
    }
  };

  const addQuestion = (q: Question) => {
    if (editingQuestion) {
      setQuestions(prev => prev.map(item => item.id === q.id ? q : item));
    } else {
      setQuestions(prev => [...prev, q]);
    }
    setShowQuestionModal(false);
    setEditingQuestion(null);
  };

  const deleteQuestion = (id: string) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  if (loading) return (
    <View style={styles.loadingBox}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );

  return (
    <View style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Éditeur d'Évaluation</Text>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Enregistrer</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.courseName}>{courseTitle}</Text>
        
        <Text style={styles.sectionTitle}>📝 Instructions générales</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          value={description}
          onChangeText={setDescription}
          placeholder="Consignes pour les étudiants..."
          multiline
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>🎯 Score de réussite (%)</Text>
            <TextInput
              style={styles.input}
              value={passingScore}
              onChangeText={setPassingScore}
              keyboardType="number-pad"
              placeholder="Ex: 50"
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>❓ Questions ({questions.length})</Text>
          <TouchableOpacity 
            style={styles.addBtn}
            onPress={() => { setEditingQuestion(null); setShowQuestionModal(true); }}
          >
            <Plus size={16} color="#fff" />
            <Text style={styles.addBtnText}>Ajouter</Text>
          </TouchableOpacity>
        </View>

        {questions.length === 0 ? (
          <View style={styles.emptyBox}>
            <HelpCircle size={40} color={COLORS.textLight} />
            <Text style={styles.emptyText}>Aucune question pour le moment.</Text>
          </View>
        ) : (
          questions.map((q, idx) => (
            <View key={q.id} style={styles.questionCard}>
              <View style={styles.qHeader}>
                <Text style={styles.qIndex}>Question {idx + 1}</Text>
                <View style={styles.qActions}>
                  <TouchableOpacity onPress={() => { setEditingQuestion(q); setShowQuestionModal(true); }}>
                    <Text style={styles.actionText}>Modifier</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteQuestion(q.id)}>
                    <Trash2 size={16} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.qText}>{q.text}</Text>
              <View style={styles.qFooter}>
                <Text style={styles.qType}>{q.type === 'mcq' ? '🔠 QCM' : '✍️ Texte'}</Text>
                <Text style={styles.qPoints}>{q.points} pts</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <QuestionModal 
        visible={showQuestionModal}
        initial={editingQuestion}
        onSave={addQuestion}
        onClose={() => setShowQuestionModal(false)}
      />
    </View>
  );
}

function QuestionModal({ visible, initial, onSave, onClose }: {
  visible: boolean; initial: Question | null; onSave: (q: Question) => void; onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [type, setType] = useState<'mcq' | 'text'>('mcq');
  const [points, setPoints] = useState('10');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [correctAnswer, setCorrectAnswer] = useState<number>(0);

  useEffect(() => {
    if (initial) {
      setText(initial.text);
      setType(initial.type);
      setPoints(String(initial.points));
      setOptions(initial.options || ['', '']);
      setCorrectAnswer(initial.correctAnswer || 0);
    } else {
      setText(''); setType('mcq'); setPoints('10'); setOptions(['', '']); setCorrectAnswer(0);
    }
  }, [initial, visible]);

  const handleSave = () => {
    if (!text.trim()) { Alert.alert('Erreur', 'Le texte de la question est requis.'); return; }
    if (type === 'mcq' && options.some(o => !o.trim())) { Alert.alert('Erreur', 'Toutes les options doivent être remplies.'); return; }
    
    onSave({
      id: initial?.id || Date.now().toString(),
      text: text.trim(),
      type,
      points: parseInt(points) || 0,
      options: type === 'mcq' ? options.map(o => o.trim()) : undefined,
      correctAnswer: type === 'mcq' ? correctAnswer : undefined,
    });
  };

  const addOption = () => setOptions([...options, '']);
  const removeOption = (idx: number) => setOptions(options.filter((_, i) => i !== idx));
  const updateOption = (val: string, idx: number) => {
    const newOptions = [...options];
    newOptions[idx] = val;
    setOptions(newOptions);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>{initial ? 'Modifier la question' : 'Nouvelle question'}</Text>
          
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Type de question</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity 
                style={[styles.typeBtn, type === 'mcq' && styles.typeBtnActive]} 
                onPress={() => setType('mcq')}
              >
                <List size={16} color={type === 'mcq' ? COLORS.primary : COLORS.textSec} />
                <Text style={[styles.typeBtnText, type === 'mcq' && { color: COLORS.primary }]}>QCM</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.typeBtn, type === 'text' && styles.typeBtnActive]} 
                onPress={() => setType('text')}
              >
                <Type size={16} color={type === 'text' ? COLORS.primary : COLORS.textSec} />
                <Text style={[styles.typeBtnText, type === 'text' && { color: COLORS.primary }]}>Texte libre</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Question</Text>
            <TextInput
              style={[styles.input, { height: 60 }]}
              value={text}
              onChangeText={setText}
              placeholder="Saisissez votre question..."
              multiline
            />

            <Text style={styles.label}>Points</Text>
            <TextInput
              style={styles.input}
              value={points}
              onChangeText={setPoints}
              keyboardType="number-pad"
            />

            {type === 'mcq' && (
              <View>
                <Text style={styles.label}>Options (Cochez la bonne réponse)</Text>
                {options.map((opt, idx) => (
                  <View key={idx} style={styles.optionRow}>
                    <TouchableOpacity 
                      style={[styles.checkCircle, correctAnswer === idx && styles.checkCircleActive]}
                      onPress={() => setCorrectAnswer(idx)}
                    >
                      {correctAnswer === idx && <Check size={12} color="#fff" />}
                    </TouchableOpacity>
                    <TextInput
                      style={[styles.input, { flex: 1, marginBottom: 0 }]}
                      value={opt}
                      onChangeText={(val) => updateOption(val, idx)}
                      placeholder={`Option ${idx + 1}`}
                    />
                    {options.length > 2 && (
                      <TouchableOpacity onPress={() => removeOption(idx)} style={styles.removeOpt}>
                        <X size={16} color={COLORS.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
                <TouchableOpacity style={styles.addOptionBtn} onPress={addOption}>
                  <Text style={styles.addOptionText}>+ Ajouter une option</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnCancel} onPress={onClose}>
                <Text style={styles.btnCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSave}>
                <Text style={styles.btnSaveText}>Valider</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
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
  saveBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: BORDER_RADIUS.md },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  scroll: { padding: SPACING.md },
  courseName: { fontSize: 14, color: COLORS.textLight, marginBottom: SPACING.lg },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md, marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.lg, marginBottom: 8 },
  input: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.md, padding: SPACING.md,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.md,
  },
  row: { flexDirection: 'row', gap: SPACING.md },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: BORDER_RADIUS.full },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyBox: { alignItems: 'center', padding: 40, opacity: 0.5 },
  emptyText: { marginTop: 8, color: COLORS.textLight },
  questionCard: {
    backgroundColor: COLORS.surface, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.sm, ...SHADOWS.sm,
  },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  qIndex: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  qActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionText: { fontSize: 12, color: COLORS.info },
  qText: { fontSize: 14, color: COLORS.text, marginBottom: 12 },
  qFooter: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 8 },
  qType: { fontSize: 11, color: COLORS.textSec },
  qPoints: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.lg, maxHeight: '90%' },
  modalHandle: { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: SPACING.md },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: SPACING.lg },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSec, marginBottom: 6 },
  typeRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.md },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border },
  typeBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  typeBtnText: { fontSize: 12, fontWeight: '600' },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  checkCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  checkCircleActive: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  removeOpt: { padding: 4 },
  addOptionBtn: { padding: 8 },
  addOptionText: { color: COLORS.primary, fontSize: 13, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: SPACING.xl, paddingBottom: 20 },
  btnCancel: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  btnCancelText: { fontWeight: '600', color: COLORS.textSec },
  btnSave: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  btnSaveText: { fontWeight: '700', color: '#fff' },
});
