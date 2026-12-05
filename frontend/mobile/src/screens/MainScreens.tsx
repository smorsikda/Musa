import React, { useState } from 'react';
import { Pressable, ScrollView, Share, Switch, Text, TextInput, View } from 'react-native';
import type { Song } from '../songs';
import type { Palette, ThemeMode } from '../theme';
import { Brand } from '../components/Brand';
import { SongRow } from '../components/SongRow';

export type AuthInput = { displayName?: string; username?: string; email: string; password: string };
type AuthProps = { colors: Palette; mode: 'login' | 'register'; setMode: (v: 'login' | 'register') => void; onSubmit: (v: AuthInput) => Promise<void>; busy: boolean; error: string };
export function AuthScreen({ colors: c, mode, setMode, onSubmit, busy, error }: AuthProps) {
  const [displayName, setDisplayName] = useState(''); const [username, setUsername] = useState('');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const register = mode === 'register';
  const field = { height: 54, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, color: c.ink, marginBottom: 12, fontSize: 15 } as const;
  return <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 36, backgroundColor: c.pale }} keyboardShouldPersistTaps="handled">
    <View style={{ marginBottom: 42 }}><Brand colors={c} /><View style={{ width: 42, height: 3, backgroundColor: c.rose, marginTop: 28, borderRadius: 3 }} />
      <Text style={{ color: c.ink, fontSize: 32, lineHeight: 38, fontWeight: '800', marginTop: 17 }}>{register ? 'Tu música empieza aquí.' : 'Vuelve a tu música.'}</Text>
      <Text style={{ color: c.muted, fontSize: 14, marginTop: 10, lineHeight: 21 }}>{register ? 'Crea tu cuenta y guarda lo que te mueve.' : 'Inicia sesión para seguir escuchando.'}</Text>
    </View>
    {register && <><TextInput value={displayName} onChangeText={setDisplayName} placeholder="Nombre" placeholderTextColor={c.muted} style={field} autoCapitalize="words" />
      <TextInput value={username} onChangeText={setUsername} placeholder="Nombre de usuario" placeholderTextColor={c.muted} style={field} autoCapitalize="none" /></>}
    <TextInput value={email} onChangeText={setEmail} placeholder="Correo electrónico" placeholderTextColor={c.muted} style={field} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
    <TextInput value={password} onChangeText={setPassword} placeholder="Contraseña (mínimo 8 caracteres)" placeholderTextColor={c.muted} style={field} secureTextEntry autoComplete={register ? 'new-password' : 'current-password'} />
    {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, marginBottom: 13, fontSize: 13 }}>{error}</Text>}
    <Pressable disabled={busy} onPress={() => onSubmit({ displayName, username, email, password })} style={{ height: 54, borderRadius: 15, backgroundColor: c.wine, alignItems: 'center', justifyContent: 'center', opacity: busy ? .65 : 1, marginTop: 4 }}>
      <Text style={{ color: c.pale, fontWeight: '800', fontSize: 15 }}>{busy ? 'Un momento…' : register ? 'Crear cuenta' : 'Iniciar sesión'}</Text>
    </Pressable>
    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 21 }}><Text style={{ color: c.muted, fontSize: 13 }}>{register ? '¿Ya tienes cuenta? ' : '¿Primera vez en Musa? '}</Text>
      <Pressable onPress={() => setMode(register ? 'login' : 'register')}><Text style={{ color: c.berry, fontSize: 13, fontWeight: '800' }}>{register ? 'Inicia sesión' : 'Regístrate'}</Text></Pressable></View>
  </ScrollView>;
}

type User = { displayName: string; username: string; email: string; themeMode: ThemeMode };
type Props = { colors: Palette; songs: Song[]; favorites: string[]; favoriteSongs: Song[]; query: string; setQuery: (v: string) => void; active: Song | null; playing: boolean; play: (v: Song) => void; like: (v: Song) => void; onAddToPlaylist: (v: Song) => void; goSearch: () => void; goProfile: () => void; user: User; themeMode: ThemeMode; onTheme: (v: ThemeMode) => void; onLogout: () => void };
const titleStyle = (c: Palette) => ({ color: c.ink, fontSize: 18, fontWeight: '800' as const, marginBottom: 14 });

export function Home(p: Props) { const c = p.colors;
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 12 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}><Brand colors={c} />
      <Pressable onPress={p.goProfile} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.blush, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.ink, fontWeight: '800', fontSize: 15 }}>{p.user.displayName.slice(0, 1).toUpperCase()}</Text></Pressable></View>
    <Text style={{ color: c.rose, fontSize: 10, letterSpacing: 2, fontWeight: '800' }}>TU ESPACIO MUSICAL</Text>
    <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800', marginTop: 7, marginBottom: 20 }}>Hola, {p.user.displayName}</Text>
    <Pressable onPress={p.goSearch} style={{ backgroundColor: c.wine, minHeight: 185, borderRadius: 24, padding: 21, justifyContent: 'space-between', marginBottom: 27 }}>
      <Text style={{ color: c.blush, fontSize: 10, letterSpacing: 2, fontWeight: '700' }}>MUSA · ESCUCHA ALGO NUEVO</Text>
      <Text style={{ color: c.pale, fontSize: 25, lineHeight: 31, fontWeight: '800' }}>Encuentra la canción{"\n"}que va contigo.</Text>
      <Text style={{ color: c.blush, fontSize: 12 }}>Buscar música　›</Text>
    </Pressable>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={titleStyle(c)}>Recomendaciones</Text><Pressable onPress={p.goSearch}><Text style={{ color: c.berry }}>Ver todo ›</Text></Pressable></View>
    {p.songs.slice(0, 5).map(x => <SongRow key={x.id} song={x} colors={c} liked={p.favorites.includes(x.id)} active={p.active?.id === x.id} playing={p.playing} onPlay={() => p.play(x)} onLike={() => p.like(x)} onAdd={() => p.onAddToPlaylist(x)} />)}
    {!p.songs.length && <Text style={{ color: c.muted, marginVertical: 12 }}>Busca un artista o una canción para empezar.</Text>}
    <Text style={{ color: c.muted, fontSize: 10, marginTop: 8 }}>Catálogo abierto de Audius. Reproducción desde tu cuenta Musa.</Text>
  </ScrollView>;
}

export function Search(p: Props) { const c = p.colors;
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 18 }} keyboardShouldPersistTaps="handled">
    <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800', marginBottom: 20 }}>Buscar</Text>
    <TextInput value={p.query} onChangeText={p.setQuery} placeholder="Canción, artista o álbum" placeholderTextColor={c.muted}
      style={{ height: 52, paddingHorizontal: 16, borderRadius: 15, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, color: c.ink, marginBottom: 24 }} returnKeyType="search" />
    <Text style={titleStyle(c)}>{p.query ? 'Resultados' : 'Tendencias'}</Text>
    {p.songs.length ? p.songs.map(x => <SongRow key={x.id} song={x} colors={c} liked={p.favorites.includes(x.id)} active={p.active?.id === x.id} playing={p.playing} onPlay={() => p.play(x)} onLike={() => p.like(x)} onAdd={() => p.onAddToPlaylist(x)} />)
      : <Text style={{ color: c.muted, textAlign: 'center', paddingVertical: 28 }}>{p.query ? 'No encontramos resultados. Prueba con otro artista.' : 'Escribe el nombre de un artista o una canción.'}</Text>}
    <Text style={{ color: c.muted, fontSize: 10, marginTop: 12, lineHeight: 16 }}>Musa reproduce las pistas completas disponibles en el catálogo de Audius. No necesitas una cuenta de Apple Music ni Spotify.</Text>
  </ScrollView>;
}

export function Favorites(p: Props) { const c = p.colors;
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 18 }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', marginBottom: 7 }}>Tus Me gusta</Text><Text style={{ color: c.muted, marginBottom: 21 }}>La música que quieres tener cerca.</Text>
    <View style={{ backgroundColor: c.wine, borderRadius: 19, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 22 }}>
      <View style={{ backgroundColor: c.berry, width: 58, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.pale, fontSize: 30 }}>♥</Text></View>
      <View><Text style={{ color: c.blush, fontSize: 9, letterSpacing: 1.5 }}>TU COLECCIÓN</Text><Text style={{ color: c.pale, fontSize: 18, fontWeight: '800', marginTop: 6 }}>{p.favoriteSongs.length} canciones</Text></View>
    </View>
    {p.favoriteSongs.length ? p.favoriteSongs.map(x => <SongRow key={x.id} song={x} colors={c} liked active={p.active?.id === x.id} playing={p.playing} onPlay={() => p.play(x)} onLike={() => p.like(x)} onAdd={() => p.onAddToPlaylist(x)} />)
      : <Text style={{ color: c.muted, textAlign: 'center', padding: 25 }}>Guarda canciones con el corazón y aparecerán aquí.</Text>}
    <Pressable onPress={p.goSearch}><Text style={{ color: c.berry, marginTop: 14 }}>Explorar canciones　›</Text></Pressable>
  </ScrollView>;
}

export function Profile(p: Props) { const c = p.colors; const [shareError, setShareError] = useState(false);
  async function share() { try { await Share.share({ message: 'Encuéntrame en Musa como @' + p.user.username + '.' }); } catch { setShareError(true); } }
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 18 }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', marginBottom: 26 }}>Tu perfil</Text>
    <View style={{ alignItems: 'center', marginBottom: 24 }}><View style={{ width: 82, height: 82, borderRadius: 27, backgroundColor: c.wine, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.pale, fontSize: 33, fontWeight: '800' }}>{p.user.displayName.slice(0, 1).toUpperCase()}</Text></View>
      <Text style={{ color: c.ink, fontSize: 23, fontWeight: '800', marginTop: 12 }}>{p.user.displayName}</Text><Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>@{p.user.username} · {p.user.email}</Text></View>
    <View style={{ backgroundColor: c.paper, borderRadius: 17, padding: 17, marginBottom: 24 }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Apariencia</Text><Text style={{ color: c.muted, fontSize: 12, marginTop: 5 }}>Elige cómo quieres ver Musa.</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15 }}><View><Text style={{ color: c.ink, fontWeight: '700' }}>{p.themeMode === 'dark' ? 'Modo oscuro' : 'Modo claro'}</Text><Text style={{ color: c.muted, fontSize: 11, marginTop: 3 }}>Paleta Musa · {p.themeMode === 'dark' ? '#270F18' : '#F0DDE0'}</Text></View>
        <Switch value={p.themeMode === 'dark'} onValueChange={v => p.onTheme(v ? 'dark' : 'light')} trackColor={{ false: c.line, true: c.berry }} thumbColor={p.themeMode === 'dark' ? c.pale : c.paper} accessibilityLabel="Cambiar modo oscuro" /></View>
    </View>
    <View style={{ backgroundColor: c.paper, borderRadius: 17, padding: 17, marginBottom: 22 }}><Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Comparte tu perfil</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 6 }}>Invita a tus amistades a encontrarte en Musa.</Text>
      <Pressable onPress={share} style={{ backgroundColor: c.wine, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 12, alignSelf: 'flex-start', marginTop: 14 }}><Text style={{ color: c.pale, fontSize: 12, fontWeight: '700' }}>Compartir perfil　↗</Text></Pressable>
      {shareError && <Text style={{ color: c.danger, marginTop: 8 }}>No se pudo compartir. Inténtalo de nuevo.</Text>}
    </View>
    <Pressable onPress={p.onLogout} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 13, padding: 14, alignItems: 'center', marginBottom: 20 }}><Text style={{ color: c.berry, fontWeight: '800' }}>Cerrar sesión</Text></Pressable>
  </ScrollView>;
}
