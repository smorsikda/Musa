import type { Song } from '../songs';

const pages = [
  'home', 'search', 'album', 'artist', 'favorites', 'library', 'playlist', 'profile',
  'settings', 'login', 'signup', 'onboarding', 'now-playing', 'queue',
] as const;

export type Page = typeof pages[number];
export type Route = { page: Page; id: string };
export type Mood = 'Todo' | 'Calma' | 'Enfoque' | 'Noche' | 'Energía';

export const moods: Mood[] = ['Todo', 'Calma', 'Enfoque', 'Noche', 'Energía'];
export const moodTerms: Record<Exclude<Mood, 'Todo'>, string> = { Calma: 'chill', Enfoque: 'focus', Noche: 'night', Energía: 'energy' };
export const genres = ['Pop', 'Indie', 'Rock', 'Jazz', 'Electrónica', 'Folk', 'R&B', 'Clásica', 'Hip hop', 'Latina', 'Ambient', 'Soul'];

export function routeHref(page: Page, id = '') {
  return `#/${page}${id ? `/${encodeURIComponent(id)}` : ''}`;
}

export function parseRoute(hash: string): Route {
  const [, page, id = ''] = hash.split('/');
  if (!pages.includes(page as Page)) return { page: 'home', id: '' };
  try {
    return { page: page as Page, id: decodeURIComponent(id) };
  } catch {
    return { page: page as Page, id: '' };
  }
}

export const albumId = (song: Pick<Song, 'artist' | 'album'>) => `${song.artist}\u0001${song.album}`;

export function parseAlbumId(id: string) {
  const [artist = '', album = ''] = id.split('\u0001');
  return { artist, album };
}

export function distinctBy<T>(items: readonly T[], key: (item: T) => string) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const id = key(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function toggleValue<T>(values: readonly T[], item: T): T[] {
  return values.includes(item) ? values.filter((value) => value !== item) : [...values, item];
}
