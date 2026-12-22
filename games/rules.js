// A short growing season. Buying a seed and planting it happen together.
const crops = {
  Radish: { cost: 15, days: 1, price: 30 },
  Carrot: { cost: 28, days: 2, price: 65 },
  Pumpkin: { cost: 45, days: 3, price: 115 }
};
const goal = 500;

function newFarm() {
  return {
    day: 1, cash: 100, basket: 0,
    plots: [
      { name: 'Radish', days: 0 }, null, { name: 'Pumpkin', days: 2 },
      null, { name: 'Carrot', days: 0 }, null
    ]
  };
}

function tendPlot(farm, index, seed) {
  if (farm.cash >= goal) return;
  const plant = farm.plots[index];
  if (plant) {
    if (plant.days) return 'Choose Next day to water the crops and let them grow.';
    farm.basket += crops[plant.name].price;
    farm.plots[index] = null;
    return `${plant.name} harvested. Your basket is worth $${farm.basket}.`;
  }
  const { cost, days } = crops[seed];
  if (farm.cash < cost) return 'Short on cash. Sell a harvest or choose a cheaper seed.';
  farm.cash -= cost;
  farm.plots[index] = { name: seed, days };
  return `${seed} planted. Ready on day ${farm.day + days}.`;
}

function nextDay(farm) {
  if (farm.cash >= goal) return;
  farm.day++;
  for (const plant of farm.plots) {
    if (plant?.days) plant.days--;
  }
  const ready = farm.plots.filter(plant => plant?.days === 0).length;
  return ready ? `Ready to harvest · ${ready} of 6 plots` : 'A new day. No crops are ready yet.';
}

function sellBasket(farm) {
  const amount = farm.basket;
  farm.cash += amount;
  farm.basket = 0;
  return farm.cash >= goal
    ? `You made it! $${farm.cash} in the bank on day ${farm.day}.`
    : `Sold for $${amount}. You need $${goal - farm.cash} more.`;
}

// Crop slide. Each row of indices runs from the leading edge of a slide.
const lanes = {
  Up:    [[0, 3, 6], [1, 4, 7], [2, 5, 8]],
  Down:  [[6, 3, 0], [7, 4, 1], [8, 5, 2]],
  Left:  [[0, 1, 2], [3, 4, 5], [6, 7, 8]],
  Right: [[2, 1, 0], [5, 4, 3], [8, 7, 6]]
};
const weights = [1, 2, 1, 4, 3, 2, 9, 6, 4];
const pieces = { 1: 'Seed', 2: 'Sprout', 4: 'Radish', 8: 'Carrot', 16: 'Pumpkin' };
const puzzles = [
  [0, 8, 0, 4, 2, 1, 4, 0, 1],
  [1, 4, 4, 1, 1, 0, 1, 4, 0],
  [0, 1, 0, 1, 2, 4, 1, 0, 4]
];
const turnLimit = 8;

function slide(board, direction) {
  const next = Array(9).fill(0);
  for (const lane of lanes[direction]) {
    const row = lane.map(index => board[index]).filter(Boolean);
    let slot = 0;
    for (let i = 0; i < row.length; i++) {
      let value = row[i];
      if (value < 16 && value === row[i + 1]) {
        value *= 2;
        i++; // A new crop can only merge again on the next turn.
      }
      next[lane[slot++]] = value;
    }
  }
  if (next.every((value, index) => value === board[index])) return null;

  // Use the same predictable seed placement for previews and actual moves.
  const empty = [4, 1, 5, 7, 3, 0, 2, 8, 6].find(index => !next[index]);
  next[empty] = 1;
  return next;
}

function evaluate(board) {
  const moves = [];
  for (const direction of Object.keys(lanes)) {
    const next = slide(board, direction);
    if (!next) continue;
    const score = next.reduce((sum, value, index) => sum + value * weights[index], 0);
    moves.push({ direction, next, score });
  }
  return moves.sort((a, b) => b.score - a.score);
}

if (typeof module !== 'undefined') {
  module.exports = { newFarm, tendPlot, nextDay, sellBasket, goal, puzzles, turnLimit, slide, evaluate };
}
