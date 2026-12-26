// "Words to learn from this match", for every game: each player's words, how common they are, and a button to add yours to Anki.
import { wordsToAnki } from './anki.js';
import { howCommon } from './frequency.js';
import { button, el, fill } from './ui.js';

export function hear(kana) {
  try {
    const say = Object.assign(new SpeechSynthesisUtterance(kana), { lang: 'ja-JP', rate: 0.85 });
    speechSynthesis.cancel();
    speechSynthesis.speak(say);
  } catch { /* no voice on this device */ }
}

function line({ word, kana, romaji, english, note, often }) {
  const play = button('▶', () => hear(kana), 'hear');
  play.ariaLabel = 'Hear it';
  const common = often && howCommon(often);
  return el('li', {}, play, el('span', {}, word === kana ? el('span', { lang: 'ja', textContent: word }) : el('ruby', { lang: 'ja' }, word, el('rt', { textContent: kana })),
    el('small', { textContent: `${romaji}: ${english}${note ? ` (${note})` : ''}` }), common && el('small', { className: 'often', textContent: common.label, title: common.about })));
}

/**
 * Put `box` in the game's table, and call `show` with `study` (player id to words, or null to hide it), `you` and `name(id)`.
 * `about(id)` can add a line under a player's name, and `look(id)` a class name.
 */
export function wordsToLearn() {
  const toAnki = wordsToAnki();
  const box = el('section', { className: 'study', hidden: true });
  let shown = null;
  return {
    box,
    show({ study, you, name, title = 'Words to learn from this match', about = () => '', look = () => '', none = 'No misses.' }) {
      const key = JSON.stringify([study, you, title]);
      if (key === shown) return;
      shown = key;
      box.hidden = !study;
      if (!study) return fill(box);
      toAnki.show(study[you]);
      const ids = Object.keys(study).sort((a, b) => (b === you) - (a === you));
      fill(box, el('h2', { textContent: title }), toAnki.box, el('div', { className: 'study-lists' }, ids.map((id) => el('div', { className: look(id) },
        el('h3', { textContent: name(id) }), about(id) && el('p', { textContent: about(id) }), study[id].length ? el('ul', {}, study[id].map(line)) : el('p', { textContent: none })))));
    },
  };
}
