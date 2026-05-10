import React, { useState } from 'react';
import {
  StyleSheet, ScrollView, TouchableOpacity, FlatList,
  Image, TextInput, ActivityIndicator, Alert, Modal, Dimensions,
  View, Text,
} from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useCourses, createCourse, deleteCourse, Course } from '../../hooks/useFirestore';
import { Search, Star, Clock, Users, Plus, BookOpen, Trash2, ChevronRight, X } from 'lucide-react-native';

const { width } = Dimensions.get('window');
const CATEGORIES = ['Tous', 'Agroécologie', 'Permaculture', 'Élevage', 'Gestion'];

const CAT_STYLES: Record<string, { bg: string; text: string }> = {
  'Agroécologie': { bg: COLORS.cat1Bg, text: COLORS.cat1Text },
  'Permaculture':  { bg: COLORS.cat2Bg, text: COLORS.cat2Text },
  'Élevage':       { bg: COLORS.cat3Bg, text: COLORS.cat3Text },
  'Gestion':       { bg: COLORS.cat4Bg, text: COLORS.cat4Text },
};

// ─── Écran principal ──────────────────────────────────────────────────────────

export default function CoursesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { courses, loading } = useCourses(user?.role === 'teacher' ? user.uid : undefined);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('Tous');
  const [showCreate, setShowCreate] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'rating'>('recent');

  const canManage = user?.role === 'admin' || user?.role === 'teacher';

  const filtered = courses
    .filter(c => {
      const matchCat = selectedCat === 'Tous' || c.category === selectedCat;
      const matchSearch = c.title.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') {
        return (b.rating || 0) - (a.rating || 0);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <View style={styles.page}>
      {/* Barre de recherche */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={16} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un cours..."
            placeholderTextColor={COLORS.textLight}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          )}
        </View>
        {canManage && (
          <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/course/editor')}>
            <Plus size={18} color="#fff" />
            <Text style={styles.addBtnText}>Nouveau</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Catégories */}
      <View style={styles.catBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catBarInner}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, selectedCat === cat && styles.catActive]}
              onPress={() => setSelectedCat(cat)}>
              <Text style={[styles.catChipText, selectedCat === cat && styles.catActiveText]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Compteur */}
      <View style={styles.resultRow}>
        <Text style={styles.resultCount}>
          <Text style={styles.resultCountBold}>{filtered.length}</Text>
          {' '}cours trouvés
        </Text>
        
        <View style={styles.sortOptions}>
          <TouchableOpacity onPress={() => setSortBy('recent')} style={[styles.sortBtn, sortBy === 'recent' && styles.sortBtnActive]}>
            <Text style={[styles.sortBtnText, sortBy === 'recent' && styles.sortBtnTextActive]}>Récent</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSortBy('rating')} style={[styles.sortBtn, sortBy === 'rating' && styles.sortBtnActive]}>
            <Text style={[styles.sortBtnText, sortBy === 'rating' && styles.sortBtnTextActive]}>Top notes</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Liste */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <CourseCard
              course={item}
              canManage={canManage}
              onPress={() => router.push(`/course/${item.id}`)}
              onDelete={() => {
                Alert.alert(
                  'Supprimer ce cours ?',
                  `"${item.title}" sera définitivement supprimé.`,
                  [
                    { text: 'Annuler', style: 'cancel' },
                    { text: 'Supprimer', style: 'destructive', onPress: () => deleteCourse(item.id) },
                  ]
                );
              }}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState canManage={canManage} onCreate={() => setShowCreate(true)} />}
        />
      )}

      <CreateCourseModal visible={showCreate} onClose={() => setShowCreate(false)} user={user} />
    </View>
  );
}

// ─── Course Card ─────────────────────────────────────────────────────────────

function CourseCard({ course, canManage, onPress, onDelete }: {
  course: Course; canManage: boolean; onPress: () => void; onDelete: () => void
}) {
  const cat = CAT_STYLES[course.category] || { bg: COLORS.surfaceAlt, text: COLORS.textSec };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.92}>
      <Image
        source={{ uri: course.imageUrl || 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=400' }}
        style={styles.cardImg}
      />

      <View style={[styles.catBadge, { backgroundColor: cat.bg }]}>
        <Text style={[styles.catBadgeText, { color: cat.text }]}>{course.category}</Text>
      </View>
      {!course.isPublished && (
        <View style={styles.draftBadge}>
          <Text style={styles.draftText}>Brouillon</Text>
        </View>
      )}

      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>{course.title}</Text>
        <Text style={styles.cardDesc} numberOfLines={2}>{course.description}</Text>

        <View style={styles.metaRow}>
          <MetaChip icon={<Star size={12} color={COLORS.accent} />} label={`${course.rating?.toFixed(1) || '—'} (${course.ratingCount || 0})`} />
          <MetaChip icon={<Clock size={12} color={COLORS.textLight} />} label={course.duration || '—'} />
          <MetaChip icon={<Users size={12} color={COLORS.textLight} />} label={`${course.enrolledStudents?.length || 0}`} />
          <MetaChip icon={<BookOpen size={12} color={COLORS.textLight} />} label={`${course.modules?.length || 0} mod.`} />
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.teacherLabel}>Par {course.teacherName}</Text>
          <View style={styles.footerRight}>
            {canManage && (
              <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
                <Trash2 size={14} color={COLORS.error} />
              </TouchableOpacity>
            )}
            <View style={styles.startChip}>
              <Text style={styles.startChipText}>Ouvrir</Text>
              <ChevronRight size={13} color={COLORS.primary} />
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function MetaChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.metaChip}>
      {icon}
      <Text style={styles.metaChipText}>{label}</Text>
    </View>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ canManage, onCreate }: { canManage: boolean; onCreate: () => void }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyEmoji}>📚</Text>
      <Text style={styles.emptyTitle}>Aucun cours trouvé</Text>
      <Text style={styles.emptyDesc}>
        {canManage ? 'Créez votre premier cours dès maintenant.' : 'Revenez plus tard.'}
      </Text>
      {canManage && (
        <TouchableOpacity style={styles.emptyBtn} onPress={onCreate}>
          <Plus size={16} color="#fff" />
          <Text style={styles.emptyBtnText}>Créer un cours</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Modal création ───────────────────────────────────────────────────────────

function CreateCourseModal({ visible, onClose, user }: { visible: boolean; onClose: () => void; user: any }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Agroécologie');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => { setTitle(''); setDescription(''); setDuration(''); setCategory('Agroécologie'); };

  const handleCreate = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Champs requis', 'Le titre et la description sont obligatoires.');
      return;
    }
    setLoading(true);
    try {
      await createCourse({
        title: title.trim(),
        category,
        description: description.trim(),
        teacherId: user?.uid || '',
        teacherName: user?.name || 'Formateur',
        imageUrl: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=400',
        duration: duration.trim() || 'À définir',
        modules: [],
        enrolledStudents: [],
        rating: 0,
        isPublished: false,
        createdAt: new Date().toISOString(),
      });
      Alert.alert('✅ Cours créé !', 'Enregistré en brouillon.');
      reset();
      onClose();
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau cours</Text>
            <TouchableOpacity onPress={() => { reset(); onClose(); }} style={styles.closeBtn}>
              <X size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.fieldLabel}>Titre *</Text>
            <TextInput style={styles.fieldInput} value={title} onChangeText={setTitle}
              placeholder="Ex : Introduction à l'Agroécologie" placeholderTextColor={COLORS.textLight} />

            <Text style={styles.fieldLabel}>Catégorie</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
              {['Agroécologie', 'Permaculture', 'Élevage', 'Gestion'].map(cat => {
                const s = CAT_STYLES[cat];
                return (
                  <TouchableOpacity key={cat}
                    style={[styles.catChip, { marginRight: 8 }, category === cat && { backgroundColor: s.bg, borderColor: s.text }]}
                    onPress={() => setCategory(cat)}>
                    <Text style={[styles.catChipText, category === cat && { color: s.text, fontWeight: '700' }]}>{cat}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.fieldLabel}>Description *</Text>
            <TextInput style={[styles.fieldInput, { height: 90, textAlignVertical: 'top' }]}
              value={description} onChangeText={setDescription}
              placeholder="Décrivez les objectifs et le contenu..." placeholderTextColor={COLORS.textLight} multiline />

            <Text style={styles.fieldLabel}>Durée estimée</Text>
            <TextInput style={styles.fieldInput} value={duration} onChangeText={setDuration}
              placeholder="Ex : 12h 30m" placeholderTextColor={COLORS.textLight} />
          </ScrollView>

          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.btnSecondary} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.btnSecondaryText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleCreate} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.btnPrimaryText}>Créer le cours</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },

  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surface, paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md, paddingVertical: 9,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: BORDER_RADIUS.full,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  catBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  catBarInner: {
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    gap: SPACING.sm, alignItems: 'center', flexDirection: 'row',
  },
  catChip: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full, backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1.5, borderColor: COLORS.border,
    minHeight: 36, justifyContent: 'center', alignItems: 'center',
  },
  catActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  catChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSec },
  catActiveText: { color: COLORS.primary, fontWeight: '800' },

  resultRow: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  resultCount: { fontSize: 13, color: COLORS.textLight },
  resultCountBold: { fontWeight: '700', color: COLORS.text },

  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.md },
  loadingText: { color: COLORS.textLight, fontSize: 14 },

  list: { padding: SPACING.md, gap: SPACING.md, paddingBottom: 60 },

  card: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden', ...SHADOWS.md,
  },
  cardImg: { width: '100%', height: 155 },
  catBadge: {
    position: 'absolute', top: SPACING.sm, left: SPACING.sm,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: BORDER_RADIUS.full,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
  draftBadge: {
    position: 'absolute', top: SPACING.sm, right: SPACING.sm,
    backgroundColor: COLORS.warningBg, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: BORDER_RADIUS.sm, borderWidth: 1, borderColor: COLORS.warning,
  },
  draftText: { fontSize: 10, fontWeight: '700', color: COLORS.warning },

  cardBody: { padding: SPACING.md },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  cardDesc: { fontSize: 13, color: COLORS.textSec, lineHeight: 18, marginBottom: SPACING.sm },

  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: SPACING.sm },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: COLORS.surfaceAlt, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  metaChipText: { fontSize: 11, color: COLORS.textSec, fontWeight: '500' },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  teacherLabel: { fontSize: 11, color: COLORS.textLight, fontStyle: 'italic' },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteBtn: { padding: 6, backgroundColor: COLORS.errorBg, borderRadius: BORDER_RADIUS.sm },
  startChip: {
    flexDirection: 'row', alignItems: 'center', gap: 2,
    backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
  },
  startChipText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },

  emptyBox: { alignItems: 'center', paddingVertical: SPACING.xxl, paddingHorizontal: SPACING.xl },
  emptyEmoji: { fontSize: 52, marginBottom: SPACING.md },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyDesc: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 20, marginBottom: SPACING.lg },
  emptyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.primary, paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm, borderRadius: BORDER_RADIUS.full,
  },
  emptyBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  sortOptions: { flexDirection: 'row', gap: 8 },
  sortBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border },
  sortBtnActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  sortBtnText: { fontSize: 11, color: COLORS.textLight, fontWeight: '600' },
  sortBtnTextActive: { color: COLORS.primary },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: SPACING.lg, paddingBottom: 40, maxHeight: '90%',
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: COLORS.border,
    alignSelf: 'center', marginBottom: SPACING.md,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  closeBtn: { padding: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.full },

  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSec, marginBottom: 6 },
  fieldInput: {
    backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md, fontSize: 14, color: COLORS.text,
    marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border,
  },

  modalBtns: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  btnSecondary: {
    flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center',
  },
  btnSecondaryText: { fontWeight: '600', color: COLORS.textSec },
  btnPrimary: {
    flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary, alignItems: 'center',
  },
  btnPrimaryText: { fontWeight: '700', color: '#fff', fontSize: 15 },
});
