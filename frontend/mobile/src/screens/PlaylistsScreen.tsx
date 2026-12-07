import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { Song } from '../songs';
import type { Palette } from '../theme';
import { SongRow } from '../components/SongRow';

export type Playlist = {
  id: string;
  name: string;
  description: string;
  trackCount: number;
  artworkUrl?: string | null;
};

export type PlaylistDetail = { playlist: Playlist; songs: Song[] };

type Props = {
  colors: Palette;
  playlists: Playlist[];
  selectedPlaylist: PlaylistDetail | null;
  playlistsBusy: boolean;
  favorites: string[];
  active: Song | null;
  playing: boolean;
  onPlay: (song: Song) => void;
  onLike: (song: Song) => void;
  onCreate: (name: string) => Promise<void>;
  onOpen: (id: string) => Promise<void>;
  onClosePlaylist: () => void;
  onDelete: (id: string) => void;
  onRemoveSong: (songId: string) => void;
  onGoSearch: () => void;
};

export function PlaylistsScreen(p: Props) {
  const c = p.colors;
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  async function create() {
    if (!name.trim()) return;
    setCreating(true);
    try { await p.onCreate(name); setName(''); }
    catch (error) { Alert.alert('No se pudo crear la playlist', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
    finally { setCreating(false); }
  }

  if (p.selectedPlaylist) {
    const detail = p.selectedPlaylist;
    return <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 960, alignSelf: 'center', padding: 22, paddingTop: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={p.onClosePlaylist} accessibilityLabel="Volver a tus playlists" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 19 }}>
        <Text style={{ color: c.berry, fontSize: 22 }}>‹</Text><Text style={{ color: c.berry, fontSize: 13, fontWeight: '700' }}>Tu biblioteca</Text>
      </Pressable>
      <View style={{ height: 174, borderRadius: 20, backgroundColor: c.wine, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 19 }}>
        {detail.playlist.artworkUrl ? <Image source={{ uri: detail.playlist.artworkUrl }} style={{ width: '100%', height: '100%', position: 'absolute' }} /> : null}
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: detail.playlist.artworkUrl ? 'rgba(39,15,24,.40)' : 'transparent' }} />
        {!detail.playlist.artworkUrl && <Text style={{ color: c.ink, fontSize: 54, fontWeight: '300' }}>♫</Text>}
      </View>
      <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800' }}>{detail.playlist.name}</Text>
      {!!detail.playlist.description && <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 6 }}>{detail.playlist.description}</Text>}
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 7 }}>{detail.songs.length} canciones</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 17, marginBottom: 22 }}>
        <Pressable disabled={!detail.songs.length} onPress={() => detail.songs[0] && p.onPlay(detail.songs[0])} style={{ backgroundColor: c.wine, paddingHorizontal: 19, paddingVertical: 11, borderRadius: 20, opacity: detail.songs.length ? 1 : .45 }}>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '800' }}>Reproducir</Text>
        </Pressable>
        <Pressable onPress={() => Alert.alert('Eliminar playlist', `¿Eliminar “${detail.playlist.name}”?`, [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: () => p.onDelete(detail.playlist.id) },
        ])} style={{ borderWidth: 1, borderColor: c.line, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20 }}>
          <Text style={{ color: c.berry, fontSize: 12, fontWeight: '700' }}>Eliminar</Text>
        </Pressable>
      </View>
      {detail.songs.length ? detail.songs.map(song => <SongRow key={song.id} song={song} colors={c} liked={p.favorites.includes(song.id)} active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.onPlay(song)} onLike={() => p.onLike(song)} onRemove={() => p.onRemoveSong(song.id)} />)
        : <View style={{ backgroundColor: c.paper, borderRadius: 16, padding: 19, alignItems: 'center' }}>
          <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Todavía está vacía</Text>
          <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 6 }}>Busca canciones y usa el botón + para agregarlas.</Text>
          <Pressable onPress={p.onGoSearch} style={{ marginTop: 14, backgroundColor: c.wine, borderRadius: 20, paddingHorizontal: 17, paddingVertical: 10 }}><Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>Buscar música</Text></Pressable>
        </View>}
    </ScrollView>;
  }

  return <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 960, alignSelf: 'center', padding: 22, paddingTop: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
    <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800' }}>Tu biblioteca</Text>
    <Text style={{ color: c.muted, fontSize: 13, marginTop: 5, marginBottom: 22 }}>Tus playlists y la música que quieres conservar.</Text>
    <View style={{ backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 17, padding: 16, marginBottom: 23 }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800', marginBottom: 11 }}>Crear playlist</Text>
      <View style={{ flexDirection: 'row', gap: 9 }}>
        <TextInput value={name} onChangeText={setName} placeholder="Nombre de la playlist" placeholderTextColor={c.muted}
          style={{ flex: 1, minWidth: 0, height: 46, paddingHorizontal: 13, borderRadius: 12, backgroundColor: c.pale, borderWidth: 1, borderColor: c.line, color: c.ink, fontSize: 13 }}
          maxLength={80} returnKeyType="done" onSubmitEditing={create} accessibilityLabel="Nombre de la playlist" />
        <Pressable disabled={!name.trim() || creating} onPress={create} style={{ minWidth: 73, borderRadius: 12, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c.wine, opacity: !name.trim() || creating ? .5 : 1 }}>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '800' }}>{creating ? '…' : 'Crear'}</Text>
        </Pressable>
      </View>
      <Text style={{ color: c.muted, fontSize: 10, marginTop: 8 }}>Las playlists se guardan en tu cuenta Musa.</Text>
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
      <Text style={{ color: c.ink, fontSize: 18, fontWeight: '800' }}>Tus playlists</Text>
      <Text style={{ color: c.muted, fontSize: 11 }}>{p.playlists.length}</Text>
    </View>
    {p.playlists.length ? p.playlists.map(playlist => <Pressable key={playlist.id} onPress={() => p.onOpen(playlist.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 11, marginBottom: 9, borderRadius: 15, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line }}>
      <View style={{ width: 58, height: 58, borderRadius: 12, backgroundColor: c.wine, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {playlist.artworkUrl ? <Image source={{ uri: playlist.artworkUrl }} style={{ width: 58, height: 58, position: 'absolute' }} /> : <Text style={{ color: c.ink, fontSize: 26 }}>♫</Text>}
      </View>
      <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: c.ink, fontSize: 14, fontWeight: '800' }}>{playlist.name}</Text>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11, marginTop: 4 }}>{playlist.trackCount} canciones{playlist.description ? ` · ${playlist.description}` : ''}</Text></View>
      <Text style={{ color: c.berry, fontSize: 22 }}>›</Text>
    </Pressable>) : <View style={{ backgroundColor: c.paper, borderRadius: 16, padding: 20, alignItems: 'center' }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Tu primera playlist te espera</Text>
      <Text style={{ color: c.muted, textAlign: 'center', fontSize: 12, marginTop: 6 }}>Ponle un nombre arriba y luego añade canciones desde Buscar.</Text>
    </View>}
    {p.playlistsBusy && <Text style={{ color: c.muted, textAlign: 'center', marginTop: 12 }}>Cargando tus playlists…</Text>}
  </ScrollView>;
}
