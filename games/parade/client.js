// The Night Parade table: the way so far, the yokai, your words, and the party.
import { avatarSvg } from '/avatars.js';
import { LEVELS } from '/levels.js';
import { play, soundButton } from '/sound.js';
import { wordsToLearn } from '/study.js';
import { button, el, fill, picture, stylesheet } from '/ui.js';
import { AREAS, CHARMS, STOPS, TYPES } from './page/names.js';

const ja = (textContent, className = '') => el('span', { lang: 'ja', textContent, className });
const ruby = (word, kana) => (!kana || word === kana ? ja(word) : el('ruby', { lang: 'ja' }, word, el('rt', { textContent: kana })));
const stars = (n) => el('span', { className: 'np-stars', textContent: '★'.repeat(n), ariaLabel: `${n} ${n === 1 ? 'star' : 'stars'}` });
const sign = (textContent, className = '') => el('b', { lang: 'ja', className: `np-sign ${className}`, textContent, ariaHidden: 'true' });

export function mount(root, { act }) {
  let now;
  let ends = null;
  let at = null; // what you're answering: { card } or { lift }
  let sending = false;
  let key = '';
  let lastTick = null;
  let seen = 0; // log lines already heard

  const way = el('ol', { className: 'np-way', ariaLabel: 'The way so far' });
  const where = el('strong', { className: 'np-where' });
  const bar = el('i');
  const stage = el('div', { className: 'np-stage' });
  const party = el('ul', { className: 'np-party' });
  party.dataset.players = ''; // the lobby puts the invite link under it
  const log = el('ol', { className: 'np-log', ariaLive: 'polite' });
  const curses = el('div', { className: 'np-curses' });
  const hand = el('div', { className: 'np-hand' });
  const ask = el('div', { className: 'np-ask' });
  const problem = el('p', { className: 'np-problem', role: 'alert' });
  const learning = wordsToLearn();
  const table = el('div', { className: 'np', hidden: true },
    el('header', { className: 'np-top' }, where, way, soundButton('np-soft')), el('div', { className: 'np-bar' }, bar),
    el('div', { className: 'np-main' }, el('div', { className: 'np-play' }, stage, curses, hand, ask, problem), el('div', { className: 'np-side' }, party, log)), learning.box);
  fill(root, table);
  stylesheet('/games/parade/page/style.css').then(() => { table.hidden = false; focus(); });

  const name = (id) => (id === now.you ? 'You' : now.names[id] ?? 'Someone');
  const lower = (id) => (id === now.you ? 'you' : now.names[id] ?? 'someone');
  const list = (ids) => ids.map(lower).join(ids.length > 2 ? ', ' : ' and ');
  const amIn = () => now.playing && now.view.seats.includes(now.you) && !now.view.gone.includes(now.you);
  const focus = () => { if (matchMedia('(hover: hover)').matches) ask.querySelector('input')?.focus({ preventScroll: true }); };

  async function send(move) {
    if (sending) return false;
    sending = true;
    problem.textContent = '';
    try { await act({ n: now.view.n, ...move }); return true; } catch (e) { problem.textContent = e.message; return false; } finally { sending = false; }
  }
  const tick = setInterval(() => {
    const whole = now?.view.seconds || 1;
    const left = ends === null ? null : Math.max(0, ends - performance.now()) / 1000;
    bar.style.transform = `scaleX(${left === null ? 0 : Math.min(1, left / whole)})`;
    bar.parentElement.classList.toggle('low', left !== null && left < 8);
    const second = left === null ? null : Math.ceil(left);
    if (second !== lastTick && second > 0 && second <= 5 && now.view.phase === 'fight' && now.view.waiting.includes(now.you)) play('tick');
    lastTick = second;
  }, 100);

  // The top, and the party

  function drawWay() {
    const { view } = now;
    where.textContent = AREAS[view.area].name;
    const total = view.steps + 1;
    const here = view.route.filter((r) => r.area === view.area);
    // While a stop is being played it's already in the route
    fill(way, Array.from({ length: total }, (_, i) => {
      const been = here[i];
      const current = i === (view.phase === 'path' ? here.length : here.length - 1);
      return el('li', { className: `${been ? 'been' : ''} ${current ? 'here' : ''} ${i === total - 1 ? 'boss' : ''}`, lang: 'ja', textContent: been ? been.sign : i === total - 1 ? STOPS.boss.sign : '', title: been ? STOPS[been.kind].name : i === total - 1 ? STOPS.boss.name : 'Unknown' });
    }));
  }

  function drawParty() {
    const { view } = now;
    fill(party, view.seats.map((id) => {
      const gone = view.gone.includes(id);
      const player = now.players.find((p) => p.id === id);
      const face = el('i', { className: 'np-face' });
      if (player) face.append(picture(avatarSvg(player.avatar)));
      const cast = view.casts[id];
      const status = gone ? 'left' : view.phase === 'over' ? LEVELS[view.levels[id] - 1].name
        : view.phase === 'path' ? (id in view.votes ? 'voted' : 'choosing') : view.phase === 'spoils' ? (view.choosing.includes(id) ? 'choosing' : 'ready')
          : view.phase === 'shown' ? (view.ready.includes(id) ? 'ready' : 'reading') : view.hp[id] <= 0 ? 'down' : cast ? (cast.ok ? 'got it!' : 'missed') : 'thinking';
      const health = el('span', { className: 'np-health', role: 'img', ariaLabel: `${view.hp[id]} of ${view.max[id]} health` }, el('i'));
      health.firstChild.style.width = `${(view.hp[id] / view.max[id]) * 100}%`;
      const aimed = view.phase === 'fight' && view.foe?.plan.targets.includes(id) && view.hp[id] > 0;
      return el('li', { className: `${gone ? 'gone' : ''} ${view.hp[id] <= 0 ? 'down' : ''} ${cast ? (cast.ok ? 'right' : 'wrong') : ''}` }, face,
        el('div', {}, el('p', {}, el('b', { textContent: name(id) }), el('small', { textContent: status }), aimed && el('em', { textContent: `−${view.foe.plan.blow}`, title: 'The blow coming this way, before guards' })), health,
          el('p', { className: 'np-hp' }, el('span', { textContent: `${view.hp[id]} / ${view.max[id]}` }), el('span', { className: 'np-charms' }, view.charms[id].map((c) => el('abbr', { lang: 'ja', textContent: CHARMS[c].sign, title: `${CHARMS[c].name}: ${charmAbout(c, id)}` }))))));
    }));
  }
  const charmAbout = (c, id) => (LEVELS[now.view.levels[id] - 1] && now.view.levels[id] <= 2 && CHARMS[c].choose) || CHARMS[c].about;

  const SAID = {
    meet: (l) => [ruby(l.word), ` appears. ${l.name}.`], won: (l) => [ruby(l.word), ' is beaten!'], rest: () => ['You rest by a fire. The curses are gone.'],
    strike: (l) => [`${name(l.by)} ${l.by === now.you ? 'strike' : 'strikes'} for ${l.points}`], guard: (l) => [`${name(l.by)} ${l.by === now.you ? 'guard' : 'guards'}: ${l.points} blocked`],
    heal: (l) => [`${name(l.by)} ${l.by === now.you ? 'heal' : 'heals'} ${l.who ? (l.who === l.by ? (l.by === now.you ? 'yourself' : 'themselves') : lower(l.who)) : 'everyone'} for ${l.points}`],
    miss: (l) => [`${name(l.by)} missed`], together: (l) => [`All together! ${l.points} more damage`],
    lift: (l) => [`${name(l.by)} lifted `, ja(l.word), l.points ? ` for ${l.points} damage` : ''], unlifted: (l) => [`${name(l.by)} couldn’t lift `, ja(l.word)],
  };
  function drawLog() { fill(log, now.view.log.slice(-7).reverse().map((l) => el('li', { className: l.what }, SAID[l.what](l)))); }

  // The middle: whatever is in front of you

  function intent({ plan }) {
    const at_ = list(plan.targets);
    return { hit: ['撃', `Will hit ${at_} for ${plan.blow}`], all: ['撃', `Will hit everyone for ${plan.blow}`], drain: ['撃', `Will hit ${at_} for ${plan.blow}, and heal by it`],
      curse: ['呪', `Will curse you with ${plan.count} ${plan.count === 1 ? 'word' : 'words'}`], brace: ['盾', 'Braced: takes half damage this round'], charge: ['力', 'Gathering strength: its next blow is double'] }[plan.kind];
  }
  function drawFoe() {
    const { view } = now;
    const { foe } = view;
    const life = el('div', { className: 'np-life', role: 'img', ariaLabel: `${foe.hp} of ${foe.max} health` }, el('i'));
    life.firstChild.style.width = `${(foe.hp / foe.max) * 100}%`;
    const [mark, text] = intent(foe);
    const blocks = view.shield > 0 && foe.plan.targets.length > 0;
    return el('div', { className: `np-foe ${view.stop} ${foe.charged ? 'charged' : ''}` }, el('div', { className: 'np-moon' }, sign(foe.sign)),
      el('div', { className: 'np-about' }, el('h2', {}, ruby(foe.word, foe.kana)), el('p', { textContent: foe.name }), life, el('p', { className: 'np-count', textContent: `${foe.hp} / ${foe.max}` }),
        view.phase === 'fight' && el('p', { className: 'np-intent' }, sign(mark), el('span', { textContent: text }), blocks && el('em', { textContent: `Guard ${view.shield}` }))));
  }

  function drawResults() {
    const { view, you } = now;
    const r = view.report;
    const lines = !r ? [] : [
      ...r.hits.map((h) => `${name(h.id)} ${h.id === you ? 'take' : 'takes'} ${h.points || 'no'} damage${h.points ? '' : ', thanks to a guard'}.`), r.blocked > 0 && `Guards blocked ${r.blocked}.`, r.healed > 0 && `It healed ${r.healed}.`,
      r.kind === 'charge' && 'It gathers its strength. The next blow is double!', r.kind === 'brace' && 'It kept its guard up.', r.count > 0 && `It left ${r.count === 1 ? 'a new curse' : `${r.count} new curses`}.`,
      r.haunted > 0 && `${r.haunted === 1 ? 'A curse' : `${r.haunted} curses`} hurt everyone for ${r.haunted}.`, ...r.fell.map((id) => `${name(id)} ${id === you ? 'are' : 'is'} down!`)].filter(Boolean);
    const cast = view.seats.filter((id) => view.casts[id]);
    return el('div', { className: 'np-results' }, lines.length > 0 && el('ul', { className: 'np-lines' }, lines.map((textContent) => el('li', { textContent }))),
      cast.length > 0 && el('ul', { className: 'np-answers' }, cast.sort((a, b) => (b === you) - (a === you)).map((id) => answered(id, view.casts[id]))),
      amIn() && !view.ready.includes(you) ? button('Next', () => send({ ready: true }), 'np-go') : el('p', { className: 'np-quiet', textContent: 'Waiting for the others…' }));
  }
  const answered = (id, { ok, late, answer, solution: s }) => el('li', { className: ok ? 'right' : 'wrong' }, el('small', { textContent: `${name(id)} ${ok ? 'got it' : late ? 'ran out of time' : 'missed'}` }),
    el('span', { className: 'np-word' }, ruby(s.word, s.kana)), el('span', { textContent: `${s.romaji}: ${s.english}${s.note ? ` (${s.note})` : ''}` }), !ok && answer && el('small', {}, `${id === now.you ? 'You' : 'They'} said: `, ja(answer)));

  function drawPaths() {
    const { view, you } = now;
    return el('div', { className: 'np-choose' }, el('h2', { textContent: view.paths.length > 1 ? 'Which way?' : 'There’s only one way on' }),
      el('div', { className: 'np-cards' }, view.paths.map((p, i) => {
        const votes = view.seats.filter((id) => view.votes[id] === i);
        const it = el('button', { type: 'button', className: `np-card ${p.kind} ${view.votes[you] === i ? 'mine' : ''}`, disabled: !amIn(), onclick: () => send({ path: i, n: view.route.length }) }, sign(p.foe?.sign ?? STOPS[p.kind].sign),
          el('strong', { textContent: STOPS[p.kind].name }), p.foe && el('span', {}, ruby(p.foe.word, p.foe.kana), el('small', { textContent: p.foe.name })), el('small', { textContent: STOPS[p.kind].about }), votes.length > 0 && el('em', { textContent: votes.map(name).join(', ') }));
        return it;
      })));
  }
  function drawSpoils() {
    const { view, you } = now;
    const picked = view.picked[you];
    if (!view.offers || picked) return el('div', { className: 'np-choose' }, picked && sign(CHARMS[picked].sign, 'big'), el('h2', { textContent: picked ? `You took the ${CHARMS[picked].name.toLowerCase()}` : 'Nothing for you this time' }),
      el('p', { className: 'np-quiet', textContent: view.choosing.length ? `Waiting for ${list(view.choosing)}…` : '' }));
    return el('div', { className: 'np-choose' }, el('h2', { textContent: 'Pick a charm' }), el('div', { className: 'np-cards' }, view.offers.map((c) => el('button', { type: 'button', className: `np-card ${CHARMS[c].rare ? 'elite' : ''}`, onclick: () => send({ charm: c }) },
      sign(CHARMS[c].sign), el('strong', { textContent: CHARMS[c].name }), el('span', { textContent: charmAbout(c, you) }), CHARMS[c].rare && el('small', { textContent: 'Rare' })))));
  }
  function drawEnd() {
    const { view } = now;
    return el('div', { className: 'np-choose end' }, sign(view.won ? '朝' : '夜', 'big'), el('h2', { textContent: view.won ? 'Morning! You made it through the night.' : 'The night wins this time.' }),
      el('p', { textContent: view.won ? `${view.route.length} stops, and every one of you saw the sun come up.` : `You got ${view.route.length} ${view.route.length === 1 ? 'stop' : 'stops'} in, as far as ${AREAS[view.area].name.toLowerCase()}. Try another way?` }),
      el('ul', { className: 'np-stats' }, view.seats.map((id) => { const s = view.stats[id]; return el('li', {}, el('b', { textContent: name(id) }), el('span', { textContent: `${s.right} right, ${s.missed} missed · ${s.damage} damage · ${s.lifted} ${s.lifted === 1 ? 'curse' : 'curses'} lifted` })); })));
  }

  // Your words, the curses, and the answer

  const canCast = () => amIn() && ['fight', 'shrine'].includes(now.view.phase) && !now.view.casts[now.you] && now.view.hand.length > 0;
  const canLift = () => amIn() && now.view.phase === 'fight' && !canCast();
  const mayTry = (c) => canLift() && c.active && !c.tried.includes(now.you);

  function drawCurses() {
    const { view } = now;
    curses.hidden = !view.curses.length || ['over', 'path', 'spoils', 'shrine'].includes(view.phase);
    fill(curses, el('strong', {}, sign('呪'), el('span', { textContent: 'Curses' })), view.curses.map((c) => {
      const it = el('button', { type: 'button', className: at?.lift === c.id ? 'on' : '', disabled: !mayTry(c), title: c.active ? 'Hurts everyone for 1 each round until someone answers it' : 'Wakes next round', onclick: () => choose({ lift: c.id }) },
        ja(c.word), el('small', { textContent: !c.active ? 'next round' : c.tried.includes(now.you) ? 'tried' : c.by ? `${c.by === now.you ? 'your' : `${now.names[c.by] ?? 'someone'}’s`} miss` : 'yokai' }));
      return it;
    }));
  }
  function drawHand() {
    const { view, you } = now;
    const mine = view.casts[you];
    hand.hidden = !['fight', 'shrine'].includes(view.phase) || !amIn();
    if (hand.hidden) return;
    if (mine) return fill(hand, el('ul', { className: 'np-answers' }, answered(you, mine)));
    if (!view.hand.length) return fill(hand, el('p', { className: 'np-quiet', textContent: 'You’re down, but you can still lift curses.' }));
    fill(hand, view.hand.map((c, i) => el('button', { type: 'button', className: `np-spell ${c.type} ${at?.card === i ? 'on' : ''}`, ariaPressed: String(at?.card === i), onclick: () => choose({ card: i }) },
      el('span', { className: 'np-type' }, sign(TYPES[c.type].sign), el('span', { textContent: TYPES[c.type].name }), stars(c.stars)), el('span', { className: 'np-word' }, ruby(c.word, c.romaji ?? c.kana)),
      (c.english || c.first) && el('small', {}, c.first && ja(`${c.first}…`), c.first && c.english && ' ', c.english))));
  }
  function choose(next) {
    at = next;
    drawCurses();
    drawHand();
    drawAsk();
    focus();
  }
  function drawAsk() {
    const { view, you } = now;
    const lift = at?.lift && view.curses.find((c) => c.id === at.lift);
    const it = at && ('card' in at ? canCast() && view.hand[at.card] : lift && mayTry(lift) && lift);
    if (!it) {
      at = null;
      const tries = view.curses.some(mayTry);
      const waiting = view.phase === 'fight' && amIn() && view.casts[you];
      return fill(ask, canCast() && el('p', { className: 'np-quiet', textContent: view.phase === 'shrine' ? 'Read the shrine’s word.' : 'Pick a word to use this round.' }),
        waiting && tries && !view.ready.includes(you) && el('div', { className: 'np-row' }, el('span', { textContent: 'You can still try a curse.' }), button('I’m done', () => send({ ready: true }), 'np-soft')),
        waiting && (!tries || view.ready.includes(you)) && el('p', { className: 'np-quiet', textContent: view.waiting.length ? `Waiting for ${list(view.waiting)}…` : '' }));
    }
    const move = lift ? { lift: lift.id } : { card: at.card };
    if (view.choose) {
      return fill(ask, el('p', {}, 'What does ', ruby(it.word, it.romaji ?? it.kana), ' mean?'), el('div', { className: 'np-options' }, it.options.map((text, i) => button(text, () => answer({ ...move, answer: i })))));
    }
    const input = el('input', { lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40, placeholder: 'Kana or romaji', ariaLabel: `How is ${it.word} read?` });
    fill(ask, el('form', { onsubmit: async (e) => { e.preventDefault(); if (!input.value.trim()) return; if (!(await answer({ ...move, answer: input.value }))) input.select(); } },
      el('label', {}, 'How is ', ja(it.word), ' read?'), input, el('button', { className: 'np-go', textContent: lift ? 'Lift it' : TYPES[it.type].go })));
  }
  async function answer(move) { const ok = await send(move); if (!ok) play('no'); return ok; }

  function onKey(e) {
    if (!now || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const n = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1;
    if (n < 0) return;
    const options = ask.querySelectorAll('.np-options button');
    if (options.length) options[n]?.click(); else if (canCast()) hand.querySelectorAll('.np-spell')[n]?.click(); else stage.querySelectorAll('.np-card')[n]?.click();
  }
  document.addEventListener('keydown', onKey);

  function sounds(before) {
    const { view, you } = now;
    const fresh = view.log.filter((l) => l.at > seen);
    seen = Math.max(seen, ...view.log.map((l) => l.at));
    if (!before) return;
    if (view.phase === 'over' && before.phase !== 'over') return play(view.won ? 'win' : 'lost');
    const mine = view.casts[you];
    if (mine && !before.casts[you]) play(mine.ok ? 'right' : 'wrong');
    else if (fresh.some((l) => l.what === 'won')) play('win');
    else if (view.phase === 'shown' && before.phase !== 'shown') play(view.report?.hits.some((h) => h.points) ? 'stamp' : 'tap');
    else if (view.phase !== before.phase || view.n !== before.n) play('turn');
    else if (fresh.length) play('word', 3 + fresh.length);
    const foe = stage.querySelector('.np-moon');
    if (foe && before.foe && view.foe && view.foe.hp < before.foe.hp && before.foe.word === view.foe.word) { foe.classList.remove('struck'); void foe.offsetWidth; foe.classList.add('struck'); }
  }

  return {
    update(next) {
      const before = now?.view;
      now = next;
      const { view, you, left, playing } = now;
      ends = playing && left !== null ? performance.now() + left : null;
      bar.parentElement.classList.toggle('off', ends === null);
      const turned = !before || before.phase !== view.phase || before.n !== view.n || before.route.length !== view.route.length;
      if (turned) { at = view.phase === 'shrine' ? { card: 0 } : null; problem.textContent = ''; }
      table.dataset.area = view.area;
      table.classList.toggle('over', view.phase === 'over');
      table.classList.toggle('won', view.won);
      drawWay();
      drawParty();
      drawLog();
      const scene = view.phase === 'over' ? drawEnd() : view.phase === 'path' ? drawPaths() : view.phase === 'spoils' ? drawSpoils()
        : view.phase === 'shrine' ? el('div', { className: 'np-choose' }, sign(STOPS.shrine.sign, 'big'), el('h2', { textContent: 'The shrine asks for a word' }), el('p', { textContent: STOPS.shrine.about })) : null;
      const focused = stage.contains(document.activeElement) ? [...stage.querySelectorAll('button')].indexOf(document.activeElement) : -1;
      fill(stage, scene, !scene && view.foe && view.stop !== 'shrine' && drawFoe(), !scene && view.phase === 'shown' && drawResults());
      if (focused >= 0) stage.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
      drawCurses();
      drawHand();
      // What you're typing stays when a friend does something
      const asking = JSON.stringify([view.phase, view.n, at, view.casts[you], view.ready.includes(you), view.waiting, view.curses.map((c) => [c.id, c.tried])]);
      const typing = !turned && at && ask.querySelector('input') && (('card' in at && canCast()) || view.curses.some((c) => c.id === at.lift && mayTry(c)));
      if (asking !== key && !typing) { drawAsk(); if (turned || at) focus(); }
      key = asking;
      learning.show({ study: view.study, you, name, title: 'Words to learn from this night' });
      sounds(before);
    },
    stop() { clearInterval(tick); document.removeEventListener('keydown', onKey); },
  };
}
