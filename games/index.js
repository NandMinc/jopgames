// The menu. To add a game: make its folder and add it here (docs/ADDING-A-GAME.md).
import crossword from './crossword/game.js';
import hanko from './hanko/game.js';
import karuta from './karuta/game.js';
import oekaki from './oekaki/game.js';
import parade from './parade/game.js';
import shiritori from './shiritori/game.js';

export const games = new Map([shiritori, hanko, crossword, oekaki, parade, karuta].map((game) => [game.id, game]));
