import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, SafeAreaView, StatusBar, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { Song } from './src/songs';
import { AuthInput, AuthScreen, Favorites, Home, Profile, Search } from './src/screens/MainScreens';
import type { ThemeMode } from './src/theme';
import { palette } from './src/theme';
import { Cover } from './src/components/SongRow';
import { NowPlayingScreen } from './src/screens/NowPlayingScreen';

const TOKEN_KEY = 'musa.auth.token';
const THEME_KEY = 'musa.theme.mode';
type User = { id: string; displayName: string; username: string; email: string; themeMode: ThemeMode };
type ApiSong = Omit<Song, 'color' | 'sign'> & { artworkUrl?: string | null };
type Tab = 'Inicio' | 'Buscar' | 'Favoritos' | 'Perfil';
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
const API_URL = getApiUrl();

async function request<T>(path: string, token?: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...init.headers },
    });
  } catch {
    throw new Error('No hay conexión con Musa. Revisa que Docker y la API estén iniciados y que el teléfono comparta la red Wi-Fi.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
  return data as T;
}

function normalize(raw: ApiSong, index: number): Song {
  return { ...raw, color: swatches[index % swatches.length], sign: raw.title?.slice(0, 1).toUpperCase() || 'M' };
}

export default function App() {
  const [tab, setTab] = useState<Tab>('Inicio');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [catalogue, setCatalogue] = useState<Song[]>([]);
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [favoriteSongs, setFavoriteSongs] = useState<Song[]>([]);
  const [active, setActive] = useState<Song | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playbackNotice, setPlaybackNotice] = useState('');
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);
  const c = useMemo(() => palette(themeMode), [themeMode]);

  useEffect(() => {
    if (playerStatus.didJustFinish && repeat && active?.previewUrl) {
      player.seekTo(0).then(() => player.play());
    }
  }, [playerStatus.didJustFinish, repeat, active, player]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_KEY);
        if (savedTheme === 'light' || savedTheme === 'dark') setThemeMode(savedTheme);
        const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
        if (savedToken) {
          const result = await request<{ user: User }>('/api/auth/me', savedToken);
          if (!alive) return;
          setToken(savedToken); setUser(result.user); setThemeMode(result.user.themeMode);
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const loadSongs = useCallback(async (term: string) => {
    if (!token) return;
    const path = '/api/songs' + (term.trim() ? '?q=' + encodeURIComponent(term.trim()) : '');
    const result = await request<{ songs: ApiSong[] }>(path, token);
    return result.songs.map(normalize);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    loadSongs('').then(value => { if (alive && value) setCatalogue(value); }).catch(error => {
      if (alive) Alert.alert('No se pudo cargar Musa', error.message);
    });
    request<{ songs: ApiSong[] }>('/api/me/favorites', token).then(result => {
      if (alive) setFavoriteSongs(result.songs.map(normalize));
    }).catch(error => { if (alive) Alert.alert('Favoritos', error.message); });
    return () => { alive = false; };
  }, [token, loadSongs]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    const timer = setTimeout(() => {
      loadSongs(query).then(value => { if (alive && value) setSearchResults(value); }).catch(error => {
        if (alive) setSearchResults([]);
      });
    }, query.trim() ? 350 : 0);
    return () => { alive = false; clearTimeout(timer); };
  }, [token, query, loadSongs]);

  async function authenticate(input: AuthInput) {
    setBusy(true); setAuthError('');
    try {
      const path = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const result = await request<{ token: string; user: User }>(path, undefined, { method: 'POST', body: JSON.stringify(input) });
      await AsyncStorage.setItem(TOKEN_KEY, result.token);
      await AsyncStorage.setItem(THEME_KEY, result.user.themeMode);
      setToken(result.token); setUser(result.user); setThemeMode(result.user.themeMode); setTab('Inicio');
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.'); }
    finally { setBusy(false); }
  }

  async function like(song: Song) {
    if (!token) return;
    const exists = favoriteSongs.some(item => item.id === song.id);
    setFavoriteSongs(old => exists ? old.filter(item => item.id !== song.id) : [song, ...old]);
    try {
      await request('/api/me/favorites/' + encodeURIComponent(song.id), token, { method: exists ? 'DELETE' : 'POST' });
    } catch (error) {
      setFavoriteSongs(old => exists ? [song, ...old] : old.filter(item => item.id !== song.id));
      Alert.alert('No se guardó el cambio', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    }
  }

  function play(song: Song) {
    setActive(song);
    setPlayerOpen(true);
    setPlaybackNotice('');
    if (active?.id === song.id && playerStatus.playing) { player.pause(); return; }
    if (active?.id === song.id && song.previewUrl) { player.play(); return; }
    if (!song.previewUrl) {
      player.pause();
      setPlaybackNotice('El proveedor no ofrece un avance para esta canción. Puedes abrirla en Apple Music.');
      return;
    }
    player.replace(song.previewUrl);
    player.play();
  }

  const queueTracks = tab === 'Favoritos' ? favoriteSongs : (query.trim() ? searchResults : catalogue);
  function playNext() {
    if (!active || !queueTracks.length) return;
    const currentIndex = queueTracks.findIndex(song => song.id === active.id);
    let nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % queueTracks.length;
    if (shuffle && queueTracks.length > 1) {
      const choices = queueTracks.map((_, i) => i).filter(i => i !== currentIndex);
      nextIndex = choices[Math.floor(Math.random() * choices.length)];
    }
    play(queueTracks[nextIndex]);
  }
  function playPrevious() {
    if (!active || !queueTracks.length) return;
    if (playerStatus.currentTime > 3) { player.seekTo(0); return; }
    const currentIndex = queueTracks.findIndex(song => song.id === active.id);
    const previousIndex = currentIndex < 0 ? 0 : (currentIndex - 1 + queueTracks.length) % queueTracks.length;
    play(queueTracks[previousIndex]);
  }

  async function changeTheme(next: ThemeMode) {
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
      Alert.alert('No se guardó el tema', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    }
  }

  async function logout() {
    if (token) { try { await request('/api/auth/logout', token, { method: 'POST' }); } catch { /* The local session is cleared either way. */ } }
    await AsyncStorage.multiRemove([TOKEN_KEY, THEME_KEY]);
    player.pause(); setToken(null); setUser(null); setThemeMode('dark'); setActive(null); setFavoriteSongs([]); setCatalogue([]); setSearchResults([]); setQuery('');
  }

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: c.pale, alignItems: 'center', justifyContent: 'center' }}><StatusBar barStyle="light-content" /><ActivityIndicator color={c.blush} size="large" /></SafeAreaView>;
  if (!user || !token) return <SafeAreaView style={{ flex: 1, backgroundColor: c.pale }}><StatusBar barStyle="light-content" /><AuthScreen colors={c} mode={authMode} setMode={value => { setAuthMode(value); setAuthError(''); }} onSubmit={authenticate} busy={busy} error={authError} /></SafeAreaView>;

  if (playerOpen && active) return <SafeAreaView style={{ flex: 1, backgroundColor: '#270F18' }}>
    <StatusBar barStyle="light-content" />
    <NowPlayingScreen song={active} queue={queueTracks} colors={c} status={playerStatus} liked={favoriteSongs.some(song => song.id === active.id)} notice={playbackNotice}
      onClose={() => setPlayerOpen(false)} onToggle={() => {
        if (playerStatus.playing) player.pause();
        else if (active.previewUrl) { setPlaybackNotice(''); player.play(); }
        else setPlaybackNotice('El proveedor no ofrece un avance para esta canción. Puedes abrirla en Apple Music.');
      }} onSeek={value => { if (playerStatus.duration > 0) player.seekTo(value); }} onNext={playNext} onPrevious={playPrevious}
      onLike={() => like(active)} onSelect={play} shuffle={shuffle} repeat={repeat} onShuffle={() => setShuffle(value => !value)} onRepeat={() => setRepeat(value => !value)} />
  </SafeAreaView>;

  const favorites = favoriteSongs.map(song => song.id);
  const visibleSongs = query.trim() ? searchResults : catalogue;
  const props = { colors: c, songs: visibleSongs, favorites, favoriteSongs, query, setQuery, active, playing: playerStatus.playing,
    play, like, goSearch: () => { setTab('Buscar'); setQuery(''); }, goProfile: () => setTab('Perfil'),
    user, themeMode, onTheme: changeTheme, onLogout: logout };
  const page = tab === 'Inicio' ? <Home {...props} /> : tab === 'Buscar' ? <Search {...props} /> : tab === 'Favoritos' ? <Favorites {...props} /> : <Profile {...props} />;
  const nav: Tab[] = ['Inicio', 'Buscar', 'Favoritos', 'Perfil'];
  const labels = ['Inicio', 'Buscar', 'Me gusta', 'Perfil'];
  const icons = ['⌂', '⌕', '♡', '○'];
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.pale }}>
    <StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} />
    <View style={{ flex: 1 }}>{page}</View>
    {active && <View style={{ marginHorizontal: 12, marginBottom: 7, padding: 9, borderRadius: 13, backgroundColor: c.wine, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => setPlayerOpen(true)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Cover song={active} size={42} colors={c} />
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: c.pale, fontSize: 12, fontWeight: '700' }}>{active.title}</Text><Text numberOfLines={1} style={{ color: c.blush, fontSize: 10, marginTop: 3 }}>{active.artist} · {playerStatus.playing ? 'Reproduciendo avance' : 'Pausado'}</Text></View></Pressable>
      <Pressable onPress={() => playerStatus.playing ? player.pause() : active.previewUrl ? player.play() : setPlaybackNotice('No hay avance disponible para esta canción.')} accessibilityLabel={playerStatus.playing ? 'Pausar' : 'Reproducir'} style={{ padding: 10 }}><Text style={{ color: c.pale, fontSize: 17 }}>{playerStatus.playing ? 'Ⅱ' : '▶'}</Text></Pressable>
    </View>}
    <View style={{ height: 64, backgroundColor: c.paper, borderTopWidth: 1, borderColor: c.line, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
      {nav.map((item, index) => <Pressable key={item} onPress={() => setTab(item)} style={{ width: '25%', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Text style={{ color: tab === item ? c.berry : c.muted, fontSize: 21, lineHeight: 25 }}>{icons[index]}</Text>
        <Text style={{ color: tab === item ? c.berry : c.muted, fontSize: 9, fontWeight: tab === item ? '800' : '600', marginTop: 2 }}>{labels[index]}</Text>
      </Pressable>)}
    </View>
  </SafeAreaView>;
}
