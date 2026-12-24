/** Same seed, same order, so server and browser render alike and answers don't jump around. */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Shuffled positions 0..length-1 where no position keeps its own number (for 2 or more). */
export function scrambledIndexes(length: number, seed: string): number[] {
  const order = seededShuffle(Array.from({ length }, (_, i) => i), seed);
  for (let i = 0; i < length && length > 1; i += 1) {
    if (order[i] !== i) continue;
    const swap = (i + 1) % length;
    [order[i], order[swap]] = [order[swap], order[i]];
  }
  return order;
}
