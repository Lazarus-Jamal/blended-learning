import React, { useState, useCallback } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TouchableOpacity, FlatList,
  TextInput, Modal, ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useRouter } from 'expo-router';
import { useUsers } from '../../hooks/useFirestore';
import { apiUsers } from '../../services/api';
import {
  ArrowLeft, Search, Plus, X, ChevronDown,
  Shield, BookOpen, GraduationCap, Trash2,
  User, Mail, Lock, Check,
} from 'lucide-react-native';

// ─── Config rôles ─────────────────────────────────────────────────────────────

const ROLES = {
  admin:   { label: 'Administrateur', emoji: '🛡️', bg: COLORS.adminBg,   color: COLORS.adminText   },
  teacher: { label: 'Formateur',      emoji: '🎓', bg: COLORS.teacherBg, color: COLORS.teacherText },
  student: { label: 'Apprenant',      emoji: '📚', bg: COLORS.studentBg, color: COLORS.studentText },
};

type Role = 'admin' | 'teacher' | 'student';

const FILTERS = ['Tous', 'Apprenants', 'Formateurs', 'Admins'];
const FILTER_MAP: Record<string, Role | null> = {
  'Tous': null, 'Apprenants': 'student', 'Formateurs': 'teacher', 'Admins': 'admin'
};

// ─── Écran principal ──────────────────────────────────────────────────────────

export default function UsersScreen() {
  const router = useRouter();
  const { users, loading } = useUsers();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Tous');
  const [showCreate, setShowCreate] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = users.filter(u => {
    const roleFilter = FILTER_MAP[filter];
    const matchRole = roleFilter === null || u.role === roleFilter;
    const matchSearch = u.name?.toLowerCase().includes(search.toLowerCase())
      || u.email?.toLowerCase().includes(search.toLowerCase());
    return matchRole && matchSearch;
  });

  const handleDeleteUser = (uid: string, name: string) => {
    Alert.alert(
      'Supprimer l\'utilisateur ?',
      `"${name}" sera définitivement supprimé. Cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive',
          onPress: async () => {
            try {
              await apiUsers.delete(uid);
              Alert.alert('✅', `${name} a été supprimé.`);
            } catch (e: any) {
              Alert.alert('Erreur', e.message);
            }
          },
        },
      ]
    );
  };

  const handleRoleChange = async (uid: string, name: string, newRole: Role) => {
    try {
      await apiUsers.updateRole(uid, newRole);
      Alert.alert('✅ Rôle mis à jour', `${name} est maintenant ${ROLES[newRole].label}.`);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    }
  };

  // Stats rapides
  const stats = {
    total: users.length,
    students: users.filter(u => u.role === 'student').length,
    teachers: users.filter(u => u.role === 'teacher').length,
    admins: users.filter(u => u.role === 'admin').length,
  };

  return (
    <View style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gestion des Utilisateurs</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreate(true)}>
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatChip emoji="👥" value={stats.total} label="Total" color={COLORS.info} />
        <StatChip emoji="📚" value={stats.students} label="Apprenants" color={COLORS.primary} />
        <StatChip emoji="🎓" value={stats.teachers} label="Formateurs" color={COLORS.teacherText} />
        <StatChip emoji="🛡️" value={stats.admins} label="Admins" color={COLORS.adminText} />
      </View>

      {/* Recherche */}
      <View style={styles.searchBox}>
        <Search size={16} color={COLORS.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher par nom ou email..."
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

      {/* Filtres */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.filterBar} contentContainerStyle={styles.filterBarInner}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterActive]}
            onPress={() => setFilter(f)}>
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Compteur */}
      <View style={styles.countRow}>
        <Text style={styles.countText}>
          <Text style={styles.countBold}>{filtered.length}</Text> utilisateur(s)
        </Text>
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
          keyExtractor={item => item.uid}
          renderItem={({ item }) => (
            <UserCard
              user={item}
              onRoleChange={(newRole) => handleRoleChange(item.uid, item.name, newRole)}
              onDelete={() => handleDeleteUser(item.uid, item.name)}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyUsers />}
          refreshControl={
            <RefreshControl refreshing={refreshing} colors={[COLORS.primary]} tintColor={COLORS.primary} onRefresh={() => {}} />
          }
        />
      )}

      <CreateUserModal visible={showCreate} onClose={() => setShowCreate(false)} />
    </View>
  );
}

// ─── User Card ────────────────────────────────────────────────────────────────

function UserCard({ user, onRoleChange, onDelete }: {
  user: any; onRoleChange: (role: Role) => void; onDelete: () => void
}) {
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const role = (user.role || 'student') as Role;
  const rc = ROLES[role] || ROLES.student;

  return (
    <View style={styles.userCard}>
      {/* Avatar + Infos */}
      <View style={styles.userCardTop}>
        <View style={[styles.userAvatar, { backgroundColor: rc.bg }]}>
          <Text style={[styles.userAvatarText, { color: rc.color }]}>
            {user.name?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>

        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <Text style={styles.userDate}>
            Inscrit le {user.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : '—'}
          </Text>
        </View>

        {/* Bouton supprimer */}
        <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
          <Trash2 size={16} color={COLORS.error} />
        </TouchableOpacity>
      </View>

      {/* Sélecteur de rôle */}
      <View style={styles.roleRow}>
        <Text style={styles.roleRowLabel}>Rôle actuel :</Text>
        <TouchableOpacity
          style={[styles.rolePill, { backgroundColor: rc.bg, borderColor: rc.color }]}
          onPress={() => setShowRoleMenu(!showRoleMenu)}>
          <Text style={styles.rolePillEmoji}>{rc.emoji}</Text>
          <Text style={[styles.rolePillText, { color: rc.color }]}>{rc.label}</Text>
          <ChevronDown size={14} color={rc.color} />
        </TouchableOpacity>
      </View>

      {/* Menu changement de rôle */}
      {showRoleMenu && (
        <View style={styles.roleMenu}>
          <Text style={styles.roleMenuTitle}>Changer le rôle :</Text>
          {(Object.entries(ROLES) as [Role, typeof ROLES[Role]][]).map(([key, rc]) => (
            <TouchableOpacity
              key={key}
              style={[styles.roleMenuItem, user.role === key && styles.roleMenuItemActive]}
              onPress={() => { onRoleChange(key); setShowRoleMenu(false); }}>
              <View style={[styles.roleMenuIcon, { backgroundColor: rc.bg }]}>
                <Text style={{ fontSize: 14 }}>{rc.emoji}</Text>
              </View>
              <Text style={[styles.roleMenuText, { color: rc.color }]}>{rc.label}</Text>
              {user.role === key && <Check size={16} color={rc.color} />}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Composants utilitaires ───────────────────────────────────────────────────

function StatChip({ emoji, value, label, color }: { emoji: string; value: number; label: string; color: string }) {
  return (
    <View style={styles.statChip}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EmptyUsers() {
  return (
    <View style={styles.emptyBox}>
      <Text style={{ fontSize: 48 }}>👤</Text>
      <Text style={styles.emptyTitle}>Aucun utilisateur trouvé</Text>
      <Text style={styles.emptyDesc}>Modifiez votre recherche ou créez un nouvel utilisateur.</Text>
    </View>
  );
}

// ─── Modal création utilisateur ───────────────────────────────────────────────

function CreateUserModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [loading, setLoading] = useState(false);

  const reset = () => { setName(''); setEmail(''); setPassword(''); setRole('student'); };

  const handleCreate = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Champs requis', 'Tous les champs sont obligatoires.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Mot de passe', 'Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setLoading(true);
    try {
      await apiUsers.create({ name: name.trim(), email: email.trim(), password, role });
      Alert.alert('✅ Utilisateur créé !', `${name} a été créé en tant que ${ROLES[role].label}.`);
      reset();
      onClose();
    } catch (e: any) {
      Alert.alert('Erreur de création', e.message);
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
            <Text style={styles.modalTitle}>Nouvel utilisateur</Text>
            <TouchableOpacity onPress={() => { reset(); onClose(); }} style={styles.closeBtn}>
              <X size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>

          {/* Champ Nom */}
          <FieldRow icon={<User size={16} color={COLORS.primary} />} label="Nom complet *">
            <TextInput style={styles.fieldInput} value={name} onChangeText={setName}
              placeholder="Ex : Jean Dupont" placeholderTextColor={COLORS.textLight} />
          </FieldRow>

          {/* Champ Email */}
          <FieldRow icon={<Mail size={16} color={COLORS.primary} />} label="Email *">
            <TextInput style={styles.fieldInput} value={email} onChangeText={setEmail}
              placeholder="jean@exemple.com" placeholderTextColor={COLORS.textLight}
              autoCapitalize="none" keyboardType="email-address" />
          </FieldRow>

          {/* Champ Mot de passe */}
          <FieldRow icon={<Lock size={16} color={COLORS.primary} />} label="Mot de passe *">
            <TextInput style={styles.fieldInput} value={password} onChangeText={setPassword}
              placeholder="Minimum 6 caractères" placeholderTextColor={COLORS.textLight}
              secureTextEntry />
          </FieldRow>

          {/* Sélection du rôle */}
          <Text style={styles.fieldLabel}>Rôle</Text>
          <View style={styles.roleSelector}>
            {(Object.entries(ROLES) as [Role, typeof ROLES[Role]][]).map(([key, rc]) => (
              <TouchableOpacity
                key={key}
                style={[styles.roleSelectorItem, role === key && { backgroundColor: rc.bg, borderColor: rc.color }]}
                onPress={() => setRole(key)}>
                <Text style={{ fontSize: 18 }}>{rc.emoji}</Text>
                <Text style={[styles.roleSelectorText, role === key && { color: rc.color, fontWeight: '700' }]}>
                  {rc.label}
                </Text>
                {role === key && <Check size={14} color={rc.color} />}
              </TouchableOpacity>
            ))}
          </View>

          {/* Boutons */}
          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.btnSecondary} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.btnSecondaryText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleCreate} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.btnPrimaryText}>Créer</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function FieldRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <View style={styles.fieldRow}>
      <View style={styles.fieldLabelRow}>
        {icon}
        <Text style={styles.fieldLabel}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.surfaceAlt, justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: COLORS.text },
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center',
  },

  // Stats
  statsRow: {
    flexDirection: 'row', backgroundColor: COLORS.surface,
    paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  statChip: { flex: 1, alignItems: 'center', gap: 2 },
  statEmoji: { fontSize: 18 },
  statValue: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 10, color: COLORS.textLight },

  // Search
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surfaceAlt, marginHorizontal: SPACING.md, marginTop: SPACING.md,
    borderRadius: BORDER_RADIUS.full, paddingHorizontal: SPACING.md, paddingVertical: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },

  // Filter bar
  filterBar: { maxHeight: 52, marginTop: SPACING.sm },
  filterBarInner: { paddingHorizontal: SPACING.md, gap: SPACING.sm, alignItems: 'center' },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surfaceAlt, borderWidth: 1.5, borderColor: COLORS.border,
  },
  filterActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.textSec },
  filterTextActive: { color: COLORS.primary, fontWeight: '800' },

  countRow: { paddingHorizontal: SPACING.md, paddingVertical: 6 },
  countText: { fontSize: 12, color: COLORS.textLight },
  countBold: { fontWeight: '700', color: COLORS.text },

  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.md },
  loadingText: { color: COLORS.textLight },

  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: 60 },

  // User card
  userCard: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md, ...SHADOWS.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  userCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md, marginBottom: SPACING.md },
  userAvatar: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  userAvatarText: { fontSize: 19, fontWeight: '800' },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  userEmail: { fontSize: 12, color: COLORS.textLight, marginBottom: 2 },
  userDate: { fontSize: 11, color: COLORS.textLight, fontStyle: 'italic' },
  deleteBtn: {
    padding: 8, backgroundColor: COLORS.errorBg,
    borderRadius: BORDER_RADIUS.md, alignSelf: 'flex-start',
  },

  // Role selector
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  roleRowLabel: { fontSize: 12, color: COLORS.textLight },
  rolePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full, borderWidth: 1.5,
  },
  rolePillEmoji: { fontSize: 13 },
  rolePillText: { fontSize: 12, fontWeight: '700' },

  roleMenu: {
    marginTop: SPACING.sm, backgroundColor: COLORS.surfaceAlt,
    borderRadius: BORDER_RADIUS.lg, padding: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  roleMenuTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textSec, marginBottom: SPACING.sm },
  roleMenuItem: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    padding: SPACING.sm, borderRadius: BORDER_RADIUS.md, marginBottom: 4,
  },
  roleMenuItemActive: { backgroundColor: COLORS.primaryLight },
  roleMenuIcon: { width: 30, height: 30, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  roleMenuText: { flex: 1, fontSize: 13, fontWeight: '600' },

  // Empty state
  emptyBox: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md, marginBottom: 6 },
  emptyDesc: { fontSize: 13, color: COLORS.textLight, textAlign: 'center' },

  // Modal
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: SPACING.lg, paddingBottom: 40,
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: COLORS.border,
    alignSelf: 'center', marginBottom: SPACING.md,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  closeBtn: { padding: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.full },

  fieldRow: { marginBottom: SPACING.md },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSec },
  fieldInput: {
    backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md, fontSize: 14, color: COLORS.text,
    borderWidth: 1, borderColor: COLORS.border,
  },

  roleSelector: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  roleSelectorItem: {
    flex: 1, alignItems: 'center', gap: 4, padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  roleSelectorText: { fontSize: 11, color: COLORS.textSec, textAlign: 'center' },

  modalBtns: { flexDirection: 'row', gap: SPACING.sm },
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
