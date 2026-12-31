const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/themes.js');

const { THEMES, loadTheme, saveTheme } = globalThis.MFG;

const store = (values = {}) => ({
  getItem: (key) => values[key] ?? null,
  setItem: (key, value) => { values[key] = value; },
});
const blocked = () => { throw new Error('blocked'); };
const broken = { getItem: blocked, setItem: blocked };

test('lists the three themes, Minecraft first', () => {
  assert.deepEqual(THEMES.map(({ id }) => id), ['minecraft', 'fortnite', 'fnaf']);
});

test('a saved theme loads', () => {
  assert.equal(loadTheme(store({ 'mfg-theme': 'fnaf' })), 'fnaf');
});

test('saveTheme stores under mfg-theme', () => {
  const values = {};
  saveTheme(store(values), 'fortnite');
  assert.deepEqual(values, { 'mfg-theme': 'fortnite' });
});

test('an unknown or missing theme gives minecraft', () => {
  assert.equal(loadTheme(store({ 'mfg-theme': 'nope' })), 'minecraft');
  assert.equal(loadTheme(store()), 'minecraft');
});

test('throwing or absent storage gives minecraft and saving does not throw', () => {
  for (const storage of [broken, null]) {
    assert.equal(loadTheme(storage), 'minecraft');
    assert.doesNotThrow(() => saveTheme(storage, 'fnaf'));
  }
});
