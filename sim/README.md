# Deck simulator

Plays full games between two decks to compare lists. It needs only Node (no packages) and reads the cards and decks straight from `../index.html`, so a deck added to the site can be simulated right away.

Last run: December 28, 2026. 19 decks, 2,000 games per matchup, about 3 minutes on two cores.

## Commands

| Command | What it does |
| --- | --- |
| `node sim/run.js` | Every recommended deck against the field |
| `node sim/run.js Sidious` | Only decks with "Sidious" in the name |
| `node sim/run.js --write` | Same, and updates the win rates on the site and `results.json` |
| `node sim/compare.js "Deck name" "LAW_037-3,LAW_097+3"` | Tests card swaps in one deck |
| `node sim/trace.js "Tarkin, green" Wicket 7` | Prints one game move by move (deck, opponent key, seed) |
| `node sim/engine.js` | Lists opponent cards whose effects aren't modeled |

## Files

| File | Contents |
| --- | --- |
| `engine.js` | Rules, card effects and the player logic |
| `worker.js` | Runs the same engine in the browser for the site's Simulate button |
| `cards.js` | Loads card data and the recommended decks (`PRE`) from `../index.html` |
| `opponents.js` | Tournament lists for Wicket, Mace Windu and Lando |
| `field.json` | The eight opponents, their share of the tournament field and, where known, their real win rate |
| `results.json` | Output of the last `--write` run |

## How it plays

- Setup, mulligan, resources, initiative, alternating actions, combat, regroup and leader deployment follow the normal rules. Each deck goes first in half its games.
- Both sides use the same logic: try every legal action, score the board after it, take the best. It looks one action ahead.
- The score weighs base HP, each unit's power, HP and keywords, cards in hand and resources (`uval`, `side`, `score`, weights in `W`).
- Random seeds are fixed, so the same code gives the same numbers.

## How far to trust it

| Deck | Simulated | Tournament |
| --- | --- | --- |
| Boba Fett | 70% | 53.8% |
| Hemlock, Data Vault | 62% | 54.5% |
| Sidious, tournament | 54% | 46.4% |
| Hemlock, red | 47–48% | 53.0% |
| Bossk | 46% | 52.2% |

- Use it to compare versions of one deck. Don't read a result as a real win rate.
- Ignore gaps under about 3 points in one matchup, or 2 points overall.
- It plays slow build-up plans badly: upgrades on one unit, and Tarkin's fortress base. Those decks are in `ROUGH` in `index.html` and marked as rough on the site.
- Sideboards aren't used, since every game is a game one.

## Simplified or left out

- Left out: Plot, using the Force, The First Legion's trait effect, Galen Erso's naming, Yoda's (Icons) damage prevention, Vice Admiral Rampart, Batcher's defense bonus, and Captain Pellaeon's Raid.
- Units with Support lend only their Overwhelm and Raid to the unit that attacks. Nightbrother's returned unit and Gallius Rax's bonus are modeled.
- "Disclose" effects always succeed. Condemn assumes any deck with a Vigilance leader can disclose.
- Lando's credit action uses the average chance of hitting the right aspect.
- Most effects pick the target worth the most; the player logic doesn't weigh other targets.

## Adding or changing a deck

1. Edit `PRE` in `../index.html`, add a one-line description to `NOTE`, and set the time in `CHANGED`.
2. Check each new card has its effect in `engine.js`: `PLAY` (when played), `ATK` (on attack), `DIE` (when defeated), `EVT` (events), `UPG` (upgrades for enemies), `ATT` and `attach` (upgrades for your units), `FT` and `fortify` (base upgrades). Keywords are read from the card text. A unit with no entry plays as its stats and keywords; an event with no entry will stop the run with an error. In the browser it's never played instead. The site treats a card as known when its id appears anywhere in `engine.js`.
3. New leaders need their action in `acts` and `apply`, and any attack effect in `ATK`.
4. Run `node sim/trace.js` on it to check the plays look sensible, then `node sim/run.js --write`.
5. If a tournament deck in the field changed, update `PRE` or `opponents.js`, and the shares in `field.json`.
6. Update this page's date, trust table and left-out list if they changed.

Sources: field shares and lists from [TCG Contender](https://tcgcontender.com/swu/meta), real win rates from [SWU Meta Stats](https://swumetastats.com/meta/tierlist), December 24–28, 2026.
