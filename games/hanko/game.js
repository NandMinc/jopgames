// Hanko battle: answer a word at your own level to stamp a square. Four in a row wins the round.
//
// state.phase goes pick → ask → shown → pick … → round → pick … until someone has won enough rounds.
// A question is a claim (an empty square), an attack (a rival's stamp), or a defend: once an attack is answered right, the owner
// gets a word too, so it goes ask → shown → ask → shown. Then the square is locked for whoever won.
//
// What keeps it fair (docs/DESIGN.md has the numbers): missing a word earns you "Go again", and whoever won starts the next round
// while someone behind gets a head start stamp.
import { problem as refuse } from '../../server/rooms.js';
import { suited } from '../../server/difficulty.js';
import { romaji } from '../../site/kana.js';
import { DEFAULT_LEVEL, LEAST_DECK, needsRomaji } from '../../site/levels.js';
import { LEVELS, WORDS, alsoRead, harder, makeQuestion, mark, shuffle } from './questions.js';
import { LIST } from './words.js';

const PICK_MS = 45_000;
const RIGHT_MS = 6_000; // how long an answer stays up. LINGER in client.js is the same
const WRONG_MS = 9_000; // longer, to learn the word
const RUSH = 2 / 3; // of the usual time, for a challenge when there are no harder words
const ROUND_MS = 60_000;
const MOST_HEAD_START = 3;

const LINES = new Map();
/** Every way to get `goal` in a row on a board `size` wide. */
export function lines(size, goal) {
  const key = `${size},${goal}`;
  if (LINES.has(key)) return LINES.get(key);
  const all = [];
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) for (const [down, across] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const end = [row + down * (goal - 1), col + across * (goal - 1)];
    if (end.every((x) => x >= 0 && x < size)) all.push(Array.from({ length: goal }, (_, i) => (row + down * i) * size + col + across * i));
  }
  LINES.set(key, all);
  return all;
}

/** A word by its id: one of ours, or one from a player's deck that has come up. */
const wordOf = (state, id) => state.deckWords[id] ?? WORDS[id];
const present = (state) => state.seats.filter((id) => !state.gone.includes(id));
const held = (state, id) => state.own.filter((x) => x === id).length;
/** Everyone else still playing, in turn order from `id` (who may have left). */
function after(state, id) {
  const at = state.seats.indexOf(id);
  return [...state.seats.slice(at + 1), ...state.seats.slice(0, at)].filter((x) => !state.gone.includes(x));
}
const next = (state, id) => after(state, id)[0];
const fewest = (state, ids) => ids.reduce((a, b) => (held(state, b) < held(state, a) ? b : a)); // the first listed wins a tie
const everyone = (state, value) => Object.fromEntries(state.seats.map((id) => [id, value]));

function startRound(state, { now, random }) {
  const { size, seats } = state;
  const themes = Object.keys(LIST);
  const board = [];
  while (board.length < size * size) board.push(...shuffle(themes, random));
  Object.assign(state, {
    round: state.round + 1, themes: shuffle(board.slice(0, size * size), random), own: Array(size * size).fill(null), locked: Array(size * size).fill(false),
    again: everyone(state, false), armed: false, missed: Object.fromEntries(seats.map((id) => [id, []])), ready: [], question: null, won: null,
  });
  // Head start stamps, kept apart so nobody starts with two in a row
  const spots = shuffle([...state.own.keys()], random);
  for (const id of present(state)) for (let i = 0; i < state.head[id]; i++) {
    const near = (a, b) => Math.abs(a % size - b % size) <= 1 && Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1;
    const free = spots.filter((spot) => !state.own[spot]);
    state.own[free.find((spot) => !state.own.some((x, at) => x === id && near(at, spot))) ?? free[0]] = id;
  }
  toPick(state, state.first, now);
}

function toPick(state, id, now) {
  Object.assign(state, { phase: 'pick', turn: id, armed: false, question: null, deadline: state.settings.seconds ? now + PICK_MS : null });
}

/** `from` is who's attacking, when `by` defends. */
function ask(state, { cell, by, kind, from = null }, { now, random, dictionary }) {
  const { own, ...question } = makeQuestion({ theme: state.themes[cell], level: state.levels[by], attack: kind === 'attack', used: state.used, seen: new Set(state.used.map((id) => wordOf(state, id).word)), deck: state.decks[by], random, dictionary });
  if (own) state.deckWords[own.id] = own;
  state.often[question.word] ??= dictionary.often(wordOf(state, question.word).word);
  state.used = [...state.used.filter((id) => id !== question.word), question.word];
  state.asked += 1;
  // Typing takes longer than choosing
  const rush = kind === 'attack' && !harder(state.levels[by]);
  const ms = Math.round(state.settings.seconds * (question.ask === 'type' ? 2 : 1) * (rush ? RUSH : 1)) * 1000;
  state.question = { ...question, n: state.asked, cell, by, kind, from, ms, ok: null, answer: null, late: false };
  state.phase = 'ask';
  state.deadline = ms ? now + ms : null;
}

function take(state, id) {
  const q = state.question;
  q.taker = id;
  state.own[q.cell] = id;
  if (state.armed) state.again[id] = false; // used up only when it works
  if (q.kind !== 'claim') { state.locked[q.cell] = true; state.stats[id].taken += 1; }
}

function result(state, ok, answer, now) {
  const q = state.question;
  Object.assign(q, { ok, answer, shownAt: now });
  state.phase = 'shown';
  state.deadline = now + (ok ? RIGHT_MS : WRONG_MS);
  // Who the square goes to, if it changes hands. An attack that's answered right still has to get past the owner
  q.defender = ok && q.kind === 'attack' ? state.own[q.cell] : null;
  if (q.kind === 'defend' ? !ok : ok && !q.defender) take(state, q.from ?? q.by);
  else if (q.kind !== 'claim' && !q.defender && state.own[q.cell]) state.locked[q.cell] = true; // the owner won
  if (ok) state.stats[q.by].right += 1;
  else {
    q.earned = !state.again[q.by];
    state.again[q.by] = true;
    state.stats[q.by].wrong += 1;
    for (const list of [state.missed[q.by], state.study[q.by]]) if (!list.includes(q.word)) list.push(q.word);
  }
}

/** After an answer has been seen: let the owner defend, end the round, or pass the turn on. */
function carryOn(state, tools) {
  const q = state.question;
  const by = q.from ?? q.by; // whose turn it is
  if (q.defender && !state.gone.includes(q.defender)) return ask(state, { cell: q.cell, by: q.defender, kind: 'defend', from: by }, tools);
  if (q.defender) take(state, by); // they left before they could
  if (q.taker) {
    const line = lines(state.size, state.settings.goal).find((cells) => cells.every((i) => state.own[i] === q.taker));
    if (line) return endRound(state, q.taker, line, tools.now);
  }
  if (state.own.every(Boolean)) {
    const best = present(state).reduce((a, b) => ((held(state, b) - held(state, a) || state.missed[a].length - state.missed[b].length) > 0 ? b : a));
    return endRound(state, best, null, tools.now);
  }
  toPick(state, state.armed && q.taker && !state.gone.includes(by) ? by : next(state, by), tools.now);
}

function endRound(state, id, line, now) {
  state.wins[id] += 1;
  state.won = { by: id, line };
  state.turn = null;
  state.question = null;
  // Going first helps about as much as a head start stamp, so nobody should get both
  state.first = state.settings.headstart ? id : next(state, id);
  if (state.wins[id] >= state.settings.rounds) return end(state, id);
  if (state.settings.headstart) {
    if (state.head[id] > 0) state.head[id] -= 1;
    else {
      const behind = fewest(state, after(state, id));
      state.head[behind] = Math.min(MOST_HEAD_START, state.head[behind] + 1);
    }
  }
  state.phase = 'round';
  state.ready = [];
  state.deadline = now + ROUND_MS;
}

function end(state, id) {
  Object.assign(state, { over: true, winner: id, phase: 'over', deadline: null, turn: null, question: null });
}

const allReady = (state) => present(state).every((id) => state.ready.includes(id));

const learned = (state, id) => {
  const w = wordOf(state, id);
  const also = alsoRead(w);
  return { word: w.word, kana: w.kana, romaji: romaji(w.kana), english: w.english, note: w.note ?? null, often: state.often[id] ?? null, also: also && { kana: also, romaji: romaji(also) } };
};

/** The question as everyone sees it. The answer is only there once it's been given. */
function showQuestion(state) {
  const { n, cell, by, kind, from, defender, taker, earned, ask: how, options, right, ok, answer, late, ms, word } = state.question;
  const w = wordOf(state, word);
  const done = state.phase === 'shown';
  const prompt = how === 'word' ? { english: w.english } : {
    word: w.word,
    kana: how === 'mean' && !needsRomaji(state.levels[by]) ? w.kana : null,
    romaji: how === 'mean' && needsRomaji(state.levels[by]) ? romaji(w.kana) : null,
    english: how === 'type' && LEVELS[state.levels[by]].choose ? w.english : null,
  };
  return {
    n, cell, by, kind, from, rush: kind === 'attack' && !harder(state.levels[by]) && ms > 0, ask: how, theme: w.theme, card: word in state.deckWords, level: state.levels[by], latin: w.level === 1, prompt, options, ms,
    ...(done && { ok, answer, late, right, earned: earned ?? false, defender, again: Boolean(taker) && state.armed, solution: learned(state, word) }),
  };
}

export default {
  id: 'hanko',
  name: 'Hanko battle',
  about: 'Answer words to stamp squares. Four in a row wins, and rivals can challenge yours.',
  rules: [
    'On your turn, pick a square. Its kanji is the theme of the word you’ll get, from your own deck. With the Gaijin and Beginner decks you choose an answer, and with the others you type how it’s read. Get it right and you stamp the square.',
    'Four in a row wins the round. If the board fills up, the most stamps wins, and a tie goes to whoever missed fewer words.',
    'You can challenge a rival’s stamp. You get one word from a harder deck, and type how it’s read (Gaijin still choose). With Kanji Mans, or only your Anki deck, there’s nothing harder, so you get less time instead.',
    'Get it right and the owner has one chance to defend, with a word from their own deck. If they get theirs, the stamp stays. If not, it’s yours. Either way, and also if you miss, that square is locked for the round.',
    'Miss a word and you earn “Go again”. Press it before you pick, and a right answer gives you another turn. You keep it until it works, and can hold one at a time.',
    'Everyone chooses their own deck at the top of the page, and can add Anki cards to it. Only cards at that deck’s level or harder are used. They come up about half the time, sorted into the board’s themes. The winner starts the next round, but winning costs you a head start stamp, or gives one to whoever is behind.',
  ],
  players: [2, 4],
  levels: true,
  settings: [
    { id: 'rounds', label: 'Match', options: [[1, 'One round'], [2, 'First to 2 rounds'], [3, 'First to 3 rounds'], [5, 'First to 5 rounds']], default: 2 },
    { id: 'seconds', label: 'Time to answer', options: [[10, '10 seconds'], [15, '15 seconds'], [25, '25 seconds'], [40, '40 seconds'], [0, 'No limit']], default: 25 },
    { id: 'size', label: 'Board', options: [[5, '5 × 5'], [6, '6 × 6']], default: 5 },
    { id: 'goal', label: 'Stamps in a row to win', options: [[3, '3 (quick)'], [4, '4']], default: 4 },
    { id: 'headstart', label: 'Head start stamps for whoever is behind', default: true },
  ],

  start({ players, settings, levels = {}, decks = {}, now, random, dictionary }) {
    const all = (make) => Object.fromEntries(players.map((id) => [id, make()]));
    const deck = (id) => decks[id] ?? [];
    const level = (id) => (!LEVELS[levels[id]] || (LEVELS[levels[id]].deck && deck(id).length < LEAST_DECK) ? DEFAULT_LEVEL : levels[id]);
    const state = {
      settings, size: settings.size, seats: [...players], gone: [], phase: 'pick', ready: [], levels: Object.fromEntries(players.map((id) => [id, level(id)])), decks: Object.fromEntries(players.map((id) => [id, suited(level(id), deck(id), dictionary)])), deckWords: {}, often: {}, wins: all(() => 0), head: all(() => 0),
      stats: all(() => ({ right: 0, wrong: 0, taken: 0 })), study: all(() => []), missed: all(() => []), again: all(() => false), armed: false,
      first: players[Math.floor(random() * players.length)], turn: null, round: 0, themes: [], own: [], locked: [], used: [], asked: 0, question: null, won: null,
      deadline: null, over: false, winner: null,
    };
    startRound(state, { now, random });
    return state;
  },

  act(state, id, move, tools) {
    if (!state.seats.includes(id) || state.gone.includes(id)) throw refuse('You’re watching this one. You’re in from the next game.');
    const q = state.question;

    if ('ready' in move) {
      if (state.phase !== 'round') return; // the round began as they pressed it
      state.ready = [...state.ready.filter((x) => x !== id), ...(move.ready === true ? [id] : [])];
      if (allReady(state)) startRound(state, tools);
      return;
    }
    if ('next' in move) { // only for the question it was pressed on, so a double click can't skip the next one
      if (state.phase !== 'shown' || q.n !== move.next) return;
      if (q.by !== id) throw refuse('Whoever answered presses that.');
      carryOn(state, tools);
      // The others can still read the answer for a while, so whoever is next doesn't lose that time
      if (state.deadline && (state.phase === 'pick' || state.phase === 'ask')) state.deadline += Math.max(0, RIGHT_MS - (tools.now - q.shownAt));
      return;
    }
    if ('answer' in move) {
      if (state.phase !== 'ask' || q.n !== move.n) throw refuse('That question is over.');
      if (q.by !== id) throw refuse('It isn’t your question.');
      if (q.ask !== 'type') {
        if (!Number.isInteger(move.answer) || !q.options[move.answer]) throw refuse('Choose one of the answers.');
        return result(state, move.answer === q.right, move.answer, tools.now);
      }
      const text = String(move.answer ?? '').trim().slice(0, 40);
      if (!text) throw refuse('Type the reading first.');
      const word = wordOf(state, q.word);
      const ok = mark(word, text, tools.dictionary);
      if (ok === null) throw refuse(word.level === 1 ? 'Type it in romaji.' : 'Type how it’s read, in kana or romaji.');
      return result(state, ok, text, tools.now);
    }

    if (state.phase !== 'pick' || state.turn !== id) throw refuse('It isn’t your turn.');
    if ('arm' in move) {
      if (!state.again[id]) throw refuse('You don’t have “Go again”. Missing a word earns it.');
      state.armed = move.arm === true;
      return;
    }
    const cell = move.pick;
    if (!Number.isInteger(cell) || !(cell in state.own)) throw refuse('Pick a square.');
    if (state.own[cell] === id) throw refuse('That one is already yours.');
    if (state.locked[cell]) throw refuse('That square is locked for this round.');
    ask(state, { cell, by: id, kind: state.own[cell] ? 'attack' : 'claim' }, tools);
  },

  timeUp(state, tools) {
    if (state.phase === 'round') return startRound(state, tools);
    if (state.phase === 'pick') return toPick(state, next(state, state.turn), tools.now);
    if (state.phase === 'shown') return carryOn(state, tools);
    state.question.late = true;
    result(state, false, null, tools.now);
  },

  leave(state, id, tools) {
    if (!state.seats.includes(id) || state.gone.includes(id)) return;
    state.gone.push(id);
    const left = present(state);
    if (left.length <= 1) return end(state, left[0] ?? null);
    // Their squares open up again
    state.own.forEach((x, i) => { if (x === id) { state.own[i] = null; state.locked[i] = false; } });
    if (state.first === id) state.first = next(state, id);
    if (state.phase === 'round') { if (allReady(state)) startRound(state, tools); return; }
    if (state.phase === 'pick') { if (state.turn === id) toPick(state, next(state, id), tools.now); return; }
    const q = state.question;
    if (state.turn === id) return toPick(state, next(state, id), tools.now);
    // A defender who leaves loses the square
    if (q.by === id) {
      if (state.phase === 'ask') take(state, q.from);
      carryOn(state, tools);
    }
  },

  /** What a test player does now (npm run solo). */
  bot(state, id, { random }) {
    const any = (list) => list[Math.floor(random() * list.length)];
    if (state.phase === 'round') return state.ready.includes(id) ? null : { ready: true };
    if (state.phase === 'pick' && state.turn === id) {
      if (state.again[id] && !state.armed) return { arm: true };
      const open = [...state.own.keys()].filter((i) => !state.own[i]);
      const rivals = [...state.own.keys()].filter((i) => state.own[i] && state.own[i] !== id && !state.locked[i]);
      return { pick: any(rivals.length && random() < 0.25 ? rivals : open) };
    }
    const q = state.question;
    if (state.phase !== 'ask' || q.by !== id) return null; // answers stay up for their usual time, so you can read them
    const right = random() < (q.kind === 'attack' ? 0.55 : 0.7);
    return { n: q.n, answer: q.ask === 'type' ? (right ? romaji(wordOf(state, q.word).kana) : 'nu') : right ? q.right : (q.right + 1) % q.options.length };
  },

  view: (state) => ({
    phase: state.phase, size: state.size, goal: state.settings.goal, rounds: state.settings.rounds, round: state.round, themes: state.themes, own: state.own, locked: state.locked,
    seats: state.seats, gone: state.gone, levels: state.levels, ready: state.ready, wins: state.wins, head: state.head, again: state.again, armed: state.armed,
    turn: state.turn, question: state.question && showQuestion(state), won: state.won, winner: state.winner, stats: state.stats,
    study: state.over || state.phase === 'round' ? Object.fromEntries(state.seats.map((id) => [id, (state.over ? state.study : state.missed)[id].map((word) => learned(state, word))])) : null,
    limit: { pick: PICK_MS, round: ROUND_MS }[state.phase] ?? null,
  }),
};
