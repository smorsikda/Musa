import React, { useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as Google from 'expo-auth-session/providers/google';
import type { Song } from '../songs';
import type { Palette, ThemeMode } from '../theme';
import { Brand } from '../components/Brand';
import { Cover, SongRow } from '../components/SongRow';

export type AuthInput = { displayName?: string; username?: string; email: string; password: string };
export type SocialProvider = 'google' | 'facebook';
export type VerificationState = { email: string; verificationCode?: string; deliveryPending?: boolean } | null;
type AuthProps = {
  colors: Palette; mode: 'login' | 'register'; setMode: (v: 'login' | 'register') => void;
  onSubmit: (v: AuthInput) => Promise<void>; onVerify: (email: string, code: string) => Promise<void>;
  onResend: (email: string) => Promise<void>; onSocial: (provider: SocialProvider, credential: string) => Promise<void>;
  onCancelVerification: () => void; verification: VerificationState; busy: boolean; error: string;
};

function AuthAction({ label, onPress, colors: c, outline = false, disabled = false, icon }: {
  label: string; onPress: () => void; colors: Palette; outline?: boolean; disabled?: boolean; icon?: string;
}) {
  const scale = React.useRef(new Animated.Value(1)).current;
  return <Animated.View style={{ transform: [{ scale }], marginBottom: 10 }}>
    <Pressable disabled={disabled} onPress={onPress}
      onPressIn={() => Animated.spring(scale, { toValue: .97, useNativeDriver: true, speed: 34 }).start()}
      onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 28 }).start()}
      style={{ height: 52, borderRadius: 26, backgroundColor: outline ? 'transparent' : c.wine, borderWidth: outline ? 1 : 0, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .45 : 1 }}>
      {!!icon && <Text style={{ position: 'absolute', left: 20, color: c.ink, fontSize: 18, fontWeight: '800' }}>{icon}</Text>}
      <Text style={{ color: c.ink, fontWeight: '800', fontSize: 14 }}>{label}</Text>
    </Pressable>
  </Animated.View>;
}

export function AuthScreen({ colors: c, mode, setMode, onSubmit, onVerify, onResend, onSocial, onCancelVerification, verification, busy, error }: AuthProps) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState('');
  const [providerError, setProviderError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const submitLock = React.useRef(false);
  const register = mode === 'register';
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const field = { height: 52, paddingHorizontal: 15, borderRadius: 12, backgroundColor: c.pale, borderWidth: 1, borderColor: c.line, color: c.ink, marginBottom: 11, fontSize: 14 } as const;
  const googleWebId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  const googleAndroidId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '';
  const googleIosId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
  const facebookAppId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID || '';
  const googleConfigured = Platform.OS === 'web' ? Boolean(googleWebId) : Platform.OS === 'ios' ? Boolean(googleIosId) : Boolean(googleAndroidId);
  const [googleRequest, googleResponse, promptGoogle] = Google.useIdTokenAuthRequest({
    webClientId: googleWebId, androidClientId: googleAndroidId, iosClientId: googleIosId,
    scopes: ['openid', 'profile', 'email'], selectAccount: true,
  }, { scheme: 'musa', path: 'auth' });
  const [facebookRequest, facebookResponse, promptFacebook] = Facebook.useAuthRequest({
    clientId: facebookAppId, scopes: ['public_profile', 'email'], responseType: AuthSession.ResponseType.Token,
  }, { scheme: 'musa', path: 'auth' });

  React.useEffect(() => {
    if (googleResponse?.type === 'success') {
      const idToken = googleResponse.params.id_token;
      if (idToken) { setProviderError(''); void onSocial('google', idToken); }
      else setProviderError('Google no devolvió un token válido. Revisa la configuración OAuth.');
    } else if (googleResponse?.type === 'error') setProviderError('Google no pudo completar el inicio de sesión.');
  }, [googleResponse]);
  React.useEffect(() => {
    if (facebookResponse?.type === 'success') {
      const accessToken = facebookResponse.authentication?.accessToken || facebookResponse.params.access_token;
      if (accessToken) { setProviderError(''); void onSocial('facebook', accessToken); }
      else setProviderError('Facebook no devolvió un token válido. Revisa la configuración OAuth.');
    } else if (facebookResponse?.type === 'error') setProviderError('Facebook no pudo completar el inicio de sesión.');
  }, [facebookResponse]);

  const validate = () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) return 'Escribe un correo electrónico válido.';
    if (password.length < 8 || password.length > 128) return 'La contraseña debe tener entre 8 y 128 caracteres.';
    if (register) {
      if (displayName.trim().length < 2 || displayName.trim().length > 60) return 'Tu nombre debe tener entre 2 y 60 caracteres.';
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) return 'El usuario debe tener 3–24 letras, números o guiones bajos.';
      if (password !== passwordConfirm) return 'Las contraseñas no coinciden.';
    }
    return '';
  };
  const social = async (provider: SocialProvider) => {
    setProviderError('');
    try { if (provider === 'google') await promptGoogle(); else await promptFacebook(); }
    catch { setProviderError('No se pudo abrir el inicio de sesión. Inténtalo otra vez.'); }
  };
  const verifyEmail = verification?.email || email.trim().toLowerCase();
  const verifying = Boolean(verification);
  const submit = () => {
    if (busy || submitLock.current) return;
    const message = validate();
    setFormError(message);
    if (message) return;
    submitLock.current = true;
    void onSubmit({ displayName: displayName.trim(), username: username.trim().toLowerCase(), email: email.trim().toLowerCase(), password })
      .finally(() => { submitLock.current = false; });
  };
  const heading = verifying ? 'Confirma tu correo.' : register ? 'Tu música empieza aquí.' : 'Vuelve a tu música.';

  return <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 28, backgroundColor: c.pale }} keyboardShouldPersistTaps="handled">
    <View style={{ width: '100%', maxWidth: 450, alignSelf: 'center', backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 24, padding: 28, shadowColor: '#000', shadowOpacity: .18, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 8 }}>
      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <Brand colors={c} />
        <Text style={{ color: c.ink, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 28, textAlign: 'center' }}>{heading}</Text>
        <Text style={{ color: c.muted, fontSize: 14, marginTop: 8, lineHeight: 21, textAlign: 'center' }}>{verifying ? 'Escribe el código de seis dígitos para activar tu cuenta Musa.' : register ? 'Crea tu cuenta y guarda lo que te mueve.' : 'Inicia sesión para seguir escuchando.'}</Text>
      </View>

      {verifying ? <>
        <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }}>Código de verificación</Text>
        <TextInput value={code} onChangeText={v => setCode(v.replace(/\D/g, '').slice(0, 6))} placeholder="000000" placeholderTextColor={c.muted} style={{ ...field, textAlign: 'center', letterSpacing: 9, fontSize: 21, fontWeight: '800' }} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} />
        {!!verification?.verificationCode && <View style={{ backgroundColor: c.pale, borderRadius: 12, padding: 12, marginBottom: 12 }}><Text style={{ color: c.muted, fontSize: 11, textAlign: 'center' }}>Código para desarrollo local</Text><Text selectable style={{ color: c.berry, fontSize: 20, letterSpacing: 5, fontWeight: '800', textAlign: 'center', marginTop: 4 }}>{verification.verificationCode}</Text></View>}
        {!verification?.verificationCode && !verification?.deliveryPending && <Text style={{ color: c.muted, fontSize: 12, lineHeight: 18, marginBottom: 12, textAlign: 'center' }}>Enviamos un código a {verification?.email}. Revisa tu bandeja de entrada y correo no deseado.</Text>}
        {!!verification?.deliveryPending && <Text style={{ color: c.danger, fontSize: 12, lineHeight: 18, marginBottom: 12, textAlign: 'center' }}>No pudimos enviar el correo. Puedes volver a solicitar el código.</Text>}
        {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, marginBottom: 12, fontSize: 12 }}>{error}</Text>}
        <AuthAction colors={c} disabled={busy || code.length !== 6} label={busy ? 'Verificando…' : 'Verificar correo'} onPress={() => void onVerify(verifyEmail, code)} />
        <Pressable disabled={busy} onPress={() => void onResend(verifyEmail)} style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: c.berry, fontWeight: '700' }}>Reenviar código</Text></Pressable>
        <Pressable onPress={onCancelVerification} style={{ padding: 8, alignItems: 'center' }}><Text style={{ color: c.muted, fontSize: 12 }}>Volver al inicio de sesión</Text></Pressable>
      </> : <>
        {register && <>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }}>Nombre</Text>
          <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Cómo te llamamos" placeholderTextColor={c.muted} style={field} autoCapitalize="words" maxLength={60} autoComplete="name" />
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }}>Nombre de usuario</Text>
          <TextInput value={username} onChangeText={v => setUsername(v.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24))} placeholder="tu_usuario" placeholderTextColor={c.muted} style={field} autoCapitalize="none" autoComplete="username-new" maxLength={24} />
        </>}
        <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }}>Correo electrónico</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="tu@correo.com" placeholderTextColor={c.muted} style={field} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={254} />
        <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }}>Contraseña</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 11 }}>
          <TextInput value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" placeholderTextColor={c.muted} style={{ ...field, flex: 1, marginBottom: 0 }} secureTextEntry={!showPassword} autoComplete={register ? 'new-password' : 'current-password'} maxLength={128} />
          <Pressable onPress={() => setShowPassword(v => !v)} accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} style={{ position: 'absolute', right: 13, padding: 7 }}><Text style={{ color: c.berry, fontSize: 11, fontWeight: '700' }}>{showPassword ? 'Ocultar' : 'Mostrar'}</Text></Pressable>
        </View>
        {register && <>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }}>Repite tu contraseña</Text>
          <TextInput value={passwordConfirm} onChangeText={setPasswordConfirm} placeholder="Confirma la contraseña" placeholderTextColor={c.muted} style={field} secureTextEntry={!showPassword} autoComplete="new-password" maxLength={128} />
        </>}
        {!!formError && <Text accessibilityRole="alert" style={{ color: c.danger, marginBottom: 12, fontSize: 12 }}>{formError}</Text>}
        {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, marginBottom: 12, fontSize: 12 }}>{error}</Text>}
        {!!providerError && <Text accessibilityRole="alert" style={{ color: c.danger, marginBottom: 12, fontSize: 12, textAlign: 'center' }}>{providerError}</Text>}
        <AuthAction colors={c} disabled={busy} label={busy ? 'Un momento…' : register ? 'Crear cuenta' : 'Continuar'} onPress={submit} />
        {!register && <>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 11 }}><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /><Text style={{ color: c.muted, paddingHorizontal: 12, fontSize: 12 }}>o continúa con</Text><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /></View>
          <AuthAction colors={c} outline disabled={busy || !googleConfigured || !googleRequest} label="Continuar con Google" icon="G" onPress={() => void social('google')} />
          <AuthAction colors={c} outline disabled={busy || !facebookAppId || !facebookRequest} label="Continuar con Facebook" icon="f" onPress={() => void social('facebook')} />
          <Pressable disabled={busy} onPress={() => { const value = email.trim().toLowerCase(); if (emailPattern.test(value)) void onResend(value); else setFormError('Escribe tu correo para reenviar un código pendiente.'); }} style={{ paddingVertical: 10, alignItems: 'center' }}><Text style={{ color: c.muted, fontSize: 11 }}>¿Tienes una cuenta pendiente? Reenviar código</Text></Pressable>
          {(!googleConfigured || !facebookAppId) && <Text style={{ color: c.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' }}>Activa Google y Facebook con credenciales OAuth en tu archivo local de entorno.</Text>}
        </>}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 17 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>{register ? '¿Ya tienes cuenta? ' : '¿Primera vez en Musa? '}</Text>
          <Pressable onPress={() => { setFormError(''); setMode(register ? 'login' : 'register'); }}><Text style={{ color: c.berry, fontSize: 12, fontWeight: '800' }}>{register ? 'Inicia sesión' : 'Regístrate'}</Text></Pressable>
        </View>
      </>}
    </View>
  </ScrollView>;
}
type User = { displayName: string; username: string; email: string; themeMode: ThemeMode };
type Props = {
  colors: Palette; songs: Song[]; favorites: string[]; favoriteSongs: Song[]; query: string; setQuery: (v: string) => void;
  active: Song | null; playing: boolean; play: (v: Song) => void; like: (v: Song) => void;
  onAddToPlaylist: (v: Song) => void; goSearch: () => void; goProfile: () => void;
  user: User; themeMode: ThemeMode; onTheme: (v: ThemeMode) => void; onLogout: () => void;
};
const pageContent = (maxWidth: number) => ({ width: '100%' as const, maxWidth, alignSelf: 'center' as const });
const titleStyle = (c: Palette) => ({ color: c.ink, fontSize: 19, fontWeight: '800' as const, marginBottom: 14 });

export function Home(p: Props) {
  const c = p.colors;
  const featured = p.songs.slice(0, 8);

  return <ScrollView contentContainerStyle={{ ...pageContent(1160), padding: 22, paddingTop: 18, paddingBottom: 30 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
      <Brand colors={c} />
      <Pressable onPress={p.goProfile} accessibilityLabel="Abrir perfil" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.ink, fontWeight: '800', fontSize: 15 }}>{p.user.displayName.slice(0, 1).toUpperCase()}</Text>
      </Pressable>
    </View>

    <Text style={{ color: c.berry, fontSize: 10, letterSpacing: 2.2, fontWeight: '800' }}>TU ESPACIO MUSICAL</Text>
    <Text style={{ color: c.ink, fontSize: 29, lineHeight: 36, fontWeight: '800', marginTop: 8 }}>Hola, {p.user.displayName}</Text>
    <Text style={{ color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 5, marginBottom: 22 }}>¿Qué te gustaría escuchar hoy?</Text>

    <Pressable onPress={p.goSearch} style={{ minHeight: 184, borderRadius: 24, padding: 20, backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', marginBottom: 27 }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: c.blush, fontSize: 9, letterSpacing: 1.8, fontWeight: '800' }}>MUSA · DESCUBRE TU PRÓXIMA CANCIÓN</Text>
        <Text style={{ color: c.ink, fontSize: 23, lineHeight: 29, fontWeight: '800', marginTop: 13 }}>Dale play a algo nuevo.</Text>
        <View style={{ alignSelf: 'flex-start', marginTop: 15, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, backgroundColor: c.berry }}>
          <Text style={{ color: c.wine, fontSize: 11, fontWeight: '800' }}>Explorar música  ›</Text>
        </View>
      </View>
      {featured[0]
        ? <View style={{ transform: [{ rotate: '5deg' }], elevation: 9, shadowColor: '#000', shadowOpacity: .32, shadowRadius: 12, shadowOffset: { width: 0, height: 7 } }}><Cover song={featured[0]} size={104} colors={c} /></View>
        : <View style={{ width: 90, height: 90, borderRadius: 45, borderWidth: 1, borderColor: c.rose, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.berry, fontSize: 38 }}>♫</Text></View>}
    </Pressable>

    {p.active && <Pressable onPress={() => p.play(p.active!)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 12, borderRadius: 17, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, marginBottom: 27 }}>
      <Cover song={p.active} size={53} colors={c} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.berry, fontSize: 9, letterSpacing: 1.5, fontWeight: '800' }}>VUELVE A ESCUCHAR</Text>
        <Text numberOfLines={1} style={{ color: c.ink, fontSize: 13, fontWeight: '800', marginTop: 4 }}>{p.active.title}</Text>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11, marginTop: 2 }}>{p.active.artist}</Text>
      </View>
      <Text style={{ color: c.berry, fontSize: 19 }}>{p.playing ? 'Ⅱ' : '▶'}</Text>
    </Pressable>}

    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={titleStyle(c)}>Para empezar</Text>
      <Pressable onPress={p.goSearch} hitSlop={8}><Text style={{ color: c.berry, fontSize: 12, fontWeight: '700' }}>Ver todo  ›</Text></Pressable>
    </View>
    {featured.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20, paddingRight: 8 }}>
      {featured.map(song => <Pressable key={song.id} onPress={() => p.play(song)} accessibilityLabel={'Reproducir ' + song.title} style={{ width: 145, marginRight: 14 }}>
        <Cover song={song} size={145} colors={c} />
        <Text numberOfLines={1} style={{ color: c.ink, fontSize: 13, fontWeight: '800', marginTop: 10 }}>{song.title}</Text>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11, marginTop: 4 }}>{song.artist}</Text>
      </Pressable>)}
    </ScrollView> : <View style={{ backgroundColor: c.paper, padding: 17, borderRadius: 17, marginBottom: 20 }}>
      <Text style={{ color: c.ink, fontSize: 13, fontWeight: '700' }}>Tu música aparece aquí</Text>
      <Text style={{ color: c.muted, fontSize: 11, marginTop: 5 }}>Busca un artista o una canción para empezar.</Text>
      <Pressable onPress={p.goSearch} style={{ alignSelf: 'flex-start', backgroundColor: c.wine, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8, marginTop: 12 }}><Text style={{ color: c.ink, fontSize: 11, fontWeight: '800' }}>Buscar ahora  ›</Text></Pressable>
    </View>}

    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={titleStyle(c)}>Lo que suena en Musa</Text>
      <Text style={{ color: c.muted, fontSize: 11 }}>{p.songs.length} pistas</Text>
    </View>
    {featured.length ? p.songs.slice(0, 10).map(song => <SongRow key={song.id} song={song} colors={c} liked={p.favorites.includes(song.id)} active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.play(song)} onLike={() => p.like(song)} onAdd={() => p.onAddToPlaylist(song)} />)
      : <Text style={{ color: c.muted, fontSize: 12 }}>Cuando haya canciones disponibles, aparecerán aquí.</Text>}
  </ScrollView>;
}

export function Search(p: Props) {
  const c = p.colors;
  return <ScrollView contentContainerStyle={{ ...pageContent(980), padding: 22, paddingTop: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
    <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800', marginBottom: 20 }}>Buscar</Text>
    <TextInput value={p.query} onChangeText={p.setQuery} placeholder="Canción, artista o álbum" placeholderTextColor={c.muted}
      style={{ height: 52, paddingHorizontal: 16, borderRadius: 15, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, color: c.ink, marginBottom: 24 }} returnKeyType="search" />
    <Text style={titleStyle(c)}>{p.query ? 'Resultados' : 'Tendencias'}</Text>
    {p.songs.length ? p.songs.map(song => <SongRow key={song.id} song={song} colors={c} liked={p.favorites.includes(song.id)} active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.play(song)} onLike={() => p.like(song)} onAdd={() => p.onAddToPlaylist(song)} />)
      : <Text style={{ color: c.muted, textAlign: 'center', paddingVertical: 28 }}>{p.query ? 'No encontramos resultados. Prueba con otro artista.' : 'Escribe el nombre de un artista o una canción.'}</Text>}
    <Text style={{ color: c.muted, fontSize: 10, marginTop: 12, lineHeight: 16 }}>Las pistas disponibles se reproducen completas dentro de Musa.</Text>
  </ScrollView>;
}

export function Favorites(p: Props) {
  const c = p.colors;
  return <ScrollView contentContainerStyle={{ ...pageContent(980), padding: 22, paddingTop: 18, paddingBottom: 30 }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', marginBottom: 7 }}>Tus Me gusta</Text>
    <Text style={{ color: c.muted, marginBottom: 21 }}>La música que quieres tener cerca.</Text>
    <View style={{ backgroundColor: c.wine, borderRadius: 19, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 22, borderWidth: 1, borderColor: c.line }}>
      <View style={{ backgroundColor: c.berry, width: 58, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.wine, fontSize: 28 }}>♥</Text></View>
      <View><Text style={{ color: c.blush, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' }}>TU COLECCIÓN</Text><Text style={{ color: c.ink, fontSize: 18, fontWeight: '800', marginTop: 6 }}>{p.favoriteSongs.length} canciones</Text></View>
    </View>
    {p.favoriteSongs.length ? p.favoriteSongs.map(song => <SongRow key={song.id} song={song} colors={c} liked active={p.active?.id === song.id} playing={p.playing} onPlay={() => p.play(song)} onLike={() => p.like(song)} onAdd={() => p.onAddToPlaylist(song)} />)
      : <Text style={{ color: c.muted, textAlign: 'center', padding: 25 }}>Guarda canciones con el corazón y aparecerán aquí.</Text>}
    <Pressable onPress={p.goSearch}><Text style={{ color: c.berry, marginTop: 14 }}>Explorar canciones  ›</Text></Pressable>
  </ScrollView>;
}

export function Profile(p: Props) {
  const c = p.colors;
  const [shareError, setShareError] = useState(false);
  async function share() {
    try { await Share.share({ message: 'Encuéntrame en Musa como @' + p.user.username + '.' }); }
    catch { setShareError(true); }
  }

  const nextTheme = p.themeMode === 'dark' ? 'light' : 'dark';
  return <ScrollView contentContainerStyle={{ ...pageContent(760), padding: 22, paddingTop: 18, paddingBottom: 30 }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', marginBottom: 26 }}>Tu perfil</Text>
    <View style={{ alignItems: 'center', marginBottom: 26 }}>
      <View style={{ width: 82, height: 82, borderRadius: 27, backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.ink, fontSize: 33, fontWeight: '800' }}>{p.user.displayName.slice(0, 1).toUpperCase()}</Text>
      </View>
      <Text style={{ color: c.ink, fontSize: 23, fontWeight: '800', marginTop: 12 }}>{p.user.displayName}</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>@{p.user.username} · {p.user.email}</Text>
    </View>

    <View style={{ backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 17, marginBottom: 20 }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Apariencia</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 5 }}>Musa está en modo {p.themeMode === 'dark' ? 'oscuro' : 'claro'}.</Text>
      <Pressable onPress={() => p.onTheme(nextTheme)} accessibilityRole="button" accessibilityLabel={'Cambiar a modo ' + (nextTheme === 'dark' ? 'oscuro' : 'claro')}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 13, marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
          <Text style={{ color: c.berry, fontSize: 19 }}>{p.themeMode === 'dark' ? '☾' : '☼'}</Text>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '800' }}>Cambiar a modo {nextTheme === 'dark' ? 'oscuro' : 'claro'}</Text>
        </View>
        <Text style={{ color: c.berry, fontSize: 18 }}>›</Text>
      </Pressable>
    </View>

    <View style={{ backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 17, marginBottom: 22 }}>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '800' }}>Comparte tu perfil</Text>
      <Text style={{ color: c.muted, fontSize: 12, marginTop: 6 }}>Invita a tus amistades a encontrarte en Musa.</Text>
      <Pressable onPress={share} style={{ backgroundColor: c.wine, borderWidth: 1, borderColor: c.line, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 12, alignSelf: 'flex-start', marginTop: 14 }}>
        <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>Compartir perfil  ↗</Text>
      </Pressable>
      {shareError && <Text style={{ color: c.danger, marginTop: 8 }}>No se pudo compartir. Inténtalo de nuevo.</Text>}
    </View>
    <Pressable onPress={p.onLogout} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 13, padding: 14, alignItems: 'center', marginBottom: 20 }}>
      <Text style={{ color: c.berry, fontWeight: '800' }}>Cerrar sesión</Text>
    </Pressable>
  </ScrollView>;
}
