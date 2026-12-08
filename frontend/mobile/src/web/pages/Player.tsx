import type { Song } from '../../songs';
import { formatTime } from '../../api';
import { ArtTile, Back, Heart, Icon, IconButton, Link } from '../ui';
import { useMusa } from '../state';

function Progress() {
  const { duration, position, seek } = useMusa();
  return <div className="progress">
    <input type="range" min={0} max={Math.max(duration, 1)} value={Math.min(position, Math.max(duration, 1))} aria-label="Posición de la canción" onChange={(event) => seek(Number(event.target.value))} />
    <div><span>{formatTime(position)}</span><span>{duration > 0 ? formatTime(duration) : '—:—'}</span></div>
  </div>;
}

function Transport() {
  const { playing, toggle, next, previous, shuffle, setShuffle, repeat, setRepeat } = useMusa();
  return <div className="transport">
    <IconButton icon="shuffle" label="Aleatorio" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)} />
    <IconButton icon="previous" label="Anterior" solid onClick={previous} />
    <IconButton className="play" icon={playing ? 'pause' : 'play'} solid={!playing} label={playing ? 'Pausar' : 'Reproducir'} onClick={toggle} />
    <IconButton icon="next" label="Siguiente" solid onClick={next} />
    <IconButton icon="repeat" label="Repetir" aria-pressed={repeat} onClick={() => setRepeat(!repeat)} />
  </div>;
}

function NoSong() {
  return <div className="record"><header className="record-top"><Back page="home">Volver</Back></header><p className="lead">Elige una canción para empezar a escuchar.</p></div>;
}

function AddToPlaylist({ song }: { song: Song }) {
  const { playlists, addToPlaylist } = useMusa();
  if (!playlists.length) return <Link page="library">Crear lista</Link>;
  return <select className="add-to-list" value="" aria-label="Agregar a lista" onChange={(event) => { if (event.target.value) void addToPlaylist(event.target.value, song); }}>
    <option value="">+ Agregar a lista</option>
    {playlists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
  </select>;
}

export function NowPlaying() {
  const { active, queue, buffering } = useMusa();
  if (!active) return <NoSong />;
  return <div className="record">
    <header className="record-top">
      <Back page="home">Volver</Back>
      <div><span className="eyebrow">REPRODUCIENDO</span><strong>{buffering ? 'Cargando…' : 'Musa'}</strong></div>
      <Link page="artist" id={active.artist} className="btn soft small">Ver artista</Link>
    </header>
    <div className="record-body">
      <div>
        <ArtTile song={active} className="art-xl" />
        <div className="title-row">
          <div><h1>{active.title}</h1><p>{active.artist}</p></div>
          <Heart song={active} />
        </div>
        <Progress />
        <Transport />
        <nav className="record-links"><Link page="queue">Cola</Link><AddToPlaylist song={active} /></nav>
      </div>
      <div>
        <div className="section-head"><h2>A continuación</h2><small>{queue.length === 1 ? '1 canción' : `${queue.length} canciones`}</small></div>
        {queue.length === 0 && <small>La cola está vacía.</small>}
        <QueueList songs={queue} />
      </div>
    </div>
  </div>;
}

function QueueList({ songs, removable = false }: { songs: Song[]; removable?: boolean }) {
  const { queue, setQueue } = useMusa();
  const jump = (song: Song) => setQueue([song, ...queue.filter((item) => item.id !== song.id)]);
  return <>{songs.map((song) => <div key={song.id} className="queue-row">
    <button type="button" onClick={() => jump(song)} aria-label={`Poner ${song.title} a continuación`}>
      <ArtTile song={song} />
      <span><strong>{song.title}</strong><small>{song.artist}</small></span>
    </button>
    {removable && <IconButton icon="close" label={`Quitar ${song.title} de la cola`} onClick={() => setQueue(queue.filter((item) => item.id !== song.id))} />}
  </div>)}</>;
}

export function Queue() {
  const { active, queue, setQueue } = useMusa();
  if (!active) return <NoSong />;
  return <div className="record">
    <header className="record-top">
      <Back page="now-playing">Volver</Back>
      <h1 className="display" style={{ fontSize: 32 }}>Cola</h1>
      <button type="button" className="btn soft small" onClick={() => setQueue([])}>Limpiar cola</button>
    </header>
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <p className="eyebrow" style={{ marginBottom: 12 }}>SONANDO AHORA</p>
      <div className="queue-row now"><ArtTile song={active} /><span style={{ flex: 1 }}><strong>{active.title}</strong><small>{active.artist}</small></span></div>
      <div className="section-head" style={{ marginTop: 28 }}><p className="eyebrow">A CONTINUACIÓN</p><small>{queue.length === 1 ? '1 canción' : `${queue.length} canciones`}</small></div>
      {queue.length === 0 && <small>La cola está vacía.</small>}
      <QueueList songs={queue} removable />
    </div>
  </div>;
}

export function PlayerBar() {
  const { active, playing, toggle, next, previous, shuffle, setShuffle, repeat, setRepeat, position, duration, seek, volume, setVolume } = useMusa();
  if (!active) return null;
  return <footer className="player-bar">
    <div className="player-now">
      <Link page="now-playing" label={`${active.title}, ${active.artist}. Abrir reproductor`}><ArtTile song={active} /><span><strong>{active.title}</strong><small>{active.artist}</small></span></Link>
      <Heart song={active} />
    </div>
    <div className="player-center">
      <div className="controls">
        <IconButton icon="shuffle" label="Aleatorio" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)} />
        <IconButton icon="previous" label="Anterior" solid onClick={previous} />
        <IconButton className="play" icon={playing ? 'pause' : 'play'} solid={!playing} label={playing ? 'Pausar' : 'Reproducir'} onClick={toggle} />
        <IconButton icon="next" label="Siguiente" solid onClick={next} />
        <IconButton icon="repeat" label="Repetir" aria-pressed={repeat} onClick={() => setRepeat(!repeat)} />
      </div>
      <div className="player-scrub">
        <span>{formatTime(position)}</span>
        <input type="range" min={0} max={Math.max(duration, 1)} value={Math.min(position, Math.max(duration, 1))} aria-label="Posición de la canción" onChange={(event) => seek(Number(event.target.value))} />
        <span>{duration > 0 ? formatTime(duration) : '—:—'}</span>
      </div>
    </div>
    <div className="player-end">
      <Link page="queue" label="Cola de reproducción" className="icon-button"><Icon name="queue" /></Link>
      <IconButton icon={volume === 0 ? 'mute' : 'volume'} label={volume === 0 ? 'Activar sonido' : 'Silenciar'} onClick={() => setVolume(volume === 0 ? .75 : 0)} />
      <input type="range" min={0} max={100} value={Math.round(volume * 100)} aria-label={`Volumen al ${Math.round(volume * 100)} %`} onChange={(event) => setVolume(Number(event.target.value) / 100)} />
    </div>
  </footer>;
}
