// What moves on the home page: your avatar and a few others in the header's waves, and tiles that act out their game.
// All of it is decoration, hidden from screen readers. The movements are in style.css, where reduced motion turns them off.
import { COLORS, MODELS, avatarSvg } from './avatars.js';
import { el, fill, picture } from './ui.js';

/** [Japanese, romaji, English] for the hour it is. */
export const greeting = (hour) => (hour >= 5 && hour < 11 ? ['おはよう！', 'ohayou', 'good morning'] : hour >= 11 && hour < 18 ? ['こんにちは！', 'konnichiwa', 'hello'] : ['こんばんは！', 'konbanwa', 'good evening']);
const SAYINGS = [
  ['あそぼう！', 'asobou', 'let’s play'], ['まけないよ！', 'makenai yo', 'I won’t lose'], ['がんばって！', 'ganbatte', 'good luck'], ['やっほー！', 'yahhoo', 'hey there'],
  ['おなかすいた…', 'onaka suita', 'I’m hungry'], ['ねむい…', 'nemui', 'sleepy'], ['きもちいい！', 'kimochi ii', 'this feels nice'], ['もう一回！', 'mou ikkai', 'one more time'],
];
const any = (n) => Math.floor(Math.random() * n);
const PLACES = [2, 34, 51, 68, 86]; // % across; yours is first, with room to speak

/** The sea behind the header. `romaji()` says whether to help with reading. Returns the scene, and `me(avatar)` for when yours changes. */
export function sea(mine, romaji) {
  const others = (list, taken) => list.map((_, i) => i).filter((i) => i !== taken).sort(() => Math.random() - 0.5);
  const models = others(MODELS, mine.model);
  const colors = others(COLORS, mine.color);
  let quiet;
  const floats = PLACES.map((left, i) => {
    const drawing = el('span', { className: 'dip' });
    const bubble = el('span', { className: 'bubble', hidden: true });
    const it = el('span', { className: 'floater' }, el('span', { className: 'bob' }, drawing), bubble);
    it.style.left = `${left}%`;
    it.style.setProperty('--time', `${3.4 + Math.random() * 1.6}s`);
    it.style.setProperty('--late', `${-Math.random() * 5}s`);
    if (left > 60) it.classList.add('left');
    const say = ([japanese, reading, english]) => {
      clearTimeout(quiet);
      for (const other of floats) other.bubble.hidden = true;
      fill(bubble, el('b', { lang: 'ja', textContent: japanese }), el('small', { textContent: romaji() ? `${reading}: ${english}` : english }));
      bubble.hidden = false;
      quiet = setTimeout(() => { bubble.hidden = true; }, 3500);
    };
    let last = -1;
    drawing.onclick = () => {
      drawing.classList.remove('dive');
      void drawing.offsetWidth; // so it starts over
      drawing.classList.add('dive');
      let next = any(SAYINGS.length - 1);
      if (next >= last && last >= 0) next += 1;
      last = next;
      say(SAYINGS[next]);
    };
    const show = (avatar) => fill(drawing, picture(avatarSvg(avatar)));
    show(i ? { model: models[i], color: colors[i] } : mine);
    return { it, bubble, show, say };
  });
  const scene = el('div', { className: 'sea', ariaHidden: 'true' }, el('i', { className: 'sun' }), el('i', { className: 'cloud' }), el('i', { className: 'cloud' }), el('i', { className: 'cloud' }), el('i', { className: 'far' }),
    el('div', { className: 'floaters' }, floats.map((one) => one.it)));
  const hello = setTimeout(() => floats[0].say(greeting(new Date().getHours())), 900);
  return { scene, me: floats[0].show, stop: () => { clearTimeout(hello); clearTimeout(quiet); } };
}

/** The classes a logo's parts can have to move, in the order they come in the drawing. */
export const MOVES = ['hop', 'stamp', 'appear', 'draw', 'blink'];
const PLAYS = 2200; // ms, longer than any of them

/** Tiles act out their game when pointed at, and now and then one does by itself. `tiles` are [button, game]. Returns how to stop. */
export function liveTiles(tiles) {
  const plays = tiles.map(([tile, game]) => {
    let done;
    // An <img> can't be animated from here, so it's swapped for the drawing itself. If that fails, the <img> stays.
    fetch(`/games/${game.id}/page/logo.svg`).then((r) => (r.ok ? r.text() : Promise.reject())).then((svg) => {
      const drawing = picture(svg);
      if (drawing.localName !== 'svg') return;
      drawing.classList.add('logo');
      drawing.ariaHidden = 'true';
      drawing.querySelectorAll(MOVES.map((move) => `.${move}`).join()).forEach((part, i) => part.style.setProperty('--i', i));
      tile.querySelector('.logo').replaceWith(drawing);
    }).catch(() => {});
    const play = () => {
      if (tile.classList.contains('playing')) return;
      tile.classList.add('playing');
      done = setTimeout(() => tile.classList.remove('playing'), PLAYS);
    };
    tile.addEventListener('pointerenter', play);
    tile.addEventListener('focus', play);
    return { play, stop: () => clearTimeout(done) };
  });
  let next = 0;
  const now = () => { if (!document.hidden && plays.length) plays[next++ % plays.length].play(); };
  const first = setTimeout(now, 1500);
  const again = setInterval(now, 6000);
  return () => { clearTimeout(first); clearInterval(again); plays.forEach((one) => one.stop()); };
}
