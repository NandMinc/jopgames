// Your deck: one of the presets in levels.js, with your own Anki cards mixed in if you add any.
// Your cards are read by this page and kept in this browser: no account, and nothing is stored on the server.
// A lobby is sent only words and readings, and forgets them when it closes.
import { button, el, fill } from './ui.js';
import { isKana } from './kana.js';
import { DECK_LEVEL, DEFAULT_LEVEL, LEAST_DECK, LEVELS, isLevel } from './levels.js';

const ANKI = 'http://127.0.0.1:8765'; // the AnkiConnect add-on, on the player's own computer
const KEY = 'deck';
export const MOST_SENT = 2000; // server/rooms.js has the same limit

// Field names, in lowercase letters only: "Vocabulary-Kanji" is vocabularykanji
const FIELDS = {
  word: ['word', 'expression', 'vocab', 'vocabulary', 'vocabularykanji', 'vocabkanji', 'targetword', 'wordkanji', 'kanji', '単語', 'front'],
  reading: ['reading', 'expressionreading', 'wordreading', 'vocabreading', 'vocabularyreading', 'vocabularykana', 'vocabkana', 'kana', '読み', '読み方'],
};

/** The first word in a field, without HTML, furigana, sound or spaces. '' if it isn't one Japanese word. */
export function tidy(html) {
  const text = String(html ?? '').replace(/<rt\b[^>]*>.*?<\/rt>/gis, '').replace(/<br\s*\/?>|<\/(?:div|p|li)>/gi, '、').replace(/<[^>]*>/g, '')
    .replace(/&[#a-z0-9]+;/gi, ' ').replace(/\[[^\]]*\]|（[^）]*）|\([^)]*\)/g, '').normalize('NFKC').replace(/[\s~〜]/g, '');
  const first = text.split(/[、,・/;]/).find(Boolean) ?? '';
  return /^[ぁ-ゖァ-ヺー々〆一-鿿㐀-䶿]{1,15}$/.test(first) ? first : '';
}
const kana = (text) => { const word = tidy(text); return word && isKana(word) ? word : ''; };

/** A note from Anki as [word, reading], or null if there's no word on it. */
export function wordFrom(fields) {
  const list = Object.entries(fields).map(([name, f]) => ({ name: name.toLowerCase().replace(/[^\p{L}]/gu, ''), value: f.value, order: f.order })).sort((a, b) => a.order - b.order);
  const named = (kind, read) => FIELDS[kind].map((name) => read(list.find((f) => f.name === name)?.value)).find(Boolean) ?? '';
  const word = named('word', tidy) || (list.map((f) => tidy(f.value)).find(Boolean) ?? '');
  return word ? [word, named('reading', kana)] : null;
}

/** Words from an Anki text export, or any list with a word at the start of each line. */
export function wordsFromText(text) {
  return unique(text.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#')).map((line) => {
    const cells = line.split(line.includes('\t') ? '\t' : /[,;、\s]+/).map((cell) => cell.replace(/^"|"$/g, ''));
    const at = cells.findIndex((cell) => tidy(cell));
    return at < 0 ? null : [tidy(cells[at]), cells.slice(at + 1).map(kana).find(Boolean) ?? ''];
  }));
}
/** Each word once, however many decks it's in. A card without a reading adds nothing if another card has one. */
export function unique(words) {
  const all = [...new Map(words.filter(Boolean).map((w) => [w.join(), w])).values()];
  const read = new Set(all.filter(([, reading]) => reading).map(([word]) => word));
  return all.filter(([word, reading]) => reading || !read.has(word));
}
/** Anki's search for these decks, or for every deck if none are named. */
export function searchFor(names, studied) {
  const decks = names.map((name) => `deck:"${name.replace(/["\\*_]/g, '\\$&')}"`);
  return `${decks.length ? `(${decks.join(' OR ')})` : 'deck:*'}${studied ? ' -is:new' : ''}`;
}

export function savedDeck() {
  try {
    const deck = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(deck?.words) && deck.words.length ? deck : null;
  } catch { return null; }
}

/** The preset you chose: its place in LEVELS. */
export function savedLevel() {
  // Until 2026-12-25 it was kept as `japanese`, in a list without Gaijin at the front
  const level = Number(localStorage.getItem('preset') ?? Number(localStorage.getItem('japanese') ?? NaN) + 1);
  return isLevel(level) && (level !== DECK_LEVEL || canPlayAlone()) ? level : DEFAULT_LEVEL;
}
const canPlayAlone = () => (savedDeck()?.words.length ?? 0) >= LEAST_DECK;

/** What a lobby gets: at most MOST_SENT words, a different mix each time if the deck is bigger. */
export function wordsToSend(deck, random = Math.random) {
  if (!deck) return [];
  if (deck.words.length <= MOST_SENT) return deck.words;
  return deck.words.map((w) => [random(), w]).sort((a, b) => a[0] - b[0]).slice(0, MOST_SENT).map(([, w]) => w);
}

async function anki(action, params = {}, ms = 30_000) {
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

async function connect() {
  const { permission, requireApikey } = await anki('requestPermission', {}, 120_000);
  if (permission !== 'granted') throw new Error('Anki didn’t allow this site. Try again and choose Yes in Anki’s popup.');
  if (requireApikey) throw new Error('Your AnkiConnect needs a key, which this site doesn’t ask for. Use a file or a list instead.');
  return (await anki('deckNames')).sort((a, b) => a.localeCompare(b));
}

async function readDecks(names, studied, progress) {
  const notes = await anki('findNotes', { query: searchFor(names, studied) });
  const words = [];
  for (let i = 0; i < notes.length; i += 250) {
    progress(i, notes.length);
    words.push(...(await anki('notesInfo', { notes: notes.slice(i, i + 250) })).map((note) => note.fields && wordFrom(note.fields)));
  }
  return unique(words);
}

const count = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'card' : 'cards'}`;
/** A deck in a few words: "Beginner + 812 cards". */
export const deckLabel = (level, cards) => (level === DECK_LEVEL || !cards ? LEVELS[level - 1].name : `${LEVELS[level - 1].name} + ${count(cards)}`);

/** Which deck is in use, with a button to change it or add cards. */
export function deckBar(changed) {
  const bar = el('div', { className: 'deck' });
  const draw = () => {
    const level = savedLevel();
    const cards = savedDeck()?.words.length ?? 0;
    fill(bar, el('span', { className: 'grow' }, el('strong', { textContent: `Deck: ${LEVELS[level - 1].name}` }), el('small', { textContent: cards ? `${level === DECK_LEVEL ? '' : 'plus '}${count(cards)} of yours` : LEVELS[level - 1].about })),
      button('Change', () => setup(() => { draw(); changed(); })));
  };
  draw();
  return bar;
}

function setup(changed) {
  const body = el('div');
  const problem = el('p', { className: 'problem', role: 'alert' });
  const dialog = el('dialog', { className: 'setup', ariaLabel: 'Your deck', onclose: () => dialog.remove() }, problem, body, el('div', { className: 'row' }, button('Done', () => dialog.close(), 'primary')));
  const working = (text) => { problem.textContent = ''; fill(body, el('h2', { textContent: text }), el('p', { className: 'quiet', role: 'status', textContent: ' ' })); return body.lastChild; };

  function save(name, words, decks = null) {
    if (!dialog.open) return;
    if (!words.length) { start(); problem.textContent = 'There were no Japanese words to use there.'; return; }
    try { localStorage.setItem(KEY, JSON.stringify({ name, decks, at: Date.now(), words })); } catch { start(); problem.textContent = 'This browser wouldn’t save it. Private windows and full storage can cause that.'; return; }
    changed();
    problem.textContent = '';
    fill(body, el('h2', { textContent: 'You’re set' }), el('p', { textContent: `${count(words.length)} from ${name}, ${savedLevel() === DECK_LEVEL ? 'and you play with only those' : `mixed into ${LEVELS[savedLevel() - 1].name}`}.` }),
      el('p', { className: 'quiet', textContent: 'Learned more since? Come back here to read the deck again.' }), button('Back to decks', start));
  }

  function start() {
    const deck = savedDeck();
    const list = el('textarea', { id: 'deck-list', rows: 4, lang: 'ja', placeholder: '食べる\n猫' });
    const file = el('input', { id: 'deck-file', type: 'file', accept: '.txt,.csv,.tsv,text/plain', onchange: async () => { if (file.files[0]) save(file.files[0].name, wordsFromText(await file.files[0].text())); } });
    const presets = LEVELS.map(({ name, about }, i) => (i + 1 !== DECK_LEVEL || canPlayAlone()) && el('label', {},
      el('input', { type: 'radio', name: 'preset', value: i + 1, checked: i + 1 === savedLevel(), onchange: () => { localStorage.setItem('preset', i + 1); changed(); } }), el('span', {}, el('strong', { textContent: name }), el('small', { textContent: about }))));
    fill(body, el('h2', { textContent: 'Your deck' }), el('div', { className: 'decks presets', role: 'radiogroup', ariaLabel: 'Decks' }, presets),
      el('h3', { textContent: deck ? `Your Anki cards: ${count(deck.words.length)} from ${deck.name}` : 'Add your Anki cards' }),
      el('p', { textContent: deck ? 'They’re mixed into the deck you choose above.' : 'Optional. They get mixed into the deck you choose above.' }),
      el('p', { className: 'quiet', textContent: 'On the computer with your Anki, open Anki first. Your browser may ask to reach apps on this device, then Anki asks if this site is allowed.' }),
      el('div', { className: 'row' }, button(deck ? 'Read from Anki again' : 'Connect to Anki', choose), deck && button('Remove my cards', () => { localStorage.removeItem(KEY); changed(); start(); })),
      el('p', { className: 'quiet', textContent: 'This site only reads. Your words stay in this browser, and a lobby you join gets just the words and readings until it closes.' }),
      el('details', { open: Boolean(problem.dataset.help) }, el('summary', { textContent: 'On a phone, or no AnkiConnect?' }),
        el('p', { textContent: 'In Anki on a computer: File, Export, “Notes in Plain Text”. Then choose that file here, on any device.' }),
        el('div', { className: 'row' }, el('label', { htmlFor: 'deck-file' }, 'File'), file),
        el('label', { htmlFor: 'deck-list' }, 'Or paste words, one on each line'), list,
        el('div', { className: 'row' }, button('Use these words', () => save('your list', wordsFromText(list.value))))));
  }

  async function choose() {
    working('Connecting to Anki…').textContent = 'Look for a question from your browser, then one from Anki. Anki’s may be behind this window.';
    try {
      const names = await connect();
      // Tick what was used last time. An empty list means all of them
      const before = savedDeck()?.decks;
      const boxes = names.map((name) => el('input', { type: 'checkbox', value: name, checked: Boolean(before && (!before.length || before.includes(name))), onchange: () => tally() }));
      const all = el('input', { type: 'checkbox', onchange: () => { for (const box of boxes) box.checked = all.checked; tally(); } });
      const pick = (box, label, className = '') => el('label', { className }, box, el('span', { textContent: label }));
      const use = button('', read, 'primary');
      function tally() {
        const ticked = boxes.filter((box) => box.checked).length;
        all.checked = ticked === boxes.length;
        all.indeterminate = ticked > 0 && ticked < boxes.length;
        use.disabled = !ticked;
        use.textContent = ticked > 1 ? `Use these ${ticked} decks` : 'Use this deck';
      }
      const studied = el('input', { id: 'deck-studied', type: 'checkbox', checked: true });
      fill(body, el('h2', { textContent: 'Which decks?' }), el('div', { className: 'decks', role: 'group', ariaLabel: 'Decks' }, pick(all, 'All my decks', 'all'), names.map((name, i) => pick(boxes[i], name))),
        el('p', { className: 'quiet', textContent: 'A word in more than one deck counts once. A deck includes the decks inside it.' }), el('div', { className: 'setting' }, el('label', { htmlFor: 'deck-studied', textContent: 'Only words I’ve started studying' }), studied),
        el('div', { className: 'row' }, use));
      tally();
      all.focus();
      async function read() {
        const ticked = all.checked ? [] : boxes.filter((box) => box.checked).map((box) => box.value);
        const label = !ticked.length ? 'all my decks' : ticked.length > 2 ? `${ticked.length} decks` : ticked.join(' and ');
        const status = working('Reading your cards…');
        try { save(label, await readDecks(ticked, studied.checked, (at, total) => { status.textContent = `${at.toLocaleString('en')} of ${total.toLocaleString('en')} notes`; }), ticked); } catch (e) { failed(e); }
      }
    } catch (e) { failed(e); }
  }
  function failed(error) {
    problem.dataset.help = 'yes';
    start();
    problem.textContent = error.unreachable ? 'Can’t reach Anki. Check that Anki is open, has the AnkiConnect add-on (code 2055492159), and that you allowed it when your browser asked. Some browsers, like Safari, may block this: use a file instead.' : error.message;
  }

  start();
  document.body.append(dialog);
  dialog.showModal();
}
