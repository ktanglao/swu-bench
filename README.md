# swu-bench

A Star Wars: Unlimited deck builder for Villainy and Voltron decks. It is a single static page (`index.html`) with no build step.

Card art is loaded live from swu-db.com. Decks and card counts are saved in your own browser, or shared with a group after signing in with Google.

**Changing this site?** Start with [AGENTS.md](AGENTS.md), which explains how it works. Update the docs in the same commit, and run `node check-docs.js` before pushing.

## What's on the page

- **Home:** opens on your active deck, shown as a hologram, with its win rate, how many of its cards you own, and buttons to open it, switch decks or buy what's missing. Next are the decks people are using, newest changes first, with a link to add one for each person. Two slim rows open what's waiting to be added and a quick guide to signing in, adding cards, picking decks and shopping (hide the guide, or bring it back from the bottom of the page). Below are the other decks, eight at first and the rest on a tap, each showing its win rate. Tap a deck for its tournament result, matchups, card list and how many of its cards you own.
- **Background:** a starfield drawn on a canvas (`sky` in `index.html`). Stars follow scrolling, touch, the mouse and phone tilt, stretch when you scroll fast, and jump when a deck opens. The planet and moon behind them are painted once by the page, with no image files. The animation slows down at rest, stops in a hidden tab, and stays still when the device asks for reduced motion.
- **Deck:** its win rates, how to play it and matchups, then three views: the whole deck, full-width cards, and (on phones) an editable list. **Find cards** searches the pool and adds to the deck, and **Mark owned** lets you tap cards to set your count.
- **Simulate this deck:** on a deck you made or edited, plays 1,320 quick games in your browser, in about half a minute, and shows an estimated match win rate for each matchup. It also runs by itself when you save a deck or add one that was waiting. It lists the cards the simulator only partly understands, and hides the score when there are too many.
- **Ideal and Viable:** when a deck is short of cards, its summary has a switch. Ideal is the list as written. Viable swaps each card you're missing for the card you own that best fits the deck (its traits and upgrades first, then the same job, cost and size), and shows what changed. Tap Change on any swap to pick a different card, or to leave the original in and buy it. Your choices stay in your own browser. A viable list gets its own estimated win rate, and editing always changes the ideal list. On Home, a deck with a viable list shows both numbers: “now” for what you can build today, and the ideal rate beneath it; these are worked out in the background while Home is open. Tournament lists are benchmarks: they're marked as such, always shown exactly as played, and have no viable version. Not available for Twin Suns.
- **Twin Suns:** switch Home to Twin Suns for a short rules summary and your Twin Suns decks, or set any deck's format to Twin Suns. It checks for two leaders on the same side, 80 cards and one copy of each.
- **Shopping list:** what you still need for any mix of decks, with art and Amazon and TCGplayer searches.
- **Deleting a deck:** open its row on Home and tap Delete deck. Your own decks are gone for good, for the whole group if you're signed in. Recommended decks are only hidden in that browser (`swu-hid`), and a button at the bottom of Home brings them back.
- **Add cards:** build your collection by typing a card's set number or tapping through a set. Any count up to 999 works, and an empty box means not marked. Commons aren't counted, apart from leaders: the site assumes you have enough unless you set one to 0. When signed out it's saved in your browser; copy it to another device from the same page.
- **Shared inventory:** sign in with Google on Add cards. Everyone in the group sees and edits the same counts and saved decks. History lists recent changes and can undo them. Only accounts on the group's list get in. Decks and card lists prepared outside the site wait at the top of Home until someone adds or skips them.
- **Who's using it:** pick Kyle, Nigel or Zyan on a deck. Its cards are set aside, so other decks and the shopping list count them as taken. Each person can have up to three standard and three Twin Suns decks.
- **Scan cards:** take one photo of up to about 35 cards, overlapped so the top third of each shows. The site reads the names, and the aspect icons when several cards share a name, on your device and lists them to check before adding. The first scan downloads about 30 MB.
- **Meta:** the ten most played leaders, how each works, how to beat it, and which recommended decks do best against it (`META` in `index.html`). It also charts every recommended deck's estimated win rate.
- **Meta, full screen:** a card at the top of Meta, or any leader's portrait there, opens a story you swipe through: one screen per leader, with your active deck's odds.
- **Deck, full screen:** a deck's leader fills the screen the first time you open it, then settles above the list while the cards are dealt. Tap to skip.
- **B decks:** a small "B" beside a deck's colors means every card in it stays legal after rotation, so nothing in it is marked Rotating. The "B: no rotating cards" filter on Home lists only those.
- **Decks on Home, full screen:** tap a deck to see its art, win rates, matchups and cards on their own screen. Back returns to the list.
- **Page scenes:** each page opens with a short animated scene that stays as its background: your active deck's leader as a blue hologram over a projector for Home (drag to turn it, tap to glitch it), the top three leaders as holograms for Meta, and your leader's art as a black and white magazine cover for Deck. Add cards and the shopping list are plain. Still pictures when the device asks for reduced motion.
- **Card viewer:** tap any card to see it full screen. Drag to tilt it, swipe for the next one, and tap a leader to flip it.
- **Game log:** tap Log a game on Home or Deck after a match, pick the leader you faced, and say whether you won. Each deck shows its real record next to the estimate, shared with your group when you're signed in.
- **Face-off:** tap a bar in a matchup chart to see your leader against theirs, with your odds, how to beat them and your real record.
- **Did that edit help?** after you change a deck, the Deck page shows its win rate before and after, which matchups moved, and a way back to the old version.
- **One change to try:** in a face-off, the site looks through cards you own for a swap that helps against that opponent.
- **Active deck:** the small picture in the menu bar is the leader of the deck that Deck, the shopping list and your odds on Meta work on. Tap it on any page to switch decks.

Tap any win percentage to see how it was worked out.

## Estimated win rates

`SIM` in `index.html` holds each deck's estimated match win rate against eleven tournament decks (`FOES`, in order), then the average weighted by how common each opponent is (`MIX`, the same shares as `sim/field.json`). It comes from 600 simulated games per matchup, shrunk to fit real tournament records. The simulator knows the effects of every Premier-legal card and plans about two exchanges ahead. Use the numbers to compare decks. Decks in `ROUGH` rely on upgrades or a fortress base, which it plays badly. The simulator, its results and how to run it are in [`sim/`](sim/README.md); `node sim/run.js --write` refreshes the numbers.

## Changing a recommended deck

Edit it in `PRE`, set its time in `CHANGED` so it sorts to the top, then run the simulator with `--write`.

## Design

Follows the LSU Libraries [Palefire](https://github.com/lsulibraries/palefire) theme in its Twilight reading color.

## Credits

- Corrections and Pilot upgrade bonuses come from [Karabast](https://github.com/SWU-Karabast/forceteki), MIT License.
- Card data is adapted from [SWU-Organizer](https://github.com/MattyGroch/SWU-Organizer), copyright 2025 Matt Grochocinski, under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). Noncommercial use only.
- Card scanning uses [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) models (Apache 2.0), packaged by [Guten OCR](https://github.com/gutenye/ocr) (MIT), on [ONNX Runtime](https://onnxruntime.ai) (MIT).
- Unofficial fan tool. Star Wars: Unlimited belongs to Lucasfilm and Fantasy Flight Games. Reveals, count-ups and chart animations play once per visit and are off when the device asks for reduced motion.
