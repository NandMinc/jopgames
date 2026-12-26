import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import game from '../games/crossword/game.js';
import { openDictionary } from '../server/dictionary.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const tools = (now = 0, seed = 7) => ({ now, random: dice(seed), dictionary });
const DECK = [...'あいうえおかきくけこさしすせそたちつてと'].flatMap((k) => dictionary.starting(k).slice(0, 40)).map((w) => w.id);
const begin = ({ ids = ['a', 'b'], size = 16, seed = 7, ...more } = {}) => game.start({ players: ids, settings: { size }, levels: { a: 2, b: 4 }, ...more, ...tools(1000, seed) });

describe('crossword', () => {
  it('makes a proper crossword with an equal share of words for everyone, at any level', () => {
    const mixes = [[1, 1], [1, 4], [2, 3], [4, 4], [6, 1], [6, 6], [1, 2, 3], [4, 5, 2], [1, 2, 3, 4], [4, 4, 4, 4]];
    for (const size of [10, 16, 24]) mixes.forEach((mix, m) => {
      const ids = ['a', 'b', 'c', 'd'].slice(0, mix.length);
      const state = begin({ ids, size, seed: 31 + m * 97 + size, levels: Object.fromEntries(ids.map((id, i) => [id, mix[i]])), decks: Object.fromEntries(ids.map((id) => [id, DECK])) });
      const what = `${size} words, levels ${mix}`;
      assert.ok(state.clues.length >= size * 0.8, `${what}: only ${state.clues.length}`);
      const share = ids.map((id) => state.clues.filter((c) => c.owner === id).length);
      assert.equal(new Set(share).size, 1, `${what}: ${share}`);
      assert.ok(state.width <= 13 && state.height <= 13, what);

      const letters = new Map();
      for (const c of state.clues) c.cells.forEach((cell, i) => { assert.equal(letters.get(cell) ?? c.letters[i], c.letters[i], what); letters.set(cell, c.letters[i]); });
      // Every run of squares, both ways, is one of the words
      const runs = [];
      for (const [across, lines, long] of [[true, state.height, state.width], [false, state.width, state.height]]) for (let line = 0; line < lines; line++) {
        let run = [];
        for (let i = 0; i <= long; i++) { const cell = across ? line * state.width + i : i * state.width + line; if (i < long && letters.has(cell)) run.push(cell); else { if (run.length > 1) runs.push(`${across} ${run}`); run = []; } }
      }
      assert.deepEqual(runs.sort(), state.clues.map((c) => `${c.across} ${c.cells}`).sort(), what);
      assert.equal(new Set(state.clues.map((c) => c.english)).size, state.clues.length, what);
      // And they all hang together
      const reached = new Set(state.clues[0].cells);
      for (let i = 0; i < state.clues.length; i++) for (const c of state.clues) if (c.cells.some((cell) => reached.has(cell))) c.cells.forEach((cell) => reached.add(cell));
      assert.equal(reached.size, letters.size, what);
    });
  });

  it('clues some words by their kanji, with readings of 3 or 4 kana', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const state = begin({ seed: seed * 991 });
      for (const id of ['a', 'b']) {
        const read = state.clues.filter((c) => c.owner === id && c.read);
        assert.ok(read.length >= 1 && read.length <= 4, `${read.length} of ${id}'s`);
        for (const c of read) assert.ok([3, 4].includes(c.letters.length) && c.word !== c.kana, c.word);
      }
      const i = state.clues.findIndex((c) => c.read);
      assert.deepEqual([game.view(state, 'a').clues[i].word, game.view(state, 'a').clues[i].english], [state.clues[i].word, null]);
      game.act(state, 'a', { clue: i, hint: 'more' }, tools());
      assert.equal(game.view(state, 'a').clues[i].english, state.clues[i].english);
    }
  });

  it('never asks Gaijin to read kanji', () => {
    for (let seed = 1; seed <= 10; seed++) assert.ok(begin({ seed: seed * 991, levels: { a: 1, b: 1 }, decks: { a: DECK } }).clues.every((c) => !c.read));
  });

  it('is filled in together, and shows no answer early', () => {
    const state = begin();
    let turn = 0;
    while (!state.over) {
      const i = state.clues.findIndex((c) => !c.done);
      const view = game.view(state, 'a');
      assert.ok(view.clues.every((c) => c.done || (c.kana === null && c.note === null && (c.read ? c.english : c.word) === null)));
      assert.ok(!JSON.stringify(view).includes('letters'));
      game.act(state, turn++ % 2 ? 'a' : 'b', { clue: i, answer: state.clues[i].kana }, tools(61_000));
    }
    assert.deepEqual([state.winner, game.view(state, null).took], [null, 60_000]);
    assert.ok(game.view(state, null).shown.filter(Boolean).length > 20);
  });

  it('takes an answer however it’s typed, and says what’s wrong with others', () => {
    const state = begin();
    const type = (word, kana, letters, answer) => { Object.assign(state.clues[0], { word, kana, letters, cells: letters.map((_, i) => i), done: false, read: false }); state.shown.fill(null); state.over = false; game.act(state, 'a', { clue: 0, answer }, tools()); return state.clues[0].done; };
    const coffee = ['コーヒー', 'コーヒー', [...'こーひー']];
    for (const answer of ['コーヒー', 'koohii', 'ko-hi-', 'こうひい']) assert.ok(type(...coffee, answer), answer);
    const today = ['今日', 'きょう', [...'きよう']];
    for (const answer of ['きょう', 'kyou', '今日', 'キョウ']) assert.ok(type(...today, answer), answer);
    assert.throws(() => type(...today, 'kyo'), /2 squares. This one has 3/);
    assert.throws(() => type(...today, 'kinou'), /Not quite/);
    assert.throws(() => type(...today, '昨日'), /kana or romaji/);
    assert.throws(() => type(...today, '  '), /first/);
    assert.throws(() => type('辛い', 'からい', [...'からい'], 'tsurai'), /not the one that fits/);
    Object.assign(state.clues[0], { read: true, done: false });
    assert.throws(() => game.act(state, 'a', { clue: 0, answer: '辛い' }, tools()), /kana or romaji/); // it's on the screen, so no copying
  });

  it('gives hints, and fills in words that others complete', () => {
    const state = begin();
    const i = state.clues.findIndex((c) => c.word !== c.kana && !c.read);
    const clue = state.clues[i];
    game.act(state, 'a', { clue: i, hint: 'more' }, tools());
    game.act(state, 'b', { clue: i, hint: 'more' }, tools()); // both pressed it: one hint
    assert.deepEqual([game.view(state, 'b').clues[i].word, game.view(state, 'b').clues[i].kana, state.hints], [clue.word, null, 1]);
    clue.cells.forEach(() => game.act(state, 'a', { clue: i, hint: 'square' }, tools()));
    assert.deepEqual([clue.done, state.hints], [true, 1 + clue.cells.length]);
    const kana = state.clues.findIndex((c) => c.word === c.kana);
    if (kana >= 0 && !state.clues[kana].done) assert.throws(() => game.act(state, 'a', { clue: kana, hint: 'more' }, tools()), /isn’t written/);
  });

  it('shows the answers only when everyone agrees, and copes with people leaving', () => {
    const state = begin({ ids: ['a', 'b', 'c'] });
    game.act(state, 'a', { clue: 3, look: true }, tools());
    game.act(state, 'a', { end: true }, tools());
    game.act(state, 'b', { end: true }, tools());
    assert.equal(state.over, false);
    game.act(state, 'b', { end: false }, tools());
    game.leave(state, 'c', tools());
    assert.equal(state.over, false);
    game.act(state, 'b', { end: true }, tools());
    assert.ok(state.over && game.view(state, 'a').clues.every((c) => c.kana));
    for (const clue of [-1, 99, '1', null, undefined]) assert.throws(() => game.act(begin(), 'a', { clue, answer: 'x' }, tools()), /Pick a clue/);
    assert.throws(() => game.act(begin(), 'z', { clue: 0, answer: 'x' }, tools()), /watching/);
  });

  it('ends with the words each player needed help with, and the ones nobody got', () => {
    const state = begin();
    const words = (id) => game.view(state, id).study[id].map((w) => w.word);
    const [x, y, z] = state.clues;
    assert.throws(() => game.act(state, 'a', { clue: 0, answer: 'ぬ'.repeat(x.letters.length) }, tools()), /Not quite/);
    game.act(state, 'b', { clue: 1, hint: 'square' }, tools());
    assert.equal(game.view(state, 'a').study, null);
    Object.assign(z, { word: '猫', letters: [...z.letters] }); // far too easy for b
    for (const [i, clue] of state.clues.entries()) if (clue !== z) game.act(state, 'a', { clue: i, answer: clue.kana }, tools());
    Object.assign(z, { done: false }); // others may have filled it in
    state.over = false;
    delete state.study;
    for (const id of ['a', 'b']) if (!state.over) game.act(state, id, { end: true }, tools());
    assert.deepEqual([words('a').sort(), words('b').sort()], [[x.word, '猫'].sort(), [y.word]]);
    assert.ok(game.view(state, null).study.a[0].often);
  });
});
