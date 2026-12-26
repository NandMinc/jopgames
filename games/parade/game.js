// 百鬼夜行, Night Parade: a party walks through the night together, and fights yokai by reading words. Everyone wins or loses together.
//
// state.phase goes path → fight → shown → fight … → spoils → path …, or path → shrine → shown → spoils → path. In a fight everyone acts at once:
// each player has a few words from their own deck and casts one by answering it. A miss does nothing, and the word comes back as a curse that
// hurts everyone until somebody, anybody, answers it.
//
// Words are one to three stars by how rare they are within that player's own deck, so a beginner is worth as much as anyone.
import { problem as refuse } from '../../server/rooms.js';
import { suited } from '../../server/difficulty.js';
import { learn } from '../../server/study.js';
import { romaji } from '../../site/kana.js';
import { DEFAULT_LEVEL, LEAST_DECK, needsRomaji } from '../../site/levels.js';
import { LEVELS, WORDS, deckWord, mark, mix, shuffle, wrongMeanings } from '../hanko/questions.js';
import { CHARMS, STOPS } from './page/names.js';
import { AREAS, MIGHT } from './yokai.js';

const PATH_MS = 30_000;
const SHOWN_MS = 12_000;
const SPOILS_MS = 45_000;
const HEALTH = 30;
const POOL = 240; // words ready for each player
const MOST_CURSES = 5;
const STEPS = 4; // stops before each area's boss

const present = (state) => state.seats.filter((id) => !state.gone.includes(id));
const alive = (state) => present(state).filter((id) => state.hp[id] > 0);
const has = (state, id, charm) => state.charms[id].includes(charm);
const chooses = (state, id) => Boolean(LEVELS[state.levels[id]].choose);
const active = (state) => state.curses.filter((c) => c.since < state.n);
const any = (list, random) => list[Math.floor(random() * list.length)];
const say = (state, line) => { state.log = [...state.log, { ...line, at: ++state.lines }].slice(-12); };

// Words

/** A player's words in three piles, common to rare. Drawn from the front and put back at the end, so none repeats until the rest have come up. */
function piles(level, deck, { random, dictionary }) {
  const typed = !LEVELS[level].choose;
  const own = dictionary.byIds(shuffle(suited(level, deck, dictionary), random).slice(0, POOL)).map(deckWord);
  const all = mix(WORDS.filter((w) => LEVELS[level].words?.includes(w.level)), own, POOL, random).filter((w) => w.english);
  const kanji = all.filter((w) => w.word !== w.kana); // typing a word already in kana is no test
  const words = (typed && kanji.length >= 12 ? kanji : all).map((w) => ({ w, rank: dictionary.often(w.word).rank ?? Infinity })).sort((a, b) => a.rank - b.rank || 0).map(({ w }) => w);
  const third = words.length / 3;
  return [0, 1, 2].map((i) => shuffle(words.slice(Math.floor(i * third), Math.floor((i + 1) * third)), random));
}
function choices(word, random) {
  const options = shuffle([word, ...wrongMeanings(word, random)].map((w) => ({ text: w.english, right: w === word })), random);
  return { options: options.map((o) => o.text), right: options.findIndex((o) => o.right) };
}
function drawCard(state, id, stars, type, random) {
  const pile = state.piles[id][stars - 1];
  const word = pile.shift();
  pile.push(word);
  const card = { word, stars, type, ...(chooses(state, id) ? choices(word, random) : { options: [], right: null }) };
  if (has(state, id, 'lantern') && card.options.length > 2) {
    const right = card.options[card.right];
    card.options.splice(any(card.options.flatMap((_, i) => (i === card.right ? [] : [i])), random), 1);
    card.right = card.options.indexOf(right);
  }
  return card;
}
function deal(state, { random }) {
  for (const id of state.seats) {
    if (state.gone.includes(id) || state.hp[id] <= 0) { state.hands[id] = []; continue; }
    const stars = shuffle([1, 2, 3], random);
    if (has(state, id, 'mask')) stars.push(1 + Math.floor(random() * 3));
    // Always something to strike with, and something else, so there's a choice to make
    const types = shuffle(['strike', any(['guard', 'guard', 'heal'], random), ...stars.slice(2).map(() => any(['strike', 'guard', 'heal'], random))], random);
    state.hands[id] = stars.map((n, i) => drawCard(state, id, n, types[i], random));
  }
}
/** Marks an answer to a word: by its place in `options`, or typed. Throws if it isn't a finished answer. */
function check(state, id, { word, options, right }, answer, dictionary) {
  if (chooses(state, id)) {
    if (!Number.isInteger(answer) || !options[answer]) throw refuse('Choose one of the answers.');
    return answer === right;
  }
  const text = String(answer ?? '').trim().slice(0, 40);
  if (!text) throw refuse('Type how it’s read first.');
  const ok = mark({ ...word, level: 3 }, text, dictionary); // level 3 so that kana counts for beginners' words too
  if (ok === null) throw refuse('Type how it’s read, in kana or romaji.');
  return ok;
}
function curse(state, word, by, random) {
  if (state.curses.some((c) => c.word.word === word.word)) return;
  state.curses = [...state.curses, { id: ++state.lines, word, by, since: state.n, tried: [], ...choices(word, random) }].slice(-MOST_CURSES);
}
const solution = ({ word, kana, english, note = null }) => ({ word, kana, romaji: romaji(kana), english, note });
function missed(state, id, word, dictionary) {
  state.stats[id].missed += 1;
  state.streak[id] = 0;
  learn(state.study[id], word, dictionary);
}

// The way

const stop = (kind, foe = null) => ({ kind, foe });
function offerPaths(state, { now, random }) {
  const { foes, elite, boss } = AREAS[state.area];
  const fresh = foes.filter((f) => !state.met.includes(f.word));
  const [one, two] = shuffle(fresh.length > 1 ? fresh : foes, random);
  const others = shuffle([stop('elite', elite), stop('shrine')], random);
  state.paths = state.step >= STEPS ? [stop('boss', boss)]
    : [[stop('fight', one), stop('fight', two)], [stop('fight', one), others[0]], [stop('fight', one), ...others], [stop('rest'), others[0], stop('fight', one)]][state.step];
  Object.assign(state, { phase: 'path', votes: {}, ready: [], foe: null, hands: {}, casts: {}, shield: 0, deadline: now + PATH_MS });
}
function checkPath(state, tools, late = false) {
  const votes = present(state).map((id) => state.votes[id]).filter((v) => v !== undefined);
  if (!late && votes.length < present(state).length) return;
  const count = state.paths.map((_, i) => votes.filter((v) => v === i).length);
  const best = state.paths.flatMap((_, i) => (count[i] === Math.max(...count) ? [i] : []));
  const next = state.paths[any(best, tools.random)];
  state.route.push({ area: state.area, kind: next.kind, sign: next.foe?.sign ?? STOPS[next.kind].sign });
  state.stop = next.kind;
  if (next.kind === 'rest') {
    for (const id of present(state)) heal(state, id, Math.ceil(state.max[id] / 2));
    state.curses = [];
    say(state, { what: 'rest' });
    return onward(state, tools);
  }
  if (next.kind === 'shrine') {
    state.n += 1;
    for (const id of state.seats) state.hands[id] = state.gone.includes(id) ? [] : [drawCard(state, id, 3, 'shrine', tools.random)];
    Object.assign(state, { phase: 'shrine', casts: {}, ready: [], deadline: limit(state, tools.now) });
    return;
  }
  const hard = { fight: 1, elite: 1.5, boss: 2.3 }[next.kind];
  const hp = Math.round(AREAS[state.area].hp * hard * present(state).length);
  state.foe = { ...next.foe, hp, max: hp, move: 0, charged: false };
  state.belled = [];
  state.met.push(next.foe.word);
  say(state, { what: 'meet', word: next.foe.word, name: next.foe.name });
  newRound(state, tools);
}
function onward(state, tools) {
  state.step += 1;
  offerPaths(state, tools);
}
const limit = (state, now) => (state.settings.seconds ? now + state.settings.seconds * 1000 : null);

// Fights

/** What the yokai does at the end of this round, decided at its start so everyone can plan for it. */
function plan(state, random) {
  const { foe } = state;
  const [kind, strength = 1] = foe.moves[foe.move % foe.moves.length];
  const here = alive(state);
  const half = Math.ceil(here.length / 2);
  const targets = kind === 'all' ? here : kind === 'hit' || kind === 'drain' ? shuffle(here, random).slice(0, half) : [];
  const blow = targets.length ? Math.round(AREAS[state.area].blow * MIGHT[present(state).length] * strength * (foe.charged ? 2 : 1)) : 0;
  return { kind, targets, blow, count: kind === 'curse' ? strength : 0 };
}
function newRound(state, tools) {
  state.n += 1;
  Object.assign(state, { phase: 'fight', casts: {}, ready: [], shield: 0, report: null, deadline: limit(state, tools.now) });
  for (const c of state.curses) c.tried = [];
  state.foe.plan = plan(state, tools.random);
  deal(state, tools);
}
function heal(state, id, points) {
  const before = Math.max(0, state.hp[id]);
  state.hp[id] = Math.min(state.max[id], before + points);
  return state.hp[id] - before;
}
function hurtFoe(state, points) {
  const done = Math.min(state.foe.hp, state.foe.plan.kind === 'brace' ? Math.ceil(points / 2) : points);
  state.foe.hp -= done;
  return done;
}
/** What a card does once it's answered right. Returns what to say about it. */
function cast(state, id, { type, stars }) {
  if (type === 'strike') {
    const points = 2 + 2 * stars + (has(state, id, 'brush') ? 2 : 0) + (has(state, id, 'blade') && stars === 3 ? 5 : 0) + (has(state, id, 'flute') ? Math.min(4, state.streak[id] - 1) : 0);
    const done = hurtFoe(state, points);
    state.stats[id].damage += done;
    return { points: done };
  }
  if (type === 'guard') {
    const points = 3 + 2 * stars + (has(state, id, 'shield') ? 3 : 0);
    state.shield += points;
    if (has(state, id, 'mirror')) state.stats[id].damage += hurtFoe(state, 4);
    return { points };
  }
  const points = 2 + 2 * stars + (has(state, id, 'tea') ? 2 : 0);
  if (has(state, id, 'tea')) heal(state, id, 2);
  if (has(state, id, 'thread')) return { points: alive(state).reduce((sum, who) => sum + heal(state, who, Math.ceil(points / 2)), 0), who: null };
  const who = alive(state).reduce((a, b) => (state.max[b] - state.hp[b] > state.max[a] - state.hp[a] ? b : a));
  return { points: heal(state, who, points), who };
}
/** Everyone alive got their word this round, and there's more than one of you. */
function together(state) {
  const here = alive(state);
  if (state.phase !== 'fight' || here.length < 2 || !here.every((id) => state.casts[id]?.ok)) return;
  const points = hurtFoe(state, here.length * 2 + 4 * present(state).filter((id) => has(state, id, 'drum')).length);
  say(state, { what: 'together', points });
}
/** Done for this round: they've cast, and have no curse left to try, or say so. */
const finished = (state, id) => Boolean(state.casts[id]) && (state.ready.includes(id) || active(state).every((c) => c.tried.includes(id)));
function checkRound(state, tools) {
  if (state.foe.hp <= 0) return winFight(state, tools);
  if (alive(state).every((id) => finished(state, id))) foeTurn(state, tools);
}

function foeTurn(state, { now, random }) {
  const { foe } = state;
  const { kind, targets, blow, count } = foe.plan;
  const report = { kind, blocked: 0, hits: [], haunted: 0, healed: 0, count: 0 };
  for (const id of targets.filter((x) => alive(state).includes(x))) {
    const points = Math.max(0, blow - (has(state, id, 'turtle') ? 2 : 0));
    const blocked = Math.min(state.shield, points);
    state.shield -= blocked;
    report.blocked += blocked;
    report.hits.push({ id, points: points - blocked });
    state.hp[id] -= points - blocked;
  }
  if (kind === 'drain') { report.healed = Math.min(foe.max - foe.hp, report.hits.reduce((sum, h) => sum + h.points, 0)); foe.hp += report.healed; }
  if (kind === 'charge') foe.charged = true; else if (targets.length) foe.charged = false;
  // Curses that were here all round hurt, whatever the guard. New ones wait for the next
  report.haunted = active(state).length;
  for (const id of alive(state)) state.hp[id] -= report.haunted;
  for (let i = 0; i < count; i++) {
    const from = any(present(state), random);
    const before = state.curses.length;
    curse(state, state.piles[from][1][Math.floor(random() * state.piles[from][1].length)], null, random);
    if (state.curses.length > before) report.count += 1;
  }
  report.fell = present(state).filter((id) => state.hp[id] <= 0 && !state.down.includes(id));
  state.down.push(...report.fell);
  for (const id of state.seats) state.hp[id] = Math.max(0, state.hp[id]);
  foe.move += 1;
  Object.assign(state, { report, phase: 'shown', ready: [], deadline: now + SHOWN_MS });
}

function winFight(state, tools) {
  say(state, { what: 'won', word: state.foe.word, name: state.foe.name });
  const last = state.stop === 'boss' && state.area === state.settings.areas - 1;
  if (last) return end(state, true);
  for (const id of present(state)) {
    if (state.hp[id] <= 0) state.hp[id] = Math.ceil(state.max[id] / 3); // friends help you up
    if (has(state, id, 'bath')) heal(state, id, 5);
  }
  state.down = [];
  state.shield = 0;
  if (state.stop === 'boss') {
    for (const id of present(state)) heal(state, id, Math.ceil(state.max[id] / 2));
    state.curses = [];
    state.area += 1;
    state.step = -1; // onward() makes it 0
    state.met = [];
  }
  spoils(state, present(state), tools);
}

function spoils(state, winners, { now, random }) {
  const rare = state.stop !== 'fight';
  state.offers = Object.fromEntries(winners.map((id) => {
    const open = Object.keys(CHARMS).filter((c) => !has(state, id, c) && !(CHARMS[c].types && chooses(state, id)) && !(CHARMS[c].party && present(state).length < 2));
    const [good, usual] = [true, false].map((x) => shuffle(open.filter((c) => Boolean(CHARMS[c].rare) === x), random));
    return [id, rare ? [...good.slice(0, 2), ...usual, ...good.slice(2)].slice(0, 3) : [...usual, ...good].slice(0, 3)];
  }).filter(([, list]) => list.length));
  state.picked = {};
  Object.assign(state, { phase: 'spoils', ready: [], hands: {}, casts: {}, deadline: now + SPOILS_MS });
  if (!Object.keys(state.offers).length) onward(state, { now, random });
}
function take(state, id, charm) {
  state.picked[id] = charm;
  state.charms[id].push(charm);
  if (charm === 'rice') { state.max[id] += 8; state.hp[id] += 8; }
}
const checkSpoils = (state, tools) => { if (present(state).every((id) => !state.offers[id] || state.picked[id])) onward(state, tools); };

function checkShrine(state, { now }) {
  if (present(state).every((id) => state.casts[id])) Object.assign(state, { phase: 'shown', report: null, ready: [], deadline: now + SHOWN_MS });
}
function carryOn(state, tools) {
  if (state.stop === 'shrine') return spoils(state, present(state).filter((id) => state.casts[id]?.ok), tools);
  if (!alive(state).length) return end(state, false);
  newRound(state, tools);
}
function end(state, won) {
  Object.assign(state, { over: true, won, phase: 'over', deadline: null, hands: {} });
}

/** A card as its player sees it. The answer isn't there. */
function showCard(state, id, { word, stars, type, options }) {
  const choose = chooses(state, id);
  return {
    word: word.word, stars, type, options,
    kana: choose && !needsRomaji(state.levels[id]) ? word.kana : null, romaji: needsRomaji(state.levels[id]) ? romaji(word.kana) : null,
    english: !choose && has(state, id, 'book') ? word.english : null, first: !choose && has(state, id, 'lantern') ? [...word.kana][0] : null,
  };
}

export default {
  id: 'parade',
  name: '百鬼夜行 Night Parade',
  about: 'Walk into the night together. Read words to fight yokai, pick up charms, and try to reach the end.',
  rules: [
    'You’re all on the same side. In a fight everyone acts at once: pick one of your words and answer it. Strikes hurt the yokai, guards block for the party, and heals go to whoever needs it most.',
    'The more stars a word has, the rarer it is in your deck and the more it does. If everyone gets their word, you all strike together for extra damage.',
    'Miss a word and it does nothing. Then it comes back as a curse, which hurts everyone each round until someone answers it. Anyone can, after their own word.',
    'You always see what the yokai will do next. At no health you’re down until the fight is won, but you can still lift curses.',
    'Between fights you vote on the way, and find charms that last until dawn. If everyone is down at once, the night wins.',
    'With the Gaijin and Beginner decks you choose what a word means. With the others you type how it’s read.',
  ],
  players: [1, 4],
  levels: true,
  settings: [
    { id: 'areas', label: 'How far', options: [[1, 'The forest (short)'], [2, 'To the village'], [3, 'Over the mountain (long)']], default: 2 },
    { id: 'seconds', label: 'Time for each round', options: [[30, '30 seconds'], [45, '45 seconds'], [60, '1 minute'], [90, '1½ minutes'], [0, 'No limit']], default: 45 },
  ],

  start({ players, settings, levels = {}, decks = {}, now, random, dictionary }) {
    const deck = (id) => decks[id] ?? [];
    const level = (id) => (!LEVELS[levels[id]] || (LEVELS[levels[id]].deck && deck(id).length < LEAST_DECK) ? DEFAULT_LEVEL : levels[id]);
    const each = (make) => Object.fromEntries(players.map((id) => [id, make(id)]));
    const state = {
      settings, seats: [...players], gone: [], levels: each(level), piles: each((id) => piles(level(id), deck(id), { random, dictionary })),
      hp: each(() => HEALTH), max: each(() => HEALTH), charms: each(() => []), streak: each(() => 0), down: [],
      area: 0, step: 0, met: [], route: [], stop: null, paths: [], votes: {}, foe: null, n: 0, hands: {}, casts: {}, ready: [], shield: 0, belled: [], curses: [], report: null,
      offers: {}, picked: {}, log: [], lines: 0, stats: each(() => ({ right: 0, missed: 0, damage: 0, lifted: 0 })), study: each(() => []), deadline: null, over: false, won: false, winner: null,
    };
    offerPaths(state, { now, random });
    return state;
  },

  act(state, id, move, tools) {
    if (!state.seats.includes(id) || state.gone.includes(id)) throw refuse('You’re watching this one. You’re in from the next game.');
    const { random, dictionary } = tools;
    if ('path' in move) {
      if (state.phase !== 'path' || move.n !== state.route.length) return;
      if (!state.paths[move.path]) throw refuse('Pick one of the paths.');
      state.votes[id] = move.path;
      return checkPath(state, tools);
    }
    if ('charm' in move) {
      if (state.phase !== 'spoils' || state.picked[id] || !state.offers[id]) return;
      if (!state.offers[id].includes(move.charm)) throw refuse('Pick one of the charms.');
      take(state, id, move.charm);
      return checkSpoils(state, tools);
    }
    if (move.n !== state.n) return; // meant for a round that's over
    if (move.ready) {
      if (state.phase === 'shown') {
        if (!state.ready.includes(id)) state.ready.push(id);
        if (present(state).every((x) => state.ready.includes(x))) carryOn(state, tools);
      } else if (state.phase === 'fight' && state.casts[id]) {
        if (!state.ready.includes(id)) state.ready.push(id);
        checkRound(state, tools);
      }
      return;
    }
    if (state.phase !== 'fight' && state.phase !== 'shrine') return;
    if ('lift' in move) {
      const it = active(state).find((c) => c.id === move.lift);
      if (state.phase !== 'fight' || !it) return; // someone else just lifted it
      if (state.hp[id] > 0 && !state.casts[id]) throw refuse('Your own word first.');
      if (it.tried.includes(id)) throw refuse('You’ve tried that one. Someone else can, or you can next round.');
      const ok = check(state, id, it, move.answer, dictionary);
      it.tried.push(id);
      if (ok) {
        state.curses = state.curses.filter((c) => c !== it);
        state.stats[id].lifted += 1;
        const points = has(state, id, 'salt') ? hurtFoe(state, 5) : 0;
        state.stats[id].damage += points;
        say(state, { what: 'lift', by: id, word: it.word.word, points });
      } else {
        learn(state.study[id], it.word, dictionary);
        say(state, { what: 'unlifted', by: id, word: it.word.word });
      }
      return checkRound(state, tools);
    }
    const card = state.hands[id]?.[move.card];
    if (state.casts[id]) return;
    if (!card) throw refuse(state.hp[id] > 0 ? 'Pick a word first.' : 'You’re down. You can still lift curses.');
    const ok = check(state, id, card, move.answer, dictionary);
    const result = { ok, type: card.type, stars: card.stars, solution: solution(card.word), answer: chooses(state, id) ? card.options[move.answer] : String(move.answer).trim().slice(0, 40) };
    state.casts[id] = result;
    if (ok) {
      state.stats[id].right += 1;
      state.streak[id] += 1;
      if (state.phase === 'fight') Object.assign(result, cast(state, id, card));
    } else {
      missed(state, id, card.word, dictionary);
      if (state.phase === 'shrine') state.hp[id] = Math.max(1, state.hp[id] - 5);
      else if (has(state, id, 'bell') && !state.belled.includes(id)) state.belled.push(id);
      else curse(state, card.word, id, random);
    }
    if (state.phase === 'shrine') return checkShrine(state, tools);
    say(state, { what: ok ? card.type : 'miss', by: id, points: result.points, who: result.who });
    together(state);
    checkRound(state, tools);
  },

  timeUp(state, tools) {
    if (state.phase === 'path') return checkPath(state, tools, true);
    if (state.phase === 'shown') return carryOn(state, tools);
    if (state.phase === 'spoils') {
      for (const id of present(state)) if (state.offers[id] && !state.picked[id]) take(state, id, state.offers[id][0]);
      return checkSpoils(state, tools);
    }
    if (state.phase === 'shrine') {
      for (const id of present(state)) state.casts[id] ??= { ok: false, late: true, type: 'shrine', stars: 3, solution: solution(state.hands[id][0].word) };
      return checkShrine(state, tools);
    }
    foeTurn(state, tools);
  },

  leave(state, id, tools) {
    if (!state.seats.includes(id) || state.gone.includes(id)) return;
    const before = present(state).length;
    state.gone.push(id);
    const left = present(state);
    if (!left.length) return end(state, false);
    if (state.phase === 'path') return checkPath(state, tools);
    if (state.phase === 'spoils') return checkSpoils(state, tools);
    if (state.phase === 'shrine') return checkShrine(state, tools);
    // The yokai was as strong as the party, so it gets weaker with it
    if (state.foe) { state.foe.hp = Math.max(1, Math.round((state.foe.hp * left.length) / before)); state.foe.max = Math.round((state.foe.max * left.length) / before); }
    if (state.phase === 'shown') { if (left.every((x) => state.ready.includes(x))) carryOn(state, tools); return; }
    if (alive(state).length) checkRound(state, tools); else end(state, false);
  },

  /** What a test player does now (npm run solo). `skill` is how often it's right. */
  bot(state, id, { random }, skill = 0.75) {
    if (state.gone.includes(id)) return null;
    const { phase, n } = state;
    if (phase === 'path') return id in state.votes ? null : { path: Math.floor(random() * state.paths.length), n: state.route.length };
    if (phase === 'spoils') return state.offers[id] && !state.picked[id] ? { charm: any(state.offers[id], random) } : null;
    if (phase === 'shown') return state.ready.includes(id) ? null : { ready: true, n };
    const answer = ({ word, options, right }) => {
      const ok = random() < skill;
      return chooses(state, id) ? (ok ? right : (right + 1) % options.length) : ok ? romaji(word.kana) : 'nu';
    };
    const hand = state.hands[id] ?? [];
    if (!state.casts[id] && hand.length) {
      const worst = Math.min(...alive(state).map((x) => state.hp[x] / state.max[x]));
      const want = worst < 0.4 ? 'heal' : state.foe?.plan.targets.length && state.shield < state.foe.plan.blow && random() < 0.45 ? 'guard' : 'strike';
      const fits = hand.filter((c) => c.type === want);
      const card = (fits.length ? fits : hand).reduce((a, b) => (b.stars > a.stars ? b : a));
      return { card: hand.indexOf(card), answer: answer(card), n };
    }
    if (phase !== 'fight') return null;
    const it = active(state).find((c) => !c.tried.includes(id));
    return it ? { lift: it.id, answer: answer(it), n } : null;
  },

  view(state, id) {
    const { phase, foe } = state;
    const playing = state.seats.includes(id) && !state.gone.includes(id);
    const shown = phase === 'shown';
    return {
      phase, n: state.n, seats: state.seats, gone: state.gone, levels: state.levels, hp: state.hp, max: state.max, charms: state.charms, stats: state.stats,
      areas: state.settings.areas, steps: STEPS, area: state.area, step: state.step, route: state.route, stop: state.stop,
      paths: phase === 'path' ? state.paths.map(({ kind, foe: f }) => ({ kind, foe: f && { sign: f.sign, word: f.word, kana: f.kana, name: f.name } })) : null, votes: state.votes,
      foe: foe && { sign: foe.sign, word: foe.word, kana: foe.kana, name: foe.name, hp: foe.hp, max: foe.max, charged: foe.charged, plan: foe.plan },
      shield: state.shield, hand: playing && (phase === 'fight' || phase === 'shrine') ? (state.hands[id] ?? []).map((card) => showCard(state, id, card)) : [],
      choose: playing && chooses(state, id), latin: playing && needsRomaji(state.levels[id]),
      // You see your own answer at once. Your friends' wait until the round is over, or they'd give away a curse before it's one
      casts: Object.fromEntries(Object.entries(state.casts).map(([who, { ok, type, stars, points, who: healed, late, answer, solution: s }]) => [who, { ok, type, stars, points, who: healed, late, answer: shown || who === id ? answer : null, solution: shown || who === id ? s : null }])),
      ready: state.ready, report: shown ? state.report : null, waiting: phase === 'fight' ? alive(state).filter((x) => !finished(state, x)) : [],
      curses: state.curses.map((c) => ({ id: c.id, word: c.word.word, by: c.by, active: c.since < state.n, tried: c.tried, options: playing && chooses(state, id) ? c.options : [], kana: playing && chooses(state, id) && !needsRomaji(state.levels[id]) ? c.word.kana : null, romaji: playing && needsRomaji(state.levels[id]) ? romaji(c.word.kana) : null })),
      offers: phase === 'spoils' && playing ? state.offers[id] ?? null : null, picked: phase === 'spoils' ? state.picked : {}, choosing: phase === 'spoils' ? present(state).filter((x) => state.offers[x] && !state.picked[x]) : [],
      log: state.log, seconds: { path: PATH_MS / 1000, shown: SHOWN_MS / 1000, spoils: SPOILS_MS / 1000 }[phase] ?? state.settings.seconds, won: state.won, study: state.over ? state.study : null,
    };
  },
};
