// How hard someone's own cards are, on the same steps as the preset decks (site/levels.js): 2 Beginner to 5 Kanji Mans.
import { WORDS } from '../games/hanko/questions.js';
import { tooEasy } from '../site/levels.js';

const PRESET = { 1: 2, 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 5 }; // levels in games/hanko/words.js to presets
const known = new Map(WORDS.map((w) => [w.word, PRESET[w.level]]));

/** One card, from its dictionary row. Our own lists know best; how often a word is written stands in for the rest. */
export function cardLevel({ word, rank, common }) {
  if (known.has(word)) return known.get(word);
  if (!rank) return common ? 3 : 5; // the list misses some everyday phrases, but JMdict marks those as common
  return rank < 3000 ? 2 : rank < 8000 ? 3 : rank < 20_000 ? 4 : 5;
}

/** A whole deck, given as dictionary ids: how many cards are at each step, and the step its middle card is at (null without cards). */
export function rate(ids, dictionary) {
  const levels = dictionary.byIds(ids).map(cardLevel).sort((a, b) => a - b);
  return { level: levels[Math.floor(levels.length / 2)] ?? null, counts: Object.fromEntries([2, 3, 4, 5].map((n) => [n, levels.filter((x) => x === n).length])) };
}

/** The cards that go with a preset: without the ones that are too easy for it. */
export const suited = (level, ids, dictionary) => dictionary.byIds(ids).filter((w) => !tooEasy(cardLevel(w), level)).map((w) => w.id);
