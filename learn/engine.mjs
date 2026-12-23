// Use the same compiled C++ code for browser training, replay and tests.
export function* train(module, seed) {
  const ga = new WebAssembly.Instance(module).exports;
  ga.train(seed);
  for (;;) {
    const generation = ga.generation();
    yield {
      generation,
      best: ga.fitness(),
      mean: ga.mean(),
      weights: Array.from(new Float64Array(ga.memory.buffer, ga.leader(), ga.weightCount())),
      validation: generation === 0 || generation === 20 ? ga.validation() : null
    };
    if (generation === 20) break;
    ga.evolve();
  }
}

export function replay(module) {
  const game = new WebAssembly.Instance(module).exports;
  const cells = new Int32Array(game.memory.buffer, game.cells(), 16);
  const player = new Float64Array(game.memory.buffer, game.weights(), game.weightCount());
  return {
    start(seed, weights) {
      player.set(weights);
      game.start(seed);
    },
    read() {
      return {
        cells: Array.from(cells), score: game.score(), moves: game.moves(),
        next: game.suggest(), scores: [0, 1, 2, 3].map(dir => game.moveScore(dir))
      };
    },
    advance() { return Boolean(game.step(game.suggest())); }
  };
}
