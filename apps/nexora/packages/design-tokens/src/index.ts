export const lightColors = {
  background: '#F7F8FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F3F5',
  border: '#E4E7EB',
  borderStrong: '#CDD3DA',
  text: '#15191F',
  textSecondary: '#46505C',
  textMuted: '#68727F',
  blue: '#2563EB',
  blueStrong: '#1D4ED8',
  blueSoft: '#EEF4FF',
  yesBg: '#EEF4FF',
  yesBorder: '#D7E4FD',
  no: '#B9435E',
  noBg: '#FFF1F4',
  noBorder: '#F4D8DE',
  success: '#187A57',
  successBg: '#EAF6F0',
  warning: '#9A6300',
  warningBg: '#FFF6E3',
  overlay: 'rgba(17, 24, 39, 0.42)',
} as const;

export type AppColors = { [K in keyof typeof lightColors]: string };

export const darkColors: AppColors = {
  background: '#0E1116',
  surface: '#14181E',
  surfaceElevated: '#191E25',
  surfaceMuted: '#1D222A',
  border: '#282E37',
  borderStrong: '#3A424E',
  text: '#F5F7FA',
  textSecondary: '#BBC3CE',
  textMuted: '#818B98',
  blue: '#6D99FF',
  blueStrong: '#8BAEFF',
  blueSoft: '#17233A',
  yesBg: '#15243A',
  yesBorder: '#28476F',
  no: '#F08398',
  noBg: '#311D23',
  noBorder: '#59323C',
  success: '#60CAA0',
  successBg: '#153229',
  warning: '#E8B65F',
  warningBg: '#302711',
  overlay: 'rgba(0, 0, 0, 0.64)',
};

export const colors = lightColors;
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 40 } as const;
export const radius = { xs: 4, sm: 6, md: 8, lg: 12, xl: 16, modal: 18, pill: 999 } as const;
export const fontSize = { meta: 11, label: 12, body: 14, bodyStrong: 15, section: 16, title: 22, xxl: 26, probability: 40 } as const;
export const fontWeight = { regular: '500', medium: '600', semibold: '700', bold: '800', black: '900' } as const;
export const motion = { fast: 120, normal: 180, slow: 260 } as const;
export const interactionOpacity = { pressed: 0.72, disabled: 0.48 } as const;
