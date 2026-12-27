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
- 2026-12-24: Hanko battle comes from Matt's single-screen version, made for one person streaming to a call. What changed:
  - Everyone plays on their own device, 2 to 4 players. The fourth seat is 月, the moon's rabbit.
  - Every level but Beginner is typed, and so are attacks. The server marks them. Rivals used to judge out loud. Any JMdict reading of the word counts.
  - 5 × 5 with four in a row stays right for four players: bots took about 20 turns a round, and almost never filled the board. 6 × 6 wasn't longer.
  - Kept from the original: no word twice until a theme runs out, and wrong meanings are the same kind of word.
- 2026-12-24: The site is plain and bright (white, sky blue, a yellow main button, one seigaiha wave edge) so the games' own logos and colors stand out.
- 2026-12-24: Your Anki deck, without sign-ins. The page reads it through AnkiConnect on your own computer, whose `requestPermission` makes Anki
  ask you first, or from a text export or pasted list (phones have no AnkiConnect). It's kept in the browser's localStorage: a cookie holds only 4 KB.
  A lobby gets at most 2,000 words and readings, matched to JMdict ids and forgotten with the lobby. Games show JMdict's meanings, never card
  text, so nobody's notes reach others and nobody can put their own text on a friend's screen. The server still saves nothing.
- 2026-12-24: Hanko has no steals (Matt's call). Instead, missing a word earns you "Go again" (nobody starts with it), and whoever won starts the
  next round, since the head start stamp goes to someone else. Before, the same player got the stamp and the first turn.
  Bots of equal skill, first round won by turn order, with steals and now: two players 55/45 and 57/43, three 37/36/27 and 36/39/25, four
  27/28/25/20 and 25/35/24/16. A round takes about a quarter longer. Rejected: "Go again" for everyone but the starter, and a stamp for the
  last of four (the last then won half of all rounds). Test first and later rounds apart: mixed together, they hid that.
- 2026-12-25: The tiles were cartoons (a caterpillar, animals, crayons), which read as childish (Matt). Now they're flat shapes with real type in the same
  colors, and each table follows its tile. Shiritori is overlapping links: the last one is the kana to start with, and each word plays a note one step higher.
  Avatars and Hanko's characters stay as they were.
- 2026-12-25: The drawing game is called アート・イミテーツ・ライフ, "art imitates life" (Matt). Its folder and links still say `oekaki`.
- 2026-12-25: Crossword is for doing together: no winner, no timer, no wrong-answer penalty. Each player's level or deck supplies an equal share of the
  words, and anyone can answer any of them. Every other word, if one fits, is clued by its kanji (readings of 3 or 4 kana); the rest by meaning. A hint
  shows the other half. Small kana are written big, as in Japanese crosswords, so きょう can cross よる.
- 2026-12-25: Oekaki, the drawing game: the word is never from the drawer's own words but from another player's level or deck, so the drawer learns
  one and someone is sure to know it (Matt). Each round everyone draws once and lends words once, so knowing the word evens out. The drawer picks from
  three, since some words can't be drawn. A nearly right guess (the English, another word for it, one kana off) is told only to whoever made it.
- 2026-12-25: Pen strokes are the one thing not sent as a whole new view: `act` returns the change and only that goes out. Snapshots still hold the
  whole drawing, so a refresh or a late joiner sees it. The pictures at the end are kept by each page, not the server.
- 2026-12-25: Hanko's challenges can be defended (Matt). The challenger types a word one level up (an Expert's or an own-deck player's has two thirds of the
  time instead: nothing harder to ask). If that's right, the owner gets one word at their own level. Then the square locks for whoever won, also after a miss.
  Bots that build and block lines, right 70% of the time and 55% on a challenge, first round won by turn order, before and now: two players 30/70 and
  59/41, three 26/42/32 and 39/32/29, four 19/34/24/23 and 28/25/23/23. About one challenge in six now takes the stamp; before, seven in ten did.
- 2026-12-25: Preset decks replace the level and stand in for Anki, so anyone can play (Matt): Gaijin, Beginner (N5 to N4), Intermediate (N3 to N2), Hard (N1),
  Kanji Mans (N1 and obscure). You choose at the top of every page, not in the lobby, and Anki cards are mixed into the preset: up to half the words, each
  once in Hanko. With 20 cards or more the preset can be None, for people whose deck is all they want. In the code a preset is still a `level`.
  - Gaijin is for people who don't study Japanese: words known from anime, shown with romaji above the Japanese, always with answers to choose from, even in challenges.
  - Why JLPT and not word frequency: people know roughly where they are on it, and frequency says how common a word is, not how hard. There's no official
    list, so words the usual one has in odd places, or lacks, were placed by hand. Its translations were often poor and many are rewritten.
- 2026-12-25: Your Anki deck has a switch, so it can sit out a game without being deleted, and each deck's cards are kept apart, so one can be removed (Matt).
- 2026-12-25: During a game, any player can call a vote to restart it or go back to the lobby, for every game, and more than half of its players must agree
  (Matt). The lobby runs it, so games don't know about it. Against spam: one vote at a time, one answer each, and two minutes before someone whose vote
  failed can call another. It's a popup that leaves the game usable, since clocks keep running. A deck changed during a game counts after a restart, and the page says so.
- 2026-12-25: The host changes the lobby's game, between games only (Matt asked for the switch; host only is like the other settings). Nobody is
  dropped: a game that's too small for everyone there can't be picked. Settings start from that game's defaults.
- 2026-12-25: Missed words go to Anki from the player's own page, through AnkiConnect, with nothing to set up (Matt). If Yomitan's API is on, cards are what
  Yomitan would make, as in anki-inbox; otherwise they're plain, in a deck called jopgames. A word Anki has in any field is left out. A kana word
  that could be several (はし) is told apart by its meaning. If that doesn't settle it, the game's own reading and meaning go on the card instead. "Add automatically" is off until switched on.
- 2026-12-25: The home page moves a little (Matt): a sea in the header with avatars in it, and one tile at a time acting out its game. Lobbies and games keep
  the plain header, so nothing distracts from playing. A logo says which of its parts move, so the site needs no code for a new game. Reduced motion turns it all off.
- 2026-12-27: The avatars in the header only float (Matt): at first they also greeted you and spoke when clicked, which was too much. Keep that page minimal.
- 2026-12-26: Your own cards are rated by difficulty, and ones more than one step easier than your preset sit out, so Kanji Mans never asks 猫 (Matt).
  A word in Hanko's lists has their level. Any other goes by how often it's written: Beginner to rank 3,000, Intermediate to 8,000, Hard to 20,000. Those
  numbers come from the lists' own middle ranks (N5 1,700, N4 2,700, N3 3,300, N2 8,500, N1 8,100, obscure 29,000), which also show that frequency can't
  tell N2 from N1. With None as the preset, everything is asked. A deck's rating is its middle card's.
- 2026-12-26: Frequency is from wordfreq, pinned to a commit and built into `dictionary.db`. Why: it may be redistributed, and it doesn't change. It splits words
  as a tokenizer does, so `scripts/frequency.js` adds up a verb's forms and guesses compounds like 映画館. A rank is for the spelling: 檸檬 is rare, レモン isn't.
  Rejected: Jiten's lists, a better match for anime and novels, because the site refuses automated downloads.
- 2026-12-26: Players can choose the Anki deck for missed words (Matt). It's kept in the browser. Automatic is still Yomitan's deck, or one called jopgames.
- 2026-12-26: Every game ends with words to learn, in one shared list (Matt). What counts: in Shiritori the word you could have said when you lost a life; in the
  crossword what you got wrong or asked about, and what nobody got; in the drawing game what you didn't guess, and what you drew unless it's on your cards
  or far too easy. Not every word that came up: with "Add automatically" on, that would flood people's decks with words they know.
- 2026-12-26: Karuta (かるた, folder `karuta`), a live race to touch the card that's called. Matt asked for "a fun new game", so this is a first version. The server lets out one sound at a time, so no page knows the word early. The words come from everyone's decks, and each player's level decides whether their cards show romaji, kana or neither. No two words in a game share a reading.
- 2026-12-26: Night Parade (百鬼夜行, folder `parade`), a co-op roguelike. Matt asked for one without a set vision, so this is a first version to tune. The ideas:
  - Everyone acts at once, so nobody waits, and the yokai's next move is always shown, so there's something to plan together.
  - A word's stars are its place within its player's own deck, so a Gaijin and a Kanji Mans are worth the same in a party. Rarer words do more: that's the gamble.
  - A miss comes back as a curse that hurts everyone until anybody answers it. That's the review, and the reason to help each other. The answer is shown once, at
    the end of the round, and the curse wakes after that.
  - Guards and heals pick who needs them. Choosing a target too was one step too many on a clock.
  - Nothing carries over between runs: the server saves nothing.
  - Numbers, from bots that get 60, 75 and 90% right on the default length: alone they win about 10, 45 and 90% of runs, together about 5, 55 and 90%. People plan better than
    the bots do. `MIGHT` and `AREAS` in `yokai.js` are the ones to turn.
- 2026-12-26: Only your own cards at your preset's step or harder are used (Matt), not one step easier as well, as it was at first. So Kanji Mans takes only cards rated
  Kanji Mans. If that leaves few, the preset's words fill in. Words to learn still allow one step easier.
- 2026-12-26: Kanji Mans is only the obscure list now, without N1 (Matt: words like 自信 and 天国 were far too simple). A card that's rare but made of easy words, like 天気予報, is rated as
  its hardest part, as the frequency list ranks compounds low or leaves them out. Words in kana alone are never Kanji Mans.
- 2026-12-26: Your own cards are sorted into Hanko's themes and come up only on squares that match (Matt). Before, any card could come up anywhere.
  - A seventh theme, 事 Ideas, as about four in ten dictionary words are abstract and fit none of the others. It has our own words at every level too.
  - Sorted by English meaning (`games/hanko/themes.js`): WordNet says what kind of thing each English word is, and the last kanji helps (館 is a place). Our own words keep the
    theme we gave them. It agrees with those about 7 times in 10, and many of the rest could go either way (岬: nature or a place).
  - The deck window shows how many cards are in each, and some of them. With only your own cards, a square whose theme has run out asks any other card.
  - Each theme has a small picture, drawn like Hanko's characters, with its kanji in the label (Matt found big kanji alone a bit odd).
- 2026-12-26: In Hanko an answer stays up for 6 seconds for everyone who didn't give it, even if whoever did carries on (Matt: words went by too fast to read). Each person can
  move on sooner, and whoever is next gets the time back on their clock.
- 2026-12-26: Animations still follow the computer's own setting, but a switch by the votes turns them on for this browser (Matt's Windows has them off).

## Credits
Word frequencies come from wordfreq by Robyn Speer (github.com/rspeer/wordfreq, data CC BY-SA 4.0), turned into ranks here. For its sources, such as Google Books
Ngrams (books.google.com/ngrams), Wikipedia, OpenSubtitles (opensubtitles.org) and SUBTLEX, see its NOTICE.md.
JLPT levels, and some translations, come from Jonathan Waller's lists (tanos.co.uk, CC BY), as edited in stephenmk/yomitan-jlpt-vocab (CC BY-SA 4.0).
Hanko battle's titles, Night Parade's signs, and Karuta's name and tile use Dela Gothic One (SIL OFL 1.1, `games/hanko/FONT-LICENSE.txt`), cut down to the characters it needs.
The other tiles' kana are outlines from Zen Kaku Gothic New (SIL OFL 1.1).
`dictionary.db` is built from JMdict (© EDRDG, CC BY-SA 4.0) via jmdict-simplified.
Hanko's sorting of cards uses WordNet 3.0 (© 2006 Princeton University, `games/hanko/WORDNET-LICENSE.txt`), cut down by `tools/theme-words.mjs`.
