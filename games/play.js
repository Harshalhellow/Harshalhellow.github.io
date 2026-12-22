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

function setupPuzzle() {
  const level = byId('level');
  const board = byId('board');
  const directions = byId('directions');
  const hint = byId('hint');
  let tiles, moves, turns;

  byId('pieces').innerHTML = Object.entries(pieces).map(([value, name]) =>
    `<span>${icon(name)}${name} ${value}</span>`).join('');
  puzzles.forEach((_, i) => level.add(new Option(`Puzzle ${i + 1}`, i)));

  function draw() {
    const won = tiles[6] === 16;
    moves = won || !turns ? [] : evaluate(tiles);
    board.innerHTML = tiles.map((value, i) => {
      const label = `Row ${1 + Math.floor(i / 3)}, column ${1 + i % 3}, ${pieces[value] || 'empty'}, weight ${weights[i]}`;
      return `<div role="img" aria-label="${label}${i === 6 ? ', goal' : ''}">
        <span>×${weights[i]}</span>${value ? icon(pieces[value]) : ''}</div>`;
    }).join('');
    const remaining = `${turns} move${turns === 1 ? '' : 's'} left`;
    byId('remaining').textContent = remaining;
    const rows = ['Top', 'Middle', 'Bottom'].map((name, row) => {
      const cells = tiles.slice(3 * row, 3 * row + 3).map(value => pieces[value] || 'empty');
      return `${name} row, ${cells.join(', ')}.`;
    });
    byId('board-summary').textContent = `${remaining}. ${rows.join(' ')}`;
    for (const button of directions.children) {
      const option = moves.find(move => move.direction === button.value);
      button.querySelector('strong').textContent = option?.score ?? '–';
      button.classList.toggle('best', !!option && option.score === moves[0].score);
      button.disabled = !option;
    }
    byId('slide-status').classList.toggle('win', won);
    if (won) {
      hint.textContent = `Delivered in ${turnLimit - turns} moves! Try another puzzle.`;
    } else if (!moves.length) {
      hint.textContent = turns ? 'No legal moves left. Restart to try again.' : 'Out of moves. Restart to try again.';
    } else {
      hint.textContent = `Suggested move · ${moves[0].direction} (${moves[0].score} points)`;
    }
  }

  function play(direction, keyboardSource) {
    const option = moves.find(move => move.direction === direction);
    if (!option) return;
    tiles = option.next;
    turns--;
    draw();
    if (!keyboardSource) return;
    if (!moves.length) (tiles[6] === 16 ? level : byId('retry')).focus();
    else if (keyboardSource.disabled) board.focus();
  }

  for (const [name, angle] of Object.entries({ Left: 180, Up: -90, Down: 90, Right: 0 })) {
    const button = document.createElement('button');
    button.value = name;
    button.innerHTML = `<svg class="icon" aria-hidden="true" style="transform:rotate(${angle}deg)">
      <use href="assets/icons.svg#right"></use></svg>${name}<strong></strong>`;
    button.addEventListener('click', event => play(name, event.detail === 0 ? button : null));
    directions.append(button);
  }
  board.addEventListener('keydown', event => {
    if (!event.key.startsWith('Arrow') || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    if (!event.repeat) play(event.key.slice(5), board);
  });
  let start;
  board.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    board.setPointerCapture(event.pointerId);
    start = event;
  });
  board.addEventListener('pointerup', event => {
    if (!start || event.pointerId !== start.pointerId) return;
    const x = event.clientX - start.clientX;
    const y = event.clientY - start.clientY;
    start = null;
    if (Math.max(Math.abs(x), Math.abs(y)) < 28) return;
    if (Math.abs(x) > Math.abs(y)) play(x > 0 ? 'Right' : 'Left');
    else play(y > 0 ? 'Down' : 'Up');
  });

  function restart() {
    tiles = puzzles[level.value];
    turns = turnLimit;
    draw();
  }
  byId('retry').addEventListener('click', restart);
  level.addEventListener('change', restart);
  restart();
  byId('pieces').hidden = byId('puzzle').hidden = byId('evaluator').hidden = false;
}

setupFarm();
setupPuzzle();
