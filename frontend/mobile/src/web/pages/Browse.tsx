import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Song } from '../../songs';
import { albumId, distinctBy, moods, moodTerms, parseAlbumId } from '../model';
import type { Mood } from '../model';
import { ArtTile, Back, CoverCard, Empty, FrameTitle, Icon, IconButton, Link, MoodPills, Rings, TrackTable } from '../ui';
import { useMusa } from '../state';

const searchTabs = ['Todo', 'Canciones', 'Artistas', 'Álbumes'] as const;

function useFound(term: string, keep: (song: Song) => boolean) {
  const { findSongs } = useMusa();
  const [songs, setSongs] = useState<Song[] | null>(null);
  useEffect(() => {
    let alive = true;
    setSongs(null);
    if (!term) { setSongs([]); return; }
    findSongs(term).then((found) => { if (alive) setSongs(found.filter(keep)); }).catch(() => { if (alive) setSongs([]); });
    return () => { alive = false; };
  }, [term, findSongs]); // eslint-disable-line react-hooks/exhaustive-deps
  return songs;
}

function SearchBox({ value, onChange, onClear }: { value: string; onChange: (value: string) => void; onClear?: () => void }) {
  return <label className="search-box">
    <Icon name="search" size={24} />
    <input type="search" value={value} onChange={(event) => onChange(event.target.value)} aria-label="Buscar canciones, artistas o álbumes" placeholder="Canción, artista o álbum" />
    {value && onClear && <IconButton icon="close" label="Borrar búsqueda" onClick={onClear} />}
  </label>;
}

function Loading({ error }: { error?: string }) {
  return <p className="lead" style={{ marginTop: 0 }}>{error || 'Cargando música…'}</p>;
}

export function Home() {
  const { user, active, forYou, catalogue, catalogueError, navigate, playCollection } = useMusa();
  const surprise = () => {
    const pool = catalogue.filter((song) => song.id !== active?.id);
    const song = pool[Math.floor(Math.random() * pool.length)];
    if (!song) return;
    playCollection([song, ...catalogue.filter((item) => item.id !== song.id)]);
    navigate('now-playing');
  };
  return <>
    <SearchBox value="" onChange={(value) => navigate('search', value)} />
    <FrameTitle action={<Link page="profile" label="Abrir perfil" className="icon-button soft"><Icon name="profile" /></Link>}>Hola, {user?.displayName}</FrameTitle>
    <section className="hero">
      <Rings />
      <p className="eyebrow">SORPRESA</p>
      <h2>Una canción al azar</h2>
      <button type="button" className="btn" disabled={catalogue.length === 0} onClick={surprise}><Icon name="shuffle" size={18} />Reproducir</button>
    </section>
    {active && <section>
      <div className="section-head"><h2>Seguir escuchando</h2></div>
      <Link page="now-playing" className="panel"><ArtTile song={active} /><div><strong>{active.title}</strong><small>{active.artist}</small></div></Link>
    </section>}
    <section>
      <div className="section-head"><h2>Para tu momento</h2><Link page="search" className="link">Ver todo</Link></div>
      {forYou.length === 0 ? <Loading error={catalogueError} /> : <div className="cards">
        {forYou.slice(0, 8).map((track) => <CoverCard key={track.id} song={track} title={track.title} subtitle={track.artist} page="album" id={albumId(track)} />)}
      </div>}
    </section>
    {catalogue.length > 0 && <section>
      <div className="section-head"><h2>Todas las canciones</h2><small>{catalogue.length} canciones</small></div>
      <TrackTable songs={catalogue} />
    </section>}
  </>;
}

export function Search() {
  const { route, replaceSearch, results, searching, forYou, catalogueError } = useMusa();
  const [mood, setMood] = useState<Mood>('Todo');
  const [tab, setTab] = useState<typeof searchTabs[number]>('Todo');
  const query = route.id;
  const browsing = !query.trim();
  const moodSongs = useFound(mood === 'Todo' ? '' : moodTerms[mood], () => true);
  const artists = distinctBy(results, (song) => song.artist);
  const albums = distinctBy(results, albumId);
  const showSongs = tab === 'Todo' || tab === 'Canciones';
  const showArtists = tab === 'Todo' || tab === 'Artistas';
  const showAlbums = tab === 'Todo' || tab === 'Álbumes';
  const suggestions = mood === 'Todo' ? forYou : moodSongs ?? [];
  const empty = !browsing && !searching && results.length === 0;
  return <>
    <FrameTitle>Buscar</FrameTitle>
    <SearchBox value={query} onChange={replaceSearch} onClear={() => replaceSearch('')} />
    {browsing && <MoodPills values={moods} current={mood} onSelect={setMood} />}
    {!browsing && searching && <Loading error="Buscando…" />}
    {empty && <>
      <Empty title="No encontramos esa canción" subtitle="Prueba otro título o artista." />
      <p className="eyebrow">O EXPLORA POR ÁNIMO</p>
      <div className="pills">{moods.filter((name) => name !== 'Todo').map((name) => <button key={name} type="button" aria-pressed="false" onClick={() => { setMood(name); replaceSearch(''); }}>{name}</button>)}</div>
    </>}
    {!browsing && results.length > 0 && <div className="tabs pills">{searchTabs.map((name) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}</div>}
    {!browsing && results.length > 0 && tab === 'Todo' && <>
      <p className="eyebrow">MEJOR RESULTADO</p>
      <Link page="album" id={albumId(results[0])} className="best"><ArtTile song={results[0]} /><div><h2>{results[0].title}</h2><small>Canción · {results[0].artist}</small></div></Link>
    </>}
    {!browsing && showArtists && tab !== 'Todo' && artists.length > 0 && <section>
      <div className="cards">{artists.map((song) => <CoverCard key={song.artist} round song={song} title={song.artist} subtitle="Artista" page="artist" id={song.artist} />)}</div>
    </section>}
    {!browsing && showArtists && tab === 'Todo' && artists.length > 0 && <section>
      <div className="section-head"><h2>Artistas</h2></div>
      <div className="cards">{artists.slice(0, 6).map((song) => <CoverCard key={song.artist} round song={song} title={song.artist} subtitle="Artista" page="artist" id={song.artist} />)}</div>
    </section>}
    {!browsing && showAlbums && tab === 'Álbumes' && albums.length > 0 && <section>
      <div className="cards">{albums.map((song) => <CoverCard key={albumId(song)} song={song} title={song.album} subtitle={song.artist} page="album" id={albumId(song)} />)}</div>
    </section>}
    {!browsing && showSongs && results.length > 0 && <section>
      <div className="section-head"><h2>Canciones</h2></div>
      <TrackTable songs={results} />
    </section>}
    {browsing && <section>
      <div className="section-head"><h2>Recomendaciones</h2></div>
      {suggestions.length > 0 ? <TrackTable songs={suggestions} /> : mood === 'Todo' || moodSongs === null ? <Loading error={mood === 'Todo' ? catalogueError : ''} /> : <Empty title="Nada por aquí todavía" subtitle="Prueba con otro ánimo." />}
    </section>}
  </>;
}

export function Album() {
  const { route, playCollection, navigate, setShuffle, favorites, like } = useMusa();
  const { artist, album } = parseAlbumId(route.id);
  const songs = useFound(artist, (song) => song.artist === artist && song.album === album);
  if (songs === null) return <Loading />;
  if (!songs.length) return <><Back page="search" /><Empty title="No encontramos ese álbum" subtitle="Vuelve a la búsqueda para elegir otro." /></>;
  const first = songs[0];
  const allSaved = songs.every(({ id }) => favorites.includes(id));
  const start = (list: Song[]) => { playCollection(list); navigate('now-playing'); };
  return <>
    <Back page="search" />
    <div className="detail-head">
      <ArtTile song={first} className="art-lg" />
      <div>
        <p className="eyebrow">ÁLBUM</p>
        <h1>{first.album}</h1>
        <p><Link page="artist" id={first.artist}><strong>{first.artist}</strong></Link> · {songs.length} {songs.length === 1 ? 'canción' : 'canciones'}</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => start(songs)}><Icon name="play" size={18} solid />Reproducir</button>
          <button type="button" className="btn outline" onClick={() => { setShuffle(true); start(songs); }}><Icon name="shuffle" size={18} />Aleatorio</button>
          <IconButton className="soft" icon="heart" solid={allSaved} aria-pressed={allSaved} label="Guardar álbum en favoritos" onClick={() => songs.forEach((song) => { if (favorites.includes(song.id) === allSaved) like(song); })} />
        </div>
      </div>
    </div>
    <TrackTable songs={songs} mode="album" />
  </>;
}

export function Artist() {
  const { route, playCollection, navigate } = useMusa();
  const name = route.id;
  const songs = useFound(name, (song) => song.artist === name);
  if (songs === null) return <Loading />;
  if (!songs.length) return <><Back page="search" /><Empty title="No encontramos a ese artista" subtitle="Vuelve a la búsqueda para elegir otro." /></>;
  const albums = distinctBy(songs, albumId);
  return <>
    <Back page="search" />
    <div className="detail-head">
      <ArtTile song={songs[0]} className="art-lg" />
      <div>
        <p className="eyebrow">ARTISTA</p>
        <h1>{name}</h1>
        <div className="actions">
          <button type="button" className="btn" aria-label={`Reproducir canciones de ${name}`} onClick={() => { playCollection(songs); navigate('now-playing'); }}><Icon name="play" size={18} solid />Reproducir</button>
        </div>
      </div>
    </div>
    <section><div className="section-head"><h2>Populares</h2></div><TrackTable songs={songs.slice(0, 5)} /></section>
    <section><div className="section-head"><h2>Álbumes</h2></div>
      <div className="cards">{albums.map((song) => <CoverCard key={albumId(song)} song={song} title={song.album} subtitle="Álbum" page="album" id={albumId(song)} />)}</div>
    </section>
  </>;
}

export function Favorites() {
  const { favoriteSongs: songs, playCollection, navigate } = useMusa();
  return <>
    <FrameTitle>Tus favoritos</FrameTitle>
    <p className="lead">Canciones que se quedan contigo.</p>
    {songs.length === 0 ? <Empty icon="heart" title="Aún no tienes favoritos" subtitle="Toca el corazón de una canción para guardarla aquí." /> : <>
      <div className="panel">
        <span className="side-cover"><Icon name="heart" size={20} solid /></span>
        <div><p className="eyebrow">TU COLECCIÓN</p><strong>Hechas para ti</strong><small>{songs.length} {songs.length === 1 ? 'canción' : 'canciones'}</small></div>
        <button type="button" className="btn" onClick={() => { playCollection(songs); navigate('now-playing'); }}><Icon name="play" size={18} solid />Reproducir todo</button>
      </div>
      <TrackTable songs={songs} />
    </>}
    <Link page="search" className="btn outline small">Explorar canciones</Link>
  </>;
}

export function Library() {
  const { favoriteSongs, playlists, createPlaylist } = useMusa();
  const [tab, setTab] = useState<'Listas' | 'Álbumes' | 'Artistas'>('Listas');
  const [name, setName] = useState('');
  const create = async (event: FormEvent) => { event.preventDefault(); if (await createPlaylist(name)) setName(''); };
  const albums = distinctBy(favoriteSongs, albumId);
  const artists = distinctBy(favoriteSongs, (song) => song.artist);
  return <>
    <FrameTitle>Tu biblioteca</FrameTitle>
    <div className="tabs pills">{(['Listas', 'Álbumes', 'Artistas'] as const).map((name) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}</div>
    {tab === 'Listas' && <div className="cards">
      <Link page="favorites" className="cover-card"><span className="art" style={{ width: 168, height: 168, borderRadius: 28, background: '#713747' }}><Icon name="heart" size={44} solid /></span><strong>Hechas para ti</strong><small>{favoriteSongs.length} {favoriteSongs.length === 1 ? 'canción' : 'canciones'}</small></Link>
      {playlists.map((list) => <Link key={list.id} page="playlist" id={list.id} className="cover-card"><PlaylistArt url={list.artworkUrl} /><strong>{list.name}</strong><small>{list.trackCount} {list.trackCount === 1 ? 'canción' : 'canciones'}</small></Link>)}
    </div>}
    {tab === 'Listas' && <form className="create-list" onSubmit={create}>
      <input value={name} maxLength={80} placeholder="Nombre de la nueva lista" aria-label="Nombre de la nueva lista" onChange={(event) => setName(event.target.value)} />
      <button type="submit" className="btn small" disabled={!name.trim()}><Icon name="plus" size={18} />Crear lista</button>
    </form>}
    {tab !== 'Listas' && favoriteSongs.length === 0 && <Empty icon="heart" title="Tu biblioteca está vacía" subtitle="Guarda canciones para armarla." />}
    {tab === 'Álbumes' && <div className="cards">{albums.map((song) => <CoverCard key={albumId(song)} song={song} title={song.album} subtitle={song.artist} page="album" id={albumId(song)} />)}</div>}
    {tab === 'Artistas' && <div className="cards">{artists.map((song) => <CoverCard key={song.artist} round song={song} title={song.artist} subtitle="Artista" page="artist" id={song.artist} />)}</div>}
  </>;
}

function PlaylistArt({ url, className = '' }: { url?: string | null; className?: string }) {
  return <span className={`art ${className}`} style={{ background: '#49202D' }}>{url ? <img src={url} alt="" /> : <Icon name="music" size={44} />}</span>;
}

export function Playlist() {
  const { playlist, playCollection, navigate, setShuffle, deletePlaylist, removeFromPlaylist } = useMusa();
  if (!playlist) return <Loading />;
  const { playlist: info, songs } = playlist;
  const start = () => { playCollection(songs); navigate('now-playing'); };
  const remove = () => { if (window.confirm(`¿Eliminar “${info.name}”?`)) void deletePlaylist(info.id); };
  return <>
    <Back page="library">Tu biblioteca</Back>
    <div className="detail-head">
      <PlaylistArt url={info.artworkUrl} className="art-lg" />
      <div>
        <p className="eyebrow">LISTA</p>
        <h1>{info.name}</h1>
        <p>{songs.length} {songs.length === 1 ? 'canción' : 'canciones'}{info.description ? ` · ${info.description}` : ''}</p>
        <div className="actions">
          <button type="button" className="btn" disabled={!songs.length} onClick={start}><Icon name="play" size={18} solid />Reproducir</button>
          <button type="button" className="btn outline" disabled={!songs.length} onClick={() => { setShuffle(true); start(); }}><Icon name="shuffle" size={18} />Aleatorio</button>
          <button type="button" className="btn outline" onClick={remove}>Eliminar lista</button>
        </div>
      </div>
    </div>
    {songs.length ? <TrackTable songs={songs} onRemove={(song) => void removeFromPlaylist(info.id, song.id)} />
      : <Empty icon="music" title="Todavía está vacía" subtitle="Abre una canción y usa “Agregar a lista” para sumarla." />}
  </>;
}
