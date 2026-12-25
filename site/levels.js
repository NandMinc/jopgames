// How good your Japanese is, chosen once next to your name. Every game gets it. A player's level is its place in this list, from 1.
export const LEVELS = [
  { name: 'New', about: 'Everyday words, with romaji' },
  { name: 'Beginner', about: 'N5 words, with furigana' },
  { name: 'Intermediate', about: 'N4 to N3 words, no furigana' },
  { name: 'Hard', about: 'N3 to N1 words, no furigana' },
  { name: 'Boss', about: 'Hard words, and you type the reading' },
  { name: 'Oni', about: 'Obscure kanji' },
  { name: 'Yokai', about: 'Obscure kanji, and you type the reading' },
  { name: 'My Anki deck', about: 'Words from your own deck' },
];
export const DECK_LEVEL = 8;
export const LEAST_DECK = 20; // words it takes to play from your own deck
export const DEFAULT_LEVEL = 3;
export const isLevel = (level) => Number.isInteger(level) && level >= 1 && level <= LEVELS.length;
