import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, populations, train, replay } from '../learn/engine.mjs';

const module = new WebAssembly.Module(readFileSync(new URL('../learn/trainer.wasm', import.meta.url)));
const sample = JSON.parse(readFileSync(new URL('../learn/example.json', import.meta.url)));

test('previews score legal moves before spawning and break ties in direction order', () => {
  // Both seeds open with [2, 2, 0, 0] on the first row, but spawn in different
  // positions after a merge. The new evaluator counts empty cells plus
  // twice log2(points gained), so merging scores 15 + 2 * log2(4).
  const weights = [1, 0, 0, 0, 0, 0, 2];
  const game = replay(module);
  game.start(25, weights);
  const opening = game.read();
  assert.deepEqual(opening.cells, [2, 2, ...Array(14).fill(0)]);
  assert.deepEqual(opening.scores, [-Infinity, 14, 19, 19]);
  assert.equal(opening.next, 2);
  assert.equal(game.advance(), true);
  const merged = game.read();
  assert.equal(merged.score, 4);
  assert.equal(merged.moves, 1);
  assert.equal(merged.cells[0], 4);
  assert.equal(merged.cells.filter(Boolean).length, 2);

  game.start(146, weights);
  assert.deepEqual(game.read(), opening);
  game.advance();
  assert.notDeepEqual(game.read().cells, merged.cells);
});

test('illegal moves and repeated previews leave both the board and random stream unchanged', () => {
  const game = new WebAssembly.Instance(module).exports;
  const cells = new Int32Array(game.memory.buffer, game.cells(), 16);
  game.start(25);
  game.step(2);
  const expected = Array.from(cells);

  game.start(25);
  const opening = Array.from(cells);
  for (const dir of [-1, 0, 4]) {
    assert.equal(game.moveScore(dir), -Infinity);
    assert.equal(game.step(dir), 0);
    game.suggest();
    game.moveScore(2);
  }
  assert.deepEqual(Array.from(cells), opening);
  assert.equal(game.score(), 0);
  assert.equal(game.moves(), 0);
  assert.equal(game.step(2), 1);
  assert.deepEqual(Array.from(cells), expected);
});

test('replaying the example champions reproduces both training and held-out scores', () => {
  const game = replay(module);
  function results(weights, firstSeed, count) {
    let total = 0, wins = 0;
    for (let seed = firstSeed; seed < firstSeed + count; seed++) {
      game.start(seed, weights);
      let moves = 0;
      while (game.advance()) moves++;
      const final = game.read();
      assert.equal(final.moves, moves);
      assert.equal(final.next, -1);
      assert.deepEqual(final.scores, Array(4).fill(-Infinity));
      assert.equal(game.advance(), false);
      total += final.score;
      if (Math.max(...final.cells) >= 2048) wins++;
    }
    return { average: total / count, wins };
  }
  for (const champion of [sample.history[0], sample.history.at(-1)]) {
    assert.equal(results(champion.weights, 1, 6).average, champion.best);
    assert.deepEqual(results(champion.weights, 1_000_000, 32), {
      average: champion.validation, wins: champion.wins
    });
    assert.ok(champion.wins > 16);
  }
});

test('lookahead agrees with legal moves and leaves the real spawn stream untouched', () => {
  const game = replay(module);
  const original = new WebAssembly.Instance(module).exports;
  const cells = new Int32Array(original.memory.buffer, original.cells(), 16);
  game.start(42, sample.history.at(-1).weights);
  original.start(42);
  for (;;) {
    const state = game.read();
    assert.deepEqual(game.read(), state);
    assert.deepEqual(state.cells, Array.from(cells));
    assert.equal(state.score, original.score());
    assert.deepEqual(state.scores.map(Number.isFinite),
      [0, 1, 2, 3].map(i => Number.isFinite(original.moveScore(i))));
    if (state.next < 0) break;
    assert.equal(state.scores[state.next], Math.max(...state.scores));
    assert.equal(original.step(state.next), 1);
    assert.equal(game.advance(), true);
  }
  assert.ok(Math.max(...cells) >= 2048);
});

test('ordinary players reach 2048 across fresh games before selection', () => {
  const game = replay(module);
  const { players } = populations(module, 42).next().value;
  assert.equal(players.length, 32);
  let wins = 0, sum = 0;
  for (const { weights } of players) {
    const stats = evaluate(game, weights, 2_000_000, 12);
    wins += stats.wins;
    sum += stats.meanMaxTile;
  }
  assert.ok(wins / (players.length * 12) >= 0.65);
  assert.ok(sum / players.length >= 2048);
});

test('seed 42 reproduces the published run and improves on its generation zero champion', () => {
  assert.equal(sample.seed, 42);
  const history = [...train(module, sample.seed)];
  assert.deepEqual(history, sample.history);
  assert.equal(history.length, 21);
  history.forEach((row, i) => {
    assert.equal(row.generation, i);
    if (i > 0) assert.ok(row.best >= history[i - 1].best);
    if (i > 0 && i < 20) assert.equal(row.validation, null);
  });
  assert.ok(history[20].best > history[0].best);
  assert.ok(history[20].validation > history[0].validation);
});
