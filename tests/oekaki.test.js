import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import game, { PAGE } from '../games/oekaki/game.js';
import { WORDS } from '../games/hanko/questions.js';
import { openDictionary } from '../server/dictionary.js';
import { makeRooms } from '../server/rooms.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const tools = (now = 0, seed = 7) => ({ now, random: dice(seed), dictionary });
const DECK = [...'あいうえおかきくけこさしすせそ'].flatMap((k) => dictionary.starting(k).slice(0, 40)).map((w) => w.id);
const begin = ({ ids = ['a', 'b', 'c'], rounds = 1, seconds = 60, seed = 7, levels = {}, decks = {} } = {}) => game.start({ players: ids, settings: { rounds, seconds }, levels, decks, ...tools(0, seed) });
const others = (state) => state.seats.filter((id) => id !== state.drawer);
const LINE = { line: [10, 10, 20, 20], color: 3, size: 1 };
/** Into the drawing, with a word of our choosing. */
function drawing(word, more) {
  const state = begin(more);
  if (word) state.options[0] = { note: null, ...word };
  game.act(state, state.drawer, { pick: 0 }, tools());
  return state;
}
const SAKANA = { word: '魚', kana: 'さかな', english: 'fish' };

describe('oekaki', () => {
  it('gives everyone each round one turn to draw, and one with their words, never at once', () => {
    for (const count of [2, 3, 5, 8]) for (const rounds of [1, 2, 4]) {
      const ids = [...'abcdefgh'].slice(0, count);
      const { turns } = begin({ ids, rounds });
      assert.equal(turns.length, count * rounds);
      for (let r = 0; r < rounds; r++) {
        const round = turns.slice(r * count, (r + 1) * count);
        assert.deepEqual([round.map((t) => t.drawer).sort(), round.map((t) => t.owner).sort()], [ids, ids]);
        assert.ok(round.every((t) => t.drawer !== t.owner));
      }
    }
  });

  it('offers words the owner knows and the drawer’s deck doesn’t have', () => {
    const mine = DECK.slice(0, 200);
    const text = (ids) => new Set(dictionary.byIds(ids).map((w) => w.word));
    for (let seed = 1; seed < 8; seed++) {
      const state = begin({ ids: ['a', 'b'], rounds: 4, seed: seed * 991, levels: { a: 6, b: 6 }, decks: { a: mine, b: DECK } });
      const seen = [];
      while (!state.over) {
        if (state.phase === 'pick') {
          assert.equal(state.options.length, 3);
          for (const w of state.options) {
            assert.ok(text(state.owner === 'a' ? mine : DECK).has(w.word), w.word);
            if (state.drawer === 'a') assert.ok(!text(mine).has(w.word), `${w.word} is in their own deck`);
            seen.push(w.word);
          }
        }
        game.timeUp(state, tools());
      }
      assert.equal(new Set(seen).size, seen.length);
    }
    const state = begin({ ids: ['a', 'b'], levels: { a: 2, b: 5 } });
    const level = { a: [2, 3], b: [7] }[state.owner];
    assert.ok(state.options.every((o) => level.includes(WORDS.find((w) => w.word === o.word).level)));
  });

  it('mixes someone’s cards into their preset', () => {
    const cards = new Set(dictionary.byIds(DECK).map((w) => w.word));
    const [pool] = Object.values(begin({ levels: { a: 3 }, decks: { a: DECK } }).pools).filter((words) => words.some((w) => cards.has(w.word) && !WORDS.some((x) => x.word === w.word)));
    const own = pool.filter((w) => cards.has(w.word)).length;
    assert.ok(own >= 60 && pool.length - own >= 40, `${own} of ${pool.length}`);
    assert.equal(new Set(pool.map((w) => w.word)).size, pool.length);
  });

  it('scores 3, 2, 1, and the drawer for each', () => {
    const state = drawing(SAKANA, { ids: ['a', 'b', 'c', 'd', 'e'] });
    const { drawer } = state;
    const four = others(state);
    ['さかな', 'sakana', '魚', 'サカナ'].forEach((guess, i) => { assert.equal(state.phase, 'draw'); game.act(state, four[i], { guess }, tools()); });
    assert.equal(state.phase, 'shown');
    assert.deepEqual([...four, drawer].map((id) => state.scores[id]), [3, 2, 1, 1, 5]);
    for (const id of state.seats) game.act(state, id, { next: true }, tools());
    assert.deepEqual([state.phase, state.turn], ['pick', 1]);
  });

  it('tells only the guesser when they’re nearly there', () => {
    const state = drawing(SAKANA);
    const [a, b] = others(state);
    const say = (guess) => () => game.act(state, a, { guess }, tools());
    assert.throws(say('fish'), /in Japanese/);
    assert.throws(say('A fish'), /in Japanese/);
    assert.throws(say('さかに'), /One kana/);
    assert.throws(say('さな'), /One kana/);
    assert.throws(say(' '), /Type a guess/);
    assert.equal(game.view(state, b).guesses.length, 0);
    say('いぬ')();
    assert.deepEqual(game.view(state, b).guesses, [{ id: a, text: 'いぬ' }]);
    const car = drawing({ word: '自動車', kana: 'じどうしゃ', english: 'car, automobile' });
    assert.throws(() => game.act(car, others(car)[0], { guess: 'くるま' }, tools()), /another word/);
  });

  it('shows the word to nobody else until it’s over', () => {
    const state = begin();
    const { drawer } = state;
    const [a, b] = others(state);
    assert.equal(game.view(state, drawer).options.length, 3);
    for (const id of [a, b, null]) assert.deepEqual([game.view(state, id).options, game.view(state, id).letters], [null, null]);
    state.options[0] = { ...SAKANA, note: null };
    game.act(state, drawer, { pick: 0 }, tools());
    const hidden = (id) => !/魚|さかな|fish/.test(JSON.stringify(game.view(state, id)));
    assert.ok(hidden(a) && hidden(b) && hidden(null) && !hidden(drawer));
    assert.deepEqual(game.view(state, a).letters, [null, null, null]);
    game.act(state, a, { guess: 'sakana' }, tools());
    assert.ok(!hidden(a) && hidden(b) && hidden(null));
    assert.deepEqual([state.deadline, game.view(state, b).more], [40_000, 20_000]);
    game.timeUp(state, tools(40_000));
    assert.equal(game.view(state, b).letters.filter(Boolean).length, 1);
    assert.ok(hidden(b));
    game.timeUp(state, tools(60_000));
    assert.ok(!hidden(b) && !hidden(null));
  });

  it('ends with the words each player didn’t get, and new ones they drew', () => {
    const state = drawing(SAKANA, { levels: { a: 5, b: 5, c: 5 } });
    const { drawer } = state;
    const [a, b] = others(state);
    game.act(state, a, { guess: 'sakana' }, tools());
    game.act(state, b, { pass: true }, tools());
    assert.deepEqual([a, b, drawer].map((id) => state.study[id].map((w) => w.word)), [[], ['魚'], []]); // far too easy for whoever drew it
    assert.equal(game.view(state, a).study, null);
    game.timeUp(state, tools());
    state.options[0] = { word: '檸檬', kana: 'れもん', english: 'lemon', note: null };
    const second = state.drawer;
    game.act(state, second, { pick: 0 }, tools());
    game.leave(state, second, tools()); // nobody had a fair go at it
    assert.deepEqual([others(state).some((id) => state.study[id].some((w) => w.word === '檸檬')), state.study[second].some((w) => w.word === '檸檬')], [false, true]);
    game.leave(state, others(state).find((id) => !state.gone.includes(id)), tools());
    assert.ok(state.over && game.view(state, null).study[b].some((w) => w.word === '魚' && w.often.rank));
  });

  it('draws, and refuses what isn’t a drawing', () => {
    const state = drawing();
    const { drawer } = state;
    const go = (move) => game.act(state, drawer, move, tools());
    assert.deepEqual(go(LINE), { turn: 0, stroke: { c: 3, s: 1, p: [10, 10, 20, 20] } });
    assert.deepEqual(go({ line: [30, 30], more: true }), { turn: 0, more: [30, 30] });
    go(LINE);
    assert.deepEqual(go({ undo: true }), { turn: 0, undo: true });
    assert.deepEqual([state.drawing, state.points], [[{ c: 3, s: 1, p: [10, 10, 20, 20, 30, 30] }], 3]);
    for (const bad of [{}, { line: 'x' }, { line: [] }, { line: [1] }, { ...LINE, line: [1, 601] }, { ...LINE, line: [1.5, 2] }, { ...LINE, line: [-1, 2] }, { ...LINE, line: ['1', 2] }, { ...LINE, color: 12 }, { ...LINE, size: '1' }, { ...LINE, line: Array(402).fill(1) }]) assert.throws(() => go(bad), /can’t be drawn/, JSON.stringify(bad));
    assert.throws(() => { for (let i = 0; i < PAGE.points; i++) go({ line: Array(400).fill(1), more: true }); }, /full/);
    go({ clear: true });
    assert.deepEqual([state.drawing, state.points], [[], 0]);
    assert.throws(() => game.act(state, others(state)[0], LINE, tools()), /guess/); // only the drawer draws
    assert.equal(state.drawing.length, 0);
  });

  it('goes on when people give up, leave, or run out of time', () => {
    const state = drawing(null, { ids: ['a', 'b', 'c', 'd'] });
    const [a, b, c] = others(state);
    game.act(state, a, { pass: true }, tools());
    game.act(state, b, { pass: true }, tools());
    assert.equal(state.phase, 'draw');
    game.leave(state, c, tools());
    assert.deepEqual([state.phase, state.why], ['shown', 'passed']);
    game.timeUp(state, tools());
    const { drawer } = state;
    assert.equal(state.phase, 'pick');
    game.leave(state, drawer, tools());
    assert.ok(state.phase === 'pick' && state.drawer !== drawer && state.owner !== state.drawer && !state.gone.includes(state.owner));
    game.leave(state, state.drawer, tools());
    assert.ok(state.over && game.view(state, a).history.length === 1);
    assert.throws(() => game.act(begin(), 'z', { guess: 'x' }, tools()), /watching/);
  });

  it('sends a pen stroke by itself, and the whole drawing to someone who joins', () => {
    const rooms = makeRooms({ games: new Map([[game.id, game]]), tools: { dictionary } });
    const pages = { ann: [], ben: [], cat: [] };
    const listen = (code, who) => rooms.listen(code, who, { send: (s) => pages[who].push(structuredClone(s)), end() {} });
    const { code } = rooms.create('ann', { game: 'oekaki', name: 'Ann' });
    rooms.join(code, 'ben', { name: 'Ben' });
    listen(code, 'ann');
    listen(code, 'ben');
    rooms.start(code, 'ann');
    const now = pages.ann.at(-1);
    const drawer = now.view.drawer === now.you ? 'ann' : 'ben';
    rooms.act(code, drawer, { pick: 0 });
    rooms.act(code, drawer, LINE);
    assert.deepEqual(pages.ann.at(-1), { piece: { turn: 0, stroke: { c: 3, s: 1, p: LINE.line } } });
    listen(code, 'cat');
    assert.equal(pages.cat.at(-1).view.drawing.length, 1);
    rooms.stop();
  });

  it('sends a wrong guess by itself too, and takes back giving up', () => {
    const state = drawing(SAKANA);
    const [a, b] = others(state);
    game.act(state, state.drawer, LINE, tools());
    game.act(state, a, { pass: true }, tools());
    const before = game.view(state, b);
    const change = game.act(state, a, { guess: ' いぬ ' }, tools());
    assert.deepEqual(change, { turn: 0, guess: { id: a, text: 'いぬ' } });
    // What the page does with it (client.js) has to come to the same as a whole new view
    const after = game.view(state, b);
    assert.deepEqual({ ...before, guesses: [...before.guesses, change.guess], passed: before.passed.filter((id) => id !== change.guess.id) }, after);
    // A right one, a nearly right one and giving up still work as before
    assert.throws(() => game.act(state, a, { guess: 'fish' }, tools()), /in Japanese/);
    assert.equal(game.act(state, b, { pass: true }, tools()), undefined);
    assert.equal(game.act(state, a, { guess: 'さかな' }, tools()), undefined);
    assert.equal(state.phase, 'shown');
  });
});
