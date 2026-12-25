import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import hanko from '../games/hanko/game.js';
import { WORDS, makeQuestion } from '../games/hanko/questions.js';
import shiritori from '../games/shiritori/game.js';
import { openDictionary } from '../server/dictionary.js';
import { LIMITS, makeRooms } from '../server/rooms.js';
import { romaji } from '../site/kana.js';
import { MOST_SENT, searchFor, tidy, unique, wordFrom, wordsFromText, wordsToSend } from '../site/deck.js';

const dictionary = openDictionary(process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url)));
after(() => dictionary.close());
const fields = (o) => Object.fromEntries(Object.entries(o).map(([name, value], order) => [name, { value, order }]));

describe('reading a deck', () => {
  it('finds the word on many kinds of note', () => {
    assert.deepEqual(wordFrom(fields({ Sentence: '猫がいる。', Expression: '<b>食べる</b>', Reading: 'たべる' })), ['食べる', 'たべる']);
    assert.deepEqual(wordFrom(fields({ 'Vocabulary-Kanji': '水', 'Vocabulary-Kana': 'みず', 'Vocabulary-English': 'water' })), ['水', 'みず']);
    assert.deepEqual(wordFrom(fields({ Front: 'cat', Back: '猫[ねこ]' })), ['猫', '']);
    assert.equal(wordFrom(fields({ Front: 'What is 2+2?', Back: '4' })), null);
    assert.deepEqual([tidy('<ruby>食<rt>た</rt></ruby>べる&nbsp;'), tidy('行く、いく'), tidy('猫が好きです。'), tidy(undefined)], ['食べる', '行く', '', '']);
  });
  it('reads exports and lists', () => {
    assert.deepEqual(wordsFromText('#separator:tab\n#html:true\n食べる\tたべる\tto eat\n"猫"\tねこ\tcat\n猫\tねこ\tcat\nhello\n'), [['食べる', 'たべる'], ['猫', 'ねこ']]);
    assert.deepEqual(wordsFromText('水\r\n\r\n山, やま'), [['水', ''], ['山', 'やま']]);
  });
  it('takes several decks, with each word once', () => {
    assert.equal(searchFor(['Core 2k', 'My "VN"_*'], true), '(deck:"Core 2k" OR deck:"My \\"VN\\"\\_\\*") -is:new');
    assert.deepEqual([searchFor(['A'], false), searchFor([], true)], ['(deck:"A")', 'deck:* -is:new']);
    assert.deepEqual(unique([['猫', ''], ['猫', 'ねこ'], null, ['猫', 'ねこ'], ['辛い', 'からい'], ['辛い', 'つらい'], ['水', '']]), [['猫', 'ねこ'], ['辛い', 'からい'], ['辛い', 'つらい'], ['水', '']]);
  });
  it('sends no more than a lobby takes', () => {
    assert.equal(MOST_SENT, LIMITS.deck);
    assert.equal(wordsToSend({ words: Array.from({ length: 5000 }, (_, i) => [String(i), '']) }).length, MOST_SENT);
    assert.deepEqual(wordsToSend(null), []);
  });
});

describe('decks in a lobby', () => {
  const said = (words) => dictionary.byIds(dictionary.match(words)).map((w) => `${w.word} ${w.reading}`);
  it('match the dictionary, and leave out what isn’t in it', () => {
    assert.deepEqual(said([['辛い', 'つらい'], ['辛い', 'からい'], ['勉強する', 'べんきょうする'], ['ぬぬぬ', ''], ['<b>', ''], ['水', '']]), ['辛い つらい', '辛い からい', '勉強 べんきょう', '水 みず']);
    assert.deepEqual(said([['はし', '']]).filter((x) => !x.startsWith('はし')), []); // bridge or chopsticks?
  });
  it('are checked, counted for others, given to the game, and never repeated back', () => {
    let time = 0;
    let got;
    const game = { ...shiritori, start: (o) => { got = o.decks; return shiritori.start(o); } };
    const rooms = makeRooms({ games: new Map([['shiritori', game]]), tools: { dictionary }, now: () => time });
    const { code } = rooms.create('ann', { game: 'shiritori', name: 'Ann' });
    rooms.join(code, 'ben', { name: 'Ben' });
    let seen;
    rooms.listen(code, 'ann', { send: (s) => { seen = JSON.stringify(s); }, end() {} });
    rooms.listen(code, 'ben', { send() {}, end() {} });
    assert.deepEqual(rooms.deck(code, 'ben', { words: [['猫', 'ねこ'], ['お前の秘密', '']] }), { used: 1 });
    assert.ok(seen.includes('"deck":1') && !seen.includes('秘密') && !seen.includes('猫'));
    assert.throws(() => rooms.deck(code, 'ben', { words: [] }), { status: 429 });
    time = 5000;
    for (const words of [undefined, 'x', [['a']], [['a', 1]], [['x'.repeat(41), '']], Array(LIMITS.deck + 1).fill(['猫', ''])]) assert.throws(() => rooms.deck(code, 'ben', { words }), /can’t be used/);
    assert.throws(() => rooms.deck(code, 'zed', { words: [] }), { status: 403 });
    rooms.start(code, 'ann');
    assert.deepEqual(Object.values(got).map((d) => d.length), [0, 1]);
    rooms.stop();
  });
});

const COMMON = [...'あいうえおかきくけこさしすせそたちつてと'].flatMap((k) => dictionary.starting(k).slice(0, 40));
const DECK = [...COMMON.map((w) => w.id), ...dictionary.match([['食べる', ''], ['辛い', 'からい'], ['走る', ''], ['美しい', ''], ['お茶', ''], ['引っ越す', '']])];
const tools = (random = Math.random) => ({ now: 0, random, dictionary });

describe('hanko with your own deck', () => {
  it('asks for the reading of every word before repeating one', () => {
    const used = [];
    for (let i = 0; i < DECK.length; i++) {
      const q = makeQuestion({ theme: 'food', level: 6, attack: false, used, deck: DECK, random: Math.random, dictionary });
      assert.ok(!used.includes(q.word) && q.ask === 'type' && q.own.english, q.word);
      used.push(q.word);
    }
  });
  it('doesn’t repeat a word that came up from the other list', () => {
    const [cat, dog] = dictionary.match([['猫', 'ねこ'], ['犬', 'いぬ']]);
    const ask = (o) => makeQuestion({ theme: 'life', attack: false, used: [], random: Math.random, dictionary, ...o });
    for (let i = 0; i < 40; i++) {
      assert.equal(ask({ level: 6, deck: [cat, dog], seen: new Set(['猫']) }).own.word, '犬');
      assert.notEqual(WORDS[ask({ level: 1, seen: new Set(['猫']) }).word].word, '猫');
    }
  });
  it('mixes your cards into a preset, each once, but never into a challenge', () => {
    for (const level of [1, 2, 3, 4, 5]) {
      const deck = DECK.slice(0, 30);
      const used = [];
      const own = [];
      for (let i = 0; i < 200; i++) {
        const q = makeQuestion({ theme: 'food', level, attack: false, used, deck, random: Math.random, dictionary });
        used.push(q.word);
        if (!q.own) continue;
        own.push(q.word);
        assert.equal(q.ask, level <= 2 ? 'mean' : 'type');
        if (level <= 2) assert.deepEqual([q.options.length, q.options[q.right].text], [4, q.own.english]);
      }
      assert.deepEqual([own.length, new Set(own).size], [30, 30]);
      for (let i = 0; i < 20; i++) assert.ok(!makeQuestion({ theme: 'food', level, attack: true, used: [], deck, random: Math.random, dictionary }).own);
    }
  });
  it('needs a deck for that level, and plays through with one', () => {
    const settings = { rounds: 1, seconds: 10, size: 5, goal: 4, headstart: true };
    const state = hanko.start({ players: ['a', 'b'], settings, levels: { a: 6, b: 6 }, decks: { a: DECK, b: DECK.slice(0, 5) }, ...tools() });
    assert.deepEqual(state.levels, { a: 6, b: 2 });
    let own = 0;
    for (let i = 0; i < 3000 && !state.over; i++) {
      JSON.stringify(hanko.view(state, 'b'));
      if (state.phase === 'pick') hanko.act(state, state.turn, { pick: [...state.own.keys()].find((c) => !state.own[c]) }, tools());
      else if (state.phase === 'ask' && state.question.by === 'a') { own++; hanko.act(state, state.question.by, { answer: romaji(state.deckWords[state.question.word].kana), n: state.question.n }, tools()); } else hanko.timeUp(state, tools());
    }
    assert.ok(state.over && own > 0);
  });
});

it('shiritori stars your words, and suggests them', () => {
  const settings = { seconds: 10, lives: 2, min: 2, nouns: true, common: false };
  const decks = { a: dictionary.match([['猫', 'ねこ'], ['ネズミ', '']]), b: [] };
  const state = Object.assign(shiritori.start({ players: ['a', 'b'], settings, decks, ...tools() }), { order: ['a', 'b'], kana: 'ね' });
  shiritori.act(state, 'a', { pass: true }, tools());
  assert.equal(state.chain[0].example.deck, true);
  shiritori.act(state, 'b', { pass: true }, tools());
  assert.equal(state.chain[1].example.deck, false);
  state.kana = 'ね';
  shiritori.act(state, 'a', { word: '猫' }, tools());
  assert.equal(state.chain[2].deck, true);
});
