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
  const rank = (word) => dictionary.often(word).rank;
  assert.ok(rank('食べる') < rank('引っ越す') && rank('引っ越す') < rank('檸檬'));
  assert.ok(rank('猫') < 1500 && rank('映画館') > rank('映画')); // 映画館 is guessed from its parts
  assert.equal(rank('みず'), rank('水'));
  assert.ok(rank('コーヒー') < 5000 && rank('しにがみ')); // JMdict has them only as 珈琲 and 死神
  assert.deepEqual([dictionary.often('濠太剌利'), dictionary.often('ぬぬぬ')], [{ rank: null, common: false }, { rank: null, common: false }]);
  // Answers are remembered and shared, so nobody can change one for the next person
  const cat = dictionary.find('猫');
  cat.length = 0;
  assert.ok(dictionary.find('猫').length > 0);
  assert.throws(() => { dictionary.find('猫')[0].word = '犬'; }, TypeError);
  dictionary.close();
});
