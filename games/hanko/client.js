// The hanko table: players, the board, and a panel over the board for questions.
import { wordsToAnki } from '/anki.js';
import { howCommon } from '/frequency.js';
import { romajiToKana } from '/kana.js';
import { LEVELS } from '/levels.js';
import { play, soundButton } from '/sound.js';
import { button, el, fill, stylesheet } from '/ui.js';
import { SEALS, face } from './page/faces.js';

const THEMES = { food: ['食', 'Food'], thing: ['物', 'Things'], place: ['所', 'Places'], life: ['生', 'Nature'], act: ['動', 'Actions'], mind: ['心', 'People'], deck: ['', 'Own card'] };
const ja = (textContent, className = '') => el('span', { lang: 'ja', textContent, className });
const ruby = (word, kana) => (!kana || word === kana ? ja(word) : el('ruby', { lang: 'ja' }, word, el('rt', { textContent: kana })));

const common = (often) => { const { label, about } = howCommon(often); return el('small', { className: 'hk-often', textContent: label, title: about }); };

function hear(kana) {
  try {
    const say = Object.assign(new SpeechSynthesisUtterance(kana), { lang: 'ja-JP', rate: 0.85 });
    speechSynthesis.cancel();
    speechSynthesis.speak(say);
  } catch { /* no voice on this device */ }
}

export function mount(root, { act }) {
  const roundText = el('span', { className: 'hk-round' });
  const say = el('p', { className: 'hk-say', role: 'status' });
  const hint = el('p', { className: 'hk-hint' });
  const again = button('', () => send({ arm: !now.view.armed }), 'hk-again');
  const bar = el('div', { className: 'hk-bar' }, el('span'));
  const problem = el('p', { className: 'hk-problem', role: 'alert' });
  const board = el('div', { className: 'hk-board' });
  const panel = el('div', { className: 'hk-panel', hidden: true });
  const players = el('ol', { className: 'hk-players' });
  players.dataset.players = ''; // the lobby puts the invite link under it
  const below = el('section', { className: 'hk-below' });
  const toAnki = wordsToAnki();
  const table = el('div', { className: 'hk', hidden: true },
    el('header', { className: 'hk-top' }, el('strong', {}, ja('判子'), ' Hanko battle'), roundText, soundButton('hk-small')),
    el('div', { className: 'hk-main' },
      el('div', { className: 'hk-play' }, el('div', { className: 'hk-status' }, el('div', {}, say, hint), again), bar, problem, el('div', { className: 'hk-stage' }, board, panel)),
      players),
    below);
  fill(root, table);
  stylesheet('/games/hanko/page/style.css').then(() => { table.hidden = false; focus(); });

  let now = null; // the latest from the server
  let cells = [];
  let shownOwn = []; // the stamps as last drawn, to animate only new ones
  let column = null; // a letter pressed, waiting for its number
  let panelKey = '';
  let belowKey = '';
  let playersKey = '';
  let turnKey = '';
  let ends = null;
  let whole = 1;
  let sending = false;

  async function send(move) {
    if (sending) return false;
    sending = true;
    problem.textContent = '';
    try { await act(move); return true; } catch (e) { problem.textContent = e.message; return false; } finally { sending = false; }
  }
  const tick = setInterval(() => {
    const part = ends === null ? 0 : Math.max(0, Math.min(1, (ends - performance.now()) / whole));
    bar.firstChild.style.transform = `scaleX(${part})`;
    bar.classList.toggle('low', part < 0.3);
  }, 100);

  const name = (id) => (id === now.you ? 'You' : now.names[id] ?? 'Someone');
  const does = (id, you, they) => `${name(id)} ${id === now.you ? you : they}`;
  const seat = (id) => now.view.seats.indexOf(id);
  const coord = (i) => 'ABCDEF'[i % now.view.size] + (Math.floor(i / now.view.size) + 1);
  const amIn = () => seat(now.you) >= 0 && !now.view.gone.includes(now.you);
  const focus = () => panel.querySelector('input, .hk-focus:not(:disabled)')?.focus({ preventScroll: true });

  // Board

  const LANDS = 0.38; // seconds until the seal hits the paper: 40% of hk-press in style.css
  /** A seal comes down on a square, presses, and lifts off to leave its print. `old` is the stamp it lands on, if there was one. */
  function stampOn(cell, owner, old) {
    const drops = Array.from({ length: 10 }, (_, n) => {
      const drop = el('i', { className: 'hk-drop' });
      const angle = (n + Math.random()) * (Math.PI / 5);
      const far = 60 + Math.random() * 45;
      drop.style.setProperty('--to', `${Math.round(Math.cos(angle) * far)}cqw ${Math.round(Math.sin(angle) * far)}cqw`);
      drop.style.setProperty('--big', (0.5 + Math.random()).toFixed(2));
      return drop;
    });
    const ink = el('span', { className: `hk-ink s${seat(owner)}`, ariaHidden: 'true' }, old && el('span', { className: `hk-stamp s${seat(old)} crushed`, lang: 'ja', textContent: SEALS[seat(old)] }), el('i', { className: 'hk-ring' }), drops, el('span', { className: `hk-seal s${seat(owner)}` }));
    cell.append(ink);
    cell.classList.add('stamping');
    board.classList.remove('thump');
    void board.offsetWidth;
    board.classList.add('thump');
    play('stamp', 1, LANDS);
    setTimeout(() => { ink.remove(); cell.classList.remove('stamping'); }, 1300);
  }

  function drawBoard() {
    const { view, you } = now;
    if (cells.length !== view.size ** 2) {
      cells = Array.from({ length: view.size ** 2 }, (_, i) => button('', () => pick(i), 'hk-cell'));
      const corner = () => el('i', { ariaHidden: 'true' });
      fill(board, corner(), Array.from({ length: view.size }, (_, i) => el('i', { ariaHidden: 'true', textContent: 'ABCDEF'[i] })),
        cells.flatMap((cell, i) => [i % view.size === 0 && el('i', { ariaHidden: 'true', textContent: i / view.size + 1 }), cell]));
      board.classList.toggle('six', view.size === 6);
    }
    const mine = view.phase === 'pick' && view.turn === you;
    const first = shownOwn.length !== cells.length || view.themes.join() !== board.dataset.themes;
    // The answer covers the board, so a new stamp waits until it's gone
    const own = view.phase === 'shown' && !first ? view.own.map((id, i) => (i === view.question.cell ? shownOwn[i] : id)) : view.own;
    cells.forEach((cell, i) => {
      const owner = own[i];
      const [kanji, theme] = THEMES[view.themes[i]] ?? ['', ''];
      const locked = view.locked[i] && !(view.phase === 'shown' && i === view.question.cell);
      const key = [owner, locked, kanji].join();
      if (cell.dataset.key !== key) {
        cell.dataset.key = key;
        const fresh = owner && !first && shownOwn[i] !== owner;
        fill(cell, ja(kanji, 'hk-kanji'), el('small', { textContent: theme }), owner && el('span', { className: `hk-stamp s${seat(owner)} ${fresh ? 'new' : ''}`, lang: 'ja', textContent: SEALS[seat(owner)] }),
          locked && el('span', { className: 'hk-lock', textContent: 'locked' }));
        if (fresh) stampOn(cell, owner, shownOwn[i]);
      }
      cell.ariaLabel = `${coord(i)}, ${theme}${owner ? `, ${owner === you ? 'yours' : `stamped by ${now.names[owner]}`}` : ''}${locked ? ', locked' : ''}`;
      cell.disabled = !mine || owner === you || locked;
      cell.classList.toggle('taken', Boolean(owner));
      cell.classList.toggle('win', Boolean(view.won?.line?.includes(i)) && ['round', 'over'].includes(view.phase));
      cell.classList.toggle('column', mine && column === i % view.size);
    });
    shownOwn = [...own];
    board.dataset.themes = view.themes.join();
    board.classList.toggle('mine', mine);
  }
  const pick = (i) => { column = null; play('tap'); return send({ pick: i }); };

  // Players

  function drawPlayers() {
    const { view, you, playing } = now;
    const active = view.question?.by ?? view.turn;
    const key = JSON.stringify([view.seats, view.gone, view.levels, view.wins, view.own, view.again, view.ready, view.phase, active, view.won, view.winner, view.head, you, now.names, view.question?.ok]);
    if (key === playersKey) return;
    playersKey = key;
    const settled = view.phase === 'round' || view.phase === 'over';
    fill(players, view.seats.map((id, i) => {
      const gone = view.gone.includes(id);
      const winner = view.phase === 'over' ? view.winner : view.won?.by;
      const answered = view.phase === 'shown' && id === view.question.by;
      const mood = gone ? 'sad' : settled ? (winner === id ? 'happy' : 'sad') : answered ? (view.question.ok ? 'happy' : 'sad') : 'idle';
      const stamps = view.own.filter((x) => x === id).length;
      const note = gone ? 'left' : view.phase === 'round' ? (view.ready.includes(id) ? 'Ready' : 'Not ready')
        : view.phase === 'over' ? '' : view.again[id] ? 'Has “Go again”' : '';
      return el('li', { className: `hk-player p${i} ${playing && active === id ? 'on' : ''} ${settled && winner === id ? 'on won' : ''} ${gone ? 'gone' : ''}` },
        face(i, mood),
        el('div', { className: 'hk-who' }, el('b', { textContent: now.names[id] ?? 'Someone' }), id === you && el('em', { textContent: 'you' }),
          el('small', {}, LEVELS[view.levels[id] - 1].name), note && el('small', { className: view.phase === 'round' || gone ? '' : 'hk-wide', textContent: note })),
        el('div', { className: 'hk-score' },
          view.rounds > 1 && el('span', { className: 'hk-wins', role: 'img', ariaLabel: `${view.wins[id]} of ${view.rounds} rounds won` }, Array.from({ length: view.rounds }, (_, n) => el('i', { className: n < view.wins[id] ? 'full' : '' }))),
          el('span', { className: 'hk-count', textContent: stamps }), el('small', { textContent: stamps === 1 ? 'stamp' : 'stamps' })));
    }));
  }

  // The panel over the board

  function readyButton() {
    const ready = now.view.ready.includes(now.you);
    return button(ready ? 'Not ready after all' : 'Ready for the next round', () => { play('tap'); send({ ready: !ready }); }, ready ? '' : 'hk-go');
  }

  function drawQuestion() {
    const { view, you } = now;
    const q = view.question;
    const mine = q.by === you;
    const done = view.phase === 'shown';
    const at = coord(q.cell);
    const owner = view.own[q.cell];
    const title = q.kind === 'defend' ? `${does(q.by, 'defend', 'defends')} ${at} from ${q.from === you ? 'you' : now.names[q.from]}` : q.kind === 'attack' ? (done || !owner ? `${does(q.by, 'challenged', 'challenged')} ${at}` : `${does(q.by, 'challenge', 'challenges')} ${owner === you ? 'your stamp' : `${now.names[owner]}’s stamp`} at ${at}`) : `${mine ? 'Your word' : `${name(q.by)}’s word`} for ${at}`;
    const tag = el('p', { className: `hk-tag t${seat(q.by)}`, textContent: `${title} · ${THEMES[q.theme][1]}` });
    const s = q.solution;
    const { prompt } = q;
    const big = el('p', { className: `hk-word ${!done && q.ask === 'word' ? 'english' : ''} ${[...(s?.word ?? prompt.word ?? '')].length > 6 ? 'long' : ''}` },
      done ? ruby(s.word, prompt.romaji ? s.romaji : s.kana) : q.ask === 'word' ? prompt.english : ruby(prompt.word, prompt.romaji ?? prompt.kana));

    if (!done) {
      const task = q.ask === 'word' ? 'Which one is it in Japanese?' : q.ask === 'mean' ? 'What does it mean?'
        : `${prompt.english ? `It means “${prompt.english}”. ` : ''}${mine ? 'Type' : 'They have to type'} how it’s read${q.latin ? ', in romaji' : ''}${q.rush ? ', and quickly' : ''}.`;
      fill(panel, tag, big, el('p', { className: 'hk-sub', textContent: task }), q.ask === 'type' ? typing(q, mine) : options(q, mine, false));
      return;
    }
    const locked = 'It’s locked for this round.';
    const outcome = q.ok ? (q.defender ? `Right! Now ${q.defender === you ? 'you' : now.names[q.defender]} can defend it.` : q.kind === 'defend' ? `Defended! ${locked}` : q.kind === 'attack' ? `Taken! ${locked}` : q.again ? 'Right! And another turn.' : 'Right! Stamp it.')
      : `${q.late ? 'Out of time.' : 'Not quite.'} ${q.kind === 'defend' ? `${does(q.from, 'take', 'takes')} it${q.again ? ', with another turn' : ''}. ${locked}` : q.kind === 'attack' ? `The stamp stays. ${locked}` : 'The square stays empty.'}${q.earned ? ` ${does(q.by, 'earn', 'earns')} “Go again”.` : ''}`;
    fill(panel, tag, el('p', { className: `hk-outcome ${q.ok ? 'right' : 'wrong'}`, role: 'status', textContent: outcome }), big,
      el('p', { className: 'hk-sub' }, el('b', { textContent: s.romaji }), ' means ', el('b', { textContent: s.english }),
        s.also && el('small', {}, 'Also read ', ja(s.also.kana), ` (${s.also.romaji})`), s.note && el('small', { textContent: s.note })),
      q.ask === 'type' ? q.answer && el('p', { className: 'hk-sub' }, `${name(q.by)} typed `, el('b', { className: q.ok ? '' : 'hk-struck', textContent: q.answer })) : options(q, mine, true),
      el('div', { className: 'hk-row' }, mine && button('Continue', () => send({ next: q.n }), 'hk-go hk-focus'), button('Hear it', () => hear(s.kana))));
  }

  function options(q, mine, done) {
    return el('div', { className: 'hk-options' }, q.options.map((o, i) => el('button', {
      type: 'button', disabled: !mine || done, className: done ? (i === q.right ? 'right' : i === q.answer ? 'wrong' : 'dim') : '', onclick: () => answer(i),
    }, el('b', { textContent: i + 1 }), q.ask === 'mean' ? el('span', { textContent: o.text }) : ruby(o.text, o.kana))));
  }
  const answer = (i) => { play('tap'); return send({ answer: i, n: now.view.question.n }); };

  function typing(q, mine) {
    if (!mine) return el('p', { className: 'hk-dots', textContent: `${name(q.by)} is typing…` });
    const preview = el('p', { className: 'hk-preview', lang: 'ja', ariaHidden: 'true' });
    const input = el('input', {
      lang: q.latin ? 'en' : 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40, ariaLabel: 'The reading', placeholder: q.latin ? 'romaji' : 'Kana or romaji',
      oninput: () => { preview.textContent = q.latin ? '' : romajiToKana(input.value); },
    });
    input.setAttribute('autocorrect', 'off');
    return el('form', { className: 'hk-type', onsubmit: async (e) => { e.preventDefault(); if (input.value.trim() && !(await send({ answer: input.value, n: q.n }))) input.select(); } },
      el('div', { className: 'hk-row' }, input, el('button', { className: 'hk-go', textContent: 'Answer' })), preview);
  }

  function drawPanel() {
    const { view, you } = now;
    const q = view.question;
    // Drawn only when it changes, so nobody loses what they're typing
    const key = q ? JSON.stringify([q.n, view.phase, you]) : '';
    if (key === panelKey) return;
    panelKey = key;
    panel.hidden = !key;
    board.classList.toggle('covered', Boolean(key));
    board.inert = Boolean(key);
    if (!key) return fill(panel);
    drawQuestion();
    focus();
    panel.classList.remove('in');
    void panel.offsetWidth;
    panel.classList.add('in');
    if (view.phase === 'shown') play(q.ok ? 'right' : 'wrong');
    else if (q.kind === 'defend' && q.by === you) play('turn'); // it isn't their turn, so they may be looking away
  }

  // Under the board, between rounds and at the end

  function drawBelow() {
    const { view, you } = now;
    const key = view.study ? JSON.stringify([view.phase, view.round, view.ready.includes(you), you]) : '';
    if (key === belowKey) return;
    const at = [...below.querySelectorAll('button')].indexOf(document.activeElement);
    belowKey = key;
    if (!key) return fill(below);
    const over = view.phase === 'over';
    const ids = [...view.seats].sort((a, b) => (b === you) - (a === you));
    toAnki.show(view.study[you]);
    fill(below,
      !over && amIn() && el('div', { className: 'hk-row' }, readyButton()),
      el('h2', { textContent: over ? 'Words to learn from this match' : 'Words to learn' }), toAnki.box,
      el('div', { className: 'hk-study' }, ids.map((id) => el('div', { className: `p${seat(id)}` },
        el('h3', { textContent: name(id) }),
        over && el('p', { textContent: `${view.stats[id].right} right, ${view.stats[id].wrong} missed, ${view.stats[id].taken} taken from rivals` }),
        view.study[id].length ? el('ul', {}, view.study[id].map((w) => el('li', {},
          button('▶', () => hear(w.kana), 'hk-hear'), el('span', {}, ruby(w.word, w.kana), el('small', { textContent: `${w.romaji}: ${w.english}${w.note ? ` (${w.note})` : ''}` }), w.often && common(w.often))))) : el('p', { textContent: 'No misses.' })))));
    for (const b of below.querySelectorAll('.hk-hear')) b.ariaLabel = 'Hear it';
    if (at >= 0) below.querySelectorAll('button')[at]?.focus();
  }

  function drawStatus() {
    const { view, you, left, playing } = now;
    const mine = view.turn === you;
    const { phase, question: q } = view;
    roundText.textContent = view.round ? `Round ${view.round}${view.rounds > 1 ? ` · first to ${view.rounds}` : ''}` : view.rounds > 1 ? `First to ${view.rounds} rounds` : 'One round';
    let text = '';
    let more = '';
    if (phase === 'pick') {
      text = mine ? 'Your turn: pick a square' : `${name(view.turn)} is picking a square`;
      more = view.armed ? (mine ? 'Get this one right and you go again.' : 'They’re using “Go again”.') : mine ? 'Take an empty one, or challenge a rival’s stamp.' : `${view.goal} in a row wins.`;
      if (mine && column !== null) more = `${'ABCDEF'[column]}… now a number, 1 to ${view.size}.`;
    }
    if (q) { text = q.by === you ? (phase === 'ask' ? (q.kind === 'defend' ? 'Defend your stamp!' : 'Your answer?') : 'Here’s the answer') : phase === 'ask' ? `${name(q.by)} is answering` : `${name(q.by)} answered`; more = phase === 'shown' ? 'Carrying on in a moment.' : ''; }
    if (phase === 'round') {
      text = `${does(view.won.by, 'win', 'wins')} the round${view.won.line ? '' : ' on stamps'}!`;
      const heads = view.seats.filter((id) => view.head[id] && !view.gone.includes(id));
      more = heads.length ? `Next round, ${heads.map((id) => `${id === you ? 'you start' : `${name(id)} starts`} with ${view.head[id]}`).join(' and ')} stamped.` : 'Nobody has a head start next round.';
    }
    if (phase === 'over') {
      text = view.winner ? `${does(view.winner, 'win', 'wins')} the match!` : 'Game over';
      more = view.wins[view.winner] >= view.rounds ? '' : 'Everyone else left.';
    }
    say.textContent = text;
    hint.textContent = more;
    again.hidden = !(phase === 'pick' && mine && view.again[you]);
    again.textContent = view.armed ? 'Go again: on' : 'Use “Go again”';
    again.ariaPressed = String(view.armed);
    const time = phase === 'ask' ? q.ms : view.limit;
    ends = playing && left !== null && time ? performance.now() + left : null;
    whole = time || 1;
    bar.classList.toggle('off', ends === null);
    table.classList.toggle('my-turn', playing && (q?.by ?? view.turn) === you);

    const key = `${phase}${view.turn}${view.round}`;
    if (key !== turnKey) {
      if (phase === 'pick' && mine) play('turn');
      if ((phase === 'round' || phase === 'over') && turnKey) play('win');
      problem.textContent = '';
    }
    turnKey = key;
  }

  function onKey(e) {
    if (!now?.playing || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const { view, you } = now;
    const q = view.question;
    const key = e.key.toLowerCase();
    const number = /^[1-9]$/.test(key) ? Number(key) : 0;
    if (q) {
      if (q.by !== you) return;
      if (view.phase === 'ask' && number && number <= q.options.length) answer(number - 1);
      else if (view.phase === 'shown' && (key === ' ' || key === 'enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); send({ next: q.n }); }
      return;
    }
    if (view.phase !== 'pick' || view.turn !== you) return;
    const letter = 'abcdef'.slice(0, view.size).indexOf(key);
    if (letter >= 0) column = letter;
    else if (column !== null && number && number <= view.size) { pick((number - 1) * view.size + column); return; }
    else if (key === 'g' && view.again[you]) { send({ arm: !view.armed }); return; }
    else if (key === 'escape') column = null;
    else return;
    drawBoard();
    drawStatus();
  }
  document.addEventListener('keydown', onKey);

  return {
    update(next) {
      now = next;
      const { view, you } = now;
      if (view.phase !== 'pick' || view.turn !== you) column = null;
      drawStatus();
      drawPlayers();
      drawPanel();
      // While a question covers the board, new stamps wait, so they land when you can see them
      if (!view.question || !cells.length) drawBoard();
      drawBelow();
    },
    stop() { clearInterval(tick); document.removeEventListener('keydown', onKey); },
  };
}
