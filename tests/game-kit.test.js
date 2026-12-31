const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/game-kit.js');

const { winners } = globalThis.MFG.kit;

const teams = (...scores) => scores.map((score, i) => ({ name: ['Ada', 'Bo', 'Cy'][i], score }));

test('winners: a clear lead gives one name', () => {
  assert.deepEqual(winners(teams(200, 0, 0)), ['Ada']);
  assert.deepEqual(winners(teams(0, 200, 100)), ['Bo']);
});

test('winners: a tie gives both in team order', () => {
  assert.deepEqual(winners(teams(100, 0, 100)), ['Ada', 'Cy']);
});

test('winners: all on 0 gives everyone', () => {
  assert.deepEqual(winners(teams(0, 0, 0)), ['Ada', 'Bo', 'Cy']);
});
