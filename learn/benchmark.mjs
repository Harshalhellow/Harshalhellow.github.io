// Run from the repo root with node learn/benchmark.mjs. Test every player,
// including non-leaders, on seeds separate from training and validation.
import { readFileSync } from 'node:fs';
import { evaluate, populations, replay } from './engine.mjs';

const module = new WebAssembly.Module(readFileSync(new URL('trainer.wasm', import.meta.url)));
const game = replay(module);
const seed = Number(process.argv[2] ?? 42);
const firstSeed = 2_000_000;
const count = 32;

console.log('Training seed', seed, '· game seeds', firstSeed, 'to', firstSeed + count - 1);
for (const { generation, players } of populations(module, seed)) {
  if (generation !== 0 && generation !== 20) continue;
  const results = players.map(({ weights }) => evaluate(game, weights, firstSeed, count));
  const sum = field => results.reduce((total, result) => total + result[field], 0);
  const games = players.length * count;
  const completed = sum('wins');
  console.log('Generation', generation, {
    games, reached2048: completed,
    successPercent: (100 * completed / games).toFixed(1),
    meanMaxTile: Math.round(sum('meanMaxTile') / players.length),
    meanScore: Math.round(sum('average') / players.length),
    playersWinningMajority: results.filter(r => r.wins > count / 2).length,
    leaderWins: results[0].wins
  });
}
