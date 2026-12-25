import { deckBar, savedDeck, wordsToSend } from './deck.js';
import { DECK_LEVEL, DEFAULT_LEVEL, LEAST_DECK, LEVELS, isLevel } from './levels.js';
import { api, button, el, fill } from './ui.js';

const main = document.querySelector('#main');
const where = document.querySelector('#where');
let games = [];
let solo = false; // npm run solo: test players join in
let leavePage = () => {};

const nameBox = () => el('input', { id: 'name', placeholder: 'Type a name', value: localStorage.name ?? '', maxLength: 20, autocomplete: 'nickname', required: true, oninput: (e) => { localStorage.name = e.target.value.trim(); } });
const canUseDeck = () => (savedDeck()?.words.length ?? 0) >= LEAST_DECK;
function savedLevel() {
  const level = Number(localStorage.level ?? localStorage.hankoLevel);
  return isLevel(level) && (level !== DECK_LEVEL || canUseDeck()) ? level : DEFAULT_LEVEL;
}
/** Your Japanese level. style.css draws each option's data-about in the menu, or `about` shows it where a browser can't. Call refresh() when the deck changes. */
function levelBox(changed = () => {}) {
  const select = el('select', { id: 'level', onchange: () => { localStorage.level = select.value; about.textContent = LEVELS[select.value - 1].about; changed(); } });
  const about = el('small', { className: 'about' });
  const refresh = () => {
    fill(select, LEVELS.map(({ name, about: means }, i) => {
      const locked = i + 1 === DECK_LEVEL && !canUseDeck();
      const option = el('option', { value: i + 1, textContent: name, disabled: locked });
      option.dataset.about = locked ? `Add ${LEAST_DECK} words from Anki first` : means;
      return option;
    }));
    select.value = savedLevel();
    about.textContent = LEVELS[savedLevel() - 1].about;
  };
  refresh();
  return { box: el('div', { className: 'field' }, el('label', { htmlFor: 'level' }, 'Japanese level'), select, about), refresh };
}
const field = (label, input) => el('div', { className: 'field' }, el('label', { htmlFor: input.id }, label), input);
const logo = (game) => el('img', { className: 'logo', src: `/games/${game.id}/page/logo.svg`, alt: '', width: 320, height: 150 });
const problem = () => el('p', { className: 'problem', role: 'alert' });
function go(path) {
  history.pushState(null, '', path);
  route();
}

// Menu

async function menu() {
  where.textContent = '';
  document.title = 'jopgames';
  const error = problem();
  const name = nameBox();
  const level = levelBox();
  const tiles = el('div', { className: 'tiles' });
  const open = el('section');
  const enter = async (action) => {
    error.textContent = '';
    if (!name.value.trim()) { error.textContent = 'Type your name first, so your friends know who you are.'; name.focus(); return; }
    try { go(`/${(await action()).code}`); } catch (e) { error.textContent = e.message; }
  };
  const join = (code) => enter(() => api(`/api/rooms/${code}/join`, { name: name.value }));
  const code = el('input', { id: 'code', maxLength: 5, size: 7, autocomplete: 'off', spellcheck: false, placeholder: 'ABCDE' });
  fill(main,
    el('div', { className: 'you' }, field('Your name', name), level.box), error,
    el('h1', { textContent: 'Pick a game' }), tiles, open,
    el('form', { className: 'row', onsubmit: (e) => { e.preventDefault(); if (/^[A-Za-z]{5}$/.test(code.value.trim())) join(code.value.trim()); else error.textContent = 'A lobby code is 5 letters.'; } },
      el('label', { htmlFor: 'code' }, 'Got a code?'), code, el('button', { textContent: 'Join' })),
    deckBar(level.refresh));

  async function refresh() {
    const answer = await api('/api/menu');
    ({ games, solo } = answer);
    if (!tiles.children.length) {
      fill(tiles, games.map((game) => {
        const tile = button('', () => enter(() => api('/api/rooms', { game: game.id, name: name.value })), 'tile');
        fill(tile, logo(game),
          el('span', {}, el('strong', { textContent: game.name }), el('span', { textContent: game.about }), el('small', { textContent: `${game.players[0]} to ${game.players[1]} players` })));
        return tile;
      }));
    }
    const shape = JSON.stringify(answer.rooms);
    if (open.dataset.shape === shape) return;
    open.dataset.shape = shape;
    fill(open, answer.rooms.length > 0 && el('h2', { textContent: 'Open lobbies' }), el('ul', { className: 'list' }, answer.rooms.map((r) => el('li', {},
      el('span', { className: 'grow' }, el('strong', { textContent: `${r.host}’s ${games.find((g) => g.id === r.game)?.name ?? 'game'}` }), el('small', { textContent: `${r.players} of ${r.max} players${r.playing ? ', playing now' : ''}` })),
      button(r.playing ? 'Watch and wait' : 'Join', () => join(r.code))))));
  }
  const again = setInterval(() => { if (!document.hidden) refresh().catch(() => {}); }, 5000);
  leavePage = () => clearInterval(again);
  try { await refresh(); } catch (e) { error.textContent = e.message; }
}

// A lobby and its game

async function room(code) {
  where.textContent = code;
  document.title = `${code} · jopgames`;
  try { ({ games, solo } = await api('/api/menu')); } catch (e) { return gone(e.message); } // also makes sure there's a cookie before the live updates start
  const post = (action, body = {}) => api(`/api/rooms/${code}/${action}`, body);
  const error = problem();
  const act = (action, body) => { error.textContent = ''; return post(action, body).catch((e) => { error.textContent = e.message; }); };
  const table = el('section', { className: 'table' });
  const lobby = el('section', { className: 'lobby' });
  let sentDeck; // when the deck this lobby has was saved
  const sendDeck = (now) => {
    const deck = savedDeck();
    const mine = now.players.find((p) => p.id === now.you);
    if (!mine || sentDeck === (deck?.at ?? null)) return;
    sentDeck = deck?.at ?? null;
    if (deck || mine.deck) post('deck', { words: wordsToSend(deck) }).catch((e) => { error.textContent = e.message; });
  };
  let sentLevel;
  const sendLevel = (now) => {
    const level = savedLevel();
    const mine = now.players.find((p) => p.id === now.you);
    if (!mine || sentLevel === level) return;
    sentLevel = level;
    if (mine.level !== level) post('level', { level }).catch((e) => { error.textContent = e.message; });
  };
  const level = levelBox(() => { if (was) sendLevel(was); });
  const decks = deckBar(() => { level.refresh(); if (was) { sendDeck(was); sendLevel(was); } });
  fill(main, table, error, lobby);

  let mounted = null;
  let mounting = null;
  let was = null;
  let over = false;
  const events = new EventSource(`/api/rooms/${code}/events`);
  leavePage = () => { over = true; events.close(); mounted?.stop?.(); };
  // In solo mode an edit to the rules restarts the server, which ends every lobby. Make the same one again
  async function again() {
    leavePage();
    leavePage = () => { cancelled = true; };
    let cancelled = false;
    where.textContent = 'Restarting…';
    for (let tries = 0; tries < 600 && !cancelled; tries++) {
      try {
        await api('/api/menu');
        const { code: fresh } = await api('/api/rooms', { game: was.game, name: was.names[was.you] });
        const to = (action, body = {}) => api(`/api/rooms/${fresh}/${action}`, body);
        await to('change', { settings: was.settings }).catch(() => {}); // a setting may be the thing that changed
        for (let n = 2; n < was.players.length; n++) await to('bot').catch(() => {});
        if (cancelled) return;
        sessionStorage.startAgain = was.playing ? fresh : '';
        history.replaceState(null, '', `/${fresh}`);
        return location.reload(); // with the edited page too
      } catch { await new Promise((done) => setTimeout(done, 500)); }
    }
  }
  const closed = (message) => { if (solo && was?.you) again(); else { leavePage(); gone(message); } };
  events.addEventListener('closed', () => closed('This lobby has closed.'));
  events.onerror = () => {
    if (events.readyState === EventSource.CLOSED) closed('That lobby has closed, or the code is wrong.'); else where.textContent = `${code} (reconnecting…)`;
  };
  events.onmessage = async ({ data }) => {
    const now = JSON.parse(data);
    where.textContent = code;
    const game = games.find((g) => g.id === now.game);
    if (was?.you && !now.you) { leavePage(); return gone('You left this lobby.'); }
    const fresh = now.view && (!was?.view || (now.playing && !was.playing));
    was = now;
    sendDeck(now);
    sendLevel(now);
    if (sessionStorage.startAgain === code) { sessionStorage.startAgain = ''; act('start'); }
    drawLobby(game, now);
    if (fresh) {
      mounted?.stop?.();
      mounted = null;
      mounting = import(`/games/${game.id}/client.js`).then((client) => {
        if (over) return;
        fill(table);
        mounted = client.mount(table, { act: (move) => post('act', move) });
      });
    }
    await mounting;
    if (was === now) mounted?.update(now);
  };

  let shape = '';
  function drawLobby(game, now) {
    const next = JSON.stringify([now.players, now.settings, now.listed, now.host, now.you, now.playing, Boolean(now.view)]);
    if (next === shape) return;
    shape = next;
    const focused = document.activeElement?.id;
    const hosting = now.you === now.host;
    const link = `${location.origin}/${code}`;

    const invite = el('div', { className: 'row' }, el('input', { id: 'link', readOnly: true, value: link, ariaLabel: 'Invite link', onfocus: (e) => e.target.select() }),
      button('Copy link', async (e) => {
        const it = e.currentTarget;
        try { await navigator.clipboard.writeText(link); it.textContent = 'Copied'; setTimeout(() => { it.textContent = 'Copy link'; }, 1500); } catch { document.querySelector('#link').focus(); }
      }));
    const players = el('ul', { className: 'list' }, now.players.map((p) => el('li', {},
      el('span', { className: `dot ${p.online ? 'on' : ''}`, title: p.online ? 'Here' : 'Away' }),
      el('span', { className: 'grow' }, p.name, p.id === now.you && el('small', { textContent: 'you' }), p.id === now.host && el('small', { textContent: 'host' }), el('small', { textContent: LEVELS[p.level - 1].name }), p.deck > 0 && el('small', { textContent: `${p.deck.toLocaleString('en')} deck words` }), !p.online && el('small', { textContent: 'away' })),
      hosting && p.id !== now.you && button('Remove', () => act('kick', { player: p.id }), 'quiet-button'))));
    const leave = now.you && button('Leave', async () => { await act('leave'); go('/'); });

    if (!now.you) {
      const name = nameBox();
      fill(lobby, el('div', { className: 'title' }, !now.view && logo(game), el('h1', { textContent: `Join ${now.names[now.host]}’s ${game.name}` })),
        el('form', { className: 'row', onsubmit: (e) => { e.preventDefault(); act('join', { name: name.value }); } }, el('div', { className: 'you' }, field('Your name', name), level.box), el('button', { className: 'primary', textContent: 'Join' })),
        now.playing && el('p', { className: 'quiet', textContent: 'They’re playing now. You can watch, and you’re in from the next game.' }),
        el('h2', { textContent: 'Players' }), players);
    } else if (now.playing) {
      fill(lobby, el('details', {}, el('summary', { textContent: 'Lobby and invite link' }), invite, players, el('div', { className: 'row' }, leave)));
    } else {
      const enough = now.players.filter((p) => p.online).length >= game.players[0];
      const start = button(now.view ? 'Play again' : 'Start game', () => act('start'), 'primary big');
      start.id = 'start';
      start.disabled = !enough;
      const actions = el('div', { className: 'row' }, hosting ? start : el('p', { textContent: `Waiting for ${now.names[now.host]} to start.` }), leave,
        hosting && !enough && el('span', { className: 'quiet', textContent: `You need at least ${game.players[0]} players.` }));
      fill(lobby,
        now.view ? actions : el('div', { className: 'title' }, logo(game), el('div', {}, el('h1', { textContent: game.name }), el('p', { textContent: game.about }))),
        el('div', { className: 'columns' },
          el('div', {}, el('h2', { textContent: `Players (${now.players.length} of ${game.players[1]})` }), players,
            solo && hosting && now.players.length < game.players[1] && button('Add a test player', () => act('bot')), el('h2', { textContent: 'Invite friends' }), invite,
            el('p', { className: 'quiet', textContent: `Or tell them the code: ${code}` }), el('h2', { textContent: 'You' }), level.box, decks),
          el('div', {}, el('h2', { textContent: 'Settings' }), settings(game, now, hosting),
            el('details', {}, el('summary', { textContent: 'How to play' }), el('ul', {}, game.rules.map((rule) => el('li', { textContent: rule })))))),
        !now.view && actions);
    }
    if (focused) document.getElementById(focused)?.focus();
  }

  function settings(game, now, hosting) {
    const change = (id, value) => act('change', { settings: { [id]: value } });
    const row = (id, label, control) => el('div', { className: 'setting' }, el('label', { htmlFor: id, textContent: label }), control);
    const toggle = (id, label, value, onchange) => row(id, label, el('input', { id, type: 'checkbox', checked: value, disabled: !hosting, onchange: (e) => onchange(e.target.checked) }));
    return el('div', { className: 'settings' }, game.settings.map((s) => {
      const id = `set-${s.id}`;
      const value = now.settings[s.id];
      if (!s.options) return toggle(id, s.label, value, (v) => change(s.id, v));
      const select = el('select', { id, disabled: !hosting, onchange: () => change(s.id, s.options[select.value][0]) }, s.options.map(([, label], i) => el('option', { value: i, textContent: label })));
      select.value = s.options.findIndex(([v]) => v === value);
      return row(id, s.label, select);
    }), toggle('set-listed', 'Show on the menu, so anyone can join', now.listed, (listed) => act('change', { listed })));
  }
}

function gone(message) {
  where.textContent = '';
  fill(main, el('h1', { textContent: message }), button('Back to the menu', () => go('/'), 'primary'));
}

function route() {
  leavePage();
  leavePage = () => {};
  const code = /^\/([A-Za-z]{5})$/.exec(location.pathname)?.[1].toUpperCase();
  if (code) room(code); else menu();
}
addEventListener('popstate', route);
document.querySelector('.brand').onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go('/'); };
route();
