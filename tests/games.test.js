const test = require('node:test');
const assert = require('node:assert/strict');
const { newFarm, tendPlot, nextDay, sellBasket, goal } = require('../games/rules');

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
