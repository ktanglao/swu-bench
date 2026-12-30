# Deck simulator

Plays full games between two decks to compare lists. It needs only Node (no packages) and reads the cards and decks straight from `../index.html`, so a deck added to the site can be simulated right away.

Last run: December 29, 2026. 19 decks, 2,000 games per matchup, about 4 minutes on two cores.

**Every published number is an estimated match win rate**, not a raw share of games. See "From games to matches".

## Commands

| Command | What it does |
| --- | --- |
| `node sim/run.js` | Every recommended deck against the field |
| `node sim/run.js Sidious` | Only decks with "Sidious" in the name |
| `node sim/run.js --write` | Same, and updates the win rates on the site and `results.json` |
| `node sim/compare.js "Deck name" "LAW_037-3,LAW_097+3"` | Tests card swaps in one deck |
| `node sim/trace.js "Tarkin, green" Wicket 7` | Prints one game move by move (deck, opponent key, seed) |
| `node sim/fit.js --write` | Refits `scale.json` after the simulator or `real.json` changes. Run it before `run.js --write` |
| `node sim/real.js` | Lists simulated games beside real matches, pairing by pairing |
| `node sim/engine.js` | Lists opponent cards whose effects aren't modeled |

## Files

| File | Contents |
| --- | --- |
| `engine.js` | Rules, card effects and the player logic |
| `text.js` | Reads the rules text of every card without hand-written effects and turns it into effects |
| `worker.js` | Runs the same engine in the browser for the site's Simulate button |
| `cards.js` | Loads card data and the recommended decks (`PRE`) from `../index.html` |
| `opponents.js` | Tournament lists for Wicket, Mace Windu, Lando, Maul, Talzin and Vader (JTL) |
| `field.json` | The eleven opponents, their share of the tournament field and, where known, their real win rate |
| `real.json`, `real.js` | Real head-to-head records for 15 decks, and a comparison with the simulator |
| `scale.json`, `fit.js` | The conversion from games to matches, and the script that fits and tests it |
| `results.json` | Output of the last `--write` run |

## How cards get their effects

1. **By hand:** 244 of the 1,707 Premier-legal cards have effects written in `engine.js`. A card counts as hand-written when its id appears anywhere in that file, and then `text.js` leaves it alone.
2. **From the text:** `text.js` reads the rest. `compile(card)` splits the text into abilities, then sentences, and matches each against the patterns in `EFF`. It understands 894 cards completely.
3. **In part:** 569 cards have at least one sentence it can't read. That sentence is skipped and the rest works. `DEF[id].miss` lists what was skipped, and the site shows these cards under "only partly understands".

`FIX` in `text.js` rewords a card into something the reader handles. Use it before writing a card by hand.

How the two connect, in `engine.js`: `def()` stores the result as `T` on the card. `emit()` runs triggered abilities, `stats()` keeps always-on bonuses current, `uacts()` lists action abilities, and `srcs()` adds the leader before he deploys, the base and base upgrades. All of it is skipped when neither deck needs it (`g.tx`). Optional effects ("you may") are tried on a copy of the game first and used only when they help.

Checks after changing either file: play random decks of legal cards and look for crashes, and confirm that matchups without text-read cards give the same games as before.

## How it plays

- Setup, mulligan, resources, initiative, alternating actions, combat, regroup and leader deployment follow the normal rules. Each deck goes first in half its games.
- Both sides use the same logic: try every legal action, score the board after it, take the best. It looks one action ahead.
- The score weighs base HP, each unit's power, HP and keywords, cards in hand and resources (`uval`, `side`, `score`, weights in `W`).
- Random seeds are fixed, so the same code gives the same numbers.

## From games to matches

`est()` in `engine.js` turns a share of simulated games into an estimated share of real best-of-three matches: first best of three, then a shrink (`slope`), then a small correction for each known deck (`deck`), all from `scale.json`.

`fit.js` fits those to 55 real pairings (1,066 matches, from `real.json`) and tests them on decks left out of the fit. December 29, 2026:

| Method | Log loss, lower is better | Average miss |
| --- | --- | --- |
| Raw simulated games, as matches | 0.765 | 17.6 points |
| Saying 50% every time | 0.693 | 13.6 |
| Fitted, on decks it never saw | 0.686 | 11.8 |
| Sample size alone, the best possible | | about 8 |

- **Raw games are worse than a coin flip as a prediction.** They pick useful directions but are far too extreme. The slope of about 0.28 means a 10-point edge in games is worth 3 or 4 points in matches.
- The fitted version beats a coin flip by a small margin. Treat an estimate as a lean, not a forecast.
- Raw games are still the sharper tool for comparing two versions of one deck, because both face the same shuffles.

### What was tried and didn't help

Each of these was measured against the real records:

- Looking at the opponent's best reply: no change.
- Playing every option out to the end of the game many times, for both sides: Lando still won far too rarely, so his gap isn't caused by weak play.
- Giving each deck its own trained priorities, or training one stronger general player: they win more against the current player (up to 10 points for Wicket) but match real results worse. The weights in `BASEW` stay as they were.
- Keeping expensive cards instead of resourcing them: no change.

Lando is still about 20 points too low in raw games, with no broken card found. Real lists vary, and real matches include sideboards.

## How far to trust it

- Use it to compare versions of one deck. Don't read a result as a real win rate.
- Ignore gaps under about 2 points, in one matchup or overall.
- It plays slow build-up plans badly: upgrades on one unit, and Tarkin's fortress base. Those decks are in `ROUGH` in `index.html` and marked as rough on the site.
- Sideboards aren't used, since every game is a game one.

## Simplified or left out

- Left out: The First Legion's trait effect, Emerie Karr's discount, Vice Admiral Rampart, Batcher's defense bonus, and Captain Pellaeon's Raid.
- Galen Erso always names the opponent's card with the most copies and impact.
- Units with Support lend only their Overwhelm, Raid and Saboteur to the unit that attacks. Nightbrother's returned unit and Gallius Rax's bonus are modeled.
- "Disclose" effects check the hand for the needed icons, and are always used when possible.
- One Plot card at most is played when a leader deploys.
- Leaders without hand-written effects are read from their text, on both sides.
- Pilots played as upgrades give +1/+1 and pilot leaders other than Boba +3/+3, because the card data doesn't list their upgrade stats.
- Cards that let the opponent choose, name a card, or lose all abilities are mostly skipped.
- Talzin loses too often in raw games, like Lando. The fit corrects for part of it.
- Doctor Pershing's Support lends his card draw. T-6 Shuttle's action always attacks with the unit it boosts.
- Boba Fett gives +4/+4 as an upgrade. The card data doesn't list it, but SWUDB and the publisher's article confirm it.
- Lando's credit action uses the average chance of hitting the right aspect.
- Most effects pick the target worth the most; the player logic doesn't weigh other targets.

## Adding or changing a deck

1. Edit `PRE` in `../index.html`, add a one-line description to `NOTE`, and set the time in `CHANGED`.
2. Run the deck and look at `DEF[id].miss` for each new card. If a sentence that matters was skipped, reword the card in `FIX` in `text.js`, or write it in `engine.js`: `PLAY` (when played), `ATK` (on attack), `DIE` (when defeated), `EVT` (events), `UPG` (upgrades for enemies), `ATT` and `attach` (upgrades for your units), `FT` and `fortify` (base upgrades). Keywords are read from the card text. Writing a card by hand replaces everything read from its text, so cover the whole card.
3. New leaders need their action in `acts` and `apply`, and any attack effect in `ATK`.
4. Run `node sim/trace.js` on it to check the plays look sensible, then `node sim/fit.js --write` and `node sim/run.js --write`.
5. If a tournament deck in the field changed, update `PRE` or `opponents.js`, and the shares in `field.json`.
6. Update this page's date, trust table and left-out list if they changed.

Sources: field shares and lists from [TCG Contender](https://tcgcontender.com/swu/meta), real win rates from [SWU Meta Stats](https://swumetastats.com/meta/tierlist), December 24–28, 2026.
