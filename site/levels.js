// How good someone's Japanese is. Shared by every game with `levels: true`, which shows the choice in its lobby.
// Only say how hard the words are here: what a game does with a level is up to the game. A player's level is its place in this list, from 1.
export const LEVELS = [
  { name: 'Beginner', about: 'JLPT N5' },
  { name: 'Intermediate', about: 'JLPT N4 to N3' },
  { name: 'Advanced', about: 'JLPT N2 to N1' },
  { name: 'Expert', about: 'Beyond N1' },
  { name: 'My Anki deck', about: 'Words from your own deck' },
];
export const DECK_LEVEL = 5;
export const LEAST_DECK = 20; // words it takes to play from your own deck
export const DEFAULT_LEVEL = 2;
export const isLevel = (level) => Number.isInteger(level) && level >= 1 && level <= LEVELS.length;
