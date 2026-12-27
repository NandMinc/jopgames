// The shiritori table: words are links that overlap, and the last link is the kana to start with next.
import { lastKana } from '/kana.js';
import { play, soundButton } from '/sound.js';
import { wordsToLearn } from '/study.js';
import { button, el, fill, stylesheet } from '/ui.js';

const WHY = { time: 'ran out of time', pass: 'gave up a life', left: 'left the game', n: 'ended in ん' };
const LINKS = 8; // more than fit; the oldest fade out on the left

export function mount(root, { act }) {
  const players = el('ol', { className: 'sh-players' });
  players.dataset.players = ''; // the lobby puts the invite link under it
  const status = el('p', { className: 'sh-turn', role: 'status' });
  const bar = el('div', { className: 'sh-bar' }, el('span'));
  const kana = el('strong', { className: 'sh-kana', lang: 'ja' });
  const body = el('ol', { className: 'sh-body', ariaHidden: 'true' }); // the list below says the same to screen readers
  const input = el('input', { lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40, placeholder: 'Kana, kanji or romaji', ariaLabel: 'Your word' });
  const problem = el('p', { className: 'sh-problem', role: 'alert' });
  const pass = button('Give up a life', () => send({ pass: true }));
  const form = el('form', { onsubmit: (e) => { e.preventDefault(); if (!myTurn) problem.textContent = 'Wait for your turn. You can type ahead.'; else if (input.value.trim()) send({ word: input.value }); } },
    input, el('button', { className: 'sh-say', textContent: 'Say it' }), pass);
  const chain = el('ol', { className: 'sh-chain', ariaLabel: 'Words so far' });
  const learning = wordsToLearn();
  const table = el('div', { className: 'sh', hidden: true },
    el('div', { className: 'sh-top' }, players, soundButton('sh-small')),
    el('div', { className: 'sh-now' }, status, bar),
    el('div', { className: 'sh-links' }, body, kana),
    el('div', { className: 'sh-ground' }, form, problem, learning.box, chain));
  fill(root, table);
  stylesheet('/games/shiritori/page/style.css').then(() => { table.hidden = false; if (myTurn) input.focus(); });

  let myTurn = false;
  let sending = false;
  let ends = null;
  let whole = 1;
  let shown = null; // the newest entry on screen
  let lines = []; // what each line of the list says, newest first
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

  /** Every word so far, newest first. Lines already there stay, as there can be 60 of them. */
  function drawChain(view, names, you) {
    const entries = view.chain.toReversed();
    const next = entries.map((entry) => JSON.stringify([entry, names[entry.by], entry.by === you]));
    let added = 0;
    while (added < next.length && !next.slice(added).every((x, i) => x === lines[i])) added++;
    while (chain.children.length > next.length - added) chain.lastChild.remove(); // too old to show, or all of them if someone changed their name
    chain.prepend(...entries.slice(0, added).map((entry) => line(entry, names, you)));
    lines = next;
  }

  /** The newest words as links. Colors go by a word's place in the game, so they don't flip as it grows. */
  function drawBody(view, grew) {
    const words = view.chain.filter((e) => e.word && !e.why).slice(-LINKS);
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
      kana.textContent = playing ? view.kana : '終';
      status.textContent = !playing ? `${view.winner ? `${view.winner === you ? 'You win' : `${names[view.winner] ?? 'Someone'} wins`}` : 'Game over'} after ${view.count} ${view.count === 1 ? 'word' : 'words'}!`
        : myTurn ? `Your turn: a word starting with ${view.kana}` : `${names[view.turn] ?? 'Someone'}’s turn`;
      learning.show({ study: view.study, you, name: (id) => (id === you ? 'You' : names[id] ?? 'Someone'), none: 'No lives lost.' });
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
        drawChain(view, names, you);
        if (fresh && last?.why) play('lost');
        else if (fresh && last) play('word', view.count);
      }
      shown = newest;
      kana.classList.toggle('missed', playing && Boolean(last?.why));
      if (wasPlaying && !playing) play('win', 0, 0.35);
      wasPlaying = playing;
      if (myTurn && !before) { problem.textContent = ''; input.focus(); play('turn', 0, fresh ? 0.3 : 0); }
      table.classList.toggle('my-turn', myTurn);
      table.classList.toggle('done', !playing);
    },
    stop: () => clearInterval(tick),
  };
}
