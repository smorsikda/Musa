import React from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import type { Song } from '../songs';
import type { Palette } from '../theme';

export function Cover({ song, size = 52, colors }: { song: Song; size?: number; colors: Palette }) {
  return <View style={{ width: size, height: size, borderRadius: size * .22, backgroundColor: song.color, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
    {song.artworkUrl ? <Image source={{ uri: song.artworkUrl }} style={{ width: size, height: size, position: 'absolute' }} /> : <Text style={{ fontSize: size * .4, color: colors.pale, fontWeight: '800' }}>{song.sign}</Text>}
  </View>;
}

export function SongRow({ song, liked, active, playing, onPlay, onLike, onAdd, onRemove, colors }: {
  song: Song; liked: boolean; active: boolean; playing: boolean; onPlay: () => void; onLike: () => void; colors: Palette;
  onAdd?: () => void; onRemove?: () => void;
}) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 13 }}>
    <Pressable onPress={onPlay} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
      <Cover song={song} colors={colors} />
      <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: colors.ink, fontWeight: '700', fontSize: 13 }}>{song.title}</Text>
        <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{song.artist} · {song.album}</Text>
        {song.trackUrl && <Pressable onPress={() => Linking.openURL(song.trackUrl!)}><Text style={{ color: colors.berry, fontSize: 10, marginTop: 4 }}>Fuente: Audius ↗</Text></Pressable>}
      </View>
    </Pressable>
    <Pressable onPress={onLike} accessibilityLabel={liked ? 'Quitar de Me gusta' : 'Guardar en Me gusta'}><Text style={{ color: liked ? colors.berry : colors.rose, fontSize: 22 }}>{liked ? '♥' : '♡'}</Text></Pressable>
    {onAdd && <Pressable onPress={onAdd} accessibilityLabel="Agregar a una playlist" style={{ width: 24, alignItems: 'center' }}><Text style={{ color: colors.berry, fontSize: 20, fontWeight: '700' }}>＋</Text></Pressable>}
    {onRemove && <Pressable onPress={onRemove} accessibilityLabel="Quitar de la playlist" style={{ width: 24, alignItems: 'center' }}><Text style={{ color: colors.rose, fontSize: 21 }}>×</Text></Pressable>}
    <Pressable onPress={onPlay} style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.wine, fontSize: 11 }}>{active && playing ? 'Ⅱ' : '▶'}</Text></Pressable>
  </View>;
}
