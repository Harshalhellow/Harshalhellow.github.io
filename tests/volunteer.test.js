const test = require('node:test');
const assert = require('node:assert/strict');
const { sampleGroups, addEvent, scheduleFor, findEvents, snapshot, restoreGroups } = require('../volunteer/groups');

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
  for (const change of [
    { title: ' ' }, { location: '' }, { start: 'invalid' }, { start: '2026-12-31T17:00' },
    { duration: 0 }, { details: 'x'.repeat(601) }, { title: 'x'.repeat(61) }
  ]) {
    assert.equal(addEvent(group, { ...fields, ...change }, now), false);
  }
  assert.equal(group.events.length, 2);
});

test('search combines suburb, group and title with a cause and orders results by date', () => {
  const groups = sampleGroups(now);
  const [, kitchen, books] = groups;
  assert.deepEqual(findEvents(groups, '  MARKET   Kitchen ', ''), [{ group: kitchen, event: kitchen.events[1] }]);
  assert.deepEqual(findEvents(groups, 'Unley', 'garden'), []);
  assert.deepEqual(findEvents(groups, 'Unley', 'books').map(({ event }) => event),
    [books.events[1], books.events[0]]);
  assert.equal(findEvents(groups, '', '').length, 6);
  addEvent(books, fields, now);
  assert.equal(findEvents(groups, 'swap', 'books')[0].event.title, 'Seed swap');
});

test('local changes survive reload with the same detail links, dates and RSVP status', () => {
  const groups = sampleGroups(now);
  const [garden, kitchen] = groups;
  kitchen.joined = true;
  kitchen.events[0].going = true;
  addEvent(garden, { ...fields, details: ' Bring seeds. ', duration: '90' }, now);
  garden.events[0].going = true;
  const saved = JSON.parse(JSON.stringify(snapshot(groups)));
  assert.equal(saved.events.length, 1);
  const restored = restoreGroups(saved, new Date(2027, 0, 1, 8));
  assert.deepEqual(scheduleFor(restored).map(({ event }) => event), [garden.events[0], kitchen.events[0]]);
  assert.equal(restored[0].events[0].details, 'Bring seeds.');
  assert.equal(restored[0].events[0].duration, 90);
  assert.equal(restored[1].joined, true);
});

test('past shifts expire without moving an RSVP to the following week', () => {
  const groups = sampleGroups(now);
  const [garden, kitchen] = groups;
  kitchen.events[0].going = true;
  addEvent(garden, fields, now);
  garden.events[0].going = true;
  const next = restoreGroups(snapshot(groups), new Date(2027, 0, 1, 16));
  assert.deepEqual(scheduleFor(next), []);
  assert.equal(next[0].events.length, 2);
  assert.equal(next[1].events[0].start.getDate(), 8);
  assert.notEqual(next[1].events[0].id, kitchen.events[0].id);
});

test('invalid saved changes do not enter listings or override sample content', () => {
  const sample = sampleGroups(now);
  assert.deepEqual(restoreGroups(null, now), sample);
  const data = {
    memberships: 'garden', rsvps: {}, events: [
      null, { ...fields, group: 'unknown', id: 'local-123' },
      { ...fields, group: 'garden', id: 'unexpected" id' },
      { ...fields, group: 'garden', id: 'local-123', title: null }
    ]
  };
  assert.deepEqual(restoreGroups(data, now), sample);
});
