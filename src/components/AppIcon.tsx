import { createElement, type ComponentProps } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import NativeIonicons from '@expo/vector-icons/Ionicons';

/**
 * Font-independent web icons. Some static preview hosts block downloaded icon
 * fonts and render missing-glyph squares; inline SVGs have no font dependency.
 * Expo iOS/Android continue to use the established native icon set.
 */
const strokes: Record<string, string> = {
  'home': 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-7h-5v7H4a1 1 0 0 1-1-1z',
  'home-outline': 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-7h-5v7H4a1 1 0 0 1-1-1z',
  'barbell-outline': 'M4 7v10 M7 5v14 M17 5v14 M20 7v10 M7 12h10',
  'restaurant-outline': 'M4 3v6a3 3 0 0 0 6 0V3 M7 3v18 M17 3c-2 3-3 6-3 10h5V3 M19 13v8',
  'stats-chart-outline': 'M4 20V13h3v7 M10.5 20V8h3v12 M17 20V4h3v16 M3 21h18',
  'calendar-outline': 'M5 5h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3 M7 18h3',
  'checkmark-circle-outline': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8 12l2.7 2.8L16.5 9',
  'checkmark-circle': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8 12l2.7 2.8L16.5 9',
  'arrow-forward': 'M4 12h16 M14 6l6 6-6 6',
  'arrow-back': 'M20 12H4 M10 6l-6 6 6 6',
  'chevron-back': 'M15 4l-8 8 8 8',
  'chevron-forward': 'M9 4l8 8-8 8',
  'chevron-up': 'M4 15l8-8 8 8',
  'chevron-down': 'M4 9l8 8 8-8',
  'add': 'M12 4v16 M4 12h16',
  'close': 'M5 5l14 14 M19 5L5 19',
  'checkmark': 'M4 12l5 5L20 6',
  'ellipse-outline': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  'add-circle-outline': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 8v8 M8 12h8',
  'swap-horizontal-outline': 'M4 8h16 M15 4l5 4-5 4 M20 16H4 M9 12l-5 4 5 4',
  'swap-horizontal': 'M4 8h16 M15 4l5 4-5 4 M20 16H4 M9 12l-5 4 5 4',
  'trash-outline': 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14 M10 11v6 M14 11v6',
  'search-outline': 'M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0z M17 17l5 5',
  'create-outline': 'M13 6l5 5 M4 20l5-.9L20 8a2.4 2.4 0 0 0-4-4L5 15z',
  'information-circle-outline': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 11v6 M12 7.2v.4',
  'chatbubble-ellipses-outline': 'M4 5.5C6 3.5 9 3 12 3c5.3 0 9 3.2 9 8 0 5-4 9-9 9-1.5 0-3.2-.4-4.5-1L3 21l1.2-4.4C2.7 14.9 2 13 2 11c0-2.2.8-4 2-5.5z M8 11.5h.1 M12 11.5h.1 M16 11.5h.1',
  'pause': 'M8 5v14 M16 5v14',
  'play': 'M8 5l11 7-11 7z',
  'refresh': 'M20 7V3l-3 3a9 9 0 0 0-14 6 M4 17v4l3-3a9 9 0 0 0 14-6 M20 7h-5 M4 17h5',
  'refresh-outline': 'M20 7V3l-3 3a9 9 0 0 0-14 6 M4 17v4l3-3a9 9 0 0 0 14-6 M20 7h-5 M4 17h5',
};

type NativeProps = ComponentProps<typeof NativeIonicons>;
type Props = Omit<NativeProps, 'style'> & { style?: StyleProp<ViewStyle> };

export default function AppIcon({ name, size = 24, color = '#1D282F', style, accessible = false, ...rest }: Props) {
  if (Platform.OS !== 'web') {
    return <NativeIonicons name={name} size={size} color={color} style={style} accessible={accessible} {...rest} />;
  }

  return <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]} accessible={accessible}>
    {createElement('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.9,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      focusable: false,
    }, createElement('path', { d: strokes[name] ?? strokes['information-circle-outline'] }))}
  </View>;
}

