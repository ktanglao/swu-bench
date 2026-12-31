# Referee: checking the simulator against Karabast

[Karabast](https://github.com/SWU-Karabast/forceteki) is the open-source rules engine people play Star Wars: Unlimited on. It implements every card and has a test for each. The referee replays simulated games inside it and reports every action where the two engines disagree.

Last run: December 30, 2026, on 156 games, one for every ordered pairing of the thirteen decks in `DECKS`: 6,366 of 6,398 actions agree (99.5%), 17 differ and 15 could not be run. 140 of the 156 games agree from the first action to the last. Earlier the same day, before the work described under "Run over every pairing", it was 6,175 of 6,395 (96.6%) with 44 games agreeing throughout. What is left is listed under "What it can't check yet".

## How it works

1. `engine.js` plays a game. For every action the referee keeps the board before it and the board after it.
2. For each round, it builds the board at the start of the round in Karabast's test harness, then repeats the round's actions there one at a time. Replaying the round matters: cards such as Vader's leader ("if you attacked with a Vehicle this phase") or Hello There depend on what already happened.
3. Karabast asks for choices the simulator makes by itself (targets, optional triggers, the order of triggers, Plot cards). The referee tries the possible answers, up to 400 attempts (`TRIES`), and the action passes when any of them gives the simulator's board. It tries the likeliest first: cards and bases the simulator's action changed, then buttons that say yes (Done, Trigger, Reveal), then other buttons, then the remaining cards. Where the simulator's action already fixes a choice (the attack target, deploying as a pilot, the unit an upgrade goes on), it takes that one. Damage to split is split the way the simulator's result shows it went, in three orders (surviving units, defeated units and bases first in turn), and healing to share out goes where damage came off.
4. Boards are compared on base damage, hand, discard pile, deck size, resources, credits, and every unit's power, remaining HP, exhaustion, upgrades, captives and whether it has lost its keywords. When Karabast ends the game, the action passes if the simulator ended it for the same player: Karabast stops there, while the simulator finishes what was under way.
5. After an action that doesn't match, the rest of that round starts again from the simulator's next board, marked `partial` in the output, because history before that point is lost.

## Running it

Karabast needs the Node version in its `.tool-versions` (26 in December 2026). The simulator itself runs on any recent Node.

```bash
git clone https://github.com/SWU-Karabast/forceteki && cd forceteki
npm install --ignore-scripts && NODE_ENV=test node scripts/build-test.js   # about a minute
KARABAST=$PWD ../swu-bench/sim/referee/run.sh "Lando:Vader,HemRed:Vader" 3
```

Deck names are the keys of `DECKS` in `engine.js`. A game takes about nine seconds; all 156 pairings take about 20 minutes as two runs side by side, each with half of the pairings and its own output file. `DEBUG="|6|play Ninth Sister"` prints every attempt for the actions whose game, round and name contain that text, when jasmine is run directly as `run.sh` does. Results go to `/tmp/referee.json`, one entry per action: `result` is `match`, `mismatch` (with the differing fields) or `error` (the referee couldn't take the action).

Karabast is about 130 times slower per action than the simulator (2.5 ms against 19 microseconds), so it can check games but can't replace the engine for full runs.

## What it found

Fixed in the simulator on December 30, 2026:

- **Always-on bonuses didn't keep units alive.** `stats()` cleared every such bonus and gave it back only to units that were alive without it, so a TIE Fighter at 2/2 under Victor Leader died to 1 damage, and a Clone Combat Squadron died once its damage reached its printed HP. Bonuses are now worked out first and swapped in afterwards.
- **Stolen AT-Hauler:** when defeated, the opponent got it into play at once. It now goes to its owner's discard pile, and the opponent may spend an action to play it from there for free that phase.
- **Condemn, Craving Power, Shadow of Stygeon Prime, Frozen in Carbonite:** the effect was applied but the card went to the discard pile. They now stay attached (`hang()`), count as upgrades, can be removed, and go to their owner's discard pile.
- **Mastery:** paying for it could leave credits below zero with one resource too many ready.

- **Returning a unit to hand or deck** (I've Got A Bad Feeling, The Axe Forgets, New Tactics, Qui-Gon Jinn) left its upgrades nowhere. They now go to the discard pile, and the unit goes to its owner.
- **Shadow of Stygeon Prime** exhausted the unit it was played on. It only stops the unit readying.
- **Snub Fighter Squadron** skipped its 1 damage when the enemy had no space unit. It must deal it, so it now picks the friendly space unit it hurts least.

## Run over every pairing

On December 30, 2026 the referee was run on all 156 pairings and each group of differences was traced to its cause. Fixed in the simulator:

- **Units defeated during an attack** stayed until the attack was over, so a When Defeated ability worked after combat damage instead of before it. They now leave, and those abilities work, before combat damage.
- **A unit that changes sides** took its upgrades to the wrong discard pile when it was defeated (No Glory, Only Results on a unit with Craving Power).
- **Darth Sidious, There Is No Mercy** counted damage aimed at a unit, not damage it took: 4 damage to a unit with 3 HP left set him off.
- **Raid on a unit below 0 power:** Fennec Shand at 0 power with a Weakness token and Raid 2 hit for 2. She hits for 1.
- **Condemn** left Restore lent by Mace Windu's action in place. It removes it with every other ability.
- **Single Reactor Ignition** let When Defeated abilities work before the base took its damage, so Imperial Door Technician healed nothing.
- **Indirect damage** could be put on a unit that was already defeated, where it vanished.
- **Tokens** had no aspects or traits. They have the ones printed on them, so Lawbringer reaches a Mandalorian token.
- **Lando Calrissian, Trust Me** defeated the friendly unit. An enemy unit now captures it, and it comes back when that unit leaves play.
- **Annihilator** left out discarding every card with the defeated unit's name from that player's hand and deck.
- **A rescued unit** with Shielded came back with a Shield token.
- **Lando Calrissian, Full Sabacc** got his Credit on a roll against the average. He now names the aspect his deck has most of, and the real top card decides.
- **Damage that isn't optional** was skipped when it had no enemy to hit. For cards read from their text, "deal N damage to a unit" without "you may" or "up to" now lands on the friendly unit it hurts least when there is nothing else.
- **Darth Maul, Sith Revealed** could put both points of damage on one unit, or skip the second. The second now goes to a different unit, friendly if need be.
- **Lost and Forgotten** healed nothing when the unit it defeated was General Grievous, whose "bases can't be healed" was still counted. The unit now leaves before the heal.

Fixed in the referee, which had been reporting these as differences: a Trait to name (The First Legion); choices several prompts deep (IG-2000, Ninth Sister, Plot cards, Cunning Ploy); upgrades that belong to the other player; upgrades on a base; captives; a unit moved to the ground (Blue Leader); a damaged vehicle that only survives through its leader pilot's HP; two bases with the same name; the same token on two units; healing to share out (Barriss Offee); and random numbers used up by the referee's own look at each action, which made Lando's Credit come out differently.

## Reading the code side by side

The referee only sees cards that come up in the games it replays, and only what the simulator chose to do with them. On December 30, 2026, every card in the eleven opponents' lists and sideboards (295 cards) was also read against Karabast's class for it, and the site's card data was compared with Karabast's card database. The three reports are in `audit/`. Card data: no card in use differs in cost, power, HP, arena, type or aspects. Behaviour: 53 cards differ, most of them slightly.

Fixed from that reading:

- **No Glory, Only Results** defeated the unit without taking control first, so a When Defeated ability worked for the wrong player.
- **Yoda, A Disturbing Puzzle:** the chosen unit still dealt combat damage to a base.
- **HK-47** dealt nothing for enemy units defeated in the same sweep that defeated it.
- **Indirect damage** skipped everything that watches for damage (Logray, Gungi, text-read "is dealt damage" abilities).
- **Outer Rim Constable** could only remove tokens. It now defeats upgrade cards, and removes an enemy's Condemn or Shadow of Stygeon Prime from a friendly unit.
- **Cunning Ploy** skipped looking at the hand and discarding from it.
- **Galen Erso, Destroying His Creation** was never handed to the opponent, so his controller's own enemy gained Raid 1 and Saboteur.
- **New Tactics and Qui-Gon Jinn** always sent the unit to the bottom of the deck. Its owner chooses, and takes the top.
- **Kelnacca** paid 3 resources with no enemy unit to hit.
- **Direct Hit** couldn't target a TIE Fighter or X-Wing token.

Still open, in rough order of effect: Condemn can't go on a leader unit and doesn't switch off always-on bonuses; Blue Leader always pays to move and still counts as a space unit afterwards; Darth Maul's Lightsaber has a clause left out; Emerie Karr can't hit a friendly unit; Liberty returns no upgrade cards; Jod Na Nawood, Queen Amidala, Shin Hati's Fiend Fighter and Reforge, which only the real lists play. The reports list the rest.

## What it can't check yet

The 19 actions that still differ, in 16 games. The first two groups were traced; the causes given for the others are the likeliest reading of the differences and have not all been confirmed:

- **Boba Fett deployed as a pilot** (3) with a Plot card played at the same moment, and **Darth Vader, Any Methods Necessary** (2): too many choices in a row for 400 attempts.
- **Karabast's test setup stops** on some boards (4): a unit kept alive only by another card's bonus is defeated while the board is still being built, and Stolen AT-Hauler waiting in a discard pile can't be set up as playable.
- **Two units with the same name** (3): the referee can't tell which Mandalorian or Black Sun Patroller an earlier choice landed on, so a later action looks different.
- **Effects for the phase that leave no mark on the board** (2): which unit Yoda, A Disturbing Puzzle chose, and one Doctor Hemlock attack with several such effects in force.
- **Deck order after a search** (3): Karabast puts the rest of a searched deck back in random order, so the next card discarded from it can differ (Ninth Sister, Sabine Wren).
- **Nightbrother and Bo-Katan Kryze** (2): not traced yet.

Also not checked: random results such as a card discarded at random, and whether the simulator chooses well. A match only means its result was a legal one.
