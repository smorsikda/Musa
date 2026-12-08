import { Avatar, Back, FrameTitle, Icon, Link } from '../ui';
import { useMusa } from '../state';

export function Profile() {
  const { user, favoriteSongs } = useMusa();
  const name = user?.displayName ?? '';
  const artists = new Set(favoriteSongs.map((song) => song.artist)).size;
  return <>
    <FrameTitle action={<Link page="settings" label="Ajustes" className="icon-button soft"><Icon name="settings" /></Link>}>Tu perfil</FrameTitle>
    <div className="profile-card">
      <Avatar name={name} className="xl" />
      <h2>{name}</h2>
      <small style={{ marginTop: 6 }}>@{user?.username}</small>
      <nav className="stats" aria-label="Resumen del perfil">
        <Link page="favorites"><strong>{favoriteSongs.length}</strong><span>FAVORITOS</span></Link>
        <Link page="library"><strong>{artists}</strong><span>ARTISTAS</span></Link>
      </nav>
    </div>
  </>;
}

export function Settings() {
  const { user, dark, changeTheme, logout } = useMusa();
  const line = (label: string, value: string) => <div className="list-line"><span>{label}</span><small>{value}</small></div>;
  return <>
    <Back page="profile">Perfil</Back>
    <FrameTitle>Ajustes</FrameTitle>
    <div className="form-narrow" style={{ maxWidth: 640 }}>
      <p className="eyebrow">CUENTA</p>
      <div className="list-group">
        {line('Nombre', user?.displayName ?? '')}
        {line('Usuario', '@' + (user?.username ?? ''))}
        {line('Correo', user?.email ?? '')}
      </div>
      <p className="eyebrow">APARIENCIA</p>
      <div className="segmented" role="group" aria-label="Apariencia">
        {([['light', 'Claro'], ['dark', 'Oscuro']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={dark === (value === 'dark')} onClick={() => { void changeTheme(value); }}>{label}</button>)}
      </div>
      <button type="button" className="btn outline" style={{ marginTop: 12 }} onClick={() => { void logout(); }}>Cerrar sesión</button>
    </div>
  </>;
}
