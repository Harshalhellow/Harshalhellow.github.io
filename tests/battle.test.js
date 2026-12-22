const test = require('node:test');
const assert = require('node:assert/strict');
const { actions, start, rank, play, damage, limit } = require('../battle/engine');

// Reference values from HeuristicAgent._score_switch, _damaging_move_score
// and _status_move_score for the fixed-power attacks and single-type robots.
test('rank uses the Python scoring rules and keeps legal order for tied switches', () => {
  const { you, bot } = start();
  const ranked = rank(bot, you[0]);
  assert.deepEqual(ranked.map(row => [row.move.name, row.score]), [
    ['Switch to Kiln', 11], // 3 + 2 * 1 + 4 * (2 - 0.5)
    ['Switch to Rill', 11],
    ['Quick jab', 6.35], // 4 + 48 / 30 + 0.75
    ['Thorn burst', 5.8], // 4 + 72 * 1.5 * 0.5 / 30
    ['Heat ray', 4.9]
  ]);
  bot[1].hp = 50;
  assert.equal(rank(bot, you[0])[0].move.name, 'Switch to Rill');
  assert.equal(rank(bot, you[0])[1].score, 10);
  const opposite = rank(you, bot[0]);
  assert.equal(opposite[0].score, 11.2); // 4 + 72 * 1.5 * 2 / 30
  assert.equal(opposite.find(row => row.move.name === 'Switch to Fern').score, 3);
  bot[0].hp = 25;
  assert.equal(rank(you, bot[0])[0].score, 12.7);
});

test('repairs scale with missing HP, cap at 100 and cannot be reused', () => {
  const game = start();
  const { you, bot } = game;
  const value = () => rank(you, bot[0]).find(row => row.move.heal)?.score;
  assert.equal(value(), undefined);
  you[0].hp = 20;
  assert.equal(value(), 9);
  you[0].hp = 95;
  assert.equal(value(), -2);
  play(game, 'Repair');
  assert.equal(you[0].hp, 100);
  you[0].hp = 20;
  assert.equal(value(), undefined);
  assert.throws(() => play(game, 'Repair'), /Illegal action/);
});

test('bot commits before seeing the choice and the incoming robot takes the hit', () => {
  const game = start();
  const { you, bot } = game;
  const predicted = damage(actions(you)[0], you[0], bot[0]);
  assert.equal(predicted, 90);
  const report = play(game, 'Heat ray');
  assert.equal(bot[0].name, 'Kiln');
  assert.equal(bot[0].hp, 77);
  assert.equal(bot[1].hp, 100);
  assert.deepEqual(report.ranked, play(start(), 'Switch to Rill').ranked);
});

test('priority interrupts attacks and a forced replacement costs no turn', () => {
  const game = start(1);
  game.bot[0].hp = 20;
  game.turn = 2;
  const report = play(game, 'Quick jab');
  assert.equal(game.you[0].hp, 100);
  assert.ok(report.replacements.every(row => row.move.slot));
  assert.equal(game.bot[0].name, 'Fern');
  game.you[0].hp = 10;
  play(game, 'Jet spray');
  assert.equal(game.you[0].hp, 0);
  assert.ok(actions(game.you).every(move => move.slot));
  const turn = game.turn;
  play(game, 'Switch to Fern');
  assert.equal(game.turn, turn);
  assert.equal(game.you[0].hp, 100);
  assert.throws(() => play(game, 'Switch to Rill'), /Illegal action/);
});

test('a complete match is winnable, a loss is possible and a rematch is independent', () => {
  const game = start();
  for (const move of [
    'Heat ray', 'Jet spray', 'Jet spray', 'Heat ray', 'Switch to Rill',
    'Thorn burst', 'Thorn burst', 'Thorn burst', 'Jet spray', 'Switch to Fern',
    'Heat ray', 'Heat ray', 'Heat ray'
  ]) play(game, move);
  assert.equal(game.result, 'You win!');
  assert.throws(() => play(game, 'Quick jab'), /Illegal action/);
  const rematch = start(1);
  assert.equal(rematch.turn, 1);
  assert.ok(rematch.you.every(robot => robot.hp === 100));
  for (let i = 0; i < limit + 2 && !rematch.result; i++) {
    play(rematch, actions(rematch.you)[0].name);
  }
  assert.equal(rematch.result, 'Bot wins');
});

test('the turn limit settles the match using total team HP', () => {
  const game = start();
  game.turn = limit;
  play(game, 'Switch to Rill');
  assert.equal(game.result, 'Draw');
});
