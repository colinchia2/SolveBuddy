# SolveBuddy — session primer

Read this first in any new session ("pick up SolveBuddy"). Short on purpose.

## Right now (11/1: backlog triaged by Colin)
- **1/2/2027: Crowd Cannon, a new Arcade game. In progress:** steps 1 to 4 of 5 (on his phone, levels, upgrades, fairness) built, waiting on Colin's play. Plan: backlog "Next up" 0. Source: `~/Code/Personal/Games/CrowdCannon` (README first); never hand-edit `web/crowdcannon.*`.
- **12/30: new Library top and livelier Stats (Colin liked the mock-up), live; Colin 12/30: "looks good".** Live headline, one Resume card, Stats draws itself, calmer Stats cards, Reduce Motion followed everywhere. Check: `checks/library_stats_page.mjs`. Build log 12/30.
- **12/28: Colin's four new games.** Snake Burrows and Snake Drop: live, played on his phone, his fixes shipped (names still
  placeholders). Zombie Gates and **Lemonade** ("a billion lemons"): live in the Library's new **Arcade** section.
  **Save point 12/30: Colin is happy with where Lemonade is; nothing in progress.** He'll probably come back with more on
  Lemonade or Zombies; wait for his notes. To pick up either one: its README (next line), then backlog "Arcade games".
- **Arcade games live outside this repo:** `~/Code/Personal/Games/ZombieGates` and `.../Lemonade`, each with a README to read
  first. Never hand-edit `web/zombies.*`, `web/lemonade.*` or `web/three.js`; the game's `build.mjs` writes them.
- **12/2–12/3 (contained build, all pushed; Colin happy, "this looks so good"):** his voice note is done: every game
  counts toward the week, 100/50 Star Battles per level, tap the streak, Five Letters top buttons + Rapid fire + letter
  hint, three tabs (app OTA on build 4, fingerprint a8d890c0), and a streak pop-up before Solved on the week's first 3
  puzzles. Nothing in progress, no OTA waiting.
- **12/3 (contained build, pushed + published):** level lists open at once: only the first 30 levels pop in, the rest
  are there and tappable right away (build log 12/3). Nothing in progress.
- **Mockups live in `docs/design/` now.** The 12/3 cleanup deleted the old mockup and checklist artifacts, so
  claude.ai/artifact links in older log entries no longer open. Publish a new artifact for Colin to see a mockup on his
  phone, and keep the HTML in `docs/design/`.
- **11/5–11/9 (contained build, all shipped and checked by Colin on phone and iPad):** the 11/5 voice note is done
  except the snake game, which is now `08_BACKLOG.md` "Next up" #1 (build log 11/6 entries). New rules for hints are in
  the backlog's "Decided" (11/5–11/6). Test gotcha: run the page test with Node 24 (`fnm exec --using=24`).
- **Next up = `../02 Log & Backlog/08_BACKLOG.md` "Next up"** (Colin's 11/1 triage). First: **talk through the app's
  structure (Packs vs Library vs Get more)**, before more building. Then: clean up old hosting code, a daily puzzle for
  streaks, the Stats tab's older glass cards, making Shikaku puzzles by hand in Import. Everything else is under
  "Backlog" (FactPack items live there too).
- **11/2:** hint fixes, finished-puzzle hints, Sudoku grey-out, iPad tabs and Start fresh all pushed and done (status
  11/2). Solve log gotcha: `solves()` hides solves before `FRESH_AT`; the streak uses `allSolves()` (`docs/START_FRESH.md`).
  Start fresh is live on Pages (c49f43e); it reaches each device once Colin reopens the app (wait ~30 s, swipe away, reopen
  twice). If his old solves still show after that, the device hasn't loaded the new pages yet.
- **Done:** the freeze fix (10/29 OTA, app `f9bce34`), all hint items, the Water Sort items, round 10/27.
- **Rules:** run `node checks/run_all.ts` before every push (GitHub won't publish on a FAIL); never `eas build`/
  `eas update` without Colin's go; one app folder (`C:\dev\SolveBuddyApp`).
- **To pick up, read:** this section + Key rules; `../02 Log & Backlog/08_BACKLOG.md` "Next up"; the build log's newest
  entries; `Buddies\00 Family\00_PRIMER.md` "How Colin works".

### Earlier: save point 2026-10-27 (round 10/27 FINISHED)
- **10/29: freeze fix LIVE on Colin's phone (OTA from app `f9bce34`).** Pages start over if the iPhone shut them down
  (build log 10/29). Colin will say if it still freezes after hours away; nothing else waiting.
- **Round 10/27 is done and Colin checked it on the phone ("those are all good").** Every item S1–S18 + F1 built and
  pushed, or on the backlog. His checklist: https://claude.ai/artifact/3VEN9gjNrLCxQdZEwXPKvU (db `checks`); the last
  4 "doesn't" + 2 "maybe" were fixed in the final push (60e85d2). Build log 2026-10-27 has every step.
- **Nothing in progress. No OTA waiting.** App build 545730d (iPad) is on Colin's phone; pages ship by git push.
- **Rules:** run `node checks/run_all.ts` before every push (GitHub won't publish on a FAIL); never `eas build`/
  `eas update` without Colin's go; one app folder (`C:\dev\SolveBuddyApp`).
- **To pick up, read:** this section + Key rules; `../02 Log & Backlog/08_BACKLOG.md` "Next"; the build log's 10/27
  entries (newest first); `Buddies\00 Family\00_PRIMER.md` "How Colin works".

### Earlier: save point 2026-10-25
- **Done + Colin confirmed 10/25: "SolveBuddy is all good."** He ran the app OTA (app `948e38d`): tapping the
  Library tab again goes home; Nonogram and Shikaku are built into the app (GAMES + packed pages). Also confirmed on
  the phone: Shikaku Patches clues, his imports, the resume card, and the drag fixes (`24b6c02`). Build log 2026-10-25.
- **Nothing in progress.** No OTA waiting.
- **Next (Colin picks): the bigger features already in the backlog.** First the talk about Packs vs Library (backlog
  A), then D Stats tab, E Killer hint speed, in-app photo reading, new games.
- **Small, optional:** drop `bridge.js` HOSTED + the hosting in `scripts/build_site.ts` (safe now; keeping it only
  helps an older app copy). The haptic OTA items (glass back → selection, etc.) are still parked; ask Colin first.
- **Rules:** never `eas build`/`eas update` without Colin's go (he runs it); one app folder (`C:\dev\SolveBuddyApp`).
- **To pick up, read:** 1) this section + Key rules; 2) `../02 Log & Backlog/08_BACKLOG.md`, "Next";
  3) `../02 Log & Backlog/06_BUILD_LOG.md`, the 2026-10-25 and 2026-10-24 entries; 4) `Buddies\00 Family\00_PRIMER.md` "How Colin works".

### Earlier: save point 2026-10-24, evening
- **Done + Colin confirmed 10/24:** Nonogram clue bar, no "New"/"zoom" labels, stronger haptics, and **Shikaku**
  ("Looks great!"; pages only, inside the app's Star Battle page via `?game=shikaku`; 8×8 / 10×10 / 12×12, 10 each;
  hints may draw partial patches; build log 2026-10-24 "Shikaku").
- **Pushed later 10/24 (pages only, waiting on Colin's phone test):** Shikaku Patches clues + a "Patches 8×8" pack,
  his LinkedIn Patches and Queens screenshots in the Import tab, the Shikaku resume card shows the board, drag label
  = just the count. Build log "Shikaku Patches clues".
- **⏰ WAITING ON COLIN: the app OTA, when he's home and says "ready".** Remind him at the start of the next chat.
  Before he runs it, in `C:\dev\SolveBuddyApp`: add "nonogram" + "shikaku" to App.js GAMES, `node scripts/pull-pages.mjs`,
  `npx expo export --platform ios`, check the fingerprint is still `513e3eaf…`, commit + push the app repo. Then he runs:
  `npx eas-cli update --channel production --environment production --platform ios --message "Library tab goes home; Nonogram + Shikaku built in" --non-interactive`
  and reopens the app twice. It also carries the Library-tab change (app `b029133`). After it lands: drop `bridge.js`
  HOSTED + the hosting in `scripts/build_site.ts`.
- **Can fold into that OTA if Colin agrees:** glass back button buzz → `selectionAsync`, light impacts → selection,
  "warn" → warning notification (backlog top).
- **Then:** backlog A (talk: Packs vs Library), D Stats tab, E Killer hint speed.
- **To pick up, read:** 1) this section + Key rules; 2) `../02 Log & Backlog/06_BUILD_LOG.md`, the 2026-10-24
  entries; 3) `../02 Log & Backlog/08_BACKLOG.md`, "Next"; 4) `Buddies\00 Family\00_PRIMER.md` "How Colin works".

### Earlier: 2026-10-23
- **Pushed: Nonogram + two-finger zoom, with Colin's phone-test tweaks.** Tap × first (like Star Battle) with a quiet
  "× · ■" switch for fill-first; a drag paints what its first square shows; tap a line's numbers to × the rest when
  it's right (shake if not); no row/column highlight; zoomed boards use the whole space between the info row and the
  dock. Build log 2026-10-23 "Nonogram phone-test tweaks". **Next:** Colin's next phone round.
- **App note:** the app only opens pages it lists, so in the app Nonogram rides inside `app/starbattle.html`
  (`?game=nonogram`, `bridge.js` HOSTED). At the next app-shell change, add "nonogram" to App.js GAMES + pull-pages.

### Earlier: save point 2026-10-23, from the Buddy Family chat
- **Shipped 10/23 (live):** haptics (Sudoku select/drag ticks, Star Battle per-cell drag taps; star stays the firmer
  thud, Colin agreed), the **calmer screens** redesign (Library, pick-a-pack, one pack, Packs tab as blocks, Import as
  blocks; approved mockup `docs/design/calmer_screens_mockup.html`), Killer/Thermo no longer "coming soon", and the
  header frost fades lower (not at the smile). Build log 2026-10-23.
- **Next on pick-up:** backlog "Next", the 10/23 block at the top: **A. talk about the app's structure first**
  (Packs vs Library is confusing), then Shikaku (Patches-style), Nonogram 15×15 with zoom, Stats tab, the Killer hint-speed check.
- Older detail below (10/22) still holds.

### Earlier: save point 2026-10-22, evening
- **Live on Colin's phone** (app `C:\dev\SolveBuddyApp`, iOS build on runtime 513e3eaf…; pages from GitHub Pages):
  4 tabs (Library · Packs · Stats · Import), 4 games: Star Battle (Single 8×8 Easy 10 + Expert 10, Double 10×10
  Expert 10, Triple 12×12 Hard 10), Sudoku (Easy/Medium/Hard/Expert 10 each + 6 Trick tests; Killer Easy 5 + Expert 5; Thermo Easy 5 + Expert 1), Water Sort
  (30 levels), Block Drop (endless). Import tab: Star Battle any size 5–12 with 1–3 stars, Sudoku 9×9, Water Sort
  4–18 tubes; build one by hand, or Colin sends a screenshot to Claude in chat and Claude adds it to
  `packs/imports.json` (4 Star Battles added 10/22, read with `scripts/read_starbattle_screenshot.py`: thick-line reading +
  "exactly one answer" check).
- **App backup:** `C:\dev\SolveBuddyApp` pushes to the private repo `colinchia2/SolveBuddyApp` (since 10/22).
- **This chat is closing.** From now on Colin uses ONE agent for all Buddy apps ("pick up Buddy Family work"):
  `Buddies\00 Family\00_PRIMER.md`, section "How Colin works from now on".
- **Next (backlog top):** in-app photo reading (needs a small server, likely a Cloudflare Worker since SolveBuddy
  never uses PythonAnywhere, + a SolveBuddy Anthropic key Colin makes; ~1–3¢ a photo); deeper 3-star "What if" so a real Expert Triple pack is possible; Sudoku variants;
  after-puzzle review; new games (Binairo, Shikaku, Five Letters, Groups).
- **Open questions:** none waiting. **Colin is playing for a few days (from 10/22) and will come back with comments**:
  start by asking for them, then work through them one at a time. Next steps otherwise: backlog "Next".
- **To pick up, read:**
  1. This section, then "Key rules" and "How to ship" below.
  2. `../02 Log & Backlog/06_BUILD_LOG.md`: the 10/22 entries.
  3. `../02 Log & Backlog/08_BACKLOG.md`: "Next".
  4. Code map: `web/` (pages; `bridge.js` = GAMES, saves, haptics, imports; `zoom.js` = two-finger zoom), `engine/<game>/` (rules, hints,
     makers), `checks/run_all.ts` + `checks/pages_smoke.mjs` (hidden-browser page test).

## How to ship (SolveBuddy)
1. `node scripts/build_site.ts`, `node checks/run_all.ts` (all PASS), and with `node web/server.ts` running,
   `node checks/pages_smoke.mjs` (hidden Chrome, no tabs; Colin asked not to drive his Chrome).
2. `git push` = pages live on GitHub Pages; the phone gets them after open, ~15s, quit, reopen twice.
3. Only if the app shell changed (or to refresh the packed starting copy): in `~/dev/SolveBuddyApp` (Mac, Node 24 via
   `fnm exec --using=24`), `node scripts/pull-pages.mjs`, bundle check (`npx expo export --platform ios`), fingerprint
   must still be a8d890c0… = build 4 (`npx expo-updates fingerprint:generate --platform ios`; 12/3; the overall hash is
   the LAST "hash" in its output, the first ones are per-file: 12/15), then
   `npx eas-cli update --channel production --environment production --message "…" --non-interactive`.
   Never an EAS build without Colin's explicit go.

## Read in this order (general)
1. `05_PROJECT_STATUS.md` (this folder): where things stand.
2. `../02 Log & Backlog/06_BUILD_LOG.md`: the newest entry only.
3. `../02 Log & Backlog/08_BACKLOG.md`: what's next.
4. When needed: `docs/02 Hand-off from Chat/SOLVEBUDDY_HANDOFF.md`: the full spec, decisions and rejected ideas.

## Key rules
1. **Less is more** with Colin: plain English, short, ~5 ideas per message, no code in messages, one thing at a time.
   If he asks for more than that at once, slow it down and say why.
2. **Port, don't redesign.** The mockups in `docs/02 Hand-off from Chat/design/solvebuddy/` define the look and
   behavior. Changes are Colin's call: show him first, then build. Don't bring back anything in handoff §7.
3. **No AI at runtime.** Hints and puzzle-making come from a code solver, so they're always right.
4. **Fully offline.** Puzzles and hints must work in airplane mode.
5. **Icons, never emoji**, in screens and mockups.
6. **Every fix ships with a free check** in `checks/run_all.ts`. Run `npm run checks` before committing.

## How to run things
- Node 24 runs the TypeScript files directly. No install step. On the Mac the default `node` is 20, so run every
  script as `fnm exec --using=24 node …` (12/3). The test server serves pages under `/web/` (e.g. `/web/home.html`).
- `node scripts/step1_full_grid.ts`, `step2_erase.ts`, `step3_grade.ts` show each Sudoku step working.
- `node scripts/step4_make_easy.ts` / `node scripts/starbattle_make_easy.ts` remake the Easy packs (overwrites).
- **Test page:** `node web/server.ts`, then open http://localhost:4321. Plays both packs with real hints.
  It runs the real engine in the browser (the server strips the TypeScript types). Shared styles live in
  `web/common.css`. Settings are remembered in the browser under `solvebuddy.settings`.
- `npm run checks`: 21 free checks (rules, one answer, grades, hints solve every pack puzzle, mistakes first).

## Gotchas already hit
- **Run `node checks/run_all.ts` before every push.** GitHub's Publish site runs it and refuses to publish on a FAIL,
  and some checks load web/bridge.js in Node (no `document`): page code there must not touch the page at load (10/27).
- **Never bulk-edit files with PowerShell `Get-Content`/`Set-Content`.** It read UTF-8 as the wrong encoding and
  garbled every ×, · and →. Use the Edit tool, or Python reading/writing bytes as UTF-8.
- Browser test tools drag in one jump, and so can a fast finger. Drag code must fill in the cells in between.
- The answer-counter must reject a puzzle that already breaks a rule. Otherwise a full but wrong grid counts as
  "1 answer". It's fixed and covered by a check.
