import React, { useState } from 'react';
import { ImageBackground, Pressable, ScrollView, Share, Text, View, useWindowDimensions } from 'react-native';
import type { AudioStatus } from 'expo-audio';
import type { Song } from '../songs';
import type { Palette } from '../theme';
import { Cover } from '../components/SongRow';

function timeLabel(seconds: number) {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return Math.floor(safe / 60) + ':' + String(safe % 60).padStart(2, '0');
}

function SeekBar({ position, duration, onSeek, colors: c }: { position: number; duration: number; onSeek: (value: number) => void; colors: Palette }) {
  const [width, setWidth] = useState(1);
  const ratio = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0;
  const seekFromEvent = (event: any) => {
    const x = Math.max(0, Math.min(width, event.nativeEvent.locationX));
    onSeek((x / width) * Math.max(duration, 0));
  };
  return <View style={{ height: 28, justifyContent: 'center' }} onLayout={event => setWidth(Math.max(1, event.nativeEvent.layout.width))}
    onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
    onResponderGrant={seekFromEvent} onResponderMove={seekFromEvent} onResponderRelease={seekFromEvent}>
    <View style={{ height: 4, borderRadius: 4, backgroundColor: c.playerTrack }}>
      <View style={{ width: (ratio * 100) + '%', height: 4, borderRadius: 4, backgroundColor: c.playerText }} />
      <View style={{ position: 'absolute', left: (ratio * 100) + '%', top: -5, width: 14, height: 14, marginLeft: -7, borderRadius: 7, backgroundColor: c.playerText, borderWidth: 2, borderColor: c.playerSurface }} />
    </View>
  </View>;
}

type Props = {
  song: Song; queue: Song[]; colors: Palette; status: AudioStatus; liked: boolean;
  notice?: string; onClose: () => void; onToggle: () => void; onSeek: (value: number) => void;
  onNext: () => void; onPrevious: () => void; onLike: () => void; onSelect: (song: Song) => void;
  shuffle: boolean; repeat: boolean; onShuffle: () => void; onRepeat: () => void;
};

export function NowPlayingScreen({ song, queue, colors: c, status, liked, notice, onClose, onToggle, onSeek, onNext, onPrevious, onLike, onSelect, shuffle, repeat, onShuffle, onRepeat }: Props) {
  const { width, height } = useWindowDimensions();
  const [queueOpen, setQueueOpen] = useState(false);
  const artworkSize = Math.min(width - 56, height * .39, 410);
  const duration = Number.isFinite(status.duration) ? status.duration : 0;
  const elapsed = Number.isFinite(status.currentTime) ? status.currentTime : 0;

  async function shareSong() {
    await Share.share({ message: 'Escucho ' + song.title + ' de ' + song.artist + ' en Musa.' });
  }

  const background = song.artworkUrl
    ? <ImageBackground source={{ uri: song.artworkUrl }} resizeMode="cover" blurRadius={30}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} imageStyle={{ opacity: .42 }} />
    : null;

  return <View style={{ flex: 1, backgroundColor: c.playerBackground, overflow: 'hidden' }}>
    {background}
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.playerScrim }} />
    <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 25, paddingTop: 8, paddingBottom: 24, minHeight: '100%' }} showsVerticalScrollIndicator={false}>
      <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar reproductor"><Text style={{ color: c.playerText, fontSize: 31, lineHeight: 34 }}>⌄</Text></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: c.playerMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1.5 }}>REPRODUCIENDO EN</Text>
          <Text style={{ color: c.playerText, fontSize: 12, fontWeight: '700', marginTop: 3 }}>Musa</Text>
        </View>
        <Pressable onPress={() => setQueueOpen(v => !v)} hitSlop={12} accessibilityLabel="Opciones"><Text style={{ color: c.playerText, fontSize: 24 }}>···</Text></Pressable>
      </View>

      <View style={{ width: artworkSize, height: artworkSize, maxWidth: '100%', alignSelf: 'center', marginTop: Math.max(12, height * .025), borderRadius: 9, overflow: 'hidden', backgroundColor: c.playerSurface, elevation: 16, shadowColor: '#000', shadowOpacity: .35, shadowRadius: 22, shadowOffset: { width: 0, height: 14 } }}>
        <Cover song={song} size={artworkSize} colors={c} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 27, gap: 16 }}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: c.playerText, fontSize: 23, fontWeight: '800', letterSpacing: -.35 }}>{song.title}</Text>
          <Text numberOfLines={1} style={{ color: c.playerMuted, fontSize: 14, marginTop: 5 }}>{song.artist}{song.album ? ' · ' + song.album : ''}</Text>
        </View>
        <Pressable onPress={onLike} accessibilityLabel={liked ? 'Quitar de Me gusta' : 'Guardar en Me gusta'} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: liked ? c.playerAccent : c.playerText, fontSize: 27 }}>{liked ? '♥' : '♡'}</Text>
        </Pressable>
      </View>

      <View style={{ marginTop: 19 }}>
        <SeekBar position={elapsed} duration={duration} onSeek={onSeek} colors={c} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 }}>
          <Text style={{ color: c.playerText, fontSize: 10 }}>{timeLabel(elapsed)}</Text>
          <Text style={{ color: c.playerMuted, fontSize: 10 }}>-{timeLabel(Math.max(0, duration - elapsed))}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15 }}>
        <Pressable onPress={onShuffle} accessibilityLabel="Aleatorio"><Text style={{ color: shuffle ? c.playerAccent : c.playerMuted, fontSize: 21 }}>⤨</Text></Pressable>
        <Pressable onPress={onPrevious} accessibilityLabel="Canción anterior"><Text style={{ color: c.playerText, fontSize: 30 }}>|◀</Text></Pressable>
        <Pressable onPress={onToggle} accessibilityLabel={status.playing ? 'Pausar canción' : 'Reproducir canción'} style={{ width: 65, height: 65, borderRadius: 33, backgroundColor: c.playerText, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.playerBackground, fontSize: status.playing ? 24 : 28, fontWeight: '800' }}>{status.playing ? 'Ⅱ' : '▶'}</Text>
        </Pressable>
        <Pressable onPress={onNext} accessibilityLabel="Siguiente canción"><Text style={{ color: c.playerText, fontSize: 30 }}>▶|</Text></Pressable>
        <Pressable onPress={onRepeat} accessibilityLabel="Repetir"><Text style={{ color: repeat ? c.playerAccent : c.playerMuted, fontSize: 20 }}>↻</Text></Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 }}>
        <Pressable onPress={() => setQueueOpen(v => !v)} accessibilityLabel="Ver cola"><Text style={{ color: c.playerMuted, fontSize: 19 }}>▤</Text></Pressable>
        <Pressable onPress={shareSong} accessibilityLabel="Compartir canción"><Text style={{ color: c.playerMuted, fontSize: 20 }}>↑</Text></Pressable>
      </View>

      {notice || status.error ? <Text style={{ color: c.playerMuted, fontSize: 11, marginTop: 14, textAlign: 'center' }}>{notice || 'No se pudo cargar el audio. Prueba con otra canción.'}</Text> : status.isBuffering ? <Text style={{ color: c.playerMuted, fontSize: 11, marginTop: 14, textAlign: 'center' }}>Conectando con Musa…</Text> : null}

      {queueOpen ? <View style={{ marginTop: 18, backgroundColor: c.playerPanel, borderRadius: 16, padding: 15 }}>
        <Text style={{ color: c.playerText, fontSize: 15, fontWeight: '800', marginBottom: 11 }}>A continuación</Text>
        {queue.filter(item => item.id !== song.id).slice(0, 5).map(item => <Pressable key={item.id} onPress={() => onSelect(item)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 10 }}>
          <Cover song={item} size={38} colors={c} />
          <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: c.playerText, fontSize: 12, fontWeight: '700' }}>{item.title}</Text><Text numberOfLines={1} style={{ color: c.playerMuted, fontSize: 10, marginTop: 2 }}>{item.artist}</Text></View>
        </Pressable>)}
      </View> : null}

      <View style={{ marginTop: 20, backgroundColor: c.playerPanel, borderRadius: 16, padding: 17 }}>
        <Text style={{ color: c.playerText, fontSize: 16, fontWeight: '800' }}>Letra</Text>
        <Text style={{ color: c.playerMuted, fontSize: 11, marginTop: 6 }}>La letra de esta canción aún no está disponible.</Text>
      </View>
    </ScrollView>
  </View>;
}
