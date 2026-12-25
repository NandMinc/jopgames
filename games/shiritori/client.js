// The shiritori table: the chain is a caterpillar. Each word is a segment, and the head says which kana comes next.
import { lastKana } from '/kana.js';
import { play, soundButton } from '/sound.js';
import { button, el, fill, picture, stylesheet } from '/ui.js';

const WHY = { time: 'ran out of time', pass: 'gave up a life', left: 'left the game', n: 'ended in ん' };
const SEGMENTS = 8; // more than fit; the oldest fade out on the left

const MOUTH = { idle: 'M41 66q9 10 18 0', happy: 'M36 62q14 22 28 0z', sad: 'M41 73q9-10 18 0' };
const head = (mood) => picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112" aria-hidden="true">
  <path d="M36 24q-4-14-13-16M64 24q4-14 13-16" fill="none" stroke="#14284b" stroke-width="5" stroke-linecap="round"/>
  <circle cx="21" cy="8" r="6" fill="#ff6b6b"/><circle cx="79" cy="8" r="6" fill="#ff6b6b"/><circle cx="50" cy="64" r="46" fill="#ff8f6b"/>
  ${mood === 'happy' ? '<path d="M29 54q6-9 12 0M59 54q6-9 12 0" fill="none" stroke="#14284b" stroke-width="5" stroke-linecap="round"/>' : '<circle cx="35" cy="53" r="6" fill="#14284b"/><circle cx="65" cy="53" r="6" fill="#14284b"/>'}
  <path d="${MOUTH[mood]}" fill="${mood === 'happy' ? '#14284b' : 'none'}" stroke="#14284b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  ${mood === 'sad' ? '<path d="M74 60q8 12 0 16-8-4 0-16z" fill="#8fdcff"/>' : ''}</svg>`);

export function mount(root, { act }) {
  const players = el('ol', { className: 'sh-players' });
  const status = el('p', { className: 'sh-turn', role: 'status' });
  const bar = el('div', { className: 'sh-bar' }, el('span'));
  const kana = el('strong', { className: 'sh-kana', lang: 'ja' });
  const body = el('ol', { className: 'sh-body', ariaHidden: 'true' }); // the list below says the same to screen readers
  const face = el('div', { className: 'sh-head' });
  const input = el('input', { lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40, placeholder: 'Kana, kanji or romaji', ariaLabel: 'Your word' });
  const problem = el('p', { className: 'sh-problem', role: 'alert' });
  const pass = button('Give up a life', () => send({ pass: true }));
  const form = el('form', { onsubmit: (e) => { e.preventDefault(); if (!myTurn) problem.textContent = 'Wait for your turn. You can type ahead.'; else if (input.value.trim()) send({ word: input.value }); } },
    input, el('button', { className: 'sh-say', textContent: 'Say it' }), pass);
  const chain = el('ol', { className: 'sh-chain', ariaLabel: 'Words so far' });
  const table = el('div', { className: 'sh', hidden: true },
    el('div', { className: 'sh-top' }, players, soundButton('sh-small')),
    el('div', { className: 'sh-now' }, el('div', {}, status, bar), kana),
    el('div', { className: 'sh-bug' }, body, face),
    el('div', { className: 'sh-ground' }, form, problem, chain));
  fill(root, table);
  stylesheet('/games/shiritori/page/style.css').then(() => { table.hidden = false; if (myTurn) input.focus(); });

  let myTurn = false;
  let sending = false;
  let ends = null;
  let whole = 1;
  let shown = null; // the newest entry on screen
  let mood = '';
  let ticked = 0;
  let wasPlaying = null;
  async function send(move) {
    if (sending) return;
    sending = true;
    problem.textContent = '';
    try { await act(move); input.value = ''; } catch (e) { problem.textContent = e.message; play('no'); input.select(); } finally { sending = false; }
  }
  const tick = setInterval(() => {
    const ms = ends === null ? 0 : Math.max(0, ends - performance.now());
    bar.firstChild.style.transform = `scaleX(${Math.min(1, ms / whole)})`;
    bar.classList.toggle('low', ms / whole < 0.3);
    // The last five seconds of your own turn
    const second = Math.ceil(ms / 1000);
    if (myTurn && second > 0 && second <= 5 && second !== ticked) play('tick');
    ticked = second;
  }, 100);

  const said = (w) => [el('span', { className: 'sh-word', lang: 'ja', textContent: w.word }), w.word !== w.reading && el('span', { lang: 'ja', textContent: w.reading }), w.deck && el('span', { className: 'sh-star', textContent: '★ from their deck' }), el('small', { textContent: w.meaning })];
  function line(entry, names, you) {
    const who = names[entry.by] ?? 'Someone';
    if (!entry.why) return el('li', { className: entry.by === you ? 'mine' : '' }, el('b', { textContent: who }), said(entry));
    return el('li', { className: 'lost' }, el('b', { textContent: `${who} ${WHY[entry.why]}${entry.out && entry.why !== 'left' ? ' and is out' : ''}` }), entry.word && said(entry),
      entry.example && el('small', {}, 'Could have said: ', el('span', { lang: 'ja', textContent: `${entry.example.word}${entry.example.word === entry.example.reading ? '' : ` (${entry.example.reading})`}` }), `, ${entry.example.meaning}`, entry.example.deck && el('span', { className: 'sh-star', textContent: ' ★ from their deck' })));
  }

  /** The newest words as segments. Colors go by a word's place in the game, so they don't flip as it grows. */
  function drawBody(view, grew) {
    const words = view.chain.filter((e) => e.word && !e.why).slice(-SEGMENTS);
    fill(body, words.map((w, i) => {
      const letters = [...w.reading];
      // The kana it passes on is the last one, before any ー or small kana: しゃ passes on や
      const end = letters.findLastIndex((c) => c !== 'ー');
      return el('li', { className: `${(view.count - words.length + i) % 2 ? 'odd' : ''} ${grew && i === words.length - 1 ? 'new' : ''}`, lang: 'ja' },
        w.word !== w.reading && el('small', { textContent: w.word }), el('span', {}, letters.slice(0, end).join(''), el('b', { textContent: letters[end], title: `Passes on ${lastKana(w.reading)}` }), letters.slice(end + 1).join('')));
    }));
  }

  return {
    update({ view, names, you, left, playing }) {
      const before = myTurn;
      myTurn = playing && view.turn === you;
      fill(players, view.order.map((id) => el('li', { className: `${id === view.turn ? 'active' : ''} ${view.lives[id] ? '' : 'out'}` }, el('span', { textContent: names[id] ?? 'Someone' }), id === you && el('em', { textContent: 'you' }),
        el('small', { textContent: view.lives[id] ? '♥'.repeat(view.lives[id]) : 'out', ariaLabel: view.lives[id] === 1 ? '1 life' : `${view.lives[id]} lives` }))));
      kana.textContent = playing ? view.kana : '🎉';
      status.textContent = !playing ? `${view.winner ? `${view.winner === you ? 'You win' : `${names[view.winner] ?? 'Someone'} wins`}` : 'Game over'} after ${view.count} ${view.count === 1 ? 'word' : 'words'}!`
        : myTurn ? `Your turn: a word starting with ${view.kana}` : `${names[view.turn] ?? 'Someone'}’s turn`;
      whole = (view.seconds || 1) * 1000;
      ends = playing && left !== null ? performance.now() + left : null;
      bar.hidden = !playing || !view.seconds;
      form.hidden = !playing || !view.lives[you];
      pass.disabled = !myTurn;

      const last = view.chain.at(-1);
      const newest = JSON.stringify([last, view.count, view.lives]);
      const fresh = shown !== null && newest !== shown; // not when you've only just opened the page
      if (newest !== shown) {
        drawBody(view, fresh && !last?.why);
        fill(chain, view.chain.toReversed().map((entry) => line(entry, names, you)));
        if (fresh && last?.why) play('lost');
        else if (fresh && last) play('word', view.count);
      }
      shown = newest;
      const feels = !playing ? 'happy' : last?.why ? 'sad' : 'idle';
      if (feels !== mood) { mood = feels; fill(face, head(mood)); }
      if (wasPlaying && !playing) play('win', 0, 0.35);
      wasPlaying = playing;
      if (myTurn && !before) { problem.textContent = ''; input.focus(); play('turn', 0, fresh ? 0.3 : 0); }
      table.classList.toggle('my-turn', myTurn);
      table.classList.toggle('done', !playing);
    },
    stop: () => clearInterval(tick),
  };
}
