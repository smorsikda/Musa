import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupResults } from './search.ts';

const songs = [
  { id: 'luna', artist: 'Nora Sol', album: 'Jardín nocturno' },
  { id: 'hojas', artist: 'Nora Sol', album: 'Jardín nocturno' },
  { id: 'flor', artist: 'Clara Luz', album: 'Sencillo' },
];

const ids = (list) => list.map((song) => song.id);

test('groups server results into one artist and one album entry each', () => {
  const result = groupResults(songs, 'nora');
  assert.equal(result.state, 'results');
  assert.deepEqual(ids(result.songs), ['luna', 'hojas', 'flor']);
  assert.deepEqual(ids(result.artists), ['luna', 'flor']);
  assert.deepEqual(ids(result.albums), ['luna', 'flor']);
});

test('a blank query browses and a query without results is empty', () => {
  assert.equal(groupResults(songs, '  ').state, 'browse');
  assert.deepEqual(groupResults([], 'xylo'), { state: 'empty', songs: [], artists: [], albums: [] });
});
