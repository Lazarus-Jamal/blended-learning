import React, { useState } from 'react';
import {
  StyleSheet, ScrollView, TouchableOpacity, Modal,
  TextInput, ActivityIndicator, Alert, FlatList, View as RNView,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';
import { useDiscussions, createDiscussion } from '../../hooks/useFirestore';
import { MessageSquare, Users, TrendingUp, Plus, ThumbsUp, Clock, X, Hash } from 'lucide-react-native';

const CATEGORIES = ['Tous', 'Agroécologie', 'Permaculture', 'Élevage', 'Gestion'];
const CAT_STYLES: Record<string, { bg: string; text: string }> = {
  'Agroécologie': { bg: COLORS.cat1Bg, text: COLORS.cat1Text },
  'Permaculture':  { bg: COLORS.cat2Bg, text: COLORS.cat2Text },
  'Élevage':       { bg: COLORS.cat3Bg, text: COLORS.cat3Text },
  'Gestion':       { bg: COLORS.cat4Bg, text: COLORS.cat4Text },
};

export default function ForumScreen() {
  const { user } = useAuth();
  const { discussions, loading } = useDiscussions();
  const [selectedCat, setSelectedCat] = useState('Tous');
  const [showModal, setShowModal] = useState(false);

  const filtered = selectedCat === 'Tous'
    ? discussions
    : discussions.filter(d => d.category === selectedCat);

  return (
    <View style={styles.page}>
      {/* Stats bar */}
      <View style={styles.statsBar}>
        <StatBadge emoji="👥" value="2.5k" label="Membres" />
        <View style={styles.barDiv} />
        <StatBadge emoji="🔥" value="150" label="Actifs" />
        <View style={styles.barDiv} />
        <StatBadge emoji="💬" value={String(discussions.length)} label="Sujets" />
      </View>

      {/* Catégories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.catBar} contentContainerStyle={styles.catContent}>
        {CATEGORIES.map(cat => {
          const s = CAT_STYLES[cat] || { bg: COLORS.primaryLight, text: COLORS.primary };
          const isActive = selectedCat === cat;
          return (
            <TouchableOpacity key={cat}
              style={[styles.catChip, isActive && { backgroundColor: s.bg, borderColor: s.text }]}
              onPress={() => setSelectedCat(cat)}>
              <Text style={[styles.catChipText, isActive && { color: s.text, fontWeight: '700' }]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Liste */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <DiscussionCard discussion={item} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>💬</Text>
              <Text style={styles.emptyTitle}>Aucune discussion</Text>
              <Text style={styles.emptyDesc}>Soyez le premier à lancer un sujet !</Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowModal(true)}>
        <Plus size={26} color="#fff" />
      </TouchableOpacity>

      <NewDiscussionModal visible={showModal} onClose={() => setShowModal(false)} user={user} />
    </View>
  );
}

// ─── Stats badge ─────────────────────────────────────────────────────────────

function StatBadge({ emoji, value, label }: { emoji: string; value: string; label: string }) {
  return (
    <View style={styles.statBadge}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ─── Discussion card ──────────────────────────────────────────────────────────

function DiscussionCard({ discussion }: { discussion: any }) {
  const cat = CAT_STYLES[discussion.category] || { bg: COLORS.surfaceAlt, text: COLORS.textSec };
  const time = getTimeAgo(discussion.createdAt);

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.88}>
      <View style={styles.cardTop}>
        <View style={[styles.catTag, { backgroundColor: cat.bg }]}>
          <Hash size={10} color={cat.text} />
          <Text style={[styles.catTagText, { color: cat.text }]}>{discussion.category}</Text>
        </View>
        <View style={styles.timeRow}>
          <Clock size={11} color={COLORS.textLight} />
          <Text style={styles.timeText}>{time}</Text>
        </View>
      </View>

      <Text style={styles.cardTitle}>{discussion.title}</Text>
      {discussion.content && (
        <Text style={styles.cardPreview} numberOfLines={2}>{discussion.content}</Text>
      )}

      <View style={styles.cardFooter}>
        <View style={styles.authorRow}>
          <View style={[styles.authorAvatar, { backgroundColor: cat.bg }]}>
            <Text style={[styles.authorInit, { color: cat.text }]}>
              {discussion.authorName?.charAt(0)?.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.authorName}>{discussion.authorName}</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <MessageSquare size={13} color={COLORS.info} />
            <Text style={[styles.statNum, { color: COLORS.info }]}>{discussion.replies || 0}</Text>
          </View>
          <View style={styles.statItem}>
            <ThumbsUp size={13} color={COLORS.success} />
            <Text style={[styles.statNum, { color: COLORS.success }]}>{discussion.likes || 0}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Modal nouvelle discussion ────────────────────────────────────────────────

function NewDiscussionModal({ visible, onClose, user }: { visible: boolean; onClose: () => void; user: any }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Agroécologie');
  const [loading, setLoading] = useState(false);

  const reset = () => { setTitle(''); setContent(''); setCategory('Agroécologie'); };

  const handlePost = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Champs requis', 'Le titre et le contenu sont obligatoires.');
      return;
    }
    setLoading(true);
    try {
      await createDiscussion({
        title: title.trim(),
        content: content.trim(),
        authorId: user?.uid || '',
        authorName: user?.name || 'Anonyme',
        category,
        replies: 0,
        likes: 0,
        createdAt: new Date().toISOString(),
      });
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
            <Text style={styles.modalTitle}>Nouvelle discussion</Text>
            <TouchableOpacity onPress={() => { reset(); onClose(); }} style={styles.closeBtn}>
              <X size={18} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>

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

          <Text style={styles.fieldLabel}>Titre *</Text>
          <TextInput style={styles.fieldInput} value={title} onChangeText={setTitle}
            placeholder="Résumez votre question..." placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Contenu *</Text>
          <TextInput style={[styles.fieldInput, { height: 100, textAlignVertical: 'top' }]}
            value={content} onChangeText={setContent}
            placeholder="Décrivez votre contexte ou question..." placeholderTextColor={COLORS.textLight} multiline />

          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.btnSecondary} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.btnSecText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handlePost} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.btnPriText}>Publier</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function getTimeAgo(isoDate: string): string {
  if (!isoDate) return '';
  const diff = Date.now() - new Date(isoDate).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "À l'instant";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}j`;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },

  statsBar: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
    backgroundColor: COLORS.surface, paddingVertical: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  statBadge: { alignItems: 'center', gap: 2 },
  statEmoji: { fontSize: 18 },
  statValue: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textLight },
  barDiv: { width: 1, height: 30, backgroundColor: COLORS.border },

  catBar: { backgroundColor: COLORS.surface, maxHeight: 54, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  catContent: { paddingHorizontal: SPACING.md, paddingVertical: 10, gap: SPACING.sm },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.background, borderWidth: 1.5, borderColor: COLORS.border,
  },
  catChipText: { fontSize: 13, fontWeight: '500', color: COLORS.textSec },

  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: 100 },

  emptyBox: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyEmoji: { fontSize: 48, marginBottom: SPACING.md },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptyDesc: { fontSize: 14, color: COLORS.textLight, textAlign: 'center' },

  // Discussion card
  card: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md, ...SHADOWS.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  catTag: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: BORDER_RADIUS.full },
  catTagText: { fontSize: 11, fontWeight: '700' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeText: { fontSize: 11, color: COLORS.textLight },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 6, lineHeight: 21 },
  cardPreview: { fontSize: 13, color: COLORS.textSec, lineHeight: 18, marginBottom: SPACING.sm },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorAvatar: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  authorInit: { fontSize: 11, fontWeight: '700' },
  authorName: { fontSize: 12, color: COLORS.textLight },
  statsRow: { flexDirection: 'row', gap: SPACING.md },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  statNum: { fontSize: 12, fontWeight: '700' },

  fab: {
    position: 'absolute', bottom: SPACING.lg, right: SPACING.lg,
    width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
    ...SHADOWS.lg,
  },

  // Modal
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  modal: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: SPACING.lg, paddingBottom: 40 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.md },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  closeBtn: { padding: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.full },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSec, marginBottom: 6 },
  fieldInput: {
    backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md, fontSize: 14, color: COLORS.text,
    marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border,
  },
  modalBtns: { flexDirection: 'row', gap: SPACING.sm },
  btnSecondary: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center' },
  btnSecText: { fontWeight: '600', color: COLORS.textSec },
  btnPrimary: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, backgroundColor: COLORS.primary, alignItems: 'center' },
  btnPriText: { fontWeight: '700', color: '#fff', fontSize: 15 },
});
