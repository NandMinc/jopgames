// The menu. To add a game: make its folder and add it here (docs/ADDING-A-GAME.md).
import shiritori from './shiritori/game.js';

export const games = new Map([shiritori].map((game) => [game.id, game]));
