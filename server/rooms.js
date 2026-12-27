// Lobbies and the games in them. This file knows nothing about any one game; docs/ADDING-A-GAME.md has what a game provides.
//
// A player is one browser, known by a secret cookie. Others only ever see a player's public id.
import { COLORS, MODELS, isAvatar } from '../site/avatars.js';
import { DEFAULT_LEVEL, isLevel } from '../site/levels.js';
import { byTheme } from '../games/hanko/questions.js';
import { rate } from './difficulty.js';
import { createHash, randomBytes, randomInt } from 'node:crypto';

export const LIMITS = { rooms: 200, pages: 40, backlog: 1024 * 1024, name: 20, awayMs: 45_000, emptyMs: 10 * 60_000, deck: 2000, deckMs: 1000, rateMs: 100, voteMs: 30_000, voteAgainMs: 2 * 60_000 };
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O

export const problem = (message, status = 400) => Object.assign(new Error(message), { status, expected: true });
/** Words from a page, as [word, reading] pairs. */
function checkWords(words) {
  const text = (x) => typeof x === 'string' && x.length <= 40;
  if (!Array.isArray(words) || words.length > LIMITS.deck || !words.every((w) => Array.isArray(w) && text(w[0]) && text(w[1]))) throw problem('That deck can’t be used.');
}
const hash = (secret) => createHash('sha256').update(secret).digest('hex');

export function cleanName(name) {
  const text = [...String(name ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LIMITS.name).join('');
  if (!text) throw problem('Choose a name first.');
  return text;
}

const defaults = (game) => Object.fromEntries(game.settings.map((s) => [s.id, s.default]));

function checkSettings(game, before, changes) {
  const settings = { ...before };
  for (const [id, value] of Object.entries(changes ?? {})) {
    const setting = game.settings.find((s) => s.id === id);
    const allowed = setting && (setting.options ? setting.options.some(([v]) => v === value) : typeof value === 'boolean');
    if (!allowed) throw problem("That setting doesn't exist.");
    settings[id] = value;
  }
  return settings;
}

export function makeRooms({ games, tools, now = Date.now, random = Math.random, solo = false, botMs = 1200 }) {
  const rooms = new Map();
  let ratedAt = -Infinity;
  const toolbox = () => ({ ...tools, now: now(), random });
  const playing = (room) => room.state !== null && !room.state.over;
  const online = (room, player) => player.bot || [...room.pages].some((page) => page.player === player.secret);

  function get(code) {
    const room = rooms.get(String(code ?? '').toUpperCase());
    if (!room) throw problem('That lobby has closed, or the code is wrong.', 404);
    return room;
  }
  const seatOf = (room, secret) => room.players.find((p) => p.secret === hash(secret));
  function mine(code, secret) {
    const room = get(code);
    const player = seatOf(room, secret);
    if (!player) throw problem("You aren't in this lobby.", 403);
    return { room, player };
  }
  function hosting(code, secret) {
    const { room, player } = mine(code, secret);
    if (room.host !== player.id) throw problem('Only the host can do that.', 403);
    return room;
  }

  function freeName(room, name, own = null) {
    const taken = new Set(room.players.filter((p) => p !== own).map((p) => p.name.toLowerCase()));
    let free = name;
    for (let n = 2; taken.has(free.toLowerCase()); n++) free = `${[...name].slice(0, LIMITS.name - 3).join('')} ${n}`;
    return free;
  }
  function addPlayer(room, secret, name) {
    const free = freeName(room, name);
    const player = { id: randomBytes(6).toString('base64url'), secret: hash(secret), name: free, seen: now(), avatar: { model: (room.players.length * 7) % MODELS.length, color: (room.players.length * 3) % COLORS.length }, level: DEFAULT_LEVEL, deck: [], deckAt: -Infinity };
    room.players.push(player);
    room.names[player.id] = free;
    return player;
  }

  /** A stand-in that plays by itself, only with npm run solo. Nobody has its secret, so nobody can act as it. */
  function addBot(room) {
    addPlayer(room, randomBytes(24).toString('base64url'), 'Test player').bot = true;
  }
  function botTurn(room) {
    for (const bot of room.players.filter((p) => p.bot)) {
      const move = room.game.bot?.(room.state, bot.id, toolbox());
      if (!move) continue;
      room.botTimer = setTimeout(() => {
        room.botTimer = null;
        try { room.game.act(room.state, bot.id, move, toolbox()); } catch (error) { return console.error('Test player:', error); }
        changed(room);
      }, botMs);
      return;
    }
  }

  function begin(room, players) {
    room.names = Object.fromEntries(room.players.map((p) => [p.id, p.name]));
    room.seated = players.map((p) => p.id);
    room.nth += 1;
    room.state = room.game.start({ players: room.seated, settings: room.settings, levels: Object.fromEntries(players.map((p) => [p.id, p.level])), decks: Object.fromEntries(players.map((p) => [p.id, p.deck])), ...toolbox() });
  }

  // Votes, during a game: start it again, or go back to the lobby. More than half of its players have to agree.
  // One vote at a time and one answer each. Whoever calls a vote that fails has to wait before calling another.

  /** Who a vote counts: the game's players, also ones whose page is just reloading, so a refresh can't decide it. */
  const voters = (room) => room.players.filter((p) => room.seated.includes(p.id) && (online(room, p) || now() - p.seen < LIMITS.awayMs));
  function tally(room) {
    const here = voters(room);
    const said = (list) => here.filter((p) => list.includes(p.id)).length;
    return { here, yes: said(room.vote.yes), no: said(room.vote.no), need: Math.floor(here.length / 2) + 1 };
  }
  function endVote(room, passed) {
    const { n, kind, caller } = room.vote;
    clearTimeout(room.voteTimer);
    clearTimeout(room.voteBots);
    room.vote = null;
    room.voted = { n, kind, passed };
    if (!passed) return;
    room.callers.delete(caller);
    const players = room.players.filter((p) => online(room, p));
    room.state = null;
    if (kind !== 'restart' || players.length < room.game.players[0]) return;
    try { begin(room, players); } catch (error) { console.error(error); room.state = null; }
  }
  /** Ends a vote as soon as the rest can't change it, also when someone leaves or the game ends. */
  function settle(room) {
    if (!room.vote) return;
    if (!playing(room)) { clearTimeout(room.voteTimer); clearTimeout(room.voteBots); room.vote = null; return; }
    const { here, yes, no, need } = tally(room);
    if (here.length && yes >= need) endVote(room, true);
    else if (here.length && here.length - no < need) endVote(room, false);
  }
  function showVote(room, you) {
    if (!room.vote) return null;
    const { here, yes, need } = tally(room);
    const { n, kind, by, until } = room.vote;
    return { n, kind, by, yes, need, asked: here.includes(you) && ![...room.vote.yes, ...room.vote.no].includes(you.id), left: Math.max(0, until - now()) };
  }

  function snapshot(room, page) {
    const you = room.players.find((p) => p.secret === page.player);
    return {
      code: room.code, game: room.game.id, settings: room.settings, listed: room.listed, host: room.host, you: you?.id ?? null, playing: playing(room),
      nth: room.nth, seated: Boolean(you && room.seated.includes(you.id)), vote: showVote(room, you), voted: room.voted,
      players: room.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, online: online(room, p), deck: p.deck.length, rated: p.rated ?? null, level: p.level })), names: room.names,
      view: room.state && room.game.view(room.state, you?.id ?? null),
      // Time left, not a time of day: people's clocks differ
      left: room.state?.deadline ? Math.max(0, room.state.deadline - now()) : null,
    };
  }

  function changed(room) {
    settle(room);
    clearTimeout(room.timer);
    clearTimeout(room.botTimer);
    room.botTimer = null;
    if (playing(room) && room.state.deadline) {
      room.timer = setTimeout(() => {
        try {
          room.game.timeUp(room.state, toolbox());
          changed(room);
        } catch (error) { // a bug in one game mustn't stop the others
          console.error(error);
          close(room);
        }
      }, Math.max(0, room.state.deadline - now()));
    }
    if (solo && playing(room)) botTurn(room);
    for (const page of room.pages) page.send(snapshot(room, page));
  }

  function remove(room, player) {
    room.players = room.players.filter((p) => p !== player);
    if (playing(room)) room.game.leave(room.state, player.id, toolbox());
    const people = room.players.filter((p) => !p.bot);
    if (people.length === 0) return close(room);
    if (room.host === player.id) room.host = (people.find((p) => online(room, p)) ?? people[0]).id;
    changed(room);
  }

  function close(room) {
    clearTimeout(room.voteTimer);
    clearTimeout(room.voteBots);
    clearTimeout(room.timer);
    clearTimeout(room.botTimer);
    rooms.delete(room.code);
    for (const page of [...room.pages]) page.end();
  }

  return {
    count: () => rooms.size,
    listed: () => [...rooms.values()].filter((r) => r.listed && r.players.some((p) => online(r, p))).map((r) => ({
      code: r.code, game: r.game.id, host: r.names[r.host], players: r.players.length, max: r.game.players[1], playing: playing(r),
    })),

    create(secret, { game: id, name }) {
      const game = games.get(id);
      if (!game) throw problem("That game isn't on the menu.");
      name = cleanName(name);
      if (rooms.size >= LIMITS.rooms) throw problem('Every lobby is taken. Try again in a few minutes.', 503);
      let code;
      do code = Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
      const room = { code, game, settings: defaults(game), listed: false, players: [], names: {}, state: null, pages: new Set(), timer: null, used: now(),
        nth: 0, seated: [], vote: null, votes: 0, voted: null, callers: new Map() };
      room.host = addPlayer(room, secret, name).id;
      rooms.set(code, room);
      if (solo) while (room.players.length < game.players[0]) addBot(room);
      return { code };
    },

    join(code, secret, { name }) {
      const room = get(code);
      if (seatOf(room, secret)) return { code: room.code };
      name = cleanName(name);
      if (room.players.length >= room.game.players[1]) throw problem('This lobby is full.', 409);
      addPlayer(room, secret, name); // during a game they watch, and play in the next one
      changed(room);
      return { code: room.code };
    },

    bot(code, secret) {
      if (!solo) throw problem('Not found.', 404);
      const room = hosting(code, secret);
      if (room.players.length >= room.game.players[1]) throw problem('This lobby is full.', 409);
      addBot(room);
      changed(room);
    },

    leave(code, secret) {
      const { room, player } = mine(code, secret);
      remove(room, player);
    },

    kick(code, secret, { player: id }) {
      const room = hosting(code, secret);
      const player = room.players.find((p) => p.id === id && p.id !== room.host);
      if (!player) throw problem("They aren't in this lobby.");
      remove(room, player);
    },

    /** `game` switches the lobby to another game, with its usual settings. Everyone stays. */
    change(code, secret, { game: id, settings, listed }) {
      const room = hosting(code, secret);
      if (playing(room)) throw problem('Settings can change once this game is over.', 409);
      const game = id === undefined ? room.game : games.get(id);
      if (!game) throw problem("That game isn't on the menu.");
      if (room.players.length > game.players[1]) throw problem(`${game.name} is for up to ${game.players[1]} players, and there are ${room.players.length} here.`, 409);
      room.settings = checkSettings(game, game === room.game ? room.settings : defaults(game), settings);
      if (game !== room.game) Object.assign(room, { game, state: null, voted: null });
      if (typeof listed === 'boolean') room.listed = listed;
      changed(room);
    },

    rename(code, secret, { name }) {
      const { room, player } = mine(code, secret);
      player.name = room.names[player.id] = freeName(room, cleanName(name), player);
      changed(room);
    },

    avatar(code, secret, { model, color }) {
      const { room, player } = mine(code, secret);
      if (!isAvatar({ model, color })) throw problem('That avatar doesn’t exist.');
      player.avatar = { model, color };
      changed(room);
    },

    /** How good a player's Japanese is (site/levels.js). During a game it counts from the next one. */
    level(code, secret, { level }) {
      const { room, player } = mine(code, secret);
      if (!isLevel(level)) throw problem('That level doesn’t exist.');
      player.level = level;
      changed(room);
    },

    /** A player's own words, as [word, reading] pairs. Kept as dictionary ids, so nothing they typed is ever shown to others. */
    deck(code, secret, { words }) {
      const { room, player } = mine(code, secret);
      checkWords(words);
      if (now() - player.deckAt < LIMITS.deckMs) throw problem('Wait a moment, then try again.', 429);
      player.deckAt = now();
      player.deck = words.length ? tools.dictionary.match(words) : [];
      player.rated = rate(player.deck, tools.dictionary).level;
      changed(room);
      return { used: player.deck.length };
    },

    /** How hard someone's cards are, and how many are in each of Hanko's themes with some of them, for the deck window, which also opens outside a lobby. Nothing is kept. */
    rate({ words }) {
      checkWords(words);
      if (now() - ratedAt < LIMITS.rateMs) throw problem('Wait a moment, then try again.', 429);
      ratedAt = now();
      const ids = tools.dictionary.match(words);
      const themes = Object.entries(byTheme(ids, tools.dictionary)).map(([theme, of]) => [theme, { cards: of.length, some: tools.dictionary.byIds(of.slice(0, 40)).map((w) => w.word) }]);
      return { ...rate(ids, tools.dictionary), themes: Object.fromEntries(themes) };
    },

    start(code, secret) {
      const room = hosting(code, secret);
      if (playing(room)) return;
      const players = room.players.filter((p) => online(room, p));
      const [min] = room.game.players;
      if (players.length < min) throw problem(`You need at least ${min} players here to start.`, 409);
      begin(room, players);
      changed(room);
    },

    /** `call` starts a vote ('restart' or 'lobby'), which counts as saying yes. `yes` answers vote `n`, once. */
    vote(code, secret, { call, n, yes }) {
      const { room, player } = mine(code, secret);
      if (!playing(room)) throw problem('No game is being played.', 409);
      if (!room.seated.includes(player.id)) throw problem('Only people in this game can vote.', 403);
      if (call === undefined) {
        if (typeof yes !== 'boolean') throw problem('Vote yes or no.');
        if (room.vote?.n !== n) throw problem('That vote is over.', 409);
        if (room.vote.yes.includes(player.id) || room.vote.no.includes(player.id)) throw problem('You’ve already voted.', 409);
        room.vote[yes ? 'yes' : 'no'].push(player.id);
        return changed(room);
      }
      if (!['restart', 'lobby'].includes(call)) throw problem('There’s no such vote.');
      if (room.vote) throw problem('There’s already a vote going.', 409);
      const wait = Math.ceil(((room.callers.get(player.secret) ?? -Infinity) + LIMITS.voteAgainMs - now()) / 1000);
      if (wait > 0) throw problem(`Your last vote didn’t pass. You can call another in ${wait > 60 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`}.`, 429);
      room.callers.set(player.secret, now()); // by secret, so leaving and coming back doesn't help
      room.votes += 1;
      room.vote = { n: room.votes, kind: call, by: player.id, caller: player.secret, yes: [player.id], no: [], until: now() + LIMITS.voteMs };
      room.voteTimer = setTimeout(() => { endVote(room, false); changed(room); }, LIMITS.voteMs);
      if (solo) room.voteBots = setTimeout(() => { room.vote.yes.push(...room.players.filter((p) => p.bot).map((p) => p.id)); changed(room); }, botMs * 2);
      changed(room);
    },

    act(code, secret, move) {
      const { room, player } = mine(code, secret);
      if (!playing(room)) throw problem('No game is being played.', 409);
      const piece = room.game.act(room.state, player.id, move, toolbox());
      if (piece === undefined) return changed(room);
      // A small change that happens many times a second, like a pen stroke: only that goes out, not the whole game
      for (const page of room.pages) page.send({ piece });
      if (solo && !room.botTimer) botTurn(room);
    },

    /** Keeps a page up to date. `send` gets each snapshot; `end` is called when the lobby closes. Returns what to call when the page goes. */
    listen(code, secret, { send, end }) {
      const room = get(code);
      if (room.pages.size >= LIMITS.pages) throw problem('Too many people have this lobby open.', 503);
      const page = { player: hash(secret), send, end };
      room.pages.add(page);
      changed(room);
      return () => {
        if (!room.pages.delete(page)) return;
        room.used = now();
        for (const p of room.players) if (p.secret === page.player) p.seen = now();
        if (rooms.has(room.code)) changed(room);
      };
    },

    /** Every few seconds: lets go of people who closed the page before a game, and of empty lobbies. */
    sweep() {
      for (const room of [...rooms.values()]) {
        if (room.pages.size === 0) { if (now() - room.used > LIMITS.emptyMs) close(room); continue; }
        const away = (p) => !online(room, p) && now() - p.seen > LIMITS.awayMs;
        const host = room.players.find((p) => p.id === room.host);
        const next = room.players.find((p) => !p.bot && online(room, p));
        if (away(host) && next) { room.host = next.id; changed(room); }
        if (playing(room)) continue;
        for (const p of [...room.players]) if (away(p)) remove(room, p);
      }
    },

    stop() { for (const room of [...rooms.values()]) close(room); },
  };
}
