// Kana helpers shared by the games and the server.

/** Katakana to hiragana, full-width to normal, without spaces or dots. */
export const toHiragana = (text) =>
  text.normalize('NFKC').replace(/[\s・]/g, '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

const ROMAJI = {};
const rows = {
  '': 'あいうえお', k: 'かきくけこ', g: 'がぎぐげご', s: 'さしすせそ', z: 'ざじずぜぞ', t: 'たちつてと', d: 'だぢづでど', n: 'なにぬねの',
  h: 'はひふへほ', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ', m: 'まみむめも', r: 'らりるれろ',
};
for (const [start, kana] of Object.entries(rows)) [...'aiueo'].forEach((vowel, i) => { ROMAJI[start + vowel] = kana[i]; });
const small = { a: 'ゃ', u: 'ゅ', o: 'ょ', e: 'ぇ' };
for (const [start, kana] of Object.entries({ ky: 'き', gy: 'ぎ', sy: 'し', sh: 'し', zy: 'じ', j: 'じ', jy: 'じ', ty: 'ち', ch: 'ち', ny: 'に', hy: 'ひ', by: 'び', py: 'ぴ', my: 'み', ry: 'り' })) {
  for (const [vowel, y] of Object.entries(small)) ROMAJI[start + vowel] = kana + y;
}
for (const [vowel, y] of Object.entries({ a: 'ぁ', i: 'ぃ', e: 'ぇ', o: 'ぉ' })) { ROMAJI[`f${vowel}`] = `ふ${y}`; ROMAJI[`v${vowel}`] = `ゔ${y}`; }
Object.assign(ROMAJI, {
  shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ', ya: 'や', yu: 'ゆ', yo: 'よ', wa: 'わ', wo: 'を', vu: 'ゔ',
  thi: 'てぃ', dhi: 'でぃ', wi: 'うぃ', we: 'うぇ', '-': 'ー', nn: 'ん', "n'": 'ん',
});

/** Romaji to hiragana. Anything that isn't romaji stays as it is, so mixed and half-typed input is fine. */
export function romajiToKana(text) {
  let rest = text.normalize('NFKC').toLowerCase();
  let kana = '';
  while (rest) {
    // こんにちは is often typed "konnichiha": the second n belongs to に
    if (/^n(?=n[aiueoy])/.test(rest)) { kana += 'ん'; rest = rest.slice(1); continue; }
    const length = [4, 3, 2, 1].find((n) => Object.hasOwn(ROMAJI, rest.slice(0, n)) && rest.length >= n);
    if (length) { kana += ROMAJI[rest.slice(0, length)]; rest = rest.slice(length); continue; }
    if (/^([bcdfghjkmpqrstvwxyz])\1/.test(rest) || rest.startsWith('tch')) kana += 'っ';
    else if (/^n(?![aiueoy])/.test(rest)) kana += 'ん';
    else kana += rest[0];
    rest = rest.slice(1);
  }
  return kana;
}

const SPELLING = {};
for (const [text, kana] of Object.entries(ROMAJI)) if (!SPELLING[kana] || /^(sh|ch|ts|fu|j[iaueo])/.test(text)) SPELLING[kana] = text;
Object.assign(SPELLING, { ぢ: 'ji', づ: 'zu', を: 'o', ん: 'n', てぃ: 'ti', でぃ: 'di', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' });

/** Kana to romaji, for people still learning kana. Long vowels are written out: ケーキ is keeki. */
export function romaji(kana) {
  let rest = toHiragana(kana);
  let text = '';
  let double = false;
  while (rest) {
    const length = SPELLING[rest.slice(0, 2)] ? 2 : 1;
    const part = rest.slice(0, length);
    rest = rest.slice(length);
    if (part === 'っ') { double = true; continue; }
    const sound = part === 'ー' ? text.slice(-1) : SPELLING[part] ?? part;
    if (/[aiueoy]/.test(sound[0]) && part !== 'ー' && text.endsWith('n')) text += "'"; // ten'in is てんいん, tenin is てにん
    text += (double ? (sound.startsWith('ch') ? 't' : sound[0]) : '') + sound;
    double = false;
  }
  return text;
}

/** One form for comparing readings, however they were typed. */
export const normalize = (text) => toHiragana(romajiToKana(text));

const SAME = { ぢ: 'じ', づ: 'ず', を: 'お', ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ' };
/** The kana a word starts and ends with, by shiritori's rules: しゃ ends in や, and コーヒー in ひ. */
export const firstKana = (reading) => { const c = toHiragana(reading)[0] ?? ''; return SAME[c] ?? c; };
export const lastKana = (reading) => { const c = toHiragana(reading).replace(/ー+$/, '').at(-1) ?? ''; return SAME[c] ?? c; };
export const isKana = (text) => /^[ぁ-ゖー]+$/.test(toHiragana(text));
