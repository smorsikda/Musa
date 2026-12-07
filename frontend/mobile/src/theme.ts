export type ThemeMode = 'light' | 'dark';
export type Palette = {
  mode: ThemeMode; ink: string; wine: string; berry: string; rose: string;
  blush: string; pale: string; paper: string; muted: string; line: string;
  accent: string; danger: string;
  playerBackground: string; playerText: string; playerMuted: string; playerAccent: string;
  playerTrack: string; playerSurface: string; playerScrim: string; playerPanel: string;
};

const playerColors = {
  playerBackground: '#270F18',
  playerText: '#F0DDE0',
  playerMuted: '#D0A0AA',
  playerAccent: '#D0A0AA',
  playerTrack: 'rgba(240,221,224,.30)',
  playerSurface: '#49202D',
  playerScrim: 'rgba(39,15,24,.70)',
  playerPanel: 'rgba(113,55,71,.48)',
};

export const palette = (mode: ThemeMode): Palette => ({
  ...(mode === 'dark'
    ? {
        mode, ink: '#F0DDE0', wine: '#49202D', berry: '#D0A0AA', rose: '#A05F70',
        blush: '#D0A0AA', pale: '#270F18', paper: '#351820', muted: '#D0A0AA',
        line: '#713747', accent: '#D0A0AA', danger: '#D0A0AA',
      }
    : {
        mode, ink: '#270F18', wine: '#49202D', berry: '#713747', rose: '#A05F70',
        blush: '#D0A0AA', pale: '#F0DDE0', paper: '#FDF8F8', muted: '#896C73',
        line: '#E5C9CE', accent: '#713747', danger: '#9B3048',
      }),
  ...playerColors,
});

export const c = palette('light');
