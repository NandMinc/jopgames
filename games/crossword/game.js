// Crossword: everyone fills in one grid together. Each player's preset deck and Anki cards supply an equal share of the words.
// A clue is a definition, or a word in kanji to read. Nobody wins. It ends when the grid is full, or when everyone agrees to see the answers.
import { problem as refuse } from '../../server/rooms.js';
import { isKana, normalize, romaji } from '../../site/kana.js';
import { DEFAULT_LEVEL, LEAST_DECK, needsRomaji, surelyKnown } from '../../site/levels.js';
import { cardLevel, suited } from '../../server/difficulty.js';
import { learn } from '../../server/study.js';
import { LEVELS, WORDS, deckWord, goodReadings, mix, shuffle } from '../hanko/questions.js';
import { layOut, squares } from './grid.js';

const WIDEST = { 10: 9, 16: 11, 24: 13 };
const POOL = 90; // words to choose from for each player

function pool(level, deck, { random, dictionary }) {
  const words = mix(WORDS.filter((w) => LEVELS[level].words?.includes(w.level)), dictionary.byIds(shuffle(suited(level, deck, dictionary), random).slice(0, POOL)).map(deckWord), POOL, random);
  return words.map(({ word, kana, english, note }) => ({ word, kana, english, note: note ?? null, letters: squares(kana) }))
    .map((w) => ({ ...w, readable: !needsRomaji(level) && /\p{Script=Han}/u.test(w.word) && [3, 4].includes(w.letters.length) }))
    .filter((w) => w.english && isKana(w.kana) && w.letters.length >= 2 && w.letters.length <= 8);
}

/** Which words are clued by their kanji: up to half of each player's, and only readings of 3 or 4 kana (`readable`). */
function toRead(words, random) {
  const share = {};
  const picked = new Set();
  for (const w of shuffle(words.filter((x) => x.readable), random)) {
    share[w.owner] = (share[w.owner] ?? 0) + 1;
    if (share[w.owner] <= Math.round(words.filter((x) => x.owner === w.owner).length / 2)) picked.add(w);
  }
  return picked;
}

const present = (state) => state.seats.filter((id) => !state.gone.includes(id));

const PLAIN = { ぢ: 'じ', づ: 'ず', を: 'お' };
/** True if a typed answer is right. The long mark ー also takes the vowel it stands for, as in koohii. */
function fits(clue, text, dictionary) {
  if (text === clue.word && !clue.read && !clue.hint) return true; // typed in kanji, without being shown them
  const kana = normalize(text);
  if (!isKana(kana)) throw refuse('Type it in kana or romaji.');
  const typed = squares(kana);
  if (typed.length !== clue.letters.length) throw refuse(`That’s ${typed.length} ${typed.length === 1 ? 'square' : 'squares'}. This one has ${clue.letters.length}.`);
  const right = clue.letters.every((letter, i) => {
    if (typed[i] === letter || (PLAIN[typed[i]] ?? typed[i]) === (PLAIN[letter] ?? letter)) return true;
    if (letter !== 'ー' || !i) return false;
    const vowel = romaji(clue.letters[i - 1]).at(-1);
    return romaji(typed[i]) === vowel || (vowel === 'o' && typed[i] === 'う') || (vowel === 'e' && typed[i] === 'い');
  });
  if (!right && goodReadings(clue, dictionary).has(kana)) throw refuse('That’s a real reading of it, but not the one that fits here.');
  return right;
}

function fill(state, cells, by, now) {
  for (const [cell, letter] of cells) state.shown[cell] = letter;
  // Filling one word can finish others that cross it
  for (const clue of state.clues) if (!clue.done && clue.cells.every((cell) => state.shown[cell])) { clue.done = true; clue.by = by; }
  if (state.clues.every((clue) => clue.done)) end(state, now);
}
/** Someone needed help with a clue, so it's one of their words to learn. */
const missed = (clue, id) => { if (!clue.missed.includes(id)) clue.missed.push(id); };
/** Everyone's words to learn: what they got wrong or asked about, and what nobody got, unless it's far too easy for them. */
function study(state, dictionary) {
  const lists = Object.fromEntries(state.seats.map((id) => [id, []]));
  for (const clue of state.clues) {
    const card = clue.done ? null : cardLevel({ word: clue.word, ...dictionary.often(clue.word) });
    for (const id of state.seats) if (clue.missed.includes(id) || (card && !surelyKnown(card, state.levels[id]))) learn(lists[id], clue, dictionary);
  }
  return lists;
}
function end(state, now) {
  state.over = true;
  state.took = now - state.began;
  state.looking = {};
}
function checkVotes(state, now) {
  if (state.votes.length && present(state).every((id) => state.votes.includes(id))) { state.shownAll = true; end(state, now); }
}

export default {
  id: 'crossword',
  name: 'Crossword',
  about: 'Fill in one crossword together. Half the words are from your deck, half from your friend’s.',
  rules: [
    'Everyone works on the same grid, and nobody wins or loses. Anyone can answer any clue.',
    'The words are shared out evenly: each player’s deck, with any Anki cards they added, supplies the same number. Colors show whose word is whose.',
    'Pick a clue or a square and type how the word is read, in kana or romaji. Each square is one kana.',
    'Small kana take a square of their own and are written big, so きょう is き, よ, う. ー gets a square too.',
    'Some clues are definitions. Others are a word in kanji, and you work out how it’s read.',
    'Stuck? Ask for the other half of a clue (its kanji, or its meaning), or uncover one square. If everyone asks to see the answers, the crossword ends.',
    'Words you got wrong or asked about are your words to learn at the end.',
  ],
  players: [2, 4],
  levels: true,
  settings: [
    { id: 'size', label: 'Crossword', options: [[10, 'Small'], [16, 'Medium'], [24, 'Large']], default: 16 },
  ],

  start({ players, settings, levels = {}, decks = {}, now, random, dictionary }) {
    const deck = (id) => decks[id] ?? [];
    const level = (id) => (!LEVELS[levels[id]] || (LEVELS[levels[id]].deck && deck(id).length < LEAST_DECK) ? DEFAULT_LEVEL : levels[id]);
    const seats = [...players];
    const total = Math.ceil(settings.size / seats.length) * seats.length;
    const { width, height, words } = layOut(seats.map((id) => pool(level(id), deck(id), { random, dictionary })), total, WIDEST[settings.size], random);
    const read = toRead(words, random);
    return {
      seats, gone: [], levels: Object.fromEntries(seats.map((id) => [id, level(id)])), width, height, shown: Array(width * height).fill(null),
      clues: words.map((w) => ({ ...w, owner: seats[w.owner], done: false, by: null, missed: [], read: read.has(w), hint: false })),
      looking: {}, votes: [], hints: 0, began: now, took: null, shownAll: false, deadline: null, over: false, winner: null,
    };
  },

  act(state, id, move, tools) {
    try { this.play(state, id, move, tools); } finally { if (state.over) state.study ??= study(state, tools.dictionary); }
  },

  play(state, id, move, { now, dictionary }) {
    if (!state.seats.includes(id) || state.gone.includes(id)) throw refuse('You’re watching this one. You’re in from the next game.');
    if (typeof move.end === 'boolean') {
      state.votes = [...state.votes.filter((x) => x !== id), ...(move.end ? [id] : [])];
      return checkVotes(state, now);
    }
    const clue = Number.isInteger(move.clue) ? state.clues[move.clue] : null;
    if (!clue) throw refuse('Pick a clue first.');
    if (move.look) { state.looking[id] = move.clue; return; }
    if (clue.done) return; // someone got there first
    if (move.hint === 'more') {
      if (clue.hint) return;
      if (clue.word === clue.kana) throw refuse('This word isn’t written in kanji.');
      clue.hint = true;
      missed(clue, id);
      state.hints += 1;
      return;
    }
    if (move.hint === 'square') {
      const i = clue.cells.findIndex((cell) => !state.shown[cell]);
      state.hints += 1;
      missed(clue, id);
      return fill(state, [[clue.cells[i], clue.letters[i]]], id, now);
    }
    const text = String(move.answer ?? '').trim().slice(0, 40);
    if (!text) throw refuse('Type the word first.');
    if (!fits(clue, text, dictionary)) { missed(clue, id); throw refuse('Not quite. Have another go.'); }
    fill(state, clue.cells.map((cell, i) => [cell, clue.letters[i]]), id, now);
  },

  timeUp() {},

  leave(state, id, { now, dictionary }) {
    if (state.gone.includes(id)) return;
    state.gone.push(id);
    delete state.looking[id];
    state.votes = state.votes.filter((x) => x !== id);
    if (present(state).length) checkVotes(state, now);
    if (state.over) state.study ??= study(state, dictionary);
  },

  /** What a test player does now (npm run solo): keeps level with everyone else, so you get to do your half. */
  bot(state, id, { random }) {
    if (state.votes.length) return state.votes.includes(id) ? null : { end: true };
    const got = (who) => state.clues.filter((c) => c.by === who).length;
    if (present(state).some((other) => got(other) < got(id))) return null;
    const open = state.clues.flatMap((clue, i) => (clue.done ? [] : [i]));
    const clue = open[Math.floor(random() * open.length)];
    return { clue, answer: state.clues[clue].kana };
  },

  view: (state) => ({
    seats: state.seats, gone: state.gone, levels: state.levels, width: state.width, height: state.height, looking: state.looking, votes: state.votes, hints: state.hints, took: state.took, shownAll: state.shownAll, study: state.study ?? null,
    shown: state.shownAll ? state.shown.map((_, cell) => { const clue = state.clues.find((c) => c.cells.includes(cell)); return clue ? clue.letters[clue.cells.indexOf(cell)] : null; }) : state.shown,
    clues: state.clues.map((c) => {
      const open = c.done || state.shownAll;
      return { n: c.n, across: c.across, cells: c.cells, owner: c.owner, read: c.read, english: open || c.hint || !c.read ? c.english : null, done: c.done, by: c.by, kanji: c.word !== c.kana, word: open || c.hint || c.read ? c.word : null, kana: open ? c.kana : null, note: open ? c.note : null };
    }),
  }),
};
