import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { Song } from './src/songs';
import { AuthInput, AuthScreen, Favorites, Home, Profile, Search } from './src/screens/MainScreens';
import type { SocialProvider, VerificationState } from './src/screens/MainScreens';
import type { ThemeMode } from './src/theme';
import { palette } from './src/theme';
import { Cover } from './src/components/SongRow';
import { NowPlayingScreen } from './src/screens/NowPlayingScreen';
import { PlaylistsScreen } from './src/screens/PlaylistsScreen';
import type { Playlist, PlaylistDetail } from './src/screens/PlaylistsScreen';

const TOKEN_KEY = 'musa.auth.token';
const THEME_KEY = 'musa.theme.mode';
type User = { id: string; displayName: string; username: string; email: string; themeMode: ThemeMode };
type ApiSong = Omit<Song, 'color' | 'sign'> & { artworkUrl?: string | null };
type Tab = 'Inicio' | 'Buscar' | 'Favoritos' | 'Playlists' | 'Perfil';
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
  const streamUrl = raw.id.startsWith('audius-')
    ? API_URL + '/api/streams/' + encodeURIComponent(raw.id)
    : raw.streamUrl;
  return { ...raw, streamUrl, color: swatches[index % swatches.length], sign: raw.title?.slice(0, 1).toUpperCase() || 'M' };
}

export default function App() {
  const [tab, setTab] = useState<Tab>('Inicio');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [verification, setVerification] = useState<VerificationState>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [catalogue, setCatalogue] = useState<Song[]>([]);
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [favoriteSongs, setFavoriteSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<PlaylistDetail | null>(null);
  const [pendingSong, setPendingSong] = useState<Song | null>(null);
  const [playlistsBusy, setPlaylistsBusy] = useState(false);
  const [active, setActive] = useState<Song | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playbackNotice, setPlaybackNotice] = useState('');
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);
  const c = useMemo(() => palette(themeMode), [themeMode]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    if (playerStatus.didJustFinish && repeat && active?.streamUrl) {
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
    return result.songs.map(normalize).filter(song => Boolean(song.streamUrl));
  }, [token]);

  const loadPlaylists = useCallback(async () => {
    if (!token) return;
    setPlaylistsBusy(true);
    try {
      const result = await request<{ playlists: Playlist[] }>('/api/me/playlists', token);
      setPlaylists(result.playlists);
    } finally { setPlaylistsBusy(false); }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    loadSongs('').then(value => { if (alive && value) setCatalogue(value); }).catch(error => {
      if (alive) Alert.alert('No se pudo cargar Musa', error.message);
    });
    request<{ songs: ApiSong[] }>('/api/me/favorites', token).then(result => {
      if (alive) setFavoriteSongs(result.songs.map(normalize).filter(song => Boolean(song.streamUrl)));
    }).catch(error => { if (alive) Alert.alert('Favoritos', error.message); });
    loadPlaylists().catch(error => { if (alive) Alert.alert('Playlists', error.message); });
    return () => { alive = false; };
  }, [token, loadSongs, loadPlaylists]);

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

  async function acceptSession(result: { token: string; user: User }) {
    await AsyncStorage.setItem(TOKEN_KEY, result.token);
    await AsyncStorage.setItem(THEME_KEY, result.user.themeMode);
    setVerification(null);
    setToken(result.token); setUser(result.user); setThemeMode(result.user.themeMode); setTab('Inicio');
  }

  async function authenticate(input: AuthInput) {
    setBusy(true); setAuthError('');
    try {
      if (authMode === 'register') {
        const result = await request<{ verificationRequired: boolean; email: string; verificationCode?: string; deliveryPending?: boolean; message?: string }>('/api/auth/register', undefined, { method: 'POST', body: JSON.stringify(input) });
        if (!result.verificationRequired || !result.email) throw new Error('No se pudo iniciar la verificación de tu correo.');
        setVerification({ email: result.email, verificationCode: result.verificationCode, deliveryPending: result.deliveryPending });
        setAuthError(result.message || '');
        setAuthMode('login');
        return;
      }
      const result = await request<{ token: string; user: User }>('/api/auth/login', undefined, { method: 'POST', body: JSON.stringify(input) });
      await acceptSession(result);
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.'); }
    finally { setBusy(false); }
  }

  async function verifyEmail(email: string, code: string) {
    setBusy(true); setAuthError('');
    try {
      const result = await request<{ token: string; user: User }>('/api/auth/verify-email', undefined, { method: 'POST', body: JSON.stringify({ email, code }) });
      await acceptSession(result);
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'No se pudo verificar el correo.'); }
    finally { setBusy(false); }
  }

  async function resendVerification(email: string) {
    setBusy(true); setAuthError('');
    try {
      const result = await request<{ verificationRequired?: boolean; verificationCode?: string; deliveryPending?: boolean; message?: string }>('/api/auth/resend-verification', undefined, { method: 'POST', body: JSON.stringify({ email }) });
      if (result.verificationRequired) setVerification({ email, verificationCode: result.verificationCode, deliveryPending: result.deliveryPending });
      setAuthError(result.message || '');    } catch (error) { setAuthError(error instanceof Error ? error.message : 'No se pudo reenviar el código.'); }
    finally { setBusy(false); }
  }

  async function authenticateSocial(provider: SocialProvider, credential: string) {
    setBusy(true); setAuthError('');
    try {
      const result = await request<{ token: string; user: User }>('/api/auth/social', undefined, { method: 'POST', body: JSON.stringify({ provider, credential }) });
      await acceptSession(result);
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'No se pudo validar la cuenta social.'); }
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

  async function createPlaylist(name: string) {
    if (!token) return;
    const result = await request<{ playlist: Playlist }>('/api/me/playlists', token, {
      method: 'POST', body: JSON.stringify({ name }),
    });
    setPlaylists(old => [result.playlist, ...old]);
  }

  async function openPlaylist(id: string) {
    if (!token) return;
    setPlaylistsBusy(true);
    try {
      const result = await request<{ playlist: Playlist; songs: ApiSong[] }>('/api/me/playlists/' + encodeURIComponent(id), token);
      const summary = playlists.find(item => item.id === id);
      setSelectedPlaylist({ playlist: { ...result.playlist, artworkUrl: summary?.artworkUrl }, songs: result.songs.map(normalize).filter(song => Boolean(song.streamUrl)) });
    } catch (error) { Alert.alert('No se pudo abrir la playlist', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
    finally { setPlaylistsBusy(false); }
  }

  async function deletePlaylist(id: string) {
    if (!token) return;
    try {
      await request('/api/me/playlists/' + encodeURIComponent(id), token, { method: 'DELETE' });
      setPlaylists(old => old.filter(item => item.id !== id));
      setSelectedPlaylist(current => current?.playlist.id === id ? null : current);
    } catch (error) { Alert.alert('No se pudo eliminar la playlist', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
  }

  async function addSongToPlaylist(playlistId: string, song: Song) {
    if (!token) return false;
    try {
      const result = await request<{ ok: boolean; added: boolean }>('/api/me/playlists/' + encodeURIComponent(playlistId) + '/tracks', token, {
        method: 'POST', body: JSON.stringify({ songId: song.id }),
      });
      if (result.added) {
        setPlaylists(old => old.map(item => item.id === playlistId ? { ...item, trackCount: item.trackCount + 1, artworkUrl: item.artworkUrl || song.artworkUrl } : item));
        setSelectedPlaylist(current => current?.playlist.id === playlistId
          ? { playlist: { ...current.playlist, trackCount: current.songs.length + 1, artworkUrl: current.playlist.artworkUrl || song.artworkUrl }, songs: [...current.songs, song] }
          : current);
      } else Alert.alert('Ya está guardada', 'Esta canción ya forma parte de esa playlist.');
      return result.added;
    } catch (error) { Alert.alert('No se pudo agregar', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); return false; }
  }

  async function removeSongFromPlaylist(songId: string) {
    if (!token || !selectedPlaylist) return;
    const playlistId = selectedPlaylist.playlist.id;
    try {
      await request('/api/me/playlists/' + encodeURIComponent(playlistId) + '/tracks/' + encodeURIComponent(songId), token, { method: 'DELETE' });
      const remaining = selectedPlaylist.songs.filter(song => song.id !== songId);
      setSelectedPlaylist(current => current?.playlist.id === playlistId
        ? { ...current, playlist: { ...current.playlist, trackCount: remaining.length, artworkUrl: remaining[0]?.artworkUrl || null }, songs: remaining }
        : current);
      setPlaylists(old => old.map(item => item.id === playlistId ? { ...item, trackCount: remaining.length, artworkUrl: remaining[0]?.artworkUrl || null } : item));
    } catch (error) { Alert.alert('No se pudo quitar la canción', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
  }

  function choosePlaylistForSong(song: Song) {
    if (!playlists.length) {
      Alert.alert('Crea una playlist', 'Primero crea una playlist para guardar esta canción.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Crear playlist', onPress: () => setTab('Playlists') },
      ]);
      return;
    }
    setPendingSong(song);
  }

  function play(song: Song) {
    setActive(song);
    setPlayerOpen(true);
    setPlaybackNotice('');
    if (active?.id === song.id && playerStatus.playing) { player.pause(); return; }
    if (active?.id === song.id && song.streamUrl) { player.play(); return; }
    if (!song.streamUrl) {
      player.pause();
      setPlaybackNotice('Esta pista no tiene una transmisión disponible en Musa.');
      return;
    }
    player.replace(song.streamUrl);
    player.play();
  }

  const queueTracks = tab === 'Playlists' && selectedPlaylist ? selectedPlaylist.songs : tab === 'Favoritos' ? favoriteSongs : (query.trim() ? searchResults : catalogue);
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
    player.pause(); setToken(null); setUser(null); setVerification(null); setThemeMode('dark'); setActive(null); setFavoriteSongs([]); setPlaylists([]); setSelectedPlaylist(null); setPendingSong(null); setCatalogue([]); setSearchResults([]); setQuery('');
  }

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: c.pale, alignItems: 'center', justifyContent: 'center' }}><StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} /><ActivityIndicator color={c.blush} size="large" /></SafeAreaView>;
  if (!user || !token) return <SafeAreaView style={{ flex: 1, backgroundColor: c.pale }}><StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} /><AuthScreen colors={c} mode={authMode} setMode={value => { setAuthMode(value); setAuthError(''); setVerification(null); }} onSubmit={authenticate} onVerify={verifyEmail} onResend={resendVerification} onSocial={authenticateSocial} onCancelVerification={() => { setVerification(null); setAuthError(''); }} verification={verification} busy={busy} error={authError} /></SafeAreaView>;

  if (playerOpen && active) return <SafeAreaView style={{ flex: 1, backgroundColor: c.playerBackground }}>
    <StatusBar barStyle="light-content" />
    <NowPlayingScreen song={active} queue={queueTracks} colors={c} status={playerStatus} liked={favoriteSongs.some(song => song.id === active.id)} notice={playbackNotice}
      onClose={() => setPlayerOpen(false)} onToggle={() => {
        if (playerStatus.playing) player.pause();
        else if (active.streamUrl) { setPlaybackNotice(''); player.play(); }
        else setPlaybackNotice('Esta pista no tiene una transmisión disponible en Musa.');
      }} onSeek={value => { if (playerStatus.duration > 0) player.seekTo(value); }} onNext={playNext} onPrevious={playPrevious}
      onLike={() => like(active)} onSelect={play} shuffle={shuffle} repeat={repeat} onShuffle={() => setShuffle(value => !value)} onRepeat={() => setRepeat(value => !value)} />
  </SafeAreaView>;

  const favorites = favoriteSongs.map(song => song.id);
  const visibleSongs = query.trim() ? searchResults : catalogue;
  const props = { colors: c, songs: visibleSongs, favorites, favoriteSongs, query, setQuery, active, playing: playerStatus.playing,
    play, like, onAddToPlaylist: choosePlaylistForSong, goSearch: () => { setTab('Buscar'); setQuery(''); }, goProfile: () => setTab('Perfil'),
    user, themeMode, onTheme: changeTheme, onLogout: logout };
  const page = tab === 'Inicio' ? <Home {...props} /> : tab === 'Buscar' ? <Search {...props} /> : tab === 'Favoritos' ? <Favorites {...props} /> : tab === 'Playlists'
    ? <PlaylistsScreen colors={c} playlists={playlists} selectedPlaylist={selectedPlaylist} playlistsBusy={playlistsBusy} favorites={favorites} active={active} playing={playerStatus.playing}
      onPlay={play} onLike={like} onCreate={createPlaylist} onOpen={openPlaylist} onClosePlaylist={() => setSelectedPlaylist(null)}
      onDelete={deletePlaylist} onRemoveSong={removeSongFromPlaylist} onGoSearch={() => { setTab('Buscar'); setQuery(''); }} /> : <Profile {...props} />;
  const nav: Tab[] = ['Inicio', 'Buscar', 'Favoritos', 'Playlists', 'Perfil'];
  const labels = ['Inicio', 'Buscar', 'Me gusta', 'Playlists', 'Perfil'];
  const icons = ['⌂', '⌕', '♡', '♫', '○'];
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.pale }}>
    <StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} />
    <View style={{ flex: 1 }}>{page}</View>
    {active && <View style={{ width: '96%', maxWidth: 1160, alignSelf: 'center', marginBottom: 7, padding: 9, borderRadius: 13, backgroundColor: c.wine, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => setPlayerOpen(true)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Cover song={active} size={42} colors={c} />
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>{active.title}</Text><Text numberOfLines={1} style={{ color: c.blush, fontSize: 10, marginTop: 3 }}>{active.artist} · {playerStatus.playing ? 'Reproduciendo' : 'Pausado'}</Text></View></Pressable>
      <Pressable onPress={() => playerStatus.playing ? player.pause() : active.streamUrl ? player.play() : setPlaybackNotice('Esta pista no tiene una transmisión disponible en Musa.')} accessibilityLabel={playerStatus.playing ? 'Pausar' : 'Reproducir'} style={{ padding: 10 }}><Text style={{ color: c.ink, fontSize: 17 }}>{playerStatus.playing ? 'Ⅱ' : '▶'}</Text></Pressable>
    </View>}
    <Modal visible={Boolean(pendingSong)} transparent animationType="fade" onRequestClose={() => setPendingSong(null)}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.55)' }}>
        <Pressable onPress={() => setPendingSong(null)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} accessibilityLabel="Cerrar selector de playlist" />
        <View style={{ backgroundColor: c.paper, borderTopLeftRadius: 23, borderTopRightRadius: 23, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 28, maxHeight: '72%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <Text style={{ color: c.ink, fontSize: 18, fontWeight: '800' }}>Añadir a playlist</Text>
            <Pressable onPress={() => setPendingSong(null)} hitSlop={10}><Text style={{ color: c.muted, fontSize: 23 }}>×</Text></Pressable>
          </View>
          {pendingSong && <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12, marginBottom: 12 }}>{pendingSong.title} · {pendingSong.artist}</Text>}
          <ScrollView keyboardShouldPersistTaps="handled">
            {playlists.map(playlist => <Pressable key={playlist.id} onPress={async () => {
              if (pendingSong) await addSongToPlaylist(playlist.id, pendingSong);
              setPendingSong(null);
            }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderColor: c.line }}>
              <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: c.wine, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.ink, fontSize: 20 }}>♫</Text></View>
              <View style={{ flex: 1, marginLeft: 12 }}><Text numberOfLines={1} style={{ color: c.ink, fontSize: 13, fontWeight: '700' }}>{playlist.name}</Text><Text style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{playlist.trackCount} canciones</Text></View>
              <Text style={{ color: c.berry, fontSize: 20 }}>＋</Text>
            </Pressable>)}
          </ScrollView>
          <Pressable onPress={() => { setPendingSong(null); setTab('Playlists'); }} style={{ alignSelf: 'center', marginTop: 16, padding: 8 }}><Text style={{ color: c.berry, fontSize: 12, fontWeight: '800' }}>Crear nueva playlist</Text></Pressable>
        </View>
      </View>
    </Modal>
    <View style={{ width: '100%', maxWidth: 980, height: 64, alignSelf: 'center', backgroundColor: c.paper, borderTopWidth: 1, borderColor: c.line, borderTopLeftRadius: 16, borderTopRightRadius: 16, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
      {nav.map((item, index) => <Pressable key={item} onPress={() => setTab(item)} style={{ width: '20%', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Text style={{ color: tab === item ? c.berry : c.muted, fontSize: 21, lineHeight: 25 }}>{icons[index]}</Text>
        <Text style={{ color: tab === item ? c.berry : c.muted, fontSize: 9, fontWeight: tab === item ? '800' : '600', marginTop: 2 }}>{labels[index]}</Text>
      </Pressable>)}
    </View>
  </SafeAreaView>;
}
