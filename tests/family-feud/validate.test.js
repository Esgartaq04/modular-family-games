const test = require('node:test');
const assert = require('node:assert/strict');
require('../../src/deck-checks.js');
require('../../src/games/family-feud/validate.js');
require('../../src/games/jeopardy/validate.js');
const schema = require('../../decks/family-feud/family-feud.schema.json');

const { validate, LIMITS } = globalThis.MFG.familyFeud;

const NOT_A_DECK = 'This file isn\'t a survey deck. It should start with { and contain "rounds".';
const WRONG_GAME = 'This file is for a different game. "game" must be "family-feud".';
const NO_ROUNDS = 'The list of rounds is missing.';
const NO_ANSWERS = 'Round 2: the list of answers is missing.';
const ROUND = 'Round 2: this isn\'t a round. It needs a question and answers.';
const ANSWER = 'Round 2, answer 1';
const NOT_AN_ANSWER = `${ANSWER}: this isn't an answer. It needs text and points.`;
const WHOLE = `${ANSWER}: points must be a whole number without quotes, like 30.`;
const RANGE = `${ANSWER}: points must be between 1 and 1000.`;

const answers = () => [{ text: 'Fridge', points: 40 }, { text: 'Stove', points: 30 }, { text: 'Sink', points: 20 }];
const deck = () => ({
  game: 'family-feud',
  title: 'Test',
  rounds: [
    { question: 'Name something you find in a kitchen.', answers: answers() },
    { question: 'Name something you find in a kitchen.', answers: answers() },
  ],
});

// Each case edits a fresh deck. `round` and `answer` are round 2 and its first answer.
function check(name, change, expected) {
  test(name, () => {
    const data = deck();
    change(data, data.rounds[1], data.rounds[1].answers[0]);
    assert.deepEqual(validate(data), expected);
  });
}

check('a good deck is valid', () => {}, []);
check('title is optional', (d) => { delete d.title; }, []);
check('answers may be out of order', (d, r) => { r.answers.reverse(); }, []);
check('$schema and description are allowed', (d) => { d.$schema = './family-feud.schema.json'; d.description = 'Friday.'; }, []);
check('limits themselves are allowed', (d, r, a) => {
  r.question = 'a'.repeat(200);
  a.text = '😀'.repeat(60);
  a.points = 1000;
  r.answers = Array(8).fill(a);
  d.rounds = Array(10).fill(r);
}, []);

for (const [name, value] of [['array', []], ['null', null], ['string', 'hi'], ['number', 3]]) {
  test(`top level ${name}`, () => assert.deepEqual(validate(value), [NOT_A_DECK]));
}

check('wrong game is the only error', (d) => { d.game = 'jeopardy'; d.rounds = []; }, [WRONG_GAME]);
check('missing game is the only error', (d) => { delete d.game; d.foo = 1; }, [WRONG_GAME]);
check('rounds missing', (d) => { delete d.rounds; }, [NO_ROUNDS]);
check('rounds not a list', (d) => { d.rounds = {}; }, [NO_ROUNDS]);
check('no rounds', (d) => { d.rounds = []; }, ['A deck needs 1 to 10 rounds. This one has 0.']);
check('eleven rounds', (d, r) => { d.rounds = Array(11).fill(r); }, ['A deck needs 1 to 10 rounds. This one has 11.']);
check('round null', (d) => { d.rounds[1] = null; }, [ROUND]);
check('round a list', (d) => { d.rounds[1] = []; }, [ROUND]);

check('question missing', (d, r) => { delete r.question; }, ['Round 2: the question is missing.']);
check('question blank', (d, r) => { r.question = ' '; }, ['Round 2: the question is blank.']);
check('question not text', (d, r) => { r.question = 5; }, ['Round 2: the question must be text in quotes.']);
check('question too long', (d, r) => { r.question = 'a'.repeat(201); }, ['Round 2: the question is too long (201 characters, limit 200).']);
check('answers missing', (d, r) => { delete r.answers; }, [NO_ANSWERS]);
check('answers not a list', (d, r) => { r.answers = 'x'; }, [NO_ANSWERS]);
check('two answers', (d, r) => { r.answers.pop(); }, ['Round 2: needs 3 to 8 answers. It has 2.']);
check('nine answers', (d, r, a) => { r.answers = Array(9).fill(a); }, ['Round 2: needs 3 to 8 answers. It has 9.']);

check('answer null', (d, r) => { r.answers[0] = null; }, [NOT_AN_ANSWER]);
check('answer a string', (d, r) => { r.answers[0] = 'Fridge'; }, [NOT_AN_ANSWER]);
check('text missing', (d, r, a) => { delete a.text; }, [`${ANSWER}: the text is missing.`]);
check('text blank', (d, r, a) => { a.text = ''; }, [`${ANSWER}: the text is blank.`]);
check('text not text', (d, r, a) => { a.text = null; }, [`${ANSWER}: the text must be text in quotes.`]);
check('text too long', (d, r, a) => { a.text = 'a'.repeat(61); }, [`${ANSWER}: the text is too long (61 characters, limit 60).`]);
check('points missing', (d, r, a) => { delete a.points; }, [`${ANSWER}: the points are missing.`]);
check('points as text', (d, r, a) => { a.points = '30'; }, [WHOLE]);
check('points fractional', (d, r, a) => { a.points = 1.5; }, [WHOLE]);
check('points zero', (d, r, a) => { a.points = 0; }, [RANGE]);
check('points too high', (d, r, a) => { a.points = 1001; }, [RANGE]);

check('unknown top-level key', (d) => { d.foo = 1; }, ['"foo" isn\'t a recognized field.']);
check('unknown round key', (d, r) => { r.foo = 1; }, ['Round 2: "foo" isn\'t a recognized field.']);
check('unknown answer key', (d, r, a) => { a.foo = 1; }, [`${ANSWER}: "foo" isn't a recognized field.`]);
check('bad title', (d) => { d.title = ' '; }, ['The title is blank.']);

test('LIMITS match the schema', () => {
  const round = schema.$defs.round.properties;
  const answer = schema.$defs.answer.properties;
  assert.deepEqual(LIMITS, {
    rounds: [schema.properties.rounds.minItems, schema.properties.rounds.maxItems],
    answers: [round.answers.minItems, round.answers.maxItems],
    points: [answer.points.minimum, answer.points.maximum],
    question: round.question.maxLength,
    text: answer.text.maxLength,
  });
});

test('Jeopardy rejects a Family Feud deck as the wrong game', () => {
  assert.deepEqual(globalThis.MFG.jeopardy.validate(deck()), ['This file is for a different game. "game" must be "jeopardy".']);
});

for (const name of ['family-feud-classic', 'family-feud-kids']) {
  test(`decks/family-feud/${name}.json is a valid sample`, () => {
    const sample = require(`../../decks/family-feud/${name}.json`);
    assert.deepEqual(validate(sample), []);
    assert.equal(sample.rounds.length, 6);
    for (const { answers } of sample.rounds) {
      assert.ok(answers.length >= 5 && answers.length <= 8);
      assert.ok(answers.reduce((sum, a) => sum + a.points, 0) <= 100);
    }
  });
}
