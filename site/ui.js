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
