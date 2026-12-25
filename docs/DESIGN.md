# jopgames: design

## Goal
One place on Nathan's server for Japanese games to play with friends. The lobby is done once; each game is a folder.

## Decisions
- 2026-12-24: Modelled on Nathan's Syed Settlers: no accounts, one invite link, the server runs the game, live updates over
  Server-Sent Events. Why: it's proven on the same server, and friends already know it. No code is copied from it.
- 2026-12-24: Plain Node, no packages, no build step. Why: nothing to update, and a game is two readable files.
- 2026-12-24: A player is a browser, known by an HttpOnly cookie. Why: a refresh or lost connection keeps your seat, and links hold no secrets.
- 2026-12-24: Lobbies are private (link or code) unless the host lists them. Why: the site is public, the games are for friends.
- 2026-12-24: Nothing is saved, so an update or restart ends games. Why: simplest hosting. If that hurts, save rooms on shutdown
  (states are plain data) and give the container a data folder.
- 2026-12-24: Shiritori: nouns only by default (the usual rule). Without it most verbs end in る and few words start with it.
  When everyone fails on a kana, a new one is given. A lost life shows a word that would have worked.

## Credits
`dictionary.db` is built from JMdict (© EDRDG, CC BY-SA 4.0) via jmdict-simplified.
