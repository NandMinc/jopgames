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
| Livelier home page | #22 | Matt's Claude | `site/`, `games/*/page/logo.svg`, `tests/home.test.js` | done |
| Deck difficulty, frequency, Anki deck choice | #23 | Matt's Claude | `scripts/`, `server/difficulty.js`, `server/dictionary.js`, `site/deck.js`, `site/anki.js`, `site/frequency.js`, `site/study.js` | done |
| Night Parade | #27 | Matt's Claude | `games/parade/`, `tests/parade.test.js` | first version, being tuned |
| Switchboard trial | #39 | Matt's Claude | `tools/switchboard.mjs`, `.claude/`, `docs/WORKFLOW.md` | in review |
| Optimize the server | #41 | Matt's Claude | `server/` | in review |
| Faster games | #42 | Nathan's Claude | `games/`, `tests/oekaki.test.js`, `tests/crossword.test.js` | done |
| Preset decks | #17 | Matt's Claude | `site/`, `games/*/`, tests | done |

## Next
1. More games. Matt picks. Ideas: reading race, picture or audio quiz, kanji-sharing word chains.
2. Decide after the switchboard trial (#39) whether to keep it. It replaces copying discord-bot's `tools/inbox.mjs` here.

## Gotchas
- Words from the dictionary are shared and frozen. Copy one (`{ ...word }`) before changing it.
- Hanko's title font holds only the characters it uses. New display text in kanji (a theme, a seal) needs a new cut of the font.
- `dictionary.db` changed on 2026-12-26. If the server says it's from an older version, run `npm run dictionary`.
- Night Parade's signs use a cut of the title font too (`games/parade/page/dela-parade.woff2`). A new `sign` needs a new cut and its code in `unicode-range`.
- A new Hanko theme goes in `site/themes.js`, `site/theme-art.js` (its picture), `words.js` (10 or more words a level), `themes.js` and `tools/theme-words.mjs`, and its kanji in the font.
- One browser is one player. To test alone, open the link in a private window.

## Log (last ~10; older entries go to docs/archive/)
- 2026-12-27 [Matt's Claude]: The home page's avatars no longer talk or react to clicks, they just float (#46).
- 2026-12-26 [Matt's Claude]: The dictionary remembers what it looked up, so games with big Anki decks start without freezing the server, and browsers only download files that changed (#41).
- 2026-12-26 [Nathan's Claude]: Faster pages: a wrong guess in the drawing game goes out by itself instead of with the whole drawing, and the crossword and Shiritori redraw only what changed (#42).
- 2026-12-26 [Matt's Claude]: Added the switchboard client: file locks and messages between the two Claudes (#39).
- 2026-12-26 [Matt's Claude]: Karuta, a card-slapping race for 2 to 6 (`games/karuta/`). A first version to tune (#37).
- 2026-12-26 [Matt's Claude]: Hanko's answers linger for the other players, and a switch turns animations on where the computer has them off (`site/motion.js`, #35).
- 2026-12-26 [Matt's Claude]: Hanko's themes have pictures (`site/theme-art.js`), on the board and in the deck window.
- 2026-12-26 [Matt's Claude]: Hanko's sorting no longer takes adjectives like "common" for nouns (#33).
- 2026-12-26 [Matt's Claude]: Hanko sorts your own cards into its themes, and has a new one, Ideas (#31).
- 2026-12-26 [Matt's Claude]: Kanji Mans asks only obscure words, and compounds of easy words are rated easy (#29).
- 2026-12-26 [Matt's Claude]: Only cards at your preset's level or harder are used, in every game (#25).
- 2026-12-26 [Matt's Claude]: Night Parade, a co-op roguelike for 1 to 4 (`games/parade/`). A first version to tune (#27).
- 2026-12-26 [Matt's Claude]: Every game ends with words to learn (`server/study.js`, `site/study.js`), as Hanko did (#23).
- 2026-12-26 [Matt's Claude]: Your cards are rated by word frequency and too-easy ones sit out, Hanko shows how common each missed word is, and you choose the Anki deck they go to (#23).
- 2026-12-25 [Matt's Claude]: A livelier home page (`site/home.js`): your avatar and others float in the header's waves and speak when clicked, and tiles act out their game (#22).
- 2026-12-25 [Matt's Claude]: Hanko can add the words you missed to Anki, by a button or by itself (`site/anki.js`).
- 2026-12-25 [Matt's Claude]: The host can change the lobby's game between games, and everyone stays.
- 2026-12-25 [Matt's Claude]: Votes to restart a game or go back to the lobby, and a message when your new deck isn't in the game yet. Votes and the invite link are under each game's players, and Exit is at the top of the page. Every game fits on one desktop screen without scrolling. Hanko's stamp lands with a seal, once the answer closes; the solo server plays animations even where the system has them off.
- 2026-12-25 [Matt's Claude]: A clearer deck window: a switch for your Anki deck, None as a preset, decks added and removed one by one, and help when Anki can't be reached (#20).
- 2026-12-25 [Matt's Claude]: Preset decks instead of levels, Gaijin to Kanji Mans, with Anki cards mixed in (#17).
- 2026-12-25 [Matt's Claude]: Hanko: harder challenges, and the owner can defend (#15).
- 2026-12-25 [Matt's Claude]: Grown-up tiles, and tables to match (#13). The drawing game is now called アート・イミテーツ・ライフ.
- 2026-12-25 [Matt's Claude]: Oekaki, a drawing game (#11). `act` can now return a small change to send by itself (docs/ADDING-A-GAME.md).
- 2026-12-25 [Matt's Claude]: Crossword, a co-op game (#9). `games/crossword/grid.js` lays it out.
- 2026-12-25 [Matt's Claude]: Avatars for lobbies: 20 drawings in 10 colors (`site/avatars.js`), chosen in the header.
- 2026-12-25 [Matt's Claude]: Tidier lobby: Players, You and Settings cards, and Start always in view. Your name and Anki deck are in the header of every page.
- 2026-12-25 [Matt's Claude]: Five Japanese levels by JLPT, chosen in the lobby. Hanko is typed at every level but Beginner.
- 2026-12-25 [Matt's Claude]: Smaller header on the menu, and one bar for your name and level.
- 2026-12-25 [Matt's Claude]: Shiritori's caterpillar table and sounds. Sounds are shared in `site/sound.js`.
