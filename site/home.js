// What moves on the home page: your avatar and a few others in the header's waves, and tiles that act out their game.
// All of it is decoration, hidden from screen readers. The movements are in style.css, where reduced motion turns them off.
import { COLORS, MODELS, avatarSvg } from './avatars.js';
import { el, fill, picture } from './ui.js';

const PLACES = [2, 34, 51, 68, 86]; // % across; yours is first

/** The sea behind the header. Returns the scene, and `me(avatar)` for when yours changes. */
export function sea(mine) {
  const others = (list, taken) => list.map((_, i) => i).filter((i) => i !== taken).sort(() => Math.random() - 0.5);
  const models = others(MODELS, mine.model);
  const colors = others(COLORS, mine.color);
  const floats = PLACES.map((left, i) => {
    const it = el('span', { className: 'floater' });
    it.style.left = `${left}%`;
    it.style.setProperty('--time', `${3.4 + Math.random() * 1.6}s`);
    it.style.setProperty('--late', `${-Math.random() * 5}s`);
    const show = (avatar) => fill(it, picture(avatarSvg(avatar)));
    show(i ? { model: models[i], color: colors[i] } : mine);
    return { it, show };
  });
  const scene = el('div', { className: 'sea', ariaHidden: 'true' }, el('i', { className: 'sun' }), el('i', { className: 'cloud' }), el('i', { className: 'cloud' }), el('i', { className: 'cloud' }), el('i', { className: 'far' }),
    el('div', { className: 'floaters' }, floats.map((one) => one.it)));
  return { scene, me: floats[0].show };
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
