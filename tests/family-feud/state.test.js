const test = require('node:test');
const assert = require('node:assert/strict');
require('../../src/games/family-feud/state.js');

const { createGame, boardAnswers, chooseTeam, openAnswer, strike, nextRound, isLastRound } = globalThis.MFG.familyFeud;

const round = (...points) => ({ question: 'Q', answers: points.map((p, i) => ({ text: `a${i}`, points: p })) });
const deck = { rounds: [round(10, 40, 30), round(5, 6, 7)] };
const NAMES = ['Ada', 'Bo', 'Cy'];

// Answer indexes are board positions: 0 = 40, 1 = 30, 2 = 10.
const game = (names = NAMES) => createGame(deck, names);
const playing = (team = 1, state = game()) => chooseTeam(state, team);
const stealing = (team = 1, state = game()) => strike(strike(strike(playing(team, state))));
const openAll = (state) => [0, 1, 2].reduce(openAnswer, state);
const over = () => openAll(playing());
const scores = (state) => state.teams.map((team) => team.score);

test('new game', () => {
  assert.deepEqual(game(), {
    teams: NAMES.map((name) => ({ name, score: 0 })),
    roundIndex: 0,
    roundCount: 2,
    phase: 'faceoff',
    answers: [{ text: 'a1', points: 40, open: false }, { text: 'a2', points: 30, open: false }, { text: 'a0', points: 10, open: false }],
    playingTeam: null,
    activeTeam: null,
    roundWinner: null,
    strikes: 0,
    bank: 0,
  });
});

test('board order keeps ties in file order', () => {
  const tied = round(10, 20, 10, 20);
  const before = structuredClone(tied);
  assert.deepEqual(boardAnswers(tied).map((a) => a.text), ['a1', 'a3', 'a0', 'a2']);
  assert.deepEqual(tied, before);
});

test('face-off', () => {
  const state = openAnswer(game(), 0);
  assert.equal(state.bank, 40);
  assert.equal(state.phase, 'faceoff');
  assert.equal(strike(state), state);
});

test('choose team', () => {
  const state = playing(1);
  assert.equal(state.phase, 'play');
  assert.equal(state.playingTeam, 1);
  assert.equal(state.activeTeam, 1);
});

test('all answers opened in the face-off, then choose team', () => {
  const state = chooseTeam(openAll(game()), 2);
  assert.equal(state.phase, 'roundOver');
  assert.equal(state.playingTeam, 2);
  assert.equal(state.activeTeam, 2);
  assert.equal(state.roundWinner, 2);
  assert.deepEqual(scores(state), [0, 0, 80]);
});

test('clear the board', () => {
  const state = over();
  assert.equal(state.phase, 'roundOver');
  assert.equal(state.roundWinner, 1);
  assert.equal(state.bank, 80);
  assert.deepEqual(scores(state), [0, 80, 0]);
});

test('three strikes', () => {
  const two = strike(strike(playing(1)));
  assert.equal(two.phase, 'play');
  assert.equal(two.strikes, 2);
  const three = strike(two);
  assert.equal(three.phase, 'steal');
  assert.equal(three.activeTeam, 2);
  assert.equal(three.playingTeam, 1);
  assert.equal(three.strikes, 3);
});

test('steal works', () => {
  const state = openAnswer(stealing(1, openAnswer(game(), 0)), 1);
  assert.equal(state.phase, 'roundOver');
  assert.equal(state.roundWinner, 2);
  assert.equal(state.strikes, 3);
  assert.deepEqual(scores(state), [0, 0, 70]);
});

test('opening the last closed answer is a steal', () => {
  const state = openAnswer(stealing(1, openAnswer(openAnswer(game(), 0), 1)), 2);
  assert.equal(state.roundWinner, 2);
  assert.deepEqual(scores(state), [0, 0, 80]);
});

test('steal passes on in a circle until nobody is left', () => {
  for (const [playingTeam, stealers] of [[0, [1, 2]], [1, [2, 0]], [2, [0, 1]]]) {
    let state = stealing(playingTeam, openAnswer(game(), 0));
    for (const stealer of stealers) {
      assert.equal(state.phase, 'steal');
      assert.equal(state.activeTeam, stealer);
      state = strike(state);
    }
    assert.equal(state.phase, 'roundOver');
    assert.equal(state.roundWinner, playingTeam);
    assert.equal(state.strikes, 3);
    assert.equal(state.teams[playingTeam].score, 40);
    assert.equal(scores(state).reduce((a, b) => a + b), 40);
  }
});

test('2 teams: one missed steal ends the round', () => {
  for (const playingTeam of [0, 1]) {
    const state = strike(stealing(playingTeam, game(['Ada', 'Bo'])));
    assert.equal(state.phase, 'roundOver');
    assert.equal(state.roundWinner, playingTeam);
    assert.deepEqual(scores(state), [0, 0]); // empty bank still has a winner
  }
});

test('after the round, opening scores nothing', () => {
  const ended = strike(strike(stealing(1, openAnswer(game(), 0))));
  const state = openAnswer(ended, 1);
  assert.equal(state.answers[1].open, true);
  assert.equal(state.bank, 40);
  assert.deepEqual(scores(state), scores(ended));
});

test('next round', () => {
  const ended = openAnswer(stealing(), 0); // three strikes to reset
  const state = nextRound(ended, deck);
  assert.deepEqual(state, {
    ...game(),
    teams: ended.teams,
    roundIndex: 1,
    answers: [7, 6, 5].map((points, i) => ({ text: `a${2 - i}`, points, open: false })),
  });
});

test('last round', () => {
  assert.equal(isLastRound(game()), false);
  const last = openAll(playing(0, nextRound(over(), deck)));
  assert.equal(last.phase, 'roundOver');
  assert.equal(isLastRound(last), true);
  assert.equal(nextRound(last, deck), last);
});

test('actions that are not allowed return the same state', () => {
  const same = (state, action, ...args) => assert.equal(action(state, ...args), state, action.name);
  same(openAnswer(game(), 0), openAnswer, 0);
  for (const bad of [-1, 3]) {
    same(game(), openAnswer, bad);
    same(game(), chooseTeam, bad);
  }
  for (const state of [playing(), stealing(), over()]) same(state, chooseTeam, 0);
  for (const state of [game(), over()]) same(state, strike);
  for (const state of [game(), playing(), stealing()]) same(state, nextRound, deck);
});

test('input is never changed', () => {
  const unchanged = (input, action, ...args) => {
    const before = structuredClone(input);
    assert.notEqual(action(input, ...args), input, action.name);
    assert.deepEqual(input, before, action.name);
  };
  unchanged(game(), chooseTeam, 0);
  unchanged(openAll(game()), chooseTeam, 0); // ends the round at once
  for (const state of [game(), playing(), stealing(), strike(strike(stealing()))]) unchanged(state, openAnswer, 0);
  unchanged(openAnswer(openAnswer(playing(), 0), 1), openAnswer, 2); // clears the board
  unchanged(playing(), strike);
  unchanged(strike(strike(playing())), strike); // starts the steal
  unchanged(stealing(), strike); // passes on
  unchanged(strike(stealing()), strike); // ends the round
  unchanged(over(), nextRound, deck);
});
