const test = require('node:test');
const assert = require('node:assert/strict');
require('../../src/games/jeopardy/state.js');
const deck = require('../../docs/design/sample-deck.json');

const { createGame, openClue, correct, miss, reveal, closeCard, nextTeam, isOver } = globalThis.MFG.jeopardy;

const NAMES = ['Ada', 'Bo', 'Cy'];
const game = () => createGame(deck, NAMES);
const open = (state = game()) => openClue(state, 0, 1); // Animals 200
const card = (state) => state.cards[0][1];
const scores = (state) => state.teams.map((team) => team.score);
const allMiss = (state) => miss(miss(miss(state)));
test('new game', () => {
  const state = game();
  assert.deepEqual(state.teams, NAMES.map((name) => ({ name, score: 0 })));
  assert.equal(state.control, 0);
  assert.equal(state.clue, null);
  assert.deepEqual(state.cards, deck.categories.map(({ clues }) => clues.map(
    ({ points }) => ({ status: 'open', basePoints: points, currentPoints: points }),
  )));
});

test('open', () => {
  assert.deepEqual(open().clue, {
    categoryIndex: 0, clueIndex: 1, originTeam: 0, activeResponder: 0, attemptCount: 0, revealed: false,
  });
});

test('correct first try', () => {
  const state = correct(open());
  assert.deepEqual(scores(state), [200, 0, 0]);
  assert.equal(card(state).status, 'completed');
  assert.equal(state.control, 1); // the turn rotates even after a correct answer
  assert.equal(state.clue, null);
});

test('miss, then correct', () => {
  const missed = miss(open());
  assert.equal(missed.clue.attemptCount, 1);
  const state = correct(missed);
  assert.deepEqual(scores(state), [0, 200, 0]);
  assert.equal(state.control, 1);
});

test('a later steal still passes the turn to the team after the origin', () => {
  const state = correct(miss(miss(open())));
  assert.deepEqual(scores(state), [0, 0, 200]);
  assert.equal(state.control, 1);
});

test('the turn wraps from the last team to the first', () => {
  assert.equal(correct(open({ ...game(), control: 2 })).control, 0);
});

test('steal wraps past the last team', () => {
  const state = miss(open({ ...game(), control: 2 }));
  assert.equal(state.clue.originTeam, 2);
  assert.equal(state.clue.activeResponder, 0);
});

test('everyone misses', () => {
  const state = allMiss(open());
  assert.deepEqual(card(state), { status: 'failed_double', basePoints: 200, currentPoints: 400 });
  assert.deepEqual(scores(state), [0, 0, 0]);
  assert.equal(state.clue, null);
  assert.equal(state.control, 1);
});

test('2x card won', () => {
  const state = correct(open(allMiss(open())));
  assert.deepEqual(scores(state), [0, 400, 0]);
  assert.equal(card(state).status, 'completed');
});

test('2x card stolen passes the turn to the team after its origin', () => {
  const state = correct(miss(open(allMiss(open())))); // origin 1, won by team 2
  assert.deepEqual(scores(state), [0, 0, 400]);
  assert.equal(state.control, 2);
  assert.equal(correct(miss(miss(open(allMiss(open()))))).control, 2); // won by team 0
});

test('2x card fails again without doubling further', () => {
  const state = allMiss(open(allMiss(open())));
  assert.deepEqual(card(state), { status: 'failed_double', basePoints: 200, currentPoints: 400 });
});

test('2x card opened by another team wraps around the new origin', () => {
  const opened = open(allMiss(open()));
  assert.equal(opened.clue.originTeam, 1);
  const twice = miss(miss(opened));
  assert.equal(twice.clue.activeResponder, 0);
  assert.equal(nextTeam(twice), null);
  assert.equal(miss(twice).control, 2);
});

test('nextTeam', () => {
  let state = open();
  assert.equal(nextTeam(state), 1);
  state = miss(state);
  assert.equal(nextTeam(state), 2);
  state = miss(state);
  assert.equal(nextTeam(state), null);
  assert.equal(nextTeam(game()), null);
});

test('reveal removes the steal', () => {
  const state = reveal(open());
  assert.equal(state.clue.revealed, true);
  assert.equal(miss(state), state);
  assert.equal(reveal(state), state);
  assert.deepEqual(scores(correct(state)), [200, 0, 0]);
});

test('close card', () => {
  const hidden = open();
  assert.equal(closeCard(hidden), hidden);
  const state = closeCard(reveal(hidden));
  assert.equal(card(state).status, 'completed');
  assert.deepEqual(scores(state), [0, 0, 0]);
  assert.equal(state.clue, null);
  assert.equal(state.control, 1);
});

test('actions that are not allowed return the same state', () => {
  const done = correct(open());
  assert.equal(open(done), done);
  const opened = open();
  assert.equal(openClue(opened, 1, 0), opened);
  const idle = game();
  for (const action of [correct, miss, reveal, closeCard]) assert.equal(action(idle), idle);
  for (const [i, j] of [[9, 0], [0, 9], [-1, 0], [0, -1]]) assert.equal(openClue(idle, i, j), idle);
});

test('input is never changed', () => {
  const unchanged = (action, input, ...args) => {
    const before = structuredClone(input);
    action(input, ...args);
    assert.deepEqual(input, before, action.name);
  };
  unchanged(openClue, game(), 0, 1);
  for (const action of [correct, miss, reveal]) unchanged(action, open());
  unchanged(closeCard, reveal(open()));
  unchanged(miss, miss(miss(open()))); // the miss that ends the clue
});

test('isOver', () => {
  let state = allMiss(open());
  state.cards.forEach((clues, i) => clues.forEach((_, j) => {
    if (i !== 0 || j !== 1) state = correct(openClue(state, i, j));
  }));
  assert.equal(isOver(state), false);
  assert.equal(isOver(correct(open(state))), true);
});
