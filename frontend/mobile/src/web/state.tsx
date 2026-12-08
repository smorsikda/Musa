import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Song } from '../songs';
import type { AuthInput, SocialProvider } from '../api';
import { useMusa as useMusaData } from '../useMusa';
import { parseRoute, routeHref } from './model';
import type { Page, Route } from './model';

const publicPages: Page[] = ['login', 'signup'];

function readRoute(): Route {
  return typeof window === 'undefined' ? { page: 'home', id: '' } : parseRoute(window.location.hash);
}

function useMusaState() {
  const data = useMusaData();
  const [route, setRoute] = useState(readRoute);
  const { user, booting, setQuery, openPlaylist } = data;

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => { setQuery(route.page === 'search' ? route.id : ''); }, [route.page, route.id, setQuery]);

  useEffect(() => { if (user && route.page === 'playlist' && route.id) void openPlaylist(route.id); }, [user, route.page, route.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const pageLabels: Record<Page, string> = {
      home: 'Inicio', search: 'Buscar', album: 'Álbum', artist: 'Artista', favorites: 'Favoritos',
      library: 'Tu biblioteca', playlist: 'Lista', profile: 'Tu perfil', settings: 'Ajustes', login: 'Iniciar sesión',
      signup: 'Crear cuenta', onboarding: 'Tus gustos', 'now-playing': 'Reproduciendo', queue: 'Cola',
    };
    document.title = `${pageLabels[route.page]} · Musa`;
  }, [route.page]);

  function navigate(page: Page, id = '') {
    window.location.hash = routeHref(page, id);
    setRoute({ page, id });
  }

  function replaceSearch(input: string) {
    const url = routeHref('search', input);
    if (window.location.hash !== url) window.history.replaceState(null, '', url);
    setRoute({ page: 'search', id: input });
  }

  const page: Page = booting ? route.page : user ? (publicPages.includes(route.page) ? 'home' : route.page) : (publicPages.includes(route.page) ? route.page : 'login');

  async function authenticate(mode: 'login' | 'register', input: AuthInput) {
    if (await data.authenticate(mode, input)) navigate(mode === 'register' ? 'onboarding' : 'home');
  }

  async function verifyEmail(code: string) {
    if (await data.verifyEmail(code)) navigate('onboarding');
  }

  async function authenticateSocial(provider: SocialProvider, credential: string) {
    if (await data.authenticateSocial(provider, credential)) navigate('home');
  }

  async function deletePlaylist(id: string) {
    if (await data.deletePlaylist(id)) navigate('library');
  }

  async function logout() {
    await data.logout();
    navigate('login');
  }

  return {
    ...data, route: { ...route, page }, navigate, replaceSearch, authenticate, verifyEmail, authenticateSocial, deletePlaylist, logout,
    dark: data.themeMode === 'dark',
    favorites: data.favoriteSongs.map(({ id }) => id),
    playCollection: (songs: Song[], index = 0) => data.play(songs[index], songs),
  };
}

const MusaContext = createContext<ReturnType<typeof useMusaState> | null>(null);

export function MusaProvider({ children }: { children: ReactNode }) {
  const state = useMusaState();
  return <MusaContext.Provider value={state}>{children}</MusaContext.Provider>;
}

export function useMusa() {
  const state = useContext(MusaContext);
  if (!state) throw new Error('Missing MusaProvider');
  return state;
}
