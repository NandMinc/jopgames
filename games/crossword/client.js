// The crossword table: the grid, the clue you're on, and both lists of clues.
import { avatarSvg } from '/avatars.js';
import { romaji, romajiToKana, toHiragana } from '/kana.js';
import { LEVELS, needsRomaji } from '/levels.js';
import { play, soundButton } from '/sound.js';
import { wordsToLearn } from '/study.js';
import { button, el, fill, picture, stylesheet } from '/ui.js';

const COLORS = ['#a9cdff', '#ffc2ab', '#a8e6bf', '#ffe48a']; // by seat: whose words they are
const BIG = { ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ' };
const ja = (text) => el('span', { lang: 'ja', textContent: text });
const over = (text, reading) => el('ruby', { lang: 'ja' }, text, el('rt', { textContent: reading }));
const tint = (node, color) => { node.style.setProperty('--who', color); return node; };

export function mount(root, { act }) {
  let now;
  let at = null; // the clue you're on
  let typed = [];
  let sending = false;
  let doneBefore = null;
  // What's on the page, as { key, node }. Only what changed is made again: this runs for every key you type and every clue a friend looks at
  let squares = [];
  let entries = [];
  let whoKey = '';
  let cluesAt = null; // each square's clues, by their place in view.clues. A grid keeps its shape

  const who = el('ul', { className: 'cw-who' });
  who.dataset.players = ''; // the lobby puts the invite link under it
  const status = el('p', { className: 'cw-status', role: 'status' });
  const board = el('div', { className: 'cw-board' });
  const about = el('div', { className: 'cw-clue' });
  const problem = el('p', { className: 'cw-problem', role: 'alert' });
  const input = el('input', { lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40, ariaLabel: 'Your answer', placeholder: 'Kana or romaji',
    oninput: () => { problem.textContent = ''; preview(); },
    onkeydown: (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); } } });
  const more = button('', () => send({ clue: at, hint: 'more' }));
  const square = button('Uncover a square', () => send({ clue: at, hint: 'square' }));
  const form = el('form', { onsubmit: async (e) => { e.preventDefault(); if (input.value.trim() && !(await send({ clue: at, answer: input.value }))) { play('no'); input.select(); } } }, input, el('button', { className: 'cw-go', textContent: 'Fill in' }));
  const hints = el('div', { className: 'cw-hints' }, more, square);
  const lists = el('div', { className: 'cw-lists' });
  const giveUp = button('', () => send({ end: !now.view.votes.includes(now.you) }));
  const learning = wordsToLearn();
  const table = el('div', { className: 'cw', hidden: true },
    el('div', { className: 'cw-top' }, who, soundButton('cw-small')), status,
    el('div', { className: 'cw-main' }, el('div', { className: 'cw-left' }, el('div', { className: 'cw-now' }, about, form, problem, hints), board), el('div', { className: 'cw-side' }, lists, giveUp)), learning.box);
  fill(root, table);
  stylesheet('/games/crossword/page/style.css').then(() => { table.hidden = false; });

  const amIn = () => now.playing && now.view.seats.includes(now.you) && !now.view.gone.includes(now.you);
  const color = (id) => COLORS[now.view.seats.indexOf(id)];
  /** Kana, with romaji over it for someone who can't read it. */
  const latin = () => needsRomaji(now.view.levels[now.you]);
  const say = (kana) => (latin() ? over(kana, romaji(kana)) : ja(kana));
  const inSquare = (letter) => (latin() && letter !== 'ー' && !/[a-z]/.test(letter) ? el('span', { className: 'cw-latin' }, over(letter, romaji(letter))) : ja(letter));
  const ruby = (word, kana) => (!kana || (word === kana && !latin()) ? ja(word) : over(word, latin() ? romaji(kana) : kana));
  const name = (id) => now.names[id] ?? 'Someone';
  const label = (clue) => `${clue.n} ${clue.across ? 'across' : 'down'}`;

  async function send(move) {
    if (sending) return false;
    sending = true;
    problem.textContent = '';
    try { await act(move); return true; } catch (e) { problem.textContent = e.message; return false; } finally { sending = false; }
  }

  function choose(i, focus = true) {
    if (i !== at) { at = i; input.value = ''; typed = []; problem.textContent = ''; if (amIn()) act({ clue: i, look: true }).catch(() => {}); }
    draw();
    if (!focus) return;
    if (!form.hidden) input.focus({ preventScroll: true });
    // On a phone the clue stays at the top, so keep its squares clear of it
    board.style.setProperty('--clear', `${about.parentElement.offsetHeight + 24}px`);
    for (const it of [...board.querySelectorAll('.on')].reverse()) it.scrollIntoView({ block: 'nearest' });
  }
  /** To the next clue nobody has answered yet. */
  function step(by) {
    const { clues } = now.view;
    for (let n = 1; n <= clues.length; n++) { const i = (at + by * n + clues.length * n) % clues.length; if (!clues[i].done) return choose(i); }
  }
  function pickSquare(cell) {
    const here = now.view.clues.flatMap((c, i) => (c.cells.includes(cell) ? [i] : []));
    // A second press on the same square turns the corner
    choose(here.length > 1 && here.includes(at) ? here.find((i) => i !== at) : here.find((i) => !now.view.clues[i].done) ?? here[0]);
  }
  function preview() {
    const kana = toHiragana(romajiToKana(input.value));
    typed = /^[ぁ-ゖーa-z]*$/.test(kana) ? [...kana].map((c) => BIG[c] ?? c) : [];
    drawBoard();
  }

  /** `old` if its key is still right, or a new one put in its place. */
  function keep(old, key, make) {
    if (old?.key === key) return old;
    const node = make();
    old?.node.replaceWith(node);
    return { key, node };
  }

  function drawBoard() {
    const { view } = now;
    board.style.setProperty('--wide', view.width);
    board.style.setProperty('--tall', view.shown.length / view.width);
    const mine = view.clues[at];
    cluesAt ??= view.shown.map((_, cell) => view.clues.flatMap((c, i) => (c.cells.includes(cell) ? [i] : [])));
    const others = Object.entries(view.looking).filter(([id]) => id !== now.you);
    const drawn = view.shown.map((letter, cell) => {
      const clues = cluesAt[cell].map((i) => view.clues[i]);
      if (!clues.length) return keep(squares[cell], '', () => el('div'));
      const i = mine && now.playing ? mine.cells.indexOf(cell) : -1;
      const ghost = !letter && i >= 0 ? typed[i] : null;
      const near = others.filter(([, clue]) => cluesAt[cell].includes(clue));
      const first = near.find(([, clue]) => view.clues[clue].cells[0] === cell);
      const player = first && now.players.find((p) => p.id === first[0]);
      return keep(squares[cell], JSON.stringify([letter, ghost, i >= 0, near[0]?.[0], player && [name(player.id), player.avatar]]), () => {
        const number = clues.find((c) => c.cells[0] === cell)?.n;
        const it = el('button', { type: 'button', tabIndex: -1, className: `${i >= 0 ? 'on' : ''} ${ghost ? 'ghost' : ''} ${near.length ? 'near' : ''}`, ariaLabel: `${clues.map(label).join(', ')}: ${letter ?? 'empty'}`, onclick: () => pickSquare(cell) },
          number && el('small', { textContent: number }), (letter ?? ghost) && inSquare(letter ?? ghost));
        it.style.gridArea = `${Math.floor(cell / view.width) + 1} / ${(cell % view.width) + 1}`;
        const from = color(clues[0].owner);
        const to = color(clues.at(-1).owner);
        if (letter) it.style.setProperty('--fill', `linear-gradient(135deg, ${from} 50%, ${to} 50%)`);
        if (near.length) tint(it, color(near[0][0]));
        if (player) { const face = el('i', { title: name(player.id) }); face.append(picture(avatarSvg(player.avatar))); it.append(face); }
        return it;
      });
    });
    if (!squares.length) fill(board, drawn.map(({ node }) => node));
    squares = drawn;
  }

  function drawClue() {
    const { view } = now;
    const clue = view.clues[at];
    const open = clue.kana !== null;
    fill(about, tint(el('span', { className: 'cw-tag', textContent: `${label(clue)} · ${name(clue.owner)}’s word` }), color(clue.owner)),
      clue.word && el('span', { className: 'cw-word' }, ruby(clue.word, clue.kana)),
      clue.english ? el('strong', {}, clue.english, clue.note && el('small', { textContent: ` (${clue.note})` })) : el('span', { textContent: 'How is it read?' }),
      !open && el('small', { textContent: `${clue.cells.length} squares` }), clue.done && el('small', { textContent: `Filled in by ${clue.by === now.you ? 'you' : name(clue.by)}` }));
    form.hidden = hints.hidden = clue.done || !amIn();
    more.disabled = clue.read ? clue.english !== null : !clue.kanji || clue.word !== null;
    more.textContent = clue.read ? 'Show the meaning' : clue.kanji ? 'Show the kanji' : 'No kanji in this one';
  }

  function drawLists() {
    const { view } = now;
    const drawn = view.clues.map((clue, i) => {
      const on = i === at && now.playing;
      return keep(entries[i], JSON.stringify([on, clue.done, clue.word, clue.kana, clue.english]), () => el('li', {},
        tint(el('button', { type: 'button', className: `${on ? 'on' : ''} ${clue.done ? 'done' : ''}`, onclick: () => choose(i) },
          el('b', { textContent: clue.n }), el('span', {}, clue.read ? ja(clue.word) : clue.english, clue.kana && el('small', {}, clue.word !== clue.kana && !clue.read && ja(`${clue.word} `), say(clue.kana), clue.read && ` ${clue.english}`))), color(clue.owner))));
    });
    if (!entries.length) fill(lists, [true, false].map((across) => el('section', {}, el('h3', { textContent: across ? 'Across' : 'Down' }), el('ol', {}, drawn.filter((_, i) => view.clues[i].across === across).map(({ node }) => node)))));
    entries = drawn;
  }

  function drawWho() {
    const { view } = now;
    const key = JSON.stringify(view.seats.map((id) => [name(id), view.gone.includes(id), now.players.find((p) => p.id === id)?.avatar]));
    if (key === whoKey) return;
    whoKey = key;
    fill(who, view.seats.map((id) => {
      const player = now.players.find((p) => p.id === id);
      const face = el('i');
      if (player) face.append(picture(avatarSvg(player.avatar)));
      return tint(el('li', { className: view.gone.includes(id) ? 'gone' : '' }, face, el('span', {}, el('b', { textContent: name(id) }), el('small', { textContent: view.gone.includes(id) ? 'left' : LEVELS[view.levels[id] - 1].name }))), color(id));
    }));
  }

  function draw() {
    const { view, playing } = now;
    drawWho();
    const done = view.clues.filter((c) => c.done).length;
    const seconds = Math.round((view.took ?? 0) / 1000);
    const hinted = view.hints ? `, with ${view.hints} ${view.hints === 1 ? 'hint' : 'hints'}` : '';
    status.textContent = playing ? `${done} of ${view.clues.length} words${hinted}` : view.shownAll ? `You got ${done} of ${view.clues.length} together. Here are the rest.`
      : `Finished together! ${view.clues.length} words in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}${hinted}.`;
    learning.show({ study: view.study, you: now.you, name: (id) => (id === now.you ? 'You' : name(id)) });
    drawBoard();
    drawClue();
    drawLists();
    giveUp.hidden = !amIn();
    const voted = view.votes.includes(now.you);
    giveUp.textContent = voted ? 'Keep going after all' : view.votes.length ? `${name(view.votes[0])} wants to see the answers. Agree?` : 'Show all the answers';
    table.classList.toggle('over', !playing);
  }

  return {
    update(next) {
      const was = now;
      now = next;
      const { view, you } = now;
      const done = view.clues.filter((c) => c.done).length;
      const finished = was?.playing && !now.playing;
      const got = at !== null && now.playing && !was?.view.clues[at].done && view.clues[at].done && view.clues[at].by === you;
      if (at === null) choose(Math.max(0, view.clues.findIndex((c) => c.owner === you)), matchMedia('(hover: hover)').matches);
      else if (got) step(1);
      else draw();
      if (finished && !view.shownAll) play('win', 1, 0.3);
      if (doneBefore !== null && done > doneBefore) play('word', done);
      doneBefore = done;
    },
    stop() {},
  };
}
