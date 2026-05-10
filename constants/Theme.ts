// ─── Palette principale — GreenEdu (Blended Learning Agricole) ──────────────
// Design: Fond blanc/crème, accents verts émeraude, textes sombres lisibles
// Inspiré de Duolingo + Coursera + Notion

export const COLORS = {
  // Primaires
  primary: '#16A34A',       // Vert émeraude vif (agriculture, fraîcheur)
  primaryDark: '#15803D',   // Vert foncé pour hover/pressed
  primaryLight: '#DCFCE7',  // Vert très clair pour fonds de cards
  primaryMid: '#86EFAC',    // Vert moyen pour accents doux

  // Secondaires
  accent: '#F59E0B',        // Ambre/or chaud (soleil, récolte)
  accentLight: '#FEF3C7',   // Fond ambre très clair

  // Neutres (fond blanc, textes sombres)
  background: '#F9FAFB',    // Gris blanc très doux
  surface: '#FFFFFF',       // Blanc pur
  surfaceAlt: '#F3F4F6',    // Gris très clair pour sections
  
  // Textes — tous lisibles sur fond clair
  text: '#111827',          // Quasi-noir
  textSec: '#374151',       // Gris foncé (sous-titres)
  textLight: '#9CA3AF',     // Gris doux (meta, captions)
  
  // Bordures et séparateurs
  border: '#E5E7EB',
  borderDark: '#D1D5DB',

  // Rôles (pastels — fond clair avec icône colorée)
  adminBg: '#FEE2E2',       // Rouge très doux
  adminText: '#DC2626',     // Rouge vif
  teacherBg: '#DBEAFE',     // Bleu très doux
  teacherText: '#2563EB',   // Bleu vif
  studentBg: '#DCFCE7',     // Vert très doux
  studentText: '#16A34A',   // Vert vif

  // Catégories cours
  cat1Bg: '#DCFCE7', cat1Text: '#15803D',   // Agroécologie — vert
  cat2Bg: '#DBEAFE', cat2Text: '#1D4ED8',   // Permaculture — bleu
  cat3Bg: '#FEF3C7', cat3Text: '#B45309',   // Élevage — ambre
  cat4Bg: '#F3E8FF', cat4Text: '#7C3AED',   // Gestion — violet

  // Statuts
  success: '#16A34A',
  successBg: '#DCFCE7',
  warning: '#D97706',
  warningBg: '#FEF3C7',
  error: '#DC2626',
  errorBg: '#FEE2E2',
  info: '#2563EB',
  infoBg: '#DBEAFE',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 22,
  xxl: 32,
  full: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
};

export const TYPOGRAPHY = {
  h1: {
    fontSize: 28,
    fontWeight: 'bold' as const,
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: COLORS.text,
  },
  body: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    color: COLORS.textLight,
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: COLORS.textSec,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
};
