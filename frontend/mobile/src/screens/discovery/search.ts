import type { Song } from '../../songs';

type Groupable = Pick<Song, 'id' | 'artist' | 'album'>;

export function groupResults<T extends Groupable>(songs: readonly T[], query: string) {
  if (!query.trim()) return { state: 'browse', songs: [] as T[], artists: [] as T[], albums: [] as T[] } as const;
  const artists = new Map<string, T>();
  const albums = new Map<string, T>();
  for (const song of songs) {
    if (!artists.has(song.artist)) artists.set(song.artist, song);
    const key = JSON.stringify([song.artist, song.album]);
    if (!albums.has(key)) albums.set(key, song);
  }
  return { state: songs.length ? 'results' : 'empty', songs: [...songs], artists: [...artists.values()], albums: [...albums.values()] } as const;
}
