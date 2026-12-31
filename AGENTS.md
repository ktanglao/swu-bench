# Working on swu-bench

Read this first. It describes how the site works now, not its history. What a visitor sees is in [README.md](README.md); the simulator is in [sim/README.md](sim/README.md).

## Rules

1. **Update the docs in the same commit as the change.** Edit `AGENTS.md`, `README.md` and `sim/README.md` so they describe the new behavior. Replace outdated text; don't add change notes beside it.
2. **Run `node check-docs.js` before every push.** It fails when these docs and the code disagree on storage keys, views, functions, sets, people or deck counts. It can't judge wording, so reread the parts you touched.
3. Commit as the repo owner. Messages describe the change only, with no tool names, signatures or co-author lines.
4. The site is mostly used on phones. Check 390px wide first, then 1280px, with no sideways scrolling.
5. Never commit the group's email addresses, a service account key or any password. The repo is public.
6. Tournament numbers need a source and a date. Mark simulated numbers as simulated.
7. **Read [guide/README.md](guide/README.md) before giving deck or strategy advice.** When a deck in `inbox.json` changes, update its section in `guide/decks.md`. Never play, queue or spectate on karabast.net: its terms ban AI agents. Lessons from real Sidious games go in `guide/sidious.md`. Card data was checked on December 30, 2026 against the publisher's records kept by [Karabast](https://github.com/SWU-Karabast/forceteki) (`card-data/official`, with corrections in `card-data/patches`), which fixed 30 cards. Its `patches/upgradeStats.ts` is also the source of `up`, the power and HP a Pilot gives as an upgrade. Check new sets the same way. After changing card data, run `node guide/make-cards.js`; the docs check fails if that index is out of date.

## Layout of the repo

| Path | Contents |
| --- | --- |
| `index.html` | The whole site: styles, markup, card data (`window.CARDS`) and script. No build step |
| `strategy.js` | The strategy guides, one entry per leader (`STRATS`); the format is at the top of the file |
| `scan.js`, `scan-worker.js` | Card scanning, loaded the first time someone scans |
| `sim/` | The deck simulator, run with Node. `sim/referee/` checks it against Karabast, and lists the rules errors found and not yet fixed |
| `guide/` | Game notes: how to play, the meta, history, the group's decks, and a generated card index. Start at `guide/README.md` |
| `firestore.rules` | Template of the database access rules, with placeholder emails. The live rules are in the Firebase console |
| `check-docs.js` | Compares these docs with the code |

GitHub Pages publishes `main` at <https://ktanglao.github.io/swu-bench>, usually within two minutes of a push. To work locally, run `python3 -m http.server` and open `localhost`. Don't open the file directly: Google sign-in won't work and Chromium can lose saved data on reload.

## Views

`view(name)` sets `body[data-view]`, and the CSS shows the matching section.

| View | Drawn by | Notes |
| --- | --- | --- |
| `browse` | `browse()`, `heroNow()`, `recNow()`, `boxes()`, `guide()`, `deckRow()` | Home: the active deck, recent decks with matchup charts, slim rows for what's waiting to be added and the quick guide, then the other decks |
| `meta` | `meta()`, `capCol()`, `mtOpen()` | Data in `META`, `MLIST`, `FOES`, `MIX`. Each leader is a compact row that opens; `MO` holds the open ones, and jump links open their row first |
| `deck` | `draw()`, `drawSum()`, `drawFull()` | The active deck |
| `add` | `addv()`, `adGrid()`, `adNo()`, `shPane()` | Scan and add by number first, then sign-in and history, then the set grid, which loads 60 more cards as its end comes near (`adIO`) |
| `cards` | `drawPool()` | Card search, opened from Deck. Scrolls to the pool on desktop |
| `shop` | `shop()` | Shopping list |

### Back button

Each view and each open dialog is one browser history entry, `{v: view, l: dialogs open, d: depth}`, and the view is in the address (`#meta`), so a reload stays put.

- `view()`, `open()` and closing a dialog only change the page. `navSync()` then brings the history in line, so never call `pushState` or `history.back()` anywhere else.
- Back closes the top dialog first, then returns to the previous view at its old scroll position.
- A card opened from another dialog calls `dlgOver()`, which keeps the dialog underneath. `dlgBack()` returns to it. Use `dlgBack()` for a close button and `dlg.close()` when an action is finished.
- `history` is also the name of the function that shows recent card changes. Use `hist` for the browser's history.

Nearly all clicks go through one `document` click listener that reads `data-*` attributes, then button ids. Dialogs use `open(html)`.

## Main state

- `S`: the active deck, `{name,fmt,leader,base,main,side,star,carrier,ups,sid,at,from,by,user,sim,leader2}`. `main` and `side` map card id to count. `sid` links it to a saved deck, `at` is when its cards last changed.
- `saved`: saved decks by id. `dirty()` is true when `S` differs from its saved copy.
- `PRE`: the 21 recommended decks, with `SIM`, `NOTE`, `CHANGED` and `ROUGH` keyed by deck name. `allDecks()` merges `S`, `saved` and `PRE`, minus deleted ones in `HID`.
- `OWN`: card id to count owned. Missing means "not marked"; 0 means "none". Use `own(id)`, `setOwn(id,n)` and `bump(id,n)`. Reprints share one id, resolved through `by[id].id`.
- Commons aren't counted, by the group's choice. `common(id)` is true for every common except leaders. `plenty(id)` is true for a common unless someone set it to 0, and then `free()` returns 99 and `tally()` counts it as owned. Scans and lists leave commons out.
- `undo`: a stack of `[S, OWN]` pairs. Call `snap()` before a change.

`sim/cards.js` evaluates the text from `const D=(leader` to `const ROLES=`, so keep that order and don't put page code between them.

## Magazine layer

The last part of the styles, from "the magazine layer", sets the look the owner asked for: a fashion or art magazine. Follow it when adding anything:

- Bodoni Moda (`--serif`) for titles, names and big numbers; Archivo for everything else, in sentence case. No capitals-only labels and no wide letter spacing outside `#stage`.
- Titles use the display cut (`"opsz" 28`, section headings 18, weight 400). The owner likes its fine strokes: don't swap it for a heavier one. A 0.3px `-webkit-text-stroke` in the same color keeps those strokes from breaking up (0.45px on ordinary-density screens). Names, numbers and the menu use the sturdy cut (`"opsz" 11`, weight 500), because at that size 41% would read as 11%.
- Space separates things. No borders, panels or rules around content; form fields keep one line underneath.
- Yellow has two meanings: you can tap this, or you are here. Numbers, bars and names are white or grey.
- A deck row shows art, name, symbols, how many cards are missing, and its win rate. The rest is in the pop-up.
- The `:not(#z#z#z#z)` in these selectors only adds weight, to win over older layers that use ids and `!important`.

## Game log

Real games the group logs. `logDlg()` asks who the active deck played and whether it won, `saveGame()` stores it, `gameList()` shows one deck's games, and `gamesOf(x)` finds them: by saved deck id, or by name for a recommended deck nobody has saved. Records show on Home's headline and rows, on Deck (`gameLine()`), and in each leader's details on Meta. The site says plainly that fewer than 20 games can't confirm an estimate; keep that.

Signed in, games are stored in the shared `cards` record under `games`, one JSON string per id, so the live database rules already cover them. `GQ` holds changes the server hasn't confirmed; `sendGames()` retries them on connecting and `gotGames()` merges what arrives. Signed out, they stay in the browser and go to the group at the next sign-in.

## Menu bar

`#dock` is a frosted bar (the one real `backdrop-filter`) of five equal cells, each an icon over a small word: the active deck's leader (`#b-act`, opens the Switch list from any page), then Home, Meta, Deck and Add cards. `navLine()` slides the yellow line along the top edge to the current one. On phones it sits at the bottom; from 701px it's at the top and the first cell shows the deck's name instead of "Switch". Its styles are one block, "the menu bar". Edit that block; don't add another on top.

## Composition

The owner found the pages too floaty when everything sat loose on the background. Lists are now solid rows of frosted glass (`--row`, a light see-through tint; the backdrop behind is already blurred, so rows need no `backdrop-filter`, which would be slow on phones), 6px apart so a list reads as one block, with the leader art filling the row's left edge and the numbers in a column at the right. Deck rows, Meta's leaders, Deck's summary, Home's slim rows and the ways to add cards all follow this. No borders, outlines, shadows or rounded corners. Deck rows run in two columns from 860px, Meta's from 1000px; don't go narrower, names get cut off.

## Home list

`heroNow()` is the headline: the active deck, matching the hologram above it, with its win rate, cards owned, and Open deck, Switch and Buy missing buttons.  The other decks stop at `CAPN` (8) until "Show all" sets `B.all` for the visit; a filter always shows every match. The quick guide is one row until opened (`G.open`). Home hides every `header`, so don't use that tag there.

`recNow()` draws "Recent decks": the `RECN` (3) decks made or changed last, whoever they belong to, each a card with its win rate against the 11 `FOES` as bars (best first, white at 50% or better) over that leader's face. An edited deck with no result is played in the background first (`canSim`, `vsimNext`), then `recDone()` redraws its card; on phones marked slow, and for Twin Suns, the chart is cards by cost instead. Bars grow once per visit when they scroll into view (`recGo`). When the list below is sorted by newest with no filter, it leaves these decks out. The owner had "Now testing" (who has which deck) removed from Home; that's still set on the Deck page. A copy of a `ROUGH` deck stays rough (`scoreOf`). Lists are solid rows, see [Composition](#composition).

Picking a deck from the Switch list while on Home stays on Home (`toDeck()`), so the new leader beams in; from any other page it opens Deck.

## Pills

`tgp(text,kind)` draws a status as a pill: filled `on` for the active one, hollow for facts, `ok` done, `need` missing or wrong, `up`/`dn` for or against you, `fup`/`fdn` filled for a verdict. `tagsOf(x,tally)` is the set for a deck and is used on Home's rows, the recent cards and the deck pop-up. Use a pill for a short state someone scans for, not for sentences or numbers that already stand on their own. Don't show one that nearly every deck would have: decks show `21 rotating`, not "safe". Never yellow; a pill that can be tapped is a real `button.tg` and is larger.

## Did that edit help?

`putS()` keeps up to five earlier versions of a saved deck in `hist` (tied to the deck's id, so copies don't inherit it), with the win rates each had. `beforeOf(d)` picks what to compare with, and `chgPanel()` shows it on Deck: cards in and out, the win rate before and after, matchups that moved by 5 or more, and a way back (`goBack()`). Under 2 points overall is "too close to call".

## One change to try

In the face-off, `findSwap()` tries up to 14 swaps from cards you own (`tryList()`) against that one opponent, replays the best three over 600 fresh games beside the unchanged deck, and reports one only if it gains 2 points or more, along with what it does to the overall rate. The second round uses games the first didn't (`from`), so a lucky first round can't win by itself; keep that. `useSwap()` puts it in the deck with its numbers.

## Face-off, deal and card viewer

- **Face-off:** `duel(key,j)` opens a deck against `FOES[j]` in the one dialog (`.du`): your leader in blue and theirs in red on two projectors, the odds between them, then notes from `META`, your removal, the cards they run three of (`foeList()`, from `MLIST` or a recommended list) and your logged games. Anything with `data-foe` and `data-k` (a deck key, empty for the active deck) opens it: the bars on Recent decks, matchup rows on Deck and in deck pop-ups, and leaders on Meta. Arrows and arrow keys step through opponents (`duGo`).
- **Its hologram** borrows the two WebGL canvases from `#stage`, so only one scene is ever live. `duSync()` watches the dialog, starts the scene when a `.du` is showing and rebuilds the page's own scene when the dialog closes. `r:1` on a projector turns its light red (uniform `K`), and `#hof-f` does the same for the figure. Styles for hologram parts are written for `:is(#stage,.dus)`.
- **The deal:** the first time a deck opens from another page, `dealOut()` breaks the hologram into sparks and sends its cards round once in 3D before they fall to the wall, about two seconds. It's a layer (`#deal`) that never blocks the page: any tap, key or scroll ends it. `swu-deal` remembers which decks have had it. When the wall is below the fold, `deal()` finishes the landing as it scrolls into view.
- **Card viewer:** `tilt()` sets the angle and where the light falls (`--lx`, `--ly`, `--fo`), which moves the foil. `hello()` turns the card once after it opens. On phones `tiltTurn()` drives it from motion data; iOS asks for that after the first touch (`tiltAsk()`).
- None of the motion runs under reduced motion or on phones marked slow (`fx.lite`); the face-off then shows still figures.

## Strategy guides

`strat(id)` opens a guide full screen in the one dialog, reusing the deck pop-up's look (`.pk.sg`), so Back closes it. A guide with `vs` is for one matchup: it's listed with the others and linked from its leader's main guide, but never picked for a deck. `guideOf(deck)` finds the guide by leader, and `stratBtn(deck)` puts a "Strategy guide" button on Deck and in the deck pop-up when there is one. Home has a slim row, `stratRow()`, that opens the list of guides (`stratList()`). To add a guide, add an entry to `STRATS` in `strategy.js`: it appears everywhere by itself. Matchup bars show estimated match wins or real records, never raw shares of games.

## Aspect icons

The line in `#unof`, at the bottom of every page, says this is an unofficial fan site. Keep it: Asmodee's [fan use policy](https://www.zmangames.com/ip-policy/) asks for it.

`icons/` holds the game's six aspect symbols as 87 by 96 PNGs, supplied by the owner. `acsOf(list)` draws them and `aspSq(deck)` uses it for a deck: on Home's headline and rows, in a deck's pop-up, by each leader on Meta, and above the numbers on Deck (`acd()`). A file that fails to load becomes a dot in that aspect's color. The symbols belong to the publisher, so don't redraw or recolor them.

## Viable and ideal

Every deck is two lists. **Ideal** is the list as written. **Viable** is the closest one the group can build today.

- `viable(d)` returns `{main, swaps, left, used}`. For each copy in the main list that isn't free to use (`free()`), it takes the best stand-in from `swapPool()`: same type, legal in the format, no aspect penalty, under the copy limit and free to use. `swapScore()` ranks them by synergy with the deck first (`theme(d)` reads the deck's own cards: traits its leader, base and cards name in their text, traits its units have, and how many upgrades and upgrade-rewarding units it runs), then shared roles and keywords, then cost, then size and arena for units. It never uses the simulator: one card's effect on a win rate is smaller than the simulator's noise. Copies with no good stand-in stay in the list and are reported in `left`. Cards not marked yet count as owned, as they do in `tally()`. Leaders, bases and the sideboard are never swapped, and Twin Suns decks have no viable list. Results are kept in `VC` and thrown away whenever the collection, the saved decks or a hand-picked swap changes (`keepOwn()`, `local()`, `gotCards()`, `gotDecks()`).
- `LIST` (`swu-list`) says which list the Deck page shows. `asViable(f)` runs `f` with `S.main` replaced by the viable list and puts the ideal list back afterwards. `drawSum()`, `drawGlance()`, `drawFull()`, `drawOwn()` and `drawDeck()` are thin wrappers that call their real bodies (`drawSum0()` and so on) through it, so nothing that draws needs to know. Nothing is saved while the swap is in place, and every edit goes to the ideal list.
- `vPanel()` adds the Ideal/Viable switch and the list of what changed to the top of the deck's summary. It shows only when the ideal list is short of cards, or Viable is on. `swapPick(id)` lets someone choose the stand-in for one card; choices are kept in `ALT` (`swu-alt`) in this browser only, not shared with the group.
- A viable list has its own stamp, so its simulated win rate is kept apart in `VS` (`swu-vsim`), never on the deck. `simOf()` looks there too.
- `vLine()` adds one line to a deck's pop-up on Home saying how many cards would be swapped.
- **Benchmarks:** `bench(d)` is true for tournament lists: a recommended deck with an event result (`win` or `won`) while it's unchanged, and any list opened from Meta. They're shown exactly as played, so they have no switch and no viable list, and their rows on Home say "benchmark" under the win rate.
- **Both numbers on Home:** a row whose deck has a viable list shows that list's win rate as "now", with the ideal rate beneath (`vNow()`). `vsimNext()` works the missing ones out in the background, one deck at a time on two workers, only while Home is open and in view, not on phones marked slow and not during a simulation someone asked for. Each result is kept in `VS`, so a list is played once until the collection changes it. A row shows "…" until its number arrives and is then updated in place through `data-vk`.

## Who is using a deck

`PEOPLE` lists the names in the "Who's using it" dropdown: Kyle, Nigel and Zyan. The choice is stored as `user` on the saved deck by `setUser(key,name)`. Choosing someone on a recommended deck saves a copy first. A person can have up to `MAXD` (3) decks in each format; `held(user,isTwin)` counts them. Home lists these decks at the top, and leaves them out of the list below unless a filter is on, and `giver(name)` picks a deck for someone without one.

Cards in a deck with a `user` are set aside: `free(id,sid)` is the count owned minus copies in other decks in use. `tally(d)`, the shopping list and the "enough for this deck" notes use `free`, not `own`. Changing `user` doesn't change `at`.

## Simulating on the site

Results saved on decks carry `SIMV`. Raise it after a simulator change that moves win rates, so old results are dropped and people run them again.

`simulate()` starts up to four `sim/worker.js` web workers, one per processor core, and shares the opponents in `FOES` between them: `SIMN` (120) games each, about half a minute. The worker loads `sim/engine.js` unchanged through a small stand-in for `require`, so keep `engine.js`, `text.js`, `more.js` and `opponents.js` free of other Node features. Results are estimated match win rates, converted with `sim/scale.json`; the site never shows raw shares of games.

- The result is stored on the deck as `sim`: `{k,r,n,un,at}`. `k` is `stamp(deck)`, so an edited deck drops its old result. `r` holds one win rate per opponent, in the order of `FOES`, then the average at index `NF`. `un` lists cards with a sentence the simulator couldn't read.
- `scoreOf(deck)` gives the numbers for lists: from `SIM` when the deck matches its recommended list, otherwise from `sim`.
- `weakSim(R,deck)` is true when over 35% of the cards are unknown. The site then hides the percentage.

## Full-screen moments

All of these are skipped or still when the device asks for reduced motion (`calm.matches`), and none may add its own history entry: they use the views and the one dialog, so Back works.

- **Leader art over Deck:** `drawHero()` fills `#hero`, which is now hidden and only sets the page's spacing and the place the opening settles into; the visible art is in the scene. `cropImg(card)` and `cropFill()` show only the picture inside a card's frame, using the leader's upright back (`-b.png`) and falling back to its front. New card layouts need the numbers in `cropAt()` checked. `drift()` moves it slower than the page.
- **Opening a deck:** `view('deck')` calls `enterDeck()`. The first time a deck opens in a browser, `intro()` fills the screen, then `introEnd()` settles the art into `#hero` and `deal()` flies the cards out. A tap, scroll or key ends it early, and leaving Deck removes it. After that, only the short version plays. `from` holds where the tapped portrait was, so the art grows out of it.
- **B decks:** `isB(d)` is true for a non-Twin Suns deck with cards whose leader, base, main deck and sideboard are all Premier-legal and not `rot()`. `deckRow()` and `deckBody()` show the `BQ` badge for those, and the `b` filter on Home uses the same test.
- **Deck from Home:** `peek(key)` shows a deck full screen: its art, then `deckBody(x)`. `deckRow(x)` is only the row in the list. Dialogs opened from it call `dlgOver()` first, and `setUser()` redraws it. "Open this deck" from there skips the long opening.
- **Card viewer:** `see(id)` opens `cardBody(id)` full screen. A click listener on the way down stores the row of cards it came from in `V.l`, for swiping, and the tapped picture's place in `V.at`, for `lift()`. `cvGo()` swaps the card in place, so Back closes the viewer in one step. Dragging tilts; a tap flips a leader.
- **Meta story:** `story(i)` is a dialog with one screen per leader, built from `MT`, which `meta()` fills. `stoAt(k)` moves to a screen. The swipe is handled here with pointer events, not native scrolling, because iOS Safari drops a scroll when the slide under the finger changes. Art loads only for the screen in view and its neighbors.

- **Scenes:** every page has a scene in `SCENE` that plays when the page opens and ends as its background. `setStage(v,now)` builds it in `#stage`; `now` jumps to the finished state (reload, reduced motion, another deck). A scene gets `(o,W,H,color)` and draws with `shape()`, `loop()` for endless motion. It cuts from black, its subject sits in the top third of the screen (`--st`; the cover on Deck runs to about half), and it's settled by about 1.6 s. Page content arrives from 0.3 s.
  - `holoScene()` is Home: the active deck's leader as a hologram over a projector, on a dark floor. `HGL` draws all but the figure on two WebGL canvases, made once and reused: the back one is ray-traced a single time per size (metal projector, polished floor, reflections); the front one runs each frame (beam with drifting haze, 300 specks placed in 3D whose discs grow and fade with distance from the figure's plane). It stops when the page is scrolled over the scene, when the tab is hidden and on other pages, and draws one still frame for reduced motion and `fx.lite`. Without WebGL a drawn projector and beam stand in. The figure is not in WebGL: cdn.swu-db.com sends no CORS header, so scripts can't read or texture the card art, only filter it. `holoFill()` stacks five copies (`.ho0` far and blurred, `.ho1` to `.ho4` rings from the middle out, each at its own depth, the outer ones out of focus). `HOF()` makes their SVG filters: keep local contrast, drop flat areas so plain backgrounds fade, map to blue (`hof-b`) or to warm and cold for the glitch (`hof-r`, `hof-c`). Keep the slices close in depth, or lines split when it turns. It beams in once the picture has loaded. `holoSwap()` runs from `drawHero()` when the active leader changes on Home. `glitch(e)` splits the figure for 560 ms after each beam-in and on a tap, then removes itself. Without card art the drawn figure (`ROBE`) stands in.
  - `cover()` is Deck: a magazine cover, the leader's own card art in black and white across the top (two side by side in Twin Suns), fading into the page under the deck's name.
  - `holoTrio()` is Meta: the top three from `topTen()` as holograms, the most played in front, so it stays true. The projectors are three renders from `HGL` merged on one canvas, brightest light wins; `HGL.o.all` makes the moving canvas draw all three beams. Only the front one is built in five slices and can be turned or glitched; the other two are a single copy each.
  - `quiet()` is Add cards and Shopping list: no picture, a little light above the title.
  - `#scrim` darkens the scene behind the text and more as you scroll (`dim()`, which also pauses the motion, with `still()` for the robe, whose cloth is SVG animation). `fx.lite` stops endless motion on phones that can't keep up.
- **Scroll motion:** `motion(v)` runs at the end of `view()`, on the first visit to each page (`MV` holds a page as `live` until it's left, then `done`). Blocks listed in `RV` that start below the fold get `.rv` and rise in when an observer sees them; Meta's two charts get `.hold`, then `.rv-draw`, so they draw when seen. (Don't reuse `.go` for this: it's an older class that resets an element's whole layout.) Every `[data-cu]` number under the page's wrapper (`MR`) counts up with `countUp()` when it comes into view, including ones inside a closed `<details>` when it opens. Write such a number with `cu(value,suffix)` or put `data-cu` and `data-suf` on the element; its text must already be the final value. A page redrawn while live (Home does this as data arrives) is treated again, but only for what is still below the fold. Blocks jumped past are shown at once by a scroll listener. Nothing runs under reduced motion, and `fx.lite` skips the rising blocks. Home's deck rows keep their own observer in `reveal()`.
- **Backdrop on iPhones:** iOS 26 Safari cuts fixed and sticky elements off below the clock, so there `#amb` lives in `#ambf`, a layer in the page that a scroll-linked animation keeps on screen (`ambIOS`). Don't move it back into something fixed.
- **Backdrop:** `ambient()` puts the active deck's leader behind every page (`#amb` in `#scrim`), small, blurred and washed out, then scaled up so the blur is cheap. It fades in with `--q` as the page scrolls past its scene, and shows from the top on Add cards and Shopping list. Its opacity (.26) is set so the grey text keeps a contrast of at least 4.5 over the brightest art; don't raise it.
- **Touch and tilt:** `TILT` eases `--tx` and `--ty` on `#stage` toward the mouse position, or toward how the phone is held (`tiltTurn()`, which slowly re-centers so any resting angle becomes neutral). Home's hologram turns with them; Deck's cover slides a few pixels with the same two numbers. iOS asks before giving motion data, so `tiltAsk()` runs after the first touch on a scene, and `swu-tilt` remembers a no. Dragging sideways on the hologram turns it up to 32 degrees through `--hr` (`TILT.h` eases to `TILT.th`, back to 0 on release), and a tap without a drag glitches it on both Home and Meta. All of it is off under reduced motion, with `fx.lite`, and once the page has scrolled over the scene.
- **Layout around a scene:** titles are white, carry a small numbered label above them (`01 — Home`, set in CSS) and sit under the subject, followed by `pill(v)`, a tag of true facts from `pgInfo()`. Panels are a faint dark surface inside a hairline. `#scrim` starts above the title, so titles and the first lines of text sit on a calm ground. The menu bar is described under [Menu bar](#menu-bar). Above 700px wide the dock is a bar across the top instead (active deck on the left, tabs on the right, the chosen tab underlined), so nothing floats over the page, and from 1000px Meta's leader rows run in two columns.
- **Type and controls:** see [Magazine layer](#magazine-layer). It comes last in the styles and wins over "the quiet layer" and everything before it. The older layers still set layout, so check both when something looks off. When you restyle something, edit or replace its existing rule instead of adding a stronger one at the end. Some class names are built at run time (`ho${k}`, `mt${i}`, `bx…`, `sec…`), so a search for the full name finds nothing: check before deleting a style as unused.
- **Style source:** the owner asked for a restrained, expensive look in the manner of big-budget brand sites such as the one for the F1 driver Lando Norris: one accent on a dark ground, bold upright type, hairlines, generous space and measured motion. The scenes keep their earlier, louder style (recordings of Arknights: Endfield's event pages, Ridge Racer Type 4 and the first Wipeout). All artwork here is our own; don't copy any of those sites' or games' characters, logos, art or layouts.
- **Decoration in general:** `aria-hidden`, no layout width of its own (it moves the tab bar on phones), and transforms, clips or opacity only.

Function names share one scope, and a second `function x` silently replaces the first. Check with `grep -o "^function [A-Za-z0-9_]*" index.html | sort | uniq -d`, which should print nothing.

## Scanning cards

`scan()` opens the camera or photo picker. `scanRead(file)` shows progress, `scanShow()` lists what was found, and `scanAdd()` adds it as one undo step. Nothing is added before the person confirms.

- `scan-worker.js` finds and reads every line of text with PaddleOCR's PP-OCRv4 models on ONNX Runtime. Both come from jsDelivr at pinned versions, about 30 MB on first use. Photos never leave the device.
- `scan.js` works out which lines are card names. It matches them against `C`, using the UNIT, EVENT, UPGRADE, LEADER or BASE label at the top of each card for position and scale. Distances are in reference pixels, on a card 565 wide.
- Upgrades print their name twice, so a name with the card's trait right under it and no type label above is dropped.
- When several cards share a name, three things decide, in order: the subtitle, the rules text, then the colors of the aspect icons under the cost (`icons` and `tint` in `scan.js`). If none is clear, `hits[].ids` has more than one id and the person picks. Icons are skipped when another card covers them.
- When names are small in the shrunken photo, it reads four overlapping close-ups and merges the lines.
- Measured December 28, 2026. On 14 made-up photos: 318 of 318 cards, right version every time, up to 50 a photo. On two real phone photos of the same 50-card pile, overlapped: 45 and 48 found, none wrong. Real misses were blurred or half-covered names.
- For a new card layout, check the `LABEL` table in `scan.js`.

## Quick guide

`STEPS` returns the guide's steps as `[title, text, button, action, done]`. It opens on the first step not done. When a feature it mentions changes, update the step.

## Formats

`fmt` is `P` (Premier), `E` (Eternal) or `T` (Twin Suns). `twin()` is true for Twin Suns, which changes these:

- Two leaders, `leader` and `leader2`. `two(a,b)` checks they differ and don't mix Heroism and Villainy; `mate()` suggests one. Both leaders' aspects count for costs.
- One copy of each card (`cap(c)`) and 80 cards or more (`minDeck()`). Switching a deck to Twin Suns takes out extra copies, as one undo step.
- No win rates, simulated or real, because those are for two-player Premier.

Home shows one format at a time (`data-fm`), with the rules in `twinTop()`. The switch also filters the recent decks at the top.

## Links

`fromLink()` reads `#add=HMW_024.3,LAW_081.2` (card id and count) and `#deck=` followed by the deck as base64url JSON, which can include `user`. Both ask before adding anything. They're how someone outside the site can hand over a scanned list or a deck.

## Waiting to be added

Nothing outside the site can write to the shared inventory. To hand over a deck or a card list, add an entry to `inbox.json` and push. `boxes()` shows it on Home, under the recent decks, for everyone in the group until one person adds or skips it. It's one line with a count until its heading is tapped (`B.bx`); the states that need action (signed out by Google, offline, wrong account) are always open.

- Deck: `{id, title, deck: {name, fmt?, leader, leader2?, base, main, side?, user?}}`
- Cards: `{id, title, cards: {cardId: count}}`. Commons can be listed; they're ignored.
- Give every entry a new `id`, because used ones are remembered in the `done` field of `shared/cards`. `boxDone(id)` sets it. Entries that everyone is finished with can be deleted.
- To send a newer version of a deck, use a new `id` and set `as` to the first entry's `id`. It then replaces that deck instead of adding a second one.
- `takeLink()` opens the deck it adds. Otherwise an older open copy counts as an unsaved edit and hides the new one. On load, an open `in_` deck older than its saved copy is swapped for the saved one.
- `score()` runs the simulator on the open deck after a deck is added or saved, if that exact list has no result yet.
- `boxLoad()` reads the file when the page opens and each time it comes back into view. If the group's data can't be reached, the box says so instead of hiding.
- `boxOpen(id)` reuses the link dialogs, through `askDeck(deck,id)` and `scanShow()`.

## Shared inventory

One group shares one pile through Firebase project `swu-tanglao`: Google sign-in plus Firestore, loaded from gstatic. The values in `FB` are public by design; the rules control access.

| Document | Contents |
| --- | --- |
| `shared/cards` | `{n: {cardId: count}, done: {inboxId: 1}}`, the whole inventory and the used `inbox.json` entries |
| `decks/{id}` | `{json}`, a saved deck as text |
| `log/{id}` | `{at, who, d}`, where `d` is JSON of card id to change |

- `sh.st` is the connection state: `out`, `wait`, `in`, `denied`, `off` or `again`.
- `signIn()` sets `swu-in` and reloads. `IN` is fixed for the life of the page, and picks the shared storage keys.
- `join()` connects and listens. It's ready once both cards and decks have come from the server.
- `sendCards()` sends the difference between `OWN` and `BASE` (the last server state) as increments, so simultaneous adds both count. Typed numbers (`exact`) are sent as they are.
- `gotCards()` keeps unsent changes on top of incoming ones and adjusts the `undo` stack, so undo reverts only your own changes.
- `sendDeck(id)` writes or deletes a deck. `todo` holds decks not confirmed yet.
- `gotDecks()` refreshes the open deck. If someone else changed a deck you're editing, yours becomes a separate copy.
- `bring()` runs after the first sign-in. It shares this browser's saved decks and asks before adding its cards.
- `history()` lists the last 30 changes, and `revert()` undoes one for everyone.

Setup in the Firebase console: Google enabled under Authentication, `ktanglao.github.io` in its authorized domains, a Firestore database in production mode, and `firestore.rules` published with the group's addresses. To add a person, add their address to the live rules, and their name to `PEOPLE`.

## Browser storage

| Key | Contents |
| --- | --- |
| `swu-bench` | The active deck |
| `swu-own` | Card counts when signed out |
| `swu-decks` | Saved decks when signed out |
| `swu-in` | `1` when signed in |
| `swu-own-s` | Shared counts and last server state, `{o,b}` |
| `swu-decks-s` | Copy of the shared decks |
| `swu-todo` | Shared decks still to be sent |
| `swu-who` | First name shown in the history |
| `swu-brought`, `swu-brought-decks` | `1` once this browser's cards or decks were offered to the group |
| `swu-hid` | Recommended decks deleted in this browser |
| `swu-mode` | Deck view: grid, full or list |
| `swu-set` | Last set chosen on Add cards |
| `swu-format` | Format chosen on Home: `P` or `T` |
| `swu-guide` | `hidden` once the quick guide is dismissed |
| `swu-intro` | Decks whose full-screen opening has played |
| `swu-deal` | Decks whose opening deal has been shown |
| `swu-list` | `viable` or `ideal`: which list the Deck page shows |
| `swu-alt` | Swaps chosen by hand for viable lists: deck, then the card taken out, then the card put in (`-` leaves it missing) |
| `swu-vsim` | Win rates simulated for viable lists, by the list's stamp (the last 30) |
| `swu-games` | Logged games, `{id: game}`; a copy of the shared ones when signed in |
| `swu-games-q` | Ids of games added or removed here that the server hasn't confirmed |
| `swu-tilt` | `yes` or `no`: the answer to iOS's motion question, so a no isn't asked again |

## Testing

The site has no test suite. Use a headless browser, and replace the three `firebasejs` modules with stand-ins to simulate several people. Check signing in, two people adding the same card, undo, a deck deleted while open, and an account outside the group. After changing the simulator, run `node sim/golden.js`: it replays 478 fixed games and fails if any plays out differently (see `sim/README.md`). After changing the simulator or `PRE`, run `node sim/run.js --write`.

## Planned

- **Teach the simulator more cards:** it models about 31 of 285 Premier events, so most new decks score as rough. Steps are in `sim/README.md`.
