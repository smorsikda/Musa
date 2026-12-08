import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { genres } from '../model';
import { Brand, Link, Rings } from '../ui';
import { useMusa } from '../state';
import { useSocialSignIn } from '../../useSocialSignIn';

function AccessShell({ children, headline = 'Tu música, a tu manera.', copy = 'Escucha, guarda y comparte con quienes quieres.' }: { children: ReactNode; headline?: string; copy?: string }) {
  return <div className="access">
    <section className="access-art"><Rings /><Brand page="login" /><div><h1>{headline}</h1><p>{copy}</p></div></section>
    <section className="access-form">{children}</section>
  </div>;
}

function Field({ label, type = 'text', value, onChange, placeholder, autoComplete }: { label: string; type?: string; value: string; onChange: (value: string) => void; placeholder: string; autoComplete?: string }) {
  return <label className="field"><span>{label}</span><input type={type} value={value} placeholder={placeholder} autoComplete={autoComplete} onChange={(event) => onChange(event.target.value)} /></label>;
}

function SocialSignIn() {
  const { authenticateSocial, authBusy } = useMusa();
  const social = useSocialSignIn((provider, credential) => { void authenticateSocial(provider, credential); });
  return <div className="social">
    <p className="divider"><span>o continúa con</span></p>
    <button type="button" className="btn outline" disabled={authBusy || !social.google} onClick={() => void social.start('google')}>Continuar con Google</button>
    <button type="button" className="btn outline" disabled={authBusy || !social.facebook} onClick={() => void social.start('facebook')}>Continuar con Facebook</button>
    {social.error && <p role="alert" className="form-error">{social.error}</p>}
    {!social.configured && <p className="alt">Activa Google y Facebook con credenciales OAuth en tu archivo local de entorno.</p>}
  </div>;
}

function Verify() {
  const { verification, verifyEmail, resendVerification, cancelVerification, authBusy, authError } = useMusa();
  const [code, setCode] = useState('');
  if (!verification) return null;
  const submit = (event: FormEvent) => { event.preventDefault(); if (code.length === 6) void verifyEmail(code); };
  return <AccessShell>
    <form onSubmit={submit}>
      <h2>Confirma tu correo</h2>
      <p className="lead" style={{ marginTop: -8 }}>Escribe el código de seis dígitos que enviamos a {verification.email}.</p>
      <label className="field code"><span>Código de verificación</span><input inputMode="numeric" autoComplete="one-time-code" value={code} placeholder="000000" onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} /></label>
      {verification.verificationCode && <p className="alt">Código para desarrollo local: <strong>{verification.verificationCode}</strong></p>}
      {verification.deliveryPending && <p className="alt">No pudimos enviar el correo. Puedes volver a solicitar el código.</p>}
      {authError && <p role="alert" className="form-error">{authError}</p>}
      <button type="submit" className="btn" disabled={code.length !== 6 || authBusy}>{authBusy ? 'Verificando…' : 'Verificar correo'}</button>
      <div className="row-buttons" style={{ justifyContent: 'center' }}>
        <button type="button" className="link" disabled={authBusy} onClick={() => void resendVerification()}>Reenviar código</button>
        <button type="button" className="link" onClick={cancelVerification}>Usar otro correo</button>
      </div>
    </form>
  </AccessShell>;
}

export function Login() {
  const { authenticate, authBusy, authError } = useMusa();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [visible, setVisible] = useState(false);
  const complete = email.includes('@') && password !== '';
  const submit = (event: FormEvent) => { event.preventDefault(); if (complete) void authenticate('login', { email: email.trim(), password }); };
  return <AccessShell>
    <form onSubmit={submit}>
      <h2>Qué bueno verte de nuevo</h2>
      <p className="lead" style={{ marginTop: -8 }}>Entra para seguir con tu música.</p>
      <Field label="Correo" type="email" value={email} onChange={setEmail} placeholder="tu@correo.com" autoComplete="email" />
      <Field label="Contraseña" type={visible ? 'text' : 'password'} value={password} onChange={setPassword} placeholder="Tu contraseña" autoComplete="current-password" />
      <div className="row-buttons">
        <button type="button" className="link" onClick={() => setVisible(!visible)}>{visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}</button>
      </div>
      {authError && <p role="alert" className="form-error">{authError}</p>}
      <button type="submit" className="btn" disabled={!complete || authBusy}>{authBusy ? 'Entrando…' : 'Entrar'}</button>
      <SocialSignIn />
      <p className="alt">¿Aún no tienes cuenta? <Link page="signup">Crear cuenta</Link></p>
    </form>
  </AccessShell>;
}

export function Signup() {
  const { verification } = useMusa();
  return verification ? <Verify /> : <SignupForm />;
}

function SignupForm() {
  const { authenticate, authBusy, authError } = useMusa();
  const [name, setName] = useState(''), [username, setUsername] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [accepted, setAccepted] = useState(false);
  const handle = username.trim().replace(/^@/, '');
  const complete = name.trim() !== '' && /^[a-z0-9_]{3,24}$/i.test(handle) && email.includes('@') && password.length >= 8 && accepted;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (complete) void authenticate('register', { displayName: name.trim(), username: handle, email: email.trim(), password });
  };
  return <AccessShell>
    <form onSubmit={submit}>
      <h2>Crea tu cuenta</h2>
      <p className="lead" style={{ marginTop: -8 }}>Tu espacio musical empieza aquí.</p>
      <Field label="Nombre" value={name} onChange={setName} placeholder="Cómo te llamas" autoComplete="name" />
      <Field label="Usuario" value={username} onChange={setUsername} placeholder="usuario (3–24 letras, números o _)" autoComplete="username" />
      <Field label="Correo" type="email" value={email} onChange={setEmail} placeholder="tu@correo.com" autoComplete="email" />
      <Field label="Contraseña" type="password" value={password} onChange={setPassword} placeholder="Mínimo 8 caracteres" autoComplete="new-password" />
      <label className="check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />Acepto los términos de uso y la política de privacidad.</label>
      {authError && <p role="alert" className="form-error">{authError}</p>}
      <button type="submit" className="btn" disabled={!complete || authBusy}>{authBusy ? 'Creando…' : 'Crear cuenta'}</button>
      <SocialSignIn />
      <p className="alt">¿Ya tienes cuenta? <Link page="login">Iniciar sesión</Link></p>
    </form>
  </AccessShell>;
}

export function Onboarding() {
  const { navigate, genres: picked, toggleGenre } = useMusa();
  const enough = picked.length >= 3;
  return <AccessShell headline="Hagamos tu inicio a tu medida." copy="Tus géneros ayudan a Musa a sugerirte canciones.">
    <div className="stack">
      <div className="row-buttons" style={{ justifyContent: 'space-between' }}><span className="eyebrow">TUS GUSTOS</span><Link page="home" className="link">Omitir por ahora</Link></div>
      <h2>¿Qué te mueve?</h2>
      <p className="lead" style={{ marginTop: -8 }}>Elige al menos tres géneros y afinamos tu inicio.</p>
      <div className="chips">{genres.map((name) => <button key={name} type="button" aria-pressed={picked.includes(name)} onClick={() => toggleGenre(name)}>{name}</button>)}</div>
      <p className="alt">{picked.length === 1 ? '1 elegido' : `${picked.length} elegidos`}</p>
      <button type="button" className="btn" disabled={!enough} onClick={() => navigate('home')}>Continuar</button>
    </div>
  </AccessShell>;
}
