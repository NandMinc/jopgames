import { fileURLToPath } from 'node:url';
import { games } from '../games/index.js';
import { createApp } from './app.js';
import { openDictionary } from './dictionary.js';
import { makeRooms } from './rooms.js';

const port = Number(process.env.PORT ?? 4690);
const host = process.env.HOST ?? '127.0.0.1';
const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
const solo = process.argv.includes('--solo'); // npm run solo: test players, for working on a game alone
const rooms = makeRooms({ games, tools: { dictionary }, solo });
const server = createApp({ rooms, games, solo });
const sweeper = setInterval(rooms.sweep, 10_000);
server.listen(port, host, () => console.log(`jopgames${solo ? ' (solo)' : ''}: http://${host}:${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    clearInterval(sweeper);
    rooms.stop();
    server.close(() => { dictionary.close(); process.exit(0); });
    server.closeIdleConnections();
  });
}
