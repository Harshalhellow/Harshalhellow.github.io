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

if (typeof module !== 'undefined') {
  module.exports = { newFarm, tendPlot, nextDay, sellBasket, goal };
}
