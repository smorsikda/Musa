import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { Song } from './songs';

export const TOKEN_KEY = 'musa.auth.token';
export const THEME_KEY = 'musa.theme.mode';
export const GENRES_KEY = 'musa.genres';

export type ThemeMode = 'light' | 'dark';
export type User = { id: string; displayName: string; username: string; email: string; themeMode: ThemeMode };
export type ApiSong = Omit<Song, 'color' | 'sign'>;
export type AuthInput = { displayName?: string; username?: string; email: string; password: string };
export type SocialProvider = 'google' | 'facebook';
export type Verification = { email: string; verificationCode?: string; deliveryPending?: boolean };
export type Playlist = { id: string; name: string; description: string; trackCount: number; artworkUrl?: string | null };
export type PlaylistDetail = { playlist: Playlist; songs: Song[] };

const swatches = ['#713747', '#A05F70', '#49202D', '#713747', '#49202D'];

function getApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  if (Platform.OS === 'web') {
    const location = (globalThis as { location?: { protocol: string; hostname: string } }).location;
    return location ? location.protocol + '//' + location.hostname + ':4000' : 'http://localhost:4000';
  }
  const host = Constants.expoConfig?.hostUri?.split(':')[0] || 'localhost';
  return 'http://' + host + ':4000';
}
export const API_URL = getApiUrl();

export async function request<T>(path: string, token?: string | null, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...init.headers },
    });
  } catch {
    throw new Error('No hay conexión con Musa. Revisa que Docker y la API estén iniciados y que el dispositivo comparta la red.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data as T;
}

export function normalize(raw: ApiSong, index: number): Song {
  const streamUrl = raw.id.startsWith('audius-') ? API_URL + '/api/streams/' + encodeURIComponent(raw.id) : raw.streamUrl;
  return { ...raw, streamUrl, album: raw.album || 'Sencillo', color: swatches[index % swatches.length], sign: raw.title?.slice(0, 1).toUpperCase() || 'M' };
}

export const playable = (songs: ApiSong[]) => songs.map(normalize).filter(song => Boolean(song.streamUrl));

export const fetchSongs = async (token: string, term: string) => {
  const path = '/api/songs' + (term.trim() ? '?q=' + encodeURIComponent(term.trim()) : '');
  const result = await request<{ songs: ApiSong[] }>(path, token);
  return playable(result.songs);
};

export function formatTime(seconds: number) {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return Math.floor(safe / 60) + ':' + String(safe % 60).padStart(2, '0');
}
