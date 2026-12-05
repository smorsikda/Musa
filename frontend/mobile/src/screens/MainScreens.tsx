import React, { useState } from 'react';
import { Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import type { Song } from '../songs';
import type { Palette, ThemeMode } from '../theme';
import { Brand } from '../components/Brand';
import { Cover, SongRow } from '../components/SongRow';

export type AuthInput = { displayName?: string; username?: string; email: string; password: string };
type AuthProps = { colors: Palette; mode: 'login' | 'register'; setMode: (v: 'login' | 'register') => void; onSubmit: (v: AuthInput) => Promise<void>; busy: boolean; error: string };

export function AuthScreen({ colors: c, mode, setMode, onSubmit, busy, error }: AuthProps) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const register = mode === 'register';
  const field = { height: 54, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, color: c.ink, marginBottom: 12, fontSize: 15 } as const;

  return <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 36, backgroundColor: c.pale }} keyboardShouldPersistTaps="handled">
    <View style={{ marginBottom: 42 }}>
      <Brand colors={c} />
      <View style={{ width: 42, height: 3, backgroundColor: c.rose, marginTop: 28, borderRadius: 3 }} />
      <Text style={{ color: c.ink, fontSize: 32, lineHeight: 38, fontWeight: '800', marginTop: 17 }}>{register ? 'Tu música empieza aquí.' : 'Vuelve a tu música.'}</Text>
      <Text style={{ color: c.muted, fontSize: 14, marginTop: 10, lineHeight: 21 }}>{register ? 'Crea tu cuenta y guarda lo que te mueve.' : 'Inicia sesión para seguir escuchando.'}</Text>
    </View>
    {register && <>
      <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Nombre" placeholderTextColor={c.muted} style={field} autoCapitalize="words" />
      <TextInput value={username} onChangeText={setUsername} placeholder="Nombre de usuario" placeholderTextColor={c.muted} style={field} autoCapitalize="none" />
    </>}
    <TextInput value={email} onChangeText={setEmail} placeholder="Correo electrónico" placeholderTextColor={c.muted} style={field} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
    <TextInput value={password} onChangeText={setPassword} placeholder="Contraseña (mínimo 8 caracteres)" placeholderTextColor={c.muted} style={field} secureTextEntry autoComplete={register ? 'new-password' : 'current-password'} />
    {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, marginBottom: 13, fontSize: 13 }}>{error}</Text>}
    <Pressable disabled={busy} onPress={() => onSubmit({ displayName, username, email, password })} style={{ height: 54, borderRadius: 15, backgroundColor: c.wine, alignItems: 'center', justifyContent: 'center', opacity: busy ? .65 : 1, marginTop: 4 }}>
      <Text style={{ color: c.ink, fontWeight: '800', fontSize: 15 }}>{busy ? 'Un momento…' : register ? 'Crear cuenta' : 'Iniciar sesión'}</Text>
    </Pressable>
    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 21 }}>
      <Text style={{ color: c.muted, fontSize: 13 }}>{register ? '¿Ya tienes cuenta? ' : '¿Primera vez en Musa? '}</Text>
      <Pressable onPress={() => setMode(register ? 'login' : 'register')}><Text style={{ color: c.berry, fontSize: 13, fontWeight: '800' }}>{register ? 'Inicia sesión' : 'Regístrate'}</Text></Pressable>
    </View>
  </ScrollView>;
}

type User = { displayName: string; username: string; email: string; themeMode: ThemeMode };
type Props = {
  colors: Palette; songs: Song[]; favorites: string[]; favoriteSongs: Song[]; query: string; setQuery: (v: string) => void;
  active: Song | null; playing: boolean; play: (v: Song) => void; like: (v: Song) => void;
  onAddToPlaylist: (v: Song) => void; goSearch: () => void; goProfile: () => void;
  user: User; themeMode: ThemeMode; onTheme: (v: ThemeMode) => void; onLogout: () => void;
};
const titleStyle = (c: Palette) => ({ color: c.ink, fontSize: 19, fontWeight: '800' as const, marginBottom: 14 });

export function Home(p: Props) {
  const c = p.colors;
  const featured = p.songs.slice(0, 8);

  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 13, paddingBottom: 24 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
      <Brand colors={c} />
      <Pressable onPress={p.goProfile} accessibilityLabel="Abrir perfil" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.ink, fontWeight: '800', fontSize: 15 }}>{p.user.displayName.slice(0, 1).toUpperCase()}</Text>
      </Pressable>
    </View>

    <Text style={{ color: c.berry, fontSize: 10, letterSpacing: 2.2, fontWeight: '800' }}>TU ESPACIO MUSICAL</Text>
    <Text style={{ color: c.ink, fontSize: 29, lineHeight: 36, fontWeight: '800', marginTop: 8 }}>Hola, {p.user.displayName}</Text>
    <Text style={{ color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 5, marginBottom: 22 }}>¿Qué te gustaría escuchar hoy?</Text>

    <Pressable onPress={p.goSearch} style={{ minHeight: 184, borderRadius: 24, padding: 20, backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', marginBottom: 27 }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: c.blush, fontSize: 9, letterSpacing: 1.8, fontWeight: '800' }}>MUSA · DESCUBRE TU PRÓXIMA CANCIÓN</Text>
        <Text style={{ color: c.ink, fontSize: 23, lineHeight: 29, fontWeight: '800', marginTop: 13 }}>Dale play a algo nuevo.</Text>
        <View style={{ alignSelf: 'flex-start', marginTop: 15, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, backgroundColor: c.berry }}>
          <Text style={{ color: c.pale, fontSize: 11, fontWeight: '800' }}>Explorar música  ›</Text>
        </View>
      </View>
      {featured[0]
        ? <View style={{ transform: [{ rotate: '5deg' }], elevation: 9, shadowColor: '#000', shadowOpacity: .32, shadowRadius: 12, shadowOffset: { width: 0, height: 7 } }}><Cover song={featured[0]} size={104} colors={c} /></View>
        : <View style={{ width: 90, height: 90, borderRadius: 45, borderWidth: 1, borderColor: c.rose, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.berry, fontSize: 38 }}>♫</Text></View>}
    </Pressable>

    {p.active && <Pressable onPress={() => p.play(p.active!)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 12, borderRadius: 17, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, marginBottom: 27 }}>
      <Cover song={p.active} size={53} colors={c} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.berry, fontSize: 9, letterSpacing: 1.5, fontWeight: '800' }}>VUELVE A ESCUCHAR</Text>
        <Text numberOfLines={1} style={{ color: c.ink, fontSize: 13, fontWeight: '800', marginTop: 4 }}>{p.active.title}</Text>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11, marginTop: 2 }}>{p.active.artist}</Text>
      </View>
      <Text style={{ color: c.berry, fontSize: 19 }}>{p.playing ? 'Ⅱ' : '▶'}</Text>
    </Pressable>}

    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={titleStyle(c)}>Para empezar</Text>
      <Pressable onPress={p.goSearch} hitSlop={8}><Text style={{ color: c.berry, fontSize: 12, fontWeight: '700' }}>Ver todo  ›</Text></Pressable>
    </View>
    {featured.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20, paddingRight: 8 }}>
      {featured.map(song => <Pressable key={song.id} onPress={() => p.play(song)} accessibilityLabel={'Reproducir ' + song.title} style={{ width: 145, marginRight: 14 }}>
        <Cover song={song} size={145} colors={c} />
        <Text numberOfLines={1} style={{ color: c.ink, fontSize: 13, fontWeight: '800', marginTop: 10 }}>{song.title}</Text>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11, marginTop: 4 }}>{song.artist}</Text>
      </Pressable>)}
    </ScrollView> : <View style={{ backgroundColor: c.paper, padding: 17, borderRadius: 17, marginBottom: 20 }}>
      <Text style={{ color: c.ink, fontSize: 13, fontWeight: '700' }}>Tu música aparece aquí</Text>
      <Text style={{ color: c.muted, fontSize: 11, marginTop: 5 }}>Busca un artista o una canción para empezar.</Text>
      <Pressable onPress={p.goSearch} style={{ alignSelf: 'flex-start', backgroundColor: c.wine, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8, marginTop: 12 }}><Text style={{ color: c.ink, fontSize: 11, fontWeight: '800' }}>Buscar ahora  ›</Text></Pressable>
    </View>}

    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={titleStyle(c)}>Lo que suena en Musa</Text>
      <Text style={{ color: c.muted, fontSize: 11 }}>{p.songs.length} pistas</Text>
    </View>
    {featured.length ? p.songs.slice(0, 10).map(song => <SongRow key={song.id} song={song} colors={c} liked={p.favorites.includes(song.id)} active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.play(song)} onLike={() => p.like(song)} onAdd={() => p.onAddToPlaylist(song)} />)
      : <Text style={{ color: c.muted, fontSize: 12 }}>Cuando haya canciones disponibles, aparecerán aquí.</Text>}
  </ScrollView>;
}

export function Search(p: Props) {
  const c = p.colors;
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 18, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
    <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800', marginBottom: 20 }}>Buscar</Text>
    <TextInput value={p.query} onChangeText={p.setQuery} placeholder="Canción, artista o álbum" placeholderTextColor={c.muted}
      style={{ height: 52, paddingHorizontal: 16, borderRadius: 15, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, color: c.ink, marginBottom: 24 }} returnKeyType="search" />
    <Text style={titleStyle(c)}>{p.query ? 'Resultados' : 'Tendencias'}</Text>
    {p.songs.length ? p.songs.map(song => <SongRow key={song.id} song={song} colors={c} liked={p.favorites.includes(song.id)} active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.play(song)} onLike={() => p.like(song)} onAdd={() => p.onAddToPlaylist(song)} />)
      : <Text style={{ color: c.muted, textAlign: 'center', paddingVertical: 28 }}>{p.query ? 'No encontramos resultados. Prueba con otro artista.' : 'Escribe el nombre de un artista o una canción.'}</Text>}
    <Text style={{ color: c.muted, fontSize: 10, marginTop: 12, lineHeight: 16 }}>Las pistas disponibles se reproducen completas dentro de Musa.</Text>
  </ScrollView>;
}

export function Favorites(p: Props) {
  const c = p.colors;
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 18, paddingBottom: 24 }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', marginBottom: 7 }}>Tus Me gusta</Text>
    <Text style={{ color: c.muted, marginBottom: 21 }}>La música que quieres tener cerca.</Text>
    <View style={{ backgroundColor: c.wine, borderRadius: 19, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 22, borderWidth: 1, borderColor: c.line }}>
      <View style={{ backgroundColor: c.berry, width: 58, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.wine, fontSize: 28 }}>♥</Text></View>
      <View><Text style={{ color: c.blush, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' }}>TU COLECCIÓN</Text><Text style={{ color: c.ink, fontSize: 18, fontWeight: '800', marginTop: 6 }}>{p.favoriteSongs.length} canciones</Text></View>
    </View>
    {p.favoriteSongs.length ? p.favoriteSongs.map(song => <SongRow key={song.id} song={song} colors={c} liked active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.play(song)} onLike={() => p.like(song)} onAdd={() => p.onAddToPlaylist(song)} />)
      : <Text style={{ color: c.muted, textAlign: 'center', padding: 25 }}>Guarda canciones con el corazón y aparecerán aquí.</Text>}
    <Pressable onPress={p.goSearch}><Text style={{ color: c.berry, marginTop: 14 }}>Explorar canciones  ›</Text></Pressable>
  </ScrollView>;
}

export function Profile(p: Props) {
  const c = p.colors;
  const [shareError, setShareError] = useState(false);
  async function share() {
    try { await Share.share({ message: 'Encuéntrame en Musa como @' + p.user.username + '.' }); }
    catch { setShareError(true); }
  }

  const nextTheme = p.themeMode === 'dark' ? 'light' : 'dark';
  return <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 18, paddingBottom: 24 }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', marginBottom: 26 }}>Tu perfil</Text>
    <View style={{ alignItems: 'center', marginBottom: 26 }}>
      <View style={{ width: 82, height: 82, borderRadius: 27, backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.ink, fontSize: 33, fontWeight: '800' }}>{p.user.displayName.slice(0, 1).toUpperCase()}</Text>
      </View>
      <Text style={{ color: c.ink, fontSize: 23, fontWeight: '800', marginTop: 12 }}>{p.user.displayName}</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>@{p.user.username} · {p.user.email}</Text>
    </View>

    <View style={{ backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 17, marginBottom: 20 }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Apariencia</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 5 }}>Musa está en modo {p.themeMode === 'dark' ? 'oscuro' : 'claro'}.</Text>
      <Pressable onPress={() => p.onTheme(nextTheme)} accessibilityRole="button" accessibilityLabel={'Cambiar a modo ' + (nextTheme === 'dark' ? 'oscuro' : 'claro')}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 13, marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
          <Text style={{ color: c.berry, fontSize: 19 }}>{p.themeMode === 'dark' ? '☾' : '☼'}</Text>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '800' }}>Cambiar a modo {nextTheme === 'dark' ? 'oscuro' : 'claro'}</Text>
        </View>
        <Text style={{ color: c.berry, fontSize: 18 }}>›</Text>
      </Pressable>
    </View>

    <View style={{ backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 17, marginBottom: 22 }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Comparte tu perfil</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 6 }}>Invita a tus amistades a encontrarte en Musa.</Text>
      <Pressable onPress={share} style={{ backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 12, alignSelf: 'flex-start', marginTop: 14 }}>
        <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>Compartir perfil  ↗</Text>
      </Pressable>
      {shareError && <Text style={{ color: c.danger, marginTop: 8 }}>No se pudo compartir. Inténtalo de nuevo.</Text>}
    </View>
    <Pressable onPress={p.onLogout} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 13, padding: 14, alignItems: 'center', marginBottom: 20 }}>
      <Text style={{ color: c.berry, fontWeight: '800' }}>Cerrar sesión</Text>
    </Pressable>
  </ScrollView>;
}
