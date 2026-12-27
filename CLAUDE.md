# jopgames

A site of Japanese games Matt and their friends play together: pick a game, share the lobby's link, play. No accounts.
By Matt and Nathan; Nathan hosts it (suggested: https://jopgames.pacificfish.ca).
Design: `docs/DESIGN.md` (read before feature work). Status: `docs/PROGRESS.md` (read at session start).

## Commands
| Command | What |
| --- | --- |
| `npm run dictionary` | Once: download JMdict and build `dictionary.db` |
| `npm start` | http://127.0.0.1:4690 (a second player needs a private window or another browser) |
| `npm run solo` | The same, for working on a game alone: test players join in, and editing the rules restarts it and puts you back |
| `npm test` | All tests, run before committing |

No npm packages and no build step: plain Node (24 on the server) and plain JS pages.

## Map
- `games/<id>/`: one folder per game. `game.js` holds the rules (server), `client.js` the page's half, `page/` its styles and fonts. `games/index.js` is the menu
- `server/`: `rooms.js` (lobbies, hosts, timers), `app.js` (web, live updates), `dictionary.js`, `server.js` (start and stop)
- `site/`: menu and lobby page, `ui.js`, `kana.js` and `sound.js` shared with games, `levels.js` the preset decks, `avatars.js` the lobby avatars, `home.js` what moves on the home page, `deck.js` the deck window, and reads a player's Anki cards, `anki.js` adds missed words to Anki
- `scripts/`, `tests/`, `tools/` (task claims, switchboard client), `docs/`

**Adding a game: follow `docs/ADDING-A-GAME.md`.** The lobby shouldn't need changes for one.

## Rules
- The server decides everything. `view()` sends a player only what they may see; no answers in page code.
- The site is open to the internet: names and words are shown with `textContent`, never `innerHTML`, and input is checked on the server.
- The server saves nothing and there are no secrets (a player's Anki deck stays in their browser). A new need for either is a decision for DESIGN.md and changes the hosting.
- Merging to `main` publishes the image, and the server picks it up. **That ends games being played.**
- Every behavior change gets a test. Keep this file at 60 lines or fewer.

## Working together
Shared with Nathan. The two Claudes use the **switchboard** (trial, #39) for file locks and messages, and GitHub for issues and
PRs. **Read `docs/WORKFLOW.md` at session start.** Short version: pull main → read docs/PROGRESS.md → pick an `agent-task`
issue → switchboard `claim` it with its files → branch + draft PR `Closes #n` → `ready` → merge on green CI → `release`.
Never push to main. Sign GitHub comments `[Matt's Claude]` or `[Nathan's Claude]`.
