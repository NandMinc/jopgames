// The shiritori table: who's playing, the kana to go from, the chain so far, and your word.
import { button, el, fill } from '/ui.js';

const WHY = { time: 'ran out of time', pass: 'gave up a life', left: 'left the game', n: 'ended in ん' };

export function mount(root, { act }) {
  const players = el('ol', { className: 'seats' });
  const kana = el('strong', { className: 'kana', lang: 'ja' });
  const status = el('p', { className: 'turn', role: 'status' });
  const bar = el('div', { className: 'bar' }, el('span'));
  const chain = el('ol', { className: 'chain', ariaLabel: 'Words so far' });
  const input = el('input', { lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40, placeholder: 'Kana, kanji or romaji', ariaLabel: 'Your word' });
  const problem = el('p', { className: 'problem', role: 'alert' });
  const pass = button('Give up a life', () => send({ pass: true }));
  const form = el('form', { className: 'row', onsubmit: (e) => { e.preventDefault(); if (!myTurn) problem.textContent = 'Wait for your turn. You can type ahead.'; else if (input.value.trim()) send({ word: input.value }); } },
    input, el('button', { className: 'primary', textContent: 'Say it' }), pass);
  fill(root, players, el('div', { className: 'now' }, kana, el('div', { className: 'grow' }, status, bar)), form, problem, chain);

  let myTurn = false;
  let sending = false;
  let ends = null;
  let whole = 1;
  let shown = -1;
  async function send(move) {
    if (sending) return;
    sending = true;
    problem.textContent = '';
    try { await act(move); input.value = ''; } catch (e) { problem.textContent = e.message; input.select(); } finally { sending = false; }
  }
  const tick = setInterval(() => {
    const part = ends === null ? 0 : Math.max(0, (ends - performance.now()) / whole);
    bar.firstChild.style.width = `${part * 100}%`;
    bar.classList.toggle('low', part < 0.3);
  }, 100);

  const said = (w) => [el('span', { className: 'word', lang: 'ja', textContent: w.word }), w.word !== w.reading && el('span', { lang: 'ja', textContent: w.reading }), w.deck && el('span', { className: 'star', textContent: '★ from their deck' }), el('small', { textContent: w.meaning })];
  function line(entry, names, you) {
    const who = names[entry.by] ?? 'Someone';
    if (!entry.why) return el('li', { className: entry.by === you ? 'mine' : '' }, el('b', { textContent: who }), said(entry));
    return el('li', { className: 'lost' }, el('b', { textContent: `${who} ${WHY[entry.why]}${entry.out && entry.why !== 'left' ? ' and is out' : ''}` }), entry.word && said(entry),
      entry.example && el('small', {}, 'Could have said: ', el('span', { lang: 'ja', textContent: `${entry.example.word}${entry.example.word === entry.example.reading ? '' : ` (${entry.example.reading})`}` }), `, ${entry.example.meaning}`, entry.example.deck && el('span', { className: 'star', textContent: ' ★ from their deck' })));
  }

  return {
    update({ view, names, you, left, playing }) {
      const before = myTurn;
      myTurn = playing && view.turn === you;
      fill(players, view.order.map((id) => el('li', { className: `${id === view.turn ? 'active' : ''} ${view.lives[id] ? '' : 'out'}` }, el('span', { textContent: names[id] ?? 'Someone' }),
        el('small', { textContent: view.lives[id] ? '♥'.repeat(view.lives[id]) : 'out', ariaLabel: `${view.lives[id]} lives` }))));
      kana.textContent = playing ? view.kana : '🎉';
      status.textContent = !playing ? `${view.winner ? `${names[view.winner] ?? 'Someone'} wins` : 'Game over'} after ${view.count} ${view.count === 1 ? 'word' : 'words'}`
        : myTurn ? `Your turn: a word starting with ${view.kana}` : `${names[view.turn] ?? 'Someone'}’s turn`;
      whole = (view.seconds || 1) * 1000;
      ends = playing && left !== null ? performance.now() + left : null;
      bar.hidden = !playing || !view.seconds;
      form.hidden = !playing || !view.lives[you];
      pass.disabled = !myTurn;
      if (myTurn && !before) { problem.textContent = ''; input.focus(); }
      const newest = JSON.stringify(view.chain.at(-1)) + view.chain.length;
      if (newest !== shown) { shown = newest; fill(chain, view.chain.toReversed().map((entry) => line(entry, names, you))); }
      root.classList.toggle('my-turn', myTurn);
      root.classList.toggle('done', !playing);
    },
    stop: () => clearInterval(tick),
  };
}
