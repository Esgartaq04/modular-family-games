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

test('timer: counts down, stops, resets, steps by 15 and runs out', (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  globalThis.MFG.el = (tag, props, ...children) => ({ ...props, children, isConnected: true, setAttribute() {} });
  const [less, clock, more, toggle, reset, announce] = globalThis.MFG.kit.timer().children;
  const press = (button) => button.onclick({ detail: 1 });
  const wait = (seconds) => t.mock.timers.tick(seconds * 1000);

  assert.equal(clock.textContent, '1:00');
  wait(5);
  assert.equal(clock.textContent, '1:00'); // waits for Start
  press(toggle);
  assert.equal(toggle.textContent, 'Stop');
  wait(10);
  assert.equal(clock.textContent, '0:50');
  press(more);
  assert.equal(clock.textContent, '1:05');
  wait(1);
  assert.equal(clock.textContent, '1:04'); // still running
  press(toggle);
  wait(10);
  assert.equal(clock.textContent, '1:04');
  press(reset);
  assert.equal(clock.textContent, '1:00');
  for (let i = 0; i < 6; i += 1) press(less);
  assert.equal(clock.textContent, '0:15'); // never steps to nothing
  press(toggle);
  wait(15);
  assert.equal(clock.textContent, 'Time\'s up!');
  assert.equal(announce.textContent, 'Time\'s up!');
  assert.equal(toggle.textContent, 'Start');
  press(toggle);
  assert.equal(clock.textContent, '1:00');
});
