import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import type { ScreenProps } from '../model';
import type { Song } from '../songs';
import { Button, Card, Field, headingFont, Label, Page, Title, Track, useUI } from '../ui';
import { ArtistMotif, DesignCover, RecordRings } from './discovery/Artwork';
import { groupResults } from './discovery/search';

const moods = ['Todo', 'Calma', 'Enfoque', 'Noche', 'Energía'] as const;
const resultTabs = ['Todo', 'Canciones', 'Artistas', 'Álbumes'] as const;
const libraryTabs = ['Listas', 'Álbumes', 'Artistas'] as const;
const moodTerms = { Calma: 'chill', Enfoque: 'focus', Noche: 'night', Energía: 'energy' } as const;

function distinctBy<T>(items: readonly T[], getKey: (item: T) => string) {
  const keys = new Set<string>();
  return items.filter((item) => {
    const key = getKey(item);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}

const uniqueAlbums = (songs: readonly Song[]) => distinctBy(songs, (song) => JSON.stringify([song.artist, song.album]));

function useDiscoveryColors() {
  const { colors, dark } = useUI();
  return {
    ...colors,
    soft: dark ? colors.surface : colors.wash,
    action: dark ? '#F0DDE0' : '#49202D',
    onAction: colors.bg,
    actionMeta: dark ? '#713747' : colors.blush,
    inverse: dark ? '#49202D' : '#F0DDE0',
    inverseInk: dark ? '#F0DDE0' : '#49202D',
    highlight: dark ? colors.blush : '#713747',
  };
}

function useOpenPlayer() {
  const ui = useUI();
  return (song: Song, context?: Song[]) => {
    if (ui.active?.id !== song.id || !ui.playing) ui.play(song, context);
    ui.go('nowPlaying');
  };
}

function BodyTitle({ children, size = 15 }: { children: string; size?: number }) {
  const { colors } = useUI();
  return <Text numberOfLines={1} style={{ color: colors.ink, fontWeight: '600', fontSize: size }}>{children}</Text>;
}

function SectionTitle({ children }: { children: string }) {
  const { colors } = useUI();
  return <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.ink }]}>{children}</Text>;
}

function RoundAction({ icon, label, onPress, size = 44, variant = 'soft' }: { icon: string; label: string; onPress: () => void; size?: number; variant?: 'soft' | 'filled' | 'plain' }) {
  const p = useDiscoveryColors();
  const filled = variant === 'filled';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.centered, { width: size, height: size, borderRadius: size, backgroundColor: filled ? p.action : variant === 'soft' ? p.soft : 'transparent', opacity: pressed ? .7 : 1 }]}>
      <Text style={{ color: filled ? p.onAction : p.highlight, fontSize: icon === '▶' ? 19 : 25 }}>{icon}</Text>
    </Pressable>
  );
}

function Chips<T extends string>({ options, selected, change, wrap = false }: { options: readonly T[]; selected?: T; change: (value: T) => void; wrap?: boolean }) {
  const p = useDiscoveryColors();
  const controls = options.map((name) => (
    <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: selected === name }} onPress={() => change(name)}
      style={({ pressed }) => [styles.chip, { backgroundColor: selected === name ? p.action : p.soft, opacity: pressed ? .7 : 1 }]}>
      <Text style={{ color: selected === name ? p.onAction : p.action, fontSize: 14, fontWeight: '600' }}>{name}</Text>
    </Pressable>
  ));
  return wrap
    ? <View style={styles.chipWrap}>{controls}</View>
    : <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.horizontal}>{controls}</ScrollView>;
}

function CoverStrip({ songs, showArtist = true }: { songs: readonly Song[]; showArtist?: boolean }) {
  const ui = useUI();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={[styles.horizontal, { gap: 16, paddingBottom: 4 }]}>
      {songs.map((song) => (
        <Pressable key={song.id} accessibilityRole="button" accessibilityLabel={`Abrir álbum ${song.album}`} onPress={() => ui.select(song, 'album')} style={{ width: 148, gap: 3 }}>
          <View style={{ marginBottom: 7 }}><DesignCover song={song} size={148} radius={26} /></View>
          <BodyTitle>{song.album}</BodyTitle>
          <Label style={styles.meta}>{showArtist ? song.artist : 'Álbum'}</Label>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Home() {
  const ui = useUI();
  const p = useDiscoveryColors();
  const open = useOpenPlayer();
  const surprise = () => {
    const pool = ui.songs.filter((song) => song.id !== ui.active?.id);
    const song = pool[Math.floor(Math.random() * pool.length)];
    if (song) open(song, ui.songs);
  };
  return (
    <Page>
      <View style={[styles.spread, { marginBottom: 32 }]}>
        <View accessibilityLabel="Musa" accessible style={styles.inline}>
          <View style={[styles.centered, { backgroundColor: p.action, width: 36, height: 36, borderRadius: 11 }]}>
            <View style={[styles.spread, { width: 26, height: 26, borderRadius: 13, backgroundColor: p.blush, paddingHorizontal: 5 }]}>
              {[12, 23, 16].map((height) => <View key={height} style={{ width: 2, height, borderRadius: 2, backgroundColor: p.inverseInk }} />)}
            </View>
          </View>
          <Text style={{ color: p.ink, fontSize: 22, fontWeight: '700', letterSpacing: -.5 }}>musa</Text>
        </View>
        <RoundAction icon={ui.user?.displayName.trim()[0]?.toUpperCase() || 'M'} label="Abrir perfil" onPress={() => ui.go('profile')} />
      </View>
      <Label style={{ ...styles.eyebrow, color: p.highlight }}>TU ESPACIO MUSICAL</Label>
      <Title>Hola, {ui.user?.displayName ?? ''}</Title>
      <Card style={[styles.homeHero, { backgroundColor: p.action }] as unknown as import('react-native').ViewStyle}>
        <View pointerEvents="none" style={{ position: 'absolute', right: -80, top: -80 }}>
          <RecordRings size={260} color={p.actionMeta} center={p.actionMeta} />
        </View>
        <Label style={{ ...styles.eyebrow, color: p.actionMeta }}>SORPRESA</Label>
        <Text style={{ color: p.onAction, fontFamily: headingFont, fontSize: 27, lineHeight: 32 }}>Una canción{'\n'}al azar</Text>
        <Button label="⤨  Reproducir" onPress={surprise} secondary style={{ alignSelf: 'flex-start', backgroundColor: p.inverse, marginVertical: 0, opacity: ui.songs.length ? 1 : .5 }} />
      </Card>

      <View style={[styles.spread, { marginBottom: 12 }]}>
        <SectionTitle>Para tu momento</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => ui.go('search')} hitSlop={8}><Label style={{ color: p.highlight }}>Ver todo</Label></Pressable>
      </View>
      {ui.forYou.length ? <CoverStrip songs={ui.forYou.slice(0, 8)} /> : <Label>{ui.catalogueError || 'Cargando música…'}</Label>}

      <View style={{ marginTop: 34, gap: 4 }}>
        <SectionTitle>Todas las canciones</SectionTitle>
        {ui.songs.map((song) => <Track key={song.id} song={song} />)}
      </View>

      {ui.active ? (
        <View style={{ marginTop: 34, gap: 14 }}>
          <SectionTitle>Seguir escuchando</SectionTitle>
          <Pressable accessibilityRole="button" onPress={() => ui.go('nowPlaying')} style={[styles.inline, { backgroundColor: p.soft, borderRadius: 24, padding: 14, gap: 14 }]}>
            <DesignCover song={ui.active} size={48} radius={14} />
            <View style={styles.flex}>
              <BodyTitle>{ui.active.title}</BodyTitle>
              <Label style={styles.meta}>{ui.active.artist}</Label>
            </View>
            <Label style={{ fontSize: 24 }}>›</Label>
          </Pressable>
        </View>
      ) : null}
    </Page>
  );
}

function Search() {
  const ui = useUI();
  const p = useDiscoveryColors();
  const play = useOpenPlayer();
  const [mood, setMood] = useState<(typeof moods)[number]>('Todo');
  const [category, setCategory] = useState<(typeof resultTabs)[number]>('Todo');
  const [moodList, setMoodList] = useState<Song[]>([]);
  const results = groupResults(ui.results, ui.query);
  useEffect(() => {
    if (mood === 'Todo') { setMoodList([]); return; }
    let alive = true;
    ui.findSongs(moodTerms[mood]).then((songs) => { if (alive) setMoodList(songs); }).catch(() => { if (alive) setMoodList([]); });
    return () => { alive = false; };
  }, [mood]); // eslint-disable-line react-hooks/exhaustive-deps
  const browsing = results.state === 'browse';
  const changeQuery = (value: string) => {
    if (!value.trim()) setCategory('Todo');
    ui.setQuery(value);
  };
  const chooseMood = (value: (typeof moods)[number]) => {
    changeQuery('');
    setMood(value);
  };
  const suggestions = mood === 'Todo' ? ui.forYou : moodList;
  const group = category === 'Artistas' ? results.artists : category === 'Álbumes' ? results.albums : results.songs;
  const best = group[0];
  const artistResult = category === 'Artistas';
  const albumResult = category === 'Álbumes';
  const noMatch = results.state === 'empty' || (results.state === 'results' && group.length === 0);

  return (
    <Page>
      {browsing ? <Title>Buscar</Title> : null}
      <View style={[styles.inline, { marginBottom: results.state === 'empty' ? 52 : 18 }]}>
        {!browsing ? <RoundAction variant="plain" icon="‹" label="Volver a buscar" onPress={() => changeQuery('')} /> : null}
        <View style={[styles.searchField, { backgroundColor: p.soft }]}>
          {browsing ? <View accessible={false} style={[styles.searchIcon, { borderColor: p.muted }]}><View style={[styles.searchHandle, { backgroundColor: p.muted }]} /></View> : null}
          <Field value={ui.query} onChangeText={changeQuery} placeholder="Canción, artista o álbum" accessibilityLabel="Buscar canciones, artistas o álbumes" style={styles.searchInput} />
          {ui.query.length ? <RoundAction variant="plain" icon="×" label="Borrar búsqueda" onPress={() => changeQuery('')} /> : null}
        </View>
      </View>

      {browsing ? (
        <>
          <Chips options={moods} selected={mood} change={chooseMood} />
          <View style={{ marginTop: 32 }}>
            <SectionTitle>Recomendaciones</SectionTitle>
            {suggestions.length ? suggestions.map((song) => <Track key={song.id} song={song} />) : <Label style={{ marginTop: 12 }}>{ui.catalogueError || 'Cargando música…'}</Label>}
          </View>
        </>
      ) : null}

      {results.state === 'results' ? <Chips options={resultTabs} selected={category} change={setCategory} /> : null}
      {ui.searching && !browsing ? <Label style={{ textAlign: 'center', marginTop: 24 }}>Buscando…</Label> : null}
      {noMatch && !ui.searching ? (
        <View style={[styles.centered, { paddingHorizontal: 16, paddingTop: results.state === 'results' ? 32 : 0 }]}>
          <View accessible={false} style={[styles.centered, { width: 160, height: 160, marginBottom: 28 }]}>
            {[152, 104, 56].map((size) => (
              <View key={size} style={[styles.centered, { position: 'absolute', width: size, height: size, borderRadius: size, borderWidth: 1.5, borderColor: p.line, backgroundColor: size === 56 ? p.inverse : 'transparent' }]}>
                {size === 56 ? <Text style={{ color: p.inverseInk, fontSize: 24 }}>−</Text> : null}
              </View>
            ))}
          </View>
          <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>No encontramos esa canción</Text>
          <Label style={{ textAlign: 'center', marginBottom: 30 }}>Prueba otro título o artista.</Label>
          <Label style={{ ...styles.eyebrow, marginBottom: 14 }}>O EXPLORA POR ÁNIMO</Label>
          <Chips options={moods.slice(1)} change={chooseMood} wrap />
        </View>
      ) : null}

      {!browsing && best ? (
        <View style={{ marginTop: 28 }}>
          <SectionTitle>Mejor resultado</SectionTitle>
          <Pressable accessibilityRole="button" onPress={() => artistResult ? ui.select(best, 'artist') : albumResult ? ui.select(best, 'album') : play(best)}
            style={[styles.resultHero, { backgroundColor: p.action }]}>
            <DesignCover song={best} size={88} radius={26} />
            <View style={styles.flex}>
              <Text style={{ fontFamily: headingFont, fontSize: 26, lineHeight: 28, color: p.onAction }}>{artistResult ? best.artist : albumResult ? best.album : best.title}</Text>
              <Label style={{ color: p.actionMeta, marginTop: 4 }}>{artistResult ? 'Artista' : `${albumResult ? 'Álbum' : 'Canción'} · ${best.artist}`}</Label>
            </View>
            <View style={[styles.centered, { width: 44, height: 44, borderRadius: 22, backgroundColor: p.inverse }]}><Text style={{ color: p.inverseInk, fontSize: 18 }}>{artistResult || albumResult ? '›' : '▶'}</Text></View>
          </Pressable>

          {(category === 'Todo' || category === 'Canciones') && results.songs.length > 0 ? (
            <View style={styles.resultGroup}><SectionTitle>Canciones</SectionTitle>{results.songs.map((song) => <Track key={song.id} song={song} />)}</View>
          ) : null}
          {(category === 'Todo' || artistResult) && results.artists.length > 0 ? (
            <View style={styles.resultGroup}><SectionTitle>Artistas</SectionTitle>{results.artists.map((song) => <LinkRow key={song.id} title={song.artist} subtitle="Artista" art={<DesignCover song={song} size={56} radius={28} />} onPress={() => ui.select(song, 'artist')} />)}</View>
          ) : null}
          {(category === 'Todo' || albumResult) && results.albums.length > 0 ? (
            <View style={styles.resultGroup}><SectionTitle>Álbumes</SectionTitle>{results.albums.map((song) => <LinkRow key={song.id} title={song.album} subtitle={song.artist} art={<DesignCover song={song} size={56} radius={18} />} onPress={() => ui.select(song, 'album')} />)}</View>
          ) : null}
        </View>
      ) : null}
    </Page>
  );
}

function LinkRow({ title, subtitle, art, onPress }: { title: string; subtitle: string; art: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.inline, { gap: 16, paddingVertical: 7 }]}>
      {art}
      <View style={styles.flex}><BodyTitle>{title}</BodyTitle><Label style={styles.meta}>{subtitle}</Label></View>
      <Label style={{ fontSize: 24 }}>›</Label>
    </Pressable>
  );
}

function DetailTrack({ song, index, artwork }: { song: Song; index: number; artwork?: boolean }) {
  const ui = useUI();
  const p = useDiscoveryColors();
  const play = useOpenPlayer();
  const liked = ui.favorites.includes(song.id);
  return (
    <View style={styles.inline}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Reproducir ${song.title}`} onPress={() => play(song)} style={[styles.inline, styles.flex, { minHeight: 56, paddingVertical: 5 }]}>
        <Label style={{ width: 24, textAlign: 'center' }}>{index + 1}</Label>
        {artwork ? <DesignCover song={song} size={52} radius={16} /> : null}
        <View style={styles.flex}>
          <Text numberOfLines={1} style={{ color: ui.active?.id === song.id && ui.playing ? p.highlight : p.ink, fontWeight: '600', fontSize: 15 }}>{song.title}</Text>
          <Label style={styles.meta}>{artwork ? song.album : song.artist}</Label>
        </View>
      </Pressable>
      {!artwork ? <RoundAction variant="plain" icon="⋮" label={`Más opciones de ${song.title}`} onPress={() => Alert.alert(song.title, song.artist, [{ text: liked ? 'Quitar de favoritos' : 'Guardar en favoritos', onPress: () => ui.like(song) }, { text: 'Cerrar', style: 'cancel' }])} /> : null}
    </View>
  );
}

function Artist() {
  const ui = useUI();
  const p = useDiscoveryColors();
  const play = useOpenPlayer();
  const selected = ui.selected;
  const artist = selected?.artist ?? '';
  const [tracks, setTracks] = useState<Song[]>(selected ? [selected] : []);
  useEffect(() => {
    let alive = true;
    ui.findSongs(artist).then((songs) => {
      const own = songs.filter((song) => song.artist === artist);
      if (alive && own.length) setTracks(own);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [artist]); // eslint-disable-line react-hooks/exhaustive-deps
  const popular = tracks.slice(0, 5);
  return (
    <Page>
      <View style={[styles.artistHero, { backgroundColor: p.action }]}>
        <ArtistMotif />
        <RoundAction icon="‹" label="Volver" onPress={ui.back} />
        <View>
          <Label style={{ ...styles.eyebrow, color: p.actionMeta }}>ARTISTA</Label>
          <Text accessibilityRole="header" style={{ color: p.onAction, fontFamily: headingFont, fontSize: 46, lineHeight: 52, letterSpacing: -1 }}>{artist}</Text>
        </View>
      </View>
      <View style={[styles.spread, { marginBottom: 28 }]}>
        <Label>{tracks.length === 1 ? '1 canción' : `${tracks.length} canciones`}</Label>
        <RoundAction icon="▶" label={`Reproducir canciones de ${artist}`} size={60} variant="filled" onPress={() => tracks[0] && play(tracks[0])} />
      </View>
      <SectionTitle>Populares</SectionTitle>
      <View style={styles.resultGroup}>{popular.map((song, index) => <DetailTrack key={song.id} song={song} index={index} artwork />)}</View>
      <SectionTitle>Álbumes</SectionTitle>
      <View style={{ marginTop: 14 }}><CoverStrip songs={uniqueAlbums(tracks)} showArtist={false} /></View>
    </Page>
  );
}

function Album() {
  const ui = useUI();
  const p = useDiscoveryColors();
  const play = useOpenPlayer();
  const album = ui.selected as Song;
  const [tracks, setTracks] = useState<Song[]>([album]);
  useEffect(() => {
    let alive = true;
    ui.findSongs(album.artist).then((songs) => {
      const collection = songs.filter((song) => song.album === album.album && song.artist === album.artist);
      if (alive && collection.length) setTracks(collection);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [album.album, album.artist]); // eslint-disable-line react-hooks/exhaustive-deps
  async function share() {
    try {
      await Share.share({ message: `${album.album} · ${album.artist} en Musa` });
    } catch {
      ui.notify('No se pudo compartir el álbum.');
    }
  }
  return (
    <Page>
      <View style={[styles.spread, { marginBottom: 20 }]}>
        <RoundAction icon="‹" label="Volver" onPress={ui.back} />
        <RoundAction icon="…" label="Más opciones" onPress={() => Alert.alert(album.album, album.artist, [{ text: 'Ver artista', onPress: () => ui.select(album, 'artist') }, { text: 'Cerrar', style: 'cancel' }])} />
      </View>
      <View style={[styles.centered, { marginBottom: 16 }]}>
        <DesignCover song={album} size={232} radius={36} />
        <Text accessibilityRole="header" style={{ color: p.ink, fontFamily: headingFont, fontSize: 34, letterSpacing: -.5, textAlign: 'center', marginTop: 22 }}>{album.album}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Ver a ${album.artist}`} onPress={() => ui.select(album, 'artist')} hitSlop={8}>
          <Label style={{ marginTop: 5 }}><Text style={{ color: p.highlight, fontWeight: '600' }}>{album.artist}</Text> · Álbum</Label>
        </Pressable>
      </View>
      <View style={[styles.spread, { marginBottom: 18 }]}>
        <View style={styles.inline}>
          <RoundAction variant="plain" icon="⇧" label="Compartir álbum" onPress={() => void share()} />
        </View>
        <View style={styles.inline}>
          <RoundAction variant="plain" icon="⤨" label="Aleatorio" onPress={() => play(tracks[Math.floor(Math.random() * tracks.length)])} />
          <RoundAction variant="filled" icon="▶" label="Reproducir álbum" size={60} onPress={() => play(tracks[0])} />
        </View>
      </View>
      {tracks.map((song, index) => <DetailTrack key={song.id} song={song} index={index} />)}
    </Page>
  );
}

function Favorites() {
  const ui = useUI();
  const p = useDiscoveryColors();
  const play = useOpenPlayer();
  const favorites = ui.favoriteSongs;
  return (
    <Page>
      <Title>Tus favoritos</Title>
      <Label style={{ marginBottom: 28 }}>Canciones que se quedan contigo.</Label>
      <Pressable accessibilityRole="button" accessibilityLabel="Reproducir Hechas para ti" accessibilityState={{ disabled: !favorites.length }} disabled={!favorites.length}
        onPress={() => play(favorites[0])} style={[styles.collectionHero, { backgroundColor: p.action }]}>
        <View pointerEvents="none" style={{ position: 'absolute', right: -70, top: -60 }}><RecordRings size={200} color={p.actionMeta} /></View>
        <View style={[styles.centered, { width: 72, height: 72, borderRadius: 24, backgroundColor: p.actionMeta }]}><Text style={{ color: p.inverseInk, fontSize: 32 }}>♥</Text></View>
        <View style={styles.flex}>
          <Label style={{ ...styles.eyebrow, color: p.actionMeta }}>TU COLECCIÓN</Label>
          <Text style={{ fontFamily: headingFont, color: p.onAction, fontSize: 24 }}>Hechas para ti</Text>
          <Label style={{ color: p.actionMeta }}>{favorites.length} {favorites.length === 1 ? 'canción' : 'canciones'}</Label>
        </View>
        <View style={[styles.centered, { width: 48, height: 48, borderRadius: 24, backgroundColor: p.inverse }]}><Text style={{ color: p.inverseInk, fontSize: 17 }}>▶</Text></View>
      </Pressable>
      {favorites.length ? favorites.map((song) => <Track key={song.id} song={song} />) : <Label style={{ textAlign: 'center' }}>Guarda una canción con el corazón para verla aquí.</Label>}
      <Pressable accessibilityRole="button" style={[styles.spread, { minHeight: 56, marginTop: 20, paddingHorizontal: 20, backgroundColor: p.soft, borderRadius: 24 }]} onPress={() => ui.go('search')}>
        <BodyTitle>Explorar canciones</BodyTitle>
        <Label style={{ color: p.highlight, fontSize: 20 }}>↗</Label>
      </Pressable>
    </Page>
  );
}

function Library() {
  const ui = useUI();
  const p = useDiscoveryColors();
  const [tab, setTab] = useState<(typeof libraryTabs)[number]>('Listas');
  const favorites = ui.favoriteSongs;
  const albums = uniqueAlbums(favorites);
  const artists = distinctBy(favorites, (song) => song.artist);
  const [name, setName] = useState('');
  async function create() {
    if (await ui.createPlaylist(name)) setName('');
  }
  return (
    <Page>
      <Title>Tu biblioteca</Title>
      <Chips options={libraryTabs} selected={tab} change={setTab} />
      <View style={{ marginTop: 24 }}>
        {tab === 'Listas' ? (
          <>
            <LinkRow title="Hechas para ti" subtitle={`Favoritos · ${favorites.length} ${favorites.length === 1 ? 'canción' : 'canciones'}`}
              art={<View style={[styles.centered, styles.listCover, { backgroundColor: p.highlight }]}><Text style={{ color: p.onAction, fontSize: 26 }}>♥</Text></View>} onPress={() => ui.go('favorites')} />
            {ui.playlists.map((list) => <LinkRow key={list.id} title={list.name} subtitle={`Lista · ${list.trackCount} ${list.trackCount === 1 ? 'canción' : 'canciones'}`}
              art={<PlaylistCover artworkUrl={list.artworkUrl} />} onPress={() => ui.openPlaylist(list.id)} />)}
            <View style={[styles.inline, { gap: 10, marginTop: 16 }]}>
              <Field value={name} onChangeText={setName} placeholder="Nombre de la nueva lista" style={{ flex: 1 }} />
              <Button label="Crear" onPress={() => void create()} />
            </View>
          </>
        ) : null}
        {tab !== 'Listas' && !favorites.length ? <Label>Guarda canciones para armar tu biblioteca.</Label> : null}
        {tab === 'Álbumes' ? albums.map((song) => <LinkRow key={song.id} title={song.album} subtitle={song.artist} art={<DesignCover song={song} size={64} radius={20} />} onPress={() => ui.select(song, 'album')} />) : null}
        {tab === 'Artistas' ? artists.map((song) => <LinkRow key={song.id} title={song.artist} subtitle="Artista" art={<DesignCover song={song} size={64} radius={32} />} onPress={() => ui.select(song, 'artist')} />) : null}
      </View>
    </Page>
  );
}

function PlaylistCover({ artworkUrl, size = 64 }: { artworkUrl?: string | null; size?: number }) {
  const p = useDiscoveryColors();
  return (
    <View style={[styles.centered, { width: size, height: size, borderRadius: size * .3, backgroundColor: p.action, overflow: 'hidden' }]}>
      {artworkUrl ? <Image accessible={false} source={{ uri: artworkUrl }} style={{ width: size, height: size }} /> : <Text style={{ color: p.onAction, fontSize: size * .4 }}>♫</Text>}
    </View>
  );
}

function PlaylistPage() {
  const ui = useUI();
  const play = useOpenPlayer();
  const detail = ui.playlist;
  if (!detail) return <Page back><Label>Cargando la lista…</Label></Page>;
  const { playlist, songs } = detail;
  function remove() {
    Alert.alert('Eliminar lista', `¿Eliminar “${playlist.name}”?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => void ui.deletePlaylist(playlist.id) },
    ]);
  }
  return (
    <Page back>
      <View style={{ alignItems: 'center', marginTop: 12 }}><PlaylistCover artworkUrl={playlist.artworkUrl} size={180} /></View>
      <Title>{playlist.name}</Title>
      <Label>{songs.length} {songs.length === 1 ? 'canción' : 'canciones'}{playlist.description ? ` · ${playlist.description}` : ''}</Label>
      <View style={[styles.inline, { gap: 10, marginVertical: 16 }]}>
        {songs.length ? <Button label="▶  Reproducir" onPress={() => play(songs[0], songs)} /> : null}
        <Button label="Eliminar" secondary onPress={remove} />
      </View>
      {songs.length ? songs.map((song) => (
        <View key={song.id} style={styles.inline}>
          <View style={styles.flex}><Track song={song} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${song.title} de la lista`} onPress={() => void ui.removeFromPlaylist(playlist.id, song.id)} style={{ padding: 10 }}>
            <Label style={{ fontSize: 20 }}>×</Label>
          </Pressable>
        </View>
      )) : <Label>Todavía está vacía. Abrí una canción y usá “+ Lista” para sumarla.</Label>}
    </Page>
  );
}

export function DiscoveryScreen({ ui }: ScreenProps) {
  switch (ui.screen) {
    case 'home': return <Home />;
    case 'search': return <Search />;
    case 'artist': return ui.selected ? <Artist key={ui.selected.artist} /> : null;
    case 'album': return ui.selected ? <Album /> : null;
    case 'favorites': return <Favorites />;
    case 'library': return <Library />;
    case 'playlist': return <PlaylistPage />;
    default: return null;
  }
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', justifyContent: 'center' },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1, minWidth: 0 },
  sectionTitle: { fontSize: 19, fontWeight: '600' },
  eyebrow: { fontSize: 11, fontWeight: '600', letterSpacing: 2 },
  meta: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  homeHero: { minHeight: 196, padding: 24, borderRadius: 28, justifyContent: 'space-between', gap: 10, overflow: 'hidden', marginTop: 8, marginBottom: 38 },
  artistHero: { minHeight: 282, marginTop: -24, marginHorizontal: -24, marginBottom: 24, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden', paddingHorizontal: 24, paddingTop: 24, paddingBottom: 28, justifyContent: 'space-between' },
  collectionHero: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, borderRadius: 28, overflow: 'hidden', marginBottom: 24 },
  resultHero: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 28, marginTop: 14, marginBottom: 28 },
  resultGroup: { gap: 5, marginBottom: 20 },
  listCover: { width: 64, height: 64, borderRadius: 20 },
  bleed: { marginHorizontal: -24 },
  horizontal: { gap: 9, paddingHorizontal: 24 },
  chipWrap: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 19, paddingVertical: 8, borderRadius: 22 },
  searchField: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 28, minHeight: 56, paddingLeft: 20, paddingRight: 6 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 0, paddingVertical: 0, marginVertical: 0, borderWidth: 0, backgroundColor: 'transparent', fontSize: 16 },
  searchIcon: { width: 15, height: 15, borderRadius: 8, borderWidth: 1.6, marginRight: 3 },
  searchHandle: { position: 'absolute', right: -6, bottom: -2, width: 7, height: 1.6, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  emptyTitle: { textAlign: 'center', fontSize: 30, lineHeight: 35, fontFamily: headingFont, marginBottom: 10 },
});
