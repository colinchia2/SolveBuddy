# SolveBuddy — build log

Newest first.

## 2026-12-30: live Library headline, Resume card, Stats that draws itself (pages only, no OTA)
- From the Buddy motion project (`00 Family/BUDDY_MOTION.md`, rules 15 to 21). Mock-up: `00 Family/design/dashboard-inspiration/solvebuddy-mockup/`. Games and the Solved screen left alone on purpose.
- **Library:** "What are we solving?" is now a live line about the week (`weekLine` in screens.js). Under it, one card for the puzzle you left most recently, imports too (`lastOpen` in home.js); hidden after 14 days. It rises once as one quick piece (0.35 s; never tile by tile, Colin 12/15), never on the way back from a game.
- **Stats:** `web/statsmotion.js` plays each card once as it scrolls into view, over a page that is already finished. A filter slides the highlight and moves the bars from their old height. Cards match the calmer screens (closes that backlog item).
- **Reduce Motion:** one rule at the end of common.css covers every page.
- Trap: imported puzzles open with `?import=<id>`, not `?pack=import&p=`.
- Check: `checks/library_stats_page.mjs` (needs `node web/server.ts` running).

## 2027-01-02 — Crowd Cannon is now "Tower Topplers"
- Colin picked the name. Only what he sees changed; files, folder (`CrowdCannon`) and saves keep the old name.

## 2027-01-02 — Crowd Cannon sound and saves (step 5)
- Sound effects and music made in code, a sound button, three saved games, erase behind "Keep my progress" and a 3-second hold. Earlier progress became game 1. Vibrations were already there.
- Claude can't hear it: how it sounds is Colin's call.

## 2027-01-02 — Crowd Cannon coins, stars, upgrades (step 3)
- Colin: "great, keep going". Coins each level (some even on a loss), 1 to 3 stars for keeping the reds far back, four upgrades: fire speed, strength, armor (survive a hit), coin bonus. Bought on the card between levels.
- Levels retuned for what an ordinary player owns by then (step 4's work, done here). Later fresh levels grow with your upgrades so they stay a fight.

## 2027-01-02 — Crowd Cannon levels (step 2)
- Colin on his phone: "it looks good! lets keep going". Nine levels, each with one new thing: sliding gates, red gates that halve your crowd, orange runners, two crates, three bosses (calls for help, ice shield, both). Three places: canyon, snowy forest, volcano. Level 10 and up are made fresh every play.
- Crate prizes: gold plane (air strike), lightning (fires faster), big guy (counts double). It remembers your level, and arrows go back to old ones. The Library tile shows the level.
- Each level's toughness is set by test players (`node tune.mjs write`): a good player wins in one or two tries.

## 2027-01-02 — Crowd Cannon in the Arcade (early version)
- Colin sent phone-game ad screenshots and asked for a version of Zombies like them. You drag a cannon, your guys are the bullets, gates multiply them. Colin on the canyon look: "this looks so much better. get it on my phone".
- Source and how-to: `Code/Personal/Games/CrowdCannon/README.md`. Its `node build.mjs` writes `web/crowdcannon.html` and `web/crowdcannon.js` (never edit those by hand). Rides in the starbattle page like the others.
- One level, no saves, upgrades or sound yet. Check: `checks/crowdcannon_page.mjs` (server running, site built).

## 2026-12-30 — Lemonade: tile shop, simpler workers, lines, 30-minute plan
- Colin picked idea B (big tiles) with one-word names. Each tile: name, a few plain words, now → next, one price.
- Workers were confusing (stars vs "faster" vs "carry"). Now only two choices: hire, or train. A star = faster AND carries more.
  Old saves get the money back for the upgrades that went away (`mend`).
- Counters can have 2, then 3 lines, all served at once. The crowd and the orders grow by themselves as you squeeze more.
- Vibrations: a tick when something changes hands, one step up when you walk into a circle (`tick`, `nudge` in bridge.js), firmer for money.
- Pace: about 1% at 15 min, 10% at 20, 37% at 25, done at about 30. `tune.mjs` finds the prices, `pace.mjs` checks them.
- Live the same day (172064a; GitHub took about 8 minutes). Save point: Colin is happy with it for now, and may come back to Lemonade or Zombies.
- Trap: run `checks/pages_smoke.mjs` (about 10 minutes) by itself. With other heavy checks going it stopped at 180 of 190; alone, all 190 passed.

## 2026-12-29 — Lemonade: circles on the floor
- Colin: make it clear how close you need to be. The floor now shows the exact reach of the pile, squeezers, counters and cooler:
  white = nothing to do there now, orange = go here, green = you're in it. Drawn from the same numbers the rules use (`REACH`).
- The "Start fresh" check read a date in local time and failed on a computer in Sydney time. It reads UTC now.
- Next: a clearer shop (two ideas for Colin to pick from) and maybe a slower ending: https://claude.ai/artifact/5DsyLzakp8prjK3ih4afUQ

## 2026-12-29 — Lemonade version 2
- Colin played v1: helpers too fast and sharing his upgrades, no control over workers, no limits, waits too long, hard to pause.
- Now: a Shop (You / Workers / Stand) instead of floor circles; workers start slow with their own upgrades and star levels; every
  table has a limit; customers get happy or mad; small steps instead of x10; pause and three saves (`lemonSaves`). Plus his "do
  them all": cashier, server, manager, new drinks, belts, cooler, umbrellas, music, Coffee break, Rush hour.
- Version 1 progress doesn't carry over (different numbers). Details: `Code/Personal/Games/Lemonade/README.md`.

## 2026-12-28 — Faster checks (publishing part waits on a GitHub permission)
- One Star Battle hint check was 11 of the ~14 minutes. It now runs in 4 parts side by side, so `node checks/run_all.ts` takes about
  3 minutes here. Nothing was dropped.
- That alone took publishing from ~14 minutes to ~6. Spreading the checks over 10 GitHub machines is also ready (local branch
  `faster-publishing-ready`), but needs Colin's sign-in to have the "workflow" permission. Optional now.

## 2026-12-28 — Lemonade in the Arcade (early version)
- Colin's fourth idea: squeeze a billion lemons. Drag a guy around, pick, squeeze, sell to the line, build, upgrade.
- Source and how-to: `Code/Personal/Games/Lemonade/README.md`. Link (private): https://claude.ai/artifact/3sGbhHrHCUGCnWPcfohn7S
- Colin: "initial version looks good", then "lets add it, yes". Its `node build.mjs` writes `web/lemonade.html` and
  `web/lemonade.js` (never edit those by hand); `web/three.js` is shared and written by ZombieGates. Rides in the starbattle page.
- Saves as `lemonSave` on the phone only. The Library tile shows how many lemons are squeezed. Not in the week or Stats.
- A test player reaches a billion in about 37 minutes. Check: `checks/lemonade_page.mjs`. Not tried on a real phone yet.

## 2026-12-28 — Zombie Gates: fast forward, stars, safer Start over
- Fast forward button (double speed, tap on/off, back to normal when a boss arrives). Stars for how many people you finish
  with: 2 stars = 25% more coins, 3 = 50%. Start over is only on the opening card and takes a 3-second hold.
- Found while rebalancing: just missing the shotgun made level 5 a wall. Levels are now set for a player one shopping trip behind.

## 2026-12-28 — Arcade section, with Zombie Gates (early version)
- Colin: put his action games in SolveBuddy so they're on his phone. The Library has an **Arcade** section under the puzzles.
- The game lives in `Code/Personal/Games/ZombieGates`. Its `node build.mjs` writes `web/zombies.html`, `web/zombies.js` and
  `web/three.js` here: **never edit those three by hand**. In the app it rides in the starbattle page, like the snakes.
- Saves on the phone as `zombieSave` (not in iCloud sync). Doesn't count toward the week or Stats.
- Check: `checks/zombies_page.mjs` (server running, site built). Next for the Arcade: the shop game.

## 2026-12-28 — Snakes: faces, Start over, Stuck card, frame
- **Faces:** the mouth flipped when a snake pointed up. Now the face is always upright: smile = fine, frown + crossed eyes = hurt or stuck.
- **Start over** sometimes took two tries: the twice-a-second save landed during the slide out and brought the old board back.
  It now resets at once, then slides in. Both games.
- **Stuck card (Snake Drop):** shows on the very move that makes a level unwinnable, with a knotted snake, Go back N moves and
  Start over. Every reachable board is worked out in small slices when a level opens, so each check is instant.
- **Frame:** a thick edge around both boards, so it's plain you can't leave.

## 2026-12-28 — Snake Drop: a solid way out, and hints that work after a break
- Colin: two hard levels felt impossible, Hint didn't help, and his tail went into the exit and then didn't.
- **Exit:** the head was blocked but a falling body passed through. Eight levels' stored answers needed that. Now it's a solid
  stone block until the last fruit; once open, any part of the snake touching it finishes. All 30 levels are still possible
  (`scripts/snake_resolve_drop.ts` stored new answers); `checks/snakes.ts` tries every reachable board.
- **Hint:** a reopened level only remembered 20 moves, so Hint could send you "back" to a board that was still stuck, then
  give the fresh-board answer. Snake Drop now saves every move; older saves get "Start again". Show me plays to the next fruit.

## 2026-12-27 — Two snake games: Snake Burrows and Snake Drop
- Colin asked for both after playing the mockup (https://claude.ai/artifact/4a4PLFqqmEoyn2STwP7ygL, source in
  `docs/design/snakes/`): "Perfect, go". 30 levels each, 10 Easy / Medium / Hard. Names are placeholders he hasn't confirmed.
- **Snake Burrows**: drag snakes by either end to the hole of their colour; stones, striped snakes, ice come in one at a
  time. His rules: solid blocks are gray (not green); swipes forgive a near miss of the snake or the hole; a flick keeps
  sliding until something stops it. **Snake Drop**: gravity snake; swipe or arrows; a fatal fall puts you back one move.
- Both pages are `web/snakes.js` (one canvas, drawn only while something moves) on the usual frame. Rules and solvers:
  `engine/burrows/`, `engine/snakedrop/`. Levels: `node scripts/snake_make_levels.ts` (~3 min, overwrites the packs).
- Vibration (Colin): light per move, firmer when a snake gets home, success when the level is done.
- In the app they ride in the starbattle page (bridge.js HOSTED), so no app update.
- Checks: `checks/snakes.ts` (in run_all) and `checks/snakes_pages.mjs` (hidden Chrome: `touch`, `burrows`, `snakedrop`).

## 2026-12-15 — Every list opens at once (cascade gone for good)
- Colin: Star Battle lists still cascaded tile by tile and he had to wait to tap. The 12/3 fix had kept a 30-tile
  cascade (~1 s), and the app's packed copy was from the morning before that fix. Now no pack row or level tile
  animates on its own (`sbTileIn`, `CASCADE` and `--i` gone from screens.css / home.js); the whole list slides in as
  one piece (`.gameview.enter`, 0.25 s), which never blocks taps or scrolling. All games share this list. The Import tab's own tile fade-in is gone too.
- Check: run_all "lists open at once: no tile cascades, the screen slides in as one piece in 0.25s, taps never
  blocked" (replaces the 12/3 cascade check; fails on the old code). Hidden Chrome: Star Battle Single, 300 tiles,
  0 animating, last tile tapped and opened (Expert #100) under 0.5 s after opening. run_all 75 PASS, pages_smoke PASS.
- Shipped: pages pushed, plus app OTA so the packed copy has it too (no new build).

## 2026-12-03 — Level lists open at once (no long cascade)
- Colin: with 300+ Star Battle levels, the pop-in cascade took ~10 s to reach the bottom and you couldn't tap a level
  until it appeared. Now only the first 30 tiles pop in (0.02 s apart, the last starts at 0.65 s); every later tile
  has class `now` (no animation) and is there at once. `CASCADE` in home.js; `.ptile` / `.ptile.now` in screens.css.
  All pack games share this list, so all got it. Timing change only, so no mockup.
- Check: run_all "level tiles: first 30 pop in, the last starts at 0.65s (under 1s), every later one appears at once".
  Measured in hidden Chrome: Single (300 tiles) all fully shown 0.1 s after opening; tapping the last (Expert #100)
  opens it. run_all all PASS, pages_smoke 0 FAIL. Pages only.

## 2026-12-03 — Artifact cleanup
- Colin asked to delete the artifacts used only for quick decisions. All 29 SolveBuddy mockup / try-it / checklist
  artifacts are gone (iPad, hints, Five Letters, Star Battle, Stats, Three Tabs, Streak Pop-up, 10/27 check…). Kept:
  the original "SolveBuddy" design (10/22, the family handoff links it). Older artifact links in this log and the
  primer no longer open; the decisions are written here and the mockup HTML is in `docs/design/`.

## 2026-12-03 — Streak pop-up for the week's first three puzzles
- Colin: when a puzzle counts toward this week's streak, show that first. Mockup
  https://claude.ai/artifact/NsU1paGUWNuftCuj83ETQv (`docs/design/streak_popup_mockup.html`); approved, plus "tap
  outside closes it, no ×".
- `streakPop()` in celebrate.js: right after a solve is logged (newest log entry under 15 s old, so replays never show
  it), if this week's count is 1–3, the week's three-part ring fills a third ("1 of 3 this week" / "2 of 3"); the 3rd
  closes it with a tick and burst: "Streak kept!" (or "Streak started!" at week one). Keep going / Nice, or a tap on
  the dimmed screen, closes it; a tap on the card itself does nothing. `celebrate()` keeps the Solved card hidden until
  then (then it rises with no wait). Five Letters misses and Block Drop game overs call it on their own. 4th+: nothing.
- Checks: pages_smoke "Streak pop-up: 1 of 3 → Solved · 2 of 3 → Solved · Streak kept! → Solved · none → Solved". Older
  page checks skip the pop-up (`SB_NO_STREAK_POP`, set by the test's newContext unless `streakPop: true`).
  run_all all PASS, pages_smoke 186 PASS.

## 2026-12-03 — Three tabs: Library · Stats · Import (Packs tab gone)
- Colin: Packs only repeated Library, and "Get more packs" looped back to the same list. Mockup (real screens):
  https://claude.ai/artifact/9WbHxk6tfCnXDQQkNPYxyR (`docs/design/three_tabs_mockup.html`), approved ("good, go").
- Pages: no "Get more / More … packs" link on a game's packs or a pack; the browser tab bar is three wide.
  `packs.html` is still built and packed, only so an older app copy (with the Packs tab) still opens it.
- App (`~/dev/SolveBuddyApp`): the Packs Tab.Screen is gone; a page asking for a tab that isn't there (old "Packs") is
  ignored (`TAB_NAMES`). OTA, fingerprint a8d890c0 = build 4, unchanged. `scripts/pull-pages.mjs` now reads
  `~/Code/Buddies/SolveBuddy/_site` (it still pointed at OneDrive from before the Mac move).
- Checks: pages_smoke "no Get more link, tabs Library · Stats · Import". All PASS.

## 2026-12-03 — Five Letters: buttons on top, Rapid fire, a letter hint
- Colin picked option A of https://claude.ai/artifact/WYGz8LtY3fn8rwBp9jmnUA (`docs/design/fiveletters_settings_mockup.html`).
- Hint, Next word and All words moved to a slim row under the title (`.dock.top`); a gear top right opens Game settings;
  the keyboard ends the screen. The hint card sits just above the keyboard (placed from the keyboard's real position)
  so the ringed key shows; sideways iPad keeps its own spot. Upright iPad: slim top row and the board at 0.78 so the
  keyboard still fits.
- Hint is now one step: `hintLetter()` in engine/fiveletters/game.ts gives a letter in the word you haven't found
  (not green/orange, not given before, in word order) and rings its key blue (`s.given`); once you have them all, it
  says where one goes (old faint-letter way, `s.shown`).
- Rapid fire (Game settings, off by default, saved as `rapid` in `solvebuddy.fiveletters`): no flip, no wait; a guess
  colours at once and the next row takes typing straight away. Wins still celebrate.
- Checks: run_all "Five Letters hint: T, then L, then spot 1, then nothing"; pages_smoke top bar layout, hint letters +
  ringed keys, Rapid fire. All PASS.

## 2026-12-03 — Tap the streak on Library
- Colin: tap "6 weeks" on the home screen and land on the streak detail.
- The streak is now a button (same look, dims on press, a "pick" buzz). `openStatsView("week")` in bridge.js leaves the
  same note "See your hints" uses (`{ view, when }`) and switches to Stats (app) or goes to stats.html (browser); Stats'
  `openFromNote` opens "Your streak" and uses the note up. Pages only.
- Checks: pages_smoke "Library streak tap opens Stats on Your streak, and Stats opens plain afterwards" and "Streak tap
  in the app". run_all all PASS, pages_smoke 182 PASS.

## 2026-12-02 — Many more Star Battles
- Colin: "at least get it up to like 200 … is it crazy to have 100 of each?" Single is now 100 Easy, 100 Hard and
  100 Expert (was 10/50/10). Double went from 10 to 50 (all Expert).
- Triple is now two levels, like Single: **Hard** (the original 10 + 40 more, no What if, same file
  `starbattle12-triple-expert.json` so old saves keep their numbers) and new **Expert** (50, every one needs What if,
  `starbattle12-triple-whatif.json`, pack key `triple-expert`). The new Expert ones have quick hints (slowest ~45ms), so a
  phone gets the same hints.
- How: `fill_pack.ts starbattle easy|hard|expert 100`, `starbattle_make_double.ts 50`, 40 minutes ×6 of
  `starbattle_triple_candidates.ts` (1735 candidates), then `WANT=50 LEVEL=hard|expert starbattle_make_triple.ts`.
  The Triple picker now tops up instead of rebuilding, and Hard prefers graded-Hard puzzles with the most tricks.
- Checks: run_all Easy/Hard/Expert 100 different, one answer, right grade; Double 50 different; Triple Hard + Expert 50
  each with the right What if rule; route hints now also cover Hard and Triple Expert. pages_smoke: Single 300 tiles,
  Hard #100, Triple lists Hard, Expert (100), Expert #50 draws 12×12. run_all 73 PASS, pages_smoke 180 PASS.

## 2026-12-02 — Every game counts toward the week
- Colin: he finished a game Wednesday but Wednesday showed nothing on Stats. Cause: Five Letters, Groups and Block Drop
  never wrote to the solve log, so the week and streak never saw them. The day maths was fine (phone's local days).
- Fix (pages only): `logPlay(g, ms)` in bridge.js logs `{ g, x: 1, ms }`. A Five Letters word counts won or missed (not
  a replay); a cleared Groups board counts; a Block Drop game over counts. `x` entries count in allSolves() (week,
  streak, week detail, which names them via EXTRA_GAMES) but stay out of solves() (per-pack stats, ticks, best times).
- Old plays of these games had no time stamp, so today's earlier word can't be added back.
- Checks: run_all "every game counts toward the week"; pages_smoke "the won word counts toward the week, the replay
  doesn't". run_all 72 PASS, pages_smoke all PASS.

## 2026-11-11 — Star Battle: one-star Hard level (50 puzzles)
- Colin: "a lot more hard one star star battles". He chose a new Hard level between Easy and Expert, 50 puzzles.
- Hard = 8×8, one star, needs a group move ("2 regions, 2 rows" etc.) but never a What if. Of 6 tries per slot the one with
  the most group moves is kept. Made with `node scripts/fill_pack.ts starbattle hard 50` (re-run with a bigger number to add more; numbers never change).
- `packs/starbattle8-hard.json`; listed in bridge.js GAMES (Starter – Single: Easy, Hard, Expert) and starbattle.js packs.
- Checks: run_all "SB Hard pack" (50 different, one answer, graded Hard, hints solve all with no What if); pages_smoke "Single lists Easy,Hard,Expert" (Single pack tile count 20 → 70). run_all 71 PASS, pages_smoke 178 PASS.

## 2026-11-10 — Five Letters: numbered words + All words
- Colin: a way to see old words instead of always a random one. Mockup https://claude.ai/artifact/E95zCsU8kvcvSLx3REgGLo
  (`docs/design/fiveletters_all_words_mockup.html`); approved ("do it").
- Built (pages only): `packs/fiveletters-words.json` answers shuffled once into play order (word #n = answers[n-1];
  add new words at the END so numbers never change). Words play in order; "New word" → "Next word" (next unplayed);
  new "All words" sheet (played / won / average tries, then every number: green tries, grey missed, blue playing).
  A finished word opens read-only ("Play it again" / "Back to all words"); a replay doesn't touch the record.
  Results saved in `solvebuddy.fiveletters` `results`. Old totals and streak kept; a half game from before is dropped.
- Small change from the mockup: All words is a tall bottom sheet with a close button (not its own screen), so the
  app's back button still leaves the game.
- Check: pages_smoke "Five Letters numbered words". run_all 68 PASS, pages_smoke 177 PASS.

## 2026-11-10 — Restart can keep the clock
- Colin: Restart shouldn't have to reset the timer. Mockup https://claude.ai/artifact/MmG5qTxiQED62DkE69zCg2
  (`docs/design/restart_keep_time_mockup.html`); approved, switch on by default.
- Built (pages only): "Start over?" has a "Keep my time" switch ("The clock carries on from m:ss"), remembered under
  `solvebuddy.keepTime`. On: the board clears, the time and hints used so far stay. All five games with Restart
  (`bridge.js` moreMenu `now` / `onRestart(kept)`).
- Known gap: a kept time on an empty board isn't saved if you leave before making a move (the games only save a
  board with marks on it).
- Check: pages_smoke "Restart keeps the clock" (every game, on and off). run_all 68 PASS, pages_smoke 176 PASS.

## 2026-11-10 — Star Battle: Try it
- Colin: a button that saves the board so he can test a what-if, then jump back if it fails, with the first move
  marked. Mockup https://claude.ai/artifact/GiHqp1CCAr8aoXbt31cupg (`docs/design/try_it_mockup.html`).
- Decided (Colin): going back leaves the tried cell as it was (no auto × or star), with a red dashed ring and "That
  didn't work", the same whether the first move was a star or an ×.
- Built (pages only): Game settings "Try-it button" (off by default). "Try from here" sits between the timer and the
  star count; trying shows a floating bar (Trying from m:ss · Go back · Keep) and a blue frame; the first move gets a
  blue ring + "1st". Undo stops at the saved board. The ring clears when you tap that cell or start a new try. The
  clock never stops. The try survives leaving the puzzle (saved with the game). The bar and note float, so the board
  never moves.
- Check: pages_smoke "Try it" (off by default, ring, Undo stop, Go back for a star and an ×, Keep, board never moves).
  run_all 68 PASS, pages_smoke 175 PASS.

## 2026-11-10 — App opens on weak signal: fonts ride inside the pages
- Colin: the app wouldn't load on low data / no service. Cause: every page linked Google Fonts in its head, and on weak
  signal the web view held the page blank waiting for it (no signal at all fails fast, so it loaded then).
- Fix (pages only): `fonts/` holds Google's own latin files (Bricolage, Inter; variable, one each). `build_site.ts`
  swaps the Google link for an inline @font-face in every app page and refuses to build one that links out to http(s).
  The website (`web/`) keeps the Google link. Pages grew ~170 KB each.
- Check: run_all "app pages carry their own fonts and load nothing from the internet" (it runs the build). 68 PASS;
  pages_smoke all PASS.
- Not done (needs an app build, ask Colin): app.json `fallbackToCacheTimeout` 3000 makes launch wait up to 3 s for an
  OTA check on weak signal; 0 would skip the wait.

## 2026-11-09 — Save point: the 11/5 voice note is done except the snake game
- Colin checked everything on phone and iPad: "everything looks good". What shipped is in the 11/5 and 11/6 entries
  below (iPad numbers, pencil marks, Sudoku walkthroughs, Star Battle routes, Nonogram clue bar, Five Letters, Groups).
- Backlog: the snake game is Next up #1; Five Letters and Groups on the Stats tab added (optional); the hosting clean-up
  item now waits on an app update that lists the two new games; the new hint rules are under "Decided".
- Mockups from this chat: hints https://claude.ai/artifact/MQeXLRWBCVfXdC4fo1Jnpa, iPad numbers
  https://claude.ai/artifact/R1xcmvcHVh3TovdYj2qK7s, Nonogram https://claude.ai/artifact/2cBQtSbB2MeLzEXr5znJNo, Five Letters
  https://claude.ai/artifact/815yFdPy1tvKmMJmkE8zb2, Groups https://claude.ai/artifact/VXRHLipgS4hsHdEqGSAUqM.
- Gotchas: this Mac's default Node is 20, so use `fnm exec --using=24`. GitHub's Pages step can fail on its own; a
  "re-run failed jobs" then fails on two `github-pages` artifacts, and a fresh push fixes it.

## 2026-11-06 — Five Letters and Groups (pages only, pushed)
- **Five Letters**, mockup https://claude.ai/artifact/815yFdPy1tvKmMJmkE8zb2. Colin chose green and wanted fun letters: pop as you type, flip one at a time, bounce wave on a win, row shakes on a bad word. A random word on open (a half-played game resumes). `engine/fiveletters/game.ts`, `web/fiveletters.*`, `packs/fiveletters-words.json`: 884 answers (common words from google-10000-english, no swears) and 8,636 guesses (ENABLE, public domain); not Wordle's own list, on purpose. Own stats in `solvebuddy.fiveletters`, not on the Stats tab yet. Hint reveals one letter.
- **Groups**, working mockup https://claude.ai/artifact/VXRHLipgS4hsHdEqGSAUqM. He makes his own groups in the app, seen in the real world. `engine/groups/game.ts`, `web/groups.*`. Bottom bar: Groups, Words, Create game; search and filter top right on each; tap a word to see every group it's in. Yellow, green, blue, purple = easy to tricky. 4 to 8 words a group; a game deals 4 from each of 4 groups. A word in two groups is a trap; `deal` retries until the board has exactly one answer (`answers`). Saved games point at live groups. Five starter groups to edit or delete. Saved in `solvebuddy.groups`, synced by iCloud (last change wins, so editing on both devices at once loses one side). Not on the Stats tab yet.
- Both ride inside the starbattle page (bridge HOSTED, build_site HOSTS), so no app update.
- pages_smoke now blocks web fonts: a slow font download kept hanging page loads.
- Next: the snake game (own name and look).

## 2026-11-06 — Nonogram clue bar on iPad (pages only, pushed)
- Colin: the bar slid up over the bottom rows while the right side sat empty. Mockup approved: https://claude.ai/artifact/2cBQtSbB2MeLzEXr5znJNo
- `web/nonogram.html`, iPad only: sideways the bar sits in the right column above the buttons, with bigger numbers; upright it's a slim row between the board and the buttons. It fades in rather than sliding up. iPhone unchanged.
- Gotcha: GitHub's Pages step failed on 707af2f ("Deployment failed, try again later"), and "re-run failed jobs" then fails on two `github-pages` artifacts. A fresh push is the fix.
- Checks: run_all 1 new, pages_smoke 2 new (sideways, upright).

## 2026-11-06 — Star Battle hints head for the next star (pages only, pushed)
- Colin: "always going to the next star", and worried hints pile up. Mockup section 9: https://claude.ai/artifact/MQeXLRWBCVfXdC4fo1Jnpa
- `engine/starbattle/route.ts` (new): `starHint` wraps `hint`, finds the shortest route to a star (easy moves, or one What if then easy moves; 500 ms budget) and walks it. Over 5 steps it asks first: "Walk me through it" or "Just show me the star". With no short route it asks once, then gives normal rule-out hints until the next star. Mistake hints are unchanged.
- Results over all 40 puzzles: Expert 8×8 1.64 hints a star (91% in one hint, worst 21); Double 1.90 (93%, worst 41); Triple 1.09 (99%, worst 15). The worst stretches barely moved: real Expert logic with no short route.
- Hint count stays in thirds in both games: first step = Nudge, last = Show me, between = Explain, so any walkthrough adds up to 1. Corrects the 1/n count pushed earlier today.
- Checks: `checks/starbattle_route.ts`; pages_smoke route check replaces the old What if check.

## 2026-11-06 — Killer hints go step by step (pages only, pushed)
- Colin approved the mockup: https://claude.ai/artifact/MQeXLRWBCVfXdC4fo1Jnpa. His rules: every hint stands alone, starts by pointing somewhere ("Look at this cage"), says what we know before using it, gives every ruled-out way or square its reason; no cell codes, no plus-sign sums; blue box = answer, red box = blocker, red × = ruled out.
- `engine/sudoku/walk.ts` (new): `cageWalk`, `squeezeWalk` build `hint.walk` steps from the real board. `web/sudoku.js` `advanceWalk`: Next moves through, the last step places the number, the whole hint counts as 1. History: first step = Nudge, last = Show me, between = Explain.
- Done: every Sudoku hint type in every pack (3,551 walkthroughs when played by hints). Rule-out hints end by writing pencil marks instead of placing a number (`writeHint`). Y-wing stays two hints. Nudge, Explain, Show me only remain in code for hints with no walkthrough; none do today.
- Checks: `checks/sudoku_walk.ts` plays every Killer pack against his rules; pages_smoke walkthrough check replaces the old S15 chip check. `sudoku_variants_snapshot.ts` now ignores `walk`, and its hash didn't change, so the hints themselves are the same.
- Next (Colin's order): Star Battle (head for the next star, 5-step limit, "Just show me the star"; test numbers in the mockup's section 9), Nonogram on iPad, new games.

## 2026-11-05 — Sudoku hints leave pencil marks alone (pages only, pushed)
- Colin: a hint saying a pencil mark is wrong gives the answer away ("having wrong pencil marks is fine"). He often marks "1" in two cells to mean "the 1 is in one of these"; the hint read that as "this cell is a 1".
- `engine/sudoku/hint.ts`: pencil marks are never flagged or cleared; marks that leave out the answer are silently not read. A wrong number is still flagged first.
- A lone mark isn't read unless a real trick proves it (`hint` wraps `read`). Hints still write lone marks and place the number on the next hint, so a trick and its number stay two hints.
- `sudoku_snapshot.sha256` updated: 2 of ~7,800 classic hints now reach the same cell and number by a different route (box vs column).
- Checks: run_all 4 new pencil mark checks replace the old "flagged first" one.

## 2026-11-05 — Sudoku numbers on iPad (pages only, pushed)
- Colin: on iPad the numbers looked like pencil marks. His screenshots: numbers about 2/3 of their intended size; the squares and cage sums were right. Mockup: https://claude.ai/artifact/R1xcmvcHVh3TovdYj2qK7s (approved, "looks good").
- Not reproduced: Chrome and desktop WebKit draw it correctly, and this Mac has no iPad simulator, so the exact cause is unproven. Likely CSS zoom on `.zview` not reaching text in the cells on a real iPad.
- `web/sudoku.html`, iPad only: the board scales by `transform: scale(var(--bz))` instead of zoom (margins keep its layout size); Center and Corner marks 8px. iPhone unchanged. Star Battle and Shikaku still use zoom.
- Checks: run_all 1 new, pages_smoke 2 new (sideways, upright: numbers' share of the square, far corner tappable). Colin still has to confirm on his iPad.

## 2026-11-02 — Start fresh: solved puzzles cleared, streak kept (pages only)
- Colin: clear every solved puzzle so he can solve again with hints and get real stats, but keep his 2-week streak and Block Drop scores. Done once; how-to in `docs/START_FRESH.md`.
- Not a delete and not a script: there's no server, and iCloud merges the solve log as a union, so a deleted solve comes back from the other device. Instead a cutoff, `FRESH_AT` (bridge.js, 11/2): `solves()` hides older solves everywhere; `allSolves()` keeps them for the streak, the week box and logSolve; half-done games from before it are dropped. Block Drop, settings, imports untouched.
- Checks: `SB_FRESH_AT` overrides the cutoff (pages_smoke sets 0 everywhere, since its data uses made-up old dates). New checks: run_all "Start fresh" (56 PASS), pages_smoke "Start fresh" (old solves hidden, streak still 2 weeks, Block Drop kept, a new solve counts).
- Pushed c49f43e; confirmed live on GitHub Pages (app/home.html carries the new cutoff).

## 2026-11-02 — iPad: Library, Packs and Import use the whole width (pages only)
- Mockup: https://claude.ai/artifact/BLituBXhDCeNySmrSmMSmy. Colin: "this mockup looks great, lets do it".
- home/packs/import.html: `.phone data-tablet="wide"` (like Stats). screens.css "iPad Library, Packs and Import": game tiles 3 across; a game's packs 2 across; a pack's numbers 10 across (sideways the levels sit 2×2, 5 across); Packs + Import cards 4 across (3 upright); New import 340px wide; pop-up sheets max 560px; Import's steps max 640px; the header strip spans the screen (Stats too). Every iPhone rule untouched (all under html.tablet).
- Checks: pages_smoke "F1 iPad upright" now measures Library 3 / pack 10 / Packs 3 a row and Import full width (replaced "Import shows the phone layout scaled"); 166 PASS; run_all 55 PASS.

## 2026-11-02 — "See your hints" on a finished puzzle + Sudoku grey-out keys (pages only)
- Mockup: https://claude.ai/artifact/AhfPBjChSm6HggFEDsrKLD. Colin: "go".
- Finished puzzle from the Library (celebrate.js solvedBar, all games with hints): if any solve of that puzzle used hints, the pill becomes a button "Solved in m:ss / See your N hints ›" → openSolve(newest solve with hints) → Stats opens it. No hints = the plain pill as before.
- Sudoku setting "Grey out a number once all 9 are placed" (`settings.done`, on by default, synced with the other settings). Counts what's on the board, right or wrong; the key fades and is disabled, typing it does nothing, notes too; erase one and it comes back.
- Checks: pages_smoke "Finished puzzle with hints", "Sudoku grey-out", "the close carries the solve" (166 PASS); run_all 55 PASS.

## 2026-11-02 — Fixes: "See your hints" landed on Library; replay bar covered the board (pages only)
- Colin tested on the phone: the Solved card's "See your hints" went to Library and stayed; the replay bar sat on top of the board's first rows and cut the trick name ("Only sp…").
- Cause 1: each web view's copy of storage catches up late, so Library never saw the note. Now the solve rides along with the close (`left.openSolve`, bridge.js whereLeft); home/packs/import pass `left` to `hopToStats`; Stats keeps looking for 3 s and only opens once the solve itself has arrived.
- Fix 2: the bar now sits in the page flow in place of the game's header + timer row (both hidden while replaying). Title "Hint i of N", under it "trick · at m:ss"; second row ‹ Nudge Explain Show me ›.
- Checks: run_all "See your hints hands the solve over" (55 PASS); pages_smoke "Hint replay … board clear of the bar" (163 PASS).

## 2026-11-01 — Hint replay: tap a hint, see the board and the card as they were (pages only)
- Mockup: https://claude.ai/artifact/XLb4R3AJPcqALtAwC2obDP. Colin: "mockup looks good!" (sync confirmed working the same evening).
- bridge.js: each new hint-log entry gets an id `r`; a frame { board, hint } is kept in `solvebuddy.replays` (this device only, not iCloud; newest 400). Taken a microtask later (Sudoku sets s.hint just after hintStep). `REPLAY` (?replay=<solve at>&i=) makes saveGame/logSolve/clearSaved/saveFinal no-ops and adds html.replaying.
- web/replay.js: the bar (Hint i of N, at m:ss, the trick, Nudge/Explain/Show me as far as you went, ‹ ›). Each game: `replaySource(() => ({ board, hint }))` + `startReplay(apply)` right after its puzzle loads. The board is shown as when you asked; the card steps through levels (Show me shows the card, not the move made).
- Stats: hints with a frame on this device are tappable (not imports) → openGame(?pack&p&replay&i).
- Bug caught by the checks: the hook first landed between `if (!importId) load()` and its `else`, so every normal puzzle also ran the import path. run_all "hint replay wired" now guards it.
- Checks: pages_smoke "Hint replay" (163 PASS), run_all "hint replay wired" (54 PASS).

## 2026-11-01 — Fix: "See your hints" did nothing in the app
- A game page can't switch tabs in the app (only tab pages post "tab"). Now: note + close the game (goHome); the tab page it lands on calls `hopToStats()` in sbRefresh and switches to Stats, which opens the puzzle. Check: pages_smoke "See your hints in the app" (162 PASS).

## 2026-11-01 — Hint history per puzzle + Stats on iPad at full width (pages only)
- Mockup: https://claude.ai/artifact/WXwAwjjzrB2jcyssiCABFs. Colin: "Go on both".
- Hint history: `hintStep` (bridge.js) now also keeps `hd.log` = [{ t: ms into the puzzle, k: trick, n: 1 Nudge / 2 Explain / 3 Show me }] (every game times a puzzle as (pausedAt ?? now) - started). Solves from before 11/1 have no log and show "before hint history". Text of each hint is not kept, only the trick.
- Stats "How you use hints" ends with "Your puzzles with hints" (newest first, 40) → one puzzle: kpis, a start-to-solved line with a dot per hint (darker = further), each hint with Nudge/Explain/Show me. "‹ Hints" goes back to the list.
- Solved card: "See your hints" when hints were used → `openSolve(at)` leaves `solvebuddy.openSolve` and switches to the Stats tab (app) / goes to stats.html (browser); Stats opens that puzzle (note must be < 60 s old).
- iPad: stats.html `.phone data-tablet="wide"`: not the scaled phone; up to 1120px, cards two across (week, filter, section names, speed and tips full width); detail screens too. --safetop is multiplied back by --pz there.
- Checks: pages_smoke "Hint history" (real Shikaku solve by hints → Solved card → Stats), "Stats hint list", F1 iPad upright now includes Stats (161 PASS); run_all "hint history" (53 PASS).

## 2026-11-01 — "When you play": tap a weekday to see its puzzles
- Colin (screenshot of Mon 15): tap Mon → every Monday's puzzles, newest first, by date, with the time of day and solve time. Tap again closes. Check in pages_smoke (159 PASS).
- Next (mockup first): hint history per puzzle (needs each hint saved with when it happened; old solves have no detail) and iPad Stats using the full width. Sync: waiting on Colin's status-line screenshots.

## 2026-11-01 — Stats detail screens: every card opens its own page (pages only)
- Mockup: https://claude.ai/artifact/34Nyu3RKJkLN5ZdvCsLJ76. Colin: "Lets do these".
- `web/statsdetail.js`: Your streak (each day this week + 12 weeks), How much you play (week bars + by game/pack), Every day you played (heat map with counts, longest run, busiest days), When you play (clock + weekdays + fastest time of day vs the pack's usual), Your favourites (every pack ranked), How fast you are (one pack: every solve, best star, usual line, trend, fastest 5), What you're good at (each level: n of total, usual, % no hints, badge), How you use hints (no-hint share by week, Nudge/Explain/Show me, tricks with "Still learning"/"Got it" = asked in last 14 days, most hints), How to get better (all tips, "Open <game>" buttons).
- stats.js: cards carry `data-open` + a corner arrow; `view` state; "‹ Stats" returns to the same scroll spot; tapping the Stats tab again = back. Filter carries over (the streak always counts every puzzle).
- Check: pages_smoke "Stats detail screens" (all 9 open, filter carries, back works). 158 PASS, run_all 52 PASS.

## 2026-11-01 — iCloud status line on Stats (Colin: build went through, but "the stats dont match")
- Bottom of Stats, in the app only: "iCloud sync on · N kept in iCloud · sent … · from your other device …" (or "not in this version of the app"). Tap = send everything again (`sbResync`). Kept in `solvebuddy.syncInfo` (not synced).
- Next: Colin reads the line on both devices; that says which half is stuck (no SB_CLOUD = build/native; never sent = page; sent but never from the other device = iCloud delivery).

## 2026-11-01 — iCloud sync: same stats on iPhone and iPad (pages pushed; app side committed, NEEDS A BUILD)
- Colin: "Lets do icloud" (over a manual copy-code button). No account, no server: Apple's iCloud key-value store (same Apple ID, 1 MB).
- Pages: `web/sync.js` (imported first by bridge.js). Merges per key: solve log = union (once each); finished boards = union; Block Drop = higher best/lines/played (half-done game stays local); settings, Water Sort look, imports = newest wins (`solvebuddy.syncAt`). Half-done puzzles are NOT synced. Runs only when the app sets `window.SB_CLOUD`; sends `{type:"cloud", key, value}`; `window.sbCloud(changes)` merges live + calls sbRefresh.
- App (`C:\dev\SolveBuddyApp`): local module `modules/solvebuddy-cloud` (Swift, NSUbiquitousKeyValueStore: getAll / set / onChange; same shape as CheckBuddy's checkbuddy-scroll), App.js wiring (SB_CLOUD before each page, "cloud" messages saved, other device's changes to every open page), app.json entitlement `com.apple.developer.ubiquity-kvstore-identifier` (EAS turns on iCloud for the App ID). check-build.mjs checks both. Not compiled yet (no Mac): the build is the first compile.
- Check: pages_smoke "iCloud sync" x3 (two pretend devices merge to the same solves; an open Stats page redraws; off in a plain browser).
- Build 3 failed (11/1): "Synced capabilities: No updates", so the profile had no iCloud. EAS only turns iCloud on from `com.apple.developer.icloud-container-identifiers`; added it empty (key-value only, as Xcode writes it). App `next build`.
- Size note: the solve log is the biggest key (~150 bytes a solve; 1 MB = ~6,000 solves). Trim old hint detail if it ever gets close.

## 2026-11-01 — iPad: Block Drop gets a tall-well layout (pages only; a contained build) — every game now has an iPad layout
- Before/after: https://claude.ai/artifact/5y153h8NjCpHgtfSMda6s3. Colin: "Go".
- `data-tablet="blocks"` (its own layout, not the split one): the well is CSS-zoomed to fill the height (--wz from blocks.js fitTablet); panels zoom 1.6. Sideways the title, timer and panels sit right of the well in two columns. Swipes are in screen px, so they feel the same.
- Check: pages_smoke "F1 iPad Block Drop sideways" + upright well size, all on screen.

## 2026-11-01 — iPad: Water Sort gets the big layout (pages only; a contained build)
- Before/after: https://claude.ai/artifact/SNCdVxb1uVkxeTvCGmZh5H. Colin: "go".
- The tubes are CSS-zoomed to fit the board area (about 2x); the pour divides its screen measurements by that zoom. Sideways it keeps 120px clear above the tubes so the tilted tube stays on screen.
- Check: pages_smoke "F1 iPad Water Sort sideways" (tube size, stream lands in its tube, tube on screen) + upright tube size; the "phone layout scaled up" check now uses Import. Still to do: Block Drop.

## 2026-11-01 — iPad: Nonogram gets the big-board layout (pages only; a contained build)
- Before/after: https://claude.ai/artifact/3swUYrhS4QkdVy7uzsuhow. Colin: "go".
- Nonogram's board is drawn bigger on iPad (clue text and squares scaled by the tablet board size), not CSS-zoomed, so its own pinch-zoom and taps keep working.
- Check: pages_smoke "F1 iPad" now includes Nonogram (677px sideways, 735px upright; was ~345). Still to do: Water Sort, Block Drop.

## 2026-11-01 — iPad: Shikaku gets the big-board layout (pages only; a contained build)
- Colin's iPad screenshot: Shikaku was the phone layout, small in the middle. Before/after: https://claude.ai/artifact/ED8gWN5dMh6sToi1z7Fqw5
- `shikaku.html` `.phone data-tablet="split" --base:356` (Star Battle's layout); `common.css` zooms `.sview` by `--bz` like `.zview`; `shikaku.js` draws the board at 356 on iPad (the stage is short sideways). iPhone unchanged.
- Check: pages_smoke "F1 iPad" now includes Shikaku (667px sideways, 724px upright). pages_smoke 151 PASS, run_all 52 PASS.
- Still small on iPad: Nonogram, Water Sort, Block Drop (one at a time, mockup first).

## 2026-11-01 — New Stats page + weekly streak + hint detail (pages only; a contained build)
- Colin picked parts of 3 mockups; the mix: https://claude.ai/artifact/JAatyGmA8Z7BigUnQhP4vd. Order: this week, a filter (All or one puzzle) that changes everything below, how much you play (weekly bars by game, days-you-played grid, when-you-play clock, podium of top 3 packs), how fast (bar fastest-to-slowest, star = best, line = average; "Getting faster?" lines), good at (level tiles per game; one puzzle = pack-by-pack table), hints, tips.
- **Weekly streak:** a week (Mon-Sun) counts at 3 puzzles, any days (`WEEK_GOAL`, `streaks()` in screens.js). Home pill says "N weeks", the Solved card "N-week streak". Each day's ring fills a third per puzzle in the game's colour.
- **Hint detail:** every game now saves `hd` = { steps: [asked, reached Explain, reached Show me], tricks } (`hintStep` in bridge.js) in the saved game and the solve log. Old solves have none, so "How far you go" and "Tricks" fill from new hints only.
- **Tips:** plain rules in stats.js `tips()` (next level, most hints, not played lately, not tried yet). No AI.
- Checks: run_all "weekly streak", "hint detail", "hint detail saved by every game"; pages_smoke 3 Stats checks (empty, full, filter). pages_smoke 151 PASS.
- Still open from 11/1: syncing phone and iPad (its own chat); some game boards small on iPad (Colin's Shikaku screenshot), next.

## 2026-11-01 — iPad: tab pages start below Apple's top tab bar (pages only; a contained build)
- Colin's iPad screenshots: on Library, Packs, Stats and Import the face and title sat under the tab bar. On iPad, Apple draws the bar at the TOP; the pages only made room at the bottom (`--tabbar`).
- `web/bridge.js`: on iPad tab pages (`--tabbar` > 0), the top room = the clock + `TOP_BAR` 44, divided by `--pz` (the scaled phone layout); the bottom keeps 24 for the home bar; html gets `topbar`. Game pages and iPhone unchanged.
- Before/after: https://claude.ai/artifact/XwM38c38MFF47HeyRQfgU8. Check: pages_smoke "iPad tab pages start below the top tab bar" (8 tab pages both ways up at 79-84, a no-tab page unchanged). run_all 49 PASS.
- Colin's other 11/1 asks, one at a time: stats page mockups + a weekly streak (next), syncing phone and iPad (needs accounts + a server: its own chat).

## 2026-10-29 — Frozen after coming back (app shell, OTA waiting)
- Colin: app frozen after leaving it a while (same in CheckBuddy). iOS can shut a web page down in the background.
- App `f9bce34` (App.js only): a page starts over when iOS says it was shut down, or when it doesn't answer a ping
  within 2.5 s after 60 s+ away (a hidden tab is pinged when you next open it). Starting over = a fresh web view,
  not reload() (reload would fetch from GitHub Pages and fail offline). Bundles; fingerprint `a84cce9c…` = the iPad
  build on Colin's phone, so OTA. **OTA run by Colin 10/29, live on his phone.** Long-away test pending (he'll report any freeze).

## 2026-10-27 — Colin's checklist round (pages only)
- Checklist https://claude.ai/artifact/3VEN9gjNrLCxQdZEwXPKvU (db `checks`): 4 doesn't (s8, s10, s18, pp), 2 maybe (s12, s13).
  s18 turned out fine (he found Settings › This puzzle); s13's "coming later" = S16 hint review, on the backlog.
- **S8:** clashing corner marks really turn red now: `.cell .cn` (blue) came after `.cn.bad` and won; now `.cell .cn.bad`.
  The page check reads the actual colour, not the class.
- **S10 again (Colin's layout):** corner marks in order, smallest first, 3 per corner: top right, then bottom left, then
  bottom right (sudoku.js `CORNER_SPOTS`); top left stays free for a cage sum; Center marks unchanged.
- **S12:** no line under the Shikaku board at all (`#tip` hidden); the patch's own look says what's wrong.
- **Pictures:** Killer cages (dashed, sums) and Thermo lines drawn in preview.js (`extras`), so the Resume / View solved
  card has them too. In the pack thumbs a Sudoku's numbers are dots and sums are left off (phones push tiny text up to a
  minimum size and it spilled out of the cells). Nonogram's thumb: empty grid with clue strips (`nonoClues`).
- Settings rows (`.opt`) get padding so a wrapped label isn't squashed.
- Checks: run_all 49 PASS; pages_smoke 147 PASS.

## 2026-10-27 — Pack pictures, option C (pages only)
- Colin picked C (mockup "Pack pictures"). Every pack row in the Library (Star Battle, Sudoku, Shikaku, Nonogram;
  Water Sort has one pack and opens straight in) shows its first puzzle as it starts, via preview.js boardPreview with
  an empty board, shrunk to 52px (`.pthumb`, CSS zoom), plus a size sticker in the game's colour (`.psize`). Never the
  answer, never your progress (that stays in the ring). Old last-solved thumbs (nonoThumb/shikThumb) are gone.
- Checks: run_all 49 PASS; pages_smoke 147 PASS (new: every row has a picture and a size sticker).

## 2026-10-27 — LinkedIn screenshots removed; pack pictures mockup
- Colin said yes: the Patches and Queens (LinkedIn) screenshots are out of packs/imports.json (4 imports left); the
  page block that played the Patches import is gone, and the Shikaku import check allows none.
- Pack pictures: Colin wants every pack's picture the same kind, and fun. Mockup "Pack pictures" on
  https://claude.ai/artifact/UmE8Eo1KnGWSXb8xB7haKK: A stack of cards, B a peek mid-solve, C board + size sticker.
  Waiting on his pick.
- Checks: run_all 49 PASS; pages_smoke 146 PASS.

## 2026-10-27 — Publish fix + Colin's phone notes (pages only)
- **The F1 push (a10c32f) didn't publish:** GitHub's "Publish site" runs `npm run checks` first, and the checks load
  web/bridge.js in Node, where `document` doesn't exist; the new iPad line read it at load. Guarded
  (`globalThis.document?.`). Nothing reached the phone in between; this push publishes F1 and the fixes below.
- **Hint ×s (Star Battle):** red only while the hint card is up, the usual grey after Done.
- **Patches 8×8 pack removed** (Colin: LinkedIn's look, not wanted as a pack): GAMES, shikaku.js, the pack file, the
  maker entry and its checks. Shape clues stay in the engine for imports. Colin's LinkedIn Patches + Queens screenshots
  are still in Import: ask before removing.
- Checks: run_all 49 PASS; pages_smoke 149 PASS.

## 2026-10-27 — F1 iPad layouts (pages only)
- Pictures: https://claude.ai/artifact/EM1URxLzDX5jmYEExmw5h4. The app (545730d) sets SOLVEBUDDY_APP.tablet and lays
  pages out at the iPad's width; each page's head script adds html.tablet + land/port (or ?tablet=1 in a browser).
- **Sudoku and Star Battle** (`.phone[data-tablet="split"]`): sideways = title + board on the left (board grown with CSS
  zoom to fill, --bz/--bw from bridge.js `sizeTablet`), timer, mode bar, 3 × 3 big keys, hint card and bar on the
  right; upright = one column, board as wide as it fits, one row of 9 keys. Two-finger zoom is off on iPad.
- **Every other page** (tabs, Water Sort, Shikaku, Nonogram, Block Drop): the phone layout scaled up and centred
  (--pz), the colour wash edge to edge. Their own iPad layouts can come later.
- iPhone unchanged (everything is under html.tablet). pages_smoke 148 PASS (F1 ×2 new).

## 2026-10-27 — Hints round part 2: Star Battle "what if" stepped through, Water Sort chain (S15 done)
- **Star Battle:** a What if now plays out from Explain (it used to start at Show me): Next shows one forced move at a
  time, each numbered in its cell's corner (`.stepn`), chip "What if · 2 of 3"; after the line that runs dry, "Cross it
  out" goes to Show me and puts the real × in. Cell names are R#C# everywhere in Star Battle hints, painted blue
  (`.rc`). Engine data unchanged (the snapshot without wording hashes the same before/after; wording snapshot refreshed).
- **Water Sort:** explain.ts returns a `chain` (this pour → the colour it frees → the move that uses it, with the tubes
  each step touches). Explain shows it as numbered chips with colour swatches; tapping a chip outlines that step's tubes;
  the long sentence hides while chips show, so the card stays clear of the tubes.
- Checks: pages_smoke 146 PASS (S15 What if + Water Sort chain); run_all 49 PASS.
- Not done (ideas): a ‹ back step in the What if; Water Sort hint names use base colour names after a reshade.

## 2026-10-27 — Hints round: slim card (S14) + Sudoku hints on the board (S15, part 1) + Killer hint speed (E)
- Mockups (same canvas, https://claude.ai/artifact/UmE8Eo1KnGWSXb8xB7haKK): "S14 · Hint card" (Colin picked A),
  "S15 · Better hints" and the animated "S15 · Hints in motion" (Colin: "looks great").
- **S14 slim card (every game, CSS only):** one top row = step · trick · [Next] [×]; then the line and its reason. The
  card takes the bottom bar's place (the bar hides under it) and never reaches the board; boards stay centred (10/22
  rule). The face and step dots are hidden in the card. Same markup on every page (`display: contents`).
- **S15 Sudoku:** a Cage sum hint lists every way to make what's left as chips ("2 + 9 · 3 + 8 ✓ · 4 + 7 · 5 + 6");
  wrong ones crossed out, each with its reason ("No room for the 9: the 9 at R1C3 blocks both cells" / "The cage
  already has a 2"); tapping a chip lights its blocker and line on the board. Show me says which cell gets which
  number and points at what decides it ("R1C8 can't be 8: the 8 at R4C8 blocks it" or "The 3 can't go in R6C5 or
  R6C6: the 3 at R6C1 blocks them"). Squeeze and 45-rule text cut short; the squeeze's other spots are striped.
  engine/sudoku/variants.ts `cageWays`, `where`, `struck`; hint.ts passes `ways`/`where`/`inferred`.
  Moves are unchanged: the hint sequence over all four Killer/Thermo packs hashes the same before and after; the
  variants snapshot was refreshed for the new wording only.
- **E done:** `optsFor` remembers each cell's options per hint (the cage searches asked thousands of times).
  Killer Expert #1's slowest hint 644ms → ~100ms; run_all is green again (49 PASS).
- Also: a second tap on Done while the card slides away no longer throws (sudoku/starbattle/watersort guard).
- Checks: run_all 49 PASS (new "cage hints" check); pages_smoke 144 PASS (S14 ×5, S15).

## 2026-10-27 — Hints-used tag fix (phone test) + S18 Water Sort import look (pages only)
- **Tag fix (Colin's phone test):** the number covered the Hint button (hard to tap; its stretched touch area made it
  worse) and floated over the hint card. Now it sits on the button's top corner, mostly above it (covers ~6%), no
  stretched touch area, number centred, hidden while the hint card is up. Checks updated.
- **S18:** Water Sort imports get Settings › "This puzzle": "Tubes in each row" chips (e.g. 8 · 6 | 7 · 7 | 6 · 6 · 2 |
  5 · 5 · 4; up to 8 a row with narrower tubes, at most 3 rows) and a swatch per colour that opens the phone's colour
  picker to match the game in the photo; Reset colours. Kept on the phone per import (`solvebuddy.waterLook`), so it
  works for hand-made and bundled imports alike. Not done: hint wording still uses the base colour name ("teal" for a
  reshaded olive); Library/Import previews show base colours. Photo reading still parked (needs the key).
- Checks: pages_smoke 138 PASS (S18 + tag checks). run_all 48 PASS + the Killer timing check FAILED twice in a row:
  Killer Expert #1's slowest hint is now 644ms (limit 500). Engine untouched today. Backlog E: do it with the hints round.

## 2026-10-27 — Round 10/27 mockup batch: S10, S13, S17 (pages only)
- Mockups (Design canvas): https://claude.ai/artifact/UmE8Eo1KnGWSXb8xB7haKK. Colin picked: pencil marks B, hints
  badge A, par as drawn but still shown after a hint ("looks good").
- **S10 corner marks:** fixed keypad spots pushed to the edges (1 2 3 top, 4 · 6 sides, 7 8 9 bottom), the 5 just
  under the 2 so the centre is only for Center marks; in a Killer cage-sum cell 1 2 3 slide right of the sum, clear of
  a two-digit sum. sudoku.js `cornerSpot()`; marks are centred on their spot.
- **S13 hints used:** a small number tag ("1⅓") on the Hint button's corner replaces the line above it; tap it for a
  "Hints used" sheet (count + "each step counts a third"; "see each hint again" comes later with S16).
  bridge.js `showHintsUsed` / `hintShort`; the full sentence is in `data-full`.
- **S17 Water Sort par:** `engine/watersort/par.ts` = A* with an admissible count (solve.ts `mess`), so it finds the
  fewest pours; every pack level in ≤50ms, so the page works it out live (imports too; huge ones get no par). Beside the
  moves: "Par 30" (blue), "+3" past it (coral), "Par 30 · hint used" (grey) after a hint. Solved card: "On par ·
  30 moves" (gold) / "3 over par" / "Par 30 · not counted, hint used". checks/watersort.ts checks every level's par
  (Easy ones against a plain breadth-first search). Several pack pars are 1–2 under the hint solver's path.
- Checks: pages_smoke 136 PASS; run_all 49 PASS on a rerun (Killer hint timing flaked again: backlog E, worth doing soon).

## 2026-10-27 — Round 10/27 medium batch: S7, S8, S9, S11, S12 (pages only)
- **S7 tap a placed number:** the row, column and box of every copy light up (peer colour), so the open cells left
  show where it can go. New Sudoku setting "Tap a number to see where it can't go" (`reach`, on by default).
- **S8 red pencil marks:** with "Show mistakes as I play" on, a corner or centre mark is red when that number is
  already in the cell's row, column or box. Chosen rule: visible clashes only (checking marks against the answer
  would give it away). Colin may want it the other way: ask if it comes up.
- **S9 one outline round a group:** a picked cell draws only the sides whose neighbour isn't picked.
- **S11 Killer zoom:** two-finger zoom (web/zoom.js) inside the board's own square (`#zview`); the pad stays put. Pinch
  tip + Fit control in the info row. Killer only. Cage sums 9px → 10px.
- **S12 Shikaku size:** a blue size tag rides in the middle of the shape while drawing (half a square up if a clue sits
  there); the standing "Drag to draw a patch…" line is gone (the line now only carries messages).
- Checks: pages_smoke 133 PASS (5 new); run_all 49 PASS (the Killer timing check flaked once more: backlog E).

## 2026-10-27 — Round 10/27 quick fixes S1–S6 (pages only) + the iPad build
- **New app build (family chat, app `545730d`):** iPad support (supportsTablet, rotates on iPad, iPhone stays upright;
  the page is told it's on an iPad and lays out at the iPad's full width). Installed on Colin's phone 10/27. App updates
  (OTA) now go to this build; the old `513e3eaf…` fingerprint no longer applies (check the new one before any OTA).
  Proper iPad layouts come later from the family chat, not here.
- Round plan: `Buddies\00 Family\ROUND_1027_SolveBuddy.md` (statuses in `ROUND_1027_INTAKE.md`).
- **S1 pause icon fixed in place:** `button.timer`'s `font: inherit` reset the same-width digits; `#time` now has
  tabular digits and room for "00:00" (common.css).
- **S2 rounded outline:** the cells drew the board's right/bottom edges square. A `.board::after` frame (rounded box
  the size of the inside, dark shadow outside) curves all four corners alike (Sudoku, Star Battle); Nonogram's
  bottom-right cell rounds itself (`.nc.kbr`).
- **S3 line through Done/Next:** the hint card was a scroll box it never needed (every game shows it full height);
  removed, and the button gets its own layer. Couldn't reproduce on the computer: Colin to confirm on the phone.
- **S4 Killer cages:** right/bottom dashes now measure from the cell's own grid line (1px or 3px), so they sit 3px in
  on all four sides (sudoku.js `lineIn`). Known leftover: inner (concave) cage corners leave a small stub, as before.
- **S5 tap outside the board** lets go of the selected cells (sudoku.js). **S6** already existed (Sudoku settings).
- Checks: run_all 49 PASS (Killer hint timing failed once, then passed: backlog E); pages_smoke 128 PASS (7 new).

## 2026-10-25 — Save point: app OTA landed, Colin: "SolveBuddy is all good"
- App `948e38d` (pushed): App.js GAMES adds "nonogram" + "shikaku"; `scripts/pull-pages.mjs` lists them; `src/pages.js`
  refreshed (10 pages). Fingerprint unchanged (`513e3eaf…`), so no build. Carries the earlier Library-tab tap → home (`b029133`).
- Colin ran `eas update` (production channel) and confirmed on the phone: Library tab → home, Nonogram and Shikaku
  open as their own games, Shikaku Patches clues, imports, resume card and drag fixes all good.
- Open (optional): drop `bridge.js` HOSTED + `build_site.ts` hosting. Next: bigger backlog features (A first).

## 2026-10-24 — Shikaku drag fixes from Colin's phone test (pages only)
- No size label on a patch while drawing ("no number at all on these patches").
- A slide from an empty square INTO a patch joins it (grows it), never redraws it (his 3 + the square beside = the 4).
- A drag never removes another patch: if the shape would cover a second patch the preview turns red and letting go
  changes nothing ("Patches can't overlap. Tap a patch to remove it.", warn buzz). To redo a patch: tap it away first.
- Checks: run_all 49 PASS; pages_smoke 121 PASS (new: join, never removes).

## 2026-10-24 — Shikaku Patches clues, Colin's two screenshots, the resume card (pages only, no OTA)
- **Patches-style clues** (Colin: "Add patches style shape clues"; LinkedIn Patches). A clue can be a shape (square,
  tall = taller than wide, wide = wider than tall, any) with or without a number (`[r, c, n (0 = none), shape]`;
  puzzle `style: "patches"`). Engine: candidates respect shape and optional size; the answer counter, "Only one
  shape", "Must cover" (partial) and "Only one reaches" all work unchanged; labels read "the 4 square", "the tall
  shape". A "Must cover" hint on a clue with no number can turn out to be the whole patch (it can't know yet).
  Classic packs: byte-for-byte unchanged (regenerated, no diff).
- **Page:** a Patches clue is a small tile in its shape and colour (dashed for "any"), number on it; a patch over one
  clue takes that clue's colour. Wrong shape that can still grow = dashed + "A tall shape is taller than it is wide.";
  can't grow = red. Rules sheet gets a Patches line (shown only on Patches puzzles). Gestures unchanged.
- **New pack "Patches 8×8"** (`packs/shikaku8-patches.json`, 10 puzzles): about half the clues have no number; one
  answer each, Hint alone solves all 10.
- **Imports** (`packs/imports.json`): Colin's LinkedIn **Patches** screenshot (8×8, 12 clues; one answer, Hint
  solves it) and his **Queens** screenshot (9×9 Star Battle, 1 star; one answer, matches his × marks; marks left
  off as asked). The Import tab now lists and filters Shikaku imports; `shikaku.js` opens `?import=<id>`.
- **Resume card:** an in-progress Shikaku now shows the grid, your patches and every clue (was a blank square).
- **Drag label:** just the count ("6"), not "3×2 = 6".
- Checks: `checks/shikaku.ts` (shape clues, Patches pack, the import) and a pages_smoke Patches block (tiles, shape
  message, clue colour, Hint solves the import, Import tab + Queens opens, resume card grid + numbers).

## 2026-10-24 — Save point (evening)
- Colin on Shikaku: "Looks great!" Open: the app OTA when he's home (primer "Right now" has the steps).

## 2026-10-24 — Shikaku (pages only; reaches the current app with no OTA)
- Colin 10/24 (away from his computer): put Shikaku on the app he has now. Mockup `docs/design/shikaku_mockup.html`
  v2 (https://claude.ai/artifact/Rkf7HkDm6iCgjRy31cBXYt). His answers: a different colour per patch; 8×8 Easy,
  10×10 Medium, 12×12 Hard, 10 each; Hint yes and it may draw partial patches; bottom bar exactly like the others.
- **Engine** `engine/shikaku/shikaku.ts`: candidates per number, an answer counter (fewest-choices square first,
  stops at 2), and hints that are never wrong. Hint order: a patch that isn't right (inside its number's answer) →
  "Only one shape" (full patch) → "Must cover" (the squares every shape of a number covers: a partial patch) →
  "Only one reaches" (a square only one number can reach) → last resort "Show the answer" (never needed by the packs).
  Right patches on the board, partial ones included, block other numbers' shapes; nothing else is trusted.
- **Packs** `scripts/shikaku_make_packs.ts` (seeded): random cuts kept only with exactly one answer and Hint alone
  solving without "Show the answer". 8×8 areas 2–8; 10×10 up to 12 (one 1 allowed); 12×12 up to 16.
- **Page** `web/shikaku.html` + `shikaku.js`: Nonogram's header, info row (timer · "n of N patches"), bottom bar
  (Undo · Hint · Settings · Restart), hint card (Nudge rings the number → Explain stripes the squares → Show me
  draws it), settings, pause, More menu, save/resume, Solved card (medal = the picture). Play as the mockup v2: the
  patch follows the finger (short ease, no overshoot); a drag from a patch grows it (union), never starts over; a
  drag inside it changes nothing; tap removes; tap a 1 draws it. Red (hatched + one line why) = no number, two
  numbers or too many squares. **Changed from the mockup:** a patch with its number but too few squares is dashed
  with a quiet line ("The 6 needs 4 more squares"), not red, because hint partial patches look like that.
  Touching patches never share a colour (corners don't count). Finish: wave from the top-left, then solid colours.
  Haptics: L1 per new shape while dragging, L2 on landing, warn on red, success on solving.
- **Wiring:** bridge.js GAMES + HOSTED (`shikaku: "starbattle"`); `build_site.ts` hosting now takes several guests
  per host (starbattle carries Nonogram and Shikaku); Library tile 6 + rules, pack rows with the last solved
  picture as thumb, sheet preview (`preview.js`), LOOK green (`screens.js`, also `SHK_COLORS`, `shikakuPicture`).
  "Shikaku" drops out of Coming soon by itself.
- Checks: `checks/shikaku.ts` (in run_all): one answer each, Hint alone solves all 30 with every step right
  (Only one shape / Must cover / Only one reaches; 170 partial patches drawn), 180 half-done boards and a wrong
  patch pointed at first. `pages_smoke.mjs` Shikaku blocks: draw / grow / inside / dashed / red + warn / tap removes
  / Undo, hints finish it (mistake first, partials dashed), wave + Solved card + logged, a partial hint on Hard #1,
  bottom bar identical to Nonogram's, app starbattle page as Shikaku / Nonogram / Star Battle, Library / Packs /
  Stats. run_all 49 PASS.

## 2026-10-24 — Save point: round closed
- Colin confirmed on the phone: Nonogram clue bar + switch, labels gone, haptics (after 48c6d80, one more step up).
- Decided: the Library tab (not a top-left logo) is the way home; it's the iPhone standard and adds nothing to the screen.
- Open: Colin runs the tab-tap OTA (primer "Right now").

## 2026-10-24 — Tap the tab you're on = its first screen (63f0f09 pages, app b029133, OTA by Colin)
- Colin: getting back to the Library home took one Back per screen. Tapping the Library tab while on it now goes straight home (from a game's packs or a pack); Packs/Stats scroll to the top.
- App.js: tabPress listener (native tabs' repeated press) injects window.sbHome; needs the OTA. Fingerprint still 513e3eaf.

## 2026-10-24 — Haptics one level up in Star Battle and Nonogram (ed17756, pushed)
- Why: Colin's "no haptics" was a voice memo recording (iOS mutes haptics while the mic is in use). Without it he felt Star Battle, but × was too light.
- Five strengths in bridge.js (hapticLevel): L1 tick, L2 two ticks, L3 medium impact, L4 medium + tick, L5 success. App.js unchanged.
- Star Battle: ×/clear L2, star L3, region done L4, solved L5. Nonogram: ×/Clear L2, fill L3, slash L2, auto-× line L4, solved L5. Drags buzz each square at its mark's level.
- Testing tip: stop any recording before judging haptics.

## 2026-10-24 — Nonogram clue bar (e405949, pushed)
- Built from the approved mockup `docs/design/nonogram_clues_mockup.html` (v2, committed with it).
- **Switch × / ■ / Clear** (remembered per puzzle). Tap: × → fill → empty in × mode, fill → × → empty in ■ mode,
  Clear empties. A drag copies the chosen mode along its row or column, starting square included: × and ■ only paint
  empty squares (never cover a mark), Clear empties every square it passes. The tip line follows the mode.
- **Tap a clue:** a bar slides up from the bottom (TasteBuddy's sheet spring, 0.55s; closes with a 0.3s ease) with
  "Row n" / "Column n" and that line's numbers, big (lines of 5+ numbers get slightly smaller buttons). It lies over
  the bottom buttons; the board doesn't move or resize. The open line's clue is blue, its squares tinted.
- **Slash:** tap a number in the bar to slash it (orange), on the board too; again to unslash. Tick on each.
- **Last slash** fills the line's empty squares with × (quick sweep, firm buzz). One Undo takes back the × and that
  slash (undo steps now hold squares and slashes together). Slashes are saved with the game.
- **Closing:** a drag on the bar follows the finger (a little resistance upward); let go past ~70px or flick to close,
  else it springs back. Another clue swaps the bar (the new numbers slide in).
- **Small-number tap rule** (the brief had "tap the same clue again closes" and "tap the small number slashes"):
  the first tap anywhere on a clue only opens its bar; with that line's bar up, a tap right on one of its small
  numbers slashes it, and a tap anywhere else on that clue closes it. On 15×15 the numbers are tiny, so a second tap
  mostly closes; on 5×5 a second tap right on a number slashes (on a one-number line that also ×'s the line; Undo
  puts it back). If Colin prefers, the board's numbers can be open-only and slashing bar-only.
- **Removed:** clues greying by themselves, and the clue-tap check (auto-× on a right line, shake on a wrong one).
  "2 of 15 rows" still counts as before. Hints read only the squares, never the slashes.
- 15×15 zoomed: the same bar; board, zoom and pinned clue strips stay put. Opening the bar closes an open hint card;
  solving puts it down quietly before the win buzz.
- Checks: `pages_smoke.mjs` Nonogram block rewritten (switch + all three drags, squares never open the bar, bar
  slides up and nothing moves, slash in bar and board, last slash ×'s + one Undo, drag follows / springs back / swipe
  closes / swap / same clue closes, no grey + no check, hints solve with slashes about, mode per puzzle, 15×15 zoomed).
  It caught a real bug (a Clear tap on an empty square buzzed and wrote an empty mark), fixed. run_all 48 PASS,
  smoke 100 PASS.

## 2026-10-24 — Haptics Colin can feel (251640c, f18df0d, pushed)
- Colin felt nothing in Nonogram, Water Sort, Star Battle, Block Drop. Every page WAS wired (and live). Cause: the
  app plays "pick" as `selectionAsync` and "success" as a success notification (felt), but "tap"/"thud"/anything
  else as `impactAsync`, which he doesn't feel. Sudoku mostly used "pick", so it worked.
- **Fix, pages only (`bridge.js` `haptic()`):** in the app every buzz goes as the tick or success: tap = one tick,
  thud = two ticks 70ms apart, warn = two ticks 140ms apart, success = success. The message keeps the meaning in
  `as`; the second tick is marked `again`. Plain web vibrations unchanged.
- **Throttle:** light buzzes closer than 40ms to the last are dropped (fast drags). Checks set `SB_HAPTIC_GAP = 0`.
- **More buzzes:** Star Battle × that finishes a region = firm; Water Sort put down = tick, a move that isn't allowed
  = "warn", a pour that finishes a tube = a second firm one as it lands; Block Drop line clear = firm, then success
  at 150ms, then a tap per extra row.
- Checks: each built app page (incl. Nonogram inside `app/starbattle.html`) sends a haptic; the app only ever gets
  "pick"/"success" with the right spacing; region done, Water Sort play-through, throttle.
- **Later 10/24, one step up, twice:** the "nothing" was iOS muting haptics while Colin recorded a voice memo, so
  `impactAsync` IS felt. `bridge.js` now has five strengths, `hapticLevel(n)` (Star Battle: × / clear L2, star L3,
  region L4; Nonogram: × / clear / slash L2, fill L3, last-slash × fill L4; win L5), and after "still too light" every
  level plays one step up: L1 two ticks, L2 medium thud, L3 thud + tick, L4 thud + thud, L5 success; tap = L1,
  thud = L2, warn = thud + tick 140ms apart. A newer buzz drops a pending second one (clean drags).
- Still unfelt, needs an app OTA: the native glass back button (`src/GlassBack.js`, `impactAsync` Light). Backlog.

## 2026-10-24 — Library: no "New" tag, no "zoom" label (3bf2d54, pushed)
- Nonogram's Library tile has no "New" tag (`isNew` and its CSS gone); the 15×15 pack row no longer says "· zoom"
  (no other game's pack list had it). Page check covers both.

## 2026-10-23 — Hints used, shown during the game (not pushed)
- Colin (10/23): a small quiet line just above the Hint button, "You've used ⅓ of a hint" · "⅔ of a hint" · "1 hint" ·
  "1⅓ hints" … on Sudoku (incl. Killer/Thermo), Star Battle, Nonogram and Water Sort (Block Drop has no hints). Hidden
  until the first hint, updates live, stays on Undo (the hint was used), clears on Restart, hidden once solved.
- Counting is unchanged: each hint step (Nudge, Explain, Show me) is ⅓ (10/22). One formatter in `web/bridge.js`
  (`hintAmount`, `showHintsUsed`), and the Solved card uses it too, so it now says "1⅓ hints used" instead of
  "1.33 hints used" and always matches the line.
- Layout: the line floats in the gap over the bar (`common.css .hints-used`), centred on Hint, so it adds no height;
  zoomable boards (Star Battle 10×10+, Nonogram 15×15) give up 12px of their area once it shows.
- Page checks: formatter cases (0 hidden, ⅓, ⅔, 1, 1⅓, 1⅔, 2, 4⅓, and Solved card wording); on every game the line
  appears on the first hint, ⅓ → ⅔, kept on Undo, gone after Restart, over the Hint button, no height added,
  covers nothing; a Sudoku solved by hints shows the same amount on the card as the line. `pages_smoke.mjs` 92 PASS.

## 2026-10-23 — Water Sort: pours overlap; tapping a pour's tubes speeds it up (not pushed)
- Colin (10/23 screenshot): taps during a pour used to interfere. Now (`web/watersort.js`): the board changes the moment
  a pour starts and the animation only plays on top, so you can pick up another tube and pour again straight away;
  several pours play at once. The two tubes of a playing pour can't be picked up or poured into until it ends:
  tapping either one (or above it in its column, or its number) finishes that pour in ~120ms. Other taps no longer
  speed anything up or get swallowed.
- Undo, Hint, Restart and the other dock buttons finish every playing pour first, then act (Undo takes back the
  latest pour cleanly). The win (and its haptics) counts once the last pour has played; each pour keeps its own
  "thud". "Show me" still says "Poured!" after its pour, unless a pour of your own closed the card meanwhile.
  The 10/23 look (stream from the lip, colour shrinks from the top) is unchanged.
- New page checks: a third tube picks up mid-pour and its pour plays alongside the first (2 at once), end board as
  the rules say with 2 moves; the pouring tube can't be picked up; tapping the target (and above it) ends the pour in
  ~290ms vs ~1010ms untouched; Undo mid-pour goes straight back to the start with nothing left moving.

## 2026-10-23 — Nonogram phone-test tweaks: tap × first, ■ switch, tap a clue to finish a line, no highlight; zoom uses the whole screen
- Colin's phone test (10/23). **Pushed** (this ships Nonogram + zoom, the Water Sort pour fix and these tweaks).
- **Tap** (`web/nonogram.js`): × → fill → clear, like Star Battle. A small quiet **"× · ■" switch** in the info row
  (next to the timer): on ■ a tap fills first (fill → × → clear). Remembered per puzzle in its own store
  (`solvebuddy.nonogramMode`), so picking it alone doesn't make a puzzle "in progress" in the Library.
- **Drag:** paints what the first square shows after its tap: empty → × (or fill on ■), filled → fill, × → ×. Only
  onto empty squares, so a drag never clears (clear stays the third tap). Still locked to its row or column. To fill
  a run on ×: tap the first square twice, then drag from it.
- **Tap a clue** (row or column numbers): if the line's filled squares are exactly the picture's, × goes into every
  other empty square with a quick sweep along the line (≤ 4 light ticks, then the firm "line done" one); one Undo
  takes it all back. If not exactly right: the clue gives a small shake, nothing else (no buzz, no reveal).
- **No row/column highlight** any more (cells and clue strips). Hint's own line colour stays.
- **Zoom window uses the whole free space** (`web/zoom.js` new `area` option, both Nonogram 15×15 and Star Battle
  10×10+): the stage becomes the area between the info row (+ the hint line under Fit) and the dock, 16px gutters.
  At fit the window is the board, centred (15×15 already fills the width edge to edge); zoomed, it grows with the
  board until it fills the whole area (taller than wide). Fingers are measured against the area so pinching stays
  steady while the window grows. The info row keeps the Fit control's height on zoomable boards so the area never
  changes size. Star Battle's zoomed star count moved up to the hint line (left of "Two fingers to move…").
- Tip line and How-to-play updated (tap order, ■, drag from a filled square, tap the numbers).
- Checks: `run_all.ts` 48 PASS; `pages_smoke.mjs` 78 PASS (new: tap order × → fill → clear; no highlight while
  touching; drag from empty paints ×, from filled paints fill, from × paints × and never clears; ■ tap + drag fill;
  ■ remembered per puzzle; clue tap on a right line sweeps ×, ticks then firm, one Undo; wrong line only shakes;
  15×15 fit fills the width; zoomed window height within 8px of the free space and 16px gutters, Nonogram and Star
  Battle 12×12).

## 2026-10-23 — Water Sort pour: stream from the lip, liquid stays at the bottom (pushed with the Nonogram tweaks)
- Colin (phone screenshot, Hard #3): the tilted tube showed the poured colour at the OPEN end with empty space behind
  it, and the stream dropped from the tube's underside partway along. Same tilt kept.
- Fix (`web/watersort.js` `startPour` / `drawPour`): the tube is placed so the LOWEST corner of its mouth (the lip,
  worked out from the tilt) sits just above the other tube's opening, and the stream starts there. Inside the pouring
  tube nothing slides any more: the liquid stays against the closed bottom in tube space and the poured colour shrinks
  from its top, so empty space only shows at the open end (the old full-height box + slide-to-mouth is gone). The
  other tube still fills upward to meet the stream. Reduced motion and haptics unchanged.
- New page checks (sampled mid-pour): stream starts within 8px of the lip and lands inside the target's opening; the
  poured colour's height drops while the colours under it stay and nothing is moved toward the mouth; the target's
  new colour grows. `pages_smoke.mjs` 69 PASS. Mid-pour shot: scratchpad `nono_shots/pour_mid.png`.

## 2026-10-23 — Nonogram + two-finger zoom (backlog C; phone-tested, pushed with the tweaks above)
- Built from `docs/design/zoom_nonogram_mockup.html` + Colin's 10/23 decisions and comments.
- **Engine** `engine/nonogram/`: `line.ts` (line solver: what every arrangement of a clue shares), `solve.ts` (line logic
  to a standstill + an answer counter that guesses, so "one answer" is checked separately), `hint.ts` (a wrong filled
  square first, wrong × never trusted; then ONE row or column: Empty line / Line done / Fits exactly / Overlap / Out of
  reach / Every fit, each with a plain "why"; filling steps before ×-only steps).
- **Packs** (`scripts/nonogram_make_packs.ts`): 5×5 Easy (Heart, Tree, House, Boat, Cat), 10×10 Medium (Fish, Mushroom,
  Umbrella, Apple, Rocket), 15×15 Hard (Sailboat, Teacup, Butterfly, Snail, Whale). Every puzzle a named picture with a
  colour, exactly one answer, solvable one line at a time.
- **Page** `web/nonogram.html/js`: tap fill → × → clear; drag: first square decides (fill / clear / ×), locks to its row
  or column, fills every square between; haptics light per square, firm ("thud") when a row/column becomes complete
  and right, win buzz; finished clues grey; your row/column lights up; thick lines every 5; Hint (Nudge / Explain with
  striped squares / Show me), Undo (one per drag), Restart, Settings (timer, show mistakes), pause, timer.
  Finish: zooms to fit, × and grid lines melt, the picture sweeps into its colour; Solved card says "A heart!" with the
  picture as the medal (`celebrate()` takes `heading` + `medal`; no name = the usual card).
- **Zoom** `web/zoom.js` (touch events in the page, no app change): Star Battle 10×10+ (Double, Triple, big imports)
  and Nonogram 15×15 only. One finger always plays; two fingers pinch and slide; past fit it gives a little and
  springs back with a small bounce; Fit control (tiny map + zoom + Fit) only while zoomed, with "Two fingers to move ·
  pinch to zoom out" under it; at fit the tip says "Pinch with two fingers to zoom" (first 3 boards, until you've zoomed
  twice); two-finger double-tap = fit; zoom saved with the puzzle, a new puzzle starts at fit; the board holds every
  touch move (no page scroll). Nonogram's clue strips stay pinned and show only the visible rows/columns.
- **Library:** Nonogram is the 5th tile with "New" for 7 days from first seen (slate-blue icon from the mockup); its
  pack page rows 5×5 / 10×10 / 15×15 with the last solved picture as thumb and "zoom" only on 15×15; Packs tab block
  and Stats come from `GAMES` (bridge.js).
- **App shell finding:** the app only opens game pages in its own list (`App.js` GAMES) and only downloads its 8 known
  pages, so a new `nonogram.html` can't open on the phone without an app change. Workaround (no app change): the
  built `app/starbattle.html` also carries Nonogram and becomes it with `?game=nonogram` (`scripts/build_site.ts`,
  `bridge.js` HOSTED + `pageGame()`). Next time the app shell changes anyway: add "nonogram" to App.js GAMES and
  `pull-pages.mjs`, then drop HOSTED. The viewport/touch side needed nothing.
- Bugs caught by the new page test: Star Battle redraws its cells, which detached the touched cell mid-pinch (fix:
  redraw after the fingers lift, `zoom.whenFree`); a frozen getter meant zoom was never saved.
- Checks: `checks/nonogram.ts` (line solver vs brute force on 3000 random lines; every pack puzzle one answer + line
  logic; Hint alone solves all 15 with every step right and explained; wrong fill flagged first; no-name puzzle plays)
  in `run_all.ts` (48 PASS); `pages_smoke.mjs` +23 (tap cycle, row-locked drag with one light buzz per square, firm
  buzz on a finished row, grey clues, hint text, picture card, plain card; zoom only on the right boards; real
  simulated touches: pinch, two-finger move, one finger marks while zoomed, a second finger cancels a drag, spring
  back, Fit, two-finger double-tap, no page scroll, zoom remembered; Star Battle 12×12 zoom; the app's hosted page;
  Library tile/New/pack rows, Packs, Stats) = 66 PASS.

## 2026-10-23 — Thermo bulb and tube are one shape
- Colin (phone screenshot, Thermo Easy #1): each thermometer looked like two pieces; where the tube ran into the
  bulb it showed through, darker. Cause: the tube and the bulb each had their own 55% see-through, so the overlap
  was drawn twice. Fix (`web/sudoku.js` `extraLayer`): bulb and tube are opaque inside one `<g class="thermo">`
  that carries the 55% opacity, so the whole thermometer is one flat colour and highlights still show under it.
  The rules sheet has no thermometer drawing (only its text); the "rules sheet covers the board" check still passes.
- New check in `pages_smoke.mjs`: every thermometer is one group with exactly one tube + one bulb, neither with its
  own alpha, and the group is see-through. All PASS (run_all + pages_smoke); hidden-browser shot looked clean.
  Not pushed yet.

## 2026-10-23 — Header frost fades lower
- Colin (phone, Packs): scrolling, the header's frost faded right at the smile, so text showed through under the face.
  `web/screens.css` `.brandbar::before` now runs 18 below the bar and fades over 20 (was 0 and 10). Checked with a
  hidden-browser shot of Packs scrolled 30; `pages_smoke.mjs` 42 PASS.

## 2026-10-23 — Calmer screens (Library, pick a pack, one pack, Packs tab, Import tab)
- Built from `docs/design/calmer_screens_mockup.html` (Colin approved 10/23: "looks way better, do it"); it now
  supersedes the older handoff mockups for these five screens.
- **Library:** half-height tiles (38 icon, name + count beside it), smaller "What are we solving?" under the logo,
  streak without its box, the 4 unbuilt games as one quiet "Coming soon" line (never lists a playable game).
- **Pick a pack (every game):** plain back/help icons, title + "N of M done", one soft hairline list per pack family
  ("Starter – Single" → heading Starter, row Single; Sudoku's own packs under "Packs"), size + levels under each row,
  a small ring + "5/20", chevron; Get more packs = a quiet blue link (same place as before).
- **One pack:** short title ("Single", "Killer"), small bars + "4/10" per level (no bar), 50-high squares, solved =
  blue with best time and no star badge, in progress = blue outline + "Resume", key down to Solved / In progress.
- **Packs tab:** grouped by game, 2-wide blocks, one per pack named once with its levels underneath (Sudoku Starter
  = one 40 block; Trick tests 6, Killer 10, Thermo 6; Star Battle Single 20 / Double 10 / Triple 10; Water Sort
  Starter 30), all from the real pack data. No green ticks. **Fixed:** Killer and Thermo were still under "Coming
  soon"; that section is gone. Tapping a block opens that pack on Library (`openPack` in bridge.js: in the app a
  note in shared storage + switch tab, Library opens it on sbRefresh; no app shell change).
- **Import tab:** blue New import button + one line under it; "Your imports · N" with "All games" (opens a small
  sheet with the same four choices) and "Newest/Oldest" in one row; imports as 2-wide blocks under their day
  (icon + New / In progress / Solved, game, size/stars, time added; "…" Delete on hand-built ones kept).
- Browser preview only: the sticky header no longer sits 24px low over the next line (`html:not(.app) .brandbar`).
- `checks/pages_smoke.mjs`: Star Battle list under Starter, one-pack page, Packs blocks match the pack files (Sudoku
  Starter one 40 block), nothing playable is "coming soon", block opens the pack (browser and app), import blocks +
  filter + sort. run_all 47 PASS (the Sudoku variants hint-speed check flaked once; passed alone and on rerun),
  pages smoke 42 PASS. Not pushed yet.

## 2026-10-23 — Haptics on cell selection and drag marking
- Sudoku (classic, Killer, Thermo): selecting a cell = the selection tick ("pick", the lightest), one per cell a drag
  adds; a number, a note or Erase = the light "tap". Select and place are separate taps, so never two at once.
- Star Battle: a drag now taps once for each cell it marks or clears (before: nothing). Tapping a cell unchanged:
  × = "tap", star = "thud" (family standard: a star is a big mark).
- Water Sort (pick up, pour) and Block Drop (each piece lands) already buzzed; left as they are.
- No haptics on/off setting exists; all go through `haptic()` in `web/bridge.js`. No app shell change.
- `checks/pages_smoke.mjs`: stubbed app bridge counts every buzz on select / number / note / drag (all 3 Sudokus) and
  ×, star, drag-mark, drag-wipe (Star Battle); fails on the old code. run_all 47 PASS, pages smoke 34 PASS.
- Not pushed yet.

## 2026-10-22 (final) — Hints used on the Solved card; pop-ups above the board
- Hints count in thirds: each step (Nudge, Explain, Show me) adds 1/3 in Star Battle, Sudoku and Water Sort. The
  Solved card shows "1.33 hints used" (or "No hints"); the solve log keeps 2 decimals, saves keep exact thirds.
- Fixed: Thermo/Killer lines and numbers showed through the "How to play" sheet (pop-ups now z-index 50; the
  Sudoku board isolates its layers). Page tests check both.
- Colin now plays for a few days, then comes back with comments.

## 2026-10-22 (night, last) — Expert Killer (5) and Expert Thermo (1)
- New variant tricks (Expert only, `advanced: true`, so Easy hints stay byte-identical): the **45 rule** (innie/outie,
  1- and 2-cell, single and 2–3 adjacent houses), Cage claims a number, Cage squeeze / Thermo squeeze.
- `sudoku9-killer-expert.json`: 5 puzzles, 1–4 numbers showing, 45 rule used 4–7 times each.
  `sudoku9-thermo-expert.json`: 1 puzzle (Colin asked for one), 9 showing, 10 thermos, needs Hidden pairs + Thermo squeeze.
- Generators were slow (35 min, nothing) on a busy 8 GB PC: relaxed to 0–4 givens / 45 rule ≥1 (every puzzle uses
  it 4+ times anyway), one generator at a time, 20s per attempt with rejection reasons logged.
- Snapshots: classic Sudoku and Easy Killer/Thermo unchanged. run_all 47 PASS, pages smoke 0 FAIL.
- Next: Colin plays them; more Thermo Expert (4 to go), Medium/Hard levels, emphasise cage outlines in 45-rule hints.

## 2026-10-22 (night) — Killer and Thermo Sudoku (Easy)
- `engine/sudoku/variants.ts`: cage sums + no repeats; thermos climb from the bulb. countSolutions/hint/playHints take
  the rules. Hint order: (1) a cage/thermo trick that PLACES a number, (2) a classic number, (3) cage/thermo
  narrowing as pencil marks, (4) classic rule-outs. Tricks: Last cell in cage, Cage sum, Cage digits, Thermo order.
- Packs: `sudoku9-killer-easy.json` (5; 12 numbers showing, cages 2–5) and `sudoku9-thermo-easy.json` (5; 20 showing,
  5–7 thermos). Each: one answer (and more than one without the extra rules), solved by hints alone, a variant
  hint within the first 5. New Sudoku sets "Killer" and "Thermo". Classic Sudoku hints byte-identical
  (`checks/sudoku_snapshot.sha256`).
- Next: Colin plays them and calls out hints; then more puzzles and Medium/Hard (45 rule / innies-outies for Killer).

## 2026-10-22 (late) — Centring, last phone fixes, app backup
- Every game centred between the info row and the bottom bar (Star Battle was 95px high); `checks/pages_smoke.mjs`
  fails if a board is >40px off at 844 or 750px tall. Hint cards float over the bottom (no more squeezing).
- Water Sort: the poured colour drains from one end only (the clip box no longer follows it).
- Block Drop: swipe up = Save, quick flick down = drop, hold = faster; scores shrink to fit past 99,999; Next/Save
  pieces centred within 1px; scoring checks (guideline 100/300/500/800 × level, soft 1, hard 2 per row).
- App folder backed up: private repo `colinchia2/SolveBuddyApp` (push works now).
- Backlogs: TasteBuddy haptics question (TasteBuddy backlog), launch screens + CheckBuddy bar (family backlog).

## 2026-10-22 (evening) — Two new games, Import tab, phone feedback rounds
- **Water Sort** (30 levels, Starter pack Easy/Medium/Hard): solver hints that say WHY (`engine/watersort/explain.ts`,
  1–3 moves ahead, no move counts), tilt-and-pour animation where only the poured colour moves, tap to speed up.
- **Block Drop** (endless): swipe/tap controls (no buttons), Save piece (once per piece, bottom right), Resume or New +
  3-2-1, line-clear / 4-line / game-over effects, best score on the Home tile, stuck-input bug fixed.
- **Colin's 14 fixes** (voice note): Star Battle pretend-mark bars (a `.ghost` class clash), View solved shows YOUR
  board (`saveFinal`/`finalBoard`), Resume never wrong (the game hands Home its exact state on close + board picture
  in the Resume sheet), sticky Home/Packs/Stats header (and "What are we solving?" stays with it), no selectable
  text, tips moved into the ? sheets.
- **Hints and wrong marks (Colin agreed the POV):** hints build only on correct marks; a wrong × is never flagged on
  sight, only when the next step puts a star on it, with that step's reason. Wrong stars are still flagged first.
- **Import tab (4th tab):** list by day added + filters; build by hand (Star Battle paint regions, Sudoku printed/yours,
  Water Sort tubes); live answer check; wrong marks allowed with "Start anyway". Screenshot route for now: Colin
  sends it, Claude reads thick borders by pixel thickness (`scripts/read_starbattle_screenshot.py`) and only adds a board with exactly one
  answer. Mockup: canvas row "Import a puzzle (10/22)".
- **Star Battle engine:** stars per puzzle (`withStars`/`perUnit(regions)`), any size 5–12, 1–3 stars,
  `countAnswers.ts`; a stuck multi-star What if retries with fuller chains (budgeted 700ms); Hint pulses while thinking.
  Single/Double packs grade and hint byte-identically (`checks/starbattle_snapshot.sha256`).
- **Packs:** Easy Sudoku and Easy single Star Battle to 10; **Starter – Triple** (12×12, 3 stars) labelled **Hard**:
  real Expert 3-star puzzles had hints over the time budget, so a phone could get different hints.
- **Testing:** `checks/pages_smoke.mjs` runs the pages in hidden Chrome (Playwright, `channel: "chrome"`), replacing
  Chrome-extension clicking (Colin: too slow).
- **Checked:** run_all 46 PASS; pages smoke all PASS; each of Colin's 4 imports solved by hints; OTAs published.

## 2026-10-22 — More puzzles + Double Star Battle
- **Sudoku:** Medium, Hard and Expert now 10 each (`scripts/fill_pack.ts`; old puzzles kept so saves still match).
  A hint must never show a trick from a harder level (one Medium showed a Y-wing; replaced).
- **Star Battle Expert (8×8):** 10 puzzles (toughest of 6 tries each, as before).
- **Double Star Battle** (Colin: "Starter – Double" pack): 10×10, 2 stars per row, column and region.
  Engine counts stars needed (`perUnit`, `isAnswer` in `layout.ts`); every trick generalised, plus **Squeeze**
  (try every way to fit a unit's stars). One-star grading and hints are byte-identical to before
  (`checks/starbattle_one_star_snapshot.ts`). Generator `engine/starbattle/makeDouble.ts` (random regions → repair
  to one answer), 10 Experts in `packs/starbattle10-double-expert.json`.
- **Speed:** a Double "What if" chain follows the simpler tricks only (no groups), and the What if search stops
  chains that can't be shortest: slowest hint went from 2.5s to under 0.2s on the PC.
- **Game:** Star Battle has 2 packs: "Starter – Single" (Easy, Expert) and "Starter – Double" (Expert). Board,
  stars, red clashes, rules text, counter, view-solved and Solved! card handle 10×10 / 2 stars. 10th region
  colours: lime and grey. Packs tab shows each pack's real size.
- **Checked:** all checks pass (+ Double: one answer each, Hint alone solves all 10). Browser: Double #3 solved
  by Hint presses to the Solved! card; pack picker and pack page.

## 2026-10-20 — Trick tests + 1 Expert Sudoku
- Colin's idea: one test puzzle per harder trick, then a full Expert. `scripts/sudoku_make_trick_tests.ts` →
  `packs/sudoku9-tricks.json` (Tricks 1–6: Pointing, Claiming, Pairs, Hidden pairs, X-wing, Y-wing) and
  `packs/sudoku9-expert.json` (Expert 1, needs Y-wing). Each test is kept only if a player following the hints
  is actually shown that trick (`playHints`, `tricksShown` in `hint.ts`). All 7 made in about 12 seconds.
- `makeLevel(level, tricks)` replaces the Medium/Hard makers.
- Hint text: a chain's Explain shows only the first step ("…leads to a number in 2 more steps: tap Show me");
  repeated notes are merged; "an 8".
- **Checked:** 34 checks (trick tests solved by hints and showing their trick; Expert graded Expert). Browser:
  X-wing chain (X-wing → Y-wing → 8) and Y-wing hint.

## 2026-10-20 — Expert Sudoku, trick 6: Y-wing
- **Y-wing** (`techniques.ts`, Expert): a two-number cell sees an a-or-c cell and a b-or-c cell; one of them must
  be c, so c is ruled out of cells that see both. The three cells are ringed in a hint.
- **Survey** (100 fully erased): Easy 55, Medium 8, Hard 4, **Expert 2**, Too hard 31. Y-wing used in 8. First
  Expert puzzles appear.
- **Checked:** 32 checks pass (Y-wing in the "every move matches the answer" check).

## 2026-10-20 — Expert Sudoku, trick 5: X-wing (first Expert trick)
- **X-wing** (`techniques.ts`): in two rows a number fits only the same two columns, so it's ruled out of the
  rest of those columns (and the same with rows/columns swapped). Grades now: Easy → Medium → Hard → Expert
  (adds X-wing) → "Too hard" (never shipped).
- **Survey** (100 fully erased): Easy 43, Medium 16, Hard 8, Expert 0, Too hard 33. X-wing appeared in 2 but
  finished none: more Expert tricks needed (Y-wing next).
- **Checked:** 32 checks pass (X-wing in the "every move matches the answer" check).

## 2026-10-20 — Expert Sudoku, trick 4: Hidden pairs
- **Hidden pairs** (`techniques.ts`, graded Hard): two numbers that can only go in the same two cells of a unit
  fill those cells, so every other number is ruled out of them. Blockers for both numbers show in blue.
- **Survey** (100 fully erased): Easy 46, Medium 8, Hard 4, harder 42. Hidden pairs used in 12, but it rarely
  finishes a puzzle on its own. The harder 42 need bigger tricks (triples, X-wing…).
- **Checked:** 32 checks (Hidden pairs in the "every move matches the answer" check). Not seen in the browser
  yet: no pack puzzle uses it; it reuses the Pairs visuals (rings, stripes, blue blockers).

## 2026-10-20 — Sudoku hints use only what's on the board
- Colin caught a Pairs hint that relied on an earlier hint's rule-out he couldn't see. New rule (backlog,
  Decided): hints read only correct numbers + center pencil marks; the page no longer remembers rule-outs.
- `engine/sudoku/hint.ts`: mistakes (numbers, then pencil marks that leave out the answer) → a number now →
  shortest chain of rule-outs to a number (breadth-first, up to 3; Show me plays "Step 1 of 2… So it's a 9")
  → else one rule-out whose Show me writes center pencil marks. Hints say where a ruled-out fact came from
  ("your pencil marks…" or "in the step above").
- Tricks record what they relied on (`uses`) and can list every rule-out (`allRuleOuts`).
- **Checked:** 32 checks, including Medium/Hard packs solved from the board only, 10 hard random puzzles with no
  wrong move (chains and pencil-mark hints), and a wrong pencil mark flagged first. Hints take under 20 ms.
  Browser: the 4-6 pair → 9 chain, pair kept ringed on the last step.

## 2026-10-20 — Expert Sudoku, trick 3: Claiming
- **Claiming** (`techniques.ts`): Pointing in reverse. If every spot for a number in a row/column is inside one
  box, the number is ruled out of the rest of that box. Graded Medium, next to Pointing (same difficulty).
- **Survey** (100 fully erased): Easy 43, Medium 13, Hard 3, harder 41. Still need more tricks for Expert.
- **Checked:** 30 checks (Claiming is in the "every move matches the answer" check). Browser: line lit, spots
  ringed, box cells striped, blocking 5s in blue.

## 2026-10-20 — Expert Sudoku, trick 2: Pairs (+ 1 Hard puzzle)
- **Pairs** (`techniques.ts`): two empty cells in a row, column or box that can each only be the same two numbers
  take both, so those numbers are ruled out of the rest of the unit. Steps can now rule out several numbers
  (`values`). Grades: Easy → Medium (Pointing) → Hard (Pairs) → "Harder than Hard".
- **Survey** (100 fully erased): Easy 39, Medium 11, Hard 3, harder 47. Pairs alone unlocks few puzzles; more
  tricks are needed before Expert.
- **1 Hard puzzle** (`makeLevel("Hard")`, `scripts/sudoku_make_hard.ts` → `packs/sudoku9-hard.json`, "Hard: 1").
- **Checked:** 30 checks (Pairs is in the "every move matches the answer" check; hints alone solve the Hard
  puzzle). Browser: pair ringed, cleared cell striped.

## 2026-10-20 — Expert Sudoku, trick 1: Pointing (+ 1 Medium puzzle)
- **Pointing** (`engine/sudoku/techniques.ts`): in a box, if every spot for a number is in one row/column, the
  number is ruled out of the rest of that line. First trick that rules out instead of placing, so the engine
  now carries "ruled out" facts (`RuledOut`), and the easy tricks respect them.
- **Grades:** Easy → Medium (adds Pointing) → "Harder than Medium". Survey of 100 fully erased puzzles
  (`scripts/sudoku_grade_survey.ts`): Easy 40, Medium 9, harder 51.
- **Hints (Colin chose A):** a ruled-out hint stripes the cells and rings the box's spots; Show me removes that
  number from your pencil marks there. If you don't use pencil marks, nothing else changes. The page remembers
  what hints ruled out so the next hint moves on.
- **1 Medium puzzle** (`scripts/sudoku_make_medium.ts` → `packs/sudoku9-medium.json`, "Medium: 1" on the page).
- **Checked:** 28 checks, including every trick move on 30 fully erased puzzles (Pointing used 50+ times) and
  "hints alone solve the Medium puzzle". Browser: stripes, rings, pencil mark 1 removed and 4 kept.
- **Colin's asks while testing:**
  - Sudoku hints (Only spot, Pointing) show the numbers that block the other cells: the number outlined in blue,
    and the row, column or box it blocks through shaded light blue (from Explain on).
  - **Pause** on both games: tap the timer (it has a small pause icon). An opaque "Paused" cover hides the
    puzzle so it can't be studied; Resume continues the clock. Switching tabs pauses too. No mockup existed,
    so it follows the sheet style (new design, Colin to judge).

## 2026-10-20 — What if plays out on the board (Colin's idea)
- Colin got "after 5 forced moves column 7 would have nowhere left" and couldn't see why. Now "Show me" on a
  What if hint plays it out: faint terracotta pretend star → Next → each forced move (ringed, region in full
  color, one-line why) → the empty line turns red → "Cross it out" puts in the real ×.
- Each star now rules out its neighbors in the same move, so filler "a star rules out…" steps are gone.
  Colin's board went from 5 moves to 2.
- New check: every What if play-through in the Expert puzzle really empties its line, in 5 moves or fewer.
- Colin played the Expert puzzle to the end ("this was really good"). Follow-ups from his play:
  - What if Nudge rings the cell to imagine instead of lighting up the line where the chain ends.
  - Wrong-star hints say WHY: a clash with another star, or a What if chain from the wrong star (Show me plays
    it out, then "Take it off"). If it only breaks after a long chain, it says so honestly. Checked on all 56
    wrong cells of the Expert puzzle.
  - Solved sheet has a close × (on the last puzzle of a pack there was no way out).

## 2026-10-20 — Expert Star Battle (folder now `Python\Buddies\SolveBuddy`)
- **New tricks** (`engine/starbattle/techniques.ts`), in ladder order: Would block (Medium), Groups: N regions in
  N rows/columns and the mirror, N = 2–4 (Hard), What if: pretend a star, follow forced moves, and if a row,
  column or region runs dry, cross the cell (Expert). The grade is the lowest tier that solves it, and
  "Too hard" is never shipped.
- **Survey** (`scripts/starbattle_grade_survey.ts`, 100 even-region layouts): Easy 6, Medium 14, Hard 59,
  Expert 21, Too hard 0.
- **1 Expert puzzle** (`scripts/starbattle_make_expert.ts`): made 8 Expert candidates and kept the toughest
  (What if ×5, groups ×2). Test page: "Expert: 1" (`?pack=expert`).
- **Hint fix:** What if first picked the first failing cell in reading order (chains up to 11 moves, too hard to
  follow). Now it picks the shortest chain (3–5 moves).
- **Checked:** 24 checks, including "every move of every trick matches the answer on 15 random puzzles" and
  "hints alone solve the Expert puzzle with only correct moves" (41 hints).

## 2026-10-20 — Easy packs for both games + localhost test page with hints
- **Sudoku step 4** (`makePuzzle.ts`): an erase is kept only if the puzzle keeps one answer, stays Easy, and
  every row, column and box keeps 2–6 numbers. 5 puzzles (36 numbers showing) saved to
  `packs/sudoku9-easy-starter.json`. About 2 seconds for all 5.
- **Star Battle engine** (`engine/starbattle/`): place non-touching stars → grow regions (smaller regions grow
  more often) → repair until exactly one answer → regions must be 3–14 cells → grade with 4 easy tricks
  (Star rules out, Last cell, Confined region, Row/column inside one region). "Would block" exists and grades
  Medium. 5 puzzles saved to `packs/starbattle8-easy-starter.json`. About 30 seconds for all 5.
- **Hints** (`hint.ts` in each game): mistakes first, then the easiest trick. Each trick carries its Nudge and
  Explain text, plus the cells to highlight.
- **Test page** (`web/`): both games, ported from the mockups. Hint card slides up; focus area highlighted
  (terracotta for Sudoku, full region color for Star Battle), stripes on cells to cross out, terracotta ring
  on the target. In-game settings sheet (Colin's request). Star Battle drag-to-× (Colin's request). Stand-in
  "Solved!" sheet.
- **Checked:** 21 free checks, including "tapping Show me over and over solves every pack puzzle with only
  correct moves" for both games, and "a wrong mark is pointed out first". Checked in the browser too: hint
  ladder, mistake hint, wrong-number red, drag + wipe + one-step Undo.
- **Lessons:** (1) a first try at Star Battle gave 1-cell and 30-cell regions, so the size rule plus repair step
  was added. (2) Even-sized random regions almost never have one answer; repairing beats retrying.
  (3) PowerShell Get/Set-Content garbled UTF-8 characters; repaired with Python.
- Commits (local): b2ea27e … e29bf32.

## 2026-10-20 — Sudoku engine, steps 1–3
- **Step 1, full grid** (`engine/sudoku/fullGrid.ts`): fills cell by cell with 1–9 in random order, and backs up
  when stuck. Check: 200 grids all valid and all different, and a deliberately broken grid gets caught.
- **Step 2, erase** (`countSolutions.ts`, `erase.ts`): erases cells in random order and keeps an erase only if
  the checker still finds exactly one answer. The checker tries every possibility and stops counting at 2.
  Erasing as far as possible left about 25 numbers. Check: 10 erased puzzles each have exactly one answer.
- **Step 3, grade** (`techniques.ts`, `grade.ts`): three human tricks, easiest first: Last cell (in a box, row or
  column), Only spot (in a box, row or column), Only number for cell. Each move carries a plain-English "why",
  which will become the hint's Explain text. If the tricks finish the puzzle, it's Easy. Seen so far: puzzles
  with 40, 34 or 30 numbers left were Easy; one with 26 got stuck. Check: every trick move in 20 puzzles
  matched the real answer.
- **Lesson:** a new check caught a real bug. The checker counted a full grid that broke a rule as "1 answer".
  Fixed: it now rejects rule-breaking givens up front.
- Commits (local): 0ac426a, 1319ba6, 1034649.

## 2026-10-20 — Project set up
- Took over from a Claude Chat agent. Unzipped its handoff into `docs/02 Hand-off from Chat/`.
- Created the docs layout (same shape as CheckBuddy). Local git repo started.

## 2026-10-21: Trick tests start at the trick
- Colin couldn't find Pairs, Hidden pairs, X-wing or Y-wing: each showed up only 11–23 hints in.
- The maker now fills in the easy numbers first, so each test's very first hint is its trick. Pairs needed
  a new puzzle (the old one always needed Pointing first). The Expert puzzle is left as it was.
- Check updated: each trick test opens on its trick. 34 checks pass.

## 2026-10-21: A trick and its number are two hints
- Colin clicked through Tests 1–4 and got lost: the answer cell lit up while he was still reading about the
  pair, the pair was never written down, and the blue blocking lines were too faint to see.
- Now a trick hint never shows an answer cell. Its Show me writes pencil marks (e.g. "8 9" in a hidden pair,
  the pair plus cleared cells for Pairs, the three cells for Y-wing). The next hint reads those marks and
  places the number. The chain play-through ("Step 1 of 2") is gone.
- Blocking numbers draw a solid blue bar along the whole row or column they block (a tint for a box).
- New check: a rule-out hint never points at an answer cell. 34 checks pass.

## 2026-10-21: Trick hints mark only the trick's own cells
- Colin: the blue bars looked odd, and Pointing's pencil marks (167, 1678, 467 in the cleared cells) looked
  like the wrong spots. He expected a 5 in the two highlighted cells.
- Blocked lines are a light-blue shade again (now shown over the hint's own shading).
- Pointing/Claiming write the number as a corner mark in the cells where it can go. Pairs/Hidden pairs write
  the two numbers in the pair only. X-wing/Y-wing still write what's left in the cells they clear.
- Hints now read corner marks the usual way ("this box's N is in one of these cells"), only when they're right
  (wrong ones are ignored, not flagged), and a pair of matching two-number center marks. The next hint outlines
  those marks and shades the line they block, and says so in its explanation.
- Dropped "so the next hint can use them" from Show me. 34 checks pass.

## 2026-10-21: Hint colors flipped
- Colin: the hint's own row/column/box is now light blue, and the lines that blocking numbers cast are light red
  (blocking numbers get a red outline). The test server now runs in its own window so low memory doesn't stop it.
- Then: cells where the number can go, and the answer cell, are outlined blue (the placed number is blue too).
  Rule: blue = can go / goes here, red = can't go.

## 2026-10-21: Stripes vs red, R8C6 names, Pairs says why, drag-to-select
- Colin's rule: a plain red shade = there's already that number in the row/column/box; red stripes = ruled out
  by a trick or your marks (e.g. the cells your corner 7s rule out). Hints now stripe those cells.
- Cells are named R8C6 in hint text (was "row 8, column 6", which read badly with commas).
- Pairs now says why the two cells are down to two numbers ("every other number is already in their row,
  column or box").
- Sudoku drag-to-select (like Star Battle): press and drag over cells, or Ctrl/Shift-click to add; a number,
  pencil mark or Erase then changes them all (a pencil mark comes off all of them if they all have it).
  Givens are skipped. One Undo per change.
- Kept Pointing's marks in the corner, not the center: a lone center 5 would mean "this cell is a 5".

## 2026-10-21: Pairs in two steps, X-wing marks its corners
- **Pairs** (Colin: Tricks 3 still unclear): Explain says what the box still needs, then which line already has
  the other numbers ("Box 8 still needs 2, 3, 4, 5 and 9. Column 6 already has 4, 5 and 9, so R8C6 and R9C6 can
  only be 2 or 3."). Those numbers are outlined in red with their line.
- **X-wing** (Tricks 5): Show me puts a corner mark in the four cells where the number can go, not full pencil
  lists in the cells it clears. `fromGroups` reads X-wing corner marks back (used only if right), so the next hint
  places the number. A single corner mark in a box no longer counts as "the box's N is here".
- Colin: Tricks 1–4 good now. Y-wing (Tricks 6) still writes pencil lists in the cell it clears; see what he says.
- **Checked:** 35 checks (new: X-wing marks its 4 corners, then a number follows). Browser: Tricks 3 and 5.

## 2026-10-21: "Only number for cell" in two steps when marks are involved
- Colin (Tricks 5, the 3 hints after the X-wing): "every number except 3 is either already in its row, column or
  box, or ruled out" was too much at once. Now: "R5C6's row, column and box already have 1, 4, 5, 6, 7, 8 and 9.
  That leaves 2 or 3. It can't be 2: your marked 2s say column 6's 2 is at R2C6 or R7C6. So it's a 3."
- How: the step's text has a `{ruled}` slot; `withNotes` fills it with one reason per ruled-out number, from each
  mark group's new `why(r, c, n)` (pairs, box corner marks, X-wing corner marks, the cell's own pencil marks).
- **Checked:** 35 checks; Test 5's next 3 hints printed from the engine.
- Follow-up (Colin: "yes"): the board shows only the part of the X-wing marks that rules out that cell (column 6
  and its two marked 2s), not both columns. Mark groups can give a `near(r, c)` part. Checked in the browser.

## 2026-10-21: Y-wing in two hints, colored cell names
- Colin (Tricks 6): the Y-wing "went a little too far" and the words didn't match the board. All four fixes:
  1. **Colored names:** from Explain on, cell names in the hint text are blue for the trick's cells and red for
     ruled-out cells, matching the board (all hints, `paint` in `sudoku.js`).
  2. **Two hints:** first "R4C7 can only be 1 or 3, R5C8 1 or 8, R3C7 3 or 8"; Show me writes those pencil
     marks. Then the Y-wing, with the marks on the board (`hint.ts`, skipped if the marks are already there).
  3. **Why each is 8:** "If R4C7 is 1, R5C8 can't be 1 too (it shares a box), so R5C8 is 8."
  4. **Names the loser:** "R6C7 shares a box with R5C8 and a column with R3C7, so it can't be 8."
- **Checked:** 36 checks (new: Y-wing writes pairs first, then rules out). Browser: both Y-wing hints.

## 2026-10-21: On GitHub, live on GitHub Pages
- Repo `colinchia2/SolveBuddy` (PUBLIC, Colin's choice: free Pages). No PythonAnywhere for SolveBuddy.
- Live: https://colinchia2.github.io/SolveBuddy/ (opens Sudoku). Every push to main runs the checks, builds the
  site (`scripts/build_site.ts` → `_site/`, engine .ts → .js) and publishes it (`.github/workflows/pages.yml`).
  A push that fails the checks doesn't publish.
- Pages now use relative paths so the same files work on localhost, Pages and (soon) inside the app. The local
  server sends "/" to `/web/sudoku.html` (needs a server restart to take effect).
- **Checked:** built site served locally (Sudoku hints + Star Battle); live site loads and hints work.
- **Next:** phone app at `C:\dev\SolveBuddyApp` (WebView of the live site + offline copy, one production build,
  every native module and purpose string up front; never build without Colin's go).

## 2026-10-21: Phone app shell ready for its one build (not built)
- **Site:** the build now also makes `app/sudoku.html` and `app/starbattle.html`: one file each with style, code
  and packs inside (esbuild; pages read `window.SB_PACKS` before fetching). Checked: served alone, both load and
  hints work.
- **App:** `C:\dev\SolveBuddyApp` (local git; Expo project @colinchia2/solvebuddy, bundle com.colinchia.solvebuddy,
  SDK 56 like CheckBuddy). WebView opens the newest saved page (or the packed-in copy) with GitHub Pages as its
  address, so progress stays put and it works offline. Downloads newer pages in the background → a git push
  reaches the phone next launch, no build, no OTA. Haptics bridge, screen stays awake.
- **Installed up front:** web view, Liquid Glass, blur, haptics, notifications, mic + speech, photos/camera,
  image editing, media library, files, sharing, clipboard, keep-awake, audio, store review, splash, links,
  gradients, SVG, gestures, animations, screens + navigation (native tab bar), storage. Left out: Google sign-in,
  calendar, contacts, location (SolveBuddy has no accounts).
- **Purpose strings:** camera, photos, save to photos, microphone, speech. Background audio turned OFF (Apple
  rejects unused background modes). `scripts/check-build.mjs` checks all of it: 14/14 pass.
- SDK 57 exists (expo-doctor warns of an SDK 56 memory issue); stayed on 56 because CheckBuddy built fine on it.
- **Waiting on Colin:** icon colour (blue logo vs the app's terracotta), then his go for the build.

## 2026-10-21: Blue main screens + the app around them (ready to build)
- **Web:** `home.html` (face top left, tap = wink + hop + buzz; streak chip; game tiles, 4 "Coming soon"; level
  picker incl. Trick tests → plays the next unsolved puzzle), `packs.html` (7 packs on the phone with progress;
  "Coming soon": Killer, Thermo, Two-star), `stats.html` (streaks, month calendar, by puzzle, % without hints).
  Shared: `bridge.js` (app bridge, packs, solve log `solvebuddy.solves`), `screens.js/.css`. Game pages: blue brand
  tokens (`--brand*`; hint red stays `--accent*`), back button works, hints counted, each solve logged.
  App mode (`html.app`): full screen, 390-wide viewport on every iPhone, test strip hidden.
- **App:** Apple's native tab bar (`createNativeBottomTabNavigator`) Library · Packs · Stats, games on a native
  stack (swipe back), opening animation copied from TasteBuddy (`src/SplashOverlay.js`; Home reports its logo
  spot), keep-awake only in games, `--tabbar` padding injected.
- **Checked:** 36 checks; all 5 pages in phone-sized frames in app mode (layout, Play → open message, back →
  close message, Home logo spot 16,26 size 40); app bundles (953 modules); pre-build check 16/16.
  NOT checked: anything on a real iPhone (tab bar, animation, haptics). Fixes for those go by OTA, no build.
