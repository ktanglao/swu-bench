# swu-bench

A Star Wars: Unlimited deck builder for Villainy and Voltron decks. It is a single static page (`index.html`) with no build step.

Card art is loaded live from swu-db.com. Decks are saved in your own browser.

## What's on the page

- **Home:** choose a deck. Newest changes come first, with each deck's simulated and tournament win rate, matchups and how many of its cards you own. Your saved and unsaved decks are listed with the recommended ones.
- **Background:** a starfield drawn on a canvas (`sky` in `index.html`). Stars follow scrolling, touch, the mouse and phone tilt, stretch when you scroll fast, and jump when a deck opens. The planet and moon behind them are painted once by the page, with no image files. The animation slows down at rest, stops in a hidden tab, and stays still when the device asks for reduced motion.
- **Deck:** its win rates, how to play it and matchups, then three views: the whole deck, full-width cards, and (on phones) an editable list. **Mark cards I own** lets you tap cards to set your count.
- **Shopping list:** what you still need for any mix of decks, with art and Amazon and TCGplayer searches.
- **Cards you own:** mark None, 1, 2 or 3+ on any card, in the full-width view or a card's details. This is saved in your browser; copy it to another device from Import / export.
- **Meta:** the ten most played leaders, how each works, how to beat it, and which recommended decks do best against it (`META` in `index.html`).
- **Active deck:** the strip above the tabs shows the deck that Deck, Cards and the shopping list work on. Tap Switch to change it.
- **Rig and Cards:** build around one unit, and search the card pool.

Tap any win percentage to see how it was worked out.

## Simulated win rates

`SIM` in `index.html` holds each deck's result over 2,000 simulated games against each of eight tournament decks (`FOES`, in order), then the average weighted by how common each opponent is (`MIX`, the same shares as `sim/field.json`). The simulator looks one move ahead and leaves out some card effects, so use the numbers to compare decks. Decks in `ROUGH` rely on upgrades or a fortress base, which it plays badly. The simulator, its results and how to run it are in [`sim/`](sim/README.md); `node sim/run.js --write` refreshes the numbers.

## Changing a recommended deck

Edit it in `PRE`, set its time in `CHANGED` so it sorts to the top, then run the simulator with `--write`.

## Design

Follows the LSU Libraries [Palefire](https://github.com/lsulibraries/palefire) theme in its Twilight reading color.

## Credits

- Card data is adapted from [SWU-Organizer](https://github.com/MattyGroch/SWU-Organizer), copyright 2025 Matt Grochocinski, under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). Noncommercial use only.
- Unofficial fan tool. Star Wars: Unlimited belongs to Lucasfilm and Fantasy Flight Games. Reveals, count-ups and chart animations play once per visit and are off when the device asks for reduced motion.
