const byId = id => document.getElementById(id);
const icon = name => `<svg aria-hidden="true"><use href="games/crops.svg#${name}"></use></svg>`;
const duration = days => days === 1 ? '1 day' : `${days} days`;

function setupFarm() {
  let farm, seed;
  const seeds = byId('seeds');
  const plots = byId('plots');
  const advance = byId('advance');
  const sell = byId('sell');
  const status = byId('farm-status');

  for (const [name, crop] of Object.entries(crops)) {
    const button = document.createElement('button');
    button.value = name;
    button.innerHTML = `${icon(name)}<span>${name}
      <small>${duration(crop.days)} · Sell $${crop.price}</small></span><span>Buy $${crop.cost}</span>`;
    button.addEventListener('click', () => {
      seed = name;
      draw(`${name} seeds selected. Tap an empty plot to plant for $${crop.cost}.`);
    });
    seeds.append(button);
  }

  function draw(message) {
    const won = farm.cash >= goal;
    byId('day').textContent = `Day ${farm.day}`;
    byId('cash').textContent = `$${farm.cash} / $${goal}`;
    for (const button of seeds.children) {
      button.setAttribute('aria-pressed', button.value === seed);
      button.disabled = won;
    }
    farm.plots.forEach((plant, index) => {
      const button = plots.children[index];
      const picture = !plant ? 'Plant' : plant.days ? 'Sprout' : plant.name;
      const label = !plant ? 'Plant' : plant.days ? duration(plant.days) : 'Harvest';
      button.innerHTML = `${icon(picture)}<span>${label}</span>`;
      button.classList.toggle('ready', plant?.days === 0);
      button.setAttribute('aria-label', `Plot ${index + 1}, ${label}, ${plant?.name || seed}`);
      button.disabled = won;
    });
    advance.disabled = won;
    sell.textContent = `Sell basket · $${farm.basket}`;
    sell.disabled = !farm.basket;
    status.textContent = message;
    status.classList.toggle('win', won);
  }

  function restart() {
    farm = newFarm();
    seed = 'Radish';
    plots.replaceChildren();
    farm.plots.forEach((_, index) => {
      const button = document.createElement('button');
      button.addEventListener('click', () => draw(tendPlot(farm, index, seed)));
      plots.append(button);
    });
    draw('A radish and a carrot are ready to harvest.');
  }
  byId('new-farm').addEventListener('click', restart);
  sell.addEventListener('click', event => {
    draw(sellBasket(farm));
    if (event.detail === 0) (advance.disabled ? byId('new-farm') : advance).focus();
  });
  advance.addEventListener('click', () => draw(nextDay(farm)));
  restart();
  seeds.hidden = byId('garden').hidden = false;
}

setupFarm();
