// かるた, Karuta: cards lie face up on the mat, a word is called one sound at a time, and the first to touch its card keeps it.
//
// state.phase goes look → set → call → done → set → call … → over. In `call` the server lets out one more sound each time the deadline passes, so no page
// knows the word early. Some calls are for a word that isn't on the mat at all (空札, a ghost card). Touching a wrong card costs you one of yours.
//
// The words come from everyone's decks alike. How a card looks depends on whose screen it's on: Gaijin get romaji on theirs, Beginners kana, the rest neither.
import { problem as refuse } from '../../server/rooms.js';
import { suited } from '../../server/difficulty.js';
import { learn } from '../../server/study.js';
import { romaji, toHiragana } from '../../site/kana.js';
import { DEFAULT_LEVEL, LEAST_DECK, needsRomaji } from '../../site/levels.js';
import { LEVELS, WORDS, deckWord, goodReadings, mix, shuffle } from '../hanko/questions.js';

const LOOK_MS = 15_000; // to learn where the cards are
const SET_MS = 1800;
const GRAB_MS = 7000; // once the whole word is out
const DONE_MS = 6000;
const POOL = 160;

const present = (state) => state.seats.filter((id) => !state.gone.includes(id));
const left = (state) => state.cards.filter(Boolean).length;
const points = (state, id) => state.won[id].reduce((sum, card) => sum + (card.gold ? 2 : 1), 0);

/** A word in the pieces it's called in: きゃ and っか are one each. */
export function sounds(kana) {
  return toHiragana(kana).match(/っ*[^っ][ゃゅょぁぃぅぇぉゎー]*|っ+$/g) ?? [];
}
/** Every way a word could be called, so no two cards answer to the same call. */
const readings = (word, dictionary) => [...goodReadings(word, dictionary), toHiragana(word.kana)];

function pool(level, deck, { random, dictionary }) {
  const own = dictionary.byIds(shuffle(suited(level, deck, dictionary), random).slice(0, POOL)).map(deckWord);
  const words = mix(WORDS.filter((w) => LEVELS[level].words?.includes(w.level)), own, POOL, random);
  return words.filter((w) => w.english && [...w.word].length <= 6 && sounds(w.kana).length >= 2 && sounds(w.kana).length <= 8);
}

/** Takes words from each player's pool in turn, leaving out any that sound like another. */
function draw(pools, count, dictionary) {
  const taken = new Set();
  const list = [];
  const piles = Object.values(pools).map((p) => [...p]);
  for (let i = 0; list.length < count && piles.some((p) => p.length); i++) {
    const pile = piles[i % piles.length];
    let word;
    while ((word = pile.shift())) {
      const heard = readings(word, dictionary);
      if (heard.some((r) => taken.has(r)) || list.some((w) => w.word === word.word)) continue;
      heard.forEach((r) => taken.add(r));
      list.push(word);
      break;
    }
  }
  return list;
}

/** Clears up after a call, lets a surprise happen, and picks what's called next. */
function set(state, { now, random }) {
  const { result } = state;
  if (result?.at !== undefined && result.at !== null) state.cards[result.at] = null;
  for (const card of state.back) state.cards[any(state.cards.flatMap((c, i) => (c ? [] : [i])), random)] = card;
  Object.assign(state, { back: [], result: null, touched: [], ready: [], surprise: null });
  const count = left(state);
  if (!count || state.n >= state.size * 2 || present(state).length < 2) return end(state);
  state.n += 1;
  if (state.settings.surprises && state.n > 2) {
    const luck = random();
    if (luck < 0.18 && count > 2) { state.surprise = 'wind'; state.cards = shuffle(state.cards, random); } else if (luck < 0.36 && count > 2 && count <= 10) state.surprise = 'dark';
  }
  // A ghost starts like a card on the mat if it can. Never the first call, or two in a row
  const ghost = state.n > 1 && !state.ghosted && state.ghosts.length && random() < 0.22;
  state.ghosted = Boolean(ghost);
  if (ghost) {
    const starts = new Set(state.cards.filter(Boolean).map((c) => sounds(c.word.kana)[0]));
    const near = state.ghosts.findIndex((w) => starts.has(sounds(w.kana)[0]));
    state.call = { word: state.ghosts.splice(Math.max(0, near), 1)[0], at: null };
  } else {
    const at = any(state.cards.flatMap((c, i) => (c ? [i] : [])), random);
    state.call = { word: state.cards[at].word, at };
  }
  Object.assign(state.call, { said: 0, sounds: sounds(state.call.word.kana), from: null });
  state.out = present(state).filter((id) => state.sit.includes(id));
  state.sit = [];
  state.phase = 'set';
  state.deadline = now + SET_MS;
}
const any = (list, random) => list[Math.floor(random() * list.length)];

/** One more sound. After the last there's a while left to find the card. */
function say(state, now) {
  const { call } = state;
  if (state.phase === 'set') { state.phase = 'call'; call.from = now; }
  call.said += 1;
  state.deadline = now + (call.said < call.sounds.length ? state.settings.speed : GRAB_MS);
}

/** The call is over: `by` has the card, or nobody. */
function done(state, by, { now, dictionary }) {
  const { word, at, from } = state.call;
  state.phase = 'done';
  state.deadline = now + DONE_MS;
  const card = at === null ? null : state.cards[at];
  state.result = { by, at, ghost: at === null, gold: card?.gold ?? false, ms: by ? now - from : null, touched: state.touched };
  if (by) {
    state.won[by].push(card);
    const stats = state.stats[by];
    stats.fastest = Math.min(stats.fastest ?? Infinity, state.result.ms);
  }
  const missed = by || at === null ? state.touched.map((t) => t.by) : present(state);
  for (const id of new Set(missed)) learn(state.study[id], word, dictionary);
}

function touch(state, id, at, tools) {
  if (state.call.at === at) return done(state, id, tools);
  state.out.push(id);
  state.stats[id].wrong += 1;
  const lost = state.won[id].pop();
  if (lost) state.back.push(lost); else state.sit.push(id);
  state.touched = [...state.touched, { by: id, at, lost: Boolean(lost) }];
  if (present(state).every((x) => state.out.includes(x))) done(state, null, tools);
}

function end(state) {
  const best = Math.max(...present(state).map((id) => points(state, id)));
  Object.assign(state, { over: true, phase: 'over', deadline: null, winners: present(state).filter((id) => points(state, id) === best), call: null });
}

export default {
  id: 'karuta',
  name: 'かるた Karuta',
  about: 'Cards on the mat, a word called out sound by sound. Slap the right one before anyone else does.',
  rules: [
    'The cards show words from everyone’s decks. A word is called one sound at a time, and the first to touch its card keeps it. You don’t have to wait for the whole word.',
    'Touch a wrong card and you’re out until the next call, and one of your cards goes back on the mat. If you have none to give, you sit out the next call too.',
    'Some calls are ghosts (空札): the word isn’t on the mat at all. Keep your hands still.',
    'Gold cards count double. Surprises: the wind mixes the cards, and when the lights go out you have to remember where they were.',
    'Click or tap a card, or press the key in its corner. The keys lie on your keyboard the way the cards lie on the mat.',
    'With the Gaijin deck your cards have romaji on them, and with Beginner they have kana. The others have to know how the word is read.',
  ],
  players: [2, 6],
  levels: true,
  settings: [
    { id: 'size', label: 'Cards', options: [[10, '10 (short)'], [15, '15'], [20, '20 (long)']], default: 15 },
    { id: 'speed', label: 'Calling', options: [[1100, 'Slow'], [750, 'Normal'], [450, 'Fast']], default: 750 },
    { id: 'surprises', label: 'Surprises', default: true },
  ],

  start({ players, settings, levels = {}, decks = {}, now, random, dictionary }) {
    const deck = (id) => decks[id] ?? [];
    const level = (id) => (!LEVELS[levels[id]] || (LEVELS[levels[id]].deck && deck(id).length < LEAST_DECK) ? DEFAULT_LEVEL : levels[id]);
    const each = (make) => Object.fromEntries(players.map((id) => [id, make(id)]));
    const lv = each(level);
    const { size } = settings;
    const words = draw(each((id) => pool(lv[id], deck(id), { random, dictionary })), size * 3, dictionary);
    const gold = new Set(shuffle([...Array(size).keys()], random).slice(0, Math.round(size / 6)));
    return {
      settings, size, seats: [...players], gone: [], levels: lv, phase: 'look', n: 0, deadline: now + LOOK_MS, ready: [],
      cards: shuffle(words.slice(0, size).map((word, i) => ({ id: i, word, gold: gold.has(i) })), random), ghosts: words.slice(size), ghosted: false,
      call: null, result: null, surprise: null, touched: [], out: [], sit: [], back: [], won: each(() => []),
      stats: each(() => ({ wrong: 0, fastest: null })), study: each(() => []), over: false, winners: [],
    };
  },

  act(state, id, move, tools) {
    if (!state.seats.includes(id) || state.gone.includes(id)) throw refuse('You’re watching this one. You’re in from the next game.');
    if (move.n !== state.n) return; // someone was faster
    if (move.ready === true) {
      if ((state.phase !== 'look' && state.phase !== 'done') || state.ready.includes(id)) return;
      state.ready.push(id);
      if (present(state).every((x) => state.ready.includes(x))) set(state, tools);
      return;
    }
    if (!Number.isInteger(move.touch) || !(move.touch in state.cards)) throw refuse('Touch a card.');
    if (state.phase !== 'call' || state.out.includes(id) || !state.cards[move.touch]) return;
    touch(state, id, move.touch, tools);
  },

  timeUp(state, tools) {
    if (state.phase === 'look' || state.phase === 'done') return set(state, tools);
    if (state.phase === 'set' || state.call.said < state.call.sounds.length) return say(state, tools.now);
    done(state, null, tools);
  },

  leave(state, id, tools) {
    if (!state.seats.includes(id) || state.gone.includes(id)) return;
    state.gone.push(id);
    if (state.over) return;
    const here = present(state);
    if (here.length < 2) return end(state);
    if ((state.phase === 'look' || state.phase === 'done') && here.every((x) => state.ready.includes(x))) return set(state, tools);
    if (state.phase === 'call' && here.every((x) => state.out.includes(x))) done(state, null, tools);
  },

  /** Test players wait for most of the word, and now and then touch the wrong card. */
  bot(state, id, { random }) {
    if (state.gone.includes(id) || state.over) return null;
    const { n, phase, call } = state;
    if (phase === 'look' || phase === 'done') return state.ready.includes(id) ? null : { ready: true, n };
    if (phase !== 'call' || state.out.includes(id) || call.said < call.sounds.length) return null;
    if ((n + state.seats.indexOf(id)) % 3 === 0) return null; // didn't know that one
    const wrong = random() < (call.at === null ? 0.2 : 0.15);
    if (call.at === null && !wrong) return null;
    return { touch: wrong ? any(state.cards.flatMap((c, i) => (c ? [i] : [])), random) : call.at, n };
  },

  view(state, id) {
    const { phase, call, result } = state;
    const latin = needsRomaji(state.levels[id]);
    const kana = !latin && Boolean(LEVELS[state.levels[id]]?.choose);
    const dark = state.surprise === 'dark' && phase !== 'done';
    const said = call && phase !== 'set' ? call.sounds.slice(0, phase === 'done' ? undefined : call.said).join('') : '';
    const whole = Boolean(call) && (phase === 'done' || (phase === 'call' && call.said === call.sounds.length));
    return {
      phase, n: state.n, size: state.size, seats: state.seats, gone: state.gone, levels: state.levels, ready: state.ready, surprise: state.surprise, dark,
      cards: state.cards.map((card) => card && { id: card.id, ...(dark ? {} : { word: card.word.word, kana: kana ? card.word.kana : null, romaji: latin ? romaji(card.word.kana) : null, gold: card.gold }) }),
      said: latin ? romaji(said) : said, voice: whole ? call.word.kana : null, whole, out: state.out, touched: state.touched,
      won: Object.fromEntries(state.seats.map((x) => [x, { cards: state.won[x].length, points: points(state, x), last: state.won[x].at(-1)?.word.word ?? null }])),
      result: result && { ...result, word: call && { word: call.word.word, kana: call.word.kana, romaji: romaji(call.word.kana), english: call.word.english, note: call.word.note ?? null } },
      limit: { look: LOOK_MS, call: whole ? GRAB_MS : null, done: DONE_MS }[phase] ?? null,
      winners: state.winners, stats: state.stats, study: state.over ? state.study : null,
    };
  },
};
