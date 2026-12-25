import { COLORS, MODELS, avatarSvg, isAvatar } from './avatars.js';
import { deckBar, savedDeck, wordsToSend } from './deck.js';
import { DECK_LEVEL, DEFAULT_LEVEL, LEAST_DECK, LEVELS, isLevel } from './levels.js';
import { api, button, el, fill, picture } from './ui.js';

const main = document.querySelector('#main');
const where = document.querySelector('#where');
let games = [];
let solo = false; // npm run solo: test players join in
let leavePage = () => {};
let changedMe = () => {}; // the lobby you're in hears about a new name, avatar or deck

// Your avatar, name and Anki deck, at the top of every page
const name = el('input', { id: 'name', ariaLabel: 'Your name', placeholder: 'Your name', value: localStorage.name ?? '', maxLength: 20, autocomplete: 'nickname', spellcheck: false,
  onkeydown: (e) => { if (e.key === 'Enter') name.blur(); },
  onchange: () => { name.value = name.value.trim() || (localStorage.name ?? ''); localStorage.name = name.value; changedMe(); } });
const face = (avatar) => { const it = el('span', { className: 'face' }); it.append(picture(avatarSvg(avatar))); return it; };
let avatar;
try { avatar = JSON.parse(localStorage.avatar); } catch { /* not chosen yet */ }
if (!isAvatar(avatar)) {
  const any = (list) => Math.floor(Math.random() * list.length);
  avatar = { model: any(MODELS), color: any(COLORS) };
  localStorage.avatar = JSON.stringify(avatar);
}
/** A button with your avatar on it, that drops down the ones to choose from. */
function avatarPicker() {
  const menu = el('div', { id: 'avatars', popover: 'auto', role: 'dialog', ariaLabel: 'Your avatar' });
  const opener = el('button', { type: 'button', className: 'avatar', ariaLabel: 'Choose your avatar', title: 'Choose your avatar' });
  opener.popoverTargetElement = menu;
  const choose = (change) => { avatar = { ...avatar, ...change }; localStorage.avatar = JSON.stringify(avatar); draw(); changedMe(); };
  const models = MODELS.map(([label], model) => el('button', { type: 'button', ariaLabel: label, title: label, onclick: () => choose({ model }) }));
  const colors = COLORS.map(([label, main], color) => {
    const it = el('button', { type: 'button', ariaLabel: label, title: label, onclick: () => choose({ color }) });
    it.style.background = main;
    return it;
  });
  function draw() {
    fill(opener, face(avatar));
    models.forEach((it, model) => { fill(it, face({ ...avatar, model })); it.ariaPressed = String(model === avatar.model); });
    colors.forEach((it, color) => { it.ariaPressed = String(color === avatar.color); });
  }
  draw();
  menu.append(el('div', { className: 'models' }, models), el('div', { className: 'colors' }, colors));
  menu.addEventListener('beforetoggle', () => { const at = opener.getBoundingClientRect(); menu.style.top = `${at.bottom + scrollY + 8}px`; menu.style.left = `${at.left + scrollX}px`; });
  return [opener, menu];
}
document.querySelector('.top').append(el('div', { className: 'me' }, avatarPicker(), name, deckBar(() => changedMe())));
function named(error) {
  if (name.value.trim()) return true;
  error.textContent = 'Type your name at the top first, so your friends know who you are.';
  name.focus();
  return false;
}
const canUseDeck = () => (savedDeck()?.words.length ?? 0) >= LEAST_DECK;
function savedLevel() {
  const level = Number(localStorage.japanese);
  return isLevel(level) && (level !== DECK_LEVEL || canUseDeck()) ? level : DEFAULT_LEVEL;
}
/** Your Japanese level. style.css draws each option's data-about in the menu, or `about` shows it where a browser can't. Call refresh() when the deck changes. */
function levelBox(changed = () => {}) {
  const select = el('select', { id: 'level', ariaLabel: 'Your level', onchange: () => { localStorage.japanese = select.value; about.textContent = LEVELS[select.value - 1].about; changed(); } });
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
  return { box: el('div', { className: 'level' }, select, about), refresh };
}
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
  const tiles = el('div', { className: 'tiles' });
  const open = el('section');
  const enter = async (action) => {
    error.textContent = '';
    if (!named(error)) return;
    try { go(`/${(await action()).code}`); } catch (e) { error.textContent = e.message; }
  };
  const join = (code) => enter(() => api(`/api/rooms/${code}/join`, { name: name.value }));
  const code = el('input', { id: 'code', maxLength: 5, size: 7, autocomplete: 'off', spellcheck: false, placeholder: 'ABCDE' });
  fill(main,
    el('div', { className: 'pick' }, el('h1', { textContent: 'Pick a game' }),
      el('form', { onsubmit: (e) => { e.preventDefault(); if (/^[A-Za-z]{5}$/.test(code.value.trim())) join(code.value.trim()); else error.textContent = 'A lobby code is 5 letters.'; } },
        el('label', { htmlFor: 'code' }, 'Code'), code, el('button', { textContent: 'Join' }))), error, tiles, open);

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
  const sendAvatar = (now) => {
    const mine = now.players.find((p) => p.id === now.you);
    if (!mine || sentAvatar === avatar) return;
    sentAvatar = avatar;
    post('avatar', avatar).catch((e) => { error.textContent = e.message; });
  };
  let sentAvatar;
  changedMe = () => {
    level.refresh();
    if (!was?.you) return;
    sendDeck(was);
    sendLevel(was);
    sendAvatar(was);
    if (name.value !== sentName) { sentName = name.value; act('rename', { name: name.value }); }
  };
  let sentName = name.value;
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
    if (events.readyState === EventSource.CLOSED) closed('That lobby has closed, or the code is wrong.'); else where.textContent = 'Reconnecting…';
  };
  events.onmessage = async ({ data }) => {
    const now = JSON.parse(data);
    if (now.piece) { await mounting; return mounted?.piece?.(now.piece); }
    where.textContent = '';
    const game = games.find((g) => g.id === now.game);
    if (was?.you && !now.you) { leavePage(); return gone('You left this lobby.'); }
    const fresh = now.view && (!was?.view || (now.playing && !was.playing));
    was = now;
    sendDeck(now);
    sendLevel(now);
    sendAvatar(now);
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

    const said = el('small', { role: 'status' });
    const copy = button('', async () => {
      try { await navigator.clipboard.writeText(link); said.textContent = 'Link copied'; setTimeout(() => { said.textContent = ''; }, 2000); } catch {
        const box = el('input', { id: 'link', readOnly: true, value: link, ariaLabel: 'Invite link' }); // no clipboard here, so show it to copy by hand
        copy.replaceWith(box);
        box.select();
      }
    }, 'link');
    copy.id = 'copy';
    copy.ariaLabel = copy.title = 'Copy the invite link';
    copy.append(picture('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.700 1.700"/><path d="M14 11a5 5 0 0 0-7.500-.5l-3 3a5 5 0 0 0 7 7l1.700-1.700"/></svg>'));
    const invite = el('section', { className: 'card invite' }, el('span', {}, 'Code: ', el('b', { textContent: code })), copy, said);
    const choosing = (p) => game.levels && p.id === now.you && !now.playing;
    const players = el('ul', { className: 'seats' }, now.players.map((p) => el('li', { className: p.online ? '' : 'away' },
      face(p.avatar),
      el('span', { className: 'grow' }, el('strong', { textContent: p.name }), el('small', { textContent: [p.id === now.you && 'you', p.id === now.host && 'host', !p.online && 'away', game.levels && !choosing(p) && LEVELS[p.level - 1].name, p.deck > 0 && `${p.deck.toLocaleString('en')} deck words`].filter(Boolean).join(' · ') })),
      choosing(p) && level.box,
      hosting && p.id !== now.you && button('Remove', () => act('kick', { player: p.id }), 'quiet-button'))));
    const leave = now.you && button('Leave', async () => { await act('leave'); go('/'); });

    if (!now.you) {
      fill(lobby, el('div', { className: 'title' }, !now.view && logo(game), el('h1', { textContent: `Join ${now.names[now.host]}’s ${game.name}` })),
        button('Join', () => { error.textContent = ''; if (named(error)) { sentName = name.value; act('join', { name: name.value }); } }, 'primary big join'),
        now.playing && el('p', { className: 'quiet', textContent: 'They’re playing now. You can watch, and you’re in from the next game.' }),
        el('section', { className: 'card' }, el('h2', { textContent: 'Players' }), players));
    } else if (now.playing) {
      fill(lobby, el('details', {}, el('summary', { textContent: 'Players and invite link' }), invite, el('section', { className: 'card' }, players, el('div', { className: 'row' }, leave))));
    } else {
      const enough = now.players.filter((p) => p.online).length >= game.players[0];
      const start = button(now.view ? 'Play again' : 'Start game', () => act('start'), 'primary big');
      start.id = 'start';
      start.disabled = !enough;
      const actions = el('div', { className: 'actions' }, leave, el('span', { className: 'quiet grow', textContent: !hosting ? `Waiting for ${now.names[now.host]} to start` : enough ? '' : `You need at least ${game.players[0]} players` }), hosting && start);
      const full = now.players.length >= game.players[1];
      const card = (title, more, ...inside) => el('section', { className: 'card' }, el('h2', {}, title, more && el('small', { textContent: more })), inside);
      fill(lobby,
        now.view ? actions : el('div', { className: 'title' }, logo(game), el('div', {}, el('h1', { textContent: game.name }), el('p', { textContent: game.about }), howTo(game))),
        el('div', { className: 'columns' },
          el('div', {}, invite,
            card('Players', `${now.players.length} of ${game.players[1]}`, solo && hosting && !full && button('Add a test player', () => act('bot'), 'quiet-button corner'), players)),
          card('Settings', hosting ? '' : `${now.names[now.host]} chooses`, settings(game, now, hosting),
            hosting && toggle('set-listed', 'Anyone can join from the menu', now.listed, (listed) => act('change', { listed })), now.view && howTo(game))),
        !now.view && actions);
    }
    if (focused) document.getElementById(focused)?.focus();
  }

  function howTo(game) {
    return button('How to play', () => {
      const dialog = el('dialog', { className: 'setup', ariaLabel: 'How to play', onclose: () => dialog.remove(), onclick: (e) => { if (e.target === dialog) dialog.close(); } },
        el('h2', { textContent: `How to play ${game.name}` }), el('ul', {}, game.rules.map((rule) => el('li', { textContent: rule }))), button('Got it', () => dialog.close(), 'primary'));
      document.body.append(dialog);
      dialog.showModal();
    }, 'quiet-button');
  }

  const setting = (id, label, control) => el('div', { className: 'setting' }, el(control.id ? 'label' : 'span', control.id ? { htmlFor: id, textContent: label } : { textContent: label }), control);
  const toggle = (id, label, value, change) => setting(id, label, el('input', { id, type: 'checkbox', role: 'switch', checked: value, onchange: (e) => change(e.target.checked) }));
  /** The host gets controls, everyone else just sees what was chosen. */
  function settings(game, now, hosting) {
    return el('div', {}, game.settings.map((s) => {
      const id = `set-${s.id}`;
      const value = now.settings[s.id];
      const change = (to) => act('change', { settings: { [s.id]: to } });
      if (!hosting) return setting(id, s.label, el('strong', { textContent: s.options ? s.options.find(([v]) => v === value)?.[1] : value ? 'On' : 'Off' }));
      if (!s.options) return toggle(id, s.label, value, change);
      const select = el('select', { id, onchange: () => change(s.options[select.value][0]) }, s.options.map(([, label], i) => el('option', { value: i, textContent: label })));
      select.value = s.options.findIndex(([v]) => v === value);
      return setting(id, s.label, select);
    }));
  }
}

function gone(message) {
  where.textContent = '';
  fill(main, el('h1', { textContent: message }), button('Back to the menu', () => go('/'), 'primary'));
}

function route() {
  leavePage();
  leavePage = () => {};
  changedMe = () => {};
  const code = /^\/([A-Za-z]{5})$/.exec(location.pathname)?.[1].toUpperCase();
  if (code) room(code); else menu();
}
addEventListener('popstate', route);
document.querySelector('.brand').onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go('/'); };
route();
