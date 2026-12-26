import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import game, { sounds } from '../games/karuta/game.js';
import { goodReadings } from '../games/hanko/questions.js';
import { openDictionary } from '../server/dictionary.js';
import { romaji, toHiragana } from '../site/kana.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const random = dice();
const tools = (now = 0) => ({ now, random, dictionary });
const begin = ({ ids = ['a', 'b', 'c'], size = 15, surprises = true, levels = { a: 4, b: 2, c: 1 } } = {}) => game.start({ players: ids, settings: { size, speed: 750, surprises }, levels, decks: {}, ...tools() });
const up = (state, now = 0) => game.timeUp(state, tools(now));
/** Plays on until a call for a card on the mat, or a ghost, has its first sound out. */
function calling(state, ghost = false) {
  for (let i = 0; i < 500 && !state.over; i++) { if (state.phase === 'call' && (state.call.at === null) === ghost) return state; up(state); }
  throw new Error('no such call');
}
const touch = (state, id, at, now = 0) => game.act(state, id, { touch: at, n: state.n }, tools(now));
const wrongFor = (state) => state.cards.findIndex((c, i) => c && i !== state.call.at);

describe('karuta', () => {
  it('calls words in sounds', () => {
    assert.deepEqual([sounds('きゃく'), sounds('がっこう'), sounds('コーヒー'), sounds('ほん')], [['きゃ', 'く'], ['が', 'っこ', 'う'], ['こー', 'ひー'], ['ほ', 'ん']]);
  });

  it('writes every sound in romaji', () => assert.deepEqual([romaji('ウォッチング'), romaji('ファン'), romaji('ウェイトレス')], ['uotchingu', 'fan', 'weitoresu']));

  it('lays out cards from every deck, and no two answer to the same call', () => {
    for (let i = 0; i < 20; i++) {
      const state = begin({ size: 20 });
      assert.equal(state.cards.length, 20);
      const heard = [...state.cards.map((c) => c.word), ...state.ghosts].map((w) => new Set([...goodReadings(w, dictionary), toHiragana(w.kana)]));
      const all = heard.flatMap((set) => [...set]);
      assert.equal(new Set(all).size, all.length);
      assert.deepEqual(new Set(state.cards.map((c) => (c.word.level === 6 ? 'a' : c.word.level === 1 ? 'c' : 'b'))), new Set(['a', 'b', 'c']));
      assert.ok(state.ghosts.length >= 20);
    }
  });

  it('shows each player cards they can read, and the word only as far as it’s been called', () => {
    const state = calling(begin());
    const { word, sounds: parts } = state.call;
    const [a, b, c, watching] = ['a', 'b', 'c', null].map((id) => game.view(state, id));
    const at = state.call.at;
    assert.deepEqual([a.cards[at].kana, a.cards[at].romaji, b.cards[at].kana, c.cards[at].romaji], [null, null, word.kana, romaji(word.kana)]);
    assert.deepEqual([a.said, c.said, a.whole, a.voice], [parts[0], romaji(parts[0]), false, null]);
    for (const view of [a, b, c, watching]) assert.ok(!('call' in view) && !view.result && !JSON.stringify(view).includes(word.english) && !JSON.stringify(view).includes('ghost'));
    while (state.call.said < parts.length) up(state);
    assert.deepEqual([game.view(state, 'a').said, game.view(state, 'a').whole], [parts.join(''), true]);
  });

  it('gives the card to the first to touch it', () => {
    const state = calling(begin({ surprises: false }));
    const { at } = state.call;
    const { n } = state;
    const { gold } = state.cards[at];
    touch(state, 'b', at, 1200);
    game.act(state, 'a', { touch: at, n }, tools(1201)); // too late, and no harm done
    const view = game.view(state, 'a');
    assert.deepEqual([state.phase, view.result.by, view.result.ms, view.won.b.points, view.won.a.points, view.stats.a.wrong], ['done', 'b', 1200, gold ? 2 : 1, 0, 0]);
    assert.ok(view.result.word.english);
    for (const id of ['a', 'b', 'c']) game.act(state, id, { ready: true, n }, tools());
    assert.deepEqual([state.phase, state.cards.filter(Boolean).length, state.study.a], ['set', 14, []]);
  });

  it('makes a wrong touch cost a card, or the next call', () => {
    const state = calling(begin({ surprises: false }));
    touch(state, 'a', state.call.at);
    up(state);
    calling(state);
    const before = state.cards.filter(Boolean).length;
    touch(state, 'a', wrongFor(state));
    touch(state, 'b', wrongFor(state));
    assert.deepEqual([state.won.a.length, state.back.length, state.sit, state.out], [0, 1, ['b'], ['a', 'b']]);
    touch(state, 'a', state.call.at); // out until the next call
    assert.equal(state.phase, 'call');
    touch(state, 'c', state.call.at);
    assert.ok(state.study.a.length === 1 && state.study.c.length === 0);
    up(state);
    assert.deepEqual([state.cards.filter(Boolean).length, state.out], [before, ['b']]); // one taken, one given back
  });

  it('ends a call when nobody is left or time runs out, and the card goes', () => {
    const state = calling(begin({ surprises: false }));
    for (const id of ['a', 'b', 'c']) touch(state, id, wrongFor(state));
    assert.deepEqual([state.phase, state.result.by, state.result.ghost], ['done', null, false]);
    const slow = calling(begin({ surprises: false }));
    while (slow.phase === 'call') up(slow);
    assert.ok(Object.values(slow.study).every((list) => list.length === 1));
    up(slow);
    assert.equal(slow.cards.filter(Boolean).length, 14);
  });

  it('calls ghosts, which take nothing from those who wait', () => {
    for (let i = 0; i < 10; i++) {
      let state = null;
      while (!state) try { state = calling(begin(), true); } catch { /* not every game has one */ }
      const cards = state.cards.filter(Boolean).length;
      assert.ok(state.cards.every((c) => !c || c.word.word !== state.call.word.word));
      touch(state, 'a', wrongFor(state));
      while (state.phase === 'call') up(state);
      assert.deepEqual([state.result.ghost, state.result.by, state.stats.a.wrong, state.stats.b.wrong], [true, null, 1, 0]);
      const learned = state.study.b.some((w) => w.word === state.call.word.word);
      assert.ok(!learned);
      up(state);
      assert.ok(state.over || state.cards.filter(Boolean).length === cards + 0);
    }
  });

  it('hides the cards when the lights go out, and the wind only moves them', () => {
    const seen = new Set();
    for (let i = 0; i < 40 && seen.size < 2; i++) {
      const state = begin();
      let before = null;
      while (!state.over) {
        if (state.phase === 'set' && state.surprise === 'dark') {
          seen.add('dark');
          assert.ok(game.view(state, 'a').cards.every((c) => !c || Object.keys(c).join() === 'id'));
        }
        if (state.phase === 'set' && state.surprise === 'wind') { seen.add('wind'); assert.ok(state.cards.filter(Boolean).every((c) => before.includes(c.id))); }
        before = state.cards.filter(Boolean).map((c) => c.id);
        up(state);
      }
    }
    assert.equal(seen.size, 2);
  });

  it('always ends, whoever plays or leaves', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, 2 + (seed % 5));
      const state = begin({ ids, size: [10, 15, 20][seed % 3], levels: { a: 5, b: 1, c: 3, d: 2, e: 4, f: 1 } });
      for (let i = 0; !state.over; i++) {
        assert.ok(i < 5000, `seed ${seed}`);
        for (const id of [...ids, null]) JSON.stringify(game.view(state, id));
        const id = ids.find((x) => game.bot(state, x, { random: () => 0.5 }) && random() < 0.7);
        const move = id && game.bot(state, id, tools());
        if (move) game.act(state, id, move, tools(i)); else up(state, i);
        if (seed % 4 === 0 && i === 30) game.leave(state, 'a', tools());
      }
      assert.ok(state.winners.length && !state.winners.some((id) => state.gone.includes(id)));
      assert.ok(game.view(state, 'a').study);
    }
    const two = begin({ ids: ['a', 'b'] });
    game.leave(two, 'a', tools());
    assert.deepEqual([two.over, two.winners], [true, ['b']]);
  });

  it('refuses nonsense', () => {
    const state = calling(begin());
    for (const at of [-1, 99, 'x', null]) assert.throws(() => touch(state, 'a', at), /Touch a card/);
    assert.throws(() => touch(state, 'z', 0), /watching/);
  });
});
