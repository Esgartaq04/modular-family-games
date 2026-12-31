const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/setup.js');
require('../src/registry.js');
require('../src/deck-checks.js');
require('../src/games/jeopardy/validate.js');
require('../src/games/jeopardy/view.js');
const sample = require('../docs/design/sample-deck.json');

const { games, readDeck, resizeTeams, finalNames } = globalThis.MFG;

test('readDeck explains a file that is not JSON', () => {
  assert.deepEqual(readDeck('{oops', { validate: () => [] }), {
    deck: null,
    errors: ['This file isn\'t valid JSON. Check for a missing comma, quote or bracket.'],
  });
});

test('readDeck returns the validator\'s errors and no deck', () => {
  assert.deepEqual(readDeck('{}', { validate: () => ['Nope.'] }), { deck: null, errors: ['Nope.'] });
});

test('readDeck returns a deck that passes', () => {
  assert.deepEqual(readDeck('{"a":1}', { validate: () => [] }), { deck: { a: 1 }, errors: [] });
});

test('resizeTeams keeps typed names, numbers new ones and clamps to 2 through 8', () => {
  assert.deepEqual(resizeTeams(['Team 1', 'Cousins'], 3), ['Team 1', 'Cousins', 'Team 3']);
  assert.deepEqual(resizeTeams(['Team 1', 'Cousins', 'Team 3'], 2), ['Team 1', 'Cousins']);
  assert.equal(resizeTeams([], 1).length, 2);
  assert.equal(resizeTeams([], 9).length, 8);
});

test('finalNames trims and numbers blank names by position', () => {
  assert.deepEqual(finalNames(['  ', ' Cousins ']), ['Team 1', 'Cousins']);
  assert.deepEqual(finalNames(['Cousins', '']), ['Cousins', 'Team 2']);
});

test('Jeopardy summarizes the sample deck', () => {
  assert.equal(games.find(({ id }) => id === 'jeopardy').summarize(sample), '2 categories, 4 clues');
});
