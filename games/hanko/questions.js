// Questions: picks a word, makes wrong answers that give nothing away, and marks what someone types.
import { isKana, normalize, romaji, toHiragana } from '../../site/kana.js';
import { needsRomaji } from '../../site/levels.js';
import { sortWord } from './themes.js';
import { ALSO, LIST } from './words.js';

/**
 * What each preset deck in site/levels.js gets: `words` are levels in words.js, `harder` the ones a challenge asks, and `deck` is only the player's own.
 * Everyone types except those who `choose`. Gaijin can't read Japanese at all, so they choose in challenges too.
 */
export const LEVELS = Object.fromEntries([
  { words: [1], harder: [2], choose: true }, { words: [2, 3], harder: [4], choose: true }, { words: [4, 5], harder: [6] }, { words: [6], harder: [7] }, { words: [7] }, { deck: true },
].map((level, i) => [i + 1, level]));

/** What a challenge asks. For Kanji Mans, and someone with only their own cards, there's no harder list, so they get less time (null). */
export const harder = (level) => LEVELS[level].harder ?? null;

const KANA = /[ぁ-んァ-ヶー]+/;

/** Kanji with kana around it, and what kind of word it is. */
function shape(word, reading, english) {
  const mixed = Boolean(reading) && KANA.test(word);
  return { mixed, kind: mixed && english.startsWith('to ') ? 'verb' : mixed && word.endsWith('い') ? 'adjective' : 'noun' };
}

export const WORDS = Object.entries(LIST).flatMap(([theme, levels]) => Object.entries(levels).flatMap(([level, text]) => text.trim().split('\n').map((line) => {
  const [word, reading, english, note] = line.split('|');
  return { theme, level: Number(level), word, kana: reading || word, english, note, ...shape(word, reading, english) };
}))).map((word, id) => ({ ...word, id }));

const placed = new Map(WORDS.filter((w) => w.word !== w.kana).map((w) => [w.word, w.theme]));
/** The theme a dictionary row belongs to. We sorted the words in our own lists by hand. */
export const themeOf = (row) => placed.get(row.word) ?? sortWord(row);

const sorted = new WeakMap(); // each dictionary's ids to their themes, as a deck is looked through for every question
/** Someone's cards by theme, from their ids: { food: [ids], … }. */
export function byTheme(ids, dictionary) {
  if (!sorted.has(dictionary)) sorted.set(dictionary, new Map());
  const themes = sorted.get(dictionary);
  for (const row of dictionary.byIds(ids.filter((id) => !themes.has(id)))) themes.set(row.id, themeOf(row));
  return { ...Object.fromEntries(Object.keys(LIST).map((theme) => [theme, []])), ...Object.groupBy(ids.filter((id) => themes.has(id)), (id) => themes.get(id)) };
}

const upTo = (n, random) => Math.floor(random() * n);
export const shuffle = (list, random) => list.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** Every reading that counts as right. JMdict knows more of them than our list does. */
export function goodReadings(word, dictionary) {
  const known = word.word === word.kana ? [] : dictionary.find(word.word).filter((w) => w.word === word.word).map((w) => w.reading);
  return new Set([word.kana, ALSO[word.word], ...known].filter(Boolean).map(toHiragana));
}

const senses = (english) => english.replace(/\([^)]*\)/g, '').split(/[,;]/).map((x) => x.trim().replace(/^to /, '')).filter(Boolean);
/** Three words with other meanings, all the same kind of word, so "to …" doesn't give it away. */
export function wrongMeanings(word, random) {
  const seen = new Set(senses(word.english));
  const far = (x) => (x.level === word.level ? 0 : 2) + (x.theme === word.theme ? 0 : 3);
  return shuffle(WORDS.filter((x) => x.kind === word.kind && (x.level === word.level || (word.level > 1 && x.level > 1))), random)
    .sort((a, b) => far(a) - far(b))
    .filter((x) => x.word !== word.word && !senses(x.english).some((s) => seen.has(s)) && senses(x.english).forEach((s) => seen.add(s)) === undefined).slice(0, 3);
}

/** A word nobody has had this match. Once a theme runs out, the ones seen longest ago come back. */
export function pickWord(theme, levels, used, random, seen = new Set()) {
  const pool = WORDS.filter((w) => w.theme === theme && levels.includes(w.level));
  const fresh = pool.filter((w) => !used.includes(w.id) && !seen.has(w.word));
  const from = fresh.length ? fresh : pool.sort((a, b) => used.indexOf(a.id) - used.indexOf(b.id)).slice(0, Math.ceil(pool.length / 4));
  // Each level as often as the others: there are more N1 words than obscure ones
  const has = levels.filter((level) => from.some((w) => w.level === level));
  const level = has[upTo(has.length, random)];
  const of = from.filter((w) => w.level === level);
  return of[upTo(of.length, random)];
}

/** A word from someone's own deck, from its dictionary row. The meaning is cut short, to keep the answer short. */
export function deckWord(row) {
  const { id, word, reading, meaning } = row;
  const kana = toHiragana(word) === toHiragana(reading) ? word : reading;
  const english = meaning.split(/; (?![^(]*\))/)[0].split(/, (?![^(]*\))/).slice(0, 2).join(', '); // not inside brackets
  return { id: `deck${id}`, theme: themeOf(row), level: 3, word, kana, english, note: null, ...shape(word, kana === word ? '' : kana, english) };
}

/** Up to `most` words for one player: their preset (words from WORDS), with their own cards (`own`) as half of it if they have enough. */
export function mix(preset, own, most, random) {
  const cards = shuffle(own, random).slice(0, Math.max(Math.floor(most / 2), most - preset.length));
  const has = new Set(cards.map((w) => w.word));
  return shuffle([...cards, ...shuffle(preset.filter((w) => !has.has(w.word)), random).slice(0, most - cards.length)], random);
}

const some = (list, n, random) => (list.length <= n ? shuffle(list, random) : Array.from({ length: n }, () => list[upTo(list.length, random)]));

function deckQuestion({ deck, used, seen, random, dictionary }) {
  const fresh = deck.filter((id) => !used.includes(`deck${id}`));
  const drawn = dictionary.byIds(some(fresh.length ? fresh : deck, 30, random)).map(deckWord);
  const unseen = drawn.filter((w) => !seen.has(w.word)); // it may have come up as one of our own words
  const choices = unseen.length ? unseen : drawn;
  return choices.find((w) => w.word !== w.kana) ?? choices[0]; // typing a word already in kana is no test
}

/** Three wrong meanings and the right one. */
function meanings(word, random) {
  const options = shuffle([word, ...wrongMeanings(word, random)].map((w) => ({ text: w.english, right: w === word })), random);
  return { ask: 'mean', right: options.findIndex((o) => o.right), options: options.map(({ text }) => ({ text })) };
}

/** An attack is harder, and typed by everyone who can read. Otherwise half the questions are the player's own cards for that theme, each once. `ask` is mean (choose the English), word (choose the Japanese) or type (write the reading). */
export function makeQuestion({ theme, level, attack, used, seen = new Set(), random, dictionary, deck = [] }) {
  const { words, choose, deck: own } = LEVELS[level];
  const unused = (ids) => ids.filter((id) => !used.includes(`deck${id}`));
  const fresh = deck.length && (own || !attack) ? unused(byTheme(deck, dictionary)[theme]) : [];
  if (own || (fresh.length && random() < 0.5)) {
    const word = deckQuestion({ deck: fresh.length ? fresh : deck, // only cards, and none left in this theme: any other will do
       used, seen, random, dictionary });
    return { word: word.id, own: word, ...(choose ? meanings(word, random) : { ask: 'type', options: [], right: null }) };
  }
  const word = pickWord(theme, (attack && harder(level)) || words, used, random, seen);
  if (!choose || (attack && !needsRomaji(level))) return { word: word.id, ask: 'type', options: [], right: null };
  if (needsRomaji(level) || random() >= 0.4) return { word: word.id, ...meanings(word, random) };
  const options = shuffle([word, ...wrongMeanings(word, random)].map((w) => ({ text: w.word, kana: w.kana, right: w === word })), random);
  return { word: word.id, ask: 'word', right: options.findIndex((o) => o.right), options: options.map(({ right, ...o }) => o) };
}

// ー counts as the vowel before it, so suweeden is スウェーデン
const vowel = (c) => 'あいうえお'['aiueo'.indexOf(romaji({ ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' }[c] ?? c).at(-1))] ?? 'ー';
const sameSound = (kana) => toHiragana(kana).replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/を/g, 'お').replace(/(.)ー/g, (_, c) => c + vowel(c));
const short = (text) => text.toLowerCase().replace(/[^a-z]/g, '').replace(/([aiueo])\1+/g, '$1').replace(/ou/g, 'o');

/** Marks a typed reading: true, false, or null when it isn't a finished reading, which shouldn't cost anyone their turn. */
export function mark(word, text, dictionary) {
  // New players are learning kana, so they answer in romaji and long vowels are forgiven
  if (word.level === 1) return /[a-z]/i.test(text) && !/[^\x20-\x7e]/.test(text) ? short(text) === short(romaji(word.kana)) || sameSound(normalize(text)) === sameSound(word.kana) : null;
  const kana = normalize(text);
  if (!isKana(kana)) return null;
  // tenin is really てにん, but it's how many people write 店員
  const plain = (latin) => latin.toLowerCase().replaceAll("'", '');
  return [...goodReadings(word, dictionary)].some((good) => sameSound(good) === sameSound(kana) || plain(romaji(good)) === plain(text));
}

export const alsoRead = (word) => ALSO[word.word] ?? null;
