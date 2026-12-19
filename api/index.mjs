import { handler, initializeDatabase } from '../backend/api/src/server.js';

export default async function musaApi(req, res) {
  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const forwardedPath = requestUrl.searchParams.get('__musaPath');

  if (forwardedPath !== null) {
    const segments = forwardedPath.split('/');
    if (!forwardedPath || segments.some(segment => !segment || segment === '.' || segment === '..' || segment.includes('\\'))) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'La ruta de Musa no es válida.' }));
      return;
    }

    requestUrl.searchParams.delete('__musaPath');
    const query = requestUrl.searchParams.toString();
    req.url = `/api/${forwardedPath}${query ? `?${query}` : ''}`;
  }

  if (!process.env.DATABASE_URL) {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'La base de datos de Musa aún no está configurada.' }));
    return;
  }
  try {
    await initializeDatabase();
  } catch (error) {
    console.error('No se pudo preparar la base de datos de Musa:', error);
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'El servicio de Musa no está disponible temporalmente.' }));
    return;
  }
  return handler(req, res);
}
