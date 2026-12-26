// How often words are written, from wordfreq by Robyn Speer (data CC BY-SA 4.0; credits in docs/DESIGN.md). Used only to build dictionary.db.
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const SHA256 = 'e6ab743b939c1802fc03791f1d58dee2861e822ceecdcdee3f0e05b863ef26d8';
const SOURCE = 'https://raw.githubusercontent.com/rspeer/wordfreq/912caf64b657478d1dff1138efdc078947d54bb1/wordfreq/data/large_ja.msgpack.gz';

/** The little of MessagePack that the list uses. */
function unpack(bytes) {
  let at = 0;
  const number = (size) => { at += size; return bytes.readUIntBE(at - size, size); };
  const text = (length) => { at += length; return bytes.toString('utf8', at - length, at); };
  const list = (length) => Array.from({ length }, read);
  function read() {
    const type = number(1);
    if (type < 0x80) return type;
    if (type < 0x90) return Object.fromEntries(Array.from({ length: type & 15 }, () => [read(), read()]));
    if (type < 0xa0) return list(type & 15);
    if (type < 0xc0) return text(type & 31);
    if (type === 0xd9) return text(number(1));
    if (type === 0xda) return text(number(2));
    if (type === 0xdc) return list(number(2));
    if (type === 0xdd) return list(number(4));
    throw new Error(`The frequency list has something unexpected in it (${type}).`);
  }
  return read();
}

const ROWS = { う: 'いっわえお', く: 'きいかけこ', ぐ: 'ぎいがげご', す: 'しさせそ', つ: 'ちったてと', ぬ: 'にんなねの', ぶ: 'びんばべぼ', む: 'みんまめも', る: 'りっられろ' };
/** The pieces a verb or adjective turns up as. The list counts 食べ (from 食べた, 食べます) apart from 食べる. */
export function pieces(word, partsOfSpeech) {
  const stem = word.slice(0, -1);
  if (!/\p{Script=Han}/u.test(word) && word.length < 3) return [word]; // い and み are mostly other things
  const is = (type) => partsOfSpeech.some((p) => p.startsWith(type));
  if (is('v1') && word.endsWith('る')) return [word, stem];
  if (word === '行く') return [word, ...[...'きっかけこ'].map((end) => stem + end)];
  if (is('v5') && ROWS[word.at(-1)]) return [word, ...[...ROWS[word.at(-1)]].map((end) => stem + end)];
  if (is('adj-i') && word.endsWith('い')) return [word, ...['く', 'かっ', 'けれ'].map((end) => stem + end)];
  return [word];
}

/** Turns the list (each entry's place is minus its frequency, in hundredths of a power of ten) into a function from a word to { f: its frequency, guess }. `f` is 0 if unknown. */
export function reader([header, ...steps]) {
  if (header.format !== 'cB' || header.version !== 1) throw new Error('The frequency list isn’t in the format we expect.');
  const known = new Map(steps.flatMap((words, step) => words.map((word) => [word, 10 ** (-step / 100)])));
  const get = (text) => known.get(text.normalize('NFKC').toLowerCase()) ?? 0;
  /** 映画館 is counted as 映画 and 館. Together they're rarer than either, by wordfreq's own rule: a tenth of their harmonic sum. */
  function joined(word) {
    if (!(word.length >= 3 ? /^\p{Script=Han}{3,}$|[ごお]\p{Script=Han}+$/u : /^[ごお]\p{Script=Han}$/u).test(word)) return 0;
    return Math.max(...Array.from({ length: word.length - 1 }, (_, i) => {
      const [a, b] = [get(word.slice(0, i + 1)), get(word.slice(i + 1))];
      return a && b ? 0.1 / (1 / a + 1 / b) : 0;
    }));
  }
  return (word, partsOfSpeech = []) => {
    const f = pieces(word, partsOfSpeech).reduce((sum, piece) => sum + get(piece), 0);
    return f ? { f, guess: false } : { f: joined(word), guess: true };
  };
}

export async function loadFrequency() {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`Couldn't download the frequency list: ${response.status}`);
  const packed = Buffer.from(await response.arrayBuffer());
  const actual = createHash('sha256').update(packed).digest('hex');
  if (actual !== SHA256) throw new Error(`The frequency list isn't the file we expect (sha256 ${actual}).`);
  return reader(unpack(gunzipSync(packed)));
}
