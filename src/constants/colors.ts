export const Colors = {
  primaryBg: '#0B0B0F',
  secondaryBg: '#12131A',
  cardBg: '#1A1C24',

  accent: '#7C4DFF',
  accentHover: '#9575FF',

  success: '#34C759',
  warning: '#FFB020',
  error: '#FF453A',

  textPrimary: '#FFFFFF',
  textSecondary: '#B0B3C0',
  textMuted: '#7D8295',

  transparent: 'transparent',
  black: '#000000',
  white: '#FFFFFF',

  focusBorder: '#7C4DFF',
  focusShadow: 'rgba(124, 77, 255, 0.5)',

  overlayDark: 'rgba(0, 0, 0, 0.7)',
  overlayLight: 'rgba(0, 0, 0, 0.4)',
} as const

export type ColorKey = keyof typeof Colors
