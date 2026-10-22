// Design tokens: colours (light/dark), typography, spacing, radii.
import type { TextStyle } from 'react-native';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  flame: string;
  gold: string;
  goldSoft: string;
  a2: string;
  b1: string;
  b2: string;
  a2Soft: string;
  b1Soft: string;
  b2Soft: string;
  overlay: string;
  shadow: string;
  /** chart series (validated with the dataviz palette checker, both modes) */
  chartActive: string;
  chartPassive: string;
}

export const light: Palette = {
  bg: '#FFFFFF',
  surface: '#F7F7F5',
  surfaceAlt: '#EFEFEC',
  border: '#E6E5E1',
  text: '#1F1E1C',
  textMuted: '#6F6E69',
  textFaint: '#A3A29D',
  primary: '#4F46E5',
  primaryPressed: '#4338CA',
  primarySoft: '#EEEDFD',
  onPrimary: '#FFFFFF',
  success: '#15A34A',
  successSoft: '#E3F8EA',
  danger: '#DC2626',
  dangerSoft: '#FDECEC',
  warning: '#D97706',
  warningSoft: '#FEF3E2',
  flame: '#F97316',
  gold: '#CA8A04',
  goldSoft: '#FEF7DC',
  a2: '#0D9488',
  b1: '#2563EB',
  b2: '#9333EA',
  a2Soft: '#E0F5F2',
  b1Soft: '#E6EEFD',
  b2Soft: '#F3E8FD',
  overlay: 'rgba(15, 15, 15, 0.45)',
  shadow: '#000000',
  chartActive: '#4F46E5',
  chartPassive: '#EB6834',
};

export const dark: Palette = {
  bg: '#141414',
  surface: '#1E1E1E',
  surfaceAlt: '#282828',
  border: '#2F2F2F',
  text: '#ECECEA',
  textMuted: '#A09F9A',
  textFaint: '#6B6A66',
  primary: '#8B85FF',
  primaryPressed: '#7A73F5',
  primarySoft: '#26244A',
  onPrimary: '#0E0D1F',
  success: '#4ADE80',
  successSoft: '#163323',
  danger: '#F87171',
  dangerSoft: '#3A1B1B',
  warning: '#FBBF24',
  warningSoft: '#3A2D12',
  flame: '#FB923C',
  gold: '#FACC15',
  goldSoft: '#3A3212',
  a2: '#2DD4BF',
  b1: '#60A5FA',
  b2: '#C084FC',
  a2Soft: '#123331',
  b1Soft: '#172A47',
  b2Soft: '#2E1B45',
  overlay: 'rgba(0, 0, 0, 0.6)',
  shadow: '#000000',
  chartActive: '#7B73EE',
  chartPassive: '#D95926',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export type TypeVariant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyStrong' | 'small' | 'smallStrong' | 'caption' | 'label' | 'en';

export const type: Record<TypeVariant, TextStyle> = {
  display: { fontFamily: fonts.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  h1: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  h2: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  h3: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.6, textTransform: 'uppercase' },
  en: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 27 },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export function bandColor(p: Palette, band: string): { fg: string; soft: string } {
  if (band === 'A2') return { fg: p.a2, soft: p.a2Soft };
  if (band === 'B1') return { fg: p.b1, soft: p.b1Soft };
  return { fg: p.b2, soft: p.b2Soft };
}
