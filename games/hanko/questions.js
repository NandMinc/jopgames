// Questions: picks a word, makes wrong answers that give nothing away, and marks what someone types.
import { isKana, normalize, romaji, toHiragana } from '../../site/kana.js';
import { ALSO, LIST } from './words.js';

/** What each player level means. `word` is the level of its words; `typed` means no choices. */
export const LEVELS = {
  1: { name: 'New', about: 'Everyday words, with romaji', word: 1 },
  2: { name: 'Beginner', about: 'N5 words, with furigana', word: 2 },
  3: { name: 'Intermediate', about: 'N4 to N3 words, no furigana', word: 3 },
  4: { name: 'Hard', about: 'N3 to N1 words, no furigana', word: 4 },
  5: { name: 'Boss', about: 'Hard words, and you type the reading', word: 4, typed: true },
  6: { name: 'Oni', about: 'Obscure kanji', word: 5 },
  7: { name: 'Yokai', about: 'Obscure kanji, and you type the reading', word: 5, typed: true },
  8: { name: 'My deck', about: 'Words from your own Anki deck', word: 3, deck: true },
};

const KANA = /[ぁ-んァ-ヶー]+/;

/** Splits a word into kanji and kana, with the reading of each kanji part: 食べ物 is [た]べ[もの]. */
export function parts({ word, kana }) {
  const split = word.split(/([ぁ-んァ-ヶー]+)/).filter(Boolean);
  const match = kana.match(new RegExp(`^${split.map((x) => (KANA.test(x) ? x : '(.+?)')).join('')}$`));
  let i = 1;
  return match && split.map((x) => (KANA.test(x) ? { kana: x } : { kanji: x, reading: match[i++] }));
}

/** Kanji with kana around it, and what kind of word it is. */
function shape(word, reading, english) {
  const mixed = Boolean(reading) && KANA.test(word);
  return { mixed, kind: mixed && english.startsWith('to ') ? 'verb' : mixed && word.endsWith('い') ? 'adjective' : 'noun' };
}

export const WORDS = Object.entries(LIST).flatMap(([theme, levels]) => Object.entries(levels).flatMap(([level, text]) => text.trim().split('\n').map((line) => {
  const [word, reading, english, note] = line.split('|');
  return { theme, level: Number(level), word, kana: reading || word, english, note, ...shape(word, reading, english) };
}))).map((word, id) => ({ ...word, id }));

const STEMS = WORDS.filter((w) => w.mixed).flatMap((w) => {
  const split = parts(w) ?? [];
  return split.flatMap((x, i) => (x.kanji ? [{ size: x.kanji.length, reading: x.reading, tail: split[i + 1]?.kana ?? '' }] : []));
});

const upTo = (n, random) => Math.floor(random() * n);
export const shuffle = (list, random) => list.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** Every reading that counts as right. JMdict knows more of them than our list does. */
export function goodReadings(word, dictionary) {
  const known = word.word === word.kana ? [] : dictionary.find(word.word).filter((w) => w.word === word.word).map((w) => w.reading);
  return new Set([word.kana, ALSO[word.word], ...known].filter(Boolean).map(toHiragana));
}

/** Three wrong readings. If there's kana around the kanji, each has the same kana in the same place. */
export function wrongReadings(word, good, random) {
  const seen = new Set(good);
  const out = [];
  const add = (kana) => { if (out.length < 3 && !seen.has(toHiragana(kana))) { seen.add(toHiragana(kana)); out.push(kana); } };
  if (word.mixed) {
    const split = parts(word);
    for (let slack = 1; out.length < 3 && slack < 6; slack++) {
      for (let i = 0; i < 60 && out.length < 3; i++) {
        add(split.map((x, at) => {
          if (x.kana) return x.kana;
          const near = STEMS.filter((s) => (slack > 2 || s.size === x.kanji.length) && Math.abs(s.reading.length - x.reading.length) < slack && s.reading !== x.reading);
          const same = near.filter((s) => s.tail === (split[at + 1]?.kana ?? ''));
          const from = same.length > 3 && random() < 0.6 ? same : near;
          return from.length ? from[upTo(from.length, random)].reading : x.reading;
        }).join(''));
      }
    }
    return out;
  }
  const far = (x) => Math.abs(x.kana.length - word.kana.length) * 2 + (x.word.length === word.word.length ? 0 : 2)
    - (x.kana.at(-1) === word.kana.at(-1) ? 1 : 0) - (x.kana[0] === word.kana[0] ? 1 : 0) + random();
  WORDS.filter((x) => x.level === word.level && !x.mixed && x.word !== x.kana).map((x) => [far(x), x.kana]).sort((a, b) => a[0] - b[0]).forEach(([, kana]) => add(kana));
  return out;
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
export function pickWord(theme, level, used, random, seen = new Set()) {
  const pool = WORDS.filter((w) => w.theme === theme && w.level === level);
  const fresh = pool.filter((w) => !used.includes(w.id) && !seen.has(w.word));
  const from = fresh.length ? fresh : pool.sort((a, b) => used.indexOf(a.id) - used.indexOf(b.id)).slice(0, Math.ceil(pool.length / 4));
  return from[upTo(from.length, random)];
}

/** A word from someone's own deck, from its dictionary row. The meaning is cut short, to fit an answer button. */
export function deckWord({ id, word, reading, meaning }) {
  const kana = toHiragana(word) === toHiragana(reading) ? word : reading;
  const english = meaning.split('; ')[0].split(', ').slice(0, 2).join(', ');
  return { id: `deck${id}`, theme: 'deck', level: 3, word, kana, english, note: null, ...shape(word, kana === word ? '' : kana, english) };
}

const some = (list, n, random) => (list.length <= n ? shuffle(list, random) : Array.from({ length: n }, () => list[upTo(list.length, random)]));

function deckQuestion({ deck, attack, used, seen, random, dictionary }) {
  const fresh = deck.filter((id) => !used.includes(`deck${id}`));
  const drawn = dictionary.byIds(some(fresh.length ? fresh : deck, 30, random)).map(deckWord);
  const unseen = drawn.filter((w) => !seen.has(w.word)); // it may have come up as one of our own words
  const choices = unseen.length ? unseen : drawn;
  const word = (attack && choices.find((w) => w.word !== w.kana)) || choices[0]; // typing a word already in kana is no test
  if (attack) return { word, ask: 'type' };
  if (word.word !== word.kana && (!word.mixed || parts(word)) && random() < 0.5) {
    const readings = wrongReadings(word, goodReadings(word, dictionary), random);
    if (readings.length === 3) return { word, ask: 'read', wrong: readings };
  }
  // Other words from the deck first. None that share a meaning, or there'd be two right answers
  const taken = new Set(word.english.split(', '));
  const apart = (w) => { const senses = w.english.split(', '); if (w.kind !== word.kind || w.word === word.word || senses.some((x) => taken.has(x))) return false; senses.forEach((x) => taken.add(x)); return true; };
  const others = [...dictionary.byIds(some(deck, 80, random)).map(deckWord), ...shuffle(WORDS.filter((w) => w.level > 1), random)];
  const wrong = [];
  for (const w of others) if (wrong.length < 3 && apart(w)) wrong.push(w.english);
  return { word, ask: 'mean', wrong };
}

/** `ask` is mean (choose the English), word (choose the Japanese), read (choose the reading) or type (write the reading). */
export function makeQuestion({ theme, level, attack, used, seen = new Set(), random, dictionary, deck = [] }) {
  const { word: wordLevel, typed, deck: own } = LEVELS[level];
  if (own) {
    const { word, ask, wrong } = deckQuestion({ deck, attack, used, seen, random, dictionary });
    if (ask === 'type') return { word: word.id, own: word, ask, options: [], right: null };
    const options = shuffle([ask === 'read' ? word.kana : word.english, ...wrong], random);
    return { word: word.id, own: word, ask, right: options.indexOf(ask === 'read' ? word.kana : word.english), options: options.map((text) => ({ text })) };
  }
  const word = pickWord(theme, wordLevel, used, random, seen);
  if (typed || attack) return { word: word.id, ask: 'type', options: [], right: null };
  const ask = wordLevel === 2 && random() < 0.4 ? 'word' : wordLevel > 2 && word.word !== word.kana && random() < (wordLevel === 5 ? 0.7 : 0.5) ? 'read' : 'mean';
  const options = shuffle(ask === 'read'
    ? [word.kana, ...wrongReadings(word, goodReadings(word, dictionary), random)].map((kana) => ({ text: kana, right: kana === word.kana }))
    : [word, ...wrongMeanings(word, random)].map((w) => ({ ...(ask === 'mean' ? { text: w.english } : { text: w.word, kana: w.kana }), right: w === word })), random);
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
