const test = require('node:test');
const assert = require('node:assert/strict');
const { newFarm, tendPlot, nextDay, sellBasket, goal, puzzles, turnLimit, slide, evaluate } = require('../games/rules');

test('planting charges for a seed, harvesting fills the basket and only selling pays out', () => {
  const farm = newFarm();
  tendPlot(farm, 1, 'Carrot');
  assert.equal(farm.cash, 72);
  nextDay(farm);
  tendPlot(farm, 1, 'Pumpkin');
  assert.deepEqual(farm.plots[1], { name: 'Carrot', days: 1 });
  assert.equal(farm.basket, 0);
  nextDay(farm);
  tendPlot(farm, 1, 'Pumpkin');
  assert.equal(farm.plots[1], null);
  assert.equal(farm.basket, 65);
  assert.equal(farm.cash, 72);
  sellBasket(farm);
  sellBasket(farm);
  assert.equal(farm.cash, 137);
  assert.equal(farm.basket, 0);
});

test('the farm rejects unaffordable seeds and resets to a fresh set of plots', () => {
  const farm = newFarm();
  for (const index of [1, 3, 5]) tendPlot(farm, index, 'Pumpkin');
  assert.equal(farm.plots[5], null);
  assert.equal(farm.cash, 10);
  assert.equal(newFarm().plots[1], null);
});

test('the market goal is reachable and winning ends the season', () => {
  const farm = newFarm();
  for (const index of [0, 4]) tendPlot(farm, index, 'Radish');
  sellBasket(farm);
  for (const index of [0, 1, 3, 4]) tendPlot(farm, index, 'Pumpkin');
  tendPlot(farm, 5, 'Radish');
  nextDay(farm);
  nextDay(farm);
  nextDay(farm);
  for (let i = 0; i < 6; i++) tendPlot(farm, i, 'Carrot');
  sellBasket(farm);
  assert.equal(farm.cash, 605);
  assert.ok(farm.cash >= goal);
  const won = structuredClone(farm);
  tendPlot(farm, 0, 'Radish');
  nextDay(farm);
  assert.deepEqual(farm, won);
});

test('sliding merges each crop once and adds a seed only on valid moves', () => {
  const board = [2, 2, 4, 0, 0, 0, 0, 0, 0];
  assert.deepEqual(slide(board, 'Left'), [4, 4, 0, 0, 1, 0, 0, 0, 0]);
  assert.deepEqual(slide(board, 'Right'), [0, 4, 4, 0, 1, 0, 0, 0, 0]);
  assert.equal(slide(board, 'Up'), null);
  assert.deepEqual(evaluate([1, 2, 1, 2, 1, 2, 1, 2, 1]), []);
});

test('the evaluator ranks weighted board totals without altering the current position', () => {
  const board = Object.freeze([...puzzles[0]]);
  const moves = evaluate(board);
  assert.deepEqual(moves.map(m => [m.direction, m.score]), [
    ['Down', 118], ['Left', 76], ['Right', 62], ['Up', 34]
  ]);
  assert.deepEqual(moves[0].next, [0, 1, 0, 0, 8, 0, 8, 2, 2]);
});

test('following the suggested moves delivers a pumpkin on every starting board', () => {
  for (const start of puzzles) {
    let board = start;
    for (let turn = 0; turn < turnLimit && board[6] !== 16; turn++) {
      board = evaluate(board)[0].next;
    }
    assert.equal(board[6], 16);
  }
});
