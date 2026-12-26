/**
 * Keeps an answer up for `ms` on the screens of everyone who didn't give it, so they can read the word even if the one who did carries on at once.
 * `draw(update)` draws one, and `waiting()` is told when a newer one is being held back. The server gives whoever is next the same time back.
 */
export function linger(draw, waiting, ms, { clock = () => performance.now(), wait = setTimeout, cancel = clearTimeout } = {}) {
  let last = null; // what's drawn
  let until = 0;
  let held = null; // { next, at }: the newest update, not drawn yet
  let timer;
  const answer = (update) => (update.view.phase === 'shown' ? update.view.question.n : null);
  function show(next) {
    if (answer(next) !== null && (!last || answer(next) !== answer(last))) until = clock() + ms;
    last = next;
    draw(next);
  }
  function release() {
    if (!held) return;
    cancel(timer);
    const { next, at } = held;
    held = null;
    show({ ...next, left: next.left === null ? null : Math.max(0, next.left - (clock() - at)) });
  }
  return {
    update(next) {
      if (held) { held = { next, at: clock() }; return; }
      const reading = last && answer(last) !== null && answer(last) !== answer(next) && last.view.question.by !== last.you;
      if (!reading || clock() >= until) return show(next);
      held = { next, at: clock() };
      timer = wait(release, until - clock());
      waiting();
    },
    release,
    stop() { cancel(timer); held = null; },
  };
}
