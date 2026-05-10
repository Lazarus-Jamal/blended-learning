import React, { useEffect } from 'react';
import {
  StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Dimensions, View as RNView,
  SafeAreaView
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '../../constants/Theme';
import { useRouter } from 'expo-router';
import { useAdminStats, useCourses, useUsers, seedSampleData, useStudentStats, useTeacherStats, useNotifications } from '../../hooks/useFirestore';
import {
  BookOpen, Users, MessageSquare, BarChart2,
  Award, Clock, Play, TrendingUp, PlusCircle,
  ChevronRight, ArrowRight, Leaf, Star, Target, Bell, Mail
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { notifications } = useNotifications(user?.uid || '');
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.topHeader}>
        <View style={styles.logoRow}>
          <Leaf size={24} color={COLORS.primary} />
          <Text style={styles.logoText}>Blended Learning</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/chat/inbox')}>
            <Mail size={22} color={COLORS.textSec} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/notifications')}>
            <Bell size={22} color={COLORS.textSec} />
            {unreadCount > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount}</Text></View>}
          </TouchableOpacity>
        </View>
      </View>
      
      {user?.role === 'admin' ? <AdminDashboard /> : 
       user?.role === 'teacher' ? <TeacherDashboard /> : 
       <StudentDashboard />}
    </SafeAreaView>
  );
}

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────

function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const { stats, loading } = useAdminStats();
  const { users } = useUsers();

  useEffect(() => {
    if (user?.uid) seedSampleData(user.uid);
  }, [user?.uid]);

  return (
    <ScrollView style={styles.page} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Greeting card */}
      <View style={styles.greetingCard}>
        <View style={styles.greetingLeft}>
          <Text style={styles.greetingRole}>🛡️ Administrateur</Text>
          <Text style={styles.greetingName}>Bonjour, {user?.name?.split(' ')[0]} !</Text>
          <Text style={styles.greetingDesc}>Gérez votre plateforme de formation.</Text>
        </View>
        <View style={[styles.avatar, { backgroundColor: COLORS.adminBg }]}>
          <Text style={[styles.avatarLetter, { color: COLORS.adminText }]}>
            {user?.name?.charAt(0)?.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Stats */}
      <Text style={styles.sectionLabel}>Vue d'ensemble</Text>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
      ) : (
        <View style={styles.statsGrid}>
          <StatPill icon="👥" value={String(stats.users)} label="Utilisateurs" bg={COLORS.infoBg} color={COLORS.info} />
          <StatPill icon="📚" value={String(stats.courses)} label="Cours" bg={COLORS.primaryLight} color={COLORS.primary} />
          <StatPill icon="🎓" value={String(stats.students)} label="Apprenants" bg={COLORS.accentLight} color={COLORS.accent} />
          <StatPill icon="📝" value={String(stats.submissions)} label="Soumissions" bg="#F3E8FF" color="#7C3AED" />
        </View>
      )}

      {/* Raccourcis */}
      <Text style={styles.sectionLabel}>Gestion rapide</Text>
      <View style={styles.shortcutRow}>
        <Shortcut
          emoji="👤"
          title="Utilisateurs"
          desc="Gérer les comptes"
          bg={COLORS.infoBg}
          textColor={COLORS.info}
          onPress={() => router.push('/admin/users')}
        />
        <Shortcut
          emoji="📖"
          title="Cours"
          desc="Publier du contenu"
          bg={COLORS.primaryLight}
          textColor={COLORS.primary}
          onPress={() => router.push('/(tabs)/courses')}
        />
      </View>
      <View style={styles.shortcutRow}>
        <Shortcut
          emoji="📈"
          title="Suivi élèves"
          desc="Notes & progrès"
          bg={COLORS.accentLight}
          textColor={COLORS.warning}
          onPress={() => router.push('/admin/tracking')}
        />
        <Shortcut
          emoji="🏷️"
          title="Catégories"
          desc="Gérer les tags"
          bg="#E0F2FE"
          textColor="#0369A1"
          onPress={() => router.push('/admin/categories')}
        />
      </View>

      {/* Derniers inscrits */}
      <Text style={styles.sectionLabel}>Derniers inscrits</Text>
      <View style={styles.card}>
        {users.length === 0 && (
          <Text style={styles.emptyText}>Aucun utilisateur pour l'instant.</Text>
        )}
        {users.slice(0, 4).map((u, i) => (
          <View key={u.uid} style={[styles.userRow, i < Math.min(users.length, 4) - 1 && styles.rowBorder]}>
            <View style={[styles.userAvatar, { backgroundColor: COLORS.primaryLight }]}>
              <Text style={[styles.userAvatarText, { color: COLORS.primary }]}>
                {u.name?.charAt(0)?.toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{u.name}</Text>
              <Text style={styles.userEmail}>{u.email}</Text>
            </View>
            <View style={[styles.rolePill, {
              backgroundColor: u.role === 'admin' ? COLORS.adminBg : u.role === 'teacher' ? COLORS.teacherBg : COLORS.studentBg
            }]}>
              <Text style={[styles.rolePillText, {
                color: u.role === 'admin' ? COLORS.adminText : u.role === 'teacher' ? COLORS.teacherText : COLORS.studentText
              }]}>
                {u.role === 'admin' ? 'Admin' : u.role === 'teacher' ? 'Formateur' : 'Apprenant'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

// ─── TEACHER DASHBOARD ────────────────────────────────────────────────────────

function TeacherDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const { stats, loading: statsLoading } = useTeacherStats(user?.uid || '');
  const { courses, loading: coursesLoading } = useCourses(user?.uid);

  return (
    <ScrollView style={styles.page} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Greeting */}
      <View style={[styles.greetingCard, { borderLeftColor: COLORS.teacherText }]}>
        <View style={styles.greetingLeft}>
          <Text style={styles.greetingRole}>🎓 Formateur</Text>
          <Text style={styles.greetingName}>Bonjour, {user?.name?.split(' ')[0]} !</Text>
          <Text style={styles.greetingDesc}>Vos apprenants comptent sur vous.</Text>
        </View>
        <View style={[styles.avatar, { backgroundColor: COLORS.teacherBg }]}>
          <Text style={[styles.avatarLetter, { color: COLORS.teacherText }]}>
            {user?.name?.charAt(0)?.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Stats */}
      <Text style={styles.sectionLabel}>Mes chiffres</Text>
      <View style={styles.statsGrid}>
        <StatPill icon="📚" value={String(stats.courses)} label="Mes cours" bg={COLORS.primaryLight} color={COLORS.primary} />
        <StatPill icon="👥" value={String(stats.totalStudents)} label="Apprenants" bg={COLORS.infoBg} color={COLORS.info} />
        <StatPill icon="📝" value={String(stats.submissions)} label="Évaluations" bg="#F3E8FF" color="#7C3AED" />
        <StatPill icon="🎯" value="92%" label="Engagement" bg={COLORS.accentLight} color={COLORS.warning} />
      </View>

      {/* CTA */}
      <TouchableOpacity style={styles.ctaBtn} onPress={() => router.push('/(tabs)/courses')}>
        <PlusCircle size={20} color={COLORS.primary} />
        <Text style={styles.ctaBtnText}>Créer un nouveau cours</Text>
        <ChevronRight size={18} color={COLORS.primary} />
      </TouchableOpacity>

      {/* Mes cours */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionLabel}>Mes cours récents</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
          <Text style={styles.seeAll}>Voir tout →</Text>
        </TouchableOpacity>
      </View>

      {coursesLoading && <ActivityIndicator color={COLORS.primary} />}
      <View style={styles.card}>
        {courses.length === 0 && !coursesLoading && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardIcon}>🌱</Text>
            <Text style={styles.emptyCardTitle}>Commencez à enseigner</Text>
            <Text style={styles.emptyCardDesc}>Créez votre premier cours et touchez vos premiers apprenants.</Text>
          </View>
        )}
        {courses.slice(0, 3).map((c, i) => (
          <TouchableOpacity key={c.id} style={[styles.courseItem, i < Math.min(courses.length, 3) - 1 && styles.rowBorder]}
            onPress={() => router.push(`/course/${c.id}`)}>
            <View style={[styles.courseItemDot, { backgroundColor: c.isPublished ? COLORS.primary : COLORS.warning }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.courseItemTitle} numberOfLines={1}>{c.title}</Text>
              <Text style={styles.courseItemMeta}>{c.modules.length} modules · {c.duration}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: c.isPublished ? COLORS.primaryLight : COLORS.accentLight }]}>
              <Text style={[styles.statusText, { color: c.isPublished ? COLORS.primary : COLORS.warning }]}>
                {c.isPublished ? 'Publié' : 'Brouillon'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

// ─── STUDENT DASHBOARD ────────────────────────────────────────────────────────

function StudentDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const { courses, loading: coursesLoading } = useCourses(undefined, user?.uid);
  const { stats, loading: statsLoading } = useStudentStats(user?.uid || '');

  return (
    <ScrollView style={styles.page} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Greeting */}
      <View style={styles.greetingCard}>
        <View style={styles.greetingLeft}>
          <Text style={styles.greetingRole}>👋 Bienvenue</Text>
          <Text style={styles.greetingName}>{user?.name?.split(' ')[0]} !</Text>
          <Text style={styles.greetingDesc}>Continuez votre parcours agricole.</Text>
        </View>
        <View style={[styles.avatar, { backgroundColor: COLORS.primaryLight }]}>
          <Text style={[styles.avatarLetter, { color: COLORS.primary }]}>
            {user?.name?.charAt(0)?.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Progression */}
      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <View>
            <Text style={styles.progressTitle}>Ma progression</Text>
            <Text style={styles.progressSub}>Score moyen aux épreuves</Text>
          </View>
          <View style={styles.progressBadge}>
            <Award size={16} color={COLORS.accent} />
            <Text style={styles.progressBadgeText}>Top {stats.average > 80 ? 'Expert' : 'Élève'}</Text>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${stats.average}%` }]} />
        </View>
        <View style={styles.progressFooter}>
          <Text style={styles.progressPct}><Text style={{ color: COLORS.primary, fontWeight: '800' }}>{stats.average}%</Text> de moyenne</Text>
          <Text style={styles.progressModules}>{stats.completed} épreuves réussies</Text>
        </View>
      </View>

      {/* Mini stats */}
      <View style={styles.miniStatsCard}>
        <MiniStat emoji="🌍" value={String(stats.available)} label="Disponibles" />
        <View style={styles.statDivider} />
        <MiniStat emoji="📚" value={String(stats.enrolled)} label="Inscrit" />
        <View style={styles.statDivider} />
        <MiniStat emoji="✅" value={String(stats.completed)} label="Réussis" />
        <View style={styles.statDivider} />
        <MiniStat emoji="🏅" value={String(Math.floor(stats.average/20))} label="Badges" />
      </View>

      {/* Continuer */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionLabel}>Mes cours en cours</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
          <Text style={styles.seeAll}>Parcourir tout →</Text>
        </TouchableOpacity>
      </View>

      {coursesLoading && <ActivityIndicator color={COLORS.primary} />}
      {!coursesLoading && courses.length === 0 && (
        <View style={[styles.card, { padding: SPACING.lg, alignItems: 'center' }]}>
          <Text style={{ fontSize: 36 }}>🌱</Text>
          <Text style={styles.emptyCardTitle}>Aucun cours disponible</Text>
        </View>
      )}
      {courses.slice(0, 3).map(c => (
        <TouchableOpacity key={c.id} style={styles.courseCard} onPress={() => router.push(`/course/${c.id}`)}>
          <View style={[styles.courseCardIcon, { backgroundColor: COLORS.primaryLight }]}>
            <BookOpen size={20} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.courseCardTitle} numberOfLines={1}>{c.title}</Text>
            <View style={styles.courseCardMeta}>
              <Clock size={12} color={COLORS.textLight} />
              <Text style={styles.courseCardMetaText}>{c.duration}</Text>
              <Text style={{ color: COLORS.textLight }}>·</Text>
              <Text style={styles.courseCardMetaText}>{c.modules.length} modules</Text>
            </View>
          </View>
          <View style={[styles.playBtn]}>
            <Play size={14} color={COLORS.primary} fill={COLORS.primary} />
          </View>
        </TouchableOpacity>
      ))}

      {/* Accès rapide */}
      <Text style={[styles.sectionLabel, { marginTop: SPACING.md }]}>Accès rapide</Text>
      <View style={styles.quickGrid}>
        {[
          { emoji: '🏆', title: 'Résultats', color: COLORS.accentLight, textColor: COLORS.warning, onPress: () => router.push('/student/results') },
          { emoji: '📅', title: 'Planning', color: COLORS.infoBg, textColor: COLORS.info },
          { emoji: '💬', title: 'Forum', color: '#F3E8FF', textColor: '#7C3AED', onPress: () => router.push('/(tabs)/forum') },
          { emoji: '📖', title: 'Ressources', color: COLORS.primaryLight, textColor: COLORS.primary, onPress: () => router.push('/(tabs)/courses') },
        ].map(q => (
          <TouchableOpacity key={q.title} style={[styles.quickItem, { backgroundColor: q.color }]} onPress={q.onPress}>
            <Text style={styles.quickEmoji}>{q.emoji}</Text>
            <Text style={[styles.quickLabel, { color: q.textColor }]}>{q.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

// ─── Composants partagés ──────────────────────────────────────────────────────

function StatPill({ icon, value, label, bg, color }: {
  icon: string; value: string; label: string; bg: string; color: string
}) {
  return (
    <View style={[styles.statPill, { backgroundColor: bg }]}>
      <Text style={styles.statEmoji}>{icon}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Shortcut({ emoji, title, desc, bg, textColor, onPress }: {
  emoji: string; title: string; desc: string; bg: string; textColor: string; onPress: () => void
}) {
  return (
    <TouchableOpacity style={[styles.shortcut, { backgroundColor: bg }]} onPress={onPress}>
      <Text style={styles.shortcutEmoji}>{emoji}</Text>
      <Text style={[styles.shortcutTitle, { color: textColor }]}>{title}</Text>
      <Text style={styles.shortcutDesc}>{desc}</Text>
    </TouchableOpacity>
  );
}

function MiniStat({ emoji, value, label }: { emoji: string; value: string; label: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniEmoji}>{emoji}</Text>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  topHeader: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, 
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border 
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoText: { fontSize: 20, fontWeight: '900', color: COLORS.text, letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', gap: 5 },
  iconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  badge: { 
    position: 'absolute', top: 5, right: 5, backgroundColor: COLORS.error, 
    width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fff' 
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },

  // Greeting card — fond blanc, bordure gauche verte
  greetingCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    ...SHADOWS.md,
  },
  greetingLeft: { flex: 1 },
  greetingRole: { fontSize: 13, color: COLORS.textLight, marginBottom: 2 },
  greetingName: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  greetingDesc: { fontSize: 13, color: COLORS.textSec },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: COLORS.border,
  },
  avatarLetter: { fontSize: 22, fontWeight: '800' },

  // Section labels
  sectionLabel: {
    fontSize: 13, fontWeight: '700', color: COLORS.textLight,
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginHorizontal: SPACING.md, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },
  sectionRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: SPACING.md, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },
  seeAll: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },

  // Stats grid — cards pastel sur fond clair
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  statPill: {
    width: (width - SPACING.md * 2 - SPACING.sm) / 2,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'flex-start',
    ...SHADOWS.sm,
  },
  statEmoji: { fontSize: 22, marginBottom: 6 },
  statValue: { fontSize: 26, fontWeight: '800', marginBottom: 2 },
  statLabel: { fontSize: 12, color: COLORS.textLight, fontWeight: '500' },

  // Shortcuts (Admin)
  shortcutRow: {
    flexDirection: 'row', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, marginBottom: SPACING.sm,
  },
  shortcut: {
    flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, ...SHADOWS.sm,
  },
  shortcutEmoji: { fontSize: 26, marginBottom: SPACING.sm },
  shortcutTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  shortcutDesc: { fontSize: 12, color: COLORS.textLight },

  // CTA Button (Teacher) — fond vert clair, texte vert
  ctaBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    marginHorizontal: SPACING.md,
    padding: SPACING.md, borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5, borderColor: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  ctaBtnText: { flex: 1, color: COLORS.primary, fontWeight: '700', fontSize: 15 },

  // Card conteneur générique
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },

  // Rows dans les cards
  rowBorder: {
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, gap: SPACING.md },
  userAvatar: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
  userAvatarText: { fontSize: 15, fontWeight: '700' },
  userName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  userEmail: { fontSize: 12, color: COLORS.textLight },
  rolePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: BORDER_RADIUS.full },
  rolePillText: { fontSize: 11, fontWeight: '700' },

  // Course item (dans card Teacher)
  courseItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, gap: SPACING.md },
  courseItemDot: { width: 8, height: 8, borderRadius: 4 },
  courseItemTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 2 },
  courseItemMeta: { fontSize: 12, color: COLORS.textLight },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: BORDER_RADIUS.full },
  statusText: { fontSize: 11, fontWeight: '700' },

  // Empty state
  emptyText: { color: COLORS.textLight, padding: SPACING.lg, textAlign: 'center' },
  emptyCard: { alignItems: 'center', padding: SPACING.xl },
  emptyCardIcon: { fontSize: 40, marginBottom: SPACING.sm },
  emptyCardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  emptyCardDesc: { fontSize: 13, color: COLORS.textLight, textAlign: 'center', lineHeight: 18 },

  // Progression (Student)
  progressCard: {
    backgroundColor: COLORS.surface, marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.xl, padding: SPACING.lg, ...SHADOWS.sm,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.md },
  progressTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  progressSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  progressBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.accentLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: BORDER_RADIUS.full },
  progressBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.warning },
  progressTrack: { height: 10, backgroundColor: COLORS.surfaceAlt, borderRadius: 5, marginBottom: SPACING.sm },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 5 },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  progressPct: { fontSize: 13, color: COLORS.textSec },
  progressModules: { fontSize: 13, color: COLORS.textLight },

  // Mini stats (Student) — fond blanc, pas de fond noir
  miniStatsCard: {
    backgroundColor: COLORS.surface, flexDirection: 'row',
    marginHorizontal: SPACING.md, borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md, marginTop: SPACING.sm, ...SHADOWS.sm,
  },
  miniStat: { flex: 1, alignItems: 'center' },
  miniEmoji: { fontSize: 20, marginBottom: 4 },
  miniValue: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  miniLabel: { fontSize: 11, color: COLORS.textLight, marginTop: 1 },
  statDivider: { width: 1, backgroundColor: COLORS.border, marginVertical: 4 },

  // Course cards (Student) — fond blanc
  courseCard: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    backgroundColor: COLORS.surface, marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg, padding: SPACING.md,
    marginBottom: SPACING.sm, ...SHADOWS.sm,
  },
  courseCardIcon: { width: 44, height: 44, borderRadius: BORDER_RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  courseCardTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  courseCardMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  courseCardMetaText: { fontSize: 12, color: COLORS.textLight },
  playBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center',
  },

  // Quick grid (Student) — pastels légers
  quickGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  quickItem: {
    width: (width - SPACING.md * 2 - SPACING.sm) / 2,
    padding: SPACING.md, borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center', gap: 6, ...SHADOWS.sm,
  },
  quickEmoji: { fontSize: 26 },
  quickLabel: { fontSize: 13, fontWeight: '700' },
});
