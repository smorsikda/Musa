import { handler, initializeDatabase } from '../backend/api/src/server.js';

export default async function musaApi(req, res) {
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
