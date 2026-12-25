// Four 4-bit ranks fit in one 16-bit line. Build move previews once, so each
// simulated reply needs only table lookups. Only the C++ engine commits a move.
const lines = 1 << 16;
const left = new Uint16Array(lines);
const right = new Uint16Array(lines);
const points = new Uint32Array(lines);
const empty = new Uint8Array(lines);
const roughness = new Uint8Array(lines);
const matches = new Uint8Array(lines);
const disorder = new Uint32Array(lines);
const middle = new Uint32Array(lines);
// A move can merge at most eight pairs. All rewards are multiples of four.
const bonus = Float64Array.from({ length: 8 * 65536 / 4 + 1 },
  (_, i) => i ? Math.log2(i * 4) : 0);

function pack(a, b, c, d) {
  return a << 12 | b << 8 | c << 4 | d;
}

for (let i = 0; i < lines; i++) {
  const row = [i >>> 12, i >>> 8 & 15, i >>> 4 & 15, i & 15];
  const occupied = row.filter(Boolean);
  empty[i] = 4 - occupied.length;
  const moved = [0, 0, 0, 0];
  let n = 0;
  for (let j = 0; j < occupied.length; j++) {
    let rank = occupied[j];
    if (rank === occupied[j + 1]) {
      points[i] += 2 << rank;
      rank = Math.min(15, rank + 1);
      j++;
    }
    moved[n++] = rank;
  }
  left[i] = pack(...moved);
  right[pack(row[3], row[2], row[1], row[0])] = pack(moved[3], moved[2], moved[1], moved[0]);

  // Penalise breaks in the better of the two possible orderings, especially
  // when they strand a high tile. A corner avoids middle penalties on both axes.
  let rising = 0, falling = 0;
  for (let j = 1; j < 4; j++) {
    const a = row[j - 1], b = row[j];
    if (b > a) rising += b ** 4 - a ** 4;
    else falling += a ** 4 - b ** 4;
    if (a && b) roughness[i] += Math.abs(a - b);
  }
  disorder[i] = Math.min(rising, falling);
  middle[i] = row[1] ** 4 + row[2] ** 4;
  for (let j = 1; j < occupied.length; j++) {
    if (occupied[j] === occupied[j - 1]) matches[i]++;
  }
}

function column(a, b, c, d, shift) {
  return pack(a >>> shift & 15, b >>> shift & 15, c >>> shift & 15, d >>> shift & 15);
}

function rank(tile) {
  return 31 - Math.clz32(tile | 1);
}

function line(cells, i) {
  return pack(rank(cells[i]), rank(cells[i + 1]), rank(cells[i + 2]), rank(cells[i + 3]));
}

export function strategy() {
  const table = new Float64Array(lines);
  const scores = new Float64Array(4);
  let merge;

  function prepare([space, smooth, pairs, order, corner, full, gain]) {
    merge = gain;
    for (let i = 0; i < lines; i++) {
      // Empty cells occur in both a row and a column. Rescale the fourth
      // powers so the seven weights have comparable magnitudes.
      table[i] = space * empty[i] / 2 - smooth * roughness[i] + pairs * matches[i]
        - order * disorder[i] / 64 - corner * middle[i] / 512 - (empty[i] ? 0 : full);
    }
  }

  function evaluate(a, b, c, d, swipe, lookAhead) {
    const u = swipe[a], v = swipe[b], w = swipe[c], x = swipe[d];
    if (a === u && b === v && c === w && d === x) return -Infinity;
    const gain = points[a] + points[b] + points[c] + points[d];
    const reward = merge * bonus[gain / 4];
    if (lookAhead) return reward + expectedReply(u, v, w, x);
    return reward + table[u] + table[v] + table[w] + table[x]
      + table[column(u, v, w, x, 12)] + table[column(u, v, w, x, 8)]
      + table[column(u, v, w, x, 4)] + table[column(u, v, w, x, 0)];
  }

  function bestReply(a, b, c, d) {
    const u = column(a, b, c, d, 12), v = column(a, b, c, d, 8);
    const w = column(a, b, c, d, 4), x = column(a, b, c, d, 0);
    // A terminal spawn is costly but must not swamp all other probabilities.
    return Math.max(-1e7,
      evaluate(a, b, c, d, left, false), evaluate(a, b, c, d, right, false),
      evaluate(u, v, w, x, left, false), evaluate(u, v, w, x, right, false));
  }

  function expectedReply(a, b, c, d) {
    // Spawn a 2 (rank 1) or a 4 (rank 2) in each empty position with odds
    // 9:1. No random numbers are consumed and the actual spawn is unknown.
    let sum = 0;
    for (let two = 1; two <= 4096; two <<= 4) {
      const mask = two * 15, four = two * 2;
      if (!(a & mask)) sum += 9 * bestReply(a | two, b, c, d) + bestReply(a | four, b, c, d);
      if (!(b & mask)) sum += 9 * bestReply(a, b | two, c, d) + bestReply(a, b | four, c, d);
      if (!(c & mask)) sum += 9 * bestReply(a, b, c | two, d) + bestReply(a, b, c | four, d);
      if (!(d & mask)) sum += 9 * bestReply(a, b, c, d | two) + bestReply(a, b, c, d | four);
    }
    return sum / (10 * (empty[a] + empty[b] + empty[c] + empty[d]));
  }

  function rate(cells) {
    const a = line(cells, 0), b = line(cells, 4), c = line(cells, 8), d = line(cells, 12);
    const u = column(a, b, c, d, 12), v = column(a, b, c, d, 8);
    const w = column(a, b, c, d, 4), x = column(a, b, c, d, 0);
    const lookAhead = empty[a] + empty[b] + empty[c] + empty[d] <= 4;
    scores[0] = evaluate(u, v, w, x, left, lookAhead);
    scores[1] = evaluate(u, v, w, x, right, lookAhead);
    scores[2] = evaluate(a, b, c, d, left, lookAhead);
    scores[3] = evaluate(a, b, c, d, right, lookAhead);
    let best = -Infinity, next = -1;
    for (let i = 0; i < 4; i++) {
      if (scores[i] > best) {
        best = scores[i];
        next = i;
      }
    }
    return next;
  }
  return { prepare, rate, scores };
}
