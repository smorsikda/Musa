import { c } from './theme';
export type Song = {
  id: string; title: string; artist: string; album: string; color: string; sign: string;
  artworkUrl?: string | null; previewUrl?: string | null; trackUrl?: string | null;
};
export const songs: Song[] = [
  { id: 'luna', title: 'Luna de abril', artist: 'Nora Sol', album: 'Jardín nocturno', color: c.berry, sign: 'L' },
  { id: 'cafe', title: 'Café y sal', artist: 'Los Días', album: 'Pequeños mapas', color: c.rose, sign: 'C' },
  { id: 'bruma', title: 'Bruma', artist: 'Milo Mar', album: 'Casa abierta', color: c.wine, sign: 'B' },
  { id: 'flor', title: 'Una flor más', artist: 'Clara Luz', album: 'Lo que vuelve', color: c.blush, sign: 'F' },
  { id: 'sol', title: 'Cerca del sol', artist: 'Río lento', album: 'Kilómetros', color: c.berry, sign: 'S' },
];
