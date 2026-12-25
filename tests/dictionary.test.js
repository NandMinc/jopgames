import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openDictionary } from '../server/dictionary.js';

const path = process.env.DICTIONARY ?? fileURLToPath(new URL('../dictionary.db', import.meta.url));
it('finds words by any form, and suggests common nouns', { skip: !existsSync(path) && 'run "npm run dictionary" first' }, () => {
  const dictionary = openDictionary(path);
  assert.deepEqual([...new Set(dictionary.find('辛い').filter((w) => w.common).map((w) => w.reading))].sort(), ['からい', 'つらい']);
  assert.ok(dictionary.find('ネコ').some((w) => w.word === '猫' && w.noun));
  assert.ok(dictionary.find('食べる').every((w) => !w.noun));
  for (const kana of 'るぬぱぎゆ') assert.ok(dictionary.starting(kana).length > 5, kana);
  dictionary.close();
});
