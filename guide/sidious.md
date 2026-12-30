# Playing Kyle's Sidious deck

The site shows a shorter, illustrated version from `strategy.js`. When a number or a piece of advice changes here, change it there too.

How the deck wins and loses, what to practice, and a log of real games. The list and combos are in [decks.md](decks.md).

The numbers come from 4,400 simulated games on December 30, 2026, with that afternoon's simulator: 400 against each of the eleven tournament decks. They are single games, not matches, and the simulated player isn't an expert. They show what goes along with winning, not always what causes it.

## Round by round

1. **Rounds 1 and 2: play a unit in both.** The deck won 47% when it did, 38% when it missed round 1, 29% when it missed round 2 and 24% when it missed both. Mulligan a hand with nothing to play before round 3.
2. **Round 3: don't fall behind on units.** With more units than the opponent at the start of round 3 it won 57%, with the same number 49%, with fewer 35%. Use Open Fire or Haymaker to catch up.
3. **Round 4: Overgrowth, then deploy Sidious.** At 5 resources, Overgrowth adds the 6th, and deploying is free, so he can come down a round early. Games with a round 4 deploy were won 47% of the time, against 39% for round 5.
4. **Round 5 on: finish.** With more units at the start of round 5 it won 63%, with fewer 37%. Play a large unit each round and keep hitting the base.

## Habits to practice

- **Ask "can I hit the base?" first.** When more than three quarters of attacks went at the base, it won 54%. Under half, it lost most games. Part of that is simply that winning decks get to attack the base, but trade only when it saves more damage than it costs.
- **Kill with events, attack with units.** Haymaker, Open Fire, Breach and Overgrowth clear the way so units can keep hitting the base.
- **Look for hits of 4 or more.** Each one gives Sidious 1 extra damage. Before he deploys it works once a round, so save it for the hit that finishes a unit.
- **Go first if you can.** It barely matters: 43% against 42%.
- **Don't let games drag.** It won about 45% of games that ended in rounds 6 and 7, and 41% of longer ones.

## By opponent

| Opponent | Simulated games won | Estimated match wins |
| --- | --- | --- |
| Lando | 59% | 49% |
| Wicket | 56% | 52% |
| Bossk | 55% | 49% |
| Talzin | 48% | 48% |
| Vader (JTL) | 47% | 57% |
| Maul | 45% | 49% |
| Sidious | 40% | 52% |
| Mace Windu | 36% | 46% |
| Hemlock with red | 32% | 38% |
| Boba Fett | 25% | 35% |
| Hemlock on Data Vault | 23% | 39% |

In two traced losses to Hemlock with red, the same thing happened: Hemlock and his large units kept hitting the base from round 5, while this deck spent its turns on new units or on fighting other ones. Keep removal for his big units, and count the damage race every round from round 5.

## Learning from real games

Real games teach things the simulator can't, such as how people play around you. After each game, add a row. One line is enough.

| Date | Opponent and base | First? | Won? | Units in rounds 1 and 2 | Sidious deployed | Turning point | Would do differently |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | |

**When reviewing the log**

1. Wait for about 10 games before changing the deck. Two or three losses say little.
2. Count which of the four rounds above went wrong most often, and practice that one.
3. If one card sits in hand in several losses, test a swap with `node sim/compare.js`.
4. If a matchup keeps going wrong, update the sideboard table in `decks.md`.

**Karabast:** its [terms](https://karabast.net/Terms) (December 8, 2026) don't allow bots or AI agents to join queues or lobbies, spectate or play, and don't allow collecting games by spectating. A person plays, then writes the row. Automated games belong in our own simulator, or in a private copy of Karabast's open-source engine, which its terms allow.
