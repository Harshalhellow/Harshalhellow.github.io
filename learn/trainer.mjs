import { replay } from './engine.mjs';

const el = id => document.getElementById(id);
const label = (id, text) => { el(id).textContent = text; };
const fmt = value => Math.round(value).toLocaleString('en-AU');
const directions = ['Up', 'Down', 'Left', 'Right'];
const traits = ['Empty cells', 'Smoothness', 'Matching neighbours', 'Ordered rows and columns',
  'Large tiles near corners', 'Avoiding full lines', 'Merge gain'];
const generation = el('generation');
let module, example, run, lastCompleted, game, worker, timer;
let boardSeed = 42;

function list(id, names, values, choice) {
  const rows = names.map((name, i) => {
    const row = document.createElement('div');
    const key = document.createElement('dt');
    const value = document.createElement('dd');
    if (i === choice) row.className = 'chosen';
    key.textContent = name + (i === choice ? ' · Pick' : '');
    value.textContent = Number.isFinite(values[i]) ? values[i].toFixed(3) : 'Unavailable';
    row.append(key, value);
    return row;
  });
  el(id).replaceChildren(...rows);
}

function stop() {
  clearInterval(timer);
  timer = null;
  label('watch', 'Watch bot');
}

function display() {
  const { cells, moves, score, scores, next } = game.read();
  label('score', fmt(score));
  label('moves', fmt(moves));
  label('tile', Math.max(...cells));
  const grid = el('grid');
  cells.forEach((n, i) => {
    const tile = grid.children[i];
    tile.textContent = n || '';
    tile.dataset.rank = n ? Math.min(11, Math.log2(n)) : 0;
  });
  grid.setAttribute('aria-label', 'Board rows. ' + [0, 4, 8, 12].map(i =>
    cells.slice(i, i + 4).map(n => n || 'empty').join(', ')).join('. '));
  if (el('policy').open) list('directions', directions, scores, next);
  el('step').disabled = Boolean(worker) || next < 0;
  label('decision', next < 0 ? 'Game over · ' + fmt(score) + ' points' : 'Next move · ' + directions[next]);
  if (next < 0) {
    stop();
    label('watch', 'Watch again');
  }
}

function restart() {
  stop();
  const selected = run.history[generation.valueAsNumber];
  game.start(boardSeed, selected.weights);
  display();
}

function step(count = 1) {
  for (let i = 0; i < count; i++) if (!game.advance()) break;
  display();
}

function watch() {
  if (el('step').disabled) restart();
  label('watch', 'Pause');
  const delay = Number(el('speed').value);
  timer = setInterval(step, delay, delay === 16 ? 4 : 1);
}

// Scale both lines to the same training scores. The cursor tracks the player
// selected for playback, even when it isn't the last generation.
function plot() {
  const history = run.history;
  const selected = history[generation.valueAsNumber];
  const peak = Math.max(5000, Math.ceil(history.at(-1).best / 5000) * 5000);
  const x = i => 52 + 19 * i;
  const y = score => 122 - score / peak * 110;
  const ticks = [0, peak / 2, peak].map(n =>
    '<path d="M52 ' + y(n) + 'H432"/><text text-anchor="end" x="45" y="' + (y(n) + 4) + '">' +
    (n ? (n / 1000) + 'k' : '0') + '</text>');
  for (const n of [0, 5, 10, 15, 20]) {
    ticks.push('<text text-anchor="middle" x="' + x(n) + '" y="144">' + n + '</text>');
  }
  el('scale').innerHTML = ticks.join('');
  for (const field of ['best', 'mean']) {
    label(field, fmt(selected[field]));
    el(field + '-line').setAttribute('points', history.map(p => x(p.generation) + ',' + y(p[field])).join(' '));
  }
  el('cursor').setAttribute('d', 'M' + x(selected.generation) + ' 12V122');
  el('marker').setAttribute('cx', x(selected.generation));
  el('marker').setAttribute('cy', y(selected.best));
  el('curve').setAttribute('aria-label', 'Training scores at generation ' + selected.generation +
    '. Leader ' + fmt(selected.best) + ', population mean ' + fmt(selected.mean) + '.');
}

function selectPlayer() {
  const row = run.history[generation.valueAsNumber];
  label('player', 'Generation ' + row.generation);
  label('current', row.generation);
  label('weight-generation', row.generation);
  list('weights', traits, row.weights);
  el('download').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(row.weights.join(' ') + '\n');
  plot();
  restart();
}

function setTrainingControls() {
  generation.disabled = Boolean(worker);
  el('example').hidden = Boolean(worker) || run === example;
  label('train', worker ? 'Cancel training' : 'Train a new bot');
  for (const id of ['step', 'watch', 'new-game', 'replay']) el(id).disabled = Boolean(worker);
}

function showRun() {
  const first = run.history[0];
  const last = run.history.at(-1);
  generation.max = last.generation;
  generation.value = last.generation;
  label('seed', 'Seed ' + run.seed);
  label('progress', worker ? 'Training generation ' + (last.generation + 1) + ' of 20…' :
    (run === example ? 'Example run' : 'Your run') + ' · 32 players over 20 generations');
  label('before', fmt(first.validation));
  label('after', last.generation === 20 ? fmt(last.validation) : '…');
  label('before-wins', first.wins + ' / 32');
  label('after-wins', last.generation === 20 ? last.wins + ' / 32' : '…');
  const gain = last.generation === 20 ? 100 * (last.validation / first.validation - 1) : null;
  label('change', gain === null ? '' : (gain > 0 ? '+' : '') + gain.toFixed(1) + '%');
  el('change').classList.toggle('decline', gain < 0);
  setTrainingControls();
  selectPlayer();
}

function restoreExample() {
  lastCompleted = example;
  run = example;
  showRun();
}

function cancel() {
  worker?.terminate();
  worker = null;
  run = lastCompleted;
  showRun();
}

function failed() {
  cancel();
  label('progress', 'Training stopped. Your previous bot is ready to replay.');
}

function train() {
  if (worker) return cancel();
  stop();
  const next = { seed: Math.floor(Math.random() * 999999) + 1, history: [] };
  try {
    worker = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' });
    const job = worker;
    job.onerror = () => { if (worker === job) failed(); };
    job.onmessage = ({ data }) => {
      if (worker !== job) return;
      run = next;
      run.history.push(data);
      if (data.generation === 20) {
        job.terminate();
        worker = null;
        lastCompleted = run;
      }
      showRun();
    };
    job.postMessage({ module, seed: next.seed });
    label('progress', 'Scoring the first 32 players…');
    setTrainingControls();
  } catch {
    failed();
  }
}

async function load() {
  const [binary, sample] = await Promise.all(['trainer.wasm', 'example.json'].map(name =>
    fetch(new URL(name, import.meta.url))));
  if (!binary.ok || !sample.ok) throw new Error('Missing trainer assets');
  module = await WebAssembly.compile(await binary.arrayBuffer());
  game = replay(module);
  example = await sample.json();
  for (let i = 0; i < 16; i++) el('grid').append(document.createElement('span'));
  el('watch').onclick = () => timer ? stop() : watch();
  el('speed').onchange = () => { if (timer) { stop(); watch(); } };
  el('step').onclick = () => { stop(); step(); };
  el('new-game').onclick = () => { boardSeed++; restart(); };
  el('replay').onclick = restart;
  el('policy').ontoggle = () => { if (el('policy').open) display(); };
  el('train').onclick = train;
  el('example').onclick = restoreExample;
  generation.oninput = selectPlayer;
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stop(); });
  restoreExample();
  el('loading').hidden = true;
  el('lab').hidden = false;
}

load().catch(() => label('loading', 'Couldn’t load the bot. Refresh this page in a browser with WebAssembly enabled.'));
