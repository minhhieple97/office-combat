function seedNumber(seed: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash ^ seed.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

export class CardShuffler {
  static shuffle<T>(cards: readonly T[], seed: string): T[] {
    const remaining = [...cards];
    const shuffled: T[] = [];
    let random = seedNumber(seed);

    while (remaining.length > 0) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const index = Math.floor((random / 0x100000000) * remaining.length);
      shuffled.push(...remaining.splice(index, 1));
    }
    return shuffled;
  }
}
