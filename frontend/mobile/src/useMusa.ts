import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { Song } from './songs';
import { GENRES_KEY, THEME_KEY, TOKEN_KEY, fetchSongs, normalize, request } from './api';
import type { ApiSong, AuthInput, ThemeMode, User } from './api';

const NO_STREAM = 'Esta pista no tiene una transmisión disponible en Musa.';
const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export function useMusa() {
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [notice, setNotice] = useState('');
  const [genres, setGenres] = useState<string[]>([]);
  const [catalogue, setCatalogue] = useState<Song[]>([]);
  const [recommended, setRecommended] = useState<Song[]>([]);
  const [catalogueError, setCatalogueError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Song[]>([]);
  const [searching, setSearching] = useState(false);
  const [favoriteSongs, setFavoriteSongs] = useState<Song[]>([]);
  const [active, setActive] = useState<Song | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolumeState] = useState(0.75);
  const history = useRef<Song[]>([]);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [savedTheme, savedGenres, savedToken] = await Promise.all([
          AsyncStorage.getItem(THEME_KEY), AsyncStorage.getItem(GENRES_KEY), AsyncStorage.getItem(TOKEN_KEY),
        ]);
        if (!alive) return;
        if (savedTheme === 'light' || savedTheme === 'dark') setThemeMode(savedTheme);
        if (savedGenres) setGenres(JSON.parse(savedGenres));
        if (savedToken) {
          const result = await request<{ user: User }>('/api/auth/me', savedToken);
          if (!alive) return;
          setToken(savedToken); setUser(result.user); setThemeMode(result.user.themeMode);
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
      } finally { if (alive) setBooting(false); }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    setCatalogueError('');
    fetchSongs(token, '').then(value => { if (alive) setCatalogue(value); })
      .catch(error => { if (alive) setCatalogueError(message(error, 'No se pudo cargar el catálogo.')); });
    request<{ songs: ApiSong[] }>('/api/me/favorites', token)
      .then(result => { if (alive) setFavoriteSongs(result.songs.map(normalize)); })
      .catch(error => { if (alive) setNotice(message(error, 'No se pudieron cargar tus favoritos.')); });
    return () => { alive = false; };
  }, [token]);

  useEffect(() => {
    if (!token || !genres.length) { setRecommended([]); return; }
    let alive = true;
    fetchSongs(token, genres[0]).then(value => { if (alive) setRecommended(value); }).catch(() => { if (alive) setRecommended([]); });
    return () => { alive = false; };
  }, [token, genres]);

  useEffect(() => {
    if (!token || !query.trim()) { setResults([]); setSearching(false); return; }
    let alive = true;
    setSearching(true);
    const timer = setTimeout(() => {
      fetchSongs(token, query)
        .then(value => { if (alive) setResults(value); })
        .catch(error => { if (alive) { setResults([]); setNotice(message(error, 'No se pudo buscar.')); } })
        .finally(() => { if (alive) setSearching(false); });
    }, 350);
    return () => { alive = false; clearTimeout(timer); };
  }, [token, query]);

  const authenticate = useCallback(async (mode: 'login' | 'register', input: AuthInput) => {
    setAuthBusy(true); setAuthError('');
    try {
      const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const result = await request<{ token: string; user: User }>(path, null, { method: 'POST', body: JSON.stringify(input) });
      await AsyncStorage.multiSet([[TOKEN_KEY, result.token], [THEME_KEY, result.user.themeMode]]);
      setToken(result.token); setUser(result.user); setThemeMode(result.user.themeMode);
      return true;
    } catch (error) {
      setAuthError(message(error, 'No se pudo iniciar sesión.'));
      return false;
    } finally { setAuthBusy(false); }
  }, []);

  const logout = useCallback(async () => {
    if (token) { try { await request('/api/auth/logout', token, { method: 'POST' }); } catch { /* The local session is cleared either way. */ } }
    await AsyncStorage.multiRemove([TOKEN_KEY, THEME_KEY]);
    player.pause();
    history.current = [];
    setToken(null); setUser(null); setThemeMode('light'); setActive(null); setQueue([]);
    setFavoriteSongs([]); setCatalogue([]); setResults([]); setQuery(''); setAuthError('');
  }, [token, player]);

  const changeTheme = useCallback(async (next: ThemeMode) => {
    const previous = themeMode;
    setThemeMode(next);
    await AsyncStorage.setItem(THEME_KEY, next);
    if (!token) return;
    try {
      const result = await request<{ user: User }>('/api/me/theme', token, { method: 'PATCH', body: JSON.stringify({ themeMode: next }) });
      setUser(result.user);
    } catch (error) {
      setThemeMode(previous);
      await AsyncStorage.setItem(THEME_KEY, previous);
      setNotice(message(error, 'No se guardó el tema.'));
    }
  }, [themeMode, token]);

  const toggleGenre = useCallback((name: string) => {
    setGenres(old => old.includes(name) ? old.filter(value => value !== name) : [...old, name]);
  }, []);

  useEffect(() => {
    if (!booting) AsyncStorage.setItem(GENRES_KEY, JSON.stringify(genres)).catch(() => undefined);
  }, [booting, genres]);

  const like = useCallback(async (song: Song) => {
    if (!token) return;
    const exists = favoriteSongs.some(item => item.id === song.id);
    setFavoriteSongs(old => exists ? old.filter(item => item.id !== song.id) : [song, ...old]);
    try {
      await request('/api/me/favorites/' + encodeURIComponent(song.id), token, { method: exists ? 'DELETE' : 'POST' });
    } catch (error) {
      setFavoriteSongs(old => exists ? [song, ...old] : old.filter(item => item.id !== song.id));
      setNotice(message(error, 'No se guardó el cambio.'));
    }
  }, [token, favoriteSongs]);

  const findSongs = useCallback((term: string) => token ? fetchSongs(token, term) : Promise.resolve([] as Song[]), [token]);

  const load = useCallback((song: Song, upcoming: Song[]) => {
    setActive(song); setQueue(upcoming); setNotice('');
    if (!song.streamUrl) { player.pause(); setNotice(NO_STREAM); return; }
    player.replace(song.streamUrl);
    player.play();
  }, [player]);

  const toggle = useCallback(() => {
    if (!active) return;
    if (status.playing) player.pause();
    else if (active.streamUrl) { setNotice(''); player.play(); }
    else setNotice(NO_STREAM);
  }, [active, status.playing, player]);

  const play = useCallback((song: Song, context: Song[] = []) => {
    if (active?.id === song.id) { toggle(); return; }
    if (active) history.current.push(active);
    const index = context.findIndex(item => item.id === song.id);
    load(song, index < 0 ? [] : [...context.slice(index + 1), ...context.slice(0, index)]);
  }, [active, toggle, load]);

  const next = useCallback(() => {
    if (!active) return;
    if (!queue.length) { player.pause(); player.seekTo(0); return; }
    const pick = shuffle ? Math.floor(Math.random() * queue.length) : 0;
    history.current.push(active);
    load(queue[pick], queue.filter((_, i) => i !== pick));
  }, [active, queue, shuffle, player, load]);

  const previous = useCallback(() => {
    if (!active) return;
    const before = history.current.pop();
    if (status.currentTime > 3 || !before) { if (before) history.current.push(before); player.seekTo(0); return; }
    load(before, [active, ...queue]);
  }, [active, queue, status.currentTime, player, load]);

  const setVolume = useCallback((value: number) => { setVolumeState(value); player.volume = value; }, [player]);

  const seek = useCallback((seconds: number) => { if (status.duration > 0) player.seekTo(Math.max(0, Math.min(seconds, status.duration))); }, [status.duration, player]);

  const finished = status.didJustFinish;
  useEffect(() => {
    if (!finished) return;
    if (repeat) { player.seekTo(0).then(() => player.play()); return; }
    next();
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  return {
    booting, token, user, themeMode, authBusy, authError, authenticate, logout, changeTheme,
    notice, setNotice, genres, toggleGenre, catalogue, catalogueError, forYou: recommended.length ? recommended : catalogue,
    query, setQuery, results, searching, findSongs, favoriteSongs, like,
    active, queue, setQueue, playing: status.playing, buffering: status.isBuffering, position: status.currentTime, duration: status.duration,
    play, toggle, next, previous, seek, volume, setVolume, shuffle, setShuffle, repeat, setRepeat,
  };
}
