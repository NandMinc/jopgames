// Words to learn: each game keeps a list for every player, and sends them once it's over. site/study.js shows them.
import { romaji } from '../site/kana.js';

/** Adds a word ({ word, kana, english, note }) to a player's list, once. */
export function learn(list, { word, kana, english, note = null }, dictionary) {
  if (!list.some((w) => w.word === word)) list.push({ word, kana, romaji: romaji(kana), english, note, often: dictionary.often(word) });
}
