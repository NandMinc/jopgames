// The hanko table: players, the board, and a panel over the board for levels and questions.
import { romajiToKana } from '/kana.js';
import { button, el, fill } from '/ui.js';
import { SEALS, face } from './page/faces.js';
import { play, setSound, soundOn } from './page/sound.js';

const THEMES = { food: ['食', 'Food'], thing: ['物', 'Things'], place: ['所', 'Places'], life: ['生', 'Nature'], act: ['動', 'Actions'], mind: ['心', 'People'], deck: ['', 'Anki deck'] };
const LEVELS = [
  ['New', 'Everyday words, with romaji'], ['Beginner', 'N5 words, with furigana'], ['Intermediate', 'N4 to N3 words, no furigana'], ['Hard', 'N3 to N1 words, no furigana'],
  ['Boss', 'Hard words, and you type the reading'], ['Oni', 'Obscure kanji'], ['Yokai', 'Obscure kanji, and you type the reading'], ['My deck', 'Words from your Anki deck'],
];
const ORDINALS = ['', 'one', 'two', 'three', 'four'];
const ja = (textContent, className = '') => el('span', { lang: 'ja', textContent, className });
const ruby = (word, kana) => (!kana || word === kana ? ja(word) : el('ruby', { lang: 'ja' }, word, el('rt', { textContent: kana })));

const styles = () => new Promise((done) => {
  if (document.querySelector('#hanko-css')) return done();
  document.head.append(el('link', { id: 'hanko-css', rel: 'stylesheet', href: '/games/hanko/page/style.css', onload: done, onerror: done }));
});

function hear(kana) {
  try {
    const say = Object.assign(new SpeechSynthesisUtterance(kana), { lang: 'ja-JP', rate: 0.85 });
    speechSynthesis.cancel();
    speechSynthesis.speak(say);
  } catch { /* no voice on this device */ }
}

export function mount(root, { act }) {
  const roundText = el('span', { className: 'hk-round' });
  const sound = button('', () => { setSound(!soundOn()); drawSound(); play('tap'); }, 'hk-small');
  const drawSound = () => { sound.textContent = soundOn() ? 'Sound on' : 'Sound off'; sound.ariaPressed = String(soundOn()); };
  const say = el('p', { className: 'hk-say', role: 'status' });
  const hint = el('p', { className: 'hk-hint' });
  const again = button('', () => send({ arm: !now.view.armed }), 'hk-again');
  const bar = el('div', { className: 'hk-bar' }, el('span'));
  const problem = el('p', { className: 'hk-problem', role: 'alert' });
  const board = el('div', { className: 'hk-board' });
  const panel = el('div', { className: 'hk-panel' });
  const players = el('ol', { className: 'hk-players' });
  const below = el('section', { className: 'hk-below' });
  const table = el('div', { className: 'hk', hidden: true },
    el('header', { className: 'hk-top' }, el('strong', {}, ja('判子'), ' Hanko battle'), roundText, sound),
    el('div', { className: 'hk-main' },
      el('div', { className: 'hk-play' }, el('div', { className: 'hk-status' }, el('div', {}, say, hint), again), bar, problem, el('div', { className: 'hk-stage' }, board, panel)),
      players),
    below);
  fill(root, table);
  drawSound();
  styles().then(() => { table.hidden = false; focus(); });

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
  let sentLevel = false;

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
    let stamped = false;
    cells.forEach((cell, i) => {
      const owner = view.own[i];
      const [kanji, theme] = THEMES[view.themes[i]] ?? ['', ''];
      const locked = view.locked[i];
      const key = [owner, locked, kanji].join();
      if (cell.dataset.key !== key) {
        cell.dataset.key = key;
        const fresh = owner && !first && shownOwn[i] !== owner;
        stamped ||= fresh;
        fill(cell, ja(kanji, 'hk-kanji'), el('small', { textContent: theme }), owner && el('span', { className: `hk-stamp s${seat(owner)} ${fresh ? 'new' : ''}`, lang: 'ja', textContent: SEALS[seat(owner)] }),
          locked && el('span', { className: 'hk-lock', textContent: 'locked' }));
      }
      cell.ariaLabel = `${coord(i)}, ${theme}${owner ? `, ${owner === you ? 'yours' : `stamped by ${now.names[owner]}`}` : ''}${locked ? ', locked' : ''}`;
      cell.disabled = !mine || owner === you || locked;
      cell.classList.toggle('taken', Boolean(owner));
      cell.classList.toggle('win', Boolean(view.won?.line?.includes(i)) && ['round', 'over'].includes(view.phase));
      cell.classList.toggle('column', mine && column === i % view.size);
    });
    if (stamped) play('stamp');
    shownOwn = [...view.own];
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
      const note = gone ? 'left' : view.phase === 'setup' || view.phase === 'round' ? (view.ready.includes(id) ? 'Ready' : 'Not ready')
        : view.phase === 'over' ? '' : view.again[id] ? '“Go again” left' : '“Go again” used';
      return el('li', { className: `hk-player p${i} ${playing && active === id ? 'on' : ''} ${settled && winner === id ? 'on won' : ''} ${gone ? 'gone' : ''}` },
        face(i, mood),
        el('div', { className: 'hk-who' }, el('b', { textContent: now.names[id] ?? 'Someone' }), id === you && el('em', { textContent: 'you' }),
          el('small', {}, `Level ${view.levels[id]}`, el('span', { className: 'hk-wide', textContent: `: ${LEVELS[view.levels[id] - 1][0]}` })), note && el('small', { className: view.phase === 'setup' || view.phase === 'round' || gone ? '' : 'hk-wide', textContent: note })),
        el('div', { className: 'hk-score' },
          view.rounds > 1 && el('span', { className: 'hk-wins', role: 'img', ariaLabel: `${view.wins[id]} of ${view.rounds} rounds won` }, Array.from({ length: view.rounds }, (_, n) => el('i', { className: n < view.wins[id] ? 'full' : '' }))),
          el('span', { className: 'hk-count', textContent: stamps }), el('small', { textContent: stamps === 1 ? 'stamp' : 'stamps' })));
    }));
  }

  // The panel over the board

  function levelPicker() {
    const { view, you } = now;
    return el('div', { className: 'hk-levels', role: 'group', ariaLabel: 'Your level' }, LEVELS.map(([title, about], i) => {
      const chosen = view.levels[you] === i + 1;
      const none = i === 7 && !view.decks[you];
      return el('button', { type: 'button', disabled: none, className: chosen ? 'chosen' : '', ariaPressed: String(chosen), onclick: () => { localStorage.hankoLevel = i + 1; play('tap'); send({ level: i + 1 }); } },
        el('b', { textContent: i + 1 }), el('span', {}, el('strong', { textContent: title }), el('small', { textContent: none ? 'Add your Anki deck in the lobby' : about })));
    }));
  }
  function readyButton() {
    const ready = now.view.ready.includes(now.you);
    return button(ready ? 'Not ready after all' : now.view.phase === 'round' ? 'Ready for the next round' : 'I’m ready', () => { play('tap'); send({ ready: !ready }); }, ready ? '' : 'hk-go');
  }

  function drawSetup() {
    const { view } = now;
    if (!amIn()) return fill(panel, el('p', { className: 'hk-sub', textContent: 'Everyone is choosing a level. You’re watching this one.' }));
    fill(panel, el('h2', { textContent: 'Choose your level' }), levelPicker(), el('div', { className: 'hk-row' }, readyButton()),
      el('p', { className: 'hk-sub', textContent: `${ORDINALS[view.goal][0].toUpperCase()}${ORDINALS[view.goal].slice(1)} stamps in a row wins the round. Take empty squares, or attack a rival’s stamp by typing the reading.` }));
  }

  function drawQuestion() {
    const { view, you } = now;
    const q = view.question;
    const mine = q.by === you;
    const done = view.phase === 'shown';
    const at = coord(q.cell);
    const owner = view.own[q.cell];
    const title = q.kind === 'steal' ? `Steal chance at ${at} for ${mine ? 'you' : name(q.by)}`
      : q.kind === 'attack' ? (done ? `${does(q.by, 'attacked', 'attacked')} ${at}` : `${does(q.by, 'attack', 'attacks')} ${owner === you ? 'your stamp' : `${now.names[owner]}’s stamp`} at ${at}`) : `${mine ? 'Your word' : `${name(q.by)}’s word`} for ${at}`;
    const tag = el('p', { className: `hk-tag t${seat(q.by)}`, textContent: `${title} · ${THEMES[q.theme][1]}` });
    const s = q.solution;
    const { prompt } = q;
    const big = el('p', { className: `hk-word ${!done && q.ask === 'word' ? 'english' : ''} ${[...(s?.word ?? prompt.word ?? '')].length > 6 ? 'long' : ''}` },
      done ? ruby(s.word, s.kana) : q.ask === 'word' ? prompt.english : ruby(prompt.word, prompt.kana));

    if (!done) {
      const task = q.ask === 'word' ? 'Which one is it in Japanese?' : q.ask === 'read' ? 'How is it read?' : q.ask === 'mean' ? `${prompt.romaji ? `${prompt.romaji}: what` : 'What'} does it mean?`
        : `${prompt.english ? `It means “${prompt.english}”. ` : ''}${mine ? 'Type' : 'They have to type'} how it’s read${q.latin ? ', in romaji' : ''}.`;
      fill(panel, tag, big, el('p', { className: 'hk-sub', textContent: task }), q.ask === 'type' ? typing(q, mine) : options(q, mine, false));
      return;
    }
    const outcome = q.ok ? (q.again ? 'Right! And another turn.' : q.kind === 'attack' ? 'Taken! It’s locked for this round.' : q.kind === 'steal' ? 'Stolen!' : 'Right! Stamp it.')
      : `${q.late ? 'Out of time.' : 'Not quite.'} ${q.steal ? `${does(q.steal, 'get', 'gets')} a chance to steal it.` : q.kind === 'attack' ? 'The stamp stays.' : 'The square stays empty.'}`;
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
    const key = view.phase === 'setup' ? JSON.stringify(['setup', view.levels[you], view.ready.includes(you), you]) : q ? JSON.stringify([q.n, view.phase, you]) : '';
    if (key === panelKey) return;
    const samePhase = panelKey.startsWith('["setup"') && view.phase === 'setup';
    const at = samePhase ? [...panel.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    panelKey = key;
    panel.hidden = !key;
    board.classList.toggle('covered', Boolean(key));
    board.inert = Boolean(key);
    if (!key) return fill(panel);
    if (view.phase === 'setup') drawSetup(); else drawQuestion();
    if (at >= 0) panel.querySelectorAll('button')[at]?.focus(); else focus();
    if (!samePhase) { panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); }
    if (view.phase === 'shown') play(q.ok ? 'right' : 'wrong');
    else if (q?.by === you && q.kind === 'steal') play('turn');
  }

  // Under the board, between rounds and at the end

  function drawBelow() {
    const { view, you } = now;
    const key = view.study ? JSON.stringify([view.phase, view.round, view.levels[you], view.ready.includes(you), you]) : '';
    if (key === belowKey) return;
    const at = [...below.querySelectorAll('button')].indexOf(document.activeElement);
    const wasOpen = below.querySelector('details')?.open;
    belowKey = key;
    if (!key) return fill(below);
    const over = view.phase === 'over';
    const ids = [...view.seats].sort((a, b) => (b === you) - (a === you));
    fill(below,
      !over && amIn() && el('div', { className: 'hk-row' }, readyButton()),
      !over && amIn() && el('details', { open: wasOpen ?? false }, el('summary', { textContent: `Change your level (${view.levels[you]}: ${LEVELS[view.levels[you] - 1][0]})` }), levelPicker()),
      el('h2', { textContent: over ? 'Words to learn from this match' : 'Words to learn' }),
      el('div', { className: 'hk-study' }, ids.map((id) => el('div', { className: `p${seat(id)}` },
        el('h3', { textContent: name(id) }),
        over && el('p', { textContent: `${view.stats[id].right} right, ${view.stats[id].wrong} missed, ${view.stats[id].taken} taken from rivals` }),
        view.study[id].length ? el('ul', {}, view.study[id].map((w) => el('li', {},
          button('▶', () => hear(w.kana), 'hk-hear'), el('span', {}, ruby(w.word, w.kana), el('small', { textContent: `${w.romaji}: ${w.english}${w.note ? ` (${w.note})` : ''}` }))))) : el('p', { textContent: 'No misses.' })))));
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
    if (phase === 'setup') { text = amIn() && !view.ready.includes(you) ? 'Get ready' : 'Waiting for the others'; more = 'It starts when everyone is ready.'; }
    if (phase === 'pick') {
      text = mine ? 'Your turn: pick a square' : `${name(view.turn)} is picking a square`;
      more = view.armed ? (mine ? 'Get this one right and you go again.' : 'They’re using “Go again”.') : mine ? 'Take an empty one, or attack a rival’s stamp.' : `${view.goal} in a row wins.`;
      if (mine && column !== null) more = `${'ABCDEF'[column]}… now a number, 1 to ${view.size}.`;
    }
    if (q) { text = q.by === you ? (phase === 'ask' ? 'Your answer?' : 'Here’s the answer') : phase === 'ask' ? `${name(q.by)} is answering` : `${name(q.by)} answered`; more = phase === 'shown' ? 'Carrying on in a moment.' : ''; }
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
      // Start on the level this browser last played at
      const last = Number(localStorage.hankoLevel);
      if (!sentLevel && view.phase === 'setup' && amIn()) { sentLevel = true; if (LEVELS[last - 1] && last !== view.levels[you] && (last !== 8 || view.decks[you])) send({ level: last }); }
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
