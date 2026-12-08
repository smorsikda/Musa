import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { Song } from './songs';
import { GENRES_KEY, THEME_KEY, TOKEN_KEY, fetchSongs, playable, request } from './api';
import type { ApiSong, AuthInput, Playlist, PlaylistDetail, SocialProvider, ThemeMode, User, Verification } from './api';

const NO_STREAM = 'Esta pista no tiene una transmisión disponible en Musa.';
const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export function useMusa() {
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verification, setVerification] = useState<Verification | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [openPlaylistDetail, setOpenPlaylistDetail] = useState<PlaylistDetail | null>(null);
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

  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined); }, []);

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
      .then(result => { if (alive) setFavoriteSongs(playable(result.songs)); })
      .catch(error => { if (alive) setNotice(message(error, 'No se pudieron cargar tus favoritos.')); });
    request<{ playlists: Playlist[] }>('/api/me/playlists', token)
      .then(result => { if (alive) setPlaylists(result.playlists); })
      .catch(error => { if (alive) setNotice(message(error, 'No se pudieron cargar tus playlists.')); });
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

  const authRequest = useCallback(async (path: string, body: object, fallback: string) => {
    setAuthBusy(true); setAuthError('');
    try {
      return await request<{ token?: string; user?: User } & Partial<Verification> & { verificationRequired?: boolean; message?: string }>(path, null, { method: 'POST', body: JSON.stringify(body) });
    } catch (error) {
      setAuthError(message(error, fallback));
      return null;
    } finally { setAuthBusy(false); }
  }, []);

  const acceptSession = useCallback(async (result: { token?: string; user?: User } | null) => {
    if (!result?.token || !result.user) return false;
    await AsyncStorage.multiSet([[TOKEN_KEY, result.token], [THEME_KEY, result.user.themeMode]]);
    setVerification(null);
    setToken(result.token); setUser(result.user); setThemeMode(result.user.themeMode);
    return true;
  }, []);

  const authenticate = useCallback(async (mode: 'login' | 'register', input: AuthInput) => {
    if (mode === 'login') return acceptSession(await authRequest('/api/auth/login', input, 'No se pudo iniciar sesión.'));
    const result = await authRequest('/api/auth/register', input, 'No se pudo crear la cuenta.');
    if (!result) return false;
    if (!result.verificationRequired || !result.email) return acceptSession(result);
    setVerification({ email: result.email, verificationCode: result.verificationCode, deliveryPending: result.deliveryPending });
    if (result.message) setAuthError(result.message);
    return false;
  }, [authRequest, acceptSession]);

  const verifyEmail = useCallback(async (code: string) => {
    if (!verification) return false;
    return acceptSession(await authRequest('/api/auth/verify-email', { email: verification.email, code }, 'No se pudo verificar el correo.'));
  }, [verification, authRequest, acceptSession]);

  const resendVerification = useCallback(async () => {
    if (!verification) return;
    const result = await authRequest('/api/auth/resend-verification', { email: verification.email }, 'No se pudo reenviar el código.');
    if (result?.verificationRequired) setVerification({ email: verification.email, verificationCode: result.verificationCode, deliveryPending: result.deliveryPending });
    if (result?.message) setAuthError(result.message);
  }, [verification, authRequest]);

  const cancelVerification = useCallback(() => { setVerification(null); setAuthError(''); }, []);

  const authenticateSocial = useCallback(async (provider: SocialProvider, credential: string) =>
    acceptSession(await authRequest('/api/auth/social', { provider, credential }, 'No se pudo validar la cuenta social.')), [authRequest, acceptSession]);

  const logout = useCallback(async () => {
    if (token) { try { await request('/api/auth/logout', token, { method: 'POST' }); } catch { /* The local session is cleared either way. */ } }
    await AsyncStorage.multiRemove([TOKEN_KEY, THEME_KEY]);
    player.pause();
    history.current = [];
    setToken(null); setUser(null); setThemeMode('light'); setActive(null); setQueue([]);
    setFavoriteSongs([]); setCatalogue([]); setResults([]); setQuery(''); setAuthError('');
    setPlaylists([]); setOpenPlaylistDetail(null);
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

  const playlistPath = (id: string) => '/api/me/playlists/' + encodeURIComponent(id);

  const createPlaylist = useCallback(async (name: string) => {
    if (!token || !name.trim()) return null;
    try {
      const result = await request<{ playlist: Playlist }>('/api/me/playlists', token, { method: 'POST', body: JSON.stringify({ name: name.trim() }) });
      setPlaylists(old => [result.playlist, ...old]);
      return result.playlist;
    } catch (error) { setNotice(message(error, 'No se pudo crear la playlist.')); return null; }
  }, [token]);

  const openPlaylist = useCallback(async (id: string) => {
    if (!token) return;
    setOpenPlaylistDetail(null);
    try {
      const result = await request<{ playlist: Playlist; songs: ApiSong[] }>(playlistPath(id), token);
      const summary = playlists.find(item => item.id === id);
      setOpenPlaylistDetail({ playlist: { ...result.playlist, artworkUrl: summary?.artworkUrl }, songs: playable(result.songs) });
    } catch (error) { setNotice(message(error, 'No se pudo abrir la playlist.')); }
  }, [token, playlists]);

  const deletePlaylist = useCallback(async (id: string) => {
    if (!token) return false;
    try {
      await request(playlistPath(id), token, { method: 'DELETE' });
      setPlaylists(old => old.filter(item => item.id !== id));
      setOpenPlaylistDetail(current => current?.playlist.id === id ? null : current);
      return true;
    } catch (error) { setNotice(message(error, 'No se pudo eliminar la playlist.')); return false; }
  }, [token]);

  const addToPlaylist = useCallback(async (playlistId: string, song: Song) => {
    if (!token) return;
    try {
      const result = await request<{ added: boolean }>(playlistPath(playlistId) + '/tracks', token, { method: 'POST', body: JSON.stringify({ songId: song.id }) });
      const name = playlists.find(item => item.id === playlistId)?.name || 'la playlist';
      if (!result.added) { setNotice('Esta canción ya está en ' + name + '.'); return; }
      setPlaylists(old => old.map(item => item.id === playlistId ? { ...item, trackCount: item.trackCount + 1, artworkUrl: item.artworkUrl || song.artworkUrl } : item));
      setOpenPlaylistDetail(current => current?.playlist.id === playlistId
        ? { playlist: { ...current.playlist, trackCount: current.songs.length + 1, artworkUrl: current.playlist.artworkUrl || song.artworkUrl }, songs: [...current.songs, song] }
        : current);
      setNotice('Agregada a ' + name + '.');
    } catch (error) { setNotice(message(error, 'No se pudo agregar la canción.')); }
  }, [token, playlists]);

  const removeFromPlaylist = useCallback(async (playlistId: string, songId: string) => {
    if (!token) return;
    try {
      await request(playlistPath(playlistId) + '/tracks/' + encodeURIComponent(songId), token, { method: 'DELETE' });
      setOpenPlaylistDetail(current => {
        if (current?.playlist.id !== playlistId) return current;
        const songs = current.songs.filter(song => song.id !== songId);
        return { playlist: { ...current.playlist, trackCount: songs.length, artworkUrl: songs[0]?.artworkUrl || null }, songs };
      });
      setPlaylists(old => old.map(item => item.id === playlistId ? { ...item, trackCount: Math.max(0, item.trackCount - 1) } : item));
    } catch (error) { setNotice(message(error, 'No se pudo quitar la canción.')); }
  }, [token]);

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
    verification, verifyEmail, resendVerification, cancelVerification, authenticateSocial,
    playlists, playlist: openPlaylistDetail, createPlaylist, openPlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist,
    notice, setNotice, genres, toggleGenre, catalogue, catalogueError, forYou: recommended.length ? recommended : catalogue,
    query, setQuery, results, searching, findSongs, favoriteSongs, like,
    active, queue, setQueue, playing: status.playing, buffering: status.isBuffering, position: status.currentTime, duration: status.duration,
    play, toggle, next, previous, seek, volume, setVolume, shuffle, setShuffle, repeat, setRepeat,
  };
}
