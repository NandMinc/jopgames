import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import hanko from '../games/hanko/game.js';
import { LEVELS as QUESTIONS, WORDS, byTheme, deckWord, makeQuestion, themeOf } from '../games/hanko/questions.js';
import { sortWord } from '../games/hanko/themes.js';
import { THEMES } from '../site/themes.js';
import shiritori from '../games/shiritori/game.js';
import { openDictionary } from '../server/dictionary.js';
import { LIMITS, makeRooms } from '../server/rooms.js';
import { romaji } from '../site/kana.js';
import { cardLevel, rate, suited } from '../server/difficulty.js';
import { pieces, reader } from '../scripts/frequency.js';
import { howCommon } from '../site/frequency.js';
import { MOST_SENT, describe as describeRating, searchFor, tidy, unique, upgrade, withDecks, wordFrom, wordsFromText, wordsToSend } from '../site/deck.js';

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
    assert.equal(searchFor('My "VN"_*', true), 'deck:"My \\"VN\\"\\_\\*" -is:new');
    assert.equal(searchFor('A', false, ['A', 'A::B', 'AB', 'C']), 'deck:"A" -deck:"A::B"'); // A::B is read by itself
    assert.deepEqual(unique([['猫', ''], ['猫', 'ねこ'], null, ['猫', 'ねこ'], ['辛い', 'からい'], ['辛い', 'つらい'], ['水', '']]), [['猫', 'ねこ'], ['辛い', 'からい'], ['辛い', 'つらい'], ['水', '']]);
  });
  it('keeps decks apart, and replaces one that’s added again', () => {
    const deck = (name, from, ...words) => ({ name, from, words: words.map((w) => [w, '']) });
    const had = [deck('A', 'anki', '猫'), deck('B', 'anki', '犬'), deck('A', 'file', '水')];
    assert.deepEqual(withDecks(had, [deck('A', 'anki', '山'), deck('Empty', 'anki')]), [had[1], had[2], deck('A', 'anki', '山')]);
  });
  it('takes over the cards someone already had', () => {
    const old = upgrade({ name: 'A and B', decks: ['A', 'B'], at: 5, words: [['猫', '']] });
    assert.deepEqual([old.on, old.at, old.decks[0].name, old.decks[0].from, old.decks[0].words], [true, 5, 'A and B', 'anki', [['猫', '']]]);
    assert.deepEqual(withDecks(old.decks, [{ name: 'A', from: 'anki', words: [['山', '']] }]).map((d) => d.name), ['A']);
    assert.equal(withDecks(old.decks, [{ name: 'x.txt', from: 'file', words: [['山', '']] }]).length, 2);
    assert.deepEqual([upgrade(null), upgrade({}), upgrade(old)], [null, null, old]);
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

it('cuts a long meaning short, but never inside brackets', () => {
  const short = (meaning) => deckWord({ id: 1, word: '停車', reading: 'ていしゃ', meaning }).english;
  assert.deepEqual([short('stopping (of a train, car, etc.), halt, stop; other'), short('a, b, c')], ['stopping (of a train, car, etc.), halt', 'a, b']);
});

describe('what a card is about', () => {
  it('sorts words by their meaning', () => {
    const cards = {
      food: ['親子丼', '味噌汁', '食パン', '洋菓子'], thing: ['万年筆', '座布団', '新聞紙', '冷凍機'], place: ['小学校', '県庁', '売店', '練習場'], life: ['金魚', '太陽', '子猫', '地中海'],
      act: ['投げ捨てる', '狩る', '自動運転', '盗む'], mind: ['警備員', '裁判官', '親友', '愛する'], idea: ['江戸時代', '可能', '言語学', '手数料', '平凡', '簡単', '一般', '単純'],
    };
    for (const [theme, words] of Object.entries(cards)) for (const word of words) {
      const [id] = dictionary.match([[word, '']]);
      assert.equal(themeOf(dictionary.byIds([id])[0]), theme, word);
    }
  });
  it('has a picture for every theme', () => {
    const art = readFileSync(new URL('../site/theme-art.js', import.meta.url), 'utf8');
    for (const theme of Object.keys(THEMES)) assert.match(art, new RegExp(`^  ${theme}: \`<`, 'm'), theme);
  });
  it('mostly agrees with how we sorted our own', () => {
    const rows = WORDS.flatMap((w) => dictionary.byIds(dictionary.match([[w.word, w.kana]])).map((row) => [w.theme, sortWord(row)]));
    assert.ok(rows.filter(([ours, theirs]) => ours === theirs).length / rows.length > 0.65);
    assert.deepEqual(new Set(rows.map(([, theme]) => theme)), new Set(Object.keys(THEMES)));
  });
});

describe('how hard a deck is', () => {
  const ids = dictionary.match([['猫', 'ねこ'], ['水', 'みず'], ['図書館', ''], ['矛盾', ''], ['檸檬', ''], ['濠太剌利', '']]);
  const words = (level) => dictionary.byIds(suited(level, ids, dictionary)).map((w) => w.word);
  it('goes by our own lists first, then by how often a word is written', () => {
    assert.deepEqual([{ word: '卵', rank: 90_000 }, { word: 'x', rank: 500 }, { word: 'x', rank: 5000 }, { word: 'x', rank: 15_000 }, { word: 'x', rank: 50_000 }, { word: 'x', rank: null, common: false }, { word: 'x', rank: null, common: true }].map(cardLevel), [2, 2, 3, 4, 5, 5, 3]);
    const { level, counts } = rate(ids, dictionary);
    assert.ok(level >= 2 && counts[2] >= 3 && counts[5] >= 2);
    assert.equal(Object.values(counts).reduce((a, b) => a + b), ids.length);
    assert.deepEqual(rate([], dictionary), { level: null, counts: { 2: 0, 3: 0, 4: 0, 5: 0 } });
  });
  it('uses only cards at the preset’s level or harder', () => {
    for (const level of [1, 2, 6]) assert.equal(words(level).length, ids.length, level);
    for (const level of [3, 4, 5]) assert.ok(dictionary.byIds(suited(level, ids, dictionary)).every((w) => cardLevel(w) >= level), level);
    assert.ok(!words(3).includes('猫') && !words(4).includes('矛盾'));
    assert.ok(words(3).includes('矛盾') && words(5).includes('檸檬') && words(5).includes('濠太剌利'));
  });
  it('sees through rare words made of easy ones, and never asks a Kanji Mans for kana', () => {
    const kept = (...list) => { const found = dictionary.match(list.map((w) => [w, ''])); assert.equal(found.length, list.length); return suited(5, found, dictionary).length; };
    assert.equal(kept('電子レンジ', '横断歩道', '九つ', '天気予報', '親子丼', 'シクラメン'), 0);
    assert.equal(kept('五月雨', '顰蹙', '齟齬', '忖度', '軋轢'), 5);
  });
  it('gives Kanji Mans only obscure words of ours', () => {
    const ours = WORDS.filter((w) => QUESTIONS[5].words.includes(w.level)).map((w) => w.word);
    assert.ok(ours.length > 200 && !['自信', '天国', '制服', '楽しむ'].some((w) => ours.includes(w)));
  });
  it('says so in the deck window', () => {
    const about = describeRating({ level: 3, counts: { 2: 50, 3: 30, 4: 20, 5: 0 } }, 1000);
    assert.deepEqual([about.name, about.parts.map((p) => `${p.name} ${p.percent}`), [3, 4, 5, 6].map(about.out)], ['Intermediate', ['Beginner 50', 'Intermediate 30', 'Hard 20'], [500, 800, 1000, 0]]);
    assert.equal(describeRating(rate([], dictionary), 5).name, null);
  });
  it('is left out of Hanko’s questions and shown to a lobby only as a rating', () => {
    const settings = { rounds: 1, seconds: 10, size: 5, goal: 4, headstart: true };
    const state = hanko.start({ players: ['a', 'b'], settings, levels: { a: 5, b: 2 }, decks: { a: ids, b: ids }, now: 0, random: Math.random, dictionary });
    assert.deepEqual([state.decks.a, state.decks.b], [suited(5, ids, dictionary), ids]);
    let time = 0;
    const rooms = makeRooms({ games: new Map([['hanko', hanko]]), tools: { dictionary }, now: () => time });
    const { themes, ...rated } = rooms.rate({ words: [['猫', 'ねこ']] });
    assert.deepEqual(rated, { level: 2, counts: { 2: 1, 3: 0, 4: 0, 5: 0 } });
    assert.deepEqual([Object.keys(themes).sort(), themes.life, themes.food], [Object.keys(THEMES).sort(), { cards: 1, some: ['猫'] }, { cards: 0, some: [] }]);
    assert.throws(() => rooms.rate({ words: [] }), { status: 429 });
    time = 5000;
    assert.throws(() => rooms.rate({ words: 'x' }), /can’t be used/);
    rooms.stop();
  });
  it('counts verbs in all their forms, and says how common a word is', () => {
    assert.deepEqual([pieces('食べる', ['v1']), pieces('高い', ['adj-i']), pieces('猫', ['n'])], [['食べる', '食べ'], ['高い', '高く', '高かっ', '高けれ'], ['猫']]);
    const f = reader([{ format: 'cB', version: 1 }, [], ...Array(99).fill([]), ['食べ', '映画', '館'], ...Array(99).fill([]), ['食べる']]);
    assert.ok(Math.abs(f('食べる', ['v1']).f - 0.11) < 1e-9 && f('映画館').guess && f('映画館').f < 0.01 && f('ない館').f === 0);
    assert.deepEqual([howCommon({ rank: 203, common: true }).label, howCommon({ rank: 27_588 }).label, howCommon({ rank: null, common: false }).label], ['Very common · #203', 'Uncommon · #27,588', 'Not ranked, probably rare']);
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
  it('mixes your cards into a preset, each once and on squares of its theme, but never into a challenge', () => {
    const themes = byTheme(DECK, dictionary);
    assert.deepEqual(Object.values(themes).flat().sort(), [...DECK].sort());
    for (const level of [1, 2, 3, 4, 5]) for (const theme of ['food', 'thing', 'idea']) {
      const used = [];
      const own = [];
      for (let i = 0; i < Math.max(200, themes[theme].length * 6); i++) {
        const q = makeQuestion({ theme, level, attack: false, used, deck: DECK, random: Math.random, dictionary });
        used.push(q.word);
        if (!q.own) { assert.equal(WORDS[q.word].theme, theme); continue; }
        own.push(q.word);
        assert.equal(q.own.theme, theme);
        assert.equal(q.ask, level <= 2 ? 'mean' : 'type');
        if (level <= 2) assert.deepEqual([q.options.length, q.options[q.right].text], [4, q.own.english]);
      }
      assert.deepEqual([own.length, new Set(own).size], [themes[theme].length, themes[theme].length]);
      for (let i = 0; i < 20; i++) assert.ok(!makeQuestion({ theme, level, attack: true, used: [], deck: DECK, random: Math.random, dictionary }).own);
    }
  });
  it('asks a card from another theme only once this one has run out', () => {
    const [sushi, cat] = dictionary.match([['寿司', ''], ['猫', '']]);
    const ask = (used) => makeQuestion({ theme: 'food', level: 6, attack: false, used, deck: [cat, sushi], random: Math.random, dictionary }).own;
    for (let i = 0; i < 20; i++) assert.deepEqual([ask([]).word, ask([`deck${sushi}`]).word, ask([`deck${sushi}`]).theme], ['寿司', '猫', 'life']);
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
