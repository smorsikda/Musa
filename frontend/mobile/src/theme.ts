export type ThemeMode = 'light' | 'dark';
export type Palette = {
  mode: ThemeMode; ink: string; wine: string; berry: string; rose: string;
  blush: string; pale: string; paper: string; muted: string; line: string;
  accent: string; danger: string;
};

export const palette = (mode: ThemeMode): Palette => mode === 'dark'
  ? { mode, ink: '#F0DDE0', wine: '#A05F70', berry: '#D0A0AA', rose: '#A05F70', blush: '#713747', pale: '#270F18', paper: '#49202D', muted: '#D0A0AA', line: '#713747', accent: '#D0A0AA', danger: '#F0DDE0' }
  : { mode, ink: '#270F18', wine: '#49202D', berry: '#713747', rose: '#A05F70', blush: '#D0A0AA', pale: '#F0DDE0', paper: '#FDF8F8', muted: '#896C73', line: '#E5C9CE', accent: '#713747', danger: '#9B3048' };

export const c = palette('light');
