import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Song } from '../songs';
import { formatTime } from '../api';
import { albumId, routeHref } from './model';
import type { Page } from './model';
import { useMusa } from './state';

const paths = {
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.5-4.5',
  heart: 'M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3z',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
  back: 'm14 5-7 7 7 7M7 12h13',
  forward: 'm9 6 6 6-6 6',
  external: 'M7 17 17 7M9 7h8v8',
  play: 'M7 5v14l13-7z',
  pause: 'M8 5v14m8-14v14',
  previous: 'M6 6v12m13 0L9 12l10-6z',
  next: 'M18 6v12M5 18l10-6-10-6z',
  shuffle: 'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c5 0 7-12 12-12h3m-4-4 4 4-4 4',
  repeat: 'M20 7h-9c-4 0-7 2-7 6m12-10 4 4-4 4M4 17h9c4 0 7-2 7-6m-12 2-4 4 4 4',
  volume: 'M3 9v6h4l5 4V5L7 9zm12 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',
  mute: 'M3 9v6h4l5 4V5L7 9zm13 0 5 6m0-6-5 6',
  queue: 'M4 6h16M4 11h16M4 16h11m2 0 4 3-4 3z',
  share: 'M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2',
  close: 'm6 6 12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  note: 'M9 17V6l11-2v11M9 17c0 1.6-1.5 3-3.3 3S3 19.1 3 18s1.3-2 3-2 3 .3 3 1zm11-2c0 1.6-1.5 3-3.3 3S14 17.1 14 16s1.3-2 3-2 3 .3 3 1z',
  settings: 'M10 3h4l.6 2.6 1.3.6 2.4-1.4 2.9 2.9-1.4 2.4.6 1.3L23 12v2l-2.6.6-.6 1.3 1.4 2.4-2.9 2.9-2.4-1.4-1.3.6L14 23h-4l-.6-2.6-1.3-.6-2.4 1.4-2.9-2.9 1.4-2.4-.6-1.3L1 14v-2l2.6-.6.6-1.3-1.4-2.4 2.9-2.9 2.4 1.4 1.3-.6zM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  library: 'M4 5v15m5-15v15m5-14 5 13',
  music: 'M9 18V5l10-2v12M9 18c0 4-6 4-6 1s6-4 6-1zm10-3c0 4-6 4-6 1s6-4 6-1z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22, solid = false }: { name: IconName; size?: number; solid?: boolean }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={solid ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'pause' ? 2.8 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function Link({ page, id, children, className, label }: {
  page: Page; id?: string; children: ReactNode; className?: string; label?: string;
}) {
  return <a href={routeHref(page, id)} className={className} aria-label={label}>{children}</a>;
}

export function FrameTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <header className="frame-title"><h1>{children}</h1>{action}</header>;
}

export function Back({ page, id, children = 'Volver' }: { page: Page; id?: string; children?: ReactNode }) {
  return <Link page={page} id={id} className="back-link"><Icon name="back" size={18} />{children}</Link>;
}

export function ArtTile({ song, className = '' }: { song: Pick<Song, 'color' | 'sign' | 'artworkUrl'>; className?: string }) {
  return <span className={`art ${className}`} style={{ background: song.color }} aria-hidden="true">
    <b>{song.sign}</b>
    {song.artworkUrl && <img src={song.artworkUrl} alt="" loading="lazy" />}
  </span>;
}

export function IconButton({ icon, label, solid, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName; label: string; solid?: boolean;
}) {
  return <button type="button" {...props} className={`icon-button ${props.className ?? ''}`} aria-label={label} title={label}><Icon name={icon} solid={solid} /></button>;
}

export function Heart({ song }: { song: Song }) {
  const { favorites, like } = useMusa();
  const liked = favorites.includes(song.id);
  return <IconButton className="heart" icon="heart" solid={liked} aria-pressed={liked} label={liked ? 'Quitar de favoritos' : 'Guardar en favoritos'} onClick={() => like(song)} />;
}

export function Brand({ page = 'home' }: { page?: Page }) {
  return <Link page={page} className="brand" label="Musa, ir al inicio"><span className="brand-mark" aria-hidden="true"><span><i /><i /><i /></span></span><strong>musa</strong></Link>;
}

export function Rings({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 420 420" className={`rings ${className}`}><circle cx="210" cy="210" r="204" strokeOpacity=".14" /><circle cx="210" cy="210" r="158" strokeOpacity=".18" /><circle cx="210" cy="210" r="112" strokeOpacity=".22" /><circle className="ring-core" cx="210" cy="210" r="62" /></svg>;
}

const navigation: { page: Page; label: string; icon: IconName; section: Page[] }[] = [
  { page: 'home', label: 'Inicio', icon: 'home', section: ['home'] },
  { page: 'search', label: 'Buscar', icon: 'search', section: ['search', 'artist', 'album'] },
  { page: 'favorites', label: 'Favoritos', icon: 'heart', section: ['favorites', 'library', 'playlist'] },
  { page: 'profile', label: 'Perfil', icon: 'profile', section: ['profile', 'settings'] },
];

export function Sidebar() {
  const { route, favorites } = useMusa();
  return <aside className="sidebar">
    <Brand />
    <nav aria-label="Navegación principal">
      {navigation.map(({ page, label, icon, section }) => <a key={page} href={routeHref(page)} aria-current={section.includes(route.page) ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a>)}
    </nav>
    <div className="side-collection">
      <p className="eyebrow">TU COLECCIÓN</p>
      <Link page="favorites" className="side-favorites"><span className="side-cover"><Icon name="heart" size={20} solid /></span><span><strong>Hechas para ti</strong><small>{favorites.length} {favorites.length === 1 ? 'canción' : 'canciones'}</small></span></Link>
      <Link page="library" className="side-library"><Icon name="library" size={19} />Tu biblioteca</Link>
    </div>
  </aside>;
}

export function MoodPills<T extends string>({ values, current, onSelect }: { values: readonly T[]; current: T; onSelect: (value: T) => void }) {
  return <div className="pills">{values.map((value) => <button key={value} type="button" aria-pressed={value === current} onClick={() => onSelect(value)}>{value}</button>)}</div>;
}

export function TrackTable({ songs, mode = 'full', onRemove }: { songs: Song[]; mode?: 'full' | 'album' | 'compact'; onRemove?: (song: Song) => void }) {
  const { active, duration, playCollection, navigate } = useMusa();
  return <div className={`track-table track-table-${mode} ${onRemove ? 'track-table-removable' : ''}`}>
    {mode !== 'compact' && <div className="track-grid track-header" aria-hidden="true"><span>#</span><span>TÍTULO</span>{mode === 'full' && <span className="track-album">ÁLBUM</span>}<span>TIEMPO</span><span /></div>}
    {songs.map((track, index) => (
      <div key={track.id} className={`track-grid track-row ${track.id === active?.id ? 'current' : ''}`}>
        {mode !== 'compact' && <span className="track-index">{index + 1}</span>}
        <button type="button" className="track-main" onClick={() => { playCollection(songs, index); navigate('now-playing'); }}>
          {mode !== 'album' && <ArtTile song={track} />}
          <span><strong>{track.title}</strong><small>{track.artist}{mode === 'compact' ? ` · ${track.album}` : ''}</small></span>
        </button>
        {mode === 'full' && <Link className="track-album" page="album" id={albumId(track)}>{track.album}</Link>}
        <span className="track-duration">{track.id === active?.id && duration > 0 ? formatTime(duration) : ''}</span>
        {onRemove ? <span className="track-actions"><Heart song={track} /><IconButton icon="close" label={`Quitar ${track.title} de la lista`} onClick={() => onRemove(track)} /></span> : <Heart song={track} />}
      </div>
    ))}
  </div>;
}

export function CoverCard({ song, title, subtitle, page, id, round }: { song: Song; title: string; subtitle: string; page: Page; id?: string; round?: boolean }) {
  return <Link page={page} id={id} className={`cover-card ${round ? 'round-cover' : ''}`}><ArtTile song={song} /><strong>{title}</strong><small>{subtitle}</small></Link>;
}

export function Empty({ title, subtitle, icon = 'search' }: { title: string; subtitle: string; icon?: IconName }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={36} /></span><h2>{title}</h2><p>{subtitle}</p></div>;
}

export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`avatar ${className}`} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>;
}
