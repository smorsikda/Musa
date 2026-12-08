import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ScreenProps } from '../model';
import type { Song } from '../songs';
import { Field, Label, Page, headingFont } from '../ui';
import { DesignCover, RecordRings } from './discovery/Artwork';
import { Back, Caption, Display, Link, Pill, RecordPage, Round, Spacer, row, vinyl } from './account-player/primitives';
import { bringToFront, canContinueOnboarding } from './account-player/behavior';
import { formatTime } from '../api';
import { useSocialSignIn } from '../useSocialSignIn';

const genres = ['Pop', 'Indie', 'Rock', 'Jazz', 'Electrónica', 'Folk', 'R&B', 'Clásica', 'Hip hop', 'Latina', 'Ambient', 'Soul'];
export function AccountPlayerScreen({ ui }: ScreenProps) {
 switch (ui.screen) {
  case 'welcome': return <Welcome ui={ui} />;
  case 'login': return <Login ui={ui} />;
  case 'signup': return <Signup ui={ui} />;
  case 'onboarding': return <Onboarding ui={ui} picked={ui.genres} toggle={ui.toggleGenre} />;
  case 'nowPlaying': return ui.active ? <NowPlaying ui={ui} song={ui.active} /> : null;
  case 'queue': return ui.active ? <Queue ui={ui} song={ui.active} /> : null;
  case 'settings': return <Settings ui={ui} />;
  default: return <Profile ui={ui} />;
 }
}

function Welcome({ ui }: ScreenProps) {
 return <RecordPage style={{ justifyContent: 'space-between', paddingBottom: 40 }}>
  <View style={{ position: 'absolute', right: -170, bottom: -150 }}><RecordRings size={420} color="rgba(208,160,170,.35)" center={vinyl.berry} /></View>
  <View style={[row.center, { gap: 10, marginTop: 24 }]}>
   <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: vinyl.berry, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 29, height: 29, borderRadius: 15, backgroundColor: vinyl.rose, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
     {[13, 26, 18].map((height) => <View key={height} style={{ width: 2, height, borderRadius: 2, backgroundColor: vinyl.wine }} />)}
    </View>
   </View>
   <Text style={{ color: vinyl.text, fontSize: 22, fontWeight: '700', letterSpacing: 3 }}>MUSA</Text>
  </View>
  <View style={{ marginTop: 120 }}>
   <Display color={vinyl.text} size={52} style={{ marginBottom: 16 }}>Tu música, a tu manera.</Display>
   <Text style={{ color: vinyl.rose, fontSize: 17, lineHeight: 25 }}>Escucha, guarda y comparte con quienes quieres.</Text>
  </View>
  <View style={{ gap: 12, marginTop: 56 }}>
   <Pill label="Crear cuenta" record onPress={() => ui.go('signup')} />
   <Pill label="Iniciar sesión" record kind="outline" onPress={() => ui.go('login')} />
  </View>
 </RecordPage>;
}

function AccessPage({ ui, title, subtitle, children }: ScreenProps & { title: string; subtitle: string; children: React.ReactNode }) {
 return <Page>
  <View style={{ alignItems: 'flex-start' }}><Back /></View>
  <Display size={40} style={{ marginTop: 24 }}>{title}</Display>
  <Label style={{ marginTop: 8, marginBottom: 24, fontSize: 15 }}>{subtitle}</Label>
  {children}
 </Page>;
}

function SocialSignIn({ ui }: ScreenProps) {
 const social = useSocialSignIn((provider, credential) => { void ui.authenticateSocial(provider, credential); });
 return <View style={{ marginTop: 20, gap: 8 }}>
  <View style={[row.center, { gap: 12 }]}><View style={{ flex: 1, height: 1, backgroundColor: ui.colors.line }} /><Caption>O CONTINÚA CON</Caption><View style={{ flex: 1, height: 1, backgroundColor: ui.colors.line }} /></View>
  <Pill label="Continuar con Google" kind="outline" disabled={ui.authBusy || !social.google} onPress={() => void social.start('google')} />
  <Pill label="Continuar con Facebook" kind="outline" disabled={ui.authBusy || !social.facebook} onPress={() => void social.start('facebook')} />
  {social.error !== '' && <Text accessibilityRole="alert" style={{ color: ui.colors.accent, fontSize: 13 }}>{social.error}</Text>}
  {!social.configured && <Label style={{ fontSize: 12, textAlign: 'center' }}>Activa Google y Facebook con credenciales OAuth en tu archivo local de entorno.</Label>}
 </View>;
}

function Verify({ ui }: ScreenProps) {
 const [code, setCode] = useState('');
 const verification = ui.verification;
 if (!verification) return null;
 return <AccessPage ui={ui} title="Confirma tu correo" subtitle={`Escribe el código de seis dígitos que enviamos a ${verification.email}.`}>
  <Field value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" accessibilityLabel="Código de verificación" style={{ textAlign: 'center', letterSpacing: 8, fontSize: 22 }} />
  {verification.verificationCode ? <Label style={{ textAlign: 'center' }}>Código para desarrollo local: {verification.verificationCode}</Label> : null}
  {verification.deliveryPending ? <Label style={{ textAlign: 'center' }}>No pudimos enviar el correo. Puedes volver a solicitar el código.</Label> : null}
  {ui.authError !== '' && <Text accessibilityRole="alert" style={{ color: ui.colors.accent, fontSize: 14, marginTop: 8 }}>{ui.authError}</Text>}
  <Pill label={ui.authBusy ? 'Verificando…' : 'Verificar correo'} disabled={code.length !== 6 || ui.authBusy} onPress={() => ui.verifyEmail(code)} style={{ marginTop: 8 }} />
  <View style={[row.center, { justifyContent: 'center', marginTop: 12, gap: 16 }]}><Link label="Reenviar código" onPress={() => void ui.resendVerification()} /><Link label="Usar otro correo" onPress={ui.cancelVerification} /></View>
 </AccessPage>;
}

function Login({ ui }: ScreenProps) {
 const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [visible, setVisible] = useState(false);
 const complete = email.includes('@') && password !== '';
 return <AccessPage ui={ui} title="Qué bueno verte de nuevo" subtitle="Entra para seguir con tu música.">
  <Caption style={{ marginTop: 8 }}>CORREO</Caption>
  <Field value={email} onChangeText={setEmail} placeholder="tu@correo.com" accessibilityLabel="Correo" />
  <Caption style={{ marginTop: 8 }}>CONTRASEÑA</Caption>
  <Field value={password} onChangeText={setPassword} placeholder="Tu contraseña" secureTextEntry={!visible} accessibilityLabel="Contraseña" />
  <Link label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onPress={() => setVisible(!visible)} />
  {ui.authError !== '' && <Text accessibilityRole="alert" style={{ color: ui.colors.accent, fontSize: 14, marginTop: 8 }}>{ui.authError}</Text>}
  <Pill label={ui.authBusy ? 'Entrando…' : 'Entrar'} disabled={!complete || ui.authBusy} onPress={() => ui.authenticate('login', { email: email.trim(), password })} style={{ marginTop: 8 }} />
  <SocialSignIn ui={ui} />
  <View style={[row.center, { justifyContent: 'center', marginTop: 12, gap: 4 }]}><Label>¿Aún no tienes cuenta?</Label><Link label="Crear cuenta" onPress={() => ui.go('signup')} /></View>
 </AccessPage>;
}

function Signup({ ui }: ScreenProps) {
 const [name, setName] = useState(''), [user, setUser] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [accepted, setAccepted] = useState(false);
 if (ui.verification) return <Verify ui={ui} />;
 const complete = name.trim() !== '' && user.trim() !== '' && email.includes('@') && password.length >= 8 && /^[a-z0-9_]{3,24}$/i.test(user.trim().replace(/^@/, '')) && accepted;
 return <AccessPage ui={ui} title="Crea tu cuenta" subtitle="Tu espacio musical empieza aquí.">
  <Field value={name} onChangeText={setName} placeholder="Cómo te llamas" accessibilityLabel="Nombre" />
  <Field value={user} onChangeText={setUser} placeholder="usuario (3–24 letras, números o _)" accessibilityLabel="Usuario" />
  <Field value={email} onChangeText={setEmail} placeholder="tu@correo.com" accessibilityLabel="Correo" />
  <Field value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" secureTextEntry accessibilityLabel="Contraseña" />
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} onPress={() => setAccepted(!accepted)} style={[row.center, { gap: 12, minHeight: 48 }]}>
   <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: ui.colors.accent, backgroundColor: accepted ? ui.colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{accepted && <Text style={{ color: ui.dark ? vinyl.wine : vinyl.text, fontSize: 14 }}>✓</Text>}</View>
   <Label style={{ flex: 1 }}>Acepto los términos de uso y la política de privacidad.</Label>
  </Pressable>
  {ui.authError !== '' && <Text accessibilityRole="alert" style={{ color: ui.colors.accent, fontSize: 14, marginTop: 8 }}>{ui.authError}</Text>}
  <Pill label={ui.authBusy ? 'Creando…' : 'Crear cuenta'} disabled={!complete || ui.authBusy} onPress={() => ui.authenticate('register', { displayName: name.trim(), username: user.trim().replace(/^@/, ''), email: email.trim(), password })} style={{ marginTop: 8 }} />
  <SocialSignIn ui={ui} />
  <View style={[row.center, { justifyContent: 'center', marginTop: 12, gap: 4 }]}><Label>¿Ya tienes cuenta?</Label><Link label="Iniciar sesión" onPress={() => ui.go('login')} /></View>
 </AccessPage>;
}

function Onboarding({ ui, picked, toggle }: ScreenProps & { picked: string[]; toggle: (name: string) => void }) {
 return <Page>
  <View style={row.between}><Caption>TUS GUSTOS</Caption><Link label="Omitir por ahora" onPress={() => ui.reset('home')} /></View>
  <Display size={40} style={{ marginTop: 24 }}>¿Qué te mueve?</Display>
  <Label style={{ marginTop: 8, marginBottom: 24, fontSize: 15 }}>Elige al menos tres géneros y afinamos tu inicio.</Label>
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
   {genres.map((name) => <Pill key={name} label={name} kind={picked.includes(name) ? 'solid' : 'soft'} selected={picked.includes(name)} onPress={() => toggle(name)} style={{ minHeight: 48, paddingHorizontal: 22 }} />)}
  </View>
  <Label style={{ marginTop: 20, textAlign: 'center' }}>{picked.length === 1 ? '1 elegido' : `${picked.length} elegidos`}</Label>
  <Pill label="Continuar" disabled={!canContinueOnboarding(picked)} onPress={() => ui.reset('home')} style={{ marginTop: 12 }} />
 </Page>;
}

function NowPlaying({ ui, song }: ScreenProps & { song: Song }) {
 const liked = ui.favorites.includes(song.id);
 const progress = ui.duration > 0 ? Math.min(1, ui.position / ui.duration) : 0;
 const [barWidth, setBarWidth] = useState(0);
 const [picking, setPicking] = useState(false);
 return <RecordPage>
  <View style={row.between}>
   <Back label="Cerrar reproductor" record />
   <View style={{ alignItems: 'center' }}><Caption color={vinyl.rose}>REPRODUCIENDO</Caption><Text style={{ color: vinyl.text, fontSize: 14, fontWeight: '500', marginTop: 3 }}>{ui.buffering ? 'Cargando…' : 'Musa'}</Text></View>
   <Spacer />
  </View>
  <View style={{ alignItems: 'center', marginTop: 28 }}><DesignCover song={song} size={300} radius={36} /></View>
  <View style={[row.between, { marginTop: 28 }]}>
   <View style={{ flex: 1 }}>
    <Display color={vinyl.text} size={30}>{song.title}</Display>
    <Text style={{ color: vinyl.rose, fontSize: 16, marginTop: 6 }}>{song.artist}</Text>
   </View>
   <Round label={liked ? 'Quitar de favoritos' : 'Guardar en favoritos'} icon={liked ? '♥' : '♡'} kind="clear" record onPress={() => ui.like(song)} />
  </View>
  <View style={{ marginTop: 20 }}>
   <Pressable accessibilityRole="adjustable" accessibilityLabel="Progreso de la canción" hitSlop={{ top: 14, bottom: 14 }} onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
    onPress={(event) => { if (barWidth > 0) ui.seek((event.nativeEvent.locationX / barWidth) * ui.duration); }}>
    <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(240,221,224,.22)' }}><View style={{ width: `${progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: vinyl.cream }} /></View>
   </Pressable>
   <View style={[row.between, { marginTop: 10 }]}><Text style={{ color: vinyl.rose, fontSize: 12 }}>{formatTime(ui.position)}</Text><Text style={{ color: vinyl.rose, fontSize: 12 }}>{ui.duration > 0 ? formatTime(ui.duration) : '—:—'}</Text></View>
  </View>
  <View style={[row.between, { marginTop: 8 }]}>
   <Round label="Aleatorio" icon="⇄" kind="clear" record selected={ui.shuffle} onPress={() => ui.setShuffle(!ui.shuffle)} />
   <Round label="Anterior" icon="⏮" kind="clear" record onPress={ui.previous} />
   <Round label={ui.playing ? 'Pausar' : 'Reproducir'} icon={ui.playing ? 'Ⅱ' : '▶'} kind="solid" record size={72} onPress={ui.togglePlay} />
   <Round label="Siguiente" icon="⏭" kind="clear" record onPress={ui.next} />
   <Round label="Repetir" icon="↻" kind="clear" record selected={ui.repeat} onPress={() => ui.setRepeat(!ui.repeat)} />
  </View>
  <View style={[row.center, { justifyContent: 'center', gap: 8, marginTop: 20, flexWrap: 'wrap' }]}>
   <Pill label="Cola" kind="soft" record onPress={() => ui.go('queue')} style={{ minHeight: 44, paddingHorizontal: 22 }} />
   <Pill label="Artista" kind="soft" record onPress={() => ui.select(song, 'artist')} style={{ minHeight: 44, paddingHorizontal: 22 }} />
   <Pill label="+ Lista" kind="soft" record selected={picking} onPress={() => setPicking(!picking)} style={{ minHeight: 44, paddingHorizontal: 22 }} />
  </View>
  {picking && <View style={{ marginTop: 16, gap: 8 }}>
   {ui.playlists.length ? ui.playlists.map((list) => <Pill key={list.id} label={list.name} kind="outline" record onPress={() => { setPicking(false); void ui.addToPlaylist(list.id, song); }} />)
    : <Text style={{ color: vinyl.rose, fontSize: 14, textAlign: 'center' }}>Crea una lista en Tu biblioteca para guardar esta canción.</Text>}
  </View>}
 </RecordPage>;
}

function QueueRow({ song, onRemove, current = false }: { song: Song; onRemove?: () => void; current?: boolean }) {
 return <View style={[row.center, { gap: 14, padding: 10, borderRadius: 22, backgroundColor: current ? vinyl.wash : 'transparent' }]}>
  <DesignCover song={song} size={52} radius={16} />
  <View style={{ flex: 1 }}>
   <Text numberOfLines={1} style={{ color: vinyl.text, fontSize: 15, fontWeight: '600' }}>{song.title}</Text>
   <Text style={{ color: vinyl.rose, fontSize: 13, marginTop: 3 }}>{song.artist}</Text>
  </View>
  {onRemove && <Round label={`Quitar ${song.title} de la cola`} icon="✕" kind="clear" record onPress={onRemove} />}
 </View>;
}

function Queue({ ui, song }: ScreenProps & { song: Song }) {
 const upcoming = ui.queue;
 return <RecordPage>
  <View style={row.between}>
   <Back label="Cerrar cola" record />
   <Display color={vinyl.text} size={26}>Cola</Display>
   <Link label="Limpiar" record onPress={() => ui.setQueue([])} />
  </View>
  <Caption color={vinyl.rose} style={{ marginTop: 28, marginBottom: 10 }}>SONANDO AHORA</Caption>
  <QueueRow song={song} current />
  <View style={[row.between, { marginTop: 24, marginBottom: 10 }]}><Caption color={vinyl.rose}>A CONTINUACIÓN</Caption><Text style={{ color: vinyl.rose, fontSize: 13 }}>{upcoming.length === 1 ? '1 canción' : `${upcoming.length} canciones`}</Text></View>
  {upcoming.map((item) => <Pressable key={item.id} onPress={() => ui.setQueue(bringToFront(ui.queue, item.id))}><QueueRow song={item} onRemove={() => ui.setQueue(ui.queue.filter((value) => value.id !== item.id))} /></Pressable>)}
  {upcoming.length === 0 && <Text style={{ color: vinyl.rose, fontSize: 14, marginTop: 8 }}>La cola está vacía.</Text>}
 </RecordPage>;
}

function Profile({ ui }: ScreenProps) {
 const { colors } = ui;
 const name = ui.user?.displayName ?? '';
 const artists = new Set(ui.favoriteSongs.map((song) => song.artist)).size;
 const stat = (value: string, label: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress} style={{ flex: 1, alignItems: 'center', minHeight: 56 }}>
  <Display size={30} color={colors.accent}>{value}</Display><Caption style={{ marginTop: 2 }}>{label}</Caption>
 </Pressable>;
 return <Page>
  <View style={[row.between, { marginBottom: 12 }]}><Display size={34}>Tu perfil</Display><Round label="Ajustes" icon="⚙" onPress={() => ui.go('settings')} /></View>
  <View style={{ alignItems: 'center', padding: 28, borderRadius: 32, backgroundColor: colors.wash }}>
   <View style={{ width: 104, height: 104, borderRadius: 34, backgroundColor: vinyl.wine, alignItems: 'center', justifyContent: 'center' }}><Display color={vinyl.cream} size={50}>{name.charAt(0).toUpperCase()}</Display></View>
   <Display size={36} style={{ marginTop: 16 }}>{name}</Display>
   <Label style={{ marginTop: 4 }}>@{ui.user?.username}</Label>
   <View style={[row.center, { width: '100%', marginTop: 24 }]}>
    {stat(String(ui.favorites.length), 'FAVORITOS', () => ui.go('favorites'))}
    <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: colors.line }} />
    {stat(String(artists), 'ARTISTAS', () => ui.go('library'))}
   </View>
  </View>
  <Pill label="Cerrar sesión" kind="outline" onPress={() => { void ui.logout(); }} style={{ marginTop: 28 }} />
 </Page>;
}

function Settings({ ui }: ScreenProps) {
 const { colors } = ui;
 const modes = [{ label: 'Claro', dark: false }, { label: 'Oscuro', dark: true }];
 return <Page>
  <View style={{ alignItems: 'flex-start' }}><Back label="Volver al perfil" /></View>
  <Display size={38} style={{ marginTop: 16 }}>Ajustes</Display>
  <View style={{ marginTop: 24 }}>
   <Caption style={{ marginBottom: 8 }}>CUENTA</Caption>
   <View style={{ borderRadius: 26, backgroundColor: colors.wash, paddingHorizontal: 20 }}>
    <View style={[row.between, { minHeight: 60, borderBottomWidth: 1, borderBottomColor: colors.line }]}><Text style={{ color: colors.ink, fontSize: 15, fontWeight: '500' }}>Nombre</Text><Label>{ui.user?.displayName}</Label></View>
    <View style={[row.between, { minHeight: 60, borderBottomWidth: 1, borderBottomColor: colors.line }]}><Text style={{ color: colors.ink, fontSize: 15, fontWeight: '500' }}>Usuario</Text><Label>@{ui.user?.username}</Label></View>
    <View style={[row.between, { minHeight: 60 }]}><Text style={{ color: colors.ink, fontSize: 15, fontWeight: '500' }}>Correo</Text><Label>{ui.user?.email}</Label></View>
   </View>
  </View>
  <View style={{ marginTop: 24 }}>
   <Caption style={{ marginBottom: 8 }}>APARIENCIA</Caption>
   <View style={{ flexDirection: 'row', padding: 4, borderRadius: 26, backgroundColor: colors.wash }}>
    {modes.map((mode) => <Pressable key={mode.label} accessibilityRole="radio" accessibilityState={{ selected: ui.dark === mode.dark }} onPress={() => ui.setDark(mode.dark)} style={{ flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.dark === mode.dark ? colors.accent : 'transparent' }}>
     <Text style={{ color: ui.dark === mode.dark ? (ui.dark ? vinyl.wine : vinyl.text) : colors.ink, fontSize: 14, fontWeight: '600' }}>{mode.label}</Text>
    </Pressable>)}
   </View>
  </View>
  <Pill label="Cerrar sesión" kind="outline" onPress={() => { void ui.logout(); }} style={{ marginTop: 28 }} />
 </Page>;
}
