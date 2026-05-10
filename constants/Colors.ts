// Couleurs forcées en mode clair uniquement — l'app GreenEdu
// utilise son propre système via constants/Theme.ts
const tintColor = '#16A34A'; // Vert émeraude GreenEdu

export default {
  light: {
    text: '#111827',
    background: '#F9FAFB',
    tint: tintColor,
    tabIconDefault: '#9CA3AF',
    tabIconSelected: tintColor,
  },
  dark: {
    // Même valeurs qu'en mode clair — on désactive le mode sombre
    text: '#111827',
    background: '#F9FAFB',
    tint: tintColor,
    tabIconDefault: '#9CA3AF',
    tabIconSelected: tintColor,
  },
};
