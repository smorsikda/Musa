import { createHash, createPublicKey, randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual, verify as verifySignature } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import pg from 'pg';

const { Pool } = pg;
const scrypt = promisify(scryptCallback);
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://musa:musa_dev_password@localhost:5432/musa',
  max: Number(process.env.PG_POOL_MAX || 2),
  connectionTimeoutMillis: 10000,
});
const port = Number(process.env.PORT || 4000);
const SESSION_DAYS = 30;
const AUDIUS_API = 'https://api.audius.co/v1';
let googleKeysCache = { keys: [], expiresAt: 0 };

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 16_384) throw Object.assign(new Error('La solicitud es demasiado grande.'), { status: 413 });
  }
  try { return JSON.parse(raw || '{}'); }
  catch { throw Object.assign(new Error('El formato enviado no es válido.'), { status: 400 }); }
}

function tokenHash(token) { return createHash('sha256').update(token).digest('hex'); }

async function createVerificationChallenge(user) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const hasEmailProvider = Boolean(apiKey && from);
  if (!hasEmailProvider && process.env.NODE_ENV === 'production') {
    throw Object.assign(new Error('La verificación por correo requiere configurar RESEND_API_KEY y RESEND_FROM_EMAIL.'), { status: 503 });
  }
  const code = randomInt(0, 1000000).toString().padStart(6, '0');
  const codeHash = await hashPassword(code);
  await pool.query(
    "insert into email_verification_codes(user_id,code_hash,attempts,expires_at,created_at) " +
    "values($1,$2,0,now() + interval '15 minutes',now()) " +
    "on conflict(user_id) do update set code_hash=excluded.code_hash,attempts=0,expires_at=excluded.expires_at,created_at=now()",
    [user.id, codeHash],
  );
  if (!hasEmailProvider) return { verificationCode: code };

  const text = 'Tu código de verificación Musa es ' + code + '. Vence en 15 minutos. Si no solicitaste esta cuenta, ignora este mensaje.';
  const html = '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;color:#f0dde0;background:#270f18;border-radius:20px">' +
    '<p style="letter-spacing:4px;color:#d0a0aa;font-weight:bold">MUSA</p>' +
    '<h1 style="font-size:24px">Confirma tu correo</h1>' +
    '<p>Usa este código para activar tu cuenta:</p>' +
    '<p style="font-size:32px;font-weight:bold;letter-spacing:8px">' + code + '</p>' +
    '<p style="color:#d0a0aa">El código vence en 15 minutos. Si no solicitaste esta cuenta, ignora este mensaje.</p>' +
    '</div>';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [user.email], subject: 'Tu código de verificación para Musa', html, text }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      console.error('Resend rechazó el correo de verificación (HTTP ' + response.status + ').');
      return { deliveryPending: true };
    }
    return { deliveryPending: false };
  } catch (error) {
    console.error('No se pudo conectar con Resend para enviar el código de verificación:', error.name || 'network error');
    return { deliveryPending: true };
  }
}
async function googleSigningKeys() {
  if (googleKeysCache.expiresAt > Date.now() && googleKeysCache.keys.length) return googleKeysCache.keys;
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Object.assign(new Error('No se pudo validar la cuenta de Google.'), { status: 502 });
  const payload = await response.json();
  const maxAge = Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/i)?.[1] || 3600);
  googleKeysCache = { keys: Array.isArray(payload.keys) ? payload.keys : [], expiresAt: Date.now() + maxAge * 1000 };
  return googleKeysCache.keys;
}

async function verifyGoogleIdToken(token) {
  const audiences = (process.env.GOOGLE_CLIENT_IDS || '')
    .split(',')
    .concat([process.env.GOOGLE_WEB_CLIENT_ID, process.env.GOOGLE_IOS_CLIENT_ID, process.env.GOOGLE_ANDROID_CLIENT_ID])
    .map(value => String(value || '').trim()).filter(Boolean);
  if (!audiences.length) throw Object.assign(new Error('Google aún no está configurado en Musa.'), { status: 503 });
  const rawToken = String(token || '');
  const parts = rawToken.split('.');
  if (parts.length !== 3 || rawToken.length > 8192) throw Object.assign(new Error('La respuesta de Google no es válida.'), { status: 401 });
  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    throw Object.assign(new Error('La respuesta de Google no es válida.'), { status: 401 });
  }
  const key = (await googleSigningKeys()).find(item => item.kid === header.kid && item.kty === 'RSA');
  if (!key || header.alg !== 'RS256') throw Object.assign(new Error('No se pudo validar la firma de Google.'), { status: 401 });
  const validSignature = verifySignature(
    'RSA-SHA256',
    Buffer.from(parts[0] + '.' + parts[1]),
    createPublicKey({ key, format: 'jwk' }),
    Buffer.from(parts[2], 'base64url'),
  );
  const issuerValid = payload.iss === 'accounts.google.com' || payload.iss === 'https://accounts.google.com';
  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  const email = String(payload.email || '').trim().toLowerCase();
  if (!validSignature || !issuerValid || Number(payload.exp) * 1000 <= Date.now() ||
      !audience.some(value => audiences.includes(String(value))) || payload.email_verified !== true || !email) {
    throw Object.assign(new Error('No se pudo confirmar la cuenta de Google.'), { status: 401 });
  }
  return { providerId: String(payload.sub), email, displayName: String(payload.name || email.split('@')[0]).slice(0, 60) };
}

async function verifyFacebookAccessToken(token) {
  const appId = process.env.FACEBOOK_APP_ID;
  const appSecret = process.env.FACEBOOK_APP_SECRET;
  const version = process.env.FACEBOOK_GRAPH_VERSION || 'v27.0';
  if (!appId || !appSecret) throw Object.assign(new Error('Facebook aún no está configurado en Musa.'), { status: 503 });
  if (!/^v\d+\.\d+$/.test(version) || String(token || '').length > 8192) {
    throw Object.assign(new Error('La respuesta de Facebook no es válida.'), { status: 401 });
  }
  const debugUrl = new URL('https://graph.facebook.com/' + version + '/debug_token');
  debugUrl.searchParams.set('input_token', token);
  debugUrl.searchParams.set('access_token', appId + '|' + appSecret);
  const debugResponse = await fetch(debugUrl, { signal: AbortSignal.timeout(10000) });
  if (!debugResponse.ok) throw Object.assign(new Error('No se pudo validar la cuenta de Facebook.'), { status: 502 });
  const debug = await debugResponse.json();
  if (debug.data?.is_valid !== true || String(debug.data.app_id) !== appId || debug.data.type !== 'USER') {
    throw Object.assign(new Error('La sesión de Facebook no es válida o ya venció.'), { status: 401 });
  }
  const meUrl = new URL('https://graph.facebook.com/' + version + '/me');
  meUrl.searchParams.set('fields', 'id,name,email');
  meUrl.searchParams.set('access_token', token);
  const meResponse = await fetch(meUrl, { signal: AbortSignal.timeout(10000) });
  if (!meResponse.ok) throw Object.assign(new Error('Facebook no compartió un correo con Musa.'), { status: 401 });
  const account = await meResponse.json();
  const email = String(account.email || '').trim().toLowerCase();
  if (!account.id || String(account.id) !== String(debug.data.user_id) || !email) {
    throw Object.assign(new Error('Facebook debe confirmar un correo para crear tu cuenta Musa.'), { status: 401 });
  }
  return { providerId: String(account.id), email, displayName: String(account.name || email.split('@')[0]).slice(0, 60) };
}

async function createSocialSession(provider, profile) {
  const client = await pool.connect();
  let user;
  try {
    await client.query('begin');
    const linked = await client.query(
      "select p.id,p.username,p.display_name as \"displayName\",p.email,p.theme_mode as \"themeMode\" " +
      "from social_accounts a join profiles p on p.id=a.user_id where a.provider=$1 and a.provider_user_id=$2",
      [provider, profile.providerId],
    );
    if (linked.rowCount) {
      user = linked.rows[0];
    } else {
      const existing = await client.query(
        "select id,username,display_name as \"displayName\",email,theme_mode as \"themeMode\",email_verified " +
        "from profiles where lower(email)=lower($1)",
        [profile.email],
      );
      if (existing.rowCount && !existing.rows[0].email_verified) {
        throw Object.assign(new Error('Ese correo ya tiene una cuenta pendiente. Verifica el correo e inicia sesión.'), { status: 409 });
      }
      if (existing.rowCount) {
        user = existing.rows[0];
      } else {
        let base = profile.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
        if (base.length < 3) base = 'musa' + base;
        base = base.slice(0, 18);
        let created = null;
        for (let attempt = 0; attempt < 12 && !created; attempt++) {
          const suffix = attempt === 0 ? '' : '_' + randomInt(1000, 10000);
          const username = (base.slice(0, 24 - suffix.length) + suffix).slice(0, 24);
          const taken = await client.query('select 1 from profiles where lower(username)=lower($1)', [username]);
          if (taken.rowCount) continue;
          const inserted = await client.query(
            "insert into profiles(username,display_name,email,password_hash,theme_mode,email_verified) " +
            "values($1,$2,$3,null,'dark',true) " +
            "returning id,username,display_name as \"displayName\",email,theme_mode as \"themeMode\"",
            [username, profile.displayName || base, profile.email],
          );
          created = inserted.rows[0];
        }
        if (!created) throw Object.assign(new Error('No pudimos asignar un usuario. Inténtalo otra vez.'), { status: 409 });
        user = created;
      }
      await client.query(
        'insert into social_accounts(provider,provider_user_id,user_id) values($1,$2,$3) on conflict(provider,provider_user_id) do nothing',
        [provider, profile.providerId, user.id],
      );
      const finalLink = await client.query(
        "select p.id,p.username,p.display_name as \"displayName\",p.email,p.theme_mode as \"themeMode\" " +
        "from social_accounts a join profiles p on p.id=a.user_id where a.provider=$1 and a.provider_user_id=$2",
        [provider, profile.providerId],
      );
      if (finalLink.rowCount) user = finalLink.rows[0];
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return { user, token: await createSession(user.id) };
}


async function audiusRequest(path) {
  const headers = process.env.AUDIUS_API_KEY ? { 'x-api-key': process.env.AUDIUS_API_KEY } : {};
  const response = await fetch(AUDIUS_API + path, { headers, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Audius respondió con estado ${response.status}.`);
  const payload = await response.json();
  if (!Array.isArray(payload.data)) throw new Error('Audius devolvió una respuesta inesperada.');
  return payload.data;
}

function mapAudiusTrack(track) {
  const id = String(track.id || '');
  if (!id || !track.title) return null;
  const artwork = track.artwork || track.cover_art || {};
  const artworkUrl = typeof artwork === 'string'
    ? artwork
    : artwork['1000x1000'] || artwork['480x480'] || artwork['150x150'] || null;
  const permalink = track.permalink || '';
  const trackUrl = permalink.startsWith('http')
    ? permalink
    : permalink ? `https://audius.co${permalink.startsWith('/') ? '' : '/'}${permalink}` : `https://audius.co/track/${encodeURIComponent(id)}`;
  return {
    id: `audius-${id}`,
    title: String(track.title),
    artist: String(track.user?.name || track.user?.handle || track.artist || 'Artista de Audius'),
    album: String(track.album?.title || track.album_name || track.genre || ''),
    artworkUrl,
    streamUrl: `${AUDIUS_API}/tracks/${encodeURIComponent(id)}/stream`,
    trackUrl,
    providerSongId: id,
  };
}

async function saveAudiusTracks(tracks) {
  const songs = tracks.map(mapAudiusTrack).filter(Boolean);
  for (const song of songs) {
    await pool.query(
      `insert into songs(id,title,artist,album,artwork_url,stream_url,track_url,provider,provider_song_id)
       values($1,$2,$3,$4,$5,$6,$7,'audius',$8)
       on conflict(id) do update set title=excluded.title,artist=excluded.artist,album=excluded.album,
         artwork_url=excluded.artwork_url,stream_url=excluded.stream_url,track_url=excluded.track_url`,
      [song.id, song.title, song.artist, song.album, song.artworkUrl, song.streamUrl, song.trackUrl, song.providerSongId],
    );
  }
  return songs;
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return `${salt.toString('hex')}:${derived.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  if (!stored?.includes(':')) return false;
  const [saltHex, hashHex] = stored.split(':');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  await pool.query(
    `insert into sessions(user_id, token_hash, expires_at) values($1, $2, now() + ($3 * interval '1 day'))`,
    [userId, tokenHash(token), SESSION_DAYS],
  );
  return token;
}

async function currentUser(req) {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  const result = await pool.query(
    `select p.id, p.username, p.display_name as "displayName", p.email, p.theme_mode as "themeMode"
     from sessions s join profiles p on p.id=s.user_id
     where s.token_hash=$1 and s.expires_at > now()`,
    [tokenHash(token)],
  );
  return result.rows[0] || null;
}

async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const url = new URL(req.url || '/', 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/health') {
      await pool.query('select 1');
      return send(res, 200, { ok: true, service: 'musa-api', database: 'connected' });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/register') {
      const input = await body(req);
      const displayName = String(input.displayName || '').trim();
      const username = String(input.username || '').trim().toLowerCase().replace(/^@/, '');
      const email = String(input.email || '').trim().toLowerCase();
      const password = String(input.password || '');
      if (displayName.length < 2 || displayName.length > 60) return send(res, 400, { error: 'Escribe un nombre de 2 a 60 caracteres.' });
      if (!/^[a-z0-9_]{3,24}$/.test(username)) return send(res, 400, { error: 'El usuario debe tener 3–24 letras, números o guiones bajos.' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return send(res, 400, { error: 'Escribe un correo válido.' });
      if (password.length < 8 || password.length > 128) return send(res, 400, { error: 'La contraseña debe tener entre 8 y 128 caracteres.' });
      if (process.env.NODE_ENV === 'production' && (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL)) {
        return send(res, 503, { error: 'El registro necesita configurar Resend con una dirección de envío verificada.' });
      }
      const duplicate = await pool.query(
        'select username,email from profiles where lower(username)=lower($1) or lower(email)=lower($2)',
        [username, email],
      );
      if (duplicate.rows.some(row => row.username.toLowerCase() === username)) {
        return send(res, 409, { error: 'Ese nombre de usuario ya está en uso.' });
      }
      if (duplicate.rows.some(row => String(row.email || '').toLowerCase() === email)) {
        return send(res, 409, { error: 'Ese correo ya tiene una cuenta.' });
      }
      const passwordHash = await hashPassword(password);
      const inserted = await pool.query(
        "insert into profiles(username,display_name,email,password_hash,theme_mode,email_verified) " +
        "values($1,$2,$3,$4,'dark',false) returning id,username,display_name as \"displayName\",email",
        [username, displayName, email, passwordHash],
      );
      const verification = await createVerificationChallenge(inserted.rows[0]);
      return send(res, 201, {
        verificationRequired: true,
        email,
        deliveryPending: Boolean(verification.deliveryPending),
        ...(verification.verificationCode ? { verificationCode: verification.verificationCode } : {}),
        ...(verification.deliveryPending ? { message: 'La cuenta quedó pendiente. No pudimos enviar el correo; vuelve a pedir el código en un momento.' } : {}),
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/verify-email') {
      const input = await body(req);
      const email = String(input.email || '').trim().toLowerCase();
      const code = String(input.code || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
        return send(res, 400, { error: 'Escribe el correo y el código de seis dígitos.' });
      }
      const result = await pool.query(
        "select p.id,p.username,p.display_name as \"displayName\",p.email,p.theme_mode as \"themeMode\",v.code_hash,v.attempts " +
        "from profiles p join email_verification_codes v on v.user_id=p.id " +
        "where lower(p.email)=lower($1) and p.email_verified=false and v.expires_at>now()",
        [email],
      );
      const row = result.rows[0];
      if (!row) return send(res, 400, { error: 'El código venció o no es válido. Solicita uno nuevo.' });
      if (row.attempts >= 5) return send(res, 429, { error: 'Se agotaron los intentos. Solicita un código nuevo.' });
      if (!(await verifyPassword(code, row.code_hash))) {
        await pool.query('update email_verification_codes set attempts=attempts+1 where user_id=$1', [row.id]);
        return send(res, 400, { error: 'El código no coincide. Revisa tu correo e inténtalo otra vez.' });
      }
      await pool.query('update profiles set email_verified=true where id=$1', [row.id]);
      await pool.query('delete from email_verification_codes where user_id=$1', [row.id]);
      const token = await createSession(row.id);
      const { code_hash: _codeHash, attempts: _attempts, ...user } = row;
      return send(res, 200, { token, user });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/resend-verification') {
      const input = await body(req);
      const email = String(input.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return send(res, 400, { error: 'Escribe un correo válido.' });
      }
      const result = await pool.query(
        'select id,email,email_verified from profiles where lower(email)=lower($1)',
        [email],
      );
      const user = result.rows[0];
      if (!user || user.email_verified) return send(res, 200, { ok: true, message: 'Si la cuenta necesita verificación, solicita otro código.' });
      const lastSent = await pool.query(
        "select created_at from email_verification_codes where user_id=$1 and created_at>now()-interval '30 seconds'",
        [user.id],
      );
      if (lastSent.rowCount) return send(res, 429, { error: 'Espera 30 segundos antes de pedir otro código.' });
      const verification = await createVerificationChallenge(user);
      return send(res, 200, {
        ok: true,
        verificationRequired: true,
        deliveryPending: Boolean(verification.deliveryPending),
        ...(verification.verificationCode ? { verificationCode: verification.verificationCode } : {}),
        ...(verification.deliveryPending ? { message: 'No pudimos enviar el correo. Inténtalo otra vez en un momento.' } : {}),
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      const input = await body(req);
      const email = String(input.email || '').trim().toLowerCase();
      const result = await pool.query(
        "select id,username,display_name as \"displayName\",email,theme_mode as \"themeMode\",password_hash,email_verified " +
        "from profiles where lower(email)=lower($1)",
        [email],
      );
      const row = result.rows[0];
      if (!row || !(await verifyPassword(String(input.password || ''), row.password_hash))) {
        return send(res, 401, { error: 'Correo o contraseña incorrectos.' });
      }
      if (!row.email_verified) {
        return send(res, 403, { error: 'Tu correo aún no está verificado. Solicita un código para continuar.' });
      }
      const { password_hash: _passwordHash, email_verified: _emailVerified, ...user } = row;
      const token = await createSession(user.id);
      return send(res, 200, { token, user });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/social') {
      const input = await body(req);
      const provider = String(input.provider || '');
      const credential = String(input.credential || '');
      if (!['google', 'facebook'].includes(provider) || !credential || credential.length > 8192) {
        return send(res, 400, { error: 'La solicitud de inicio social no es válida.' });
      }
      const profile = provider === 'google'
        ? await verifyGoogleIdToken(credential)
        : await verifyFacebookAccessToken(credential);
      const session = await createSocialSession(provider, profile);
      return send(res, 200, session);
    }
    const streamMatch = url.pathname.match(/^\/api\/streams\/(audius-[^/]+)$/);
    if (req.method === 'GET' && streamMatch) {
      const songId = decodeURIComponent(streamMatch[1]);
      const audiusId = songId.slice('audius-'.length);
      if (!/^[A-Za-z0-9_-]+$/.test(audiusId)) return send(res, 404, { error: 'No encontramos esa canción.' });
      const track = await pool.query(
        "select provider_song_id from songs where id=$1 and provider='audius'",
        [songId],
      );
      if (!track.rowCount || !track.rows[0].provider_song_id) return send(res, 404, { error: 'No encontramos esa canción reproducible.' });
      const headers = process.env.AUDIUS_API_KEY ? { 'x-api-key': process.env.AUDIUS_API_KEY } : {};
      let upstream;
      try {
        upstream = await fetch(
          AUDIUS_API + '/tracks/' + encodeURIComponent(track.rows[0].provider_song_id) + '/stream?no_redirect=true',
          { headers, signal: AbortSignal.timeout(15000) },
        );
      } catch {
        return send(res, 502, { error: 'No se pudo conectar con la transmisión de esta canción.' });
      }
      if (!upstream.ok) return send(res, 502, { error: 'La transmisión no está disponible en este momento.' });
      let payload;
      try { payload = await upstream.json(); } catch {
        return send(res, 502, { error: 'No se pudo preparar el audio de esta canción.' });
      }
      let audioUrl;
      try { audioUrl = new URL(payload.data); } catch { audioUrl = null; }
      if (!audioUrl || audioUrl.protocol !== 'https:') return send(res, 502, { error: 'No se pudo preparar el audio de esta canción.' });
      res.writeHead(302, {
        Location: audioUrl.toString(),
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
      });
      return res.end();
    }

    const user = await currentUser(req);
    if (!user) return send(res, 401, { error: 'Inicia sesión para continuar.' });

    if (req.method === 'GET' && url.pathname === '/api/auth/me') return send(res, 200, { user });
    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
      await pool.query('delete from sessions where token_hash=$1', [tokenHash(token)]);
      return send(res, 200, { ok: true });
    }
    if (req.method === 'PATCH' && url.pathname === '/api/me/theme') {
      const input = await body(req);
      if (!['light', 'dark'].includes(input.themeMode)) return send(res, 400, { error: 'El tema debe ser light o dark.' });
      const result = await pool.query(
        `update profiles set theme_mode=$1 where id=$2
         returning id, username, display_name as "displayName", email, theme_mode as "themeMode"`,
        [input.themeMode, user.id],
      );
      return send(res, 200, { user: result.rows[0] });
    }
    if (req.method === 'GET' && url.pathname === '/api/me/playlists') {
      const result = await pool.query(
        `select p.id, p.name, p.description, p.created_at as "createdAt", p.updated_at as "updatedAt",
           count(pt.song_id)::int as "trackCount",
           (select s.artwork_url from playlist_tracks cover
             join songs s on s.id=cover.song_id
             where cover.playlist_id=p.id order by cover.position limit 1) as "artworkUrl"
         from playlists p left join playlist_tracks pt on pt.playlist_id=p.id
         where p.user_id=$1 group by p.id order by p.updated_at desc, p.created_at desc`, [user.id],
      );
      return send(res, 200, { playlists: result.rows });
    }
    if (req.method === 'POST' && url.pathname === '/api/me/playlists') {
      const input = await body(req);
      const name = String(input.name || '').trim();
      const description = String(input.description || '').trim().slice(0, 240);
      if (!name || name.length > 80) return send(res, 400, { error: 'El nombre debe tener entre 1 y 80 caracteres.' });
      const result = await pool.query(
        `insert into playlists(user_id,name,description) values($1,$2,$3)
         returning id, name, description, created_at as "createdAt", updated_at as "updatedAt"`,
        [user.id, name, description],
      );
      return send(res, 201, { playlist: { ...result.rows[0], trackCount: 0, artworkUrl: null } });
    }
    const playlistTracksMatch = url.pathname.match(/^\/api\/me\/playlists\/([^/]+)\/tracks(?:\/([^/]+))?$/);
    if (playlistTracksMatch && req.method === 'POST' && !playlistTracksMatch[2]) {
      const playlistId = decodeURIComponent(playlistTracksMatch[1]);
      const input = await body(req);
      const songId = String(input.songId || '');
      const owned = await pool.query('select id from playlists where id=$1 and user_id=$2', [playlistId, user.id]);
      if (!owned.rowCount) return send(res, 404, { error: 'No encontramos esa playlist.' });
      const song = await pool.query('select id from songs where id=$1 and stream_url is not null', [songId]);
      if (!song.rowCount) return send(res, 404, { error: 'No encontramos una pista reproducible.' });
      const inserted = await pool.query(
        `insert into playlist_tracks(playlist_id,song_id,position)
         values($1,$2,coalesce((select max(position)+1 from playlist_tracks where playlist_id=$1),0))
         on conflict(playlist_id,song_id) do nothing returning song_id`, [playlistId, songId],
      );
      if (inserted.rowCount) await pool.query('update playlists set updated_at=now() where id=$1', [playlistId]);
      return send(res, 200, { ok: true, added: Boolean(inserted.rowCount) });
    }
    if (playlistTracksMatch && req.method === 'DELETE' && playlistTracksMatch[2]) {
      const playlistId = decodeURIComponent(playlistTracksMatch[1]);
      const songId = decodeURIComponent(playlistTracksMatch[2]);
      const result = await pool.query(
        `delete from playlist_tracks pt using playlists p
         where pt.playlist_id=p.id and p.user_id=$1 and p.id=$2 and pt.song_id=$3 returning pt.song_id`,
        [user.id, playlistId, songId],
      );
      if (!result.rowCount) return send(res, 404, { error: 'No encontramos esa canción en la playlist.' });
      await pool.query('update playlists set updated_at=now() where id=$1 and user_id=$2', [playlistId, user.id]);
      return send(res, 200, { ok: true });
    }
    const playlistMatch = url.pathname.match(/^\/api\/me\/playlists\/([^/]+)$/);
    if (playlistMatch && req.method === 'GET') {
      const playlistId = decodeURIComponent(playlistMatch[1]);
      const playlist = await pool.query(
        `select p.id, p.name, p.description, p.created_at as "createdAt", p.updated_at as "updatedAt",
           count(pt.song_id)::int as "trackCount",
           (select s.artwork_url from playlist_tracks cover
             join songs s on s.id=cover.song_id
             where cover.playlist_id=p.id order by cover.position limit 1) as "artworkUrl"
         from playlists p left join playlist_tracks pt on pt.playlist_id=p.id
         where p.id=$1 and p.user_id=$2 group by p.id`, [playlistId, user.id],
      );
      if (!playlist.rowCount) return send(res, 404, { error: 'No encontramos esa playlist.' });
      const songs = await pool.query(
        `select s.id, s.title, s.artist, s.album, s.artwork_url as "artworkUrl",
           s.stream_url as "streamUrl", s.track_url as "trackUrl"
         from playlist_tracks pt join songs s on s.id=pt.song_id
         where pt.playlist_id=$1 order by pt.position`, [playlistId],
      );
      return send(res, 200, { playlist: playlist.rows[0], songs: songs.rows });
    }
    if (playlistMatch && req.method === 'DELETE') {
      const result = await pool.query('delete from playlists where id=$1 and user_id=$2 returning id', [decodeURIComponent(playlistMatch[1]), user.id]);
      if (!result.rowCount) return send(res, 404, { error: 'No encontramos esa playlist.' });
      return send(res, 200, { ok: true });
    }
    if (req.method === 'GET' && url.pathname === '/api/songs') {
      const term = String(url.searchParams.get('q') || '').trim().slice(0, 100);
      {
        try {
          const endpoint = term
            ? `/tracks/search?query=${encodeURIComponent(term)}&limit=30`
            : '/tracks/trending?limit=30';
          const tracks = await audiusRequest(endpoint);
          return send(res, 200, { songs: await saveAudiusTracks(tracks.filter(track => track.is_streamable !== false)) });
        } catch (error) { console.warn('Audius search unavailable; using the saved catalog:', error.message); }
      }
      const q = `%${term}%`;
      const result = await pool.query(
        `select id, title, artist, album, artwork_url as "artworkUrl", stream_url as "streamUrl", track_url as "trackUrl" from songs
         where provider='audius' and stream_url is not null
           and ($2 = '' or title ilike $1 or artist ilike $1 or coalesce(album,'') ilike $1)
         order by title limit 60`, [q, term],
      );
      return send(res, 200, { songs: result.rows });
    }
    if (req.method === 'GET' && url.pathname === '/api/me/favorites') {
      const result = await pool.query(
        `select s.id, s.title, s.artist, s.album, s.artwork_url as "artworkUrl", s.stream_url as "streamUrl", s.track_url as "trackUrl" from favorites f
         join songs s on s.id=f.song_id where f.user_id=$1 order by f.created_at desc`, [user.id],
      );
      return send(res, 200, { songs: result.rows });
    }
    const favoriteMatch = url.pathname.match(/^\/api\/me\/favorites\/([^/]+)$/);
    if (favoriteMatch && req.method === 'POST') {
      const result = await pool.query(
        `insert into favorites(user_id,song_id) select $1,id from songs where id=$2
         on conflict do nothing returning song_id`, [user.id, decodeURIComponent(favoriteMatch[1])],
      );
      if (!result.rowCount) {
        const exists = await pool.query('select 1 from songs where id=$1', [decodeURIComponent(favoriteMatch[1])]);
        if (!exists.rowCount) return send(res, 404, { error: 'No encontramos esa canción.' });
      }
      return send(res, 200, { ok: true });
    }
    if (favoriteMatch && req.method === 'DELETE') {
      await pool.query('delete from favorites where user_id=$1 and song_id=$2', [user.id, decodeURIComponent(favoriteMatch[1])]);
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'No encontramos esta ruta.' });
  } catch (error) {
    if (error.status) return send(res, error.status, { error: error.message });
    if (error.code === '23505') {
      const constraint = String(error.constraint || '').toLowerCase();
      const message = constraint.includes('username')
        ? 'Ese nombre de usuario ya está en uso. Elige otro para crear tu cuenta.'
        : constraint.includes('email')
          ? 'Ese correo ya tiene una cuenta. Inicia sesión o solicita la verificación si quedó pendiente.'
          : 'Ese correo o nombre de usuario ya tiene una cuenta. Comprueba los datos e inicia sesión si ya te registraste.';
      return send(res, 409, { error: message });
    }
    console.error(error);
    return send(res, 500, { error: 'Ocurrió un problema. Inténtalo de nuevo.' });
  }
}

async function prepareDatabase() {
  const database = await pool.connect();
  try {
    await database.query('select pg_advisory_lock($1)', [751092341]);
    await runDatabaseMigrations(database);
  } finally {
    await database.query('select pg_advisory_unlock($1)', [751092341]).catch(() => undefined);
    database.release();
  }
}

async function runDatabaseMigrations(database) {
  await database.query('alter table profiles add column if not exists email_verified boolean not null default true');
  await database.query('create unique index if not exists profiles_username_normalized_uidx on profiles (lower(username))');
  await database.query('create unique index if not exists profiles_email_normalized_uidx on profiles (lower(email)) where email is not null');
  await database.query("create table if not exists email_verification_codes (user_id uuid primary key references profiles(id) on delete cascade, code_hash text not null, attempts integer not null default 0, expires_at timestamptz not null, created_at timestamptz not null default now())");
  await database.query("create table if not exists social_accounts (provider text not null check (provider in ('google','facebook')), provider_user_id text not null, user_id uuid not null references profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key(provider,provider_user_id))");
  await database.query('create index if not exists social_accounts_user_idx on social_accounts(user_id)');
  await database.query('alter table songs add column if not exists stream_url text');
  await database.query(`create table if not exists playlists (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles(id) on delete cascade,
    name text not null check (char_length(trim(name)) between 1 and 80),
    description text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`);
  await database.query('create index if not exists playlists_user_updated_idx on playlists(user_id, updated_at desc)');
  await database.query(`create table if not exists playlist_tracks (
    playlist_id uuid not null references playlists(id) on delete cascade,
    song_id text not null references songs(id) on delete cascade,
    position integer not null check (position >= 0),
    added_at timestamptz not null default now(),
    primary key (playlist_id, song_id),
    unique (playlist_id, position)
  )`);
  await database.query('create index if not exists playlist_tracks_order_idx on playlist_tracks(playlist_id, position)');
}
let databaseInitialization;
function initializeDatabase() {
  if (!databaseInitialization) {
    databaseInitialization = prepareDatabase().catch(error => {
      databaseInitialization = undefined;
      throw error;
    });
  }
  return databaseInitialization;
}

export { handler, initializeDatabase };

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = createServer(handler);
  initializeDatabase()
    .then(() => server.listen(port, '0.0.0.0', () => console.log(`Musa API en puerto ${port}`)))
    .catch(error => { console.error('No se pudo preparar la base de datos de Musa:', error); process.exit(1); });
  server.on('close', () => pool.end());
}
