# Referee: checking the simulator against Karabast

[Karabast](https://github.com/SWU-Karabast/forceteki) is the open-source rules engine people play Star Wars: Unlimited on. It implements every card and has a test for each. The referee replays simulated games inside it and reports every action where the two engines disagree.

Last run: December 30, 2026, on 21 games (7 pairings, 3 games each): 807 of 841 actions agree, 16 differ and 18 could not be run.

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

Deck names are the keys of `DECKS` in `engine.js`. Three games of seven pairings take about five minutes. Results go to `/tmp/referee.json`, one entry per action: `result` is `match`, `mismatch` (with the differing fields) or `error` (the referee couldn't take the action).

Karabast is about 130 times slower per action than the simulator (2.5 ms against 19 microseconds), so it can check games but can't replace the engine for full runs.

## What it found

Fixed in the simulator on December 30, 2026:

- **Always-on bonuses didn't keep units alive.** `stats()` cleared every such bonus and gave it back only to units that were alive without it, so a TIE Fighter at 2/2 under Victor Leader died to 1 damage, and a Clone Combat Squadron died once its damage reached its printed HP. Bonuses are now worked out first and swapped in afterwards.
- **Stolen AT-Hauler:** when defeated, the opponent got it into play at once. It now goes to its owner's discard pile, and the opponent may spend an action to play it from there for free that phase.
- **Condemn, Craving Power, Shadow of Stygeon Prime, Frozen in Carbonite:** the effect was applied but the card went to the discard pile. They now stay attached (`hang()`), count as upgrades, can be removed, and go to their owner's discard pile.
- **Mastery:** paying for it could leave credits below zero with one resource too many ready.

Found later the same day and waiting in `pending.patch` (`git apply sim/referee/pending.patch`), because they move win rates a little and every published number has to be rerun with them:

- **Returning a unit to hand or deck** (I've Got A Bad Feeling, The Axe Forgets, New Tactics, Qui-Gon Jinn) left its upgrades nowhere. They now go to the discard pile, and the unit goes to its owner.
- **Shadow of Stygeon Prime** exhausted the unit it was played on. It only stops the unit readying.
- **Snub Fighter Squadron** skipped its 1 damage when the enemy had no space unit. It must deal it, so it now picks the friendly space unit it hurts least.
- The patch also adds `keepTop`, a weight that is off by default: when on, a card too dear to play soon is not the first to become a resource unless a second copy is in hand. At 3 it wins 53.6% of 1,452 games against the current player. With the most played real Lando list, never resourcing a sweeper raised its win rate against Vader from 33% to 48% in 150 games; real players win about 66% of those games.

## What it can't check yet

- Choices of several cards at once (Pre Vizsla, IG-2000) and choices the opponent makes (Syril Karn). These show up as mismatches.
- An upgrade played on an enemy unit is set up in Karabast as that unit's controller's card, so it lands in the wrong discard pile there.
- States the simulator keeps as flags rather than cards (the upgrades above), which Karabast can't be set up with.
- Random results: a card discarded at random, or a shuffle.
- Whether the simulator chooses well. A match only means its result was a legal one.
