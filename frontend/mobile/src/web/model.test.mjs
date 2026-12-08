import assert from 'node:assert/strict';
import test from 'node:test';
import { albumId, distinctBy, parseAlbumId, parseRoute, routeHref, toggleValue } from './model.ts';

test('round-trips web screens and IDs through the browser hash, with a safe fallback', () => {
  assert.deepEqual(parseRoute(routeHref('artist', 'Nora Sol')), { page: 'artist', id: 'Nora Sol' });
  assert.deepEqual(parseRoute('#/search/caf%C3%A9'), { page: 'search', id: 'café' });
  assert.deepEqual(parseRoute('#/missing'), { page: 'home', id: '' });
  assert.deepEqual(parseRoute('#/artist/%ff'), { page: 'artist', id: '' });
});

test('album routes keep the artist and the album together', () => {
  const id = albumId({ artist: 'Nora Sol', album: 'Jardín nocturno' });
  assert.deepEqual(parseAlbumId(parseRoute(routeHref('album', id)).id), { artist: 'Nora Sol', album: 'Jardín nocturno' });
});

test('keeps the first item for each key', () => {
  assert.deepEqual(distinctBy([{ a: 'x', n: 1 }, { a: 'x', n: 2 }, { a: 'y', n: 3 }], (item) => item.a).map((item) => item.n), [1, 3]);
});

test('toggles values without duplicates or mutation', () => {
  const values = ['luna', 'bruma'];
  assert.deepEqual(toggleValue(values, 'luna'), ['bruma']);
  assert.deepEqual(toggleValue(values, 'cafe'), ['luna', 'bruma', 'cafe']);
  assert.deepEqual(values, ['luna', 'bruma']);
});
