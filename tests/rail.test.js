const test = require('node:test');
const assert = require('node:assert/strict');
const railExample = require('../rail/demo');

test('fictional rail scores flag every section at zero and none at 100', () => {
  assert.deepEqual(railExample(0), { found: 3, missed: 0, falseAlarms: 97 });
  assert.deepEqual(railExample(50), { found: 2, missed: 1, falseAlarms: 15 });
  assert.deepEqual(railExample(100), { found: 0, missed: 3, falseAlarms: 0 });
});

test('a break with a score equal to the threshold still triggers an alert', () => {
  for (const threshold of [35, 65, 90]) {
    assert.equal(railExample(threshold).found, railExample(threshold + 1).found + 1);
  }
});

test('raising the threshold never increases alerts or loses a section', () => {
  let previous = railExample(0);
  for (let threshold = 1; threshold <= 100; threshold++) {
    const current = railExample(threshold);
    assert.equal(current.found + current.missed, 3);
    assert.ok(current.found <= previous.found);
    assert.ok(current.falseAlarms <= previous.falseAlarms);
    previous = current;
  }
});
