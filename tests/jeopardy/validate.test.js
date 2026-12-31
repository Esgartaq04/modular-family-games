const test = require('node:test');
const assert = require('node:assert/strict');
require('../../src/deck-checks.js');
require('../../src/games/jeopardy/validate.js');
const sample = require('../../docs/design/sample-deck.json');
const schema = require('../../decks/jeopardy/jeopardy.schema.json');

const { validate, LIMITS } = globalThis.MFG.jeopardy;

const NOT_A_DECK = 'This file isn\'t a question deck. It should start with { and contain "categories".';
const WRONG_GAME = 'This file is for a different game. "game" must be "jeopardy".';
const CLUE = 'Category 2 (Space), clue 1';
const WHOLE = `${CLUE}: points must be a whole number without quotes, like 100.`;
const RANGE = `${CLUE}: points must be between 1 and 10000.`;

// Each case edits a fresh copy of the sample. `space` and `clue` are category 2 and its first clue.
function check(name, change, expected) {
  test(name, () => {
    const deck = structuredClone(sample);
    change(deck, deck.categories[1], deck.categories[1].clues[0]);
    assert.deepEqual(validate(deck), expected);
  });
}

check('sample is valid', () => {}, []);
check('title is optional', (d) => { delete d.title; }, []);
check('clue counts may be uneven', (d, s) => { s.clues.pop(); }, []);
check('$schema is allowed', (d) => { d.$schema = './jeopardy.schema.json'; }, []);
check('description is allowed', (d) => { d.description = 'For Friday.'; }, []);

for (const [name, value] of [['array', []], ['null', null], ['string', 'hi'], ['number', 3]]) {
  test(`top level ${name}`, () => assert.deepEqual(validate(value), [NOT_A_DECK]));
}

check('wrong game is the only error', (d) => { d.game = 'family-feud'; d.categories = []; }, [WRONG_GAME]);
check('missing game is the only error', (d) => { delete d.game; d.foo = 1; }, [WRONG_GAME]);
check('one category', (d) => { d.categories.pop(); }, ['A deck needs 2 to 6 categories. This one has 1.']);
check('seven categories', (d, s) => { d.categories = Array(7).fill(s); }, ['A deck needs 2 to 6 categories. This one has 7.']);
check('categories removed', (d) => { delete d.categories; }, ['The list of categories is missing.']);
check('categories not a list', (d) => { d.categories = {}; }, ['The list of categories is missing.']);
check('no clues', (d, s) => { s.clues = []; }, ['Category 2 (Space): needs 1 to 5 clues. It has 0.']);
check('six clues', (d, s, c) => { s.clues = Array(6).fill(c); }, ['Category 2 (Space): needs 1 to 5 clues. It has 6.']);
check('clues absent', (d, s) => { delete s.clues; }, ['Category 2 (Space): the list of clues is missing.']);
check('clues not a list', (d, s) => { s.clues = 'x'; }, ['Category 2 (Space): the list of clues is missing.']);

check('blank category name', (d, s) => { s.name = ' '; }, ['Category 2: the category name is blank.']);
check('missing category name', (d, s) => { delete s.name; }, ['Category 2: the category name is missing.']);
check('category name not text', (d, s) => { s.name = 5; }, ['Category 2: the category name must be text in quotes.']);
check('category name too long', (d, s) => { s.name = 'a'.repeat(41); }, ['Category 2: the category name is too long (41 characters, limit 40).']);
check('unusable name drops parentheses for clues', (d, s, c) => { s.name = ''; delete c.answer; }, [
  'Category 2: the category name is blank.',
  'Category 2, clue 1: the answer is missing.',
]);

check('missing answer', (d, s, c) => { delete c.answer; }, [`${CLUE}: the answer is missing.`]);
check('blank question', (d, s, c) => { c.question = ''; }, [`${CLUE}: the question is blank.`]);
check('missing question', (d, s, c) => { delete c.question; }, [`${CLUE}: the question is missing.`]);
check('answer not text', (d, s, c) => { c.answer = 8; }, [`${CLUE}: the answer must be text in quotes.`]);
check('answer null', (d, s, c) => { c.answer = null; }, [`${CLUE}: the answer must be text in quotes.`]);
check('question too long', (d, s, c) => { c.question = 'a'.repeat(401); }, [`${CLUE}: the question is too long (401 characters, limit 400).`]);
check('answer too long', (d, s, c) => { c.answer = 'a'.repeat(201); }, [`${CLUE}: the answer is too long (201 characters, limit 200).`]);
check('length counts code points, at the limit', (d, s, c) => { c.answer = '😀'.repeat(200); }, []);
check('length counts code points, over the limit', (d, s, c) => { c.answer = '😀'.repeat(201); }, [`${CLUE}: the answer is too long (201 characters, limit 200).`]);

check('points as text', (d, s, c) => { c.points = '100'; }, [WHOLE]);
check('points fractional', (d, s, c) => { c.points = 1.5; }, [WHOLE]);
check('points zero', (d, s, c) => { c.points = 0; }, [RANGE]);
check('points too high', (d, s, c) => { c.points = 10001; }, [RANGE]);
check('points absent', (d, s, c) => { delete c.points; }, [`${CLUE}: the points are missing.`]);

check('unknown clue key', (d, s, c) => { c.anwser = 'x'; }, [`${CLUE}: "anwser" isn't a recognized field.`]);
check('unknown category key', (d, s) => { s.foo = 1; }, ['Category 2 (Space): "foo" isn\'t a recognized field.']);
check('unknown top-level key', (d) => { d.foo = 1; }, ['"foo" isn\'t a recognized field.']);

check('blank title', (d) => { d.title = ' '; }, ['The title is blank.']);
check('title not text', (d) => { d.title = null; }, ['The title must be text in quotes.']);
check('title too long', (d) => { d.title = 'a'.repeat(81); }, ['The title is too long (81 characters, limit 80).']);
check('description too long', (d) => { d.description = 'a'.repeat(301); }, ['The description is too long (301 characters, limit 300).']);
check('$schema not text', (d) => { d.$schema = 1; }, ['"$schema" must be text in quotes.']);

check('two broken clues, in file order', (d, s) => { delete s.clues[0].answer; s.clues[1].points = 0; }, [
  `${CLUE}: the answer is missing.`,
  'Category 2 (Space), clue 2: points must be between 1 and 10000.',
]);
check('null category', (d) => { d.categories[1] = null; }, ['Category 2: this isn\'t a category. It needs a name and clues.']);
check('null clue', (d, s) => { s.clues[0] = null; }, [`${CLUE}: this isn't a clue. It needs a question, answer and points.`]);

test('LIMITS match the schema', () => {
  const deck = schema.properties;
  const category = schema.$defs.category.properties;
  const clue = schema.$defs.clue.properties;
  assert.deepEqual(LIMITS, {
    categories: [deck.categories.minItems, deck.categories.maxItems],
    clues: [category.clues.minItems, category.clues.maxItems],
    points: [clue.points.minimum, clue.points.maximum],
    title: deck.title.maxLength,
    description: deck.description.maxLength,
    name: category.name.maxLength,
    question: clue.question.maxLength,
    answer: clue.answer.maxLength,
  });
});

for (const name of ['family-night', 'little-kids', 'video-games']) {
  test(`decks/jeopardy/${name}.json is a valid full board`, () => {
    const deck = require(`../../decks/jeopardy/${name}.json`);
    assert.deepEqual(validate(deck), []);
    assert.deepEqual(deck.categories.map((c) => c.clues.length), [5, 5, 5, 5, 5, 5]);
  });
}
