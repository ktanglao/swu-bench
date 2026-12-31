# Referee: checking the simulator against Karabast

[Karabast](https://github.com/SWU-Karabast/forceteki) is the open-source rules engine people play Star Wars: Unlimited on. It implements every card and has a test for each. The referee replays simulated games inside it and reports every action where the two engines disagree.

Last run: December 31, 2026, on 312 games, two for every ordered pairing of the thirteen decks in `DECKS` with a different seed and first player: 12,507 of 12,509 actions agree, and 310 games agree from the first action to the last. The two actions that differ are under "What it can't check yet". The day before, on the first game of each pairing only, it was 6,175 of 6,395 (96.6%) with 44 of 156 games agreeing throughout; the work in between is under "Run over every pairing". The group's four decks in `inbox.json` were then played twice against each of the thirteen and against each other (128 games): 4,770 of 4,772 actions agree and 126 games agree throughout.

## How it works

1. `engine.js` plays a game. For every action the referee keeps the board before it and the board after it.
2. For each round, it builds the board at the start of the round in Karabast's test harness, then repeats the round's actions there one at a time. Replaying the round matters: cards such as Vader's leader ("if you attacked with a Vehicle this phase") or Hello There depend on what already happened.
3. Karabast asks for choices the simulator makes by itself (targets, optional triggers, the order of triggers, Plot cards). The referee tries the possible answers, up to 400 attempts (`TRIES`) and then, if answers were left untried, 1,500 (`DEEP`). The action passes when any of them gives the simulator's board. It tries the likeliest first: a unit or base that still differs from the simulator's result (it should be gone, or carry more damage or fewer Shields), then cards the action moved, then buttons that say yes (Done, Trigger, Reveal), then other buttons, then the remaining cards. The same prompt reached with the same cards picked on the same board is explored once, whatever order they were clicked in. Where the simulator's action already fixes a choice (the attack target, deploying as a pilot, the unit an upgrade goes on), it takes that one, telling two units of one name apart by damage, exhaustion and upgrades. Damage to split is split the way the simulator's result shows it went, in five orders, and healing to share out goes where damage came off.
4. Boards are compared on base damage, hand, discard pile, deck size, resources, credits, and every unit's power, remaining HP, exhaustion, upgrades, captives and whether it has lost its keywords. When Karabast ends the game, the action passes if the simulator ended it for the same player: Karabast stops there, while the simulator finishes what was under way.
5. Some choices leave no mark on the board until later: which unit Yoda protected, which of two like units was picked. When an action differs, the latest earlier actions of the round that had a choice are answered another way that still gave the simulator's board, and the action is tried again.
6. Karabast shuffles with its own dice, so after each action that agreed its decks are put in the simulator's order.
5. After an action that doesn't match, the rest of that round starts again from the simulator's next board, marked `partial` in the output, because history before that point is lost.

## Running it

Karabast needs the Node version in its `.tool-versions` (26 in December 2026). The simulator itself runs on any recent Node.

```bash
git clone https://github.com/SWU-Karabast/forceteki && cd forceteki
npm install --ignore-scripts && NODE_ENV=test node scripts/build-test.js   # about a minute
KARABAST=$PWD ../swu-bench/sim/referee/run.sh "Lando:Vader,HemRed:Vader" 3
```

A deck is a key of `DECKS` in `engine.js`, the `id` of a deck in `inbox.json` (`kyle-sidious-9:Vader`), or the start of a recommended deck's name with underscores for spaces (`Tarkin’s_fortress:Mace`). A game takes about nine seconds. Memory grows with every attempt, so run all 156 pairings in batches of about 13, two batches side by side, each with its own output file: two games of each pairing take about 35 minutes that way. `DEBUG="#1|6|play Ninth Sister"` prints every attempt for the actions whose game, round and name contain that text, when jasmine is run directly as `run.sh` does.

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
- **Damage to several units at once** (Supreme Leader Snoke, K-2SO, War Juggernaut, Topple the Summit, and any text read as damage to several units) landed one unit at a time, so an ability set off by the first unit's damage could change what happened to the next. All of it lands first; what it sets off follows. Combat damage between attacker and defender works the same way: a Shield on the attacker is no longer knocked off by a trigger before the defender's damage arrives.
- **Supreme Leader Snoke** drew a card for a friendly unit that survived his damage and was defeated by something else straight after.
- **General Grievous** went on blocking healing after he was defeated in the same blast as the unit that heals.
- **A token carrying a leader pilot** was put in the discard pile when defeated.
- **A unit that enters ready with Ambush** (one Nightbrother brings back from the discard pile) was exhausted when it had nothing worth attacking. It stays ready. Found with the group's decks.

Fixed in the referee, which had been reporting these as differences: a Trait to name (The First Legion); choices several prompts deep (IG-2000, Ninth Sister, Plot cards, Cunning Ploy); upgrades that belong to the other player; upgrades on a base; captives; a unit moved to the ground (Blue Leader); a damaged vehicle that only survives through its leader pilot's HP; two bases with the same name; the same token on two units; healing to share out (Barriss Offee); random numbers used up by the referee's own look at each action, which made Lando's Credit come out differently; damage and Weakness tokens set up before the upgrade or pilot that keeps a unit alive; cards already picked from a search being clicked again; a card to name (Garindan); prompts where each card has its own buttons (Qui-Gon Jinn, Influencing Chance); T-6 Shuttle 1974's action; a unit that asks whether it attacks or uses its action; twins that differ only in power for the phase; and long chains of choices, by steering toward what the simulator's result still needs.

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

- **A leader deployed as a pilot while a Plot card is played** (the two actions that still differ among the thirteen decks, and one with the group's: Darth Vader with Lurking Snub Fighter and Garindan): Cinta Kaz from the resource row, an attack she grants, Boba's 4 damage to share out and indirect damage for the opponent to assign add up to more choices than 1,500 attempts cover. `DEEP=2500` settled one more of these before memory ran short.
- **Cards that never came up.** 312 games is two per pairing. A card nobody drew, or a situation that didn't arise, hasn't been compared.
- **Random results** that Karabast rolls itself, apart from deck order: a card discarded at random, and a card drawn straight after Annihilator shuffles a deck (the other action that differs with the group's decks).
- **Whether the simulator chooses well.** A match only means its result was a legal one.
- **The First Legion** names no Trait in the simulator, and Annihilator doesn't shuffle the deck it searches.
