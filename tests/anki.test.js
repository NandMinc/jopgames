import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addWords, example, pick } from '../site/anki.js';

const WORLD = { word: '世界', kana: 'せかい', english: 'world' };
/** Stands in for Anki. Never the real one: these add cards. */
function fakeAnki({ has = [], permission = 'granted', duplicate = false } = {}) {
  const calls = [];
  const ask = async (action, params) => {
    calls.push([action, params]);
    if (action === 'requestPermission') return { permission };
    if (action === 'findNotes') return has.includes(/^"\*:(.*)"$/.exec(params.query)[1]) ? [1] : [];
    if (action === 'deckNames') return ['Default', 'My deck'];
    if (action === 'modelNames') return ['Basic'];
    if (action === 'addNote' && duplicate) throw new Error('Anki said: cannot create note because it is a duplicate');
    return 1;
  };
  return { ask, of: (action) => calls.filter(([a]) => a === action).map(([, params]) => params) };
}
const FORMAT = { type: 'term', deck: 'Mining', model: 'Mine', fields: { Expression: { value: '{expression}' }, Reading: { value: '{reading}' }, Audio: { value: '{audio}' }, Meaning: { value: '{glossary}' }, Sentence: { value: '{clipboard-text}' }, Extra: { value: '' } } };
function fakeYomitan(entries, asked = []) {
  return async (path, body) => {
    asked.push([path, body]);
    if (path === 'ankiCardFormats') return [{ type: 'kanji' }, FORMAT];
    const fields = entries.slice(0, body.maxEntries).map(([expression, reading]) => ({ expression, reading, audio: `[sound:${expression}.ogg]`, glossary: '<div data-sc-content="example-sentence-a"><ruby>世界<rt>せかい</rt></ruby>は&lt;広い</div>' }));
    return { fields, dictionaryMedia: [{ ankiFilename: 'unused.png', content: 'x' }], audioMedia: body.includeMedia ? [{ ankiFilename: `${entries[fields.length - 1][0]}.ogg`, content: 'abc' }] : [] };
  };
}
const off = async () => { throw new TypeError('fetch failed'); };

describe('missed words to Anki', () => {
  it('makes the card Yomitan would, with its sound', async () => {
    const anki = fakeAnki();
    const { added } = await addWords([WORLD], { ask: anki.ask, look: fakeYomitan([['世', 'よ'], ['世界', 'せかい']]) });
    assert.deepEqual(added, [WORLD]);
    assert.deepEqual(anki.of('addNote'), [{ note: { deckName: 'Mining', modelName: 'Mine', tags: ['jopgames'],
      fields: { Expression: '世界', Reading: 'せかい', Audio: '[sound:世界.ogg]', Meaning: '<div data-sc-content="example-sentence-a"><ruby>世界<rt>せかい</rt></ruby>は&lt;広い</div>', Sentence: '世界は&lt;広い', Extra: '' } } }]);
    assert.deepEqual(anki.of('storeMediaFile'), [{ filename: '世界.ogg', data: 'abc' }]);
    assert.equal(anki.of('createDeck').length, 0);
  });
  it('makes plain cards in its own deck without Yomitan', async () => {
    const anki = fakeAnki();
    await addWords([{ ...WORLD, english: 'world <b>' }], { ask: anki.ask, look: off });
    assert.deepEqual([anki.of('createDeck'), anki.of('createModel')[0].inOrderFields], [[{ deck: 'jopgames' }], ['Word', 'Reading', 'Meaning']]);
    assert.deepEqual(anki.of('addNote')[0].note, { deckName: 'jopgames', modelName: 'jopgames', fields: { Word: '世界', Reading: 'せかい', Meaning: 'world &lt;b&gt;' }, tags: ['jopgames'] });
  });
  it('puts them in the deck you chose, with or without Yomitan', async () => {
    for (const [look, model] of [[off, 'jopgames'], [fakeYomitan([['世界', 'せかい']]), 'Mine']]) {
      const anki = fakeAnki();
      await addWords([WORLD], { deck: 'My deck', ask: anki.ask, look });
      assert.deepEqual([anki.of('addNote')[0].note.deckName, anki.of('addNote')[0].note.modelName, anki.of('createDeck')], ['My deck', model, []]);
    }
    const anki = fakeAnki();
    await assert.rejects(addWords([WORLD], { deck: 'Gone', ask: anki.ask, look: off }), /no deck called “Gone”/);
    assert.equal(anki.of('addNote').length, 0);
  });
  it('leaves out words Anki has, also under their kanji', async () => {
    const anki = fakeAnki({ has: ['世界'] });
    const words = [WORLD, { word: 'せかい', kana: 'せかい', english: 'world' }];
    const { added, had } = await addWords(words, { ask: anki.ask, look: fakeYomitan([['世界', 'せかい']]) });
    assert.deepEqual([added, had, anki.of('addNote'), anki.of('storeMediaFile')], [[], words, [], []]);
    assert.deepEqual((await addWords([WORLD], { ask: fakeAnki({ duplicate: true }).ask, look: off })).had, [WORLD]);
  });
  it('never guesses between words that sound the same', async () => {
    const entries = (...list) => list.map(([expression, reading]) => ({ expression, reading }));
    assert.equal(pick(entries(['端', 'はし'], ['橋', 'はし']), { word: 'はし', kana: 'はし' }), -1);
    assert.equal(pick(entries(['せかい', 'せかい'], ['世界', 'せかい'], ['背', 'せ']), { word: 'せかい', kana: 'せかい' }), 1);
    const bridges = [{ expression: '端', reading: 'はし', glossary: '<li>edge</li>' }, { expression: '橋', reading: 'はし', glossary: '<li>bridge</li>' }];
    assert.deepEqual([pick(bridges, { word: 'はし', kana: 'はし', english: 'a bridge (over water)' }), pick(bridges, { word: 'はし', kana: 'はし', english: 'chopsticks' })], [1, -1]);
    assert.equal(pick([{ expression: 'なるほど', reading: '' }, { expression: '成る程', reading: 'なるほど', glossary: '<span title="word usually written using kana alone">kana</span> I see' }], { word: 'なるほど', kana: 'なるほど', english: 'I see' }), 0);
    assert.equal(pick(entries(['キス', ''], ['期す', 'きす']), { word: 'キス', kana: 'キス' }), 0);
    assert.equal(pick(entries(['辛い', 'つらい'], ['辛い', 'からい']), { word: '辛い', kana: 'からい' }), 1);
    const bye = fakeAnki();
    await addWords([{ word: 'さようなら', kana: 'さようなら', english: 'goodbye' }], { ask: bye.ask, look: async (path) => (path === 'ankiCardFormats' ? [FORMAT] : { fields: [{ expression: '左様なら', reading: 'さようなら', audio: '', glossary: '<i title="word usually written using kana alone">kana</i> goodbye' }] }) });
    assert.equal(bye.of('addNote')[0].note.fields.Expression, 'さようなら');
    const anki = fakeAnki();
    await addWords([{ word: 'はし', kana: 'はし', english: 'bridge' }], { ask: anki.ask, look: fakeYomitan([['端', 'はし'], ['橋', 'はし']]) });
    assert.deepEqual(anki.of('addNote')[0].note.fields, { Expression: 'はし', Reading: 'はし', Audio: '', Meaning: 'bridge', Sentence: '', Extra: '' });
    assert.equal(example('<p>none</p>'), '');
  });
  it('adds nothing if Anki says no', async () => {
    const anki = fakeAnki({ permission: 'denied' });
    await assert.rejects(addWords([WORLD], { ask: anki.ask, look: off }), /didn’t allow/);
    assert.equal(anki.of('addNote').length, 0);
  });
});
