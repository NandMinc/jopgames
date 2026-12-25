// Your own words, from Anki. They're read by this page and kept in this browser: no account, and nothing is stored on the server.
// A lobby is sent only words and readings, and forgets them when it closes.
import { button, el, fill } from './ui.js';
import { isKana } from './kana.js';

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
const unique = (words) => [...new Map(words.filter(Boolean).map((w) => [w.join(), w])).values()];

export function savedDeck() {
  try {
    const deck = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(deck?.words) && deck.words.length ? deck : null;
  } catch { return null; }
}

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

async function readDeck(name, studied, progress) {
  const query = `${name === '*' ? 'deck:*' : `deck:"${name.replace(/["\\*_]/g, '\\$&')}"`}${studied ? ' -is:new' : ''}`;
  const notes = await anki('findNotes', { query });
  const words = [];
  for (let i = 0; i < notes.length; i += 250) {
    progress(i, notes.length);
    words.push(...(await anki('notesInfo', { notes: notes.slice(i, i + 250) })).map((note) => note.fields && wordFrom(note.fields)));
  }
  return unique(words);
}

const count = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'word' : 'words'}`;

/** One line that says which deck is in use, with a button to set it up. */
export function deckBar(changed = () => {}) {
  const bar = el('div', { className: 'deck' });
  const draw = () => {
    const deck = savedDeck();
    fill(bar, el('span', { className: 'grow' }, el('strong', { textContent: deck ? 'Your Anki deck' : 'Play with your own words' }),
      el('small', { textContent: deck ? `${count(deck.words.length)} from ${deck.name}` : 'Games can use the words in your Anki deck.' })),
    button(deck ? 'Change' : 'Use my Anki deck', () => setup(() => { draw(); changed(); })));
  };
  draw();
  return bar;
}

function setup(changed) {
  const body = el('div');
  const problem = el('p', { className: 'problem', role: 'alert' });
  const dialog = el('dialog', { className: 'setup', ariaLabel: 'Your Anki deck', onclose: () => dialog.remove() }, problem, body, el('div', { className: 'row' }, button('Close', () => dialog.close())));
  const working = (text) => { problem.textContent = ''; fill(body, el('h2', { textContent: text }), el('p', { className: 'quiet', role: 'status', textContent: ' ' })); return body.lastChild; };

  function save(name, words) {
    if (!dialog.open) return;
    if (!words.length) { start(); problem.textContent = 'There were no Japanese words to use there.'; return; }
    try { localStorage.setItem(KEY, JSON.stringify({ name, at: Date.now(), words })); } catch { start(); problem.textContent = 'This browser wouldn’t save it. Private windows and full storage can cause that.'; return; }
    changed();
    problem.textContent = '';
    fill(body, el('h2', { textContent: 'You’re set' }), el('p', { textContent: `${count(words.length)} from ${name}, kept in this browser.` }),
      el('p', { className: 'quiet', textContent: 'Learned more since? Come back here to read the deck again.' }));
  }

  function start() {
    const deck = savedDeck();
    const list = el('textarea', { id: 'deck-list', rows: 4, lang: 'ja', placeholder: '食べる\n猫' });
    const file = el('input', { id: 'deck-file', type: 'file', accept: '.txt,.csv,.tsv,text/plain', onchange: async () => { if (file.files[0]) save(file.files[0].name, wordsFromText(await file.files[0].text())); } });
    fill(body, el('h2', { textContent: 'Your Anki deck' }),
      el('p', { textContent: 'On the computer with your Anki, open Anki first. Your browser may ask to reach apps on this device, then Anki asks if this site is allowed.' }),
      el('div', { className: 'row' }, button('Connect to Anki', choose, 'primary'), deck && button('Stop using my deck', () => { localStorage.removeItem(KEY); changed(); dialog.close(); })),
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
      const select = el('select', { id: 'deck-name' }, el('option', { value: '*', textContent: 'All my decks' }), names.map((name) => el('option', { value: name, textContent: name })));
      const studied = el('input', { id: 'deck-studied', type: 'checkbox', checked: true });
      fill(body, el('h2', { textContent: 'Which deck?' }), select, el('div', { className: 'setting' }, el('label', { htmlFor: 'deck-studied', textContent: 'Only words I’ve started studying' }), studied),
        el('div', { className: 'row' }, button('Use this deck', async () => {
          const [name, label, only] = [select.value, select.selectedOptions[0].textContent, studied.checked];
          const status = working('Reading your deck…');
          try { save(label, await readDeck(name, only, (at, all) => { status.textContent = `${at.toLocaleString('en')} of ${all.toLocaleString('en')} notes`; })); } catch (e) { failed(e); }
        }, 'primary')));
      select.focus();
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
