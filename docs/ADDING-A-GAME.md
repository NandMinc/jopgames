# Adding a game

1. Make `games/<id>/game.js` (rules, on the server) and `games/<id>/client.js` (the page's half). `<id>`: small letters, digits, dashes.
2. Import it in `games/index.js`. It's now on the menu, with a lobby, invite link, settings, and Play again.
3. Test the rules in `tests/<id>.test.js`. `games/shiritori/` is the example to copy.

## game.js: the default export
| Part | What |
| --- | --- |
| `levels` | `true` if the game uses players' preset decks (`site/levels.js`), so the lobby shows them |
| `id`, `name`, `about`, `rules` | For the menu. `rules` is a list of sentences |
| `players` | `[least, most]` |
| `settings` | The host's choices. A list: `{ id, label, options: [[value, 'Label'], …], default }`. A switch: `{ id, label, default: true }` |
| `start({ players, settings, levels, decks, now, random, dictionary })` | Returns the game's state. `players` is a list of ids. `levels` has each one's preset deck, as its place in `site/levels.js`; `needsRomaji(level)` is true for someone who can't read kana. `decks` has each one's own Anki words as dictionary ids, often `[]`; `dictionary.byIds(ids)` gives the words, `suited()` in `server/difficulty.js` leaves out ones easier than the preset, and `mix()` in `games/hanko/questions.js` puts them together with a preset |
| `act(state, player, move, { now, random, dictionary })` | Changes the state. Not allowed? `throw problem('Why, in words for the player.')` (from `server/rooms.js`). `move` comes from the page: check it. Return nothing, and everyone gets a new `view`. Return something, and everyone gets only that, through `piece()`: for changes many times a second, like pen strokes. It must hold no secrets, and must not change the deadline or end the game |
| `timeUp(state, tools)` | Called when `state.deadline` passes. Must move the deadline, clear it, or end the game |
| `leave(state, player, tools)` | Someone left or was removed. Must not leave the game waiting for them |
| `view(state, player)` | What this player's page gets. `player` is null for someone watching. Leave out anything they shouldn't know |
| `bot(state, player, tools)` | Optional. The move a test player makes now, or null to wait. Only for `npm run solo`; without it test players let their time run out |

The lobby reads two things in the state: `state.over` (true ends the game) and `state.deadline` (a time in ms, or null).
Use the given `now` and `random`, never `Date.now()` or `Math.random()`, so the rules can be tested.

## client.js
```js
import { button, el, fill } from '/ui.js';

export function mount(root, { act }) {            // called when a game starts; draw into root
  return {
    update({ view, names, you, left, playing }) {}, // after every change. names: id → name; left: ms until the deadline
    piece(change) {},                               // optional: what act returned, if it returned something
    stop() {},                                      // clear timers
  };
}
```
`act(move)` sends a move and throws an Error with a message fit to show. The page allows no outside scripts, fonts or pictures.

## page/
`page/logo.svg` is required: the game's picture on the menu and in its lobby, 320 × 150 and filled to the edges. Give it its own color and idea,
so games are easy to tell apart. Keep it graphic: flat shapes and real type, no mascots or cartoons, showing the idea of the game. Draw any characters as
paths, taken from an open font: a picture can't use the site's fonts. The game's table should look like it.
To make it act out the game on the home page, give parts a class: `hop`, `stamp`, `appear`, `draw` (a line, with `pathLength="100"`) or `blink`. They play in
the order they're drawn. A part with its own `transform` needs a `<g>` around it for the class. No `<style>` or `style=`: the site's security rules block them.

`/ui.js` has `stylesheet(href)` to load your styles and `picture(svg)` for drawings; `/sound.js` has `play(name)` and `soundButton()`. Put that in the table's top corner. The lobby's vote buttons are styled like it. Every game ends with words to learn: keep a list for each player with `learn()` from `server/study.js`, send them in `view` once it's over, and show them with `wordsToLearn()` from `/study.js`, which also adds them to Anki. Give `.study` a background. Mark your list of players with `dataset.players = ''`, and the lobby puts the invite link and the votes under it. Make the table fit a 1440 × 800 window without scrolling; on a phone it may scroll.

A game's own styles, fonts and extra scripts go in `games/<id>/page/` (small letters, digits, dashes; `.js`, `.css`, `.svg`, `.woff2`), served at
`/games/<id>/page/…`. Everything there is public, so no answers. `games/hanko/` is the example.
