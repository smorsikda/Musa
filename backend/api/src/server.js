import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { promisify } from 'node:util';
import pg from 'pg';

const { Pool } = pg;
const scrypt = promisify(scryptCallback);
const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://musa:musa_dev_password@localhost:5432/musa' });
const port = Number(process.env.PORT || 4000);
const SESSION_DAYS = 30;
const AUDIUS_API = 'https://api.audius.co/v1';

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
      const passwordHash = await hashPassword(password);
      const inserted = await pool.query(
        `insert into profiles(username, display_name, email, password_hash, theme_mode)
         values($1, $2, $3, $4, 'dark')
         returning id, username, display_name as "displayName", email, theme_mode as "themeMode"`,
        [username, displayName, email, passwordHash],
      );
      const user = inserted.rows[0];
      const token = await createSession(user.id);
      return send(res, 201, { token, user });
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      const input = await body(req);
      const email = String(input.email || '').trim().toLowerCase();
      const result = await pool.query(
        `select id, username, display_name as "displayName", email, theme_mode as "themeMode", password_hash
         from profiles where email=$1`, [email],
      );
      const row = result.rows[0];
      if (!row || !(await verifyPassword(String(input.password || ''), row.password_hash))) {
        return send(res, 401, { error: 'Correo o contraseña incorrectos.' });
      }
      const { password_hash: _passwordHash, ...user } = row;
      const token = await createSession(user.id);
      return send(res, 200, { token, user });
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
    if (error.code === '23505') return send(res, 409, { error: 'Ese correo o nombre de usuario ya está registrado.' });
    console.error(error);
    return send(res, 500, { error: 'Ocurrió un problema. Inténtalo de nuevo.' });
  }
}

const server = createServer(handler);
async function prepareDatabase() {
  await pool.query('alter table songs add column if not exists stream_url text');
  await pool.query(`create table if not exists playlists (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles(id) on delete cascade,
    name text not null check (char_length(trim(name)) between 1 and 80),
    description text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`);
  await pool.query('create index if not exists playlists_user_updated_idx on playlists(user_id, updated_at desc)');
  await pool.query(`create table if not exists playlist_tracks (
    playlist_id uuid not null references playlists(id) on delete cascade,
    song_id text not null references songs(id) on delete cascade,
    position integer not null check (position >= 0),
    added_at timestamptz not null default now(),
    primary key (playlist_id, song_id),
    unique (playlist_id, position)
  )`);
  await pool.query('create index if not exists playlist_tracks_order_idx on playlist_tracks(playlist_id, position)');
}
prepareDatabase()
  .then(() => server.listen(port, '0.0.0.0', () => console.log(`Musa API en puerto ${port}`)))
  .catch(error => { console.error('No se pudo preparar la base de datos de Musa:', error); process.exit(1); });
server.on('close', () => pool.end());
