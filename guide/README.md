# Game notes

Background for deck advice: how the game is played, what wins, and what the group's decks do. Last researched December 29, 2026.

| File | Use it for |
| --- | --- |
| [play.md](play.md) | Timing rules, sequencing, resources, initiative, sideboarding |
| [meta.md](meta.md) | The current Premier field, real matchup results, suspended cards, rotation |
| [history.md](history.md) | Past formats and major events, and what they teach |
| [decks.md](decks.md) | Plans, combos and weak points for Kyle's, Zyan's and Nigel's decks |
| [sidious.md](sidious.md) | How Kyle's Sidious deck wins and loses round by round, and a log of real games |
| [cards.md](cards.md) | The whole Premier pool sorted by what cards do. Generated |

## Before giving advice

1. Read the actual card text in `index.html`. Names repeat across sets with different text and stats, so go by id.
2. Prefer real results over simulated ones. `sim/games.json` has game and match records between the eleven most played decks, and `sim/real.json` has older match records for 15 decks. When quoting the simulator, give the estimated match win rate, not the share of games: 10 points in games is worth only 3 or 4 in matches.
3. Check which cards the person owns, and what is already set aside for the other two decks.
4. Say when something leaves on February 12, 2027.
5. Mark anything unverified as unverified.

## Keeping it current

- The meta moves weekly. Refresh `meta.md`, `sim/games.json` and `sim/real.json` when they're more than two weeks old, or after a set release, rotation or suspension.
- After new cards are added to the site, run `node guide/make-cards.js`.
- When someone changes a deck, update its section in `decks.md`.

### Sources that load, and ones that don't

- Work with a plain page fetch: SWU Competitive Hub (`/matchup-matrix/`, `/meta/`, `/suspended-list/`, event pages), TCG Contender (`/swu/meta`), Holocron Card Hub (`/meta`), Starflash, swumeta.net.
- Come back empty because they need JavaScript: official articles on starwarsunlimited.com, TCGplayer articles, the rules pages on swudb.com and starwarsunlimited.gg. Search results still show short extracts.

## The illustrated guides

Kyle also keeps a private page called "Deck strategy guides" with card art, outside this repo. It holds Sidious and Vader (No One to Stop Us) as of December 30, 2026. Its text lives in its own `guides.js`, one entry per deck. When `sidious.md` or a deck listed there changes, that page needs the same change.
