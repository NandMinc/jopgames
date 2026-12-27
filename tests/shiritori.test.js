import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toHiragana } from '../site/kana.js';
import game, { judge } from '../games/shiritori/game.js';

const w = (word, reading, extra = {}) => ({ word, reading, meaning: `m:${word}`, common: true, noun: true, ...extra });
const WORDS = [w('猫', 'ねこ'), w('子供', 'こども'), w('婚', 'こん'), w('物', 'もの'), w('木', 'き'), w('来る', 'くる', { noun: false }), w('辛い', 'つらい', { noun: false }), w('辛い', 'からい', { noun: false }), w('コーヒー', 'コーヒー')];
const dictionary = { find: (t) => WORDS.filter((x) => x.word === t || toHiragana(x.reading) === toHiragana(t)), often: () => ({ rank: 5, common: true }), starting: (kana) => WORDS.filter((x) => x.reading.startsWith(kana) && x.noun) };
const settings = { seconds: 10, lives: 2, min: 2, nouns: true, common: false };
const begin = (kana, extra = {}) => {
  const state = game.start({ players: ['a', 'b', 'c'], settings: { ...settings, ...extra }, now: 0, random: () => 0.5 });
  return Object.assign(state, { order: ['a', 'b', 'c'], kana });
};
const tools = (now = 0) => ({ now, random: () => 0.5, dictionary });

describe('judging a word', () => {
  const rules = { kana: 'こ', used: [], settings };
  const why = (text, change = {}) => { try { return judge(dictionary.find(text), { ...rules, ...change }).word; } catch (e) { return e.message; } };
  it('takes good words and says what is wrong with others', () => {
    assert.equal(why('子供'), '子供');
    assert.match(why('ぬぬ'), /dictionary/);
    assert.match(why('猫'), /start with こ/);
    assert.match(why('来る', { kana: 'く' }), /nouns/);
    assert.match(why('木', { kana: 'き' }), /2 kana/);
    assert.match(why('子供', { used: ['こども'] }), /already/);
    assert.match(why('子供', { settings: { ...settings, min: 4 } }), /4 kana/);
  });
  it('takes whichever reading fits', () => {
    const verbs = { settings: { ...settings, nouns: false } };
    assert.equal(judge(dictionary.find('辛い'), { ...rules, ...verbs, kana: 'か' }).reading, 'からい');
    assert.equal(judge(dictionary.find('辛い'), { ...rules, ...verbs, kana: 'つ' }).reading, 'つらい');
  });
});

describe('a game', () => {
  it('goes round, passing on the last kana, and takes romaji', () => {
    const state = begin('ね');
    game.act(state, 'a', { word: 'neko' }, tools(5000));
    assert.deepEqual([state.kana, state.turn, state.deadline], ['こ', 1, 15000]);
    assert.throws(() => game.act(state, 'a', { word: '子供' }, tools()), /your turn/);
    game.act(state, 'b', { word: 'ko-hi-' }, tools());
    assert.equal(state.kana, 'ひ');
  });
  it('a word ending in ん costs a life, and the kana stays', () => {
    const state = begin('こ');
    game.act(state, 'a', { word: '婚' }, tools());
    assert.deepEqual([state.lives.a, state.kana, state.turn, state.chain[0].why], [1, 'こ', 1, 'n']);
  });
  it('gives a new kana once everyone is stuck, and shows a word they missed', () => {
    const state = begin('こ');
    for (let i = 0; i < 3; i++) game.timeUp(state, tools());
    assert.notEqual(state.kana, 'こ');
    assert.ok(['子供', 'コーヒー'].includes(state.chain[0].example.word));
  });
  it('skips players who are out, and ends with one left', () => {
    const state = begin('こ', { lives: 1 });
    game.act(state, 'a', { pass: true }, tools());
    game.act(state, 'b', { word: '子供' }, tools());
    game.act(state, 'c', { word: '物' }, tools());
    assert.equal(state.order[state.turn], 'b');
    game.timeUp(state, tools());
    assert.deepEqual([state.over, state.winner, state.deadline], [true, 'c', null]);
  });
  it('carries on when someone leaves', () => {
    const state = begin('こ');
    game.leave(state, 'a', tools());
    assert.equal(state.order[state.turn], 'b');
    game.leave(state, 'c', tools());
    assert.deepEqual([state.over, state.winner], [true, 'b']);
  });
  it('keeps the words people could have said, to learn at the end', () => {
    const state = begin('ね', { lives: 1 });
    game.act(state, 'a', { pass: true }, tools());
    assert.equal(game.view(state, 'a').study, null);
    game.act(state, 'b', { pass: true }, tools());
    const { study } = game.view(state, 'a');
    assert.deepEqual([study.a, study.c], [[{ word: '猫', kana: 'ねこ', romaji: 'neko', english: 'm:猫', note: null, often: { rank: 5, common: true } }], []]);
    assert.equal(study.b.length, 1);
  });
  it('has no deadline without a time limit', () => assert.equal(begin('こ', { seconds: 0 }).deadline, null));
});
