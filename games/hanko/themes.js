// Sorts any dictionary word into one of the board's themes, by what its English meaning is about. theme-words.js knows the English words.
import { ADJECTIVES, NOUNS } from './theme-words.js';

const LETTERS = { f: 'food', t: 'thing', p: 'place', l: 'life', a: 'act', m: 'mind', i: 'idea' };
/** Each line is how much a word belongs to each theme, in ninths, then the words: "f7l2|plum,cherry". */
const read = (text) => new Map(text.trim().split('\n').flatMap((line) => {
  const [shares, words] = line.split('|');
  const themes = [...shares.matchAll(/([a-z])(\d)/g)].map(([, letter, n]) => [LETTERS[letter], n / 9]);
  return words.split(',').map((word) => [word, themes]);
}));
const lists = { noun: read(NOUNS), adjective: read(ADJECTIVES) };

const SPELLINGS = [(w) => w, (w) => w.replace(/ies$/, 'y'), (w) => w.replace(/es$/, ''), (w) => w.replace(/s$/, ''), (w) => w.replace(/our\b/, 'or'), (w) => w.replace(/tre$/, 'ter'), (w) => w.replace(/-/g, ' ')];
/** Every way to look a word up: British spellings and plurals too. */
export const spellings = (word) => [...new Set(SPELLINGS.map((change) => change(word)))];
const known = (list, word) => lists[list].get(spellings(word).find((w) => lists[list].has(w)));

// What the last kanji says about a noun: 図書館 and 交番所 are places
const LAST = new Map(Object.entries({
  place: '館所場駅国県市店室園院村町街港島寺城屋校宮湾谷局', thing: '機器車船具刀剣服紙箱線銃靴帽', mind: '者人員師家士医手民長官婦娘僧児徒',
  idea: '性的率論法学史語権費金制式説義主数度期年時間代', food: '酒肉飯丼汁茶鍋豆', life: '虫魚鳥草花木樹犬猫病菌', act: '化',
}).flatMap(([theme, kanji]) => [...kanji].map((k) => [k, theme])));
const COOK = /^to (eat|drink|cook|boil|fry|deep-fry|stir-fry|grill|roast|bake|simmer|steam|stew|toast|chew|pickle|swallow|knead|peel|brew|sip|slurp|broil|parboil|season)\b/;
const TASTE = /^(sweet|bitter|sour|salty|spicy|delicious|tasty|astringent|savory|savoury)\b/;
const NATURE = /^to (bloom|sprout|rain|snow|flower|wither|blossom|bear fruit|howl|bark|shine)\b/;
const FEEL = /^to (feel|love|hate|like|fear|envy|worry|admire|enjoy|regret|respect|resent|long|yearn|grieve|mourn|dislike|adore|despise)\b/;
const BECOME = /^to (?:be|become|get|grow) (?:very )?/;
// The abstract senses of an English word are many, and the edible ones few
const WEIGHT = { food: 2, place: 1.4, thing: 1.15, life: 1.15, mind: 1, act: 1, idea: 0.85 };

/** The theme for a dictionary row. `look(list, word)` finds the shares of an English word; tools/theme-words.mjs passes its own. */
export function sortWord({ word, meaning, noun }, look = known) {
  const score = {};
  const add = (themes, much) => { for (const [theme, share] of themes) score[theme] = (score[theme] ?? 0) + much * share * WEIGHT[theme]; };
  const glosses = meaning.toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[,;]/).map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
  glosses.slice(0, 5).forEach((gloss, i) => {
    const much = 1 / (1 + i * 0.6); // the first meaning counts most
    if (gloss.startsWith('to ')) {
      const feeling = BECOME.test(gloss) && look('adjective', gloss.replace(BECOME, ''));
      return add(COOK.test(gloss) ? [['food', 0.6]] : NATURE.test(gloss) ? [['life', 1.2]] : FEEL.test(gloss) ? [['mind', 1.4]] : feeling || [['act', 1.5]], much);
    }
    if (!noun && TASTE.test(gloss)) return add([['food', 1]], much);
    const text = gloss.replace(/^(a|an|the|one's) /, '').replace(/^(kind|type|sort|piece|group|set|variety|species|pair|bundle) of /, '');
    const quality = !noun && look('adjective', text);
    if (quality) return add(quality, much * 1.5);
    const whole = look('noun', text);
    if (whole) return add(whole, much);
    // "small stringed instrument used in …" is an instrument
    const main = text.split(/ (?:of|for|in|on|with|from|at|to|by|that|which|used|made|between|under|who|where) /)[0].split(' ');
    for (let at = 0; at < main.length; at++) {
      const found = look('noun', main.slice(at).join(' '));
      if (found) return add(found, much * 0.75);
    }
    const last = look('adjective', text.split(' ').at(-1));
    if (last) add(last, much * 0.7);
  });
  if (noun && word.length > 1) {
    const says = word.endsWith('料理') ? 'food' : LAST.get(word.at(-1));
    if (says) score[says] = (score[says] ?? 0) + 0.7;
  }
  return Object.entries(score).sort(([, a], [, b]) => b - a)[0]?.[0] ?? 'idea';
}
