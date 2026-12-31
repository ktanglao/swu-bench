# Referee: checking the simulator against Karabast

[Karabast](https://github.com/SWU-Karabast/forceteki) is the open-source rules engine people play Star Wars: Unlimited on. It implements every card and has a test for each. The referee replays simulated games inside it and reports every action where the two engines disagree.

Last run: December 30, 2026, on 156 games, one for every ordered pairing of the thirteen decks in `DECKS`: 6,128 of 6,355 actions agree (96.4%), 138 differ and 89 could not be run. That run came just before the ten fixes from the code reading below were merged in, so those are not counted in it. Most of what still differs is on the list under "What it can't check yet". The largest groups are IG-2000 and Ninth Sister (several targets at once), The First Legion's attack (a choice the referee can't answer), Boba Fett deployed as a pilot (the opponent assigns the damage), and Cunning Ploy and Nightfall (the board is compared before the attack they grant has ended).

## How it works

1. `engine.js` plays a game. For every action the referee keeps the board before it and the board after it.
2. For each round, it builds the board at the start of the round in Karabast's test harness, then repeats the round's actions there one at a time. Replaying the round matters: cards such as Vader's leader ("if you attacked with a Vehicle this phase") or Hello There depend on what already happened.
3. Karabast asks for choices the simulator makes by itself (targets, optional triggers, the order of triggers, Plot cards). The referee tries the possible answers, up to 140 attempts, and the action passes when any of them gives the simulator's board. Where the simulator's action already fixes a choice (the attack target, deploying as a pilot, the unit an upgrade goes on), it takes that one. When damage has to be split, it splits it the way the simulator's result shows it went.
4. Boards are compared on base damage, hand, discard pile, deck size, resources, credits, and every unit's power, remaining HP, exhaustion and upgrades.
5. After an action that doesn't match, the rest of that round starts again from the simulator's next board, marked `partial` in the output, because history before that point is lost.

## Running it

Karabast needs the Node version in its `.tool-versions` (26 in December 2026). The simulator itself runs on any recent Node.

```bash
git clone https://github.com/SWU-Karabast/forceteki && cd forceteki
npm install --ignore-scripts && NODE_ENV=test node scripts/build-test.js   # about a minute
KARABAST=$PWD ../swu-bench/sim/referee/run.sh "Lando:Vader,HemRed:Vader" 3
```

Deck names are the keys of `DECKS` in `engine.js`. A game takes about nine seconds; all 156 pairings take about 17 minutes as two runs side by side, each with half of the pairings and its own output file. Results go to `/tmp/referee.json`, one entry per action: `result` is `match`, `mismatch` (with the differing fields) or `error` (the referee couldn't take the action).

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
- **Damage that isn't optional** was skipped when it had no enemy to hit. For cards read from their text, "deal N damage to a unit" without "you may" or "up to" now lands on the friendly unit it hurts least when there is nothing else.
- **Darth Maul, Sith Revealed** could put both points of damage on one unit, or skip the second. The second now goes to a different unit, friendly if need be.
- **Lost and Forgotten** healed nothing when the unit it defeated was General Grievous, whose "bases can't be healed" was still counted. The unit now leaves before the heal.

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

Still open, in rough order of effect: Condemn can't go on a leader unit and doesn't switch off always-on bonuses; Blue Leader always pays to move and still counts as a space unit afterwards; Darth Maul's Lightsaber, Lando Calrissian (Trust Me) and Annihilator each have a clause left out; Emerie Karr can't hit a friendly unit; Liberty returns no upgrade cards; tokens carry no traits; Jod Na Nawood, Queen Amidala, Shin Hati's Fiend Fighter and Reforge, which only the real lists play. The reports list the rest.

## What it can't check yet

- Choices of several cards at once (Pre Vizsla, IG-2000) and choices the opponent makes (Syril Karn). These show up as mismatches.
- An upgrade played on an enemy unit is set up in Karabast as that unit's controller's card, so it lands in the wrong discard pile there.
- States the simulator keeps as flags rather than cards (the upgrades above), which Karabast can't be set up with. Upgrades on a base are set up: Verdant Fortress and the others the simulator counts in `fort` and `F`.
- An attack granted by an event (Cunning Ploy, Nightfall) is sometimes still open in Karabast when the boards are compared, so the attacker shows its bonus there.
- Random results: a card discarded at random, or a shuffle.
- Whether the simulator chooses well. A match only means its result was a legal one.
