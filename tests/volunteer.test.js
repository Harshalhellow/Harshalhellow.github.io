const test = require('node:test');
const assert = require('node:assert/strict');
const { sampleGroups, addEvent, scheduleFor } = require('../volunteer/groups');

const now = new Date(2026, 11, 31, 18);
const fields = { title: '  Seed swap  ', location: 'Hall', start: '2027-01-01T12:00' };

test('the sample calendar rolls over the year and keeps local hours', () => {
  const groups = sampleGroups(now);
  assert.deepEqual(groups[0].events[0].start, new Date(2027, 0, 2, 9));
  assert.equal(now.getDate(), 31);
});

test('organiser events appear in order and volunteers can RSVP across groups', () => {
  const groups = sampleGroups(now);
  const [garden, kitchen] = groups;
  assert.equal(addEvent(garden, fields, now), true);
  const created = garden.events[0];
  assert.equal(created.title, 'Seed swap');
  assert.equal(created.attending, 0);
  assert.deepEqual(scheduleFor(groups), []);
  kitchen.events[0].going = garden.events[1].going = created.going = true;
  assert.deepEqual(scheduleFor(groups).map(item => item.event), [created, kitchen.events[0], garden.events[1]]);
  created.going = false;
  assert.equal(scheduleFor(groups).length, 2);
});

test('a reset clears sample memberships, RSVPs and organiser changes', () => {
  const group = sampleGroups(now)[0];
  group.joined = group.events[0].going = true;
  addEvent(group, fields, now);
  const reset = sampleGroups(now);
  assert.equal(reset[0].joined, false);
  assert.equal(reset[0].events.length, 2);
  assert.deepEqual(scheduleFor(reset), []);
});

test('blank, invalid or past events leave the group unchanged', () => {
  const group = sampleGroups(now)[0];
  for (const change of [{ title: ' ' }, { location: '' }, { start: 'invalid' }, { start: '2026-12-31T17:00' }]) {
    assert.equal(addEvent(group, { ...fields, ...change }, now), false);
  }
  assert.equal(group.events.length, 2);
});
