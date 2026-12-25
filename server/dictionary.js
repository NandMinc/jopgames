// JMdict, read-only: checks the words people play and suggests ones they could have played.
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { toHiragana } from '../site/kana.js';

export function openDictionary(path) {
  if (!existsSync(path)) throw new Error(`No dictionary at ${path}. Make it with: npm run dictionary`);
  const db = new DatabaseSync(path, { readOnly: true });
  const columns = 'SELECT DISTINCT w.word, w.reading, w.meaning, w.common, w.noun FROM forms f JOIN words w ON w.id = f.id WHERE';
  const byText = db.prepare(`${columns} f.text = ? ORDER BY w.common DESC, w.id`);
  const byStart = db.prepare(`${columns} f.text >= ? AND f.text < ? AND w.common = 1 AND w.noun = 1 AND w.polite = 1`);
  const tidy = (row) => ({ ...row, common: row.common === 1, noun: row.noun === 1 });
  return {
    /** Every word written or read like this, common ones first. */
    find: (text) => byText.all(toHiragana(text)).map(tidy),
    /** Common nouns whose reading starts with this kana. */
    starting: (kana) => byStart.all(kana, `${kana}\uffff`).filter((w) => toHiragana(w.reading).startsWith(kana)).map(tidy),
    close: () => db.close(),
  };
}
