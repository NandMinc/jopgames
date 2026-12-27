// アート・イミテーツ・ライフ (Art Imitates Life; oekaki in the code): one player draws a word and the others say it in Japanese.
//
// The word comes from another player's deck, never the drawer's. So the drawer meets a new word, and someone
// is sure to know it. Each round everyone draws once, and everyone's words are used once.
//
// state.phase goes pick → draw → shown → pick … until everyone has drawn in every round.
import { problem as refuse } from '../../server/rooms.js';
import { isKana, normalize, toHiragana } from '../../site/kana.js';
import { DEFAULT_LEVEL, LEAST_DECK, surelyKnown } from '../../site/levels.js';
import { cardLevel, suited } from '../../server/difficulty.js';
import { learn } from '../../server/study.js';
import { LEVELS, WORDS, deckWord, mark, mix, shuffle } from '../hanko/questions.js';

const PICK_MS = 25_000;
const SHOWN_MS = 12_000;
const POOL = 150; // words ready for each player
const CHOICES = 3;
export const PAGE = { width: 800, height: 600, colors: 12, sizes: 3, points: 10_000 };
const MOST_AT_ONCE = 400; // numbers in one piece of a line

const present = (state) => state.seats.filter((id) => !state.gone.includes(id));
const guessers = (state) => present(state).filter((id) => id !== state.drawer);
const lettersOf = (word) => [...word.kana.replace(/[\s・]/g, '')];

function pool(level, deck, { random, dictionary }) {
  const rows = dictionary.byIds(shuffle(suited(level, deck, dictionary), random).slice(0, POOL * 2));
  // Nobody can draw しかし. Things, actions and feelings only, unless that leaves too few to play with
  const good = rows.filter((w) => w.noun || /^to /.test(w.meaning) || /い$/.test(w.word));
  const own = (LEVELS[level].deck && good.length < LEAST_DECK ? rows : good).map(deckWord);
  return mix(WORDS.filter((w) => LEVELS[level].words?.includes(w.level)), own, POOL, random).map(({ word, kana, english, note }) => ({ word, kana, english, note: note ?? null })).filter((w) => w.english && isKana(w.kana));
}

/** Words to choose from: new this game, and not in the drawer's own deck, as long as there are some. */
function offer(state) {
  const words = state.pools[state.owner];
  const known = new Set(state.known[state.drawer]);
  const fresh = words.filter((w) => !state.used.includes(w.word));
  const learn = fresh.filter((w) => !known.has(w.word));
  state.options = (learn.length ? learn : fresh.length ? fresh : words).slice(0, CHOICES);
  state.used.push(...state.options.map((w) => w.word));
}

function nextTurn(state, { now }) {
  const here = present(state);
  Object.assign(state, { word: null, options: [], drawing: [], points: 0, guesses: [], right: [], passed: [], ready: [], open: [], gained: {}, times: [], why: null });
  do state.turn += 1; while (state.turn < state.turns.length && !here.includes(state.turns[state.turn].drawer));
  if (here.length < 2 || state.turn >= state.turns.length) return end(state);
  const { drawer, owner } = state.turns[state.turn];
  state.drawer = drawer;
  // If they've left, the next player along lends a word
  const from = state.seats.indexOf(owner);
  state.owner = [...state.seats.slice(from), ...state.seats.slice(0, from)].find((id) => id !== drawer && here.includes(id));
  state.swapped = false;
  offer(state);
  state.phase = 'pick';
  state.deadline = now + PICK_MS;
}
function end(state) {
  const best = Math.max(...present(state).map((id) => state.scores[id]));
  Object.assign(state, { over: true, phase: 'over', deadline: null, drawer: null, winners: best > 0 ? present(state).filter((id) => state.scores[id] === best) : [] });
}

function pick(state, i, { now }) {
  state.word = state.options[i];
  state.options = [];
  state.phase = 'draw';
  // A kana or two is given away on the way to the end
  const count = lettersOf(state.word).length;
  state.times = (count < 2 ? [1] : count < 4 ? [2 / 3, 1] : [1 / 2, 3 / 4, 1]).map((part) => now + part * state.seconds * 1000);
  state.deadline = state.times[0];
}
function show(state, why, { now, dictionary }) {
  const { word, drawer } = state;
  // Whoever didn't get it learns it, and so does the drawer, unless they have it on a card or it's far too easy for them
  if (why !== 'left') for (const id of guessers(state)) if (!state.right.includes(id)) learn(state.study[id], word, dictionary);
  if (!state.known[drawer].includes(word.word) && !surelyKnown(cardLevel({ word: word.word, ...dictionary.often(word.word) }), state.levels[drawer])) learn(state.study[drawer], word, dictionary);
  Object.assign(state, { phase: 'shown', why, deadline: now + SHOWN_MS, times: [] });
  state.history.push({ ...state.word, turn: state.turn, drawer: state.drawer, owner: state.owner, right: state.right.length });
}
function checkDone(state, tools) {
  if (guessers(state).every((id) => state.right.includes(id) || state.passed.includes(id))) show(state, state.right.length ? 'right' : 'passed', tools);
}
const score = (state, id, points) => { state.scores[id] += points; state.gained[id] = (state.gained[id] ?? 0) + points; };

/** Meanings to compare: "to eat, to dine (politely)" is eat and dine. */
const senses = (english) => english.toLowerCase().replace(/\([^)]*\)/g, '').split(/[;,]/).map((x) => x.trim().replace(/^(to|an?|the) /, '')).filter(Boolean);
/** True if one kana was added, left out or changed. */
function oneOff(a, b) {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1 || short.length < 2) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  return short.slice(short.length === long.length ? i + 1 : i) === long.slice(i + 1);
}

/** A wrong guess that's nearly there. Only the player who made it hears this, or it would give the word away. */
function nearly(word, text, dictionary) {
  const meanings = senses(word.english);
  if (senses(text).some((x) => meanings.includes(x))) return 'That’s what it is! Now say it in Japanese.';
  const kana = normalize(text);
  if (isKana(kana) && oneOff(kana, toHiragana(word.kana))) return 'So close! One kana is off.';
  if (dictionary.find(isKana(kana) ? kana : text).some((w) => w.common && senses(w.meaning.split('; ')[0]).some((x) => meanings.includes(x)))) return 'Right idea! It’s another word for that.';
  return null;
}

const whole = (x, most) => Number.isInteger(x) && x >= 0 && x <= most;

/** Returns the change alone, which is all that's sent to everyone, as a wrong guess does too (see `act` in docs/ADDING-A-GAME.md). */
function draw(state, move) {
  if (move.undo) { state.points -= (state.drawing.pop()?.p.length ?? 0) / 2; return { turn: state.turn, undo: true }; }
  if (move.clear) { state.drawing = []; state.points = 0; return { turn: state.turn, clear: true }; }
  const { line, color, size, more } = move;
  const fine = Array.isArray(line) && line.length >= 2 && line.length <= MOST_AT_ONCE && line.length % 2 === 0 && line.every((x, i) => whole(x, i % 2 ? PAGE.height : PAGE.width));
  if (!fine || (!more && !(whole(color, PAGE.colors - 1) && whole(size, PAGE.sizes - 1)))) throw refuse('That can’t be drawn.');
  if (state.points + line.length / 2 > PAGE.points) throw refuse('The page is full. Undo something, or start over.');
  state.points += line.length / 2;
  if (more && state.drawing.length) { state.drawing.at(-1).p.push(...line); return { turn: state.turn, more: line }; }
  const stroke = { c: more ? 0 : color, s: more ? 0 : size, p: [...line] };
  state.drawing.push(stroke);
  return { turn: state.turn, stroke: { ...stroke, p: line } };
}

// What a test player draws, whatever the word is: a face
const circle = (x, y, r) => Array.from({ length: 25 }, (_, i) => [Math.round(x + r * Math.cos((i * Math.PI) / 12)), Math.round(y + r * Math.sin((i * Math.PI) / 12))]).flat();
const FACE = [{ line: circle(400, 300, 200), color: 0, size: 1 }, { line: circle(330, 250, 18), color: 7, size: 1 }, { line: circle(470, 250, 18), color: 7, size: 1 }, { line: circle(400, 300, 90).slice(2, 26), color: 3, size: 1 }];

export default {
  id: 'oekaki',
  name: 'アート・イミテーツ・ライフ',
  about: 'Draw a word from a friend’s deck while everyone races to say it in Japanese.',
  rules: [
    'Take turns drawing. The word is always from another player’s deck, with any Anki cards they added, so you may learn one, and someone is sure to know it.',
    'The drawer picks one of three words. No writing: no kana, kanji, letters or numbers.',
    'Everyone else types what it is in Japanese, in kana, romaji or kanji. Guess as often as you like.',
    'The first to get it scores 3, the second 2, and anyone after that 1. The drawer scores 2 once someone gets it, and 1 for each player after.',
    'You see how many kana the word has. One or two of them are filled in as time runs down.',
    'Words you didn’t get, and new ones you drew, are your words to learn at the end.',
  ],
  players: [2, 8],
  levels: true,
  settings: [
    { id: 'rounds', label: 'Everyone draws', options: [[1, 'Once'], [2, 'Twice'], [3, '3 times'], [4, '4 times']], default: 2 },
    { id: 'seconds', label: 'Time to draw', options: [[60, '1 minute'], [90, '1½ minutes'], [120, '2 minutes'], [180, '3 minutes']], default: 90 },
  ],

  start({ players, settings, levels = {}, decks = {}, now, random, dictionary }) {
    const deck = (id) => decks[id] ?? [];
    const level = (id) => (!LEVELS[levels[id]] || (LEVELS[levels[id]].deck && deck(id).length < LEAST_DECK) ? DEFAULT_LEVEL : levels[id]);
    const seats = shuffle(players, random);
    const turns = Array.from({ length: settings.rounds }, (_, round) => seats.map((drawer, i) => ({ drawer, owner: seats[(i + 1 + (round % (seats.length - 1))) % seats.length] }))).flat();
    const each = (make) => Object.fromEntries(seats.map((id) => [id, make(id)]));
    const state = {
      seats, turns, turn: -1, gone: [], seconds: settings.seconds, levels: each(level), pools: each((id) => pool(level(id), deck(id), { random, dictionary })),
      known: each((id) => dictionary.byIds(deck(id)).map((w) => w.word)), used: [], study: each(() => []), scores: each(() => 0), history: [], winners: [], deadline: null, over: false,
    };
    nextTurn(state, { now });
    return state;
  },

  act(state, id, move, { now, dictionary }) {
    if (!state.seats.includes(id) || state.gone.includes(id)) throw refuse('You’re watching this one. You’re in from the next game.');
    if (state.phase === 'shown') {
      if (!move.next) return; // a last stroke or guess, sent just as time ran out
      if (!state.ready.includes(id)) state.ready.push(id);
      if (present(state).every((x) => state.ready.includes(x))) nextTurn(state, { now });
      return;
    }
    if (move.next) return;
    if (id === state.drawer) {
      if (state.phase === 'draw') return draw(state, move);
      if (move.swap) {
        if (state.swapped) throw refuse('You’ve already swapped once.');
        state.swapped = true;
        return offer(state);
      }
      if (!whole(move.pick, state.options.length - 1)) throw refuse('Pick a word first.');
      return pick(state, move.pick, { now });
    }
    if (state.phase !== 'draw' || state.right.includes(id)) return;
    if (move.pass) {
      if (!state.passed.includes(id)) state.passed.push(id);
      return checkDone(state, { now, dictionary });
    }
    const text = [...String(move.guess ?? '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 30).join('');
    if (!text) throw refuse('Type a guess first.');
    state.passed = state.passed.filter((x) => x !== id);
    // Level 3 so that kana counts at every level; Hanko marks its beginners on romaji
    if (text === state.word.word || mark({ ...state.word, level: 3 }, text, dictionary)) {
      score(state, id, Math.max(1, 3 - state.right.length));
      score(state, state.drawer, state.right.length ? 1 : 2);
      state.right.push(id);
      return checkDone(state, { now, dictionary });
    }
    const hint = nearly(state.word, text, dictionary);
    if (hint) throw refuse(hint);
    const guess = { id, text };
    state.guesses = [...state.guesses, guess].slice(-30);
    return { turn: state.turn, guess }; // by itself, as a new view would send everyone the whole drawing again
  },

  timeUp(state, { now, random, dictionary }) {
    if (state.phase === 'pick') return pick(state, 0, { now });
    if (state.phase === 'shown') return nextTurn(state, { now });
    state.times.shift();
    if (!state.times.length) return show(state, state.right.length ? 'right' : 'time', { now, dictionary });
    const hidden = lettersOf(state.word).flatMap((_, i) => (state.open.includes(i) ? [] : [i]));
    state.open.push(hidden[Math.floor(random() * hidden.length)]);
    state.deadline = state.times[0];
  },

  leave(state, id, { now, dictionary }) {
    if (!state.seats.includes(id) || state.gone.includes(id)) return;
    state.gone.push(id);
    if (present(state).length < 2) return end(state);
    if (state.phase === 'shown') { if (present(state).every((x) => state.ready.includes(x))) nextTurn(state, { now }); return; }
    if (state.phase === 'draw') { if (id === state.drawer) show(state, 'left', { now, dictionary }); else checkDone(state, { now, dictionary }); return; }
    if (id === state.drawer) nextTurn(state, { now });
  },

  /** What a test player does now (npm run solo): draws a face, or guesses wrong once and gets it after you've drawn four lines. */
  bot(state, id) {
    if (state.gone.includes(id)) return null;
    if (state.phase === 'shown') return state.ready.includes(id) ? null : { next: true };
    if (id === state.drawer) return state.phase === 'pick' ? { pick: 0 } : FACE[state.drawing.length] ?? null;
    if (state.phase !== 'draw' || state.right.includes(id) || !state.drawing.length) return null;
    if (!state.guesses.some((g) => g.id === id)) return { guess: 'わからない' };
    return state.drawing.length >= 4 ? { guess: state.word.kana } : null;
  },

  view(state, id) {
    const { phase, word } = state;
    const knows = word && (phase === 'shown' || id === state.drawer || state.right.includes(id));
    return {
      phase, seats: state.seats, gone: state.gone, levels: state.levels, scores: state.scores, turn: state.turn, turns: state.turns.length, drawer: state.drawer, owner: state.owner,
      options: phase === 'pick' && id === state.drawer ? state.options : null, swapped: state.swapped,
      word: phase !== 'over' && knows ? word : null, letters: phase === 'draw' ? lettersOf(word).map((c, i) => (state.open.includes(i) ? c : null)) : null,
      drawing: phase === 'over' ? [] : state.drawing, guesses: state.guesses, right: state.right, passed: state.passed, ready: state.ready, gained: phase === 'shown' ? state.gained : null, why: state.why,
      // Time after the next kana is filled in, so the clock can show all of it
      more: state.times.length ? state.times.at(-1) - state.times[0] : 0, seconds: { pick: PICK_MS / 1000, draw: state.seconds, shown: SHOWN_MS / 1000 }[phase] ?? 0,
      history: phase === 'over' ? state.history : null, study: phase === 'over' ? state.study : null, winners: state.winners,
    };
  },
};
