// The karuta mat: the word being called, the cards, and everyone's winnings.
import { avatarSvg } from '/avatars.js';
import { LEVELS } from '/levels.js';
import { play, soundButton, soundOn } from '/sound.js';
import { hear, wordsToLearn } from '/study.js';
import { button, el, fill, picture, stylesheet } from '/ui.js';

const KEYS = '12345qwertasdfgzxcvb'; // five in a row, as on the mat
const ja = (textContent, className = '') => el('span', { lang: 'ja', textContent, className });
const moves = () => document.documentElement.dataset.motion === 'on' || !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mount(root, { act }) {
  const status = el('p', { className: 'ka-status', role: 'status' });
  const said = el('p', { className: 'ka-said', lang: 'ja' });
  const more = el('div', { className: 'ka-more' });
  const bar = el('div', { className: 'ka-bar' }, el('i'));
  const mat = el('div', { className: 'ka-mat', role: 'group', ariaLabel: 'Cards' });
  const players = el('ul', { className: 'ka-players' });
  players.dataset.players = '';
  const learning = wordsToLearn();
  const table = el('div', { className: 'ka', hidden: true },
    el('header', { className: 'ka-top' }, el('strong', {}, ja('かるた')), status, soundButton('ka-small')),
    el('div', { className: 'ka-call' }, said, more), bar,
    el('div', { className: 'ka-main' }, mat, players), learning.box);
  fill(root, table);
  stylesheet('/games/karuta/page/style.css').then(() => { table.hidden = false; });

  let now = null;
  let ends = null;
  let whole = 1;
  let saidKey = '';
  let moreKey = '';
  let resultKey = '';
  const cards = new Map(); // card id to its button
  const tick = setInterval(() => {
    const part = ends === null ? 0 : Math.max(0, Math.min(1, (ends - performance.now()) / whole));
    bar.firstChild.style.transform = `scaleX(${part})`;
  }, 100);

  const name = (id) => (id === now.you ? 'You' : now.names[id] ?? 'Someone');
  const list = (ids) => ids.map(name).join(' and ');
  const send = (move) => act({ ...move, n: now.view.n }).catch(() => {}); // a touch that comes too late is nothing to explain
  const playing = () => now.playing && now.view.seats.includes(now.you) && !now.view.gone.includes(now.you);

  function touch(at) {
    const { view, you } = now;
    if (!playing() || view.phase !== 'call' || view.out.includes(you) || !view.cards[at]) return;
    cards.get(view.cards[at].id)?.classList.add('pressed');
    send({ touch: at });
  }

  function drawCards() {
    const { view, you } = now;
    mat.style.setProperty('--rows', view.size / 5);
    const before = new Map([...cards].map(([id, it]) => [id, it.getBoundingClientRect()]));
    const here = new Set();
    view.cards.forEach((card, at) => {
      if (!card) return;
      here.add(card.id);
      let it = cards.get(card.id);
      const fresh = !it;
      if (fresh) {
        it = el('button', { type: 'button', className: 'ka-card' });
        // A press counts at once, not when the finger lifts
        it.addEventListener('pointerdown', (e) => { if (e.button === 0) touch(Number(it.dataset.at)); });
        it.addEventListener('click', (e) => { if (e.detail === 0) touch(Number(it.dataset.at)); });
        cards.set(card.id, it);
        mat.append(it);
      }
      it.dataset.at = at;
      it.style.gridArea = `${Math.floor(at / 5) + 1} / ${(at % 5) + 1}`;
      const key = JSON.stringify([card, at]);
      if (it.dataset.key !== key) {
        it.dataset.key = key;
        it.style.setProperty('--long', Math.max(2, [...(card.word ?? '')].length)); // the word is sized to fit
        it.style.setProperty('--room', card.romaji ? '1.8rem' : '.7rem');
        fill(it, el('kbd', { textContent: KEYS[at].toUpperCase(), ariaHidden: 'true' }), view.dark ? el('span', { className: 'ka-back', ariaHidden: 'true' }) : [
          el('span', { className: `ka-word${card.romaji && [...card.word].length > 3 ? ' flat' : ''}`, lang: 'ja' }, card.kana && card.kana !== card.word ? el('ruby', {}, card.word, el('rt', { textContent: card.kana })) : card.word),
          card.romaji && el('small', { textContent: card.romaji })]);
        it.ariaLabel = view.dark ? `Card ${KEYS[at]}, face down` : `${card.word}${card.gold ? ', gold' : ''}`;
      }
      const wrong = view.touched.some((t) => t.at === at);
      const right = view.result?.at === at;
      for (const [look, on] of Object.entries({ gold: card.gold, down: view.dark, wrong, right, taken: right && view.result.by, faded: view.phase === 'done' && !right && !wrong })) it.classList.toggle(look, Boolean(on));
      if (view.phase !== 'call' || view.touched.some((t) => t.by === you)) it.classList.remove('pressed');
      const old = before.get(card.id);
      if (moves()) {
        const box = it.getBoundingClientRect();
        if (old && (Math.abs(old.x - box.x) > 4 || Math.abs(old.y - box.y) > 4) && view.phase === 'set') {
          it.animate([{ translate: `${old.x - box.x}px ${old.y - box.y}px`, rotate: '-12deg' }, { translate: '0 0', rotate: '0deg' }], { duration: 700, easing: 'cubic-bezier(.3,.9,.3,1)' });
        } else if (fresh) it.animate([{ translate: '0 -3rem', rotate: '9deg', opacity: 0 }, { translate: '0 0', rotate: '0deg', opacity: 1 }], { duration: 300, delay: view.phase === 'look' ? at * 45 : 0, easing: 'ease-out', fill: 'backwards' });
      }
    });
    for (const [id, it] of cards) if (!here.has(id)) { it.remove(); cards.delete(id); }
    mat.classList.toggle('live', playing() && view.phase === 'call' && !view.out.includes(you));
  }

  /** The card that was won flies to whoever has it. */
  function fly(at, by) {
    const it = cards.get(now.view.cards[at]?.id);
    const to = players.querySelector(`[data-id="${CSS.escape(by)}"]`);
    if (!it || !to || !moves()) return;
    const [a, b] = [it.getBoundingClientRect(), to.getBoundingClientRect()];
    it.animate([{ scale: 1 }, { scale: 1.25, rotate: '-6deg', offset: 0.25 }, { scale: 1.25, rotate: '-6deg', offset: 0.6 }, { translate: `${b.x + b.width / 2 - a.x - a.width / 2}px ${b.y + b.height / 2 - a.y - a.height / 2}px`, scale: 0.25, rotate: '200deg' }], { duration: 1500, easing: 'ease-in-out' });
  }

  function drawPlayers() {
    const { view, you, players: people } = now;
    fill(players, view.seats.map((id) => {
      const won = view.won[id];
      const person = people?.find((p) => p.id === id);
      const wrong = view.touched.find((t) => t.by === id);
      const got = view.result?.by === id;
      const note = view.gone.includes(id) ? 'left' : view.phase === 'over' ? LEVELS[view.levels[id] - 1].name : wrong ? (wrong.lost ? 'wrong card, gives one back' : 'wrong card, sits out one more') : got ? 'got it!' : view.phase === 'call' && view.out.includes(id) ? 'sitting out' : ['look', 'done'].includes(view.phase) && view.ready.includes(id) ? 'ready' : LEVELS[view.levels[id] - 1].name;
      const it = el('li', { className: [view.gone.includes(id) && 'gone', wrong && 'wrong', got && 'got', view.winners.includes(id) && 'won'].filter(Boolean).join(' ') },
        el('span', { className: 'ka-face' }, person?.avatar && picture(avatarSvg(person.avatar))),
        el('span', { className: 'ka-who' }, el('b', { textContent: now.names[id] ?? 'Someone' }), id === you && el('em', { textContent: 'you' }), el('small', { textContent: note })),
        el('span', { className: 'ka-pile' }, el('b', { textContent: won.points }), el('small', { textContent: won.points === 1 ? 'point' : 'points' })));
      it.dataset.id = id;
      return it;
    }));
  }

  function drawCall() {
    const { view, you } = now;
    const { phase, result } = view;
    const w = result?.word;
    const key = JSON.stringify([view.n, phase, view.said]);
    if (key !== saidKey) {
      const grew = phase === 'call' && saidKey;
      saidKey = key;
      said.lang = /[a-z]/.test(view.said) ? 'en' : 'ja';
      if (phase === 'done') fill(said, w.word === w.kana ? w.word : el('ruby', { lang: 'ja' }, w.word, el('rt', { textContent: w.kana })));
      else {
        // The newest sound pops in
        const old = said.dataset.said ?? '';
        const start = view.said.startsWith(old) ? old : '';
        fill(said, phase === 'call' ? [start, el('span', { className: 'new', textContent: view.said.slice(start.length) }), !view.whole && el('span', { className: 'ka-dots', textContent: '…' })] : '');
      }
      said.dataset.said = phase === 'call' ? view.said : '';
      if (grew) play('tick');
      if (view.whole && phase === 'call' && soundOn()) hear(view.voice);
    }
    const cards = view.cards.filter(Boolean).length;
    status.textContent = phase === 'over' ? `${list(view.winners)} ${view.winners.length > 1 || view.winners[0] === you ? 'win' : 'wins'}!`
      : phase === 'look' ? 'Learn where the cards are' : phase === 'done' ? (result.by ? `${name(result.by)} took it in ${(result.ms / 1000).toFixed(1)} s${result.gold ? ', a gold one' : ''}!` : result.ghost ? 'A ghost! It wasn’t on the mat.' : 'Nobody got it.')
        : view.surprise === 'wind' && phase === 'set' ? 'The wind mixes the cards!' : view.dark ? 'Lights out! Where was it?' : phase === 'set' ? 'Get ready…' : playing() && view.out.includes(you) ? 'You’re out until the next call' : 'Which card is it?';
    const next = JSON.stringify([phase, view.n, view.ready.includes(you), cards, playing()]);
    if (next === moreKey) return;
    moreKey = next;
    const ready = (text) => playing() && button(view.ready.includes(you) ? 'Waiting for the others…' : text, () => { play('tap'); send({ ready: true }); }, 'ka-go');
    const go = ready(phase === 'look' ? 'I’m ready' : 'Next');
    if (go) go.disabled = view.ready.includes(you);
    fill(more, phase === 'done' ? [el('span', {}, el('b', { textContent: w.romaji }), ' means ', el('b', { textContent: w.english }), w.note && el('small', { textContent: w.note })), go]
      : phase === 'look' ? [el('span', { textContent: `${cards} cards. Touch the one that’s called, and nothing else.` }), go]
        : phase === 'over' ? view.seats.filter((id) => view.stats[id].fastest).sort((a, b) => view.stats[a].fastest - view.stats[b].fastest).slice(0, 1).map((id) => el('span', { textContent: `Fastest hand: ${name(id)}, ${(view.stats[id].fastest / 1000).toFixed(1)} s` }))
          : el('span', { textContent: `${cards} ${cards === 1 ? 'card' : 'cards'} left` }));
  }

  function noises() {
    const { view, you } = now;
    const key = JSON.stringify([view.n, view.phase === 'done' && view.result.by, view.phase === 'over', view.touched.length, view.phase === 'set' && view.surprise]);
    if (key === resultKey) return;
    const first = !resultKey;
    resultKey = key;
    if (first) return;
    if (view.phase === 'over') play('win');
    else if (view.phase === 'done') { if (view.result.by) { play('stamp'); if (view.result.by === you) play('right', 1, 0.15); fly(view.result.at, view.result.by); } else if (!view.result.ghost) play('lost'); else if (!view.touched.length) play('right'); }
    else if (view.touched.length) play('no');
    else if (view.phase === 'set' && view.surprise) play('turn');
  }

  function onKey(e) {
    if (!now || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    const at = KEYS.indexOf(e.key.toLowerCase());
    if (at >= 0 && e.key.length === 1) touch(at);
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && ['look', 'done'].includes(now.view.phase) && playing() && !now.view.ready.includes(now.you)) { e.preventDefault(); send({ ready: true }); }
  }
  document.addEventListener('keydown', onKey);

  return {
    update(next) {
      now = next;
      const { view } = now;
      table.classList.toggle('dark', view.dark);
      table.classList.toggle('over', view.phase === 'over');
      drawCall();
      drawPlayers();
      drawCards();
      noises();
      ends = now.playing && next.left !== null && view.limit ? performance.now() + next.left : null;
      whole = view.limit || 1;
      bar.classList.toggle('off', ends === null);
      learning.show({ study: view.study, you: next.you, name, title: 'Words to learn from this mat',
        about: (id) => `${view.won[id].cards} ${view.won[id].cards === 1 ? 'card' : 'cards'}, ${view.stats[id].wrong} wrong${view.stats[id].fastest ? `, fastest ${(view.stats[id].fastest / 1000).toFixed(1)} s` : ''}` });
    },
    stop() { clearInterval(tick); document.removeEventListener('keydown', onKey); },
  };
}
