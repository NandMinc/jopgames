// The preset decks, one of which everyone plays with. Shared by every game with `levels: true`. A player's level is its place in this list, from 1.
// Only say how hard the words are here: what a game does with a level is up to the game. Someone's own Anki cards are mixed into their preset.
export const LEVELS = [
  { name: 'Gaijin', about: 'Words from anime, with romaji. No Japanese needed' },
  { name: 'Beginner', about: 'JLPT N5 to N4' },
  { name: 'Intermediate', about: 'JLPT N3 to N2' },
  { name: 'Hard', about: 'JLPT N1' },
  { name: 'Kanji Mans', about: 'N1 and obscure kanji' },
  { name: 'My Anki deck', about: 'Your own cards and nothing else' },
];
export const DECK_LEVEL = 6;
export const LEAST_DECK = 20; // cards it takes to play with only those
export const DEFAULT_LEVEL = 2;
/** Whether someone's own card sits out: it's below their preset. `card` is its step, 2 to 5 (server/difficulty.js). */
export const tooEasy = (card, level) => level !== DECK_LEVEL && card < level;
/** Whether a word that came up isn't worth learning for them. Looser, as the Kanji Mans preset has N1 words in it too. */
export const surelyKnown = (card, level) => tooEasy(card, level - 1) && level !== DECK_LEVEL;
/** Gaijin can't read kana, so games put romaji over it. */
export const needsRomaji = (level) => level === 1;
export const isLevel = (level) => Number.isInteger(level) && level >= 1 && level <= LEVELS.length;
