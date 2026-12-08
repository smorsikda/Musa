import type { ReactNode } from 'react';
import './src/web/styles.css';
import type { Page } from './src/web/model';
import { MusaProvider, useMusa } from './src/web/state';
import { Sidebar } from './src/web/ui';
import { Login, Onboarding, Signup } from './src/web/pages/Access';
import { Profile, Settings } from './src/web/pages/Account';
import { Album, Artist, Favorites, Home, Library, Playlist, Search } from './src/web/pages/Browse';
import { NowPlaying, PlayerBar, Queue } from './src/web/pages/Player';

const standalone: Partial<Record<Page, () => ReactNode>> = {
  login: Login, signup: Signup, onboarding: Onboarding, 'now-playing': NowPlaying, queue: Queue,
};
const inShell: Partial<Record<Page, () => ReactNode>> = {
  home: Home, search: Search, album: Album, artist: Artist, favorites: Favorites, library: Library, playlist: Playlist,
  profile: Profile, settings: Settings,
};

function Routes() {
  const { route, dark, notice, setNotice, booting, active } = useMusa();
  if (booting) return <div className="musa" data-theme={dark ? 'dark' : 'light'} aria-busy="true" />;
  const Standalone = standalone[route.page];
  const Content = inShell[route.page] ?? Home;
  return <div className="musa" data-theme={dark ? 'dark' : 'light'} data-player={active ? 'on' : 'off'}>
    {Standalone ? <Standalone /> : <>
      <div className="shell"><Sidebar /><main className="main"><Content /></main></div>
      <PlayerBar />
    </>}
    {notice && <button type="button" className="toast" role="alert" onClick={() => setNotice('')}>{notice}</button>}
  </div>;
}

export default function App() {
  return <MusaProvider><Routes /></MusaProvider>;
}
