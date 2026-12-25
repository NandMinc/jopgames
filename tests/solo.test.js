import assert from 'node:assert/strict';
import { after, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { games } from '../games/index.js';
import { openDictionary } from '../server/dictionary.js';
import { makeRooms } from '../server/rooms.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());

it('test players can play every game to the end', () => {
  for (const [id, game] of games) for (let n = 0; n < 2; n++) {
    const tools = { now: 0, random: Math.random, dictionary };
    const players = ['a', 'b', 'c'];
    const settings = Object.fromEntries(game.settings.map((s) => [s.id, s.default]));
    const state = game.start({ players, settings, levels: {}, decks: {}, ...tools });
    let steps = 0;
    while (!state.over) {
      assert.ok(++steps < 5000, `${id} never ends`);
      const who = players.find((p) => game.bot(state, p, { ...tools, random: () => 0.5 }));
      if (who) game.act(state, who, game.bot(state, who, tools), tools); else game.timeUp(state, tools);
    }
  }
});

it('let one person start a game, but only in solo mode', async () => {
  const make = (solo) => {
    const rooms = makeRooms({ games, tools: { dictionary }, solo, botMs: 1 });
    const { code } = rooms.create('ann', { game: 'shiritori', name: 'Ann' });
    const seen = [];
    rooms.listen(code, 'ann', { send: (s) => seen.push(structuredClone(s)), end: () => seen.push('end') });
    return { rooms, code, seen };
  };
  const live = make(false);
  assert.equal(live.seen.at(-1).players.length, 1);
  assert.throws(() => live.rooms.bot(live.code, 'ann'), { status: 404 });
  assert.throws(() => live.rooms.start(live.code, 'ann'), /at least 2/);
  live.rooms.stop();

  const { rooms, code, seen } = make(true);
  rooms.bot(code, 'ann');
  assert.equal(seen.at(-1).players.length, 3);
  rooms.start(code, 'ann');
  const mine = seen.at(-1).you;
  for (let i = 0; i < 400 && seen.at(-1).view.turn !== mine; i++) await new Promise((done) => setTimeout(done, 5));
  assert.equal(seen.at(-1).view.turn, mine); // the others took their turns
  rooms.leave(code, 'ann');
  assert.equal(seen.at(-1), 'end'); // test players don't keep a lobby open
});
