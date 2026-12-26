// Shiritori: each word starts with the last kana of the one before. Run out of time, or end in ん, and you lose a life.
import { firstKana, isKana, lastKana, normalize, toHiragana } from '../../site/kana.js';
import { problem as refuse } from '../../server/rooms.js';
import { learn } from '../../server/study.js';
import { deckWord } from '../hanko/questions.js';

const STARTS = [...'あいうえおかきくけこさしすせそたちつてとなにのはひふへほまみむもやゆよわ'];

const alive = (state) => state.order.filter((id) => state.lives[id] > 0);
const length = (word) => [...toHiragana(word.reading)].length;

/** Which dictionary word you meant (辛い may be からい or つらい, so any that works counts), or why none will do. */
export function judge(found, { kana, used, settings }) {
  let words = found.filter((w) => isKana(w.reading));
  const keep = (test, why) => {
    words = words.filter(test);
    if (words.length === 0) throw refuse(why);
  };
  keep(() => true, "That isn't in the dictionary.");
  keep((w) => firstKana(w.reading) === kana, `It has to start with ${kana}.`);
  if (settings.nouns) keep((w) => w.noun, 'Only nouns count in this game.');
  if (settings.common) keep((w) => w.common, 'Only common words count in this game.');
  keep((w) => length(w) >= settings.min, `It needs at least ${settings.min} kana.`);
  keep((w) => !used.includes(toHiragana(w.reading)), 'That was already used.');
  return words.find((w) => lastKana(w.reading) !== 'ん') ?? words[0];
}

function nextTurn(state, now) {
  const left = alive(state);
  if (left.length <= 1) {
    state.over = true;
    state.winner = left[0] ?? null;
    state.deadline = null;
    return;
  }
  do state.turn = (state.turn + 1) % state.order.length; while (state.lives[state.order[state.turn]] === 0);
  state.deadline = state.settings.seconds ? now + state.settings.seconds * 1000 : null;
}

function loseLife(state, id, entry, { now, random, dictionary }) {
  state.lives[id] -= 1;
  // Something they could have said, from their own deck if they can
  const fits = (w) => length(w) >= state.settings.min && lastKana(w.reading) !== 'ん' && !state.used.includes(toHiragana(w.reading));
  const deck = state.decks[id] ?? [];
  const own = !deck.length ? [] : dictionary.byIds(deck).filter((w) => isKana(w.reading) && firstKana(w.reading) === state.kana && (w.noun || !state.settings.nouns) && (w.common || !state.settings.common) && fits(w));
  const options = own.length ? own : dictionary.starting(state.kana).filter(fits);
  const example = options[Math.floor(random() * options.length)];
  const { word, reading, meaning } = example ?? {};
  if (example) learn(state.study[id], deckWord(example), dictionary);
  state.chain.push({ by: id, out: state.lives[id] === 0, ...entry, example: word && { word, reading, meaning, deck: own.length > 0 } });
  state.stuck += 1;
  if (state.stuck >= alive(state).length) { // everyone has had a go at this kana
    state.kana = STARTS[Math.floor(random() * STARTS.length)];
    state.stuck = 0;
  }
  nextTurn(state, now);
}

export default {
  id: 'shiritori',
  name: 'Shiritori',
  about: 'Take turns. Each word starts with the last kana of the one before.',
  rules: [
    'Type a word in kana, kanji or romaji. It has to be in the dictionary, and nobody can say it twice.',
    'Your word starts with the last kana of the one before. しゃ passes on や, and コーヒー passes on ひ.',
    'Add your Anki deck at the top of the page and words from it get a star. Lose a life, and you’ll see one from your deck that would have worked. At the end, those are your words to learn.',
    'Run out of time or say a word ending in ん, and you lose a life. The last player with lives left wins.',
  ],
  players: [2, 8],
  settings: [
    { id: 'seconds', label: 'Time for each turn', options: [[10, '10 seconds'], [20, '20 seconds'], [30, '30 seconds'], [60, '1 minute'], [0, 'No limit']], default: 30 },
    { id: 'lives', label: 'Lives', options: [[1, '1'], [2, '2'], [3, '3'], [5, '5']], default: 3 },
    { id: 'min', label: 'Shortest word', options: [[2, '2 kana'], [3, '3 kana'], [4, '4 kana']], default: 2 },
    { id: 'nouns', label: 'Nouns only (the usual rule)', default: true },
    { id: 'common', label: 'Common words only', default: false },
  ],

  start({ players, settings, decks = {}, now, random }) {
    const order = players.map((id) => ({ id, key: random() })).sort((a, b) => a.key - b.key).map((p) => p.id);
    return {
      settings, order, decks, turn: 0, lives: Object.fromEntries(order.map((id) => [id, settings.lives])),
      kana: STARTS[Math.floor(random() * STARTS.length)], used: [], chain: [], stuck: 0, study: Object.fromEntries(order.map((id) => [id, []])),
      deadline: settings.seconds ? now + settings.seconds * 1000 : null, over: false, winner: null,
    };
  },

  act(state, id, move, tools) {
    if (state.order[state.turn] !== id) throw refuse("It isn't your turn.");
    if (move.pass) return loseLife(state, id, { why: 'pass' }, tools);
    const text = String(move.word ?? '').trim().slice(0, 40);
    if (!text) throw refuse('Type a word first.');
    const kana = normalize(text);
    // Kanji as typed; romaji only means something as kana
    const found = [...tools.dictionary.find(text), ...(kana === toHiragana(text) ? [] : tools.dictionary.find(kana))];
    const { id: row, word, reading, meaning } = judge(found, { kana: state.kana, used: state.used, settings: state.settings });
    state.used.push(toHiragana(reading));
    if (lastKana(reading) === 'ん') return loseLife(state, id, { why: 'n', word, reading, meaning }, tools);
    state.chain.push({ by: id, word, reading, meaning, deck: state.decks[id]?.includes(row) ?? false });
    state.kana = lastKana(reading);
    state.stuck = 0;
    nextTurn(state, tools.now);
  },

  timeUp(state, tools) {
    loseLife(state, state.order[state.turn], { why: 'time' }, tools);
  },

  leave(state, id, { now }) {
    if (!state.lives[id]) return;
    state.lives[id] = 0;
    state.chain.push({ by: id, why: 'left', out: true });
    if (state.order[state.turn] === id || alive(state).length <= 1) nextTurn(state, now);
  },

  /** What a test player does now (npm run solo). */
  bot(state, id, { random, dictionary }) {
    if (state.order[state.turn] !== id) return null;
    const words = dictionary.starting(state.kana).filter((w) => isKana(w.reading) && length(w) >= state.settings.min && lastKana(w.reading) !== 'ん' && !state.used.includes(toHiragana(w.reading)));
    return words.length && random() < 0.9 ? { word: words[Math.floor(random() * words.length)].reading } : { pass: true };
  },

  view: (state) => ({
    order: state.order, lives: state.lives, turn: state.over ? null : state.order[state.turn], kana: state.kana, chain: state.chain.slice(-60),
    count: state.chain.filter((e) => e.word && !e.why).length, seconds: state.settings.seconds, winner: state.winner, study: state.over ? state.study : null,
  }),
};
