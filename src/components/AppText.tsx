import { Text, type TextProps, StyleSheet } from 'react-native';
import { colors, type } from '../design/tokens';

export type TextVariant =
  | 'brand'
  | 'display'
  | 'workout'
  | 'section'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'eyebrow'
  | 'stat';

type Props = TextProps & {
  variant?: TextVariant;
  color?: string;
};

const styles = StyleSheet.create({
  brand: { fontFamily: type.brand, fontSize: 29, lineHeight: 34, letterSpacing: -1.4 },
  display: { fontFamily: type.bold, fontSize: 41, lineHeight: 46, letterSpacing: -0.8 },
  workout: { fontFamily: type.bold, fontSize: 36, lineHeight: 42, letterSpacing: -0.4 },
  section: { fontFamily: type.bold, fontSize: 25, lineHeight: 30, letterSpacing: -0.2 },
  body: { fontFamily: type.regular, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: type.semibold, fontSize: 16, lineHeight: 22 },
  caption: { fontFamily: type.medium, fontSize: 13, lineHeight: 18 },
  eyebrow: { fontFamily: type.semibold, fontSize: 11, lineHeight: 16, letterSpacing: 1.6 },
  stat: { fontFamily: type.bold, fontSize: 43, lineHeight: 50, letterSpacing: -1 },
});

export function AppText({ variant = 'body', color = colors.ink, style, ...props }: Props) {
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.35}
      {...props}
      style={[styles[variant], { color }, style]}
    />
  );
}
