import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const behavior = await import('./behavior.ts').catch((error) => {
 if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
 return {};
});

const luna = { id: 'luna' };
const cafe = { id: 'cafe' };
const bruma = { id: 'bruma' };

test('Moving a queued song to the front preserves the order of the remaining songs', () => {
 assert.equal(typeof behavior.bringToFront, 'function', 'queue reordering is not implemented');
 assert.deepEqual(behavior.bringToFront([luna, cafe, bruma], 'bruma'), [bruma, luna, cafe]);
 assert.deepEqual(behavior.bringToFront([luna, cafe], 'other'), [luna, cafe]);
});

test('Onboarding only continues with three or more selected genres', () => {
 assert.equal(typeof behavior.canContinueOnboarding, 'function', 'onboarding minimum is not implemented');
 assert.equal(behavior.canContinueOnboarding(['Indie', 'Jazz']), false);
 assert.equal(behavior.canContinueOnboarding(['Indie', 'Jazz', 'Folk']), true);
});
