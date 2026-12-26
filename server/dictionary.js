// JMdict, read-only: checks the words people play and suggests ones they could have played.
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { isKana, toHiragana } from '../site/kana.js';

export function openDictionary(path) {
  if (!existsSync(path)) throw new Error(`No dictionary at ${path}. Make it with: npm run dictionary`);
  const db = new DatabaseSync(path, { readOnly: true });
  if (!db.prepare('PRAGMA table_info(words)').all().some((c) => c.name === 'rank')) { db.close(); throw new Error('dictionary.db is from an older version. Make it again with: npm run dictionary'); }
  db.exec('PRAGMA busy_timeout = 2000'); // on Windows, several readers at once can lock each other out for a moment
  const columns = 'SELECT DISTINCT w.id, w.word, w.reading, w.meaning, w.common, w.noun, w.rank FROM forms f JOIN words w ON w.id = f.id WHERE';
  const byText = db.prepare(`${columns} f.text = ? ORDER BY w.common DESC, w.id`);
  const byStart = db.prepare(`${columns} f.text >= ? AND f.text < ? AND w.common = 1 AND w.noun = 1 AND w.polite = 1`);
  const byId = db.prepare('SELECT id, word, reading, meaning, common, noun, rank FROM words WHERE id = ?');
  const ranked = db.prepare('SELECT rank FROM ranks WHERE text = ?');
  const tidy = (row) => ({ ...row, common: row.common === 1, noun: row.noun === 1 });
  const find = (text) => byText.all(toHiragana(text)).map(tidy);
  /** The one word someone's card means, or undefined. */
  function match(word, reading) {
    const found = find(word);
    const exact = found.filter((w) => w.word === word);
    const said = reading && toHiragana(reading);
    const fits = (list) => (said ? list.find((w) => toHiragana(w.reading) === said) : null);
    // はし alone could be a bridge or chopsticks, so a word in kana only counts if there's no doubt
    const common = found.filter((w) => w.common);
    return fits(exact) ?? exact[0] ?? fits(found) ?? (common.length === 1 ? common[0] : undefined);
  }
  /** How often a word is written, as { rank, common }. One in kana counts as the word it stands for: みず is as common as 水. */
  function often(word) {
    const found = find(word);
    const sure = found.filter((w) => w.word === word || (isKana(word) && w.common));
    const rows = sure.length || !isKana(word) ? sure : found; // しにがみ is 死神, which isn't marked as common
    const ranks = [ranked.get(word)?.rank, ...rows.map((w) => w.rank)].filter(Boolean);
    return { rank: ranks.length ? Math.min(...ranks) : null, common: rows.some((w) => w.common) };
  }
  return {
    often,
    /** Every word written or read like this, common ones first. */
    find,
    /** Ids for a player's own words, given as [word, reading] pairs. Ones that aren't in the dictionary are left out. */
    match: (words) => [...new Set(words.map(([word, reading]) => (match(word, reading) ?? (/.(する|な)$/.test(word) ? match(word.replace(/(する|な)$/, ''), '') : undefined))?.id).filter(Boolean))],
    byIds: (ids) => ids.map((id) => byId.get(id)).filter(Boolean).map(tidy),
    /** Common nouns whose reading starts with this kana. */
    starting: (kana) => byStart.all(kana, `${kana}\uffff`).filter((w) => toHiragana(w.reading).startsWith(kana)).map(tidy),
    close: () => db.close(),
  };
}
