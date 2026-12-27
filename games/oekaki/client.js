// The drawing table: the word, the paper, the guesses and the scores.
import { avatarSvg } from '/avatars.js';
import { romaji } from '/kana.js';
import { LEVELS, needsRomaji } from '/levels.js';
import { play, soundButton } from '/sound.js';
import { wordsToLearn } from '/study.js';
import { button, el, fill, picture, stylesheet } from '/ui.js';

const [WIDTH, HEIGHT] = [800, 600]; // as in PAGE, game.js
const SHARP = 2;
const COLORS = [['Black', '#22202a'], ['Gray', '#9a97a3'], ['White (rubs out)', '#ffffff'], ['Red', '#e5383b'], ['Orange', '#ff8a1f'], ['Yellow', '#ffd21f'], ['Green', '#2f9e44'], ['Blue', '#1f6feb'], ['Sky blue', '#74c7f7'], ['Purple', '#8a4fd8'], ['Pink', '#ff8fb8'], ['Brown', '#8a5a34']];
const SIZES = [['Thin', 6], ['Medium', 16], ['Thick', 44]];
const ja = (text) => el('span', { lang: 'ja', textContent: text });

function paintOn(canvas) {
  const pen = canvas.getContext('2d');
  pen.lineCap = pen.lineJoin = 'round';
  const wipe = () => { pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.scale(canvas.width / WIDTH, canvas.height / HEIGHT); };
  /** Draws a stroke, or only what was added to it after the first `from` numbers. */
  const stroke = ({ c, s, p }, from = 0) => {
    pen.strokeStyle = pen.fillStyle = COLORS[c][1];
    pen.lineWidth = SIZES[s][1];
    if (!from) { pen.beginPath(); pen.arc(p[0], p[1], SIZES[s][1] / 2, 0, 7); pen.fill(); }
    const start = Math.max(0, from - 2);
    pen.beginPath();
    pen.moveTo(p[start], p[start + 1]);
    for (let i = start + 2; i < p.length; i += 2) pen.lineTo(p[i], p[i + 1]);
    pen.stroke();
  };
  return { wipe, stroke, all: (drawing) => { wipe(); drawing.forEach((one) => stroke(one)); } };
}

export function mount(root, { act }) {
  let now;
  let ends = null;
  let drawing = [];
  let drawnFor = null; // the turn `drawing` belongs to
  let color = 0;
  let size = 1;
  let line = null; // the stroke under the pen
  let queue = [];
  let sending = false;
  let lastTick = null;
  const album = new Map(); // turn → its picture, kept on this page only

  const time = el('b', { className: 'oe-time' });
  const bar = el('i');
  const word = el('div', { className: 'oe-word' });
  const canvas = el('canvas', { width: WIDTH * SHARP, height: HEIGHT * SHARP, ariaLabel: 'The drawing' });
  const paper = paintOn(canvas);
  const over = el('div', { className: 'oe-over' });
  const problem = el('p', { className: 'oe-problem', role: 'alert' });
  const input = el('input', { lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 30, ariaLabel: 'Your guess', placeholder: 'In Japanese', oninput: () => { problem.textContent = ''; } });
  const pass = button('Give up', () => send({ pass: true }), 'oe-soft');
  const form = el('form', { onsubmit: async (e) => {
    e.preventDefault();
    const guess = input.value.trim();
    if (!guess) return;
    input.value = '';
    if (!(await send({ guess }))) { if (!input.value) input.value = guess; play('no'); input.select(); }
  } }, input, el('button', { className: 'oe-go', textContent: 'Guess' }), pass);
  const pick = (kind, i) => { if (kind === 'color') color = i; else size = i; drawTools(); };
  const colors = COLORS.map(([title, value], i) => { const it = el('button', { type: 'button', title, ariaLabel: title, onclick: () => pick('color', i) }); it.style.setProperty('--ink', value); return it; });
  const sizes = SIZES.map(([title, value], i) => { const it = el('button', { type: 'button', title, ariaLabel: title, onclick: () => pick('size', i) }, el('i')); it.style.setProperty('--dot', `${6 + value * 0.45}px`); return it; });
  const undo = button('Undo', () => { if (drawing.pop()) { paper.all(drawing); queue.push({ undo: true }); pump(); } }, 'oe-soft');
  const clear = button('Start over', () => { if (!drawing.length) return; drawing = []; paper.wipe(); queue = [{ clear: true }]; pump(); }, 'oe-soft');
  const tools = el('div', { className: 'oe-tools' }, el('div', { className: 'oe-colors' }, colors), el('div', { className: 'oe-sizes' }, sizes), undo, clear);
  const next = button('Next', () => send({ next: true }), 'oe-go');
  const scores = el('ul', { className: 'oe-scores' });
  scores.dataset.players = ''; // the lobby puts the invite link under it
  const log = el('ul', { className: 'oe-log', ariaLive: 'polite' });
  const stage = el('div', { className: 'oe-stage' }, el('div', { className: 'oe-paper' }, canvas, over), tools, form, problem, next);
  const end = el('div', { className: 'oe-end', hidden: true });
  const learning = wordsToLearn();
  const table = el('div', { className: 'oe', hidden: true },
    el('div', { className: 'oe-top' }, word, time, soundButton('oe-soft')), el('div', { className: 'oe-bar' }, bar),
    end, el('div', { className: 'oe-main' }, stage, el('div', { className: 'oe-side' }, scores, log)), learning.box);
  fill(root, table);
  stylesheet('/games/oekaki/page/style.css').then(() => { table.hidden = false; });
  paper.wipe();

  const name = (id) => (id === now.you ? 'You' : now.names[id] ?? 'Someone');
  const whose = (id) => (id === now.you ? 'your' : `${now.names[id] ?? 'someone'}’s`);
  const amIn = () => now.playing && now.view.seats.includes(now.you) && !now.view.gone.includes(now.you);
  const myPen = () => amIn() && now.view.phase === 'draw' && now.view.drawer === now.you;

  async function send(move) {
    problem.textContent = '';
    try { await act(move); return true; } catch (e) { problem.textContent = e.message; return false; }
  }

  // Pen strokes go one piece at a time, in order. What's drawn while one is on its way joins the next
  async function pump() {
    if (sending || !queue.length) return;
    sending = true;
    const move = queue.shift();
    if (move.line) problem.textContent = '';
    for (let tries = 0; tries < 4; tries++) {
      try { await act(move); break; } catch (e) {
        problem.textContent = e.message;
        if (!e.message.startsWith('Can')) break; // refused, not lost on the way
        await new Promise((done) => setTimeout(done, 700));
      }
    }
    setTimeout(() => { sending = false; pump(); }, 70);
  }
  function spot(e) {
    const box = canvas.getBoundingClientRect();
    const at = (x, most) => Math.min(most, Math.max(0, Math.round(x * most)));
    return [at((e.clientX - box.left) / box.width, WIDTH), at((e.clientY - box.top) / box.height, HEIGHT)];
  }
  function addPoint([x, y]) {
    const { p } = line;
    if (Math.hypot(x - p.at(-2), y - p.at(-1)) < Math.max(3, SIZES[line.s][1] / 6)) return;
    p.push(x, y);
    paper.stroke(line, p.length - 2);
    const last = queue.at(-1);
    if (last?.line && last.line.length < 300) last.line.push(x, y); else queue.push({ line: [x, y], more: true });
  }
  canvas.onpointerdown = (e) => {
    if (!myPen() || line || e.button) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    line = { c: color, s: size, p: spot(e), pointer: e.pointerId };
    drawing.push(line);
    paper.stroke(line);
    queue.push({ line: [...line.p], color, size });
    pump();
  };
  // Without this, a quick stroke counts as a flick, and phones ignore the next tap (on Undo, say)
  canvas.addEventListener('touchstart', (e) => { if (myPen()) e.preventDefault(); }, { passive: false });
  canvas.onpointermove = (e) => {
    if (line?.pointer !== e.pointerId) return;
    const all = e.getCoalescedEvents?.() ?? [];
    for (const one of all.length ? all : [e]) addPoint(spot(one));
    pump();
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => { if (line?.pointer === e.pointerId) line = null; };

  function drawTools() {
    colors.forEach((it, i) => it.setAttribute('aria-pressed', i === color));
    sizes.forEach((it, i) => it.setAttribute('aria-pressed', i === size));
  }

  /** With romaji for someone who can't read kana. */
  const latin = () => needsRomaji(now.view.levels[now.you]);
  const ruby = ({ word, kana }) => (word === kana && !latin() ? ja(word) : el('ruby', { lang: 'ja' }, word, el('rt', { textContent: latin() ? romaji(kana) : kana })));
  function drawWord() {
    const { view, you } = now;
    const from = view.owner && el('small', { textContent: `Turn ${view.turn + 1} of ${view.turns} · from ${whose(view.owner)} words` });
    const mine = view.drawer === you;
    if (view.word) {
      const title = view.phase === 'shown' ? { right: 'It was', time: 'Time’s up. It was', passed: 'Nobody got it. It was', left: `${name(view.drawer)} left. It was` }[view.why] : mine ? 'Draw' : 'You got it!';
      fill(word, from, el('p', {}, el('span', { textContent: title }), el('strong', {}, ruby(view.word)), el('span', { textContent: view.word.english + (view.word.note ? ` (${view.word.note})` : '') })));
    } else if (view.phase === 'draw') {
      const slots = el('span', { className: 'oe-slots', role: 'img', ariaLabel: `${view.letters.length} kana: ${view.letters.map((c) => c ?? 'blank').join(' ')}` }, view.letters.map((c) => el('i', { className: latin() ? 'latin' : '', lang: 'ja' }, c && latin() && c !== 'ー' ? el('ruby', {}, c, el('rt', { textContent: romaji(c) })) : c)));
      fill(word, from, el('p', {}, el('span', { textContent: `${name(view.drawer)} is drawing` }), slots));
    } else fill(word, from, el('p', {}, el('strong', { textContent: mine ? 'Your turn to draw' : `${name(view.drawer)} is picking a word` })));
  }

  function drawOver() {
    const { view, you } = now;
    over.hidden = view.phase !== 'pick';
    if (over.hidden) return;
    if (!view.options) return fill(over, el('p', { textContent: view.owner === you && amIn() ? 'It’s one of your words, so you should know it!' : 'Get ready to guess' }));
    fill(over, el('p', { textContent: `Pick one to draw. They’re ${whose(view.owner)} words` }),
      el('div', { className: 'oe-options' }, view.options.map((option, i) => el('button', { type: 'button', onclick: () => send({ pick: i }) }, el('strong', {}, ruby(option)), el('span', { textContent: option.english })))),
      !view.swapped && button('Show me three others', () => send({ swap: true }), 'oe-soft'));
  }

  function face(id) {
    const player = now.players.find((p) => p.id === id);
    const it = el('i', { className: 'oe-face' });
    if (player) it.append(picture(avatarSvg(player.avatar)));
    return it;
  }
  function drawScores() {
    const { view } = now;
    const ranked = [...view.seats].sort((a, b) => view.scores[b] - view.scores[a]);
    fill(scores, ranked.map((id) => {
      const gone = view.gone.includes(id);
      const note = gone ? 'left' : view.phase === 'shown' ? (view.ready.includes(id) ? 'ready' : LEVELS[view.levels[id] - 1].name) : id === view.drawer ? (view.phase === 'pick' ? 'picking' : 'drawing') : view.right.includes(id) ? 'got it!' : view.passed.includes(id) ? 'gave up' : LEVELS[view.levels[id] - 1].name;
      return el('li', { className: `${gone ? 'gone' : ''} ${view.right.includes(id) ? 'right' : ''} ${id === view.drawer ? 'pen' : ''}` }, face(id), el('span', {}, el('b', { textContent: now.names[id] }), el('small', { textContent: note })),
        view.gained?.[id] && el('em', { textContent: `+${view.gained[id]}` }), el('strong', { textContent: view.scores[id] }));
    }));
  }
  function drawLog() {
    const { view } = now;
    fill(log, view.guesses.slice(-12).reverse().map((g) => el('li', {}, el('b', { textContent: now.names[g.id] ?? 'Someone' }), ' ', ja(g.text))));
  }

  function drawEnd() {
    const { view, you } = now;
    end.hidden = view.phase !== 'over';
    if (end.hidden) return;
    const [first] = view.winners;
    const title = !first ? 'That’s the end' : view.winners.length > 1 ? `A tie: ${view.winners.map(name).join(' and ')}` : first === you ? 'You win!' : `${name(first)} wins!`;
    fill(end, el('h2', { textContent: title }), view.history.length > 0 && el('p', { textContent: 'Every word that came up:' }), el('div', { className: 'oe-album' }, view.history.map((h) => el('figure', {}, album.get(h.turn) ?? el('div', { className: 'oe-blank' }),
      el('figcaption', {}, el('strong', {}, ruby(h)), el('span', { textContent: h.english }), el('small', { textContent: `Drawn by ${h.drawer === you ? 'you' : name(h.drawer)}, from ${whose(h.owner)} words` }))))));
  }

  const clock = setInterval(() => {
    if (ends === null) return;
    const left = Math.max(0, ends - performance.now()) / 1000;
    const shown = Math.ceil(left);
    time.textContent = shown;
    bar.style.width = `${Math.min(100, (left / now.view.seconds) * 100)}%`;
    if (now.view.phase === 'draw' && shown <= 5 && shown > 0 && shown !== lastTick) play('tick');
    lastTick = shown;
  }, 200);

  return {
    update(next_) {
      const was = now;
      now = next_;
      const { view, you, left } = now;
      const before = was?.view;
      const turned = !before || before.turn !== view.turn || before.phase !== view.phase;
      ends = now.playing && left !== null ? performance.now() + left + view.more : null;
      if (ends === null) time.textContent = '';
      bar.parentElement.hidden = time.hidden = ends === null;

      // The drawer's own page is ahead of the server, so it isn't redrawn from there while they draw
      if (!(myPen() && drawnFor === view.turn)) {
        line = null;
        queue = [];
        if (view.phase !== 'over') { drawing = view.drawing; paper.all(drawing); drawnFor = view.phase === 'pick' ? null : view.turn; }
      }
      if (view.phase === 'shown' && !album.has(view.turn)) {
        const copy = el('canvas', { width: WIDTH / 2, height: HEIGHT / 2, ariaLabel: 'The drawing' });
        paintOn(copy).all(drawing);
        album.set(view.turn, copy);
      }

      const guessing = amIn() && view.phase === 'draw' && view.drawer !== you && !view.right.includes(you);
      const focus = guessing && form.hidden !== false;
      canvas.classList.toggle('mine', myPen());
      tools.hidden = !myPen();
      form.hidden = !guessing;
      pass.hidden = view.passed.includes(you);
      next.hidden = !(amIn() && view.phase === 'shown' && !view.ready.includes(you));
      stage.hidden = view.phase === 'over';
      if (turned) { problem.textContent = ''; if (view.phase === 'pick') input.value = ''; }
      drawWord();
      word.hidden = view.phase === 'over';
      drawOver();
      drawScores();
      drawLog();
      drawEnd();
      learning.show({ study: view.study, you, name });
      drawTools();
      table.classList.toggle('over', view.phase === 'over');
      if ((focus || (turned && guessing)) && matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });

      if (!before) return;
      if (view.phase === 'over' && before.phase !== 'over') play('win');
      else if (view.right.length > before.right.length && before.turn === view.turn) { if (view.right.at(-1) === you) play('right'); else play('word', view.right.length + 2); }
      else if (view.phase === 'shown' && before.phase === 'draw') play(view.right.length ? 'turn' : 'lost');
      else if (view.phase === 'pick' && turned && view.drawer === you) play('turn');
    },
    /** A wrong guess, or a pen stroke by someone else, without the rest of the game. */
    piece(change) {
      if (now && change.guess) {
        const { view, you } = now;
        const { id } = change.guess;
        if (change.turn !== view.turn) return;
        view.guesses = [...view.guesses, change.guess].slice(-30); // as in game.js
        drawLog();
        if (!view.passed.includes(id)) return;
        view.passed = view.passed.filter((x) => x !== id); // they had given up, and are trying again
        pass.hidden = view.passed.includes(you);
        return drawScores();
      }
      if (!now || myPen() || change.turn !== drawnFor) return;
      if (change.stroke) { drawing.push(change.stroke); paper.stroke(change.stroke); }
      else if (change.more) { const last = drawing.at(-1); const from = last.p.length; last.p.push(...change.more); paper.stroke(last, from); }
      else { if (change.undo) drawing.pop(); else drawing.length = 0; paper.all(drawing); }
    },
    stop() { clearInterval(clock); },
  };
}
