import test from 'node:test';
import assert from 'node:assert/strict';
import { navigate, previous } from '../src/navigation.ts';
test('navigation preserves back history without repeating the same screen', () => {
 assert.deepEqual(navigate(['home'], 'search'), ['home', 'search']);
 assert.deepEqual(navigate(['home', 'search'], 'search'), ['home', 'search']);
 assert.deepEqual(previous(['home', 'search']), ['home']);
 assert.deepEqual(previous(['home']), ['home']);
});
