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
/** Anki's search for one deck, without any decks inside it that are read by themselves. */
export function searchFor(name, studied, apart = []) {
  const deck = (x) => `deck:"${x.replace(/["\\*_]/g, '\\$&')}"`;
  return [deck(name), ...apart.filter((x) => x.startsWith(`${name}::`)).map((x) => `-${deck(x)}`), studied && '-is:new'].filter(Boolean).join(' ');
}

/** What the browser keeps, as { on, at, decks: [{ name, from, words }] }. `from` is anki, file or list. Until 2026-12-25 all decks were one heap of words. */
export function upgrade(kept) {
  if (!Array.isArray(kept?.words)) return Array.isArray(kept?.decks) ? kept : null;
  return { on: true, at: kept.at, decks: [{ name: kept.name, from: kept.decks ? 'anki' : 'file', words: kept.words, heap: kept.decks ?? undefined }] };
}
/** The decks you have after adding some. One that was there before is replaced, and so is an old heap once Anki is read again. */
export function withDecks(decks, added) {
  const again = added.some((d) => d.from === 'anki');
  const same = (a, b) => a.name === b.name && a.from === b.from;
  return [...decks.filter((d) => !(again && d.heap) && !added.some((x) => same(x, d))), ...added].filter((d) => d.words.length);
}

/** Your own decks, or null if you have none. They may be switched off: `deckInUse` is what games get. */
export function savedDeck() {
  try {
    const kept = upgrade(JSON.parse(localStorage.getItem(KEY)));
    return kept?.decks.length ? { ...kept, words: unique(kept.decks.flatMap((d) => d.words)) } : null;
  } catch { return null; }
}
export function deckInUse() {
  const deck = savedDeck();
  return deck?.on ? deck : null;
}

/** The preset you chose: its place in LEVELS. */
export function savedLevel() {
  // Until 2026-12-25 it was kept as `japanese`, in a list without Gaijin at the front
  const level = Number(localStorage.getItem('preset') ?? Number(localStorage.getItem('japanese') ?? NaN) + 1);
  return isLevel(level) && (level !== DECK_LEVEL || canPlayAlone()) ? level : DEFAULT_LEVEL;
}
const canPlayAlone = () => (deckInUse()?.words.length ?? 0) >= LEAST_DECK;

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

/** Each deck by itself, so any of them can be removed later. */
async function readDecks(names, studied, progress) {
  const found = [];
  for (const name of names) found.push({ name, notes: await anki('findNotes', { query: searchFor(name, studied, names) }) });
  const total = found.reduce((sum, { notes }) => sum + notes.length, 0);
  const decks = [];
  let done = 0;
  for (const { name, notes } of found) {
    const words = [];
    for (let i = 0; i < notes.length; i += 250) {
      progress(done, total);
      const some = notes.slice(i, i + 250);
      words.push(...(await anki('notesInfo', { notes: some })).map((note) => note.fields && wordFrom(note.fields)));
      done += some.length;
    }
    decks.push({ name, from: 'anki', words: unique(words) });
  }
  return decks;
}

const count = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'card' : 'cards'}`;
/** A deck in a few words: "Beginner + 812 cards". */
export const deckLabel = (level, cards) => (level === DECK_LEVEL || !cards ? LEVELS[level - 1].name : `${LEVELS[level - 1].name} + ${count(cards)}`);

/** What's in play, to tell if it changed: the preset, if the game uses one, and your cards. */
export function deckKey(levels) {
  const cards = deckInUse()?.decks.map((d) => [d.name, d.from, d.words.length]) ?? [];
  return JSON.stringify([levels ? savedLevel() : null, cards]);
}

/** Which deck is in use, with a button to change it or add cards. `note` gives a message to show in the deck window, or ''. */
export function deckBar(changed, note) {
  const bar = el('div', { className: 'deck' });
  const draw = () => {
    const level = savedLevel();
    const { name, about } = LEVELS[level - 1];
    const cards = deckInUse()?.words.length;
    fill(bar, el('span', { className: 'grow' }, el('strong', { textContent: `Deck: ${name}` }), el('small', { textContent: !cards ? about : level === DECK_LEVEL ? count(cards) : `plus ${count(cards)} of yours` })),
      button('Change', () => setup(() => { draw(); changed(); }, note)));
  };
  draw();
  return bar;
}

/** Tick boxes for a list of decks, with one for all of them. `act` gets the numbers of the ticked ones. */
function deckPicker(labels, ticked, verb, act) {
  const boxes = labels.map((_, i) => el('input', { type: 'checkbox', checked: ticked(i), onchange: () => tally() }));
  const all = el('input', { type: 'checkbox', onchange: () => { for (const box of boxes) box.checked = all.checked; tally(); } });
  const chosen = () => boxes.flatMap((box, i) => (box.checked ? [i] : []));
  const go = button('', () => act(chosen()), 'primary');
  function tally() {
    const n = chosen().length;
    all.checked = n === boxes.length;
    all.indeterminate = n > 0 && n < boxes.length;
    go.disabled = !n;
    go.textContent = n ? `${verb} ${n} ${n === 1 ? 'deck' : 'decks'}` : verb;
  }
  tally();
  const line = (box, label, name = '') => el('label', { className: name }, box, el('span', { textContent: label }));
  return { list: el('div', { className: 'decks', role: 'group', ariaLabel: 'Decks' }, line(all, 'All decks', 'all'), labels.map((label, i) => line(boxes[i], label))), go, focus: () => all.focus() };
}

const HELP = [
  'Anki has to be open on this computer.',
  'It needs the AnkiConnect add-on. In Anki: Tools, Add-ons, Get Add-ons, code 2055492159. Then restart Anki.',
  'Anki asks if this site is allowed. Its question may be behind this window.',
  'Your browser may ask too. If you said no, allow it in the site settings, next to the address.',
  'Some browsers, like Safari, block this. Try Chrome or Edge, or use a file.',
];

function setup(tell, note) {
  const body = el('div');
  const problem = el('p', { className: 'problem', role: 'alert' });
  const dialog = el('dialog', { className: 'setup', ariaLabel: 'Your deck', onclose: () => dialog.remove() }, problem, body, el('p', { className: 'deck-note', role: 'status' }));
  const changed = () => { tell(); dialog.lastChild.textContent = note(); };

  function store(decks, on) {
    if (!decks.length) localStorage.removeItem(KEY);
    else {
      try { localStorage.setItem(KEY, JSON.stringify({ on, at: Date.now(), decks })); } catch { main(); problem.textContent = 'This browser wouldn’t save it. Private windows and full storage can cause that.'; return false; }
    }
    changed();
    return true;
  }
  function add(added) {
    if (!dialog.open) return;
    const words = unique(added.flatMap((d) => d.words));
    if (!words.length) { main(); problem.textContent = 'There were no Japanese words to use there.'; return; }
    if (store(withDecks(savedDeck()?.decks ?? [], added), true)) main({ said: `Added ${count(words.length)}.` });
  }

  /** `files` opens the ways that don't need AnkiConnect. */
  function main({ said = '', files = false } = {}) {
    problem.textContent = '';
    const deck = savedDeck();
    const level = savedLevel();
    const onOff = el('input', { id: 'deck-on', type: 'checkbox', role: 'switch', checked: Boolean(deck?.on), disabled: !deck, onchange: () => { if (store(deck.decks, onOff.checked)) { main(); body.querySelector('#deck-on').focus(); } } });
    const preset = (n, name, about, disabled = false) => el('label', { className: disabled ? 'off' : '' },
      el('input', { type: 'radio', name: 'preset', value: n, checked: n === level, disabled, onchange: () => { localStorage.setItem('preset', n); changed(); } }), el('span', {}, el('strong', { textContent: name }), el('small', { textContent: about })));
    const none = !deck?.on ? 'Only your own cards. Needs your Anki deck on' : canPlayAlone() ? 'Only your own cards' : `Only your own cards. Needs at least ${LEAST_DECK}`;
    const list = el('textarea', { id: 'deck-list', rows: 3, lang: 'ja', placeholder: '食べる\n猫' });
    const file = el('input', { id: 'deck-file', type: 'file', accept: '.txt,.csv,.tsv,text/plain', onchange: async () => { if (file.files[0]) add([{ name: file.files[0].name, from: 'file', words: wordsFromText(await file.files[0].text()) }]); } });
    const pasted = () => { const words = wordsFromText(list.value); return words.length ? unique([...(savedDeck()?.decks.find((d) => d.from === 'list')?.words ?? []), ...words]) : []; };
    const clear = button('Clear', remove);
    clear.disabled = !deck;
    fill(body, el('h2', { textContent: 'Your deck' }),
      el('div', { className: 'setting mine' }, el('label', { htmlFor: 'deck-on' }, el('strong', { textContent: 'My Anki deck' }), el('small', { textContent: deck ? `${count(deck.words.length)} from ${deck.decks.length === 1 ? deck.decks[0].name : `${deck.decks.length} decks`}` : 'No cards yet. Add some below' })), onOff),
      el('h3', { textContent: 'Presets' }),
      el('div', { className: 'decks presets', role: 'radiogroup', ariaLabel: 'Presets' }, preset(DECK_LEVEL, 'None', none, !canPlayAlone()), LEVELS.slice(0, DECK_LEVEL - 1).map(({ name, about }, i) => preset(i + 1, name, about))),
      el('section', { className: 'add' }, el('h3', { textContent: 'Add my cards' }),
        el('p', { className: 'quiet', textContent: 'Open Anki on this computer, then pick the decks to use. This browser keeps them, and lobbies you join only borrow the words.' }),
        el('div', { className: 'row' }, button(deck ? 'Update' : 'Upload', choose), clear, el('span', { className: 'quiet', role: 'status', textContent: said })),
        el('details', { open: files }, el('summary', { textContent: 'Use a file or a list instead' }),
          el('p', { className: 'quiet', textContent: 'In Anki on a computer: File, Export, “Notes in Plain Text”. Choose that file here, on any device.' }),
          el('div', { className: 'row' }, el('label', { htmlFor: 'deck-file' }, 'File'), file),
          el('label', { htmlFor: 'deck-list' }, 'Or paste words, one on each line'), list,
          el('div', { className: 'row' }, button('Add these words', () => add([{ name: 'My list', from: 'list', words: pasted() }]))))),
      el('div', { className: 'row' }, button('Done', () => dialog.close(), 'primary')));
  }

  function remove() {
    problem.textContent = '';
    const { decks, on } = savedDeck();
    const picker = deckPicker(decks.map((d) => `${d.name} (${count(d.words.length)})`), () => false, 'Remove', (gone) => { if (store(decks.filter((_, i) => !gone.includes(i)), on)) main({ said: 'Removed.' }); });
    fill(body, el('h2', { textContent: 'Clear which decks?' }), picker.list, el('p', { className: 'quiet', textContent: 'They’re only removed from this site. Nothing changes in Anki.' }), el('div', { className: 'row' }, picker.go, button('Back', () => main())));
    picker.focus();
  }

  function working(title, text) {
    problem.textContent = '';
    const status = el('p', { className: 'quiet', role: 'status', textContent: text });
    fill(body, el('h2', { textContent: title }), status, el('div', { className: 'row' }, button('Close', () => dialog.close())));
    return status;
  }
  async function choose() {
    working('Connecting to Anki…', 'Look for a question from your browser, then one from Anki. Anki’s may be behind this window.');
    try {
      const names = await connect();
      // Tick the ones you have. In an old heap, no names means all of them
      const mine = savedDeck()?.decks.filter((d) => d.from === 'anki') ?? [];
      const have = (name) => mine.some((d) => (d.heap ? !d.heap.length || d.heap.includes(name) : d.name === name));
      const studied = el('input', { id: 'deck-studied', type: 'checkbox', role: 'switch', checked: true });
      const picker = deckPicker(names, (i) => have(names[i]), mine.length ? 'Update' : 'Upload', async (ticked) => {
        const status = working('Reading your cards…', ' ');
        try { add(await readDecks(ticked.map((i) => names[i]), studied.checked, (at, total) => { status.textContent = `${at.toLocaleString('en')} of ${total.toLocaleString('en')} notes`; })); } catch (e) { failed(e); }
      });
      fill(body, el('h2', { textContent: 'Which decks?' }), picker.list, el('p', { className: 'quiet', textContent: 'A deck includes the decks inside it.' }),
        el('div', { className: 'setting' }, el('label', { htmlFor: 'deck-studied', textContent: 'Only words I’ve started studying' }), studied), el('div', { className: 'row' }, picker.go, button('Back', () => main())));
      picker.focus();
    } catch (e) { failed(e); }
  }
  function failed(error) {
    main();
    fill(problem, error.unreachable ? 'Can’t reach Anki. Is it open? ' : `${error.message} `, button('More help', troubleshoot, 'text-link'));
    dialog.scrollTop = 0;
  }
  function troubleshoot() {
    problem.textContent = '';
    const again = button('Try again', choose, 'primary');
    fill(body, el('h2', { textContent: 'Can’t reach Anki?' }), el('ol', { className: 'help' }, HELP.map((textContent) => el('li', { textContent }))),
      el('div', { className: 'row' }, again, button('Use a file instead', () => { main({ files: true }); body.querySelector('details').scrollIntoView({ block: 'nearest' }); }), button('Back', () => main())));
    again.focus();
  }

  main();
  dialog.lastChild.textContent = note();
  document.body.append(dialog);
  dialog.showModal();
}
