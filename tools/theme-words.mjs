// Writes games/hanko/theme-words.js from WordNet 3.0. Only needed when themes change: node tools/theme-words.mjs <WordNet's dict folder>
// (wordnetcode.princeton.edu/3.0/WNdb-3.0.tar.gz)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const lines = (name) => readFileSync(join(process.argv[2], name), 'latin1').split('\n');
const here = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const output = here('games/hanko/theme-words.js');
if (!existsSync(output)) writeFileSync(output, "export const NOUNS = 'i9|thing';\nexport const ADJECTIVES = 'i9|so';\n"); // themes.js needs one to load
const { sortWord, spellings } = await import('../games/hanko/themes.js');

const pointers = (f, kinds) => f.flatMap((x, i) => (i > 3 && kinds.includes(x) && /^\d{8}$/.test(f[i + 1]) ? [{ to: f[i + 1], type: f[i + 2] }] : []));
const rows = (name) => lines(name).filter((l) => /^\d/.test(l)).map((l) => l.split(' | ')[0].split(' '));
const things = new Map(rows('data.noun').map((f) => [f[0], { file: Number(f[1]), name: f[4], up: pointers(f, ['@', '@i']).map((p) => p.to) }]));
const index = new Map(lines('index.noun').filter((l) => /^\S/.test(l)).map((l) => [l.split(' ')[0], l.trim().split(/\s+/).filter((x) => /^\d{8}$/.test(x))]));
const first = (names) => names.split(' ').map((n) => index.get(n)[0]);
const under = (id, roots, deep = 0) => roots.includes(id) || (deep < 15 && things.get(id).up.some((up) => under(up, roots, deep + 1)));

const DISHES = first('tableware cooking_utensil kitchen_appliance kitchen_utensil');
const EDIBLE = first('produce edible_fruit vegetable seafood');
const SITES = [...first('structure facility building_complex establishment'), ...first('road room entrance stairway pool passage').flatMap((id) => [id, ...things.get(id).up])]
  .filter((id) => things.get(id).file === 6 && !['artifact', 'whole'].includes(things.get(id).name));
const ORGANISATIONS = first('educational_institution financial_institution country town city');
const WEATHER = first('season weather storm flood wave natural_phenomenon earthquake atmospheric_phenomenon fire');
const PAPERS = first('document publication correspondence medium_of_exchange currency jewelry book letter magazine stamp');
const PEOPLE = first('kin people force family army nationality police');
const FEELINGS = first('trait psychological_state physiological_state beauty attractiveness');
// WordNet's own files, by number: act, animal, artifact and so on
const FILES = { 4: 'a', 5: 'l', 6: 't', 7: 'i', 8: 'l', 9: 'i', 10: 'i', 11: 'a', 12: 'm', 13: 'f', 14: 'i', 15: 'p', 16: 'm', 17: 'l', 18: 'm', 19: 'l', 20: 'l', 21: 'i', 22: 'i', 23: 'i', 24: 'i', 25: 'i', 26: 'i', 27: 't', 28: 'i' };
const TOP = { food: 'f', animal: 'l', plant: 'l', organism: 'l', person: 'm', people: 'm', artifact: 't', object: 't', substance: 't', act: 'a', event: 'a', feeling: 'm', location: 'p' };
function themeOf(id) {
  const { file, name } = things.get(id);
  if (file === 3) return TOP[name] ?? 'i';
  if (file === 6) return under(id, DISHES) ? 'f' : under(id, SITES) ? 'p' : 't';
  if ([11, 19, 22, 26, 28].includes(file) && under(id, WEATHER)) return 'l';
  if ([10, 21].includes(file) && under(id, PAPERS)) return 't';
  if (file === 14) return under(id, PEOPLE) ? 'm' : under(id, ORGANISATIONS) ? 'p' : 'i';
  if ([5, 20].includes(file) && under(id, EDIBLE)) return 'f';
  if ([7, 26].includes(file) && under(id, FEELINGS)) return 'm';
  return FILES[file];
}

const nouns = new Map();
const give = (map, word, theme, much) => { const e = map.get(word) ?? {}; e[theme] = (e[theme] ?? 0) + much; map.set(word, e); };
for (const line of lines('index.sense')) {
  const [, word, id, sense, seen] = /^([^%]+)%1:\S+ (\d{8}) (\d+) (\d+)/.exec(line) ?? [];
  if (word) give(nouns, word.replaceAll('_', ' '), themeOf(id), Number(seen) + 1.5 / Number(sense) ** 1.5); // how often this sense turned up in their texts
}
// An adjective is about whatever its noun is: sad is sadness
const qualities = new Map(rows('data.adj').map((f) => [f[0], { nouns: pointers(f, ['+', '=']).filter((p) => p.type === 'n').map((p) => p.to), near: pointers(f, ['&']).map((p) => p.to) }]));
const adjectives = new Map();
for (const line of lines('index.adj').filter((l) => /^\S/.test(l))) {
  const word = line.split(' ')[0].replaceAll('_', ' ');
  line.trim().split(/\s+/).filter((x) => /^\d{8}$/.test(x)).slice(0, 3).forEach((id, i) => {
    const q = qualities.get(id);
    const of = q.nouns.length ? q.nouns : q.near.flatMap((x) => qualities.get(x)?.nouns ?? []);
    for (const x of of) { const t = themeOf(x); give(adjectives, word, 'mfl'.includes(t) ? t : 'i', 1 / of.length / (i + 1)); }
  });
  if (!adjectives.has(word)) give(adjectives, word, 'i', 1);
}

// "common" is hardly ever the village green, nor "simple" a herb, so a noun that's also an adjective counts as both, by how often each turns up
const asAdjective = new Map();
for (const line of lines('index.sense')) {
  const [, word, seen] = /^([^%]+)%[35]:\S+ \d{8} \d+ (\d+)/.exec(line) ?? [];
  if (word) asAdjective.set(word.replaceAll('_', ' '), (asAdjective.get(word.replaceAll('_', ' ')) ?? 0) + Number(seen) + 0.5);
}
for (const [word, much] of asAdjective) {
  if (!nouns.has(word) || !adjectives.has(word)) continue;
  const shares = Object.entries(adjectives.get(word));
  const total = shares.reduce((sum, [, n]) => sum + n, 0);
  for (const [theme, n] of shares) give(nouns, word, theme, (much * n) / total);
}

// Only what the dictionary's usual words need
const all = { noun: nouns, adjective: adjectives };
const NAMES = { f: 'food', t: 'thing', p: 'place', l: 'life', a: 'act', m: 'mind', i: 'idea' };
const used = { noun: new Map(), adjective: new Map() };
function look(list, word) {
  const found = spellings(word).find((w) => all[list].has(w));
  if (!found) return undefined;
  const entry = Object.entries(all[list].get(found));
  const total = entry.reduce((sum, [, n]) => sum + n, 0);
  const shares = entry.map(([t, n]) => [t, Math.round((n / total) * 9)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 3);
  used[list].set(found, shares.flat().join(''));
  return shares.map(([t, n]) => [NAMES[t], n / 9]);
}
const db = new DatabaseSync(process.env.DICTIONARY ?? here('dictionary.db'), { readOnly: true });
for (const row of db.prepare('SELECT word, meaning, noun FROM words WHERE rank < 100000 OR common = 1').all()) sortWord({ ...row, noun: row.noun === 1 }, look);
const text = (list) => {
  const by = Map.groupBy([...used[list]].sort(), ([, shares]) => shares);
  return [...by].sort().map(([shares, words]) => `${shares}|${words.map(([w]) => w.replace(/[^a-z0-9 '.-]/g, '')).join(',')}`).join('\n');
};
writeFileSync(output, `// Made by tools/theme-words.mjs from WordNet 3.0, copyright 2006 by Princeton University (licence: WORDNET-LICENSE.txt). Don't edit it by hand.
// Themes: f food, t things, p places, l nature, a actions, m people, i ideas. The numbers are ninths.
export const NOUNS = \`
${text('noun')}
\`;
export const ADJECTIVES = \`
${text('adjective')}
\`;
`);
console.log(`${used.noun.size} nouns, ${used.adjective.size} adjectives`);
