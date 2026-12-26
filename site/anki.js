// Talks to Anki on the player's own computer, and puts words they missed in it. Nothing here goes through the server.
// Cards come out as Yomitan would make them if its API is on (the player's own deck, note type and audio). Otherwise they're
// plain cards in a deck of our own, so there's nothing to set up either way.
import { toHiragana } from './kana.js';
import { button, el, fill } from './ui.js';

const ANKI = 'http://127.0.0.1:8765'; // the AnkiConnect add-on
const YOMITAN = 'http://127.0.0.1:19633'; // github.com/yomidevs/yomitan-api

export async function anki(action, params = {}, ms = 30_000) {
  let response;
  try {
    // Plain text, as AnkiConnect expects. A longer wait for the permission popups, which people have to read
    response = await fetch(ANKI, { method: 'POST', body: JSON.stringify({ action, version: 6, params }), signal: AbortSignal.timeout(ms) });
  } catch {
    throw Object.assign(new Error('Can’t reach Anki.'), { unreachable: true });
  }
  const { result, error } = await response.json();
  if (error) throw new Error(`Anki said: ${error}`);
  return result;
}
/** Asks to use Anki. Anki only shows its question the first time. */
export async function allow(ask = anki) {
  const { permission, requireApikey } = await ask('requestPermission', {}, 120_000);
  if (permission !== 'granted') throw new Error('Anki didn’t allow this site. Try again and choose Yes in Anki’s popup.');
  if (requireApikey) throw new Error('Your AnkiConnect needs a key, which this site doesn’t ask for.');
}
export const ANKI_HELP = [
  'Anki has to be open on this computer.',
  'It needs the AnkiConnect add-on. In Anki: Tools, Add-ons, Get Add-ons, code 2055492159. Then restart Anki.',
  'Anki asks if this site is allowed. Its question may be behind this window.',
  'Your browser may ask too. If you said no, allow it in the site settings, next to the address.',
];

async function yomitan(path, body = {}, ms = 30_000) {
  const response = await fetch(`${YOMITAN}/${path}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (!response.ok) throw new Error('Yomitan couldn’t make that card.');
  return response.json();
}

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MARKER = /\{([\p{L}\p{N}_-]+)\}/gu;

const inKana = (entry) => /usually written using kana/.test(entry.glossary ?? '');

/** Which of Yomitan's entries is this word? -1 if that isn't clear: a wrong card is worse than a plain one. */
export function pick(entries, { word, kana, english = '' }) {
  const same = entries.map(({ expression, reading, glossary = '' }, at) => ({ at, term: expression, reading: toHiragana(reading || expression), says: glossary.replace(/<[^>]+>/g, ' ').toLowerCase() })).filter((e) => e.reading === toHiragana(kana));
  const exact = same.find((e) => e.term === word);
  if (/\p{Script=Han}/u.test(word) || (exact && /[ァ-ヺ]/.test(word))) return exact?.at ?? -1;
  // Beginners' words are in kana, and a dictionary has them under their kanji. Of words that sound the same, the meaning tells which
  const kanji = [...new Map(same.filter((e) => /\p{Script=Han}/u.test(e.term)).reverse().map((e) => [e.term, e])).values()].reverse();
  const meanings = english.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;]/).map((m) => m.trim().replace(/^(to|a|an|the) /, '')).filter(Boolean);
  const means = (e) => meanings.some((m) => new RegExp(`(?<![a-z])${m.replace(/[^a-z0-9 ]/g, '.')}(?![a-z])`).test(e.says));
  const found = kanji.find(means) ?? (kanji.length === 1 ? kanji[0] : null);
  if (!found) return kanji.length ? -1 : exact?.at ?? -1;
  return exact && inKana(entries[found.at]) ? exact.at : found.at;
}

/** The first example sentence in a dictionary entry, as plain text. */
export function example(glossary = '') {
  const html = /data-sc-content="example-sentence-a"[^>]*>([\s\S]*?)<\/div>/.exec(glossary)?.[1] ?? '';
  return html.replace(/<(rt|rp)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, '’').replace(/&amp;/g, '&').trim();
}

/** Yomitan only sees the word by itself, so what's around it comes from the example sentence. */
async function around(sentence, term, markers, look) {
  const at = sentence.indexOf(term);
  const words = markers.some((m) => m.startsWith('sentence-furigana')) && sentence ? (await look('tokenize', { text: sentence, scanLength: 16 }))[0]?.content ?? [] : [];
  const text = escape(sentence);
  return {
    sentence: text, 'clipboard-text': text, 'popup-selection-text': '', 'clipboard-image': '', screenshot: '', url: '', 'document-title': 'jopgames',
    'cloze-prefix': at < 0 ? '' : escape(sentence.slice(0, at)), 'cloze-body': at < 0 ? '' : escape(term), 'cloze-suffix': at < 0 ? '' : escape(sentence.slice(at + term.length)),
    'sentence-furigana': words.map((w) => `<span class="term">${w.map((s) => (s.reading ? `<ruby>${escape(s.text)}<rt>${escape(s.reading)}</rt></ruby>` : escape(s.text))).join('')}</span>`).join(''),
    'sentence-furigana-plain': words.flat().map((s) => (s.reading ? ` ${escape(s.text)}[${escape(s.reading)}]` : escape(s.text))).join('').trimStart(),
  };
}

/** The deck the player chose for words they miss, or '' to leave it to Yomitan, or our own deck. */
export const cardDeck = () => localStorage.getItem('ankiDeck') ?? '';
export const setCardDeck = (name) => (name ? localStorage.setItem('ankiDeck', name) : localStorage.removeItem('ankiDeck'));

async function yomitanCard(format, { word, kana, english }, look) {
  const markers = [...new Set(Object.values(format.fields).flatMap(({ value }) => [...value.matchAll(MARKER)].map((m) => m[1])))];
  const { fields: entries } = await look('ankiFields', { text: word, type: 'term', markers: ['expression', 'reading', 'glossary'], includeMedia: false });
  const at = pick(entries, { word, kana, english });
  let values;
  let media = [];
  if (at < 0) { // the game knows what it asked, so it fills in what it can
    values = { expression: escape(word), reading: escape(kana), furigana: word === kana ? escape(word) : `<ruby>${escape(word)}<rt>${escape(kana)}</rt></ruby>`, 'furigana-plain': word === kana ? escape(word) : `${escape(word)}[${escape(kana)}]` };
    for (const m of markers) if (m.startsWith('glossary')) values[m] = escape(english);
  } else {
    const made = await look('ankiFields', { text: word, type: 'term', markers: [...new Set([...markers, 'expression', 'glossary'])], maxEntries: at + 1, includeMedia: true });
    values = made.fields[at];
    media = [...(made.dictionaryMedia ?? []), ...(made.audioMedia ?? [])];
  }
  let term = at < 0 ? word : entries[at].expression;
  if (at >= 0 && term !== word && inKana(entries[at])) { // さようなら, not 左様なら
    term = word;
    values = { ...values, expression: escape(word), furigana: escape(word), 'furigana-plain': escape(word) };
  }
  values = { ...values, ...await around(example(at < 0 ? '' : values.glossary), term, markers, look) };
  const fields = Object.fromEntries(Object.entries(format.fields).map(([name, { value }]) => [name, value.replace(MARKER, (_, m) => values[m] ?? '')]));
  const html = Object.values(fields).join('\n');
  return { term, note: { deckName: format.deck, modelName: format.model, fields, tags: ['jopgames'] }, media: media.filter((m) => html.includes(m.ankiFilename)) };
}

const OURS = 'jopgames';
/** Our note type, and our deck unless the cards go to another. */
async function ourOwn(ask, deck) {
  if (!deck) await ask('createDeck', { deck: OURS });
  if ((await ask('modelNames')).includes(OURS)) return;
  await ask('createModel', {
    modelName: OURS, inOrderFields: ['Word', 'Reading', 'Meaning'],
    css: '.card { font-family: sans-serif; font-size: 24px; text-align: center; } .word { font-size: 56px; }',
    cardTemplates: [{ Name: 'Word', Front: '<div class="word" lang="ja">{{Word}}</div>', Back: '{{FrontSide}}<hr id="answer"><div lang="ja">{{Reading}}</div>{{Meaning}}' }],
  });
}

/** Adds words ({ word, kana, english }) to Anki, in `deck` if one is given, leaving out ones it already has. Says which were added, and which it had. */
export async function addWords(words, { deck = '', ask = anki, look = yomitan, progress = () => {} } = {}) {
  await allow(ask);
  if (deck && !(await ask('deckNames')).includes(deck)) throw new Error(`Anki has no deck called “${deck}” now. Choose another at the top of the page: Change, then Words I miss.`);
  const format = await look('ankiCardFormats', {}, 4000).then((all) => all.find((f) => f.type === 'term'), () => null);
  if (!format) await ourOwn(ask, deck);
  const has = async (term) => (await ask('findNotes', { query: `"*:${term}"` })).length > 0; // a whole field, on any kind of note
  const done = { added: [], had: [] };
  for (const [i, w] of words.entries()) {
    progress(i + 1, words.length);
    if (await has(w.word)) { done.had.push(w); continue; }
    const { term, note, media } = format ? await yomitanCard(format, w, look)
      : { term: w.word, note: { deckName: deck || OURS, modelName: OURS, fields: { Word: escape(w.word), Reading: escape(w.kana), Meaning: escape(w.english) }, tags: ['jopgames'] }, media: [] };
    if (deck) note.deckName = deck;
    if (term !== w.word && await has(term)) { done.had.push(w); continue; }
    for (const { ankiFilename, content } of media) await ask('storeMediaFile', { filename: ankiFilename, data: content });
    try { await ask('addNote', { note }); done.added.push(w); } catch (error) { if (!/duplicate/i.test(error.message)) throw error; done.had.push(w); }
  }
  return done;
}

/** For a game's list of missed words: a button that adds them to Anki, and a switch to do it by itself. Call `show` with the player's words. */
export function wordsToAnki() {
  const settled = new Map(); // word to 'added' or 'had'
  let words = [];
  let busy = false;
  const box = el('div', { className: 'to-anki', hidden: true });
  const says = el('span', { role: 'status' });
  const add = button('', () => run());
  const auto = el('input', { type: 'checkbox', role: 'switch', checked: localStorage.autoAnki === 'on', onchange: () => { localStorage.autoAnki = auto.checked ? 'on' : 'off'; if (auto.checked) run(); } });
  fill(box, add, el('label', {}, auto, 'Add automatically'), says);
  const left = () => words.filter((w) => !settled.has(w.word));
  function draw() {
    const n = left().length;
    box.hidden = !words.length;
    add.hidden = !n;
    add.disabled = busy;
    add.textContent = `Add ${n === 1 ? 'this word' : `these ${n} words`} to Anki`;
  }
  async function run() {
    const todo = left();
    if (busy || !todo.length) return;
    busy = true;
    draw();
    says.textContent = 'Connecting to Anki…';
    let failed = false;
    const deck = cardDeck();
    try {
      const { added, had } = await addWords(todo, { deck, progress: (at, of) => { says.textContent = `Adding ${at} of ${of}…`; } });
      for (const w of added) settled.set(w.word, 'added');
      for (const w of had) settled.set(w.word, 'had');
      says.textContent = [added.length && `Added ${added.length} to ${deck || 'Anki'}.`, had.length && `You already had ${added.length ? had.length : had.length === 1 ? 'it' : `all ${had.length}`}.`].filter(Boolean).join(' ');
    } catch (error) {
      failed = true;
      fill(says, error.unreachable ? 'Can’t reach Anki. Is it open? ' : `${error.message} `, error.unreachable && button('More help', help, 'text-link'));
    }
    busy = false;
    draw();
    if (!failed && auto.checked) run(); // more came in meanwhile
  }
  function help() {
    const dialog = el('dialog', { className: 'setup', ariaLabel: 'Can’t reach Anki?', onclose: () => dialog.remove() }, el('h2', { textContent: 'Can’t reach Anki?' }),
      el('ol', { className: 'help' }, ANKI_HELP.map((textContent) => el('li', { textContent }))), button('Got it', () => dialog.close(), 'primary'));
    document.body.append(dialog);
    dialog.showModal();
  }
  return {
    box,
    show(list) {
      words = list ?? [];
      if (!busy && left().length) says.textContent = '';
      draw();
      if (auto.checked) run();
    },
  };
}
