import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import game from '../games/parade/game.js';
import { CHARMS, STOPS } from '../games/parade/page/names.js';
import { AREAS } from '../games/parade/yokai.js';
import { openDictionary } from '../server/dictionary.js';
import { isKana, romaji } from '../site/kana.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const random = dice();
const tools = (now = 0) => ({ now, random, dictionary });
const begin = ({ ids = ['a', 'b'], areas = 2, levels = { a: 4, b: 4, c: 1, d: 2 }, decks = {} } = {}) => game.start({ players: ids, settings: { areas, seconds: 45 }, levels, decks, ...tools() });
const vote = (state, i = 0) => { for (const id of state.seats) if (state.phase === 'path' && !state.gone.includes(id)) game.act(state, id, { path: i, n: state.route.length }, tools()); };
/** Into the first fight, with a yokai that does what we say. */
function fight(options, moves = [['brace']]) {
  const state = begin(options);
  vote(state);
  const plan = { kind: moves[0][0], targets: moves[0][0] === 'all' ? [...state.seats] : [], blow: moves[0][0] === 'all' ? 10 : 0, count: 0 };
  Object.assign(state.foe, { moves, move: 0, hp: 100, max: 100, plan });
  return state;
}
/** Plays a card, right or wrong. `type` and `stars` change it first. */
function cast(state, id, ok = true, change = {}) {
  const card = Object.assign(state.hands[id][0], change);
  const answer = card.options.length ? (ok ? card.right : (card.right + 1) % card.options.length) : ok ? card.word.kana : 'ぬぬぬ';
  game.act(state, id, { card: 0, answer, n: state.n }, tools());
  return card;
}
const next = (state) => { for (const id of state.seats) if (state.phase === 'shown') game.act(state, id, { ready: true, n: state.n }, tools()); };

describe('night parade', () => {
  it('deals each player words from their own deck, from common to rare, always with a strike', () => {
    const state = fight({ ids: ['a', 'b', 'c', 'd'] });
    for (const id of state.seats) {
      const hand = state.hands[id];
      assert.deepEqual(hand.map((c) => c.stars).sort(), [1, 2, 3]);
      assert.ok(hand.some((c) => c.type === 'strike') && hand.some((c) => c.type !== 'strike'));
      assert.equal(hand[0].options.length, id === 'c' || id === 'd' ? 4 : 0);
      if (hand[0].options.length === 0) assert.ok(hand.every((c) => !isKana(c.word.word)));
    }
    const ranks = state.piles.a.map((pile) => pile.map((w) => dictionary.often(w.word).rank ?? Infinity));
    assert.ok(Math.max(...ranks[0]) <= Math.min(...ranks[1]) && Math.max(...ranks[1]) <= Math.min(...ranks[2]));
  });

  it('never shows an answer before it’s given, or a friend’s until the round is over', () => {
    const state = fight({ ids: ['a', 'b', 'c'] });
    const text = (id) => JSON.stringify(game.view(state, id));
    const card = state.hands.a[0];
    for (const id of ['a', 'b', 'c', null]) assert.ok(!text(id).includes('"right":') || !JSON.stringify(game.view(state, id).hand).includes('right'));
    assert.ok(!text('a').includes(`"${card.word.kana}"`));
    assert.equal(game.view(state, null).hand.length, 0);
    cast(state, 'a', false);
    assert.equal(game.view(state, 'a').casts.a.solution.kana, card.word.kana);
    assert.equal(game.view(state, 'b').casts.a.solution, null);
    assert.ok(!text('b').includes(`"${card.word.kana}"`));
    assert.equal(game.view(state, 'b').curses[0].word, card.word.word);
    game.timeUp(state, tools());
    assert.equal(game.view(state, 'b').casts.a.solution.kana, card.word.kana);
  });

  it('strikes harder with rarer words, guards and heals', () => {
    const state = fight();
    state.foe.plan = { kind: 'all', targets: ['a', 'b'], blow: 10, count: 0 };
    cast(state, 'a', true, { type: 'strike', stars: 3 });
    assert.equal(state.foe.hp, 92);
    cast(state, 'b', true, { type: 'guard', stars: 2 });
    // Both were right: 4 more. Then 20 is coming, and 7 of it is blocked
    assert.deepEqual([state.foe.hp, state.phase, state.report.blocked, state.hp], [88, 'shown', 7, { a: 27, b: 20 }]);
    next(state);
    state.foe.plan = { kind: 'brace', targets: [], blow: 0, count: 0 };
    cast(state, 'a', true, { type: 'heal', stars: 1 });
    assert.deepEqual(state.hp, { a: 27, b: 24 }); // to whoever needs it most
    cast(state, 'b', true, { type: 'strike', stars: 1 });
    assert.equal(state.foe.hp, 84); // it's braced: 2 for the strike, and 2 together
  });

  it('turns a miss into a curse that hurts until anyone lifts it', () => {
    const state = fight();
    const { word } = cast(state, 'a', false);
    assert.throws(() => game.act(state, 'b', { card: 0, answer: '', n: state.n }, tools()), /first/);
    cast(state, 'b');
    assert.deepEqual([state.curses.length, state.hp], [1, { a: 30, b: 30 }]); // it wakes next round
    next(state);
    const lift = (id, answer) => game.act(state, id, { lift: state.curses[0].id, answer, n: state.n }, tools());
    assert.throws(() => lift('b', word.kana), /own word first/);
    cast(state, 'b');
    lift('b', 'ぬぬぬ');
    assert.throws(() => lift('b', word.kana), /tried that one/);
    cast(state, 'a');
    assert.equal(state.phase, 'fight'); // a hasn't tried it, or said they're done
    game.act(state, 'a', { ready: true, n: state.n }, tools());
    assert.deepEqual([state.phase, state.hp], ['shown', { a: 29, b: 29 }]);
    next(state);
    cast(state, 'a');
    lift('a', word.kana);
    assert.deepEqual([state.curses.length, state.stats.a.lifted], [0, 1]);
    assert.ok([state.study.a, state.study.b].every((list) => list.some((w) => w.word === word.word)));
    assert.equal(game.view(state, 'a').study, null);
  });

  it('lets the fallen lift curses, helps them up after a win, and ends when all are down', () => {
    const state = fight();
    cast(state, 'a', false);
    state.hp.a = 0;
    game.timeUp(state, tools());
    next(state);
    assert.deepEqual([state.hands.a, state.phase], [[], 'fight']);
    game.act(state, 'a', { lift: state.curses[0].id, answer: state.curses[0].word.kana, n: state.n }, tools());
    assert.equal(state.curses.length, 0);
    state.foe.hp = 1;
    state.foe.plan.kind = 'charge';
    cast(state, 'b', true, { type: 'strike' });
    assert.deepEqual([state.phase, state.hp.a], ['spoils', 10]);
    const lost = fight();
    lost.hp = { a: 1, b: 1 };
    lost.foe.plan = { kind: 'all', targets: ['a', 'b'], blow: 5, count: 0 };
    game.timeUp(lost, tools());
    next(lost);
    assert.ok(lost.over && !lost.won && game.view(lost, 'a').study);
  });

  it('goes where most want to, and offers charms that suit each player', () => {
    const state = begin({ ids: ['a', 'b', 'c'] });
    assert.equal(state.paths.length, 2);
    for (const [id, path] of [['a', 1], ['b', 1], ['c', 0]]) game.act(state, id, { path, n: 0 }, tools());
    assert.equal(state.foe.word, state.paths[1].foe.word);
    for (let i = 0; i < 30; i++) {
      state.foe.hp = 0;
      Object.assign(state, { phase: 'fight', charms: { a: [], b: [], c: [] }, stop: i % 2 ? 'elite' : 'fight' });
      state.casts = {};
      state.foe.plan = { kind: 'charge', targets: [], blow: 0, count: 0 };
      state.hands.a = [{ word: { word: '猫', kana: 'ねこ', english: 'cat' }, type: 'strike', stars: 1, options: [], right: null }];
      game.act(state, 'a', { card: 0, answer: 'neko', n: state.n }, tools());
      assert.equal(state.phase, 'spoils');
      assert.ok(Object.values(state.offers).every((list) => list.length === 3 && new Set(list).size === 3));
      assert.ok(!state.offers.c.includes('book')); // it would give a Gaijin player the answer
      assert.equal(Object.values(state.offers).some((list) => list.some((c) => CHARMS[c].rare)), i % 2 === 1);
    }
    assert.throws(() => game.act(state, 'a', { charm: 'nope' }, tools()), /Pick one/);
    game.timeUp(state, tools());
    assert.deepEqual([state.phase, state.charms.a.length], ['path', 1]);
  });

  it('has a shrine and a place to rest', () => {
    const state = begin();
    Object.assign(state, { paths: [{ kind: 'shrine', foe: null }] });
    vote(state);
    cast(state, 'a');
    cast(state, 'b', false);
    assert.deepEqual([state.phase, state.hp, state.curses], ['shown', { a: 30, b: 25 }, []]);
    next(state);
    assert.deepEqual([state.phase, Object.keys(state.offers)], ['spoils', ['a']]);
    game.timeUp(state, tools());
    state.paths = [{ kind: 'rest', foe: null }];
    state.hp = { a: 1, b: 29 };
    vote(state);
    assert.deepEqual([state.phase, state.hp], ['path', { a: 16, b: 30 }]);
  });

  it('carries on when someone leaves, at any point', () => {
    for (let steps = 0; steps < 60; steps += 3) {
      const state = begin({ ids: ['a', 'b', 'c'] });
      for (let i = 0; i < steps && !state.over; i++) {
        const id = state.seats.find((x) => game.bot(state, x, { random: () => 0.5 }));
        if (id) game.act(state, id, game.bot(state, id, tools()), tools()); else game.timeUp(state, tools());
      }
      if (state.over) continue;
      game.leave(state, 'a', tools());
      game.leave(state, 'b', tools());
      for (let i = 0; i < 4000 && !state.over; i++) { const move = game.bot(state, 'c', tools()); if (move) game.act(state, 'c', move, tools()); else game.timeUp(state, tools()); }
      assert.ok(state.over, `after ${steps} steps`);
    }
  });

  it('can be won, alone or together, and lost', () => {
    const run = (ids, skill) => {
      const state = begin({ ids, areas: 1 });
      for (let i = 0; i < 5000 && !state.over; i++) {
        const id = ids.find((x) => game.bot(state, x, { random: () => 0.5 }, 1));
        if (id) game.act(state, id, game.bot(state, id, tools(), skill), tools()); else game.timeUp(state, tools());
      }
      assert.ok(state.over);
      return state.won;
    };
    for (const ids of [['a'], ['a', 'b'], ['a', 'b', 'c', 'd']]) {
      assert.ok([1, 2, 3].some(() => run(ids, 1)), `${ids.length} can win`);
      assert.ok(!run(ids, 0), `${ids.length} can lose`);
    }
  });

  it('names real yokai, and everything has a sign', () => {
    for (const area of AREAS) for (const foe of [...area.foes, area.elite, area.boss]) {
      assert.ok(isKana(foe.kana) && foe.sign.length === 1 && foe.word.includes(foe.sign) && romaji(foe.kana), foe.word);
      const found = dictionary.find(foe.word).filter((w) => w.word === foe.word);
      if (found.length) assert.ok(found.some((w) => w.reading === foe.kana), `${foe.word} ${found.map((w) => w.reading)}`);
    }
    for (const it_ of [...Object.values(CHARMS), ...Object.values(STOPS)]) assert.ok(it_.sign.length === 1 && it_.about.endsWith('.'), it_.name);
  });
});
