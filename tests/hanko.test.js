import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openDictionary } from '../server/dictionary.js';
import { romaji, toHiragana } from '../site/kana.js';
import game, { lines } from '../games/hanko/game.js';
import { LEVELS, WORDS, alsoRead, goodReadings, makeQuestion, mark, parts, wrongMeanings, wrongReadings } from '../games/hanko/questions.js';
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
      if (w.mixed) assert.ok(parts(w), `${w.word} ${w.kana} doesn't line up`);
    }
    for (const text of Object.keys(ALSO)) assert.ok(word(text), text);
  });
  it('have enough for each theme and level', () => {
    for (const theme of new Set(WORDS.map((w) => w.theme))) for (const { word: level } of Object.values(LEVELS)) assert.ok(WORDS.filter((w) => w.theme === theme && w.level === level).length >= 10, `${theme} ${level}`);
  });
  it('get wrong answers that are wrong and give nothing away', () => {
    const random = dice();
    for (const w of WORDS) {
      const wrong = wrongMeanings(w, random);
      assert.equal(new Set([w.english, ...wrong.map((x) => x.english)]).size, 4, w.word);
      assert.ok(wrong.every((x) => x.kind === w.kind), w.word);
      if (w.level < 3) continue;
      const good = goodReadings(w, dictionary);
      const readings = wrongReadings(w, good, random);
      assert.equal(new Set(readings).size, 3, w.word);
      assert.ok(readings.every((x) => !good.has(toHiragana(x))), w.word);
      if (w.mixed) assert.ok(readings.every((x) => new RegExp(`^${w.word.replace(/[^ぁ-んァ-ヶー]+/g, '.+')}$`).test(x)), `${w.word} ${readings}`);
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
  it('asks at the player’s level, and types instead of choosing for Boss, Yokai and attacks', () => {
    const make = (level, attack = false) => makeQuestion({ theme: 'food', level, attack, used: [], random: dice(level), dictionary });
    for (const level of [1, 2, 3, 4, 6]) { const q = make(level); assert.deepEqual([q.options.length, WORDS[q.word].level], [4, LEVELS[level].word]); assert.ok(q.options[q.right]); }
    for (const q of [make(5), make(7), make(1, true)]) assert.deepEqual([q.ask, q.options], ['type', []]);
  });
});

const settings = { rounds: 1, seconds: 10, size: 5, goal: 4, headstart: true };
const tools = (now = 0, random = dice()) => ({ now, random, dictionary });
function begin(ids = ['a', 'b', 'c', 'd'], extra = {}) {
  const state = game.start({ players: ids, settings: { ...settings, ...extra }, ...tools() });
  for (const id of ids) game.act(state, id, { ready: true }, tools());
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

  it('starts when everyone is ready, or when time runs out', () => {
    const state = game.start({ players: ['a', 'b'], settings, ...tools() });
    game.act(state, 'a', { level: 7, ready: true }, tools());
    assert.deepEqual([state.phase, state.levels.a], ['setup', 7]);
    assert.throws(() => game.act(state, 'a', { level: 9 }, tools()), /level/);
    assert.throws(() => game.act(state, 'a', { pick: 0 }, tools()), /turn/);
    game.timeUp(state, tools());
    assert.deepEqual([state.phase, state.round, state.own.length], ['pick', 1, 25]);
    assert.throws(() => game.act(state, 'a', { level: 1 }, tools()), /between rounds/);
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

  it('gives the rival with the fewest stamps a steal at their own level', () => {
    const state = begin();
    state.levels.c = 1;
    state.own[24] = 'b';
    game.act(state, 'a', { pick: 0 }, tools());
    reply(state, false);
    assert.equal(game.view(state, 'b').question.steal, 'c');
    carryOn(state);
    assert.deepEqual([state.question.by, state.question.kind, WORDS[state.question.word].level], ['c', 'steal', 1]);
    reply(state, true);
    carryOn(state);
    assert.deepEqual([state.own[0], state.turn], ['c', 'b']); // b's turn is still theirs
  });

  it('attacks by typing, and locks what was taken', () => {
    const state = begin();
    state.own[7] = 'b';
    game.act(state, 'a', { pick: 7 }, tools());
    assert.equal(state.question.ask, 'type');
    assert.throws(() => game.act(state, 'a', { answer: 'xx', n: state.question.n }, tools()), /kana or romaji/);
    assert.equal(state.phase, 'ask');
    reply(state, true);
    carryOn(state);
    assert.deepEqual([state.own[7], state.locked[7], state.turn], ['a', true, 'b']);
    assert.throws(() => game.act(state, 'b', { pick: 7 }, tools()), /locked/);
  });

  it('leaves the stamp when an attack fails, with no steal', () => {
    const state = begin();
    state.own[7] = 'b';
    turn(state, 'a', 7, false);
    assert.deepEqual([state.own[7], state.phase, state.turn], ['b', 'pick', 'b']);
  });

  it('“Go again” gives one more turn, once a round, and only for a right answer', () => {
    const state = begin();
    game.act(state, 'a', { arm: true }, tools());
    turn(state, 'a', 0);
    assert.equal(state.turn, 'a');
    assert.throws(() => game.act(state, 'a', { arm: true }, tools()), /used/);
    turn(state, 'a', 1);
    game.act(state, 'b', { arm: true }, tools());
    game.act(state, 'b', { pick: 2 }, tools());
    reply(state, false); carryOn(state); // c steals
    reply(state, true); carryOn(state);
    assert.deepEqual([state.turn, state.again.b], ['c', false]);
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
    assert.deepEqual([state.phase, state.question.n], ['ask', n + 1]);
  });

  it('never sends the answer before it’s given', () => {
    const state = begin();
    for (const level of [1, 2, 3, 4, 5, 6, 7]) for (const attack of [false, true]) {
      state.levels.a = level;
      state.phase = 'pick'; state.turn = 'a'; state.own[0] = attack ? 'b' : null;
      game.act(state, 'a', { pick: 0 }, tools(0, dice(level)));
      const seen = game.view(state, 'a').question;
      assert.ok(!('right' in seen) && !('solution' in seen) && !('word' in seen));
      const w = WORDS[state.question.word];
      if (state.question.ask === 'type' && w.level > 1) assert.ok(!JSON.stringify(seen).includes(w.kana));
    }
  });

  it('time runs out on answers and picks, and typing gets twice as long', () => {
    const state = begin();
    game.act(state, 'a', { pick: 0 }, tools(1000));
    assert.equal(state.deadline, 11_000);
    game.timeUp(state, tools(11_000));
    assert.deepEqual([state.phase, state.question.ok, state.question.late], ['shown', false, true]);
    game.timeUp(state, tools(20_000));
    assert.equal(state.question.kind, 'steal');
    game.timeUp(state, tools()); game.timeUp(state, tools());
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
    assert.deepEqual([state.phase, state.over, state.head, state.first], ['round', false, { a: 0, b: 1 }, 'b']);
    game.act(state, 'a', { ready: true }, tools());
    game.act(state, 'b', { level: 2, ready: true }, tools());
    assert.deepEqual([state.round, state.turn, state.own.filter((x) => x === 'b').length], [2, 'b', 1]);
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
    const thief = state.question.by;
    reply(state, true); carryOn(state);
    assert.deepEqual([state.over, state.winner, state.won.line], [true, thief, null]);
  });

  it('carries on when someone leaves, at any point', () => {
    const state = begin();
    state.own[5] = 'a';
    game.act(state, 'a', { pick: 0 }, tools());
    game.leave(state, 'a', tools());
    assert.deepEqual([state.phase, state.turn, state.own[5]], ['pick', 'b', null]);
    game.act(state, 'b', { pick: 0 }, tools());
    reply(state, false); carryOn(state);
    const { by } = state.question;
    game.leave(state, 'b', tools()); // whose miss it was
    assert.equal(state.question.by, by);
    reply(state, true); carryOn(state);
    assert.equal(state.turn, 'c');
    game.leave(state, 'c', tools());
    assert.deepEqual([state.over, state.winner], [true, 'd']);
  });

  it('doesn’t wait for someone who left before getting ready', () => {
    const state = game.start({ players: ['a', 'b', 'c'], settings, ...tools() });
    game.act(state, 'a', { ready: true }, tools());
    game.act(state, 'b', { ready: true }, tools());
    game.leave(state, 'c', tools());
    assert.equal(state.phase, 'pick');
  });

  it('finishes whole matches of any size, with no word twice until a theme runs out', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const random = dice(seed * 7919);
      const ids = ['a', 'b', 'c', 'd'].slice(0, 2 + (seed % 3));
      const state = game.start({ players: ids, settings: { ...settings, rounds: 3, size: 5 + (seed % 2), goal: 3 + (seed % 2) }, ...tools(0, random) });
      ids.forEach((id, i) => { state.levels[id] = 1 + ((seed + i) % 7); });
      const seen = new Set();
      let steps = 0;
      while (!state.over) {
        assert.ok(++steps < 5000, `seed ${seed} never ends`);
        for (const id of [...ids, null]) JSON.stringify(game.view(state, id));
        if (state.phase === 'pick') {
          const open = [...state.own.keys()].filter((i) => state.own[i] !== state.turn && !state.locked[i]);
          game.act(state, state.turn, { pick: open[Math.floor(random() * open.length)] }, tools(0, random));
          const w = WORDS[state.question.word];
          if (seen.has(w.id)) assert.ok(WORDS.filter((x) => x.theme === w.theme && x.level === w.level).every((x) => seen.has(x.id)), w.word);
          seen.add(w.id);
        } else if (state.phase === 'ask' && random() < 0.7) reply(state, true);
        else { game.timeUp(state, tools(0, random)); if (state.phase === 'ask') seen.add(state.question.word); }
        if (seed % 10 === 0 && steps === 40) game.leave(state, ids[0], tools(0, random));
      }
      assert.ok(ids.includes(state.winner));
    }
  });
});
