// Questions: picks a word, makes wrong answers that give nothing away, and marks what someone types.
import { isKana, normalize, romaji, toHiragana } from '../../site/kana.js';
import { ALSO, LIST } from './words.js';

/** What each level in site/levels.js gets: `words` are levels in words.js, `deck` is the player's own. Everyone types except those who `choose`. */
export const LEVELS = Object.fromEntries([{ words: [1, 2], choose: true }, { words: [3] }, { words: [4] }, { words: [5] }, { deck: true }].map((level, i) => [i + 1, level]));

/** What a challenge asks: the next level's words. Above Expert, and for someone's own deck, there's no harder list, so they get less time (null). */
export const harder = (level) => (LEVELS[level + 1]?.words && LEVELS[level].words ? LEVELS[level + 1].words : null);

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

const upTo = (n, random) => Math.floor(random() * n);
export const shuffle = (list, random) => list.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** Every reading that counts as right. JMdict knows more of them than our list does. */
export function goodReadings(word, dictionary) {
  const known = word.word === word.kana ? [] : dictionary.find(word.word).filter((w) => w.word === word.word).map((w) => w.reading);
  return new Set([word.kana, ALSO[word.word], ...known].filter(Boolean).map(toHiragana));
}

/** Three words with other meanings, all the same kind of word, so "to …" doesn't give it away. */
export function wrongMeanings(word, random) {
  const seen = new Set([word.english, word.word]);
  const far = (x) => (x.level === word.level ? 0 : 2) + (x.theme === word.theme ? 0 : 3);
  return shuffle(WORDS.filter((x) => x.kind === word.kind && (x.level === word.level || (word.level > 1 && x.level > 1))), random)
    .sort((a, b) => far(a) - far(b))
    .filter((x) => !seen.has(x.english) && seen.add(x.english)).slice(0, 3);
}

/** A word nobody has had this match. Once a theme runs out, the ones seen longest ago come back. */
export function pickWord(theme, levels, used, random, seen = new Set()) {
  const pool = WORDS.filter((w) => w.theme === theme && levels.includes(w.level));
  const fresh = pool.filter((w) => !used.includes(w.id) && !seen.has(w.word));
  const from = fresh.length ? fresh : pool.sort((a, b) => used.indexOf(a.id) - used.indexOf(b.id)).slice(0, Math.ceil(pool.length / 4));
  return from[upTo(from.length, random)];
}

/** A word from someone's own deck, from its dictionary row. The meaning is cut short, to keep the answer short. */
export function deckWord({ id, word, reading, meaning }) {
  const kana = toHiragana(word) === toHiragana(reading) ? word : reading;
  const english = meaning.split('; ')[0].split(', ').slice(0, 2).join(', ');
  return { id: `deck${id}`, theme: 'deck', level: 3, word, kana, english, note: null, ...shape(word, kana === word ? '' : kana, english) };
}

const some = (list, n, random) => (list.length <= n ? shuffle(list, random) : Array.from({ length: n }, () => list[upTo(list.length, random)]));

function deckQuestion({ deck, used, seen, random, dictionary }) {
  const fresh = deck.filter((id) => !used.includes(`deck${id}`));
  const drawn = dictionary.byIds(some(fresh.length ? fresh : deck, 30, random)).map(deckWord);
  const unseen = drawn.filter((w) => !seen.has(w.word)); // it may have come up as one of our own words
  const choices = unseen.length ? unseen : drawn;
  return choices.find((w) => w.word !== w.kana) ?? choices[0]; // typing a word already in kana is no test
}

/** An attack is always typed, and harder. `ask` is mean (choose the English), word (choose the Japanese) or type (write the reading). */
export function makeQuestion({ theme, level, attack, used, seen = new Set(), random, dictionary, deck = [] }) {
  const { words, choose, deck: own } = LEVELS[level];
  if (own) {
    const word = deckQuestion({ deck, used, seen, random, dictionary });
    return { word: word.id, own: word, ask: 'type', options: [], right: null };
  }
  const word = pickWord(theme, (attack && harder(level)) || words, used, random, seen);
  if (!choose || attack) return { word: word.id, ask: 'type', options: [], right: null };
  const ask = word.level === 2 && random() < 0.4 ? 'word' : 'mean';
  const options = shuffle([word, ...wrongMeanings(word, random)].map((w) => ({ ...(ask === 'mean' ? { text: w.english } : { text: w.word, kana: w.kana }), right: w === word })), random);
  return { word: word.id, ask, right: options.findIndex((o) => o.right), options: options.map(({ right, ...o }) => o) };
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
