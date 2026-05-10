import React from 'react';
import { StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import {
  User, Settings, Bell, Shield, LogOut,
  HelpCircle, ChevronRight, BookOpen, Award,
  BarChart2, Users, Star, Info,
} from 'lucide-react-native';

const ROLE_CONFIG = {
  admin: { label: 'Administrateur', emoji: '🛡️', bg: COLORS.adminBg, color: COLORS.adminText },
  teacher: { label: 'Formateur', emoji: '🎓', bg: COLORS.teacherBg, color: COLORS.teacherText },
  student: { label: 'Apprenant', emoji: '📚', bg: COLORS.studentBg, color: COLORS.studentText },
};

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const role = (user?.role || 'student') as 'admin' | 'teacher' | 'student';
  const rc = ROLE_CONFIG[role] || ROLE_CONFIG.student;

  const handleSignOut = () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: signOut },
      ]
    );
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

      {/* En-tête profil */}
      <View style={styles.profileHeader}>
        <View style={[styles.avatarRing, { borderColor: rc.color }]}>
          <View style={[styles.avatar, { backgroundColor: rc.bg }]}>
            <Text style={[styles.avatarLetter, { color: rc.color }]}>
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
        </View>
        <Text style={styles.profileName}>{user?.name || 'Utilisateur'}</Text>
        <Text style={styles.profileEmail}>{user?.email}</Text>
        <View style={[styles.rolePill, { backgroundColor: rc.bg }]}>
          <Text style={styles.roleEmoji}>{rc.emoji}</Text>
          <Text style={[styles.roleLabel, { color: rc.color }]}>{rc.label}</Text>
        </View>
      </View>

      {/* Stats selon le rôle */}
      <View style={styles.statsCard}>
        {role === 'student' && (
          <>
            <StatBox emoji="📚" value="4" label="Cours inscrits" />
            <View style={styles.statDiv} />
            <StatBox emoji="🏅" value="2" label="Certificats" />
            <View style={styles.statDiv} />
            <StatBox emoji="⏱️" value="24h" label="Étudié" />
          </>
        )}
        {role === 'teacher' && (
          <>
            <StatBox emoji="📖" value="4" label="Cours publiés" />
            <View style={styles.statDiv} />
            <StatBox emoji="👥" value="1 250" label="Apprenants" />
            <View style={styles.statDiv} />
            <StatBox emoji="🎯" value="65%" label="Complétion" />
          </>
        )}
        {role === 'admin' && (
          <>
            <StatBox emoji="👥" value="3" label="Utilisateurs" />
            <View style={styles.statDiv} />
            <StatBox emoji="📚" value="4" label="Cours" />
            <View style={styles.statDiv} />
            <StatBox emoji="🔥" value="150" label="Actifs/mois" />
          </>
        )}
      </View>

      {/* Section : Compte */}
      <SectionTitle>Compte</SectionTitle>
      <View style={styles.menuCard}>
        <MenuItem icon={<User size={18} color={COLORS.primary} />} iconBg={COLORS.primaryLight} label="Informations personnelles" />
        <Divider />
        <MenuItem icon={<Bell size={18} color={COLORS.info} />} iconBg={COLORS.infoBg} label="Notifications" />
        <Divider />
        <MenuItem icon={<Shield size={18} color="#7C3AED" />} iconBg="#F3E8FF" label="Sécurité & Confidentialité" />
      </View>

      {/* Section spécifique au rôle */}
      {role !== 'student' && (
        <>
          <SectionTitle>{role === 'admin' ? 'Administration' : 'Espace Formateur'}</SectionTitle>
          <View style={styles.menuCard}>
            {role === 'admin' && (
              <>
                <MenuItem icon={<Users size={18} color={COLORS.adminText} />} iconBg={COLORS.adminBg} label="Gérer les utilisateurs" />
                <Divider />
                <MenuItem icon={<Settings size={18} color={COLORS.adminText} />} iconBg={COLORS.adminBg} label="Configuration plateforme" />
                <Divider />
                <MenuItem icon={<BarChart2 size={18} color={COLORS.adminText} />} iconBg={COLORS.adminBg} label="Rapports & Statistiques" />
              </>
            )}
            {role === 'teacher' && (
              <>
                <MenuItem icon={<BookOpen size={18} color={COLORS.teacherText} />} iconBg={COLORS.teacherBg} label="Mes cours" />
                <Divider />
                <MenuItem icon={<BarChart2 size={18} color={COLORS.teacherText} />} iconBg={COLORS.teacherBg} label="Statistiques & Rapports" />
              </>
            )}
          </View>
        </>
      )}

      {/* Support */}
      <SectionTitle>Support</SectionTitle>
      <View style={styles.menuCard}>
        <MenuItem icon={<HelpCircle size={18} color={COLORS.warning} />} iconBg={COLORS.accentLight} label="Centre d'aide" />
        <Divider />
        <MenuItem icon={<Info size={18} color={COLORS.textLight} />} iconBg={COLORS.surfaceAlt} label="À propos de l'application" />
      </View>

      {/* Déconnexion */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
        <LogOut size={18} color={COLORS.error} />
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>

      <Text style={styles.version}>GreenEdu v1.0.0 · Blended-Learning Entrepreneuriat Vert Agricole</Text>
    </ScrollView>
  );
}

// ─── Sous-composants ──────────────────────────────────────────────────────────

function StatBox({ emoji, value, label }: { emoji: string; value: string; label: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

function MenuItem({ icon, iconBg, label, onPress }: {
  icon: React.ReactNode; iconBg: string; label: string; onPress?: () => void
}) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={[styles.menuIconBox, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={styles.menuLabel}>{label}</Text>
      <ChevronRight size={18} color={COLORS.textLight} />
    </TouchableOpacity>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 60 },

  // Header profil
  profileHeader: { alignItems: 'center', paddingVertical: SPACING.xl, paddingTop: SPACING.lg },
  avatarRing: { borderWidth: 3, borderRadius: 52, padding: 3, marginBottom: SPACING.md },
  avatar: { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { fontSize: 38, fontWeight: '800' },
  profileName: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  profileEmail: { fontSize: 13, color: COLORS.textLight, marginBottom: SPACING.sm },
  rolePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: BORDER_RADIUS.full,
  },
  roleEmoji: { fontSize: 14 },
  roleLabel: { fontWeight: '700', fontSize: 13 },

  // Stats
  statsCard: {
    flexDirection: 'row', backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md, borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md, marginBottom: SPACING.sm, ...SHADOWS.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 3 },
  statEmoji: { fontSize: 20 },
  statValue: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textLight, textAlign: 'center' },
  statDiv: { width: 1, backgroundColor: COLORS.border, marginVertical: 4 },

  sectionTitle: {
    fontSize: 12, fontWeight: '700', color: COLORS.textLight,
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginHorizontal: SPACING.md, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },

  // Menu card
  menuCard: {
    backgroundColor: COLORS.surface, marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.xl, overflow: 'hidden',
    ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    paddingHorizontal: SPACING.md, paddingVertical: 14,
  },
  menuIconBox: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: COLORS.text },
  divider: { height: 1, backgroundColor: COLORS.border, marginLeft: 66 },

  // Déconnexion
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    marginHorizontal: SPACING.md, marginTop: SPACING.lg,
    paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.xl,
    backgroundColor: COLORS.errorBg, borderWidth: 1.5, borderColor: COLORS.error,
  },
  logoutText: { color: COLORS.error, fontWeight: '700', fontSize: 15 },

  version: { textAlign: 'center', fontSize: 11, color: COLORS.textLight, marginTop: SPACING.lg, marginBottom: SPACING.md },
});
