// The menu. To add a game: make its folder and add it here (docs/ADDING-A-GAME.md).
import hanko from './hanko/game.js';
import shiritori from './shiritori/game.js';

export const games = new Map([shiritori, hanko].map((game) => [game.id, game]));
