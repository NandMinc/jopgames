import { COLORS, MODELS, avatarSvg, isAvatar } from './avatars.js';
import { LEVELS } from './levels.js';
import { motionButton } from './motion.js';
import { deckBar, deckInUse, deckKey, deckLabel, savedLevel, wordsToSend } from './deck.js';
import { liveTiles, sea } from './home.js';
import { api, button, el, fill, picture, symbol } from './ui.js';

const main = document.querySelector('#main');
const where = document.querySelector('#where');
let games = [];
let solo = false; // npm run solo: test players join in
let leavePage = () => {};
let deckNote = () => ''; // in a game: that the deck you just chose isn't in it yet
let drewMe = () => {}; // the home page shows your avatar too
let changedMe = () => {}; // the lobby you're in hears about a new name, avatar or deck

// Your avatar, name and deck, at the top of every page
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
  const choose = (change) => { avatar = { ...avatar, ...change }; localStorage.avatar = JSON.stringify(avatar); draw(); drewMe(avatar); changedMe(); };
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
document.querySelector('.top').append(el('div', { className: 'me' }, avatarPicker(), name, deckBar(() => changedMe(), () => deckNote())));
function named(error) {
  if (name.value.trim()) return true;
  error.textContent = 'Type your name at the top first, so your friends know who you are.';
  name.focus();
  return false;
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
    el('div', { className: 'pick' }, el('h1', {}, 'Pick a game ', el('small', { lang: 'ja', textContent: 'どれで遊ぶ？' })),
      el('form', { onsubmit: (e) => { e.preventDefault(); if (/^[A-Za-z]{5}$/.test(code.value.trim())) join(code.value.trim()); else error.textContent = 'A lobby code is 5 letters.'; } },
        el('label', { htmlFor: 'code' }, 'Code'), code, el('button', { textContent: 'Join' }))), error, tiles, open);

  const water = sea(avatar, () => savedLevel() === 1);
  drewMe = water.me;
  document.querySelector('.top').prepend(water.scene);
  document.body.classList.add('home');
  let left = false;
  let stopTiles = () => {};

  async function refresh() {
    const answer = await api('/api/menu');
    ({ games, solo } = answer);
    if (solo) document.documentElement.dataset.motion = 'on'; // to try animations, also where the system has them off
    if (!tiles.children.length && !left) {
      fill(tiles, games.map((game) => {
        const tile = button('', () => enter(() => api('/api/rooms', { game: game.id, name: name.value })), 'tile');
        fill(tile, logo(game),
          el('span', {}, el('strong', { textContent: game.name }), el('span', { textContent: game.about }), el('small', { textContent: `${game.players[0]} to ${game.players[1]} players` })));
        return tile;
      }));
      stopTiles = liveTiles(games.map((game, i) => [tiles.children[i], game]));
    }
    const shape = JSON.stringify(answer.rooms);
    if (open.dataset.shape === shape) return;
    open.dataset.shape = shape;
    fill(open, answer.rooms.length > 0 && el('h2', { textContent: 'Open lobbies' }), el('ul', { className: 'list' }, answer.rooms.map((r) => el('li', {},
      el('span', { className: 'grow' }, el('strong', { textContent: `${r.host}’s ${games.find((g) => g.id === r.game)?.name ?? 'game'}` }), el('small', { textContent: `${r.players} of ${r.max} players${r.playing ? ', playing now' : ''}` })),
      button(r.playing ? 'Watch and wait' : 'Join', () => join(r.code))))));
  }
  const again = setInterval(() => { if (!document.hidden) refresh().catch(() => {}); }, 5000);
  leavePage = () => {
    left = true;
    clearInterval(again);
    stopTiles();
    water.stop();
    water.scene.remove();
    drewMe = () => {};
    document.body.classList.remove('home');
  };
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
  const newDeck = el('p', { className: 'new-deck', role: 'status' });
  const poll = el('section', { className: 'vote', role: 'status', hidden: true });
  let sentDeck; // when the deck this lobby has was saved
  let deckWait = null;
  let deckSentAt = -Infinity;
  const sendDeck = (now) => {
    const deck = deckInUse();
    const mine = now.players.find((p) => p.id === now.you);
    if (!mine || sentDeck === (deck?.at ?? null)) return;
    // The server takes one a second, and the switch in the deck window can be quicker
    const early = deckSentAt + 1200 - performance.now();
    if (early > 0) { deckWait ??= setTimeout(() => { deckWait = null; if (!over) sendDeck(was); }, early); return; }
    deckSentAt = performance.now();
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
  const sendAvatar = (now) => {
    const mine = now.players.find((p) => p.id === now.you);
    if (!mine || sentAvatar === avatar) return;
    sentAvatar = avatar;
    post('avatar', avatar).catch((e) => { error.textContent = e.message; });
  };
  let sentAvatar;
  changedMe = () => {
    if (!was?.you) return;
    sendDeck(was);
    sendLevel(was);
    sendAvatar(was);
    if (name.value !== sentName) { sentName = name.value; act('rename', { name: name.value }); }
    drawNewDeck(was);
  };
  let sentName = name.value;
  fill(main, newDeck, table, error, lobby, poll);

  let mounted = null;
  let mounting = null;
  let was = null;
  let over = false;
  const events = new EventSource(`/api/rooms/${code}/events`);
  leavePage = () => { over = true; events.close(); mounted?.stop?.(); exit.remove(); };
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
    const fresh = now.view && (!was?.view || (now.playing && !was.playing) || now.nth !== was.nth);
    const before = was;
    was = now;
    if (!now.view && before?.view) { mounted?.stop?.(); mounted = null; mounting = null; fill(table); } // voted back to the lobby, or the host picked another game
    sendDeck(now);
    sendLevel(now);
    sendAvatar(now);
    if (sessionStorage.startAgain === code) { sessionStorage.startAgain = ''; act('start'); }
    drawLobby(game, now);
    drawNewDeck(now);
    drawVote(now, before);
    drawVotes(now);
    if (fresh) {
      mounted?.stop?.();
      mounted = null;
      mounting = import(`/games/${game.id}/client.js`).then((client) => {
        if (over || !was.view || was.game !== game.id || was.nth !== now.nth) return; // the lobby has moved on
        fill(table);
        mounted = client.mount(table, { act: (move) => post('act', move) });
        putInvite();
      });
    }
    await mounting;
    if (was === now && now.view) mounted?.update(now);
  };

  // Your deck is dealt when a game starts. Kept through a refresh, to tell if you've changed it since
  function dealt(now) {
    const key = deckKey(games.find((g) => g.id === now.game).levels);
    const game = `${code} ${now.nth} `;
    if (!sessionStorage.dealt?.startsWith(game)) sessionStorage.dealt = game + key;
    return sessionStorage.dealt === game + key;
  }
  function drawNewDeck(now) {
    const text = now.playing && now.seated && !dealt(now) ? 'Your new deck isn’t in this game yet. Restart the game to use it.' : '';
    deckNote = () => text;
    if (newDeck.dataset.text === text) return;
    newDeck.dataset.text = text;
    fill(newDeck, text, text && button('Vote to restart', () => act('vote', { call: 'restart' }), 'quiet-button'));
  }

  // The invite link and the votes go under the game's own list of players, the votes styled like its sound button
  const inviteSpot = el('div');
  function putInvite() {
    const list = table.querySelector('[data-players]');
    const box = el('div', { className: 'with-invite' });
    if (list) list.replaceWith(box); else table.append(box);
    for (const it of [...votes, motion.firstChild]) it.className = `${table.querySelector('[data-sound]')?.className ?? ''} worded`;
    box.append(...(list ? [list] : []), el('div', { className: 'under' }, inviteSpot, voteBox, motion));
  }

  const votes = [['restart', 'Vote to restart the game', 'Restart'], ['lobby', 'Vote to go back to the lobby', 'Lobby']].map(([kind, label, text]) => symbol(button('', () => act('vote', { call: kind })), kind, label, text));
  const motion = motionButton();
  const voteBox = el('span', { className: 'vote-box', role: 'group', ariaLabel: 'Call a vote' }, el('b', { textContent: 'Vote' }), ...votes);
  const exit = symbol(button('', askExit, 'exit'), 'exit', 'Exit the game', 'Exit'); // at the top of the page, away from the game's own buttons
  exit.hidden = true;
  where.after(exit);
  function askExit() {
    const dialog = el('dialog', { className: 'setup', ariaLabel: 'Exit the game', onclose: () => dialog.remove(), onclick: (e) => { if (e.target === dialog) dialog.close(); } },
      el('h2', { textContent: 'Exit the game?' }), el('p', { textContent: 'Only you leave. The others stay in the lobby.' }),
      el('div', { className: 'row' }, button('Exit', async () => { dialog.close(); await leaveLobby(); }, 'primary'), button('Keep playing', () => dialog.close())));
    document.body.append(dialog);
    dialog.showModal();
  }
  const leaveLobby = async () => { await act('leave'); go('/'); };

  function drawVotes(now) {
    voteBox.hidden = !now.playing || !now.seated;
    exit.hidden = !now.playing || !now.you;
    for (const it of votes) it.disabled = Boolean(now.vote);
  }

  const WHAT = { restart: 'restart the game', lobby: 'go back to the lobby' };
  let voteKey = '';
  let hideVote;
  function drawVote({ vote, voted, names, you }, before) {
    const news = before && voted && voted.n !== before.voted?.n;
    const key = JSON.stringify(vote && { ...vote, left: 0 });
    if (key === voteKey && !news) return;
    voteKey = key;
    clearTimeout(hideVote);
    poll.hidden = !vote && !news;
    if (!vote) {
      if (news) {
        fill(poll, el('strong', { textContent: voted.passed ? `Vote passed: ${WHAT[voted.kind]}.` : `The vote to ${WHAT[voted.kind]} didn’t pass.` }));
        hideVote = setTimeout(() => { poll.hidden = true; }, 5000);
      }
      return;
    }
    const answer = (yes) => act('vote', { n: vote.n, yes });
    const bar = el('i', { ariaHidden: 'true' });
    bar.style.animationDuration = `${vote.left}ms`;
    bar.style.setProperty('--from', vote.left / 30_000);
    fill(poll, el('strong', { textContent: `${vote.by === you ? 'You want' : `${names[vote.by]} wants`} to ${WHAT[vote.kind]}` }), el('small', { textContent: `${vote.yes} of the ${vote.need} votes needed` }),
      vote.asked && el('div', { className: 'row' }, button('Yes', () => answer(true), 'primary'), button('No', () => answer(false))), bar);
  }

  let shape = '';
  function drawLobby(game, now) {
    const next = JSON.stringify([now.game, now.players, now.settings, now.listed, now.host, now.you, now.playing, Boolean(now.view)]);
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
    const invite = el('section', { className: now.playing && now.you ? 'invite in-game' : 'card invite' }, el('span', {}, 'Code: ', el('b', { textContent: code })), copy, said);
    const players = el('ul', { className: 'seats' }, now.players.map((p) => el('li', { className: p.online ? '' : 'away' },
      face(p.avatar),
      el('span', { className: 'grow' }, el('strong', { textContent: p.name }), el('small', { textContent: [p.id === now.you && 'you', p.id === now.host && 'host', !p.online && 'away', game.levels ? deckLabel(p.level, p.deck) : p.deck > 0 && `${p.deck.toLocaleString('en')} Anki cards`, p.rated && `rated ${LEVELS[p.rated - 1].name}`].filter(Boolean).join(' · ') })),
      hosting && p.id !== now.you && button('Remove', () => act('kick', { player: p.id }), 'quiet-button'))));
    const leave = now.you && button('Leave', leaveLobby);

    fill(inviteSpot, now.you && now.playing && invite);
    if (!now.you) {
      fill(lobby, el('div', { className: 'title' }, !now.view && logo(game), el('h1', { textContent: `Join ${now.names[now.host]}’s ${game.name}` })),
        button('Join', () => { error.textContent = ''; if (named(error)) { sentName = name.value; act('join', { name: name.value }); } }, 'primary big join'),
        now.playing && el('p', { className: 'quiet', textContent: 'They’re playing now. You can watch, and you’re in from the next game.' }),
        el('section', { className: 'card' }, el('h2', { textContent: 'Players' }), players));
    } else if (now.playing) {
      fill(lobby); // Exit is in the game's corner
    } else {
      const enough = now.players.filter((p) => p.online).length >= game.players[0];
      const start = button(now.view ? 'Play again' : 'Start game', () => act('start'), 'primary big');
      start.id = 'start';
      start.disabled = !enough;
      const actions = el('div', { className: 'actions' }, leave, el('span', { className: 'quiet grow', textContent: !hosting ? `Waiting for ${now.names[now.host]} to start` : enough ? '' : `You need at least ${game.players[0]} players` }), hosting && start);
      const full = now.players.length >= game.players[1];
      const card = (title, more, ...inside) => el('section', { className: 'card' }, el('h2', {}, title, more && el('small', { textContent: more })), inside);
      fill(lobby,
        now.view ? actions : el('div', { className: 'title' }, logo(game), el('div', {}, el('div', { className: 'named' }, el('h1', { textContent: game.name }), hosting && changeGame(now, 'Change')), el('p', { textContent: game.about }), howTo(game))),
        el('div', { className: 'columns' },
          el('div', {}, invite,
            card('Players', `${now.players.length} of ${game.players[1]}`, solo && hosting && !full && button('Add a test player', () => act('bot'), 'quiet-button corner'), players)),
          card('Settings', hosting ? '' : `${now.names[now.host]} chooses`, settings(game, now, hosting),
            hosting && toggle('set-listed', 'Anyone can join from the menu', now.listed, (listed) => act('change', { listed })), now.view && el('div', { className: 'row' }, howTo(game), hosting && changeGame(now)))),
        !now.view && actions);
    }
    if (focused) document.getElementById(focused)?.focus();
  }

  /** For the host: another game for the same people. */
  function changeGame(now, text = 'Change game') {
    const opener = button(text, () => {
      const dialog = el('dialog', { className: 'setup', ariaLabel: 'Change game', onclose: () => dialog.remove(), onclick: (e) => { if (e.target === dialog) dialog.close(); } },
        el('h2', { textContent: 'Change game' }), el('p', { textContent: 'Everyone stays in the lobby.' }),
        el('div', { className: 'swap' }, games.filter((g) => g.id !== now.game).map((g) => {
          const crowded = now.players.length > g.players[1];
          const it = button('', () => { dialog.close(); act('change', { game: g.id }); });
          it.disabled = crowded;
          fill(it, logo(g), el('span', {}, el('strong', { textContent: g.name }), el('small', { textContent: crowded ? `Only up to ${g.players[1]} players, and you’re ${now.players.length}` : `${g.players[0]} to ${g.players[1]} players` })));
          return it;
        })), el('div', { className: 'row' }, button('Cancel', () => dialog.close())));
      document.body.append(dialog);
      dialog.showModal();
    }, 'quiet-button');
    opener.ariaLabel = opener.title = 'Change game';
    return opener;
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
  deckNote = () => '';
  const code = /^\/([A-Za-z]{5})$/.exec(location.pathname)?.[1].toUpperCase();
  if (code) room(code); else menu();
}
addEventListener('popstate', route);
document.querySelector('.brand').onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go('/'); };
route();
