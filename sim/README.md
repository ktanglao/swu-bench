# Deck simulator

Plays full games between two decks to compare lists. It needs only Node (no packages) and reads the cards and decks straight from `../index.html`, so a deck added to the site can be simulated right away.

Last run: December 31, 2026. 21 decks, 600 games per matchup, about 30 minutes on two cores after a 7-minute refit. Every script that plays many games uses all processor cores.

**Every published number is an estimated match win rate**, not a raw share of games. See "From games to matches".

## Commands

| Command | What it does |
| --- | --- |
| `node sim/golden.js` | Checks that 478 fixed games still play out exactly as saved. Run it after every change to the engine. `--time` adds milliseconds per game; `--write` saves new fingerprints after a change that is meant to alter games |
| `node sim/run.js` | Every recommended deck against the field |
| `node sim/run.js Sidious` | Only decks with "Sidious" in the name |
| `node sim/run.js --write` | Same, and updates the win rates on the site and `results.json` |
| `node sim/compare.js "Deck name" "LAW_037-3,LAW_097+3"` | Tests card swaps in one deck |
| `node sim/trace.js "Tarkin, green" Wicket 7` | Prints one game move by move (deck, opponent key, seed) |
| `node sim/fit.js --write` | Refits `scale.json` after the simulator or `games.json` changes. Run it before `run.js --write`. Add a number for fewer games per pairing. Its "Fitted, on decks it never saw" line is the accuracy score to beat |
| `node sim/real.js` | Lists simulated games beside real games, pairing by pairing, and how far off each deck is |
| `node sim/arena.js 8 '{}' '{"k":0}'` | Two players against each other: 8 games per pairing, today's player and the old one |
| `node sim/engine.js` | Lists opponent cards whose effects aren't modeled |

## Files

| File | Contents |
| --- | --- |
| `engine.js` | Rules, card effects and the player logic |
| `text.js` | Reads the rules text of every card without hand-written effects and turns it into effects |
| `more.js` | About 380 cards finished by hand where the reader needs help |
| `arena.js` | Plays two versions of the player against each other |
| `pool.js` | Shares a list of games between all processor cores. `run.js`, `fit.js`, `real.js` and `compare.js` play through it; `CORES=2` limits it |
| `golden.js`, `golden.json` | The fixed games and their fingerprints: every pairing of the opponents, every recommended deck against three of them, and 40 random decks of Premier cards |
| `worker.js` | Runs the same engine in the browser for the site's Simulate button |
| `cards.js` | Loads card data and the recommended decks (`PRE`) from `../index.html` |
| `opponents.js` | Tournament lists for Wicket, Mace Windu, Lando, Maul, Talzin and Vader (JTL) |
| `field.json` | The eleven opponents, their share of the tournament field and, where known, their real win rate |
| `games.json`, `real.js` | Real game and match records between the eleven opponents, from SWU Meta Stats, November 27 to December 30, 2026, and a comparison with the simulator |
| `real.json` | Older match records for 15 decks, kept for the guide |
| `scale.json`, `fit.js` | The conversion from games to matches, and the script that fits and tests it |
| `results.json` | Output of the last `--write` run |
| `lists.json` | 28 real tournament lists with sideboards for the eleven opponents, grouped by build. Not used by the engine: playing them, with or without sideboards, did not predict real results better, and that held when tested again on game records |
| `referee/` | Replays simulated games in Karabast and reports where the two disagree. See `referee/README.md` |

## How cards get their effects

Every Premier-legal card has effects, and no sentence is skipped.

1. **By hand in `engine.js`:** 243 cards, mostly from the first tournament decks. A card counts as hand-written when its id appears anywhere in that file, and then the other files leave it alone.
2. **From the text:** `text.js` reads the rest. `compile(card)` splits the text into abilities, then sentences, and matches each against the patterns in `EFF`.
3. **Finished in `more.js`:** about 380 cards whose text the reader can't handle alone. Each entry replaces or completes what was read; the format is at the top of the file.

`DEF[id].miss` lists any sentence that was skipped, and the site shows those cards under "only partly understands". It is empty for every Premier card today, so a card listed there is new. Older cards, for Twin Suns, are read from their text only.

`FIX` in `text.js` rewords a card into something the reader handles. Try that first, then `more.js`.

"Modeled" doesn't mean perfect: choices the opponent makes, named cards and rare timing are simplified.

How the two connect, in `engine.js`: `def()` stores the result as `T` on the card. `emit()` runs triggered abilities, `stats()` keeps always-on bonuses current, `uacts()` lists action abilities, and `srcs()` adds the leader before he deploys, the base and base upgrades. All of it is skipped when neither deck needs it (`g.tx`). Optional effects ("you may") are tried on a copy of the game first and used only when they help.

Checks after changing either file: run `node sim/golden.js`, play random decks of legal cards and look for crashes, and run a linter for undefined names. A change that only makes the engine faster must leave all 478 golden games matching. A rules or player change will alter some: look at which, then save them with `--write` in the same commit.

## How it plays

- Setup, mulligan, resources, initiative, alternating actions, combat, regroup and leader deployment follow the normal rules. Each deck goes first in half its games.
- Both sides use the same logic. Score the board after every legal action, then look ahead with the best few: play on through the opponent's reply and this side's follow-up, twice over, and keep the action that ends best. The opponent's hidden cards are dealt again first, so the player never peeks.
- `LOOK` in `engine.js` sets this: `k` actions checked, `m` how close to the best they must score, `d` reply and follow-up pairs, `b` how much the outcome counts against the score now. `LOOK='{"k":0}' node ...` turns it off and gives the old, faster player.
- The score weighs base HP, each unit's power, HP and keywords, cards in hand and resources (`uval`, `side`, `score`, weights in `W`).
- Random seeds are fixed, so the same code gives the same numbers.
- Speed: about 21 ms a game with the look-ahead and 2.4 ms without, on one core. The rules fixes of December 30 and 31 cost about a sixth of the speed gained before them: units now leave mid-attack and damage to several units waits for all of it to land. Each position the look-ahead tries (copy the game, play an action, score it) takes under 2 microseconds, so little is left to gain there; the remaining cost is how many positions it tries. Checking three actions instead of five (`k`) is about 30% faster and won 47.9% of 1,452 games against five, give or take 2.6, which is too close to call. Staying within 4 points of the best action instead of 8 (`m`) won 44.4% and is worse.

## From games to matches

`est()` in `engine.js` turns a share of simulated games into an estimated share of real best-of-three matches: first best of three, then a shrink (`slope`), then a small correction for each known deck (`deck`), all from `scale.json`.

`fit.js` fits those to 55 real pairings (1,161 matches, from `games.json`) and tests them on decks left out of the fit. December 30, 2026, 800 games per pairing:

| Method | Log loss, lower is better | Average miss |
| --- | --- | --- |
| Raw simulated games, as matches | 0.757 | 16.8 points |
| Saying 50% every time | 0.693 | 13.4 |
| Fitted, on decks it never saw | 0.690 | 11.4 |
| Sample size alone, the best possible | | about 8 |

Earlier numbers were fitted to an older, smaller set of match records, so they don't compare directly: 0.693 and 12.4 after the first rules fixes, 0.692 and 12.3 before them. Those fixes made the rules right but the prediction no better, because units surviving under bonuses such as Victor Leader's makes Vader (JTL) stronger, and he was already the deck the simulator overrates most.

- **Raw games are worse than a coin flip as a prediction.** They pick useful directions but are far too extreme. The slope of about 0.25 means a 10-point edge in games is worth 3 or 4 points in matches.
- The fitted version beats a coin flip by about 2 points on a deck it has never seen. Treat an estimate as a lean, not a forecast.
- Raw games are still the sharper tool for comparing two versions of one deck, because both face the same shuffles.

### What helped

Two players can be compared directly with `node sim/arena.js 8 '{A options}' '{B options}'`: same decks, same shuffles, sides swapped.

- **Not resourcing what a slow deck needs** (`keepTop` in `W`, 3): the card too dear to play soon used to be the first to become a resource, so control decks resourced their sweepers and finishers. Now it is kept unless a second copy is in hand. It wins 53.6% of 1,452 games against the player without it, and it is the first change to the player that also predicts better: against 2,555 real games, the miss on a deck left out of the fit fell from 9.4 to 8.8 points (a coin flip misses by 10.0, and about 5.4 is the best the sample allows). Lando went from 18 points too low in raw games to 10. Values of 1.5 and 6 predicted worse than 3.
- **Looking ahead:** wins 70% of 484 games against the player that looks one action ahead. Two reply and follow-up pairs beat one about 56% of the time. Going deeper, checking more actions or dealing the hidden cards several times added nothing measurable.

### What was tried and didn't help

- Playing every option out to the end of the game many times: Lando still won far too rarely, so his gap isn't caused by weak play.
- Giving each deck its own trained priorities: they win more against the current player but match real results worse.
- Changing how much the player values its hand, racing, holding a sentinel back, initiative, resources, Plot cards or readied units, how many resources it takes, or when it mulligans: no change that held up on fresh games. Stopping one resource earlier, or caring less about initiative, is clearly worse.
- Searching for card pairs that win more together than apart: over 4,400 games per deck, pairs found in one half of the games didn't hold in the other half. The look-ahead already plays the combos it can see within a round.

Lando is still about 10 points too low in raw games and Vader (JTL) about 21 too high. Real players win about 66% of games with Lando or Hemlock red against Vader, and the simulator gives them 17 to 30%. All 40 cards in Lando's lists check out against Karabast, and real lists and sideboards don't close the gap. The miss is one-sided: Vader is 14 to 52 points too high in games against the decks that fight on the ground (Mace, Wicket, Maul, Lando, Hemlock red) and within 10 against the rest. Against an opponent who only passes he wins in round 5, and Hemlock red's whole deck delays that to round 6.8, a round before its 8-cost sweepers. Nothing tried on Hemlock's side helps (120 games each, real lists, 22% as played): scripted plans that use the leader every round, play removal first or sweep at three enemies win 7 to 15%, and no change to his priorities gets past 22%. Vader's speed is legal: 15 of his games against those five decks, replayed in Karabast, agreed on 501 of 526 actions, and the rest were choices the referee couldn't reproduce. Aiming removal at Victor Leader instead of the biggest unit changes nothing either. What does matter is the sideboard, which the simulator doesn't play and real game records include from game two on. Two Hyperspace Disasters from Hemlock red's real sideboard lift him from 22% to 44% against Vader, and Lando's take him from 34% to 44%. Across all 55 pairings, real lists with sideboards by rule (space sweepers against space decks, and so on) cut Vader's excess from 22 points to 16 and score a better log loss on unseen decks than one list each (0.6902 against 0.6928) but not a smaller miss (9.0 against 8.8), so they are not adopted. Choosing each swap by playing it (150 games per sideboard card, top lists only) did worse than the rules: a miss of 9.4 against 8.9, because 150 games mostly measure luck. Even sideboarded, the simulator gives Vader 63% against Hemlock red where real players give him 34%.

No Glory, Only Results was found wrong on the way and is fixed, with nine more cards from a side-by-side reading of Karabast's code; `referee/README.md` lists them and what is still open.

## Checked against Karabast

`referee/` replays simulated games inside Karabast, the open-source rules engine, and compares the board after every action. On December 31, 2026, over two games of every ordered pairing of the thirteen decks (312 games), the two agreed on 12,507 of 12,509 actions, and 310 games agreed from start to finish. The group's four decks, played twice against each of the thirteen and each other (128 games), agreed on 4,770 of 4,772. What it found and what it can't check yet are in [referee/README.md](referee/README.md). All 40 cards in the three most played Lando lists were also checked one by one against their text and behave as printed.

## How far to trust it

- Use it to compare versions of one deck. Don't read a result as a real win rate.
- Ignore gaps under about 2 points, in one matchup or overall.
- It plans about two exchanges ahead, so it still plays slow build-up plans badly: upgrades on one unit, and Tarkin's fortress base. Those decks are in `ROUGH` in `index.html` and marked as rough on the site.
- Sideboards aren't used, since every game is a game one.

## Simplified or left out

- Galen Erso always names the opponent's card with the most copies and impact.
- Units with Support lend only their Overwhelm, Raid and Saboteur to the unit that attacks. Nightbrother's returned unit and Gallius Rax's bonus are modeled.
- "Disclose" effects check the hand for the needed icons, and are always used when possible.
- One Plot card at most is played when a leader deploys.
- Leaders without hand-written effects are read from their text, on both sides.
- Pilots give their real bonus as upgrades (`up` in the card data).
- Each side's resources are real cards (`rs`), so effects that play or return a resource pick from them. A side doesn't know which cards the other has resourced.
- When the opponent chooses, they take the option that is better for them right now. A named card is the one their deck has most of.
- Talzin loses too often in raw games, like Lando. The fit corrects for part of it.
- Doctor Pershing's Support lends his card draw. T-6 Shuttle's action always attacks with the unit it boosts.
- Lando's credit action names the aspect his deck has most of. The First Legion's "name a Trait" does nothing.
- Most effects pick the target worth the most; the player logic doesn't weigh other targets.

## Adding or changing a deck

1. Edit `PRE` in `../index.html`, add a one-line description to `NOTE`, and set the time in `CHANGED`.
2. Run the deck and look at `DEF[id].miss` for each new card. If a sentence that matters was skipped, reword the card in `FIX` in `text.js`, or add it to `more.js`. Cards already written in `engine.js` use `PLAY` (when played), `ATK` (on attack), `DIE` (when defeated), `EVT` (events), `UPG` (upgrades for enemies), `ATT` and `attach` (upgrades for your units), `FT` and `fortify` (base upgrades). Keywords are read from the card text. Writing a card by hand replaces everything read from its text, so cover the whole card.
3. New leaders need their action in `acts` and `apply`, and any attack effect in `ATK`.
4. Run `node sim/trace.js` on it to check the plays look sensible, then `node sim/fit.js --write` and `node sim/run.js --write`.
5. If a tournament deck in the field changed, update `PRE` or `opponents.js`, and the shares in `field.json`.
6. Update this page's date, trust table and left-out list if they changed.

Sources: field shares and lists from [TCG Contender](https://tcgcontender.com/swu/meta), real win rates from [SWU Meta Stats](https://swumetastats.com/meta/tierlist), December 24–28, 2026.
