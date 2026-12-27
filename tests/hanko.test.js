import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openDictionary } from '../server/dictionary.js';
import { romaji, toHiragana } from '../site/kana.js';
import game, { lines } from '../games/hanko/game.js';
import { linger } from '../games/hanko/page/linger.js';
import { LEVELS, WORDS, alsoRead, harder, makeQuestion, mark, wrongMeanings } from '../games/hanko/questions.js';
import { ALSO } from '../games/hanko/words.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());
const word = (text) => WORDS.find((w) => w.word === text);

/** The same "random" numbers every run. */
function dice(seed = 1) {
  let x = seed;
  return () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
}

describe('hanko words', () => {
  it('are all in JMdict with that reading, and never listed twice', () => {
    assert.equal(new Set(WORDS.map((w) => w.word)).size, WORDS.length);
    for (const w of WORDS) {
      assert.ok(w.english, w.word);
      assert.ok(dictionary.find(w.word).some((x) => toHiragana(x.reading) === toHiragana(w.kana)), `${w.word} ${w.kana}`);
      assert.match(romaji(w.kana), /^[a-z']+$/, w.word);
    }
    for (const text of Object.keys(ALSO)) assert.ok(word(text), text);
  });
  it('have enough for each theme and level', () => {
    for (const theme of new Set(WORDS.map((w) => w.theme))) for (const level of Object.values(LEVELS).flatMap((l) => l.words ?? [])) assert.ok(WORDS.filter((w) => w.theme === theme && w.level === level).length >= 10, `${theme} ${level}`);
  });
  it('get wrong answers that are wrong and give nothing away', () => {
    const random = dice();
    for (const w of WORDS) {
      const wrong = wrongMeanings(w, random);
      assert.equal(new Set([w.english, ...wrong.map((x) => x.english)]).size, 4, w.word);
      assert.ok(wrong.every((x) => x.kind === w.kind), w.word);
    }
  });
  it('marks typed readings kindly', () => {
    const type = (text, typed) => mark(word(text), typed, dictionary);
    assert.deepEqual([type('水', 'mizu'), type('水', 'みず'), type('水', 'ミズ'), type('水', 'mitsu')], [true, true, true, false]);
    assert.deepEqual([type('水', '水'), type('水', 'mizx')], [null, null]); // not a reading yet, so no harm done
    assert.deepEqual([type('店員', "ten'in"), type('店員', 'tenin'), type('店員', 'tennin'), romaji('てんいん')], [true, true, false, "ten'in"]);
    assert.deepEqual([type('辛い', 'karai'), type('辛い', 'tsurai')], [true, true]);
    assert.deepEqual([type('コーヒー', 'kohi'), type('コーヒー', 'ko-hi-'), type('コーヒー', 'koohii'), type('コーヒー', 'kehi'), type('コーヒー', 'コーヒー')], [true, true, true, false, null]);
    assert.equal(alsoRead(word('辛い')), 'つらい');
    for (const w of WORDS) assert.equal(mark(w, romaji(w.kana), dictionary), true, `${w.word} ${romaji(w.kana)}`);
  });
  it('come from the player’s deck, and everyone types except Gaijin and beginners', () => {
    const make = (level, attack = false) => makeQuestion({ theme: 'food', level, attack, used: [], random: dice(level), dictionary });
    for (let seed = 1; seed < 40; seed++) {
      for (const [level, attack, words] of [[1, false, [1]], [1, true, [2]], [2, false, [2, 3]]]) {
        const q = makeQuestion({ theme: 'food', level, attack, used: [], random: dice(seed), dictionary });
        assert.ok(q.options.length === 4 && q.options[q.right] && words.includes(WORDS[q.word].level));
        if (level === 1) assert.equal(q.ask, 'mean'); // they can't pick between Japanese words
      }
    }
    for (const [level, words] of [[3, [4, 5]], [4, [6]], [5, [7]]]) assert.ok(make(level).ask === 'type' && words.includes(WORDS[make(level).word].level), level);
    for (const [level, words] of [[2, 4], [3, 6], [4, 7]]) assert.deepEqual([make(level, true).ask, WORDS[make(level, true).word].level], ['type', words]); // a challenge is a deck up
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(harder), [[2], [4], [6], [7], null, null]);
  });
});

const settings = { rounds: 1, seconds: 10, size: 5, goal: 4, headstart: true };
const tools = (now = 0, random = dice()) => ({ now, random, dictionary });
function begin(ids = ['a', 'b', 'c', 'd'], extra = {}) {
  const state = game.start({ players: ids, settings: { ...settings, ...extra }, levels: Object.fromEntries(ids.map((id) => [id, 2])), ...tools() });
  // A plain start: nobody's stamps, everyone's "Go again", and a to go
  state.own.fill(null);
  for (const id of ids) state.again[id] = true;
  state.turn = 'a';
  return state;
}
/** Answers the question on the table, right or wrong. */
function reply(state, right, now = 0) {
  const q = state.question;
  const answer = q.ask === 'type' ? (right ? romaji(WORDS[q.word].kana) : 'nu') : right ? q.right : (q.right + 1) % 4;
  game.act(state, q.by, { answer, n: q.n }, tools(now));
}
const carryOn = (state, now = 0) => game.act(state, state.question.by, { next: state.question.n }, tools(now));
function turn(state, id, pick, right = true) {
  assert.equal(state.turn, id);
  game.act(state, id, { pick }, tools());
  reply(state, right);
  carryOn(state);
}

describe('hanko battle', () => {
  it('knows its lines', () => assert.deepEqual([lines(5, 4).length, lines(6, 4).length, lines(5, 3).length], [28, 54, 48]));

  it('starts at once, at each player’s level', () => {
    const state = game.start({ players: ['a', 'b', 'c'], settings, levels: { a: 4, b: 6, c: 99 }, ...tools() });
    assert.deepEqual([state.phase, state.round, state.own.length, state.levels], ['pick', 1, 25, { a: 4, b: 2, c: 2 }]); // b has no deck
  });

  it('starts with no stamps and no “Go again”, which only a miss earns', () => {
    const state = game.start({ players: ['a', 'b', 'c', 'd'], settings, ...tools() });
    assert.deepEqual([state.own.some(Boolean), Object.values(state.again)], [false, [false, false, false, false]]);
    const id = state.turn;
    assert.throws(() => game.act(state, id, { arm: true }, tools()), /Missing a word/);
    turn(state, id, 0, false);
    assert.equal(state.again[id], true);
  });

  it('goes round all four, and four in a row wins', () => {
    const state = begin();
    for (let i = 0; i < 4; i++) {
      turn(state, 'a', i);
      if (i === 3) break;
      turn(state, 'b', 5 + i * 2); turn(state, 'c', 15 + i * 2); turn(state, 'd', 10 + i * 2);
    }
    assert.deepEqual([state.over, state.winner, state.won.line, state.deadline], [true, 'a', [0, 1, 2, 3], null]);
  });

  it('a miss leaves the square empty and passes the turn on', () => {
    const state = begin();
    turn(state, 'a', 0, false);
    assert.deepEqual([state.own[0], state.phase, state.turn], [null, 'pick', 'b']);
  });

  it('lets the owner defend, then locks the square for whoever won', () => {
    for (const saved of [true, false]) {
      const state = begin();
      state.own[7] = 'b';
      game.act(state, 'a', { pick: 7 }, tools());
      const seen = game.view(state, 'a').question;
      assert.deepEqual([seen.kind, seen.ask, WORDS[state.question.word].level, Boolean(seen.prompt.english)], ['attack', 'type', 4, true]); // a beginner sees what it means
      reply(state, true);
      assert.deepEqual([state.own[7], state.locked[7], game.view(state, 'a').question.defender], ['b', false, 'b']);
      carryOn(state);
      const q = state.question;
      assert.deepEqual([state.phase, q.kind, q.by, q.from, q.ask, state.turn], ['ask', 'defend', 'b', 'a', 'mean', 'a']); // b's own level: a beginner chooses
      assert.throws(() => game.act(state, 'a', { answer: 0, n: q.n }, tools()), /your question/);
      reply(state, saved);
      carryOn(state);
      assert.deepEqual([state.own[7], state.locked[7], state.stats.a.taken, state.phase, state.turn], [saved ? 'b' : 'a', true, saved ? 0 : 1, 'pick', 'b']);
      state.turn = 'c';
      assert.throws(() => game.act(state, 'c', { pick: 7 }, tools()), /locked/);
    }
  });

  it('wins the round, or goes again, only if the challenge gets past the owner', () => {
    for (const saved of [true, false]) {
      const state = begin();
      state.own[0] = state.own[1] = state.own[2] = 'a';
      state.own[3] = 'b';
      turn(state, 'a', 3);
      assert.equal(state.over, false);
      reply(state, saved); carryOn(state);
      assert.deepEqual([state.over, state.winner], saved ? [false, null] : [true, 'a']);
      const two = begin();
      two.own[3] = 'b';
      game.act(two, 'a', { arm: true }, tools());
      turn(two, 'a', 3);
      reply(two, saved); 
      assert.equal(game.view(two, 'a').question.again, !saved);
      carryOn(two);
      assert.deepEqual([two.turn, two.again.a], saved ? ['b', true] : ['a', false]);
    }
  });

  it('settles a challenge when either player leaves', () => {
    const start = (steps) => { const state = begin(); state.own[7] = 'b'; game.act(state, 'a', { pick: 7 }, tools()); if (steps > 0) reply(state, true); if (steps > 1) carryOn(state); return state; };
    for (const steps of [0, 1, 2]) {
      const owner = start(steps);
      game.leave(owner, 'b', tools());
      if (steps === 0) reply(owner, true);
      if (steps < 2) carryOn(owner);
      assert.deepEqual([owner.own[7], owner.locked[7], owner.phase, owner.turn], ['a', true, 'pick', 'c'], `owner, ${steps}`);
      const challenger = start(steps);
      game.leave(challenger, 'a', tools());
      assert.deepEqual([challenger.own[7], challenger.phase, challenger.turn], ['b', 'pick', 'b'], `challenger, ${steps}`);
    }
  });

  it('gives Kanji Mans’ challenge less time, as there’s nothing harder', () => {
    const state = begin();
    state.own[7] = 'b';
    state.levels.a = 5;
    game.act(state, 'a', { pick: 7 }, tools());
    assert.deepEqual([state.question.ms, game.view(state, 'a').question.rush], [13_000, true]);
  });

  it('challenges by typing', () => {
    const state = begin();
    state.levels.a = 3;
    state.own[7] = 'b';
    game.act(state, 'a', { pick: 7 }, tools());
    assert.equal(state.question.ask, 'type');
    assert.throws(() => game.act(state, 'a', { answer: 'xx', n: state.question.n }, tools()), /kana or romaji/);
    assert.equal(state.phase, 'ask');
  });

  it('locks the stamp for its owner when a challenge misses', () => {
    const state = begin();
    state.own[7] = 'b';
    turn(state, 'a', 7, false);
    assert.deepEqual([state.own[7], state.locked[7], state.phase, state.turn], ['b', true, 'pick', 'b']);
  });

  it('“Go again” gives one more turn, is used up when it works, and a miss earns it', () => {
    const state = begin();
    game.act(state, 'a', { arm: true }, tools());
    turn(state, 'a', 0);
    assert.equal(state.turn, 'a');
    assert.throws(() => game.act(state, 'a', { arm: true }, tools()), /don’t have/);
    turn(state, 'a', 1);
    game.act(state, 'b', { arm: true }, tools());
    turn(state, 'b', 2, false);
    assert.deepEqual([state.turn, state.again.b], ['c', true]); // it didn't work, so it isn't used up
    state.turn = 'a';
    turn(state, 'a', 3, false);
    assert.equal(state.again.a, true); // a miss earns it
  });

  it('only listens to whoever’s move it is, and only about this question', () => {
    const state = begin();
    assert.throws(() => game.act(state, 'b', { pick: 0 }, tools()), /turn/);
    assert.throws(() => game.act(state, 'zed', { pick: 0 }, tools()), /watching/);
    for (const pick of [-1, 25, 1.5, '3', 'length', null]) assert.throws(() => game.act(state, 'a', { pick }, tools()), /square/);
    game.act(state, 'a', { pick: 0 }, tools());
    const { n } = state.question;
    assert.throws(() => game.act(state, 'b', { answer: 0, n }, tools()), /your question/);
    assert.throws(() => game.act(state, 'a', { answer: 0, n: n - 1 }, tools()), /over/);
    assert.throws(() => game.act(state, 'a', { answer: 9, n }, tools()), /Choose/);
    reply(state, false);
    game.act(state, 'a', { next: n }, tools());
    game.act(state, 'a', { next: n }, tools()); // a double click
    assert.deepEqual([state.phase, state.question?.n], ['pick', undefined]);
  });

  it('never sends the answer before it’s given', () => {
    const state = begin();
    for (const level of [1, 2, 3, 4]) for (const attack of [false, true]) {
      state.levels.a = level;
      state.phase = 'pick'; state.turn = 'a'; state.own[0] = attack ? 'b' : null;
      game.act(state, 'a', { pick: 0 }, tools(0, dice(level)));
      const seen = game.view(state, 'a').question;
      assert.ok(!('right' in seen) && !('solution' in seen) && !('word' in seen));
      const w = WORDS[state.question.word];
      if (state.question.ask === 'type' && w.level > 1) assert.ok(!JSON.stringify(seen).includes(w.kana));
    }
  });

  it('gives whoever is next the time others have to read an answer', () => {
    const state = begin();
    game.act(state, 'a', { pick: 0 }, tools(1000));
    reply(state, true); // at 0
    game.act(state, 'a', { next: state.question.n }, tools(2000));
    assert.deepEqual([state.phase, state.deadline], ['pick', 2000 + 45_000 + 4000]);
  });
  it('keeps an answer up for those who didn’t give it', () => {
    let time = 0;
    let due = null;
    const drawn = [];
    const start = () => { drawn.length = 0; time = 0; due = null; return linger((x) => drawn.push([x.view.question?.n ?? x.view.phase, x.left]), () => drawn.push('waiting'), 6000, { clock: () => time, wait: (f, ms) => { due = { f, at: time + ms }; }, cancel: () => { due = null; } }); };
    const shown = (you, n = 1) => ({ you, left: 6000, view: { phase: 'shown', question: { n, by: 'a' } } });
    const pick = (you, left = 45_000) => ({ you, left, view: { phase: 'pick', question: null } });
    let it = start();
    it.update(shown('b')); time = 1000; it.update(pick('b', 50_000)); time = 2000; it.update(pick('b', 49_000));
    assert.deepEqual([drawn, due.at], [[[1, 6000], 'waiting'], 6000]);
    time = 6000; due.f();
    assert.deepEqual(drawn.at(-1), ['pick', 45_000]); // the clock kept running
    it = start();
    it.update(shown('b')); time = 1000; it.update(pick('b')); it.release();
    assert.deepEqual([drawn.at(-1)[0], due], ['pick', null]); // they'd read it
    it = start();
    it.update(shown('a')); it.update(pick('a'));
    assert.deepEqual(drawn.map(([x]) => x), [1, 'pick']); // whoever answered doesn't wait
    it = start();
    it.update(shown('b')); time = 100; it.update(pick('b')); it.stop();
    assert.equal(due, null);
  });
  it('time runs out on answers and picks, and typing gets twice as long', () => {
    const state = begin();
    game.act(state, 'a', { pick: 0 }, tools(1000));
    assert.equal(state.deadline, 11_000);
    game.timeUp(state, tools(11_000));
    assert.deepEqual([state.phase, state.question.ok, state.question.late], ['shown', false, true]);
    game.timeUp(state, tools(20_000));
    assert.deepEqual([state.phase, state.turn], ['pick', 'b']);
    game.timeUp(state, tools());
    assert.equal(state.turn, 'c');
    state.own[0] = 'a';
    game.act(state, 'c', { pick: 0 }, tools(0));
    assert.equal(state.deadline, 20_000);
  });

  it('plays rounds with head starts until someone has enough', () => {
    const state = begin(['a', 'b'], { rounds: 2 });
    const win = () => { state.turn = 'a'; state.phase = 'pick'; state.own.fill(null); state.locked.fill(false); [0, 1, 2].forEach((i) => { state.own[i] = 'a'; }); turn(state, 'a', 3); };
    win();
    assert.deepEqual([state.phase, state.over, state.head, state.first], ['round', false, { a: 0, b: 1 }, 'a']);
    game.act(state, 'a', { ready: true }, tools());
    game.act(state, 'b', { ready: true }, tools());
    assert.deepEqual([state.round, state.turn, state.own.filter((x) => x === 'b').length], [2, 'a', 1]);
    win();
    assert.deepEqual([state.over, state.winner, state.wins], [true, 'a', { a: 2, b: 0 }]);
  });

  it('on a full board, the most stamps wins, then the fewest misses', () => {
    const state = begin(['a', 'b', 'c']);
    // No four in a row anywhere: 8 each, and one square to go
    state.own = [...'aabbccbbccaaccaabbaabbcc'].slice(0, 24).concat(null);
    state.missed.a = [1]; state.missed.c = [1];
    game.act(state, 'a', { pick: 24 }, tools());
    reply(state, false); carryOn(state);
    turn(state, 'b', 24);
    assert.deepEqual([state.over, state.winner, state.won.line], [true, 'b', null]);
  });

  it('carries on when someone leaves, at any point', () => {
    const state = begin();
    state.own[5] = 'a';
    game.act(state, 'a', { pick: 0 }, tools());
    game.leave(state, 'a', tools());
    assert.deepEqual([state.phase, state.turn, state.own[5]], ['pick', 'b', null]);
    game.act(state, 'b', { pick: 0 }, tools());
    reply(state, false);
    game.leave(state, 'b', tools());
    assert.deepEqual([state.phase, state.turn], ['pick', 'c']);
    game.leave(state, 'c', tools());
    assert.deepEqual([state.over, state.winner], [true, 'd']);
  });

  it('doesn’t wait for someone who left before getting ready', () => {
    const state = begin(['a', 'b', 'c'], { rounds: 2 });
    state.own[0] = state.own[1] = state.own[2] = 'a';
    turn(state, 'a', 3);
    assert.equal(state.phase, 'round');
    game.act(state, 'a', { ready: true }, tools());
    game.act(state, 'b', { ready: true }, tools());
    game.leave(state, 'c', tools());
    assert.deepEqual([state.phase, state.round], ['pick', 2]);
  });

  it('finishes whole matches of any size, with no word twice until a theme runs out', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const random = dice(seed * 7919);
      const ids = ['a', 'b', 'c', 'd'].slice(0, 2 + (seed % 3));
      const state = game.start({ players: ids, settings: { ...settings, rounds: 3, size: 5 + (seed % 2), goal: 3 + (seed % 2) }, ...tools(0, random) });
      ids.forEach((id, i) => { state.levels[id] = 1 + ((seed + i) % 4); });
      const seen = new Set();
      let steps = 0;
      while (!state.over) {
        assert.ok(++steps < 5000, `seed ${seed} never ends`);
        for (const id of [...ids, null]) JSON.stringify(game.view(state, id));
        if (state.phase === 'pick') {
          const open = [...state.own.keys()].filter((i) => state.own[i] !== state.turn && !state.locked[i]);
          game.act(state, state.turn, { pick: open[Math.floor(random() * open.length)] }, tools(0, random));
          const w = WORDS[state.question.word];
          const level = state.levels[state.question.by];
          const from = (state.question.kind === 'attack' && harder(level)) || LEVELS[level].words;
          if (seen.has(w.id)) assert.ok(WORDS.filter((x) => x.theme === w.theme && from.includes(x.level)).every((x) => seen.has(x.id)), w.word);
          seen.add(w.id);
        } else if (state.phase === 'ask' && state.question.kind === 'defend' && random() < 0.3) { seen.add(state.question.word); reply(state, false);
        } else if (state.phase === 'ask' && random() < 0.7) reply(state, true);
        else { game.timeUp(state, tools(0, random)); }
        if (state.question) seen.add(state.question.word);
        if (seed % 10 === 0 && steps === 40) game.leave(state, ids[0], tools(0, random));
      }
      assert.ok(ids.includes(state.winner));
    }
  });
});
