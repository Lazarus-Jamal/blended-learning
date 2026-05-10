import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Modal, Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { createCourse, updateCourse, publishCourse, getCourse, useCategories, Course, Module } from '../../hooks/useFirestore';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Plus, Trash2, ChevronUp, ChevronDown, Check, Globe, HelpCircle } from 'lucide-react-native';

// Images de couverture agricoles (Unsplash)
const COVER_IMAGES = [
  { id: '1', url: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=600&q=80', label: 'Champ vert' },
  { id: '2', url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&q=80', label: 'Rizière' },
  { id: '3', url: 'https://images.unsplash.com/photo-1592419044706-39796d40f98c?w=600&q=80', label: 'Ferme' },
  { id: '4', url: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80', label: 'Jardin' },
  { id: '5', url: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&q=80', label: 'Récolte' },
  { id: '6', url: 'https://images.unsplash.com/photo-1444858291040-58f756a3bdd6?w=600&q=80', label: 'Tracteur' },
];

const MODULE_TYPES = [
  { key: 'video', label: 'Vidéo', emoji: '🎬', hint: 'Lien YouTube ou URL vidéo' },
  { key: 'pdf',   label: 'PDF',   emoji: '📄', hint: 'Lien Google Drive ou URL PDF' },
  { key: 'audio', label: 'Audio', emoji: '🎧', hint: 'Lien vers le fichier audio' },
  { key: 'quiz',  label: 'Quiz',  emoji: '📝', hint: 'Lien vers le Quiz' },
  { key: 'exercice', label: 'Exercice', emoji: '✍️', hint: 'Lien vers l\'exercice' },
];

interface ModuleDraft {
  id: string; title: string; type: string;
  url: string; duration: string; order: number;
}

export default function CourseEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const isEdit = !!id;

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleDraft | null>(null);
  const [showImagePicker, setShowImagePicker] = useState(false);

  // Champs du cours
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Agroécologie');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [imageUrl, setImageUrl] = useState(COVER_IMAGES[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const { categories } = useCategories();
  const [modules, setModules] = useState<ModuleDraft[]>([]);

  // Définir la catégorie par défaut une fois les catégories chargées
  useEffect(() => {
    if (!isEdit && categories.length > 0 && !category) {
      setCategory(categories[0].name);
    }
  }, [categories]);

  // Charger le cours en mode édition
  useEffect(() => {
    if (!isEdit) return;
    getCourse(id).then(c => {
      if (!c) { Alert.alert('Erreur', 'Cours introuvable'); router.back(); return; }
      setTitle(c.title); setCategory(c.category); setDescription(c.description);
      setDuration(c.duration); setImageUrl(c.imageUrl); setIsPublished(c.isPublished);
      setModules(c.modules.map((m, i) => ({ ...m, url: (m as any).url || '', order: m.order ?? i })));
      setLoading(false);
    });
  }, [id]);

  const handleSave = async (publish = false) => {
    if (!title.trim()) { Alert.alert('Erreur', 'Le titre est obligatoire.'); return; }
    if (!description.trim()) { Alert.alert('Erreur', 'La description est obligatoire.'); return; }
    setSaving(true);
    try {
      const finalImage = customImageUrl.trim() || imageUrl;
      const data = {
        title: title.trim(), category, description: description.trim(),
        duration: duration.trim() || 'À définir', imageUrl: finalImage,
        teacherId: user?.uid || '', teacherName: user?.name || '',
        modules: modules.map((m, i) => ({ ...m, order: i })),
        enrolledStudents: [], rating: 0,
        isPublished: publish,
        createdAt: new Date().toISOString(),
      };
      if (isEdit) {
        await updateCourse(id, data);
        if (publish && !isPublished) await publishCourse(id);
        Alert.alert('✅', publish ? 'Cours publié !' : 'Cours mis à jour.');
      } else {
        const newId = await createCourse(data);
        Alert.alert('✅', publish ? 'Cours publié !' : 'Cours enregistré en brouillon.');
        router.replace(`/course/editor?id=${newId}`);
      }
      setIsPublished(publish);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setSaving(false);
    }
  };

  const addModule = (m: ModuleDraft) => {
    if (editingModule) {
      setModules(prev => prev.map(x => x.id === m.id ? m : x));
    } else {
      setModules(prev => [...prev, { ...m, order: prev.length }]);
    }
    setEditingModule(null);
    setShowModuleModal(false);
  };

  const removeModule = (mid: string) =>
    setModules(prev => prev.filter(m => m.id !== mid).map((m, i) => ({ ...m, order: i })));

  const moveModule = (mid: string, dir: -1 | 1) => {
    setModules(prev => {
      const arr = [...prev];
      const idx = arr.findIndex(m => m.id === mid);
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= arr.length) return arr;
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr.map((m, i) => ({ ...m, order: i }));
    });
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
        <Text style={styles.headerTitle}>{isEdit ? 'Modifier le cours' : 'Nouveau cours'}</Text>
        <View style={[styles.statusBadge, { backgroundColor: isPublished ? COLORS.primaryLight : COLORS.accentLight }]}>
          <Text style={[styles.statusText, { color: isPublished ? COLORS.primary : COLORS.warning }]}>
            {isPublished ? 'Publié' : 'Brouillon'}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Image de couverture ── */}
        <SectionTitle>🖼️ Image de couverture</SectionTitle>
        <TouchableOpacity onPress={() => setShowImagePicker(true)}>
          <Image source={{ uri: customImageUrl.trim() || imageUrl }} style={styles.coverPreview} />
          <View style={styles.coverOverlay}>
            <Text style={styles.coverOverlayText}>Changer l'image</Text>
          </View>
        </TouchableOpacity>
        <TextInput
          style={styles.input} value={customImageUrl} onChangeText={setCustomImageUrl}
          placeholder="Ou collez une URL d'image personnalisée..."
          placeholderTextColor={COLORS.textLight}
        />

        {/* ── Infos de base ── */}
        <SectionTitle>📋 Informations du cours</SectionTitle>

        <FieldLabel>Titre *</FieldLabel>
        <TextInput style={styles.input} value={title} onChangeText={setTitle}
          placeholder="Ex : Introduction à l'Agroécologie" placeholderTextColor={COLORS.textLight} />

        <FieldLabel>Catégorie</FieldLabel>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {categories.map(cat => (
            <TouchableOpacity key={cat.id}
              style={[styles.chip, category === cat.name && styles.chipActive]}
              onPress={() => setCategory(cat.name)}>
              <Text style={[styles.chipText, category === cat.name && styles.chipTextActive]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
          {categories.length === 0 && <Text style={styles.emptyHint}>Aucune catégorie définie. Contactez un admin.</Text>}
        </ScrollView>

        <FieldLabel>Description *</FieldLabel>
        <TextInput style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
          value={description} onChangeText={setDescription} multiline
          placeholder="Décrivez les objectifs, le contenu et le public cible..."
          placeholderTextColor={COLORS.textLight} />

        <FieldLabel>Durée estimée</FieldLabel>
        <TextInput style={styles.input} value={duration} onChangeText={setDuration}
          placeholder="Ex : 12h 30m" placeholderTextColor={COLORS.textLight} />

        {/* ── Modules ── */}
        <View style={styles.sectionRow}>
          <SectionTitle>🧩 Modules ({modules.length})</SectionTitle>
          <TouchableOpacity style={styles.addModuleBtn}
            onPress={() => { setEditingModule(null); setShowModuleModal(true); }}>
            <Plus size={16} color="#fff" />
            <Text style={styles.addModuleBtnText}>Ajouter</Text>
          </TouchableOpacity>
        </View>

        {modules.length === 0 ? (
          <View style={styles.emptyModules}>
            <Text style={styles.emptyModulesEmoji}>📭</Text>
            <Text style={styles.emptyModulesText}>Aucun module. Ajoutez des vidéos, PDFs ou quiz.</Text>
          </View>
        ) : (
          modules.map((m, idx) => (
            <ModuleItem key={m.id} module={m} index={idx} total={modules.length}
              onEdit={() => { setEditingModule(m); setShowModuleModal(true); }}
              onDelete={() => removeModule(m.id)}
              onUp={() => moveModule(m.id, -1)}
              onDown={() => moveModule(m.id, 1)}
            />
          ))
        )}

        {isEdit && (
          <View style={styles.assessmentSection}>
            <SectionTitle>🎓 Évaluation finale</SectionTitle>
            <TouchableOpacity 
              style={styles.assessmentBtn}
              onPress={() => router.push({
                pathname: '/course/assessment-editor',
                params: { courseId: id, courseTitle: title }
              })}
            >
              <HelpCircle size={20} color={COLORS.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.assessmentBtnTitle}>Configurer l'épreuve</Text>
                <Text style={styles.assessmentBtnSub}>Questions, barème et score de réussite</Text>
              </View>
              <ChevronDown size={20} color={COLORS.textLight} style={{ transform: [{ rotate: '-90deg' }] }} />
            </TouchableOpacity>
          </View>
        )}

        {/* ── Actions ── */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.btnDraft} onPress={() => handleSave(false)} disabled={saving}>
            {saving ? <ActivityIndicator color={COLORS.primary} size="small" /> : <Text style={styles.btnDraftText}>Sauvegarder brouillon</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnPublish} onPress={() => handleSave(true)} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" size="small" /> : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Globe size={16} color="#fff" />
                <Text style={styles.btnPublishText}>Publier le cours</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal image */}
      <ImagePickerModal
        visible={showImagePicker}
        selected={imageUrl}
        onSelect={(url) => { setImageUrl(url); setShowImagePicker(false); }}
        onClose={() => setShowImagePicker(false)}
      />

      {/* Modal module */}
      <ModuleModal
        visible={showModuleModal}
        initial={editingModule}
        courseId={id || ''}
        onSave={addModule}
        onClose={() => { setShowModuleModal(false); setEditingModule(null); }}
      />
    </View>
  );
}

// ─── Module item ─────────────────────────────────────────────────────────────

function ModuleItem({ module, index, total, onEdit, onDelete, onUp, onDown }: {
  module: ModuleDraft; index: number; total: number;
  onEdit: () => void; onDelete: () => void; onUp: () => void; onDown: () => void;
}) {
  const t = MODULE_TYPES.find(x => x.key === module.type) || MODULE_TYPES[0];
  return (
    <View style={styles.moduleItem}>
      <View style={styles.moduleItemLeft}>
        <Text style={styles.moduleItemEmoji}>{t.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.moduleItemTitle} numberOfLines={1}>{module.title}</Text>
          <Text style={styles.moduleItemMeta}>{t.label} · {module.duration || 'Durée non définie'}</Text>
          {module.url ? (
            <Text style={styles.moduleItemUrl} numberOfLines={1}>🔗 {module.url}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.moduleItemActions}>
        {index > 0 && <TouchableOpacity onPress={onUp}><ChevronUp size={18} color={COLORS.textLight} /></TouchableOpacity>}
        {index < total - 1 && <TouchableOpacity onPress={onDown}><ChevronDown size={18} color={COLORS.textLight} /></TouchableOpacity>}
        <TouchableOpacity onPress={onEdit}><Text style={styles.editBtn}>✏️</Text></TouchableOpacity>
        <TouchableOpacity onPress={onDelete}><Trash2 size={16} color={COLORS.error} /></TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Image Picker Modal ───────────────────────────────────────────────────────

function ImagePickerModal({ visible, selected, onSelect, onClose }: {
  visible: boolean; selected: string; onSelect: (url: string) => void; onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Choisir une image de couverture</Text>
          <Text style={styles.modalSub}>Images agricoles prédéfinies</Text>
          <View style={styles.imageGrid}>
            {COVER_IMAGES.map(img => (
              <TouchableOpacity key={img.id} style={styles.imageGridItem} onPress={() => onSelect(img.url)}>
                <Image source={{ uri: img.url }} style={styles.imageGridImg} />
                {selected === img.url && (
                  <View style={styles.imageCheck}><Check size={16} color="#fff" /></View>
                )}
                <Text style={styles.imageLabel}>{img.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.btnClose} onPress={onClose}>
            <Text style={styles.btnCloseText}>Fermer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── Module Modal ─────────────────────────────────────────────────────────────

function ModuleModal({ visible, initial, courseId, onSave, onClose }: {
  visible: boolean; initial: ModuleDraft | null; courseId: string;
  onSave: (m: ModuleDraft) => void; onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('video');
  const [url, setUrl] = useState('');
  const [duration, setDuration] = useState('');

  useEffect(() => {
    if (initial) {
      setTitle(initial.title); setType(initial.type);
      setUrl(initial.url); setDuration(initial.duration);
    } else {
      setTitle(''); setType('video'); setUrl(''); setDuration('');
    }
  }, [initial, visible]);

  const URL_HINTS: Record<string, string> = {
    video: 'Ex : https://youtube.com/watch?v=...',
    pdf:   'Ex : https://drive.google.com/file/d/.../view',
    audio: 'Ex : https://soundcloud.com/...',
    quiz:  'Ex : https://forms.google.com/...',
  };

  const handleSave = () => {
    if (!title.trim()) { Alert.alert('Erreur', 'Le titre est obligatoire.'); return; }
    onSave({
      id: initial?.id || Date.now().toString(),
      title: title.trim(), type,
      url: url.trim(), duration: duration.trim(),
      order: initial?.order ?? 0,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>{initial ? 'Modifier le module' : 'Nouveau module'}</Text>

          <FieldLabel>Titre du module *</FieldLabel>
          <TextInput style={styles.input} value={title} onChangeText={setTitle}
            placeholder="Ex : Introduction aux sols agricoles"
            placeholderTextColor={COLORS.textLight} />

          <FieldLabel>Type de ressource</FieldLabel>
          <View style={styles.typeGrid}>
            {MODULE_TYPES.map(t => (
              <TouchableOpacity key={t.key}
                style={[styles.typeItem, type === t.key && styles.typeItemActive]}
                onPress={() => { setType(t.key); setUrl(''); }}>
                <Text style={styles.typeEmoji}>{t.emoji}</Text>
                <Text style={[styles.typeLabel, type === t.key && { color: COLORS.primary, fontWeight: '700' }]}>
                  {t.label}
                </Text>
                {type === t.key && <Check size={11} color={COLORS.primary} />}
              </TouchableOpacity>
            ))}
          </View>

          <FieldLabel>Lien de la ressource</FieldLabel>
          <TextInput style={styles.input} value={url} onChangeText={setUrl}
            placeholder={URL_HINTS[type] || 'https://...'}
            placeholderTextColor={COLORS.textLight}
            autoCapitalize="none" keyboardType="url" />

          <FieldLabel>Durée estimée</FieldLabel>
          <TextInput style={styles.input} value={duration} onChangeText={setDuration}
            placeholder="Ex : 45 min" placeholderTextColor={COLORS.textLight} />

          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.btnSecondary} onPress={onClose}>
              <Text style={styles.btnSecondaryText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSave}>
              <Text style={styles.btnPrimaryText}>{initial ? 'Mettre à jour' : 'Ajouter'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{String(children)}</Text>;
}
function FieldLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.fieldLabel}>{String(children)}</Text>;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: COLORS.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: BORDER_RADIUS.full },
  statusText: { fontSize: 11, fontWeight: '700' },
  scroll: { padding: SPACING.md },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.sm },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSec, marginBottom: 5, marginTop: SPACING.sm },
  input: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.md, padding: SPACING.md,
    fontSize: 14, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.sm,
  },
  chipScroll: { marginBottom: SPACING.sm },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: BORDER_RADIUS.full, backgroundColor: COLORS.surfaceAlt, borderWidth: 1.5, borderColor: COLORS.border, marginRight: 8 },
  chipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSec },
  chipTextActive: { color: COLORS.primary, fontWeight: '800' },
  emptyHint: { fontSize: 12, color: COLORS.textLight, fontStyle: 'italic', paddingVertical: 8 },
  coverPreview: { width: '100%', height: 180, borderRadius: BORDER_RADIUS.xl, backgroundColor: COLORS.surfaceAlt },
  coverOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.45)', borderBottomLeftRadius: BORDER_RADIUS.xl, borderBottomRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.sm, alignItems: 'center',
  },
  coverOverlayText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  addModuleBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: BORDER_RADIUS.full },
  addModuleBtnText: { color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 4 },
  assessmentSection: { marginTop: SPACING.xl, marginBottom: SPACING.lg },
  assessmentBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, borderWidth: 1, borderColor: COLORS.border,
    marginTop: 8, ...SHADOWS.sm,
  },
  assessmentBtnTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  assessmentBtnSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  emptyModules: { alignItems: 'center', padding: SPACING.xl, backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, borderWidth: 1, borderColor: COLORS.border },
  emptyModulesEmoji: { fontSize: 32, marginBottom: SPACING.sm },
  emptyModulesText: { color: COLORS.textLight, textAlign: 'center', fontSize: 13 },
  moduleItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm,
  },
  moduleItemLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  moduleItemEmoji: { fontSize: 22 },
  moduleItemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  moduleItemMeta: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  moduleItemUrl: { fontSize: 10, color: COLORS.info, marginTop: 2 },
  moduleItemActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editBtn: { fontSize: 16 },
  actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xl },
  btnDraft: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center' },
  btnDraftText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  btnPublish: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, backgroundColor: COLORS.primary, alignItems: 'center' },
  btnPublishText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: SPACING.lg, paddingBottom: 40, maxHeight: '92%' },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.md },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  modalSub: { fontSize: 12, color: COLORS.textLight, marginBottom: SPACING.md },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md },
  imageGridItem: { width: '30%', alignItems: 'center' },
  imageGridImg: { width: '100%', height: 70, borderRadius: BORDER_RADIUS.md },
  imageCheck: { position: 'absolute', top: 4, right: 4, backgroundColor: COLORS.primary, borderRadius: 10, padding: 2 },
  imageLabel: { fontSize: 10, color: COLORS.textSec, marginTop: 3, textAlign: 'center' },
  btnClose: { padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  btnCloseText: { fontWeight: '600', color: COLORS.textSec },
  typeGrid: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  typeItem: { flex: 1, alignItems: 'center', gap: 3, padding: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.surfaceAlt, borderWidth: 1.5, borderColor: COLORS.border },
  typeItemActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  typeEmoji: { fontSize: 20 },
  typeLabel: { fontSize: 11, color: COLORS.textSec, textAlign: 'center' },
  modalBtns: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md },
  btnSecondary: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center' },
  btnSecondaryText: { fontWeight: '600', color: COLORS.textSec },
  btnPrimary: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, backgroundColor: COLORS.primary, alignItems: 'center' },
  btnPrimaryText: { fontWeight: '700', color: '#fff' },
});
