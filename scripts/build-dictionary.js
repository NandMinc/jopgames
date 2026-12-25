// Downloads JMdict (about 11 MB) and turns it into dictionary.db. Run once: npm run dictionary
import { createHash } from 'node:crypto';
import { readFileSync, renameSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { toHiragana } from '../site/kana.js';

const VERSION = '3.6.2+20261221203755';
const SHA256 = 'ac3fecb5dd2f9d0c6440cf8bb72046d5d3677f8380151ace52c213d70c43c481';
const SOURCE = `https://github.com/scriptin/jmdict-simplified/releases/download/${encodeURIComponent(VERSION)}/jmdict-eng-${encodeURIComponent(VERSION)}.json.tgz`;
const HIDDEN = new Set(['sK', 'sk']); // forms that exist only for searching
const RARE = new Set(['rK', 'rk', 'oK', 'ok', 'iK', 'ik', 'io']);
const NOUN = new Set(['n', 'n-t', 'n-adv', 'pn']);
const RUDE = new Set(['vulg', 'X', 'derog', 'sens']); // fine to play, but never suggested

const output = process.argv[2] ?? fileURLToPath(new URL('../dictionary.db', import.meta.url));
let archive;
if (process.argv[3]) archive = readFileSync(process.argv[3]);
else {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`Couldn't download JMdict: ${response.status}`);
  archive = Buffer.from(await response.arrayBuffer());
}
const actual = createHash('sha256').update(archive).digest('hex');
if (actual !== SHA256) throw new Error(`The download isn't the file we expect (sha256 ${actual}).`);

/** The first .json file in a tar archive. */
function untar(tar) {
  for (let at = 0; at + 512 <= tar.length;) {
    const field = (start, length) => tar.toString('latin1', at + start, at + start + length).replace(/\0.*$/s, '');
    const size = Number.parseInt(field(124, 12).trim() || '0', 8);
    if (field(0, 100).endsWith('.json')) return tar.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
  throw new Error('No JSON file in the download.');
}
const { words } = JSON.parse(untar(gunzipSync(archive)).toString('utf8'));

rmSync(`${output}.part`, { force: true });
const db = new DatabaseSync(`${output}.part`);
db.exec(`PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;
  CREATE TABLE words (id INTEGER PRIMARY KEY, word TEXT NOT NULL, reading TEXT NOT NULL, meaning TEXT NOT NULL, common INTEGER NOT NULL, noun INTEGER NOT NULL, polite INTEGER NOT NULL);
  CREATE TABLE forms (text TEXT NOT NULL, id INTEGER NOT NULL, PRIMARY KEY (text, id)) WITHOUT ROWID;
  BEGIN;`);
const addWord = db.prepare('INSERT INTO words (word, reading, meaning, common, noun, polite) VALUES (?, ?, ?, ?, ?, ?)');
const addForm = db.prepare('INSERT OR IGNORE INTO forms VALUES (?, ?)');
const applies = (list, text) => list.includes('*') || list.includes(text);
const usable = (forms) => forms.filter((f) => !f.tags.some((t) => HIDDEN.has(t)));
const rare = (form) => form.tags.some((t) => RARE.has(t));
let count = 0;
for (const { kanji, kana, sense } of words) {
  for (const k of usable(kana)) {
    const written = usable(kanji).filter((s) => applies(k.appliesToKanji, s.text));
    const spellings = written.length && !written.every(rare) ? written : [...written, null]; // やはり is written in kana
    for (const s of spellings) {
      const word = s?.text ?? k.text;
      const meanings = sense.filter((x) => (!s || applies(x.appliesToKanji, s.text)) && applies(x.appliesToKana, k.text));
      const meaning = meanings.slice(0, 2).map((x) => x.gloss.slice(0, 3).map((g) => g.text).join(', ')).join('; ');
      if (!meaning) continue;
      const noun = meanings.some((x) => x.partOfSpeech.some((t) => NOUN.has(t)));
      const polite = !meanings.some((x) => x.misc.some((t) => RUDE.has(t)));
      const id = Number(addWord.run(word, k.text, meaning, Number(k.common && (s?.common ?? true)), Number(noun), Number(polite)).lastInsertRowid);
      addForm.run(toHiragana(word), id);
      addForm.run(toHiragana(k.text), id);
      count++;
    }
  }
}
db.exec('COMMIT');
db.close();
renameSync(`${output}.part`, output);
console.log(`${count} words in dictionary.db`);
