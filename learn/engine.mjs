import { strategy } from './strategy.mjs';

export function replay(module) {
  const game = new WebAssembly.Instance(module).exports;
  const cells = new Int32Array(game.memory.buffer, game.cells(), 16);
  const bot = strategy();
  let current, next;

  function suggest() {
    // The two opening tiles and each new spawn add at most four points
    // of tile mass. Only check for ranks beyond 15 once they're possible.
    if ((game.moves() + 2) * 4 >= 65536 && Math.max(...cells) >= 65536) {
      for (let i = 0; i < 4; i++) bot.scores[i] = game.moveScore(i);
      return game.suggest();
    }
    return bot.rate(cells);
  }

  return {
    start(seed, weights) {
      if (!current || weights.some((w, i) => w !== current[i])) {
        current = [...weights];
        bot.prepare(weights);
        new Float64Array(game.memory.buffer, game.weights(), game.weightCount()).set(weights);
      }
      game.start(seed);
      next = undefined;
    },
    read() {
      next ??= suggest();
      return {
        cells: Array.from(cells), score: game.score(), moves: game.moves(),
        next, scores: Array.from(bot.scores)
      };
    },
    advance() {
      const move = next ?? suggest();
      next = undefined;
      return move >= 0 && Boolean(game.step(move));
    }
  };
}

export function evaluate(game, weights, firstSeed, count) {
  let total = 0, wins = 0, sumTiles = 0;
  for (let i = 0; i < count; i++) {
    game.start(firstSeed + i, weights);
    while (game.advance()) { /* play to game over, even after reaching 2048 */ }
    const final = game.read();
    total += final.score;
    const tile = Math.max(...final.cells);
    sumTiles += tile;
    if (tile >= 2048) wins++;
  }
  return { average: total / count, wins, meanMaxTile: sumTiles / count };
}

// Sample each trait within a useful range. Mutations stay within the same
// bounds so even the first population prefers space and ordered lines.
const ranges = [[450, 700], [70, 140], [90, 220], [100, 180], [50, 100], [10, 110], [15, 65]];

export function* populations(module, seed) {
  const game = replay(module);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const byFitness = (a, b) => b.fitness - a.fitness;
  const pick = () => players[Math.floor(random() * players.length)];
  const parent = () => [pick(), pick(), pick()].sort(byFitness)[0].weights;
  const cache = new Map();

  function score(weights) {
    const key = weights.join(',');
    if (!cache.has(key)) cache.set(key, evaluate(game, weights, 1, 6).average);
    return { weights, fitness: cache.get(key) };
  }

  function breed() {
    const a = parent(), b = parent();
    return score(ranges.map(([low, high], i) => {
      const inherited = random() < 0.5 ? a[i] : b[i];
      if (random() >= 0.25) return inherited;
      const delta = Math.round((random() - 0.5) * (high - low) / 2);
      return Math.max(low, Math.min(high, inherited + delta));
    }));
  }

  let players = Array.from({ length: 32 }, () =>
    score(ranges.map(([low, high]) => low + Math.floor(random() * (high - low + 1)))));
  for (let generation = 0; generation <= 20; generation++) {
    if (generation) players = [...players.slice(0, 2), ...Array.from({ length: 30 }, breed)];
    yield { generation, players: players.sort(byFitness) };
  }
}

export function* train(module, seed) {
  const game = replay(module);
  for (const { generation, players } of populations(module, seed)) {
    const { weights, fitness } = players[0];
    const check = generation === 0 || generation === 20 ? evaluate(game, weights, 1_000_000, 32) : null;
    yield {
      generation,
      best: fitness,
      mean: players.reduce((sum, p) => sum + p.fitness, 0) / players.length,
      weights,
      validation: check?.average ?? null,
      wins: check?.wins ?? null
    };
  }
}
