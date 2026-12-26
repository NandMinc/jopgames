// How hard someone's own cards are, on the same steps as the preset decks (site/levels.js): 2 Beginner to 5 Kanji Mans.
import { WORDS } from '../games/hanko/questions.js';
import { isKana, toHiragana } from '../site/kana.js';
import { tooEasy } from '../site/levels.js';

const PRESET = { 1: 2, 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 5 }; // levels in games/hanko/words.js to presets
const known = new Map(WORDS.map((w) => [w.word, PRESET[w.level]]));

/** A word by itself, from its dictionary row. Our own lists know best; how often a word is written stands in for the rest. */
export function cardLevel({ word, rank, common }) {
  if (known.has(word)) return known.get(word);
  if (isKana(word)) return rank && rank < 3000 ? 2 : rank && rank < 8000 ? 3 : 4; // never Kanji Mans: there are no kanji to read
  if (!rank) return common ? 3 : 5; // the list misses some everyday phrases, but JMdict marks those as common
  return rank < 3000 ? 2 : rank < 8000 ? 3 : rank < 20_000 ? 4 : 5;
}

const seen = new WeakMap(); // each dictionary's cards, as looking inside them takes a moment

/**
 * One of someone's cards. A rare word made of easy ones is easy to read, so it's as hard as its hardest part: 天気予報 is 天気 and 予報. The readings have to add
 * up too, which keeps 五月雨 hard.
 */
function stepOf(card, dictionary) {
  if (!seen.has(dictionary)) seen.set(dictionary, new Map());
  const steps = seen.get(dictionary);
  if (!steps.has(card.id)) steps.set(card.id, inside(card, dictionary));
  return steps.get(card.id);
}

function inside(card, dictionary, deep = 0) {
  let step = cardLevel(card);
  if (step < 5 || deep > 2) return step;
  const kana = toHiragana(card.reading);
  const found = (word) => dictionary.find(word).filter((w) => w.word === word);
  for (let i = 1; i < card.word.length; i++) {
    const end = card.word.slice(i);
    for (const start of found(card.word.slice(0, i)).filter((w) => kana.startsWith(toHiragana(w.reading)))) {
      const rest = kana.slice(toHiragana(start.reading).length);
      const ends = isKana(end) ? (toHiragana(end) === rest ? [2] : []) : found(end).filter((w) => toHiragana(w.reading) === rest).map((w) => inside(w, dictionary, deep + 1));
      if (ends.length) step = Math.min(step, Math.max(inside(start, dictionary, deep + 1), Math.min(...ends)));
    }
  }
  return step;
}

/** A whole deck, given as dictionary ids: how many cards are at each step, and the step its middle card is at (null without cards). */
export function rate(ids, dictionary) {
  const levels = dictionary.byIds(ids).map((w) => stepOf(w, dictionary)).sort((a, b) => a - b);
  return { level: levels[Math.floor(levels.length / 2)] ?? null, counts: Object.fromEntries([2, 3, 4, 5].map((n) => [n, levels.filter((x) => x === n).length])) };
}

/** The cards that go with a preset: the ones at its step or harder. */
export const suited = (level, ids, dictionary) => dictionary.byIds(ids).filter((w) => !tooEasy(stepOf(w, dictionary), level)).map((w) => w.id);
