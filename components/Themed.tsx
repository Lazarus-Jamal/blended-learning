/**
 * Composants Themed simplifiés — fond toujours transparent pour View,
 * couleur de texte fixe pour Text. L'app utilise son propre système de
 * couleurs via constants/Theme.ts, pas le mode dark/light d'Expo.
 */

import { Text as DefaultText, View as DefaultView } from 'react-native';
import { COLORS } from '@/constants/Theme';

export type TextProps = DefaultText['props'];
export type ViewProps = DefaultView['props'];

/**
 * Text — couleur par défaut = COLORS.text (sombre, lisible sur fond clair)
 */
export function Text(props: TextProps) {
  const { style, ...otherProps } = props;
  return <DefaultText style={[{ color: COLORS.text }, style]} {...otherProps} />;
}

/**
 * View — fond toujours transparent (chaque écran gère sa propre couleur de fond)
 */
export function View(props: ViewProps) {
  const { style, ...otherProps } = props;
  return <DefaultView style={[{ backgroundColor: 'transparent' }, style]} {...otherProps} />;
}
