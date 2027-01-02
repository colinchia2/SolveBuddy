# SolveBuddy — backlog

Top item = what's next. Lists set by Colin's triage on 11/1 (priority High / Med / Low, blank = not set; size S / M / L).

## Next up
0. **Crowd Cannon: Colin's 5-step plan (said "do it" 1/2/2027)** · he plays and sends notes after each step
   - Step 1, on his phone: done 1/2, he likes it.
   - Step 2, levels: built 1/2, waiting on his play. Nine hand-made (each teaches one thing: moving gates, bad gates, two crates, faster reds; boss every third), then fresh ones each play; three places (canyon, snowy forest, volcano).
   - Step 3, built 1/2, waiting on his play: coins, 1 to 3 stars, four upgrades: fire speed, stronger guys, tougher cannon, coin bonus.
   - Step 4, done with step 3 (retune again if his notes say so): fair difficulty: test players on every level, a good player wins in one or two tries.
   - Step 5, built 1/2, waiting on his play: sound, vibrations, three saves, a safe start over.
1. **Final names for the five new games** · S
   - Snake Burrows, Snake Drop, Zombie Gates, Lemonade and Crowd Cannon are all placeholders. Colin picks.
2. **Clean up old hosting code** · Low · S
   - Still needed for now: Five Letters and Groups (11/6) ride in the starbattle page. Only after an app update adds
     "fiveletters", "groups", "burrows" "snakedrop", "zombies", "lemonade" and "crowdcannon" to App.js GAMES can `bridge.js` HOSTED and the hosting in `scripts/build_site.ts` go.
3. **A daily puzzle for streaks (streaks already show)** · M
4. ~~Stats tab still uses the older glass cards~~ · done 12/30
5. **Make Shikaku puzzles by hand in Import** · M
   - Today only Claude adds them from a screenshot.
6. **Remove the old packs.html page** · Low · S · only once both devices have the 12/3 three-tabs OTA
   - Nothing links to it any more; leaving it costs nothing, so no rush.
7. **App opens instantly on weak signal** · S · needs an app build, only on Colin's go
   - app.json `fallbackToCacheTimeout` 3000 makes launch wait up to 3 s for an update. Set it to 0. (Fonts part shipped 11/10.)

## Backlog
0. **Arcade games: when Colin comes back to them** · no date (12/30: happy with both for now)
   - Lemonade: he hasn't said yet if the vibrations are too much, too light or right. Ideas: egg farm and hotel as later places.
   - Zombie Gates: nothing asked for. Ideas: more bosses. Either game could become its own app if it gets really good.
   - Optional: faster publishing. Branch `faster-publishing-ready` needs the GitHub sign-in to have "workflow" permission.
1. **FactPack: next cards** · High · M
   - Review card batches 2 and 3.
   - Re-run the Denver roads card.
   - Roads cards for SF, LA and Tokyo; redo NYC.
2. **iPad check and layouts** · M
   - Go through it with Colin on the iPad, both ways up (he only looked quickly 10/27); fix what he finds, one at a
     time. Every screen has its own iPad layout now (11/2).
3. **FactPack: housekeeping** · S
   - Give it its own git repo.
   - Ski cards false alarm.
   - Clear old test maps.
   - Hide words like BART, WMATA, CTA.
   - Rebuild the overlay page.
4. **Read puzzles from a photo inside the app (needs a small server and a key)** · L
   - A small server holding a SolveBuddy Anthropic key (Colin makes and adds the key; Claude never sees it). Not
     PythonAnywhere (10/21 decision), so likely a free Cloudflare Worker; ask Colin. ~1–3¢ a photo; the confirm screen
     already exists. Until then Colin sends screenshots in chat.
5. **Real downloadable packs (like Halloween)** · Low · L
6. **Stats charts, and syncing stats across devices** · Low · L
7. **FactPack ideas: a roads hint from parks and water; own subway diagrams** · Low · L
8. **More Sudoku variants** · Low · L
   - More Thermo Expert, Medium and Hard levels, cage outlines.
   - Later: Arrow, rules from a photo.
9. **After-puzzle review: "here's what you could have done"** · Low · L
10. **New games** · Low · L
    - Binairo. (Five Letters and Groups shipped 11/6; the snake games 12/27.)
11. **Five Letters and Groups on the Stats tab** · Low · S · optional (Colin 11/9)
    - Today each keeps its own numbers (`solvebuddy.fiveletters`: played, won, streak; Groups: none). Log their games
      like the other puzzles so they show on Stats and count toward streaks.

## Done 12/2–12/3 (contained build, Colin's voice note; build log 12/2–12/3)
- Every game counts toward the week · many more Star Battles · tap the streak · Five Letters top buttons, Rapid fire
  and letter hint · three tabs (the Packs question: Packs tab dropped, Colin 12/3) · streak pop-up before Solved.
- Level lists open at once: only the first 30 levels pop in, the rest are there and tappable right away (12/3).

## Done (marked by Colin 11/1)
- Freeze fix (10/29 OTA, app `f9bce34`).
- All hint items: Star Battle hint polish, Killer hint speed (backlog E, 59df283), the slim hint card's stray line (S3).
- Water Sort items: par, shades per import, pour chains.
- The quick "Solved!" screen.
- Everything from the 10/20 ideas and the 10/22 voice note: import, Water Sort, Two-star Star Battle, Block Drop,
  Expert Star Battle + Sudoku, the blue look, Killer + Thermo, Nonogram, Shikaku.
- Everything from the 11/5 voice note except the snake game (Colin checked it all on phone and iPad, 11/9): bigger
  Sudoku numbers on iPad, hints that leave pencil marks alone, step-by-step hints for every Sudoku hint type, Star Battle
  hints that head for the next star, the Nonogram clue bar off the board on iPad, Five Letters, Groups.
- Everything from the 11/10 voice note (build log 11/10–11/11): Star Battle Try it, Restart keeps the clock, Five
  Letters numbered words + All words, pages load on weak signal (own fonts), one-star Hard Star Battle (50).

## Decided
- 11/10 (Colin): **Try it** is off by default; Go back leaves the tried cell as it was, ringed, "That didn't work",
  same for a star or an ×. **Keep my time** on Restart is on by default. One-star Star Battle is Easy, Hard, Expert.
- **SolveBuddy is blue (Colin, 10/21).** App icon = the blue light-bulb face. The app's terracotta accent changes to blue
  (web change, no build). Hints keep red for blocked cells, separate from the brand blue. Mock it first.
- 10/20: v1 = **Star Battle + Sudoku** (Classic 9×9). Both have finished screens, and they're
  the ones Colin gets stuck on most. Other games and Sudoku variants come later.
- 10/20: puzzles are **made by the app**, with no importing for now (later the same day Colin asked for
  screenshot import; built 10/22). Made puzzles are always checked and graded;
  imported ones may belong to someone else and would still need checking.
- 10/20: first build = 5 Easy 9×9 Sudokus + 5 Easy 8×8 Star Battles, step by step so Colin understands how
  each is made. Done.
- 10/20 (Claude's pick, Colin didn't object): the engine is written in **TypeScript** so the iPhone app and the
  website share one copy of the puzzle logic. Tricks live in one ordered list, and the same list drives
  the Hint button.
- 10/20 (Colin): **Easy Sudoku keeps 2–6 numbers in every row, column and box.** Why: an empty row or an
  almost-full row looked lopsided.
- 10/20 (Claude, after seeing lopsided output): **Star Battle regions are 3–14 cells** (no 1-cell freebie, no
  giant region). Even sizes made one-answer layouts rare, so the generator now *repairs* layouts (moves a cell
  into a neighboring region to break a second answer) instead of starting over.
- 10/20 (Colin): test on a **localhost page before any app** ("not ready to make it an app yet").
- 10/20 (Colin): the game screen gets its own **settings button** (sliders icon, next to Restart). It opens a
  "Game settings" sheet with the toggles for that puzzle (Show timer, Show mistakes as I play, plus the
  per-game ones), so you don't have to leave the puzzle. Same settings as the main Settings screen.
  Why: sometimes he wants wrong numbers flagged as he places them, sometimes not.
- 10/20 (Colin): Star Battle "Auto-cross around stars" is **off by default** (the Settings mockup had it on).
- 10/20 (Colin): Star Battle **press-and-drag marks ×** on every empty cell you pass (starting on an × wipes
  instead). Same on mouse and finger. One drag = one Undo. Fast swipes fill the cells in between.
- 10/20 (Colin): **a hint only uses what's on the board**: correct numbers and your center pencil marks. Never
  a hidden "earlier step". Prefer hints that end in a placed number; if it needs rule-outs first, Show me plays
  the short chain (up to 3) step by step. If no short chain exists, give one rule-out and write it into pencil
  marks so it's visible. Why: "an earlier step that I didn't see... then I don't know that." Corner marks are
  not read as "this cell is one of these" (see 10/21: they're read as "this box's N is in one of these").
- 10/21 (Colin): **a trick and the number it leads to are two separate hints.** The trick hint writes its
  result into pencil marks and shows no answer cell; the next hint uses those marks to place the number.
  Why: one hint that jumped from the pair to a number in another box was hard to follow.
- 10/21 (Colin): **a trick hint's pencil marks go only in the trick's own cells** (a 5 in the two cells where
  5 can go; the pair's two numbers), never full lists in the cells it clears. Hints read corner marks as "this
  box's N is in one of these" when they're right. Why: "be careful with pencil marks, that would be confusing."
  X-wing / Y-wing still write full lists in cleared cells; revisit when Colin plays Tests 5–6.
- 10/20: design-checker warnings about Inter, glass borders and nested cards are left as-is, because they
  come from the approved mockups.
- **10/27 (round 10/27, Colin's picks; mockups https://claude.ai/artifact/UmE8Eo1KnGWSXb8xB7haKK):**
  - Corner pencil marks: smallest first, 3 top right, 3 bottom left, 3 bottom right; top left left free for a cage sum.
    (He tried the keypad layout first and didn't like it.)
  - "Show mistakes" reds a pencil mark only when it clashes with a number you can see; never checked against the answer
    (that would give it away).
  - Hints used = a small number on the Hint button's corner (tap = "Hints used"); not a line above it.
  - Hint card = the slim card in the bottom bar's spot; boards stay centred (his 10/22 rule), never moved up.
  - Water Sort par stays visible after a hint, greyed "hint used"; it just doesn't count.
  - Pack pictures = option C: the pack's first puzzle as it starts + a size sticker; never progress, never the answer.
  - No Patches pack and no LinkedIn screenshots ("those come from LinkedIn, I don't want them"). Shape clues stay in the
    engine only for imports.
  - Shikaku: no line of text under the board, ever.
  - Water Sort and Block Drop need no pack picture (no pack list).
- 10/20 (Colin): **said no to Flow Free.** His App Store version is already perfect and free.
- 11/5 (Colin): **wrong pencil marks are fine.** A hint never flags or clears them, because that gives the answer away.
  A lone mark ("1" in two squares = "the 1 is in one of these") is only read once a real trick proves it.
- 11/5 (Colin): **hints go step by step**: each one stands alone (never mentions an earlier hint), starts by pointing
  somewhere ("Look at this cage"), says what we know before using it, and gives every ruled-out way or square its
  reason. No cell codes like R9C8, no sums with plus signs. Blue box = answer, red box = blocker, red × = ruled out.
- 11/6 (Colin): **Star Battle hints head for the next star.** Over 5 steps the hint asks first ("Walk me through it" /
  "Just show me the star"). "A really hard puzzle is just truly a really hard one for a reason."
- 11/6 (Colin): **Five Letters is green**, not blue, with fun letter animations. Our own word lists, not Wordle's.
- 11/6 (Colin): **Groups are his own**, made in the app from things he sees, not made for him. 4 to 8 words a group,
  yellow / green / blue / purple for difficulty, a word in two groups is a trap, search and filter on every list.
- 12/3 (Colin): **a level list is ready in 2–3 seconds, and any level you can see you can tap.** Never make him wait
  for a long cascade (300+ Star Battle levels took ~10 s). Only the first screenful pops in; `run_all` guards it.

## Open questions
None. The handoff §9 ones are answered or now on the lists above.
