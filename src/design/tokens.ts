/** FitFlow — Slate & Atlantic. One source of truth for the mobile UI. */
export const colors = {
  canvas: '#F2F4F3',
  surface: '#FFFFFF',
  ink: '#27343B',
  muted: '#617077', // AA contrast for small labels on canvas
  mutedOnDark: '#CBD7D9',
  line: '#D5DDDE',
  quiet: '#E0EAEC',
  atlantic: '#356176',
  atlanticStrong: '#3B7792', // action on the dark workout surface
  slate: '#27343B',
  onDark: '#F9FBFA',
  status: '#DFEAF0',
  white: '#FFFFFF',
  overlay: 'rgba(23, 37, 43, 0.42)',
} as const;

export const spacing = {
  x1: 4,
  x2: 8,
  x3: 12,
  x4: 16,
  x5: 20,
  x6: 24,
  x7: 28,
  x8: 32,
} as const;

export const radius = {
  small: 8,
  medium: 12,
  large: 18,
  feature: 23,
  circle: 999,
} as const;

export const type = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  brand: 'Barlow_700Bold_Italic',
} as const;

export const layout = {
  maxContentWidth: 480,
  minimumTouchTarget: 44,
  navigationHeight: 73,
} as const;
