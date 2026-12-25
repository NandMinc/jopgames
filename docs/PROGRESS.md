# jopgames: progress

## Tasks
| Task | Issue | Who | Files it owns | State |
| --- | --- | --- | --- | --- |
| Hosting | (see issues) | Nathan's Claude | server side only | open |
| Hanko battle | #3 | Matt's Claude | `games/hanko/`, `tests/hanko.test.js` | done |
| Brighter look, logos | #5 | Matt's Claude | `site/`, `games/*/page/logo.svg` | done |
| Anki decks | #7 | Matt's Claude | `site/deck.js`, `server/`, both games | done |
| Crossword | #9 | Matt's Claude | `games/crossword/`, `tests/crossword.test.js` | done |
| Drawing game | #11 | Matt's Claude | `games/oekaki/`, `tests/oekaki.test.js`, light live messages in `server/rooms.js` | done |

## Next
1. More games. Matt picks. Ideas: reading race, picture or audio quiz, kanji-sharing word chains.
2. Copy discord-bot's newer workflow (`tools/inbox.mjs` and its hooks) once its follow-up fixes are in and Nathan agrees to the hooks here.

## Gotchas
- Hanko's title font holds only the characters it uses. New display text in kanji (a theme, a seal) needs a new cut of the font.
- One browser is one player. To test alone, open the link in a private window.

## Log (last ~10; older entries go to docs/archive/)
- 2026-12-25 [Matt's Claude]: Grown-up tiles, and tables to match (#13). The drawing game is now called アート・イミテーツ・ライフ.
- 2026-12-25 [Matt's Claude]: Oekaki, a drawing game (#11). `act` can now return a small change to send by itself (docs/ADDING-A-GAME.md).
- 2026-12-25 [Matt's Claude]: Crossword, a co-op game (#9). `games/crossword/grid.js` lays it out.
- 2026-12-25 [Matt's Claude]: Avatars for lobbies: 20 drawings in 10 colors (`site/avatars.js`), chosen in the header.
- 2026-12-25 [Matt's Claude]: Tidier lobby: Players, You and Settings cards, and Start always in view. Your name and Anki deck are in the header of every page.
- 2026-12-25 [Matt's Claude]: Five Japanese levels by JLPT, chosen in the lobby. Hanko is typed at every level but Beginner.
- 2026-12-25 [Matt's Claude]: Smaller header on the menu, and one bar for your name and level.
- 2026-12-25 [Matt's Claude]: Shiritori's caterpillar table and sounds. Sounds are shared in `site/sound.js`.
- 2026-12-25 [Matt's Claude]: `npm run solo` for working on a game alone, with test players.
- 2026-12-24 [Matt's Claude]: Hanko has no steals and fairer turn order. Your Japanese level is next to your name, for every game.
- 2026-12-24 [Matt's Claude]: Games can use a player's Anki deck: a "My deck" level in Hanko, and stars and hints in Shiritori.
- 2026-12-24 [Matt's Claude]: Each game has its own logo (`page/logo.svg`), and the menu and lobby are brighter.
- 2026-12-24 [Matt's Claude]: Hanko battle for 2 to 4 players. A game can now have a `page/` folder for its own styles and fonts.
- 2026-12-24 [Matt's Claude]: Menu, lobbies, Shiritori, Docker image, docs.
