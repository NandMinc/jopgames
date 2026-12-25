// Page helpers. Text always goes through textContent, never innerHTML: names and words come from other people.
const kept = (children) => children.flat().filter((child) => child != null && child !== false);
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kept(children));
  return node;
}
export const fill = (node, ...children) => node.replaceChildren(...kept(children));
export const button = (label, onclick, className = '') => el('button', { type: 'button', textContent: label, onclick, className });

/** Loads a game's styles once. Resolves when they're ready, so the table can stay hidden until then. */
export const stylesheet = (href) => new Promise((done) => {
  if (document.querySelector(`link[href="${href}"]`)) return done();
  document.head.append(el('link', { rel: 'stylesheet', href, onload: done, onerror: done }));
});
/** An SVG drawing from our own code. Never pass it anything a player typed. */
export const picture = (svg) => document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);

const ICONS = {
  restart: '<path d="M20 11a8 8 0 1 0-2.3 6.200"/><path d="M20 4v7h-7"/>',
  lobby: '<circle cx="9" cy="8" r="3.500"/><path d="M3 20v-1.500a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5V20"/><path d="M16 5a3.500 3.500 0 0 1 0 6"/><path d="M18 14a5 5 0 0 1 3 4.500V20"/>',
  exit: '<path d="M14 4H5v16h9"/><path d="M10 12h11"/><path d="m17 8 4 4-4 4"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6"/><path d="M18 6.500a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="m16 9.500 5 5"/><path d="m21 9.500-5 5"/>',
};
/** Puts a symbol on a button, with words for screen readers and for whoever hovers over it. `text` goes in small letters under it. */
export function symbol(it, icon, label, text) {
  fill(it, picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`), text && el('small', { textContent: text }));
  it.ariaLabel = it.title = label;
  return it;
}

/** Asks the server. Throws an Error with a message fit to show. */
export async function api(path, body) {
  let response;
  try {
    response = await fetch(path, body && { method: 'POST', body: JSON.stringify(body) });
  } catch {
    throw new Error("Can't reach the site. Check your connection.");
  }
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(answer.error ?? 'Something went wrong.');
  return answer;
}
