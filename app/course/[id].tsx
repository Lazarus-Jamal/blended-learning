import React, { useEffect, useState } from 'react';
import {
  StyleSheet, ScrollView, TouchableOpacity, Image,
  SafeAreaView, ActivityIndicator, View as RNView,
} from 'react-native';
import { Text } from '@/components/Themed';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Course, Module, Assessment, getAssessmentByCourse, rateCourse, useSubmissions, startConversation, UserProfile } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowLeft, Play, FileText, CheckCircle, Clock,
  BookOpen, Users, Star, Award, Lock, HelpCircle, Edit,
} from 'lucide-react-native';

// ─── Icônes & couleurs par type de module ─────────────────────────────────────

const MODULE_TYPE = {
  video:    { icon: Play,       label: 'Vidéo',     bg: COLORS.infoBg,     color: COLORS.info    },
  pdf:      { icon: FileText,   label: 'Document',  bg: COLORS.accentLight, color: COLORS.warning },
  audio:    { icon: BookOpen,   label: 'Audio',     bg: '#F3E8FF',          color: '#7C3AED'      },
  quiz:     { icon: HelpCircle, label: 'Quiz',      bg: COLORS.primaryLight,color: COLORS.primary },
  exercice: { icon: Edit,       label: 'Exercice',  bg: '#E0F2FE',          color: '#0369A1'      },
  document: { icon: FileText,   label: 'Document',  bg: COLORS.accentLight, color: COLORS.warning },
};

// ─── Écran principal ──────────────────────────────────────────────────────────

export default function CourseDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const { submissions } = useSubmissions(user?.uid || undefined, (id as string) || undefined);
  const passedSubmission = submissions.find(s => s.isPassed && s.status === 'graded');
  const canEdit = user?.role === 'admin' || user?.role === 'teacher';

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(db, 'courses', id), snap => {
      if (snap.exists()) {
        setCourse({ id: snap.id, ...snap.data() } as Course);
      }
      setLoading(false);
    });

    getAssessmentByCourse(id).then(assess => setAssessment(assess));

    return () => unsub();
  }, [id]);

  const handleRate = async (score: number) => {
    if (!user || !course) return;
    try {
      await rateCourse(course.id, user.uid, score);
      Alert.alert('Merci !', 'Votre note a été enregistrée.');
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    }
  };

  const handleContact = async () => {
    if (!user || !course || !course.teacherId) return;
    try {
      const teacherProfile: UserProfile = {
        uid: course.teacherId,
        name: course.teacherName || 'Formateur',
        email: '', // Not needed for conversation start
        role: 'teacher',
        createdAt: ''
      };
      const userProfile: UserProfile = {
        uid: user.uid,
        name: user.name || 'Étudiant',
        email: user.email || '',
        role: 'student',
        createdAt: ''
      };
      const convId = await startConversation(userProfile, teacherProfile);
      router.push(`/chat/${convId}`);
    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', 'Impossible de démarrer la conversation.');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <RNView style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement du cours...</Text>
        </RNView>
      </SafeAreaView>
    );
  }

  if (!course) {
    return (
      <SafeAreaView style={styles.page}>
        <RNView style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={COLORS.text} />
          </TouchableOpacity>
        </RNView>
        <RNView style={styles.loadingBox}>
          <Text style={{ fontSize: 40 }}>😕</Text>
          <Text style={styles.notFoundText}>Cours introuvable</Text>
        </RNView>
      </SafeAreaView>
    );
  }

  const completedCount = course.modules.filter(m => false).length; // 0 pour l'instant
  const progressPct = course.modules.length > 0
    ? Math.round((completedCount / course.modules.length) * 100)
    : 0;

  return (
    <SafeAreaView style={styles.page}>
      {/* ── Header flottant ── */}
      <RNView style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{course.title}</Text>
        {canEdit ? (
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: COLORS.primaryLight }]}
            onPress={() => router.push(`/course/editor?id=${id}`)}>
            <Edit size={18} color={COLORS.primary} />
          </TouchableOpacity>
        ) : (
          <RNView style={{ width: 36 }} />
        )}
      </RNView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Image bannière ── */}
        <RNView style={styles.imageBox}>
          <Image
            source={{ uri: course.imageUrl || 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=600' }}
            style={styles.image}
          />
          {/* Badge catégorie sur l'image */}
          <RNView style={styles.catOverlay}>
            <Text style={styles.catOverlayText}>{course.category}</Text>
          </RNView>
        </RNView>

        {/* ── Infos du cours ── */}
        <RNView style={styles.infoCard}>
          <Text style={styles.courseTitle}>{course.title}</Text>
          
          {/* Rating Stars */}
          <RNView style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity key={star} onPress={() => handleRate(star)}>
                <Star 
                  size={20} 
                  color={star <= (course.ratedBy?.[user?.uid || ''] || Math.round(course.rating || 0)) ? COLORS.accent : COLORS.border} 
                  fill={star <= (course.ratedBy?.[user?.uid || ''] || Math.round(course.rating || 0)) ? COLORS.accent : 'transparent'}
                />
              </TouchableOpacity>
            ))}
            <Text style={styles.ratingCount}>({course.ratingCount || 0} avis)</Text>
          </RNView>

          {/* Meta chips */}
          <RNView style={styles.metaChips}>
            <MetaChip icon={<Star size={13} color={COLORS.accent} />} label={`${course.rating?.toFixed(1) || '—'} Note`} bg={COLORS.accentLight} />
            <MetaChip icon={<Clock size={13} color={COLORS.info} />} label={course.duration || '—'} bg={COLORS.infoBg} />
            <MetaChip icon={<BookOpen size={13} color={COLORS.primary} />} label={`${course.modules.length} modules`} bg={COLORS.primaryLight} />
            <MetaChip icon={<Users size={13} color="#7C3AED" />} label={`${course.enrolledStudents?.length || 0} inscrits`} bg="#F3E8FF" />
          </RNView>

          {/* Formateur */}
          <RNView style={styles.teacherRow}>
            <RNView style={styles.teacherAvatar}>
              <Text style={styles.teacherAvatarText}>{course.teacherName?.charAt(0)?.toUpperCase()}</Text>
            </RNView>
            <RNView>
              <Text style={styles.teacherLabel}>Formateur</Text>
              <Text style={styles.teacherName}>{course.teacherName}</Text>
            </RNView>
            
            {user?.uid !== course.teacherId && (
              <TouchableOpacity style={styles.contactBtn} onPress={handleContact}>
                <MessageSquare size={16} color={COLORS.primary} />
                <Text style={styles.contactBtnText}>Contacter</Text>
              </TouchableOpacity>
            )}
          </RNView>

          {/* Description */}
          <Text style={styles.description}>{course.description}</Text>

          {/* Barre de progression */}
          {course.modules.length > 0 && (
            <RNView style={styles.progressBox}>
              <RNView style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Votre progression</Text>
                <Text style={[styles.progressPct, { color: COLORS.primary }]}>{progressPct}%</Text>
              </RNView>
              <RNView style={styles.progressTrack}>
                <RNView style={[styles.progressFill, { width: `${progressPct}%` }]} />
              </RNView>
              <Text style={styles.progressSub}>{completedCount}/{course.modules.length} modules complétés</Text>
            </RNView>
          )}
        </RNView>

        {/* ── Liste des modules ── */}
        <RNView style={styles.modulesSection}>
          <Text style={styles.sectionTitle}>Contenu du cours</Text>
          <Text style={styles.sectionSub}>{course.modules.length} modules · {course.duration}</Text>

          {course.modules.length === 0 ? (
            <RNView style={styles.emptyModules}>
              <Text style={{ fontSize: 32 }}>📭</Text>
              <Text style={styles.emptyModulesText}>Aucun module pour l'instant.</Text>
            </RNView>
          ) : (
            course.modules
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map((module, index) => (
                <ModuleRow key={module.id} module={module} index={index} />
              ))
          )}

          {/* ── Bouton Évaluation ── */}
          {assessment && (
            <TouchableOpacity 
              style={styles.assessmentCard}
              onPress={() => router.push({
                pathname: '/course/take-assessment',
                params: { courseId: id, courseTitle: course.title }
              })}
            >
              <View style={styles.assessmentIcon}>
                <Award size={24} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.assessmentTitle}>Évaluation finale</Text>
                <Text style={styles.assessmentSub}>{assessment.questions.length} questions · Score requis: {assessment.passingScore}%</Text>
              </View>
              <ChevronRight size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          )}

          {/* ── Certificat ── */}
          {passedSubmission && (
            <TouchableOpacity 
              style={[styles.assessmentCard, { borderColor: '#D4AF37', backgroundColor: '#fdfcf0' }]}
              onPress={() => router.push(`/student/certificate/${passedSubmission.id}`)}
            >
              <View style={[styles.assessmentIcon, { backgroundColor: '#fdf3d3' }]}>
                <Award size={24} color="#D4AF37" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.assessmentTitle, { color: '#856404' }]}>Certificat de réussite</Text>
                <Text style={{ fontSize: 12, color: '#856404', opacity: 0.8 }}>Cliquez pour visualiser et partager</Text>
              </View>
              <ChevronRight size={20} color="#D4AF37" />
            </TouchableOpacity>
          )}
        </RNView>

        <RNView style={{ height: 110 }} />
      </ScrollView>

      {/* ── Bouton bas de page ── */}
      <RNView style={styles.bottomBar}>
        <TouchableOpacity style={styles.mainBtn}>
          <Play size={18} color="#fff" fill="#fff" />
          <Text style={styles.mainBtnText}>Commencer l'apprentissage</Text>
        </TouchableOpacity>
      </RNView>
    </SafeAreaView>
  );
}

// ─── Composant : Ligne de module ──────────────────────────────────────────────

function ModuleRow({ module, index }: { module: Module; index: number }) {
  const typeKey = (module.type as keyof typeof MODULE_TYPE) in MODULE_TYPE
    ? (module.type as keyof typeof MODULE_TYPE)
    : 'video';
  const t = MODULE_TYPE[typeKey];
  const IconComponent = t.icon;
  const completed = false; // À connecter au suivi réel plus tard

  return (
    <TouchableOpacity style={styles.moduleRow} activeOpacity={0.8}>
      {/* Numéro / Statut */}
      <RNView style={styles.moduleLeft}>
        {completed ? (
          <RNView style={[styles.moduleNum, { backgroundColor: COLORS.successBg }]}>
            <CheckCircle size={18} color={COLORS.success} />
          </RNView>
        ) : (
          <RNView style={[styles.moduleNum, { backgroundColor: COLORS.surfaceAlt }]}>
            <Text style={styles.moduleNumText}>{index + 1}</Text>
          </RNView>
        )}
      </RNView>

      {/* Icône type */}
      <RNView style={[styles.moduleTypeIcon, { backgroundColor: t.bg }]}>
        <IconComponent size={16} color={t.color} />
      </RNView>

      {/* Infos */}
      <RNView style={styles.moduleInfo}>
        <Text style={[styles.moduleTitle, completed && styles.moduleDone]} numberOfLines={2}>
          {module.title}
        </Text>
        <RNView style={styles.moduleMeta}>
          <Text style={[styles.moduleTypeLabel, { color: t.color }]}>{t.label}</Text>
          <Text style={styles.moduleDot}>·</Text>
          <Clock size={11} color={COLORS.textLight} />
          <Text style={styles.moduleDuration}>{module.duration}</Text>
        </RNView>
      </RNView>

      {/* Bouton play ou lock */}
      {completed ? (
        <RNView style={[styles.moduleAction, { backgroundColor: COLORS.successBg }]}>
          <CheckCircle size={16} color={COLORS.success} />
        </RNView>
      ) : (
        <RNView style={[styles.moduleAction, { backgroundColor: COLORS.primaryLight }]}>
          <Play size={14} color={COLORS.primary} fill={COLORS.primary} />
        </RNView>
      )}
    </TouchableOpacity>
  );
}

// ─── Composant : Meta chip ────────────────────────────────────────────────────

function MetaChip({ icon, label, bg }: { icon: React.ReactNode; label: string; bg: string }) {
  return (
    <RNView style={[styles.metaChip, { backgroundColor: bg }]}>
      {icon}
      <Text style={styles.metaChipText}>{label}</Text>
    </RNView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },

  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.md },
  loadingText: { color: COLORS.textLight, fontSize: 14 },
  notFoundText: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: SPACING.sm },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.surfaceAlt,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: {
    flex: 1, marginHorizontal: SPACING.sm,
    fontSize: 15, fontWeight: '700', color: COLORS.text, textAlign: 'center',
  },

  scroll: { paddingBottom: 20 },

  // Image
  imageBox: { position: 'relative' },
  image: { width: '100%', height: 210 },
  catOverlay: {
    position: 'absolute', bottom: SPACING.sm, left: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1, borderColor: COLORS.primary,
  },
  catOverlayText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },

  // Info card
  infoCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginTop: -SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  courseTitle: { fontSize: 22, fontWeight: '900', color: COLORS.text, marginBottom: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  ratingCount: { fontSize: 13, color: COLORS.textLight, marginLeft: 8 },

  // Meta chips
  metaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 9, paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  metaChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSec },

  // Formateur
  teacherRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surfaceAlt,
    padding: SPACING.sm, borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  teacherAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  teacherAvatarText: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  teacherLabel: { fontSize: 11, color: COLORS.textLight },
  teacherName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  contactBtn: { 
    flexDirection: 'row', alignItems: 'center', gap: 6, 
    backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 8, 
    borderRadius: 12, marginLeft: 'auto' 
  },
  contactBtnText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },

  // Description
  description: { fontSize: 14, color: COLORS.textSec, lineHeight: 22, marginBottom: 24 },

  // Progression
  progressBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: BORDER_RADIUS.lg, padding: SPACING.md,
    borderWidth: 1, borderColor: COLORS.primary + '40',
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  progressPct: { fontSize: 13, fontWeight: '800' },
  progressTrack: { height: 8, backgroundColor: '#fff', borderRadius: 4, marginBottom: 6 },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },
  progressSub: { fontSize: 11, color: COLORS.textSec },

  // Modules
  modulesSection: {
    marginHorizontal: SPACING.md, marginTop: SPACING.lg,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text, marginBottom: 2 },
  sectionSub: { fontSize: 12, color: COLORS.textLight, marginBottom: SPACING.md },

  emptyModules: { alignItems: 'center', paddingVertical: SPACING.xl, gap: SPACING.sm },
  emptyModulesText: { fontSize: 14, color: COLORS.textLight },

  // Module row — fond blanc, texte sombre, lisible
  moduleRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md, marginBottom: SPACING.sm,
    gap: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  moduleLeft: { justifyContent: 'center', alignItems: 'center' },
  moduleNum: {
    width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
  },
  moduleNumText: { fontSize: 13, fontWeight: '800', color: COLORS.textSec },
  moduleTypeIcon: {
    width: 34, height: 34, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  moduleInfo: { flex: 1 },
  moduleTitle: {
    fontSize: 14, fontWeight: '600', color: COLORS.text,
    lineHeight: 20, marginBottom: 4,
  },
  moduleDone: { color: COLORS.textLight, textDecorationLine: 'line-through' },
  moduleMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  moduleTypeLabel: { fontSize: 11, fontWeight: '700' },
  moduleDot: { color: COLORS.textLight, fontSize: 10 },
  moduleDuration: { fontSize: 11, color: COLORS.textLight },
  moduleAction: {
    width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderTopWidth: 1, borderTopColor: COLORS.border,
    ...SHADOWS.lg,
  },
  mainBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.xl,
  },
  mainBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  assessmentCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    padding: SPACING.md, borderRadius: BORDER_RADIUS.xl, borderWidth: 1, borderColor: COLORS.border,
    marginTop: SPACING.lg, ...SHADOWS.sm,
  },
  assessmentIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  assessmentTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  assessmentSub: { fontSize: 12, color: COLORS.textSec, marginTop: 2 },
});
