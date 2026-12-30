# Referee: checking the simulator against Karabast

[Karabast](https://github.com/SWU-Karabast/forceteki) is the open-source rules engine people play Star Wars: Unlimited on. It implements every card and has a test for each. The referee replays simulated games inside it and reports every action where the two engines disagree.

Last run: December 30, 2026, on 21 games (7 pairings, 3 games each): 781 of 849 actions agree, 30 differ and 38 could not be run.

## How it works

1. `engine.js` plays a game. For every action the referee keeps the board before it and the board after it.
2. For each round, it builds the board at the start of the round in Karabast's test harness, then repeats the round's actions there one at a time. Replaying the round matters: cards such as Vader's leader ("if you attacked with a Vehicle this phase") or Hello There depend on what already happened.
3. Karabast asks for choices the simulator makes by itself (targets, optional triggers, the order of triggers, Plot cards). The referee tries the possible answers, up to 140 attempts, and the action passes when any of them gives the simulator's board.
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

Still different, and small:

- **Snub Fighter Squadron** must deal its 1 damage to a space unit even when only its own side has one. The simulator skips it then.
- Splitting damage and choosing several cards are answered by rule in the simulator, and the referee can't yet tell a wrong answer from a different legal one.

## What it can't check yet

- Prompts that split damage between targets (indirect damage, Ninth Sister) and choices of several cards at once (Pre Vizsla). These show up as mismatches.
- States the simulator keeps as flags rather than cards (the upgrades above), which Karabast can't be set up with.
- Random results: a card discarded at random, or a shuffle.
- Whether the simulator chooses well. A match only means its result was a legal one.
