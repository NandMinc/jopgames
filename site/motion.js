// Animations stay off for people whose computer asks for that, unless they turn them on here. Styles check for data-motion on the page.
import { button } from './ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const set = () => { if (localStorage.motion === 'on') document.documentElement.dataset.motion = 'on'; else delete document.documentElement.dataset.motion; };
set();

/** A switch for them. Hidden for everyone else, as theirs are always on. */
export function motionButton() {
  const it = button('', () => { localStorage.motion = localStorage.motion === 'on' ? 'off' : 'on'; set(); draw(); });
  const draw = () => { it.textContent = `Animations: ${localStorage.motion === 'on' ? 'on' : 'off'}`; };
  const box = document.createElement('span');
  box.className = 'vote-box motion';
  box.append(it);
  const fits = () => { box.hidden = !calm.matches; };
  calm.addEventListener('change', fits);
  draw();
  fits();
  return box;
}
