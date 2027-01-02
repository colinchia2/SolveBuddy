// Page smoke test in a hidden browser (no Chrome tabs; Colin 10/22: "the Chrome thing slows us down").
// Opens every page on the local test server at phone size, fails on any page error, and plays a few things through.
// Run: node web/server.ts (in another window), then node checks/pages_smoke.mjs
import { chromium } from "playwright";

const BASE = "http://localhost:4321/web/";
const browser = await chromium.launch({ channel: "chrome" }); // the installed Chrome, run hidden (no tabs)
// Start fresh (11/2) hides solves from before a fixed day; the checks seed made-up dates, so every page here starts
// with no cutoff (SB_FRESH_AT = 0). The "Start fresh" check below sets its own.
const noCutoff = () => { window.SB_FRESH_AT = 0; };
{ const nc = browser.newContext.bind(browser); browser.newContext = async (o) => { const c = await nc(o); await c.addInitScript(noCutoff); return c; }; }
// Web fonts stay out of the test: a slow font download could hang a page load (11/6). Layout checks don't need them.
const noFonts = (c) => c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
{ const nc = browser.newContext.bind(browser); browser.newContext = async (o) => { const c = await nc(o); await noFonts(c); return c; }; }
// The streak pop-up (12/3) comes before the Solved card on a week's first 3 solves; checks written before it skip it
// (SB_NO_STREAK_POP). Its own check asks for it with newContext({ streakPop: true }).
const noPop = () => { window.SB_NO_STREAK_POP = true; };
{ const nc = browser.newContext.bind(browser); browser.newContext = async (o = {}) => { const { streakPop, ...rest } = o; const c = await nc(rest); if (!streakPop) await c.addInitScript(noPop); return c; }; }
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await noFonts(page);
await page.addInitScript(noPop);
await page.addInitScript(noCutoff);
const errors = [];
page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
let failed = 0;
const check = (name, ok) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) failed++; };

for (const p of ["home", "packs", "stats", "import", "sudoku", "starbattle", "watersort", "blocks", "nonogram", "shikaku", "burrows", "snakedrop", "zombies", "lemonade", "crowdcannon"]) {
  await page.goto(`${BASE}${p}.html`);
  await page.waitForTimeout(800);
  check(`${p} page opens with no errors`, !errors.some((e) => e.includes(`/${p}.html`)));
}

// Home → Star Battle shows the 3 packs, as one list under "Starter" (calmer screens, Colin 10/23).
await page.goto(`${BASE}home.html`);
await page.waitForTimeout(600);
await page.click('[data-game="starbattle"]');
await page.waitForTimeout(400);
const packs = await page.evaluate(() => ({ head: [...document.querySelectorAll(".c-ghead")].map((e) => e.textContent),
  rows: [...document.querySelectorAll(".c-row .g > b")].map((e) => e.textContent), more: !!document.querySelector('.c-link[data-act="more"]'), tabs: [...document.querySelectorAll(".tabs a")].map((a) => a.textContent.trim()) }));
check(`Star Battle shows 3 packs under ${packs.head.join(", ")} (${packs.rows.join(", ")}), no Get more link (${!packs.more}), tabs ${packs.tabs.join(" · ")} (Colin 12/3)`,
  packs.rows.join() === "Single,Double,Triple" && packs.head.join() === "Starter" && !packs.more && packs.tabs.join() === "Library,Stats,Import");
// One pack: the short name, solved tiles with no star badge, the key down to two.
await page.click('.c-row[data-set="0"]');
await page.waitForTimeout(400);
const one = await page.evaluate(() => ({ title: document.querySelector(".c-title h1").textContent, tiles: document.querySelectorAll(".ptile").length,
  badges: document.querySelectorAll(".ptile-star").length, key: [...document.querySelectorAll(".gp-key span")].map((e) => e.textContent) }));
check(`one pack: "${one.title}", ${one.tiles} puzzles, key ${one.key.join(" / ")}`,
  one.title === "Single" && one.tiles === 300 && one.badges === 0 && one.key.join() === "Solved, best time,In progress");

// Packs tab (Colin 10/23): one block per pack family, named once, totals from the real pack files; nothing that's
// playable is listed as coming soon (it once listed Killer and Thermo); tapping a block opens that pack.
await page.goto(`${BASE}packs.html`);
await page.waitForTimeout(800);
const tab = await page.evaluate(async () => {
  const { GAMES, loadPack } = await import("./bridge.js");
  const want = {};
  for (const [g, game] of Object.entries(GAMES)) for (const [i, s] of game.sets.entries()) {
    let n = 0;
    for (const k of s.levels) n += (await loadPack(game.packs.find(([key]) => key === k)[1])).puzzles.length;
    want[`${g}/${i}`] = n;
  }
  const got = {};
  for (const b of document.querySelectorAll(".btile[data-set]")) got[`${b.dataset.g}/${b.dataset.set}`] = Number(b.querySelector(".top .c").textContent);
  const block = (g, name) => [...document.querySelectorAll(`.btile[data-g="${g}"]`)].find((b) => b.querySelector(".n").textContent === name);
  const starter = block("sudoku", "Starter");
  return { want, got, starterN: starter && Number(starter.querySelector(".top .c").textContent),
    starterLv: starter?.querySelectorAll(".c")[1].textContent, sudokuBlocks: document.querySelectorAll('.btile[data-g="sudoku"]').length,
    ticks: document.querySelectorAll('[aria-label="On this phone"]').length, text: document.querySelector(".page").innerText };
});
check(`Packs tab: a block per pack with the real totals (${JSON.stringify(tab.got)})`, JSON.stringify(tab.got) === JSON.stringify(tab.want));
check(`Packs tab: Sudoku Starter is ONE block of ${tab.starterN} (${tab.starterLv}), ${tab.sudokuBlocks} Sudoku blocks`,
  tab.starterN === 40 && tab.starterLv === "Easy · Medium · Hard · Expert" && tab.sudokuBlocks === 4 && tab.ticks === 0);
const soon = await page.evaluate(async () => {
  const { GAMES } = await import("./bridge.js");
  return { packsSoon: /coming soon|\bsoon\b/i.test(document.querySelector(".page").innerText),
    names: [...Object.values(GAMES).map((g) => g.name), ...Object.values(GAMES).flatMap((g) => g.sets.map((s) => s.name.split(" – ").pop())), "Killer Sudoku", "Thermo Sudoku", "Block Drop"] };
});
await page.goto(`${BASE}home.html`);
await page.waitForTimeout(600);
const homeSoon = await page.$eval("#soon", (e) => e.innerText.replace(/^Coming soon\s*/, ""));
const clash = soon.names.filter((n) => homeSoon.split(" · ").includes(n));
check(`nothing playable is "coming soon" (Packs tab lists none; Library: ${homeSoon})`, !soon.packsSoon && clash.length === 0 && homeSoon.length > 0);
await page.goto(`${BASE}packs.html`);
await page.waitForTimeout(600);
await page.click('.btile[data-g="sudoku"][data-set="2"]');
await page.waitForTimeout(900);
const opened = await page.evaluate(() => ({ url: location.pathname, title: document.querySelector("#view:not([hidden]) .c-title h1")?.textContent,
  levels: [...document.querySelectorAll(".gp-level-head b")].map((e) => e.textContent) }));
check(`tapping the Killer block opens that pack (${opened.title}: ${opened.levels.join(", ")})`,
  opened.url.endsWith("/home.html") && opened.title === "Killer" && opened.levels.join() === "Easy,Expert");

// In the app the tabs are separate pages: Packs leaves a note and switches tabs; Library opens the pack when it comes
// on screen (the app calls sbRefresh), with no app change.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.__sent = [];
    window.ReactNativeWebView = { postMessage: (m) => window.__sent.push(JSON.parse(m)) };
  });
  const p = await ctx.newPage();
  await p.goto(`${BASE}packs.html`);
  await p.waitForTimeout(800);
  await p.click('.btile[data-g="starbattle"][data-set="1"]');
  const sent = await p.evaluate(() => window.__sent.filter((m) => m.type === "tab"));
  await p.goto(`${BASE}home.html`); // same storage, as the Library tab's page
  await p.waitForTimeout(800);
  await p.evaluate(() => window.sbRefresh());
  await p.waitForTimeout(300);
  const title = await p.evaluate(() => document.querySelector("#view:not([hidden]) .c-title h1")?.textContent);
  check(`in the app, a Packs block switches to Library (${sent.map((m) => m.name)}) and opens the pack there (${title})`,
    sent.length === 1 && sent[0].name === "Library" && title === "Double");
  await ctx.close();
}

// Import tab (Colin 10/23): imports as 2-wide blocks under their day; the game filter (a small sheet) and sort still work.
await page.goto(`${BASE}import.html`);
await page.waitForTimeout(900);
const imp = await page.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ids = () => [...document.querySelectorAll(".btiles .imp-open")].map((b) => b.dataset.open);
  const out = { tiles: ids().length, cols: getComputedStyle(document.querySelector(".btiles")).gridTemplateColumns.split(" ").length,
    days: document.querySelectorAll(".day > span").length, words: [...document.querySelectorAll(".imp .state")].map((e) => e.textContent) };
  const first = ids();
  document.querySelector('[data-act="sort"]').click(); await wait(50);
  out.sorted = ids().join() === [...first].reverse().join() || first.length < 2;
  out.sortLabel = document.querySelector('[data-act="sort"]').textContent.trim();
  document.querySelector('[data-act="sort"]').click(); await wait(50);
  document.querySelector('[data-act="filter"]').click(); await wait(50);
  out.choices = [...document.querySelectorAll("#menu [data-filter]")].map((b) => b.textContent.trim());
  document.querySelector('#menu [data-filter="sudoku"]').click(); await wait(300);
  out.sudoku = ids().length;
  out.label = document.querySelector('[data-act="filter"]').textContent.trim();
  document.querySelector('[data-act="filter"]').click(); await wait(50);
  document.querySelector('#menu [data-filter="all"]').click(); await wait(300);
  out.back = ids().length;
  return out;
});
check(`Import: ${imp.tiles} imports as ${imp.cols}-wide blocks under ${imp.days} day heading(s) (${[...new Set(imp.words)].join(", ")})`,
  imp.tiles >= 4 && imp.cols === 2 && imp.days >= 1 && imp.words.every((w) => ["New", "In progress", "Solved"].includes(w)));
check(`Import: sort flips the order (${imp.sortLabel}); filter offers ${imp.choices.join(" / ")}, Sudoku shows ${imp.sudoku} (${imp.label}), All shows ${imp.back}`,
  imp.sorted && imp.sortLabel === "Oldest" && imp.choices.join() === "All games,Star Battle,Sudoku,Water Sort,Shikaku" && imp.label === "Sudoku" && imp.back === imp.tiles
  && imp.sudoku < imp.tiles);

// Triple #1 solved by Hint presses alone.
await page.goto(`${BASE}starbattle.html?pack=triple&p=1`);
await page.waitForTimeout(1200);
const solved = await page.evaluate(async () => {
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 200 && !$("won"); i++) {
    if ($("hint").hidden) { $("hintBtn").click(); for (let w = 0; w < 80 && $("hint").hidden; w++) await wait(25); } // a route hint can take a moment
    for (let g = 0; g < 60 && !$("hint").hidden; g++) $("hintNext").click();
    for (let w = 0; w < 40 && !$("hint").hidden; w++) await wait(25); // the card slides away
  }
  await wait(2000);
  return { won: !!$("won"), count: $("count").textContent, sub: $("sub").textContent };
});
check(`Triple #1 solved by hints (${solved.sub}, ${solved.count})`, solved.won && solved.count.startsWith("36 / 36"));

// A wrong × is not flagged on sight: the first hint is a normal step built on correct marks.
await page.goto(`${BASE}starbattle.html?pack=easy&p=1`);
await page.waitForTimeout(1000);
const wrongX = await page.evaluate(async () => {
  const $ = (id) => document.getElementById(id);
  localStorage.removeItem("solvebuddy.saved");
  const cell = document.querySelector('.cell[data-r="0"][data-c="4"]'); // easy #1's row-1 star is in column 5
  cell.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
  $("hintBtn").click();
  await new Promise((r) => setTimeout(r, 200));
  return { chip: $("hintChip").textContent, nudge: $("hintTitle").textContent };
});
check(`a wrong × isn't flagged on sight (hint: ${wrongX.chip || "—"} / ${wrongX.nudge})`, wrongX.chip !== "Check this");

// Every game sits centred between the info row and the bottom bar, as on the phone (Colin, 10/22: "always centered,
// never too high"): app layout with the notch space, on a tall and a short phone.
for (const h of [844, 750]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: h } });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    const vars = () => { const d = document.documentElement; if (d) { d.style.setProperty("--tabbar", "0px"); d.style.setProperty("--safetop", "59px"); } };
    vars(); document.addEventListener("readystatechange", vars);
  });
  const p = await ctx.newPage();
  for (const [g, q] of [["starbattle", "?pack=easy&p=1"], ["starbattle", "?pack=triple&p=1"], ["sudoku", "?pack=easy&p=1"],
                        ["watersort", "?pack=easy&p=1"], ["watersort", "?pack=hard&p=1"], ["blocks", ""]]) {
    await p.goto(`${BASE}${g}.html${q}`);
    await p.waitForTimeout(1500);
    const off = await p.evaluate((g) => {
      const r = (q) => document.querySelector(q)?.getBoundingClientRect();
      const span = (els) => ({ top: Math.min(...els.map((e) => e.top)), bottom: Math.max(...els.map((e) => e.bottom)) });
      const group = g === "sudoku" ? span([r("#board"), r(".pad") ?? r("#board")])
        : g === "watersort" ? span([...document.querySelectorAll(".tube")].map((e) => e.getBoundingClientRect()))
        : g === "blocks" ? r(".stage") : r("#board");
      const top = r(".info").bottom, bottom = r(".dock")?.top ?? r(".screen").bottom - 30;
      return Math.round((group.top + group.bottom) / 2 - (top + bottom) / 2);
    }, g);
    check(`${g}${q} centred on a ${h}px-tall phone (${off}px from the middle)`, Math.abs(off) <= 40);
  }
  await ctx.close();
}

// Haptics (Colin, 10/23), with a stubbed app bridge that records every buzz: Sudoku (classic, Killer, Thermo) ticks
// "pick" when you select a cell (one per cell a drag adds) and "tap" when a number or note goes in; Star Battle taps
// once per x (a star stays the firmer "thud"), and once per cell a drag marks. One action = one buzz, never two.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.SB_HAPTIC_GAP = 0; // count every buzz (the 40ms throttle has its own check)
    window.__buzz = [];
    window.ReactNativeWebView = { postMessage: (m) => { const o = JSON.parse(m); if (o.type === "haptic") { (window.__raw ??= []).push({ ...o, t: performance.now() }); if (!o.again) window.__buzz.push(o.as ?? o.kind); } } }; // what the game meant (the app gets ticks, checked below)
  });
  const p = await ctx.newPage();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Shared in-page helpers: centre-of-cell pointer events, and "take what buzzed since last time".
  const helpers = () => {
    window.__cell = (r, c) => document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    window.__pt = (el) => { const b = el.getBoundingClientRect(); return { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true }; };
    window.__take = () => { const o = window.__buzz; window.__buzz = []; return o; };
    // cells as [r, c], looked up fresh at each step: every render rebuilds the board
    window.__drag = (cells) => {
      const first = window.__cell(...cells[0]);
      first.dispatchEvent(new PointerEvent("pointerdown", window.__pt(first)));
      for (const rc of cells.slice(1)) document.dispatchEvent(new PointerEvent("pointermove", window.__pt(window.__cell(...rc))));
      document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    };
  };
  for (const v of ["easy", "killer", "thermo"]) {
    await p.goto(`${BASE}sudoku.html?pack=${v}&p=1`);
    await p.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
    await p.reload();
    await p.waitForTimeout(2000); // the board's intro finishes
    await p.evaluate(helpers);
    const got = await p.evaluate(() => {
      const open = [...document.querySelectorAll(".cell")].find((el) => !/[1-9]/.test(el.textContent));
      const r = Number(open.dataset.r), c = Number(open.dataset.c), dir = c <= 5 ? 1 : -1;
      const out = {};
      window.__take();
      window.__drag([[r, c]]); out.select = window.__take();
      document.querySelector('[data-n="5"]').click(); out.place = window.__take();
      document.querySelector('.seg[data-mode="corner"]').click(); window.__take();
      document.querySelector('[data-n="3"]').click(); out.note = window.__take();
      document.querySelector('.seg[data-mode="normal"]').click(); window.__take();
      window.__drag([0, 1, 2, 3].map((i) => [r, c + i * dir])); out.drag = window.__take();
      return out;
    });
    check(`Sudoku ${v} haptics: select ${got.select}, number ${got.place}, note ${got.note}, drag over 4 cells ${got.drag}`,
      same(got.select, ["pick"]) && same(got.place, ["tap"]) && same(got.note, ["tap"]) && same(got.drag, ["pick", "pick", "pick", "pick"]));
  }
  await p.goto(`${BASE}starbattle.html?pack=easy&p=1`);
  await p.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await p.reload();
  await p.waitForTimeout(2000);
  await p.evaluate(helpers);
  const sb = await p.evaluate(() => {
    const out = {};
    window.__take();
    window.__drag([[0, 0]]); out.cross = window.__take();
    window.__drag([[0, 0]]); out.star = window.__take();
    window.__drag([0, 1, 2, 3].map((c) => [7, c])); out.drag = window.__take();
    window.__drag([0, 1, 2, 3].map((c) => [7, c])); out.wipe = window.__take();
    return out;
  });
  check(`Star Battle haptics: x ${sb.cross}, star ${sb.star}, drag marking 4 cells ${sb.drag}, drag wiping them ${sb.wipe}`,
    same(sb.cross, ["L2"]) && same(sb.star, ["L3"]) && same(sb.drag, ["L2", "L2", "L2", "L2"]) && same(sb.wipe, ["L2", "L2", "L2", "L2"])); // strengths, Colin 10/24
  await ctx.close();
}

// Killer and Thermo Sudoku (10/22): the cages / thermometers draw, the first hint is a variant one, and Killer #1
// and Thermo #1 are solved by Hint presses alone, to the Solved! card.
// Expert (10/22): Killer Expert #1 too, where the 45 rule shows up.
for (const v of ["killer", "thermo", "killer-expert", "thermo-expert"]) {
  await page.goto(`${BASE}sudoku.html?pack=${v}&p=1`);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(async (v) => {
    const $ = (id) => document.getElementById(id);
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    localStorage.removeItem("solvebuddy.saved");
    const drawn = document.querySelectorAll(v.startsWith("killer") ? "svg.extra .sum" : "svg.extra circle").length;
    $("hintBtn").click(); await wait(80);
    $("hintNext").click(); await wait(30);
    const chip = $("hintChip").textContent;
    $("hintClose").click();
    const chips = new Set();
    for (let i = 0; i < 400 && !$("won"); i++) {
      if ($("hint").hidden) { $("hintBtn").click(); await wait(20); }
      $("hintNext").click(); chips.add($("hintChip").textContent);
      for (let g = 0; g < 10 && !$("hint").hidden; g++) $("hintNext").click();
    }
    await wait(2000);
    return { drawn, chip, won: !!$("won"), sub: $("sub").textContent, rule45: chips.has("45 rule") };
  }, v);
  check(`${v} #1: drawn (${r.drawn}), first hint "${r.chip}", solved by hints (${r.sub})${v === "killer-expert" ? `, 45 rule shown: ${r.rule45}` : ""}`,
    r.drawn > 0 && ["Last cell in cage", "Cage sum", "Cage digits", "Thermo order", "45 rule", "Cage squeeze", "Thermo squeeze"].includes(r.chip) && r.won
    && (v !== "killer-expert" || r.rule45));
}

// The rules sheet sits above everything on the board (Thermo's lines once showed through it, 10/22).
await page.goto(`${BASE}sudoku.html?pack=thermo&p=1`);
await page.waitForTimeout(1200);
await page.click("#rulesBtn");
await page.waitForTimeout(400);
const onTop = await page.evaluate(() => {
  // Whatever is on top over the board's middle must be the pop-up, not a thermometer or number.
  const board = document.getElementById("board").getBoundingClientRect();
  return !!document.elementFromPoint(board.left + board.width / 2, board.top + board.height / 2)?.closest("#rules");
});
check("the rules sheet covers the Thermo board", onTop);

// Each thermometer is ONE flat shape (Colin, 10/23): bulb and tube share a group that carries the see-through,
// and neither part has its own alpha, so the tube never shows darker through the bulb.
const thermoShape = await page.evaluate(() => {
  const groups = [...document.querySelectorAll("svg.extra g.thermo")];
  const parts = [...document.querySelectorAll("svg.extra polyline, svg.extra circle")];
  const ownAlpha = (el) => ["opacity", "fill-opacity", "stroke-opacity"].some((a) => el.hasAttribute(a))
    || Number(getComputedStyle(el).opacity) < 1 || Number(getComputedStyle(el).fillOpacity) < 1 || Number(getComputedStyle(el).strokeOpacity) < 1;
  return { groups: groups.length, ok: groups.length > 0 && parts.every((p) => p.parentElement.matches("g.thermo") && !ownAlpha(p))
    && groups.every((g) => g.querySelectorAll("polyline").length === 1 && g.querySelectorAll("circle").length === 1 && Number(g.getAttribute("opacity")) < 1) };
});
check(`each thermometer is one flat shape: opaque bulb + tube in one see-through group (${thermoShape.groups})`, thermoShape.ok);

// Hints count in thirds and the Solved card says how many (Colin, 10/22), in the same words as the line over the
// Hint button (Colin, 10/23): "You've used ⅓ of a hint" … "You've used 1⅓ hints".
await page.goto(`${BASE}sudoku.html?pack=easy&p=1`);
await page.waitForTimeout(1200);
const fmt = await page.evaluate(async () => {
  const { hintsUsedText, hintAmount } = await import("./bridge.js");
  return { line: [0, 1 / 3, 2 / 3, 1, 4 / 3, 5 / 3, 2, 13 / 3, 0.33, 1.67].map(hintsUsedText), card: [1 / 3, 1, 1.33, 4.67].map(hintAmount) };
});
check(`hints formatter: ${fmt.line.map((t) => t || "(hidden)").join(" | ")}`, JSON.stringify(fmt.line) === JSON.stringify(["",
  "You've used ⅓ of a hint", "You've used ⅔ of a hint", "You've used 1 hint", "You've used 1⅓ hints", "You've used 1⅔ hints",
  "You've used 2 hints", "You've used 4⅓ hints", "You've used ⅓ of a hint", "You've used 1⅔ hints"]));
check(`hints formatter on the Solved card: ${fmt.card.join(" | ")}`, fmt.card.join() === "⅓ of a hint,1 hint,1⅓ hints,4⅔ hints");
const used = await page.evaluate(async () => {
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let last = "";
  const note = () => { const t = $("hintsUsed")?.hidden === false ? $("hintsUsed").dataset.full : ""; if (t) last = t; };
  for (let i = 0; i < 200 && !$("won"); i++) {
    if ($("hint").hidden) { $("hintBtn").click(); note(); await wait(30); }
    for (let g = 0; g < 10 && !$("hint").hidden; g++) { $("hintNext").click(); note(); }
  }
  await wait(2500);
  return { card: $("won")?.innerText.match(/\S+ (of a )?hints? used/)?.[0] ?? "", last };
});
check(`the Solved card says "${used.card}", the line said "${used.last}"`, /hints? used$/.test(used.card) && used.last === `You've used ${used.card.replace(/ used$/, "")}`);

// The line on every game (Colin 10/23): hidden until the first hint, ⅓ then ⅔ live, Undo keeps it (the hint was
// used), Restart clears it; it sits over the Hint button in the gap above the bar, adding no height.
async function hintLine(url) {
  await page.goto(`${BASE}${url}`);
  await page.waitForTimeout(1300);
  return page.evaluate(async () => {
    const $ = (id) => document.getElementById(id);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const line = () => ($("hintsUsed") && !$("hintsUsed").hidden ? $("hintsUsed").dataset.full : "");
    const restart = async () => { $("restartBtn").click(); await wait(50); document.querySelector('.scrim:not([hidden]) [data-act="yes"]').click(); await wait(400); };
    await restart();
    await wait(2200); // the number pad's opening bounce is over
    const out = { fresh: line() };
    const dockTop = document.querySelector(".dock").getBoundingClientRect().top;
    $("hintBtn").click(); await wait(80);
    out.one = line();
    $("hintNext").click(); await wait(80);
    out.two = line();
    const L = $("hintsUsed").getBoundingClientRect(), H = $("hintBtn").getBoundingClientRect();
    // S13 (10/27): a number tag on the Hint button's top-right corner ("⅔"), not a line above it.
    // Phone test 10/27: it sits on the corner, mostly above the button (covers under a tenth of it), hidden under the card.
    const cover = (Math.max(0, L.bottom - H.top) * Math.max(0, Math.min(L.right, H.right) - L.left)) / (H.width * H.height);
    out.over = L.bottom > H.top && L.top < H.top && Math.abs(L.right - H.right) < 10 && cover < 0.1 && /^(⅔|1)$/.test($("hintsUsed").textContent); // a two-step walkthrough goes straight to 1
    out.sameDock = Math.abs(document.querySelector(".dock").getBoundingClientRect().top - dockTop) < 0.5;
    // Nothing on the page above the bar is under the line (the board, the number pad, a tip).
    const hit = [...document.querySelectorAll(".screen *")].filter((e) => !e.closest(".dock") && !e.closest(".hint") && e.children.length === 0)
      .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height && r.bottom > L.top + 0.5 && r.top < L.bottom - 0.5 && r.right > L.left && r.left < L.right);
    out.clear = hit.length === 0;
    $("hintClose").click(); await wait(300);
    $("undoBtn").click(); await wait(80);
    out.undo = line();
    await restart();
    out.reset = line();
    return out;
  });
}
for (const url of ["sudoku.html?pack=easy&p=2", "sudoku.html?pack=killer&p=1", "sudoku.html?pack=thermo&p=1", "starbattle.html?pack=easy&p=2",
  "starbattle.html?pack=triple&p=2", "nonogram.html?pack=easy&p=2", "nonogram.html?pack=hard&p=1", "watersort.html?pack=easy&p=2", "shikaku.html?pack=easy&p=2"]) {
  const r = await hintLine(url);
  check(`${url}: hints line "${r.fresh || "(hidden)"}" → "${r.one}" → "${r.two}", after Undo "${r.undo}", after Restart "${r.reset || "(hidden)"}"; over Hint ${r.over}, no height ${r.sameDock}, covers nothing ${r.clear}`,
    r.fresh === "" && r.one === "You've used ⅓ of a hint" && ["You've used ⅔ of a hint", "You've used 1 hint"].includes(r.two) && r.undo === r.two && r.reset === "" && r.over && r.sameDock && r.clear);
}

const same2 = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Nonogram with the clue bar (Colin 10/24, docs/design/nonogram_clues_mockup.html v2), on the heart (rows 1 1 · 5 · 5 ·
// 3 · 1): (1) the × / ■ / Clear switch, drags copy the chosen mode; (2) square taps never touch the bottom; (3) a clue
// tap slides the bar up over the bottom with that line's numbers, the board doesn't move; (4) a number in the bar or on
// the board gets a slash, again to unslash; (5) the last slash ×'s the line's empty squares, one Undo; (6) the same clue
// again or a swipe down closes it, another clue swaps it, a drag follows the finger and springs back; (7) clues never
// grey and a clue never checks the line. Then hints (not swayed by slashes) solve it and the finish is the picture.
// App bridge stubbed to record every buzz.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.SB_HAPTIC_GAP = 0; // count every buzz (the 40ms throttle has its own check)
    window.__buzz = [];
    window.ReactNativeWebView = { postMessage: (m) => { const o = JSON.parse(m); if (o.type === "haptic") { (window.__raw ??= []).push({ ...o, t: performance.now() }); if (!o.again) window.__buzz.push(o.as ?? o.kind); } } }; // what the game meant (the app gets ticks, checked below)
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  await p.goto(`${BASE}nonogram.html?pack=easy&p=1`);
  await p.waitForTimeout(1200);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForTimeout(1500);
  const nn = await p.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const cell = (r, c) => document.querySelector(`.nc[data-r="${r}"][data-c="${c}"]`);
    const ptOf = (el, dx = 0.5, dy = 0.5) => { const b = el.getBoundingClientRect(); return { clientX: b.left + b.width * dx, clientY: b.top + b.height * dy, bubbles: true, pointerId: 1 }; };
    const take = () => { const o = window.__buzz; window.__buzz = []; return o; };
    const drag = (cells) => {
      cell(...cells[0]).dispatchEvent(new PointerEvent("pointerdown", ptOf(cell(...cells[0]))));
      for (const rc of cells.slice(1)) document.dispatchEvent(new PointerEvent("pointermove", ptOf(cell(...rc))));
      document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    };
    const tapEl = (el, dx, dy) => { const pt = ptOf(el, dx, dy); el.dispatchEvent(new PointerEvent("pointerdown", pt)); document.dispatchEvent(new PointerEvent("pointerup", pt)); };
    const mode = (m) => document.querySelector(`#modeSw [data-mode="${m}"]`).click();
    const state = (r, c) => (cell(r, c).classList.contains("f") ? "fill" : cell(r, c).querySelector(".xm") ? "x" : "blank");
    const row = (r) => [0, 1, 2, 3, 4].map((c) => state(r, c));
    const undo = () => document.getElementById("undoBtn").click();
    const bar = document.getElementById("cbar");
    const barUp = () => !bar.hidden && bar.classList.contains("up");
    const rect = (el) => JSON.stringify(el.getBoundingClientRect());
    const rc = (r) => document.querySelector(`.rc[data-r="${r}"]`), cc = (c) => document.querySelector(`.cc[data-c="${c}"]`);
    const out = {};
    take();
    // (1) The switch: three choices; × mode cycles × → fill → clear.
    out.modes = [...document.querySelectorAll("#modeSw [data-mode]")].map((b) => b.dataset.mode);
    out.cycle = [];
    for (let i = 0; i < 3; i++) { drag([[4, 0]]); out.cycle.push(state(4, 0)); }
    out.cycleBuzz = take();
    // × drag: × onto empty squares, locked to its row (a wobble into the next row doesn't count); one Undo.
    drag([[1, 0], [1, 1], [2, 2]]);
    out.xDrag = [...row(1).slice(0, 3), state(2, 2)];
    out.xDragBuzz = take();
    undo(); take();
    out.xUndo = row(1);
    // × drag never covers a filled square: fill (4,2) (two taps), then drag × along row 5.
    drag([[4, 2]]); drag([[4, 2]]);
    drag([[4, 0], [4, 1], [4, 2], [4, 3]]);
    out.xOverFill = row(4).slice(0, 4);
    undo(); undo(); undo(); take();
    // ■ mode: a tap fills; a drag fills the run (row 2 is 5: the last square makes it right, the firm buzz).
    mode("fill"); take();
    drag([[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]]);
    out.fillDrag = row(1);
    out.fillDragBuzz = take();
    drag([[3, 1]]);
    out.fillTap = state(3, 1);
    // Clear mode: a tap empties, a tap on an empty square does nothing, a drag empties fills and × alike.
    mode("clear"); take();
    drag([[3, 1]]); out.clearTap = state(3, 1); take();
    drag([[3, 1]]); out.clearBlankBuzz = take().length;
    mode("x"); drag([[1, 0]]); drag([[1, 0]]); // (1,0) was filled: fill → blank → ×, so row 2 holds × and fills
    out.beforeClear = row(1);
    mode("clear"); take();
    drag([[1, 4], [1, 3], [1, 2], [1, 1], [1, 0]]);
    out.clearDrag = row(1);
    out.clearDragBuzz = take().length;
    undo(); take();
    // (2) Squares never open anything at the bottom.
    out.barAfterSquares = bar.hidden;
    // (3) Tap a row clue: the bar slides up with just its numbers; the board and the buttons don't move.
    const boardBefore = rect(document.getElementById("board")), dockBefore = rect(document.querySelector(".dock"));
    tapEl(rc(0));
    await wait(60);
    out.midSlide = new DOMMatrix(getComputedStyle(bar).transform).m42;
    await wait(700);
    out.openBuzz = take();
    out.barLbl = document.getElementById("cbarLbl").textContent;
    out.barNums = [...bar.querySelectorAll(".nb")].map((b) => b.textContent);
    out.settled = new DOMMatrix(getComputedStyle(bar).transform).m42;
    out.stillBoard = rect(document.getElementById("board")) === boardBefore && rect(document.querySelector(".dock")) === dockBefore;
    const br = bar.getBoundingClientRect(), dr = document.querySelector(".dock").getBoundingClientRect();
    out.coversDock = br.top <= dr.top && br.bottom >= dr.bottom && Number(getComputedStyle(bar).zIndex) > 0;
    out.clueOpen = rc(0).classList.contains("open") && !rc(1).classList.contains("open");
    out.lineTint = [0, 1, 2, 3, 4].every((c) => cell(0, c).classList.contains("hi")) && !cell(1, 0).classList.contains("hi");
    // (4) Tap a number in the bar: it gets the slash, on the board too; again: off. The board's own small number too.
    const nb = (k) => bar.querySelectorAll(".nb")[k];
    const barTap = (el) => { const pt = ptOf(el); el.dispatchEvent(new PointerEvent("pointerdown", pt)); el.dispatchEvent(new PointerEvent("pointerup", pt)); };
    barTap(nb(0));
    out.slashBar = [nb(0).classList.contains("s"), nb(1).classList.contains("s"), rc(0).querySelector('.n[data-k="0"]').classList.contains("s")];
    barTap(nb(0));
    out.unslash = [nb(0).classList.contains("s"), rc(0).querySelector('.n[data-k="0"]').classList.contains("s")];
    const small = rc(0).querySelector('.n[data-k="0"]');
    tapEl(small);
    out.slashBoard = [small.classList.contains("s"), nb(0).classList.contains("s"), barUp()];
    out.slashBuzz = take();
    out.rowZeroBefore = row(0);
    // (5) The last number slashed: × into every empty square of that line (it doesn't check the answer); one Undo.
    barTap(nb(1));
    out.autoX = row(0);
    out.autoBuzz = take();
    undo(); take();
    out.autoUndo = { row: row(0), slashes: [nb(0).classList.contains("s"), nb(1).classList.contains("s")] };
    // (6) Swipe: a short drag follows the finger and springs back; a longer one closes.
    const y0 = bar.getBoundingClientRect().top, x0 = bar.getBoundingClientRect().left + 100;
    const at = (dy) => ({ clientX: x0, clientY: y0 + 10 + dy, bubbles: true, pointerId: 7 }); // where the finger is, fixed to the screen
    bar.dispatchEvent(new PointerEvent("pointerdown", at(0)));
    bar.dispatchEvent(new PointerEvent("pointermove", at(20)));
    await wait(100); // a slow pull, not a flick
    bar.dispatchEvent(new PointerEvent("pointermove", at(40)));
    out.follows = Math.round(bar.getBoundingClientRect().top - y0);
    await wait(30);
    bar.dispatchEvent(new PointerEvent("pointerup", at(40)));
    await wait(700);
    out.springBack = [barUp(), Math.round(bar.getBoundingClientRect().top - y0)];
    bar.dispatchEvent(new PointerEvent("pointerdown", at(0)));
    for (const dy of [30, 60, 90, 120]) { await wait(16); bar.dispatchEvent(new PointerEvent("pointermove", at(dy))); }
    bar.dispatchEvent(new PointerEvent("pointerup", at(120)));
    await wait(500);
    out.swipedShut = [bar.hidden, rc(0).classList.contains("open")];
    // Another clue swaps; the same clue again (off its numbers) closes.
    tapEl(rc(0)); await wait(600);
    tapEl(cc(2)); await wait(300);
    out.swap = [barUp(), document.getElementById("cbarLbl").textContent, cc(2).classList.contains("open"), rc(0).classList.contains("open")];
    tapEl(cc(2), 0.5, 0.06); // the top of column 3's clue: above its numbers
    await wait(500);
    out.sameClose = [bar.hidden, cc(2).classList.contains("open")];
    take();
    // (7) Clues never grey: row 2 filled right (in ■ mode) looks like any other clue; a clue tap on a wrong line changes
    // nothing (no shake, no marks, no buzz beyond the bar's own tick).
    mode("clear"); drag([[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]]);
    mode("fill"); drag([[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]]); take(); // row 2 complete and right
    out.noGrey = !document.querySelector(".rc.done, .cc.done") && getComputedStyle(rc(1)).color === getComputedStyle(rc(2)).color;
    drag([[4, 0]]); take(); // column 1 now wrong
    const marksBefore = JSON.stringify(window.sbNono.state().marks);
    tapEl(cc(0)); await wait(400);
    out.noCheck = [JSON.stringify(window.sbNono.state().marks) === marksBefore, !document.querySelector(".shake"), take()];
    tapEl(cc(0), 0.5, 0.06); await wait(450);
    // Hints aren't swayed by slashes: slash every number of row 4 and column 5 (× fills), then hints still finish it.
    undo(); // the (5,1) fill
    document.getElementById("hintBtn").click(); await wait(50);
    out.nudge = document.getElementById("hintTitle").textContent;
    document.getElementById("hintNext").click(); await wait(50);
    out.chip = document.getElementById("hintChip").textContent;
    out.why = document.getElementById("hintBody").textContent;
    document.getElementById("hintClose").click(); await wait(50);
    tapEl(rc(4)); await wait(100); barTap(nb(0)); await wait(100);
    tapEl(rc(4), 0.04, 0.5); await wait(450); // close (left of the numbers)
    for (let i = 0; i < 60 && !document.getElementById("won"); i++) {
      if (!window.sbNono.state().hint) { document.getElementById("hintBtn").click(); await wait(20); }
      for (let g = 0; g < 4 && window.sbNono.state().hint; g++) document.getElementById("hintNext").click();
    }
    await wait(2600);
    const won = document.getElementById("won");
    out.heading = won?.querySelector("h2")?.textContent;
    out.medal = !!won?.querySelector(".disc.pic svg rect");
    out.boardWon = document.getElementById("board").classList.contains("won");
    out.winBuzz = take().includes("success");
    out.barDownAtWin = bar.hidden || !bar.classList.contains("up");
    return out;
  });
  check(`Nonogram switch: ${nn.modes.join(" / ")}; × taps cycle ${nn.cycle.join(" → ")}, one light buzz each (${nn.cycleBuzz})`,
    same(nn.modes, ["x", "fill", "clear"]) && same(nn.cycle, ["x", "fill", "blank"]) && same(nn.cycleBuzz, ["L2", "L3", "L2"])); // × L2, fill L3, clear L2 (Colin 10/24)
  check(`Nonogram × drag: × along its row (${nn.xDrag}), a light buzz per square (${nn.xDragBuzz}), one Undo (${nn.xUndo}); never covers a fill (${nn.xOverFill})`,
    same(nn.xDrag, ["x", "x", "x", "blank"]) && same(nn.xDragBuzz, ["L2", "L2", "L2"]) && nn.xUndo.every((m) => m === "blank") && same(nn.xOverFill, ["x", "x", "fill", "x"]));
  check(`Nonogram ■: drag fills the run (${nn.fillDrag}), each square a fill's buzz (${nn.fillDragBuzz}); a tap fills (${nn.fillTap})`,
    nn.fillDrag.every((m) => m === "fill") && same(nn.fillDragBuzz, ["L3", "L3", "L3", "L3", "L3"]) && nn.fillTap === "fill");
  check(`Nonogram Clear: a tap empties (${nn.clearTap}), an empty square stays quiet (${nn.clearBlankBuzz} buzz); a drag empties fills and × alike (${nn.beforeClear} → ${nn.clearDrag}, ${nn.clearDragBuzz} buzzes)`,
    nn.clearTap === "blank" && nn.clearBlankBuzz === 0 && nn.beforeClear.includes("x") && nn.beforeClear.includes("fill") && nn.clearDrag.every((m) => m === "blank") && nn.clearDragBuzz === 5);
  check(`Nonogram: tapping and dragging squares never brings up the bar (${nn.barAfterSquares})`, nn.barAfterSquares);
  check(`Nonogram clue tap: the bar slides up (${Math.round(nn.midSlide)}px below at 60ms, ${Math.round(nn.settled)} settled) with "${nn.barLbl}": ${nn.barNums.join(" ")}; the board and buttons don't move (${nn.stillBoard}); it covers the buttons (${nn.coversDock}); clue and line marked (${nn.clueOpen}, ${nn.lineTint}); tick (${nn.openBuzz})`,
    nn.midSlide > 20 && Math.abs(nn.settled) < 1 && nn.barLbl === "Row 1" && same(nn.barNums, ["1", "1"]) && nn.stillBoard && nn.coversDock && nn.clueOpen && nn.lineTint && same(nn.openBuzz, ["pick"]));
  check(`Nonogram slash: in the bar (${nn.slashBar}), again to unslash (${nn.unslash}), the board's small number too (${nn.slashBoard}); a tick each (${nn.slashBuzz})`,
    same(nn.slashBar, [true, false, true]) && same(nn.unslash, [false, false]) && same(nn.slashBoard, [true, true, true]) && same(nn.slashBuzz, ["L2", "L2", "L2"]));
  check(`Nonogram last slash: × into the line's empty squares (${nn.rowZeroBefore} → ${nn.autoX}), a firm buzz (${nn.autoBuzz}); one Undo takes the × and that slash back (${nn.autoUndo.row}; slashes ${nn.autoUndo.slashes})`,
    nn.rowZeroBefore.every((m) => m === "blank") && nn.autoX.every((m) => m === "x") && same(nn.autoBuzz, ["L4"]) && nn.autoUndo.row.every((m) => m === "blank") && same(nn.autoUndo.slashes, [true, false]));
  check(`Nonogram bar: a drag follows the finger (${nn.follows}px for 40) and springs back (${nn.springBack}); a swipe down closes it (${nn.swipedShut}); another clue swaps it (${nn.swap}); the same clue again closes it (${nn.sameClose})`,
    Math.abs(nn.follows - 40) <= 2 && nn.springBack[0] && Math.abs(nn.springBack[1]) <= 1 && same(nn.swipedShut, [true, false])
    && same(nn.swap, [true, "Column 3", true, false]) && same(nn.sameClose, [true, false]));
  check(`Nonogram clues never grey by themselves (${nn.noGrey}); a clue tap never checks the line (marks same ${nn.noCheck[0]}, no shake ${nn.noCheck[1]}, buzz ${nn.noCheck[2]})`,
    nn.noGrey && nn.noCheck[0] && nn.noCheck[1] && same(nn.noCheck[2], ["pick"]));
  check(`Nonogram hint: "${nn.nudge}" → ${nn.chip}: "${nn.why.slice(0, 60)}…"`, /^Look at (row|column) \d+/.test(nn.nudge) && nn.chip.length > 0 && nn.why.length > 20);
  check(`Nonogram solved by hints with slashes about: the picture card says "${nn.heading}" with the picture as the medal, colour sweep on, win buzz, bar down (${nn.barDownAtWin})`,
    nn.heading === "A heart!" && nn.medal && nn.boardWon && nn.winBuzz && nn.barDownAtWin);
  // The switch is remembered for this puzzle (Clear here) and another starts on ×.
  await p.goto(`${BASE}nonogram.html?pack=easy&p=2`);
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector('#modeSw [data-mode="clear"]').click());
  await p.reload();
  await p.waitForTimeout(1500);
  const modeKept = await p.evaluate(() => ({ on: document.querySelector('#modeSw [aria-checked="true"]').dataset.mode, tip: document.getElementById("tip").textContent }));
  await p.goto(`${BASE}nonogram.html?pack=easy&p=3`);
  await p.waitForTimeout(1500);
  const modeOther = await p.evaluate(() => document.querySelector('#modeSw [aria-checked="true"]').dataset.mode);
  check(`Nonogram switch remembered per puzzle (this one ${modeKept.on}: "${modeKept.tip}"; another starts on ${modeOther})`,
    modeKept.on === "clear" && /Clear/.test(modeKept.tip) && modeOther === "x");
  // (8) 15×15 zoomed: the same bar comes up over the bottom; the board, its zoom and the pinned clue strips stay put.
  await p.evaluate(() => localStorage.setItem("solvebuddy.saved", JSON.stringify({ "nonogram/hard/1": { p: 1, marks: { "0,0": 2 }, ms: 1000, hints: 0, zoom: { z: 2.2, x: 300, y: 300 } } })));
  await p.goto(`${BASE}nonogram.html?pack=hard&p=1`);
  await p.waitForTimeout(1800);
  const zb = await p.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const rect = (sel) => JSON.stringify(document.querySelector(sel).getBoundingClientRect());
    const top = document.querySelector(".ntop").getBoundingClientRect();
    const col = [...document.querySelectorAll(".cc")].find((el) => { const b = el.getBoundingClientRect(); return b.left >= top.left && b.right <= top.right; });
    const before = { board: rect("#board"), ntop: rect(".ntop"), nleft: rect(".nleft"), z: window.sbNono.view().z };
    const b = col.getBoundingClientRect(), pt = { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true };
    col.dispatchEvent(new PointerEvent("pointerdown", pt)); document.dispatchEvent(new PointerEvent("pointerup", pt));
    await wait(700);
    const bar = document.getElementById("cbar");
    return { z: before.z, up: !bar.hidden && bar.classList.contains("up"), lbl: document.getElementById("cbarLbl").textContent,
      want: `Column ${Number(col.dataset.c) + 1}`, nums: bar.querySelectorAll(".nb").length, clue: col.querySelectorAll(".n").length,
      still: rect("#board") === before.board && rect(".ntop") === before.ntop && rect(".nleft") === before.nleft && window.sbNono.view().z === before.z,
      fits: bar.getBoundingClientRect().right <= document.querySelector(".phone").getBoundingClientRect().right };
  });
  check(`Nonogram 15×15 zoomed ${zb.z.toFixed(1)}×: a clue tap brings up the same bar ("${zb.lbl}", ${zb.nums} numbers), the board, zoom and pinned clue strips stay put (${zb.still})`,
    zb.z > 1.5 && zb.up && zb.lbl === zb.want && zb.nums === zb.clue && zb.still && zb.fits);
  // A puzzle with no picture name gets the usual card (future imports).
  const plainCard = await p.evaluate(async () => {
    const { celebrate } = await import("./celebrate.js");
    celebrate({ title: "Imported", level: "Easy", facts: { ms: 1000, hints: 0, best: false }, hasNext: false, onNext: () => {}, delay: 0,
      heading: undefined, medal: undefined }); // what nonogram.js passes when a puzzle has no name
    await new Promise((r) => setTimeout(r, 50));
    return { h: document.querySelector("#won h2").textContent, disc: !!document.querySelector("#won .disc:not(.pic) svg") };
  });
  check(`a puzzle with no picture name gets the usual card ("${plainCard.h}", star disc)`, plainCard.h === "Solved!" && plainCard.disc);
  await ctx.close();
}

// Two-finger zoom (Colin 10/23), with real touches (Chrome's touch input, as a finger would): only on Star Battle
// 10×10+ and Nonogram 15×15; pinch zooms, two fingers move, one finger still marks while zoomed; past fit it springs
// back; Fit and two-finger double-tap go back to fit; the tips say what to do; the page never scrolls under the board.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.ReactNativeWebView = { postMessage: () => {} };
    window.__moves = [];
    document.addEventListener("touchmove", (e) => window.__moves.push(e.defaultPrevented), { passive: true });
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  // Two fingers from a/b to a2/b2 in steps.
  const two = async (a, b, a2, b2, steps = 8) => {
    await touch("touchStart", [a, b]);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, l = (u, v) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      await touch("touchMove", [l(a, a2), l(b, b2)]);
    }
    await touch("touchEnd", []);
  };
  const zoomable = async (url) => {
    await p.goto(`${BASE}${url}`);
    await p.waitForTimeout(1200);
    return p.evaluate(() => !!document.querySelector(".zoomable"));
  };
  await p.goto(`${BASE}home.html`);
  await p.waitForTimeout(800);
  await p.evaluate(() => localStorage.clear());
  const where = {};
  for (const u of ["nonogram.html?pack=easy&p=1", "nonogram.html?pack=medium&p=1", "nonogram.html?pack=hard&p=1",
    "starbattle.html?pack=easy&p=1", "starbattle.html?pack=double&p=1", "starbattle.html?pack=triple&p=1", "sudoku.html?pack=easy&p=1"]) where[u] = await zoomable(u);
  const want = [false, false, true, false, true, true, false];
  check(`zoom only on Star Battle 10×10+ and Nonogram 15×15 (${Object.values(where).map((v) => (v ? "zoom" : "-")).join(" ")})`, same2(Object.values(where), want));

  // Nonogram 15×15: the pinch tip at fit, then pinch out.
  await p.goto(`${BASE}nonogram.html?pack=hard&p=1`);
  await p.waitForTimeout(1200);
  await p.evaluate(() => { localStorage.removeItem("solvebuddy.zoomTips"); localStorage.removeItem("solvebuddy.saved"); });
  await p.reload();
  await p.waitForTimeout(1500);
  const box = await p.evaluate(() => { const r = document.querySelector(".ngwrap").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const mid = [box.x + box.w / 2, box.y + box.h / 2];
  const fitTip = await p.evaluate(() => ({ tip: document.getElementById("tip").textContent, ctl: !document.getElementById("zoomCtl").hidden }));
  // The board's window vs the free space (Colin 10/23): between the hint line under Fit and the dock, 16px gutters.
  const win = (sel) => p.evaluate((sel) => { const w = document.querySelector(sel).getBoundingClientRect(), d = document.querySelector(".dock").getBoundingClientRect(),
    c = document.querySelector(".zcap").getBoundingClientRect(), s = document.querySelector(".screen").getBoundingClientRect();
    return { h: Math.round(w.height), w: Math.round(w.width), free: Math.round(d.top - c.bottom), gl: Math.round(w.left - s.left), gr: Math.round(s.right - w.right),
      tipClear: document.getElementById("tip").getBoundingClientRect().top >= w.bottom - 1 }; }, sel);
  const fitWin = await win("#board");
  check(`Nonogram 15×15 at fit fills the width (${fitWin.w}px, gutters ${fitWin.gl}/${fitWin.gr}), centred, tip line clear of it (${fitWin.tipClear})`,
    Math.abs(fitWin.gl - 16) <= 3 && Math.abs(fitWin.gr - 16) <= 3 && fitWin.tipClear);
  const scroll0 = await p.evaluate(() => [scrollY, document.querySelector(".screen").scrollTop]);
  await two([mid[0] - 30, mid[1] - 30], [mid[0] + 30, mid[1] + 30], [mid[0] - 80, mid[1] - 80], [mid[0] + 80, mid[1] + 80]);
  await p.waitForTimeout(500);
  const z1 = await p.evaluate(() => ({ ...window.sbNono.view(), ctl: !document.getElementById("zoomCtl").hidden, cap: document.querySelector(".zcap").innerText,
    capShown: !document.querySelector(".zcap").hidden, tipHidden: document.getElementById("tip").hidden, fits: [...document.querySelectorAll(".nc.f")].length }));
  check(`15×15 at fit says "${fitTip.tip}" with no Fit control (${!fitTip.ctl})`, fitTip.tip === "Pinch with two fingers to zoom" && !fitTip.ctl);
  const zWin = await win("#board");
  check(`Nonogram zoomed (${z1.z.toFixed(2)}×): the window fills the free space, ${zWin.h}px tall of ${zWin.free}px between the hint line and the dock, ${zWin.w}px wide (gutters ${zWin.gl}/${zWin.gr})`,
    Math.abs(zWin.h - zWin.free) <= 8 && Math.abs(zWin.gl - 16) <= 1 && Math.abs(zWin.gr - 16) <= 1);
  check(`two-finger pinch zooms (${z1.z.toFixed(2)}×) without marking (${z1.fits} filled); Fit control + "${z1.cap}" shown`,
    z1.z > 1.6 && z1.fits === 0 && z1.ctl && z1.capShown && z1.cap === "Two fingers to move · pinch to zoom out" && z1.tipHidden);
  // Two fingers slide: the board moves, the zoom stays.
  await two([mid[0] - 40, mid[1]], [mid[0] + 40, mid[1]], [mid[0] - 100, mid[1] - 70], [mid[0] - 20, mid[1] - 70]);
  await p.waitForTimeout(500);
  const z2 = await p.evaluate(() => window.sbNono.view());
  check(`two-finger slide moves the board (x ${z1.x.toFixed(0)} → ${z2.x.toFixed(0)}, y ${z1.y.toFixed(0)} → ${z2.y.toFixed(0)}) at the same zoom`,
    z2.x > z1.x + 30 && z2.y > z1.y + 30 && Math.abs(z2.z - z1.z) < 0.05);
  // Zoomed in, one finger still plays: tap a square, then drag along a row.
  const cellAt = (r, c) => p.evaluate(([r, c]) => { const b = document.querySelector(`.nc[data-r="${r}"][data-c="${c}"]`).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [r, c]);
  const vis = await p.evaluate(() => { const w = document.querySelector(".ngwrap").getBoundingClientRect();
    const ok = [...document.querySelectorAll(".nc")].filter((e) => { const b = e.getBoundingClientRect(); return b.left > w.left + 4 && b.right < w.right - 4 && b.top > w.top + 4 && b.bottom < w.bottom - 4; });
    return ok.map((e) => [Number(e.dataset.r), Number(e.dataset.c)]); });
  const [r0, c0] = vis[0];
  const tapAt = await cellAt(r0, c0);
  await touch("touchStart", [tapAt]); await touch("touchEnd", []);
  await p.waitForTimeout(150);
  const a = await cellAt(r0 + 1, c0), b2 = await cellAt(r0 + 1, c0 + 2);
  await touch("touchStart", [a]);
  for (let i = 1; i <= 6; i++) await touch("touchMove", [[a[0] + ((b2[0] - a[0]) * i) / 6, a[1] + 3]]);
  await touch("touchEnd", []);
  await p.waitForTimeout(150);
  const marked = await p.evaluate(([r, c]) => ({ tap: !!document.querySelector(`.nc[data-r="${r}"][data-c="${c}"] .xm`),
    row: [0, 1, 2].map((i) => !!document.querySelector(`.nc[data-r="${r + 1}"][data-c="${c + i}"] .xm`)), z: window.sbNono.view().z }), [r0, c0]);
  check(`zoomed in (${marked.z.toFixed(1)}×), one finger still marks: tap marks × (${marked.tap}), drag marks a row (${marked.row})`, marked.tap && marked.row.every(Boolean) && marked.z > 1.5);
  // A one-finger drag that a second finger joins doesn't count.
  const before = await p.evaluate(() => document.querySelectorAll(".nc.f, .nc .xm").length);
  const d0 = await cellAt(r0 + 2, c0), d1 = await cellAt(r0 + 2, c0 + 2);
  await touch("touchStart", [d0]);
  for (let i = 1; i <= 4; i++) await touch("touchMove", [[d0[0] + ((d1[0] - d0[0]) * i) / 4, d0[1]]]);
  await touch("touchMove", [d1, [d1[0] + 60, d1[1] + 60]]);
  await touch("touchEnd", []);
  await p.waitForTimeout(500);
  const after = await p.evaluate(() => document.querySelectorAll(".nc.f, .nc .xm").length);
  check(`a second finger cancels the first finger's drag (${before} marked before, ${after} after)`, after === before);
  // Fit button.
  await p.click(".zfit");
  await p.waitForTimeout(600);
  const zf = await p.evaluate(() => ({ ...window.sbNono.view(), ctl: !document.getElementById("zoomCtl").hidden }));
  check(`Fit goes back to the whole board (${zf.z.toFixed(2)}×, x ${zf.x.toFixed(0)}, control hidden ${!zf.ctl})`, Math.abs(zf.z - 1) < 0.01 && Math.abs(zf.x) < 1 && !zf.ctl);
  // Pinch in past fit: smaller than fit while the fingers are down, springs back to fit after.
  await touch("touchStart", [[mid[0] - 90, mid[1] - 90], [mid[0] + 90, mid[1] + 90]]);
  for (let i = 1; i <= 8; i++) { const d = 90 - i * 9; await touch("touchMove", [[mid[0] - d, mid[1] - d], [mid[0] + d, mid[1] + d]]); }
  const squeezed = await p.evaluate(() => window.sbNono.view().z);
  await touch("touchEnd", []);
  await p.waitForTimeout(600);
  const back = await p.evaluate(() => window.sbNono.view().z);
  check(`pinching past fit gives a little (${squeezed.toFixed(2)}×) and springs back to fit (${back.toFixed(2)}×)`, squeezed < 0.97 && Math.abs(back - 1) < 0.01);
  // Two-finger double-tap = fit.
  await two([mid[0] - 30, mid[1] - 30], [mid[0] + 30, mid[1] + 30], [mid[0] - 80, mid[1] - 80], [mid[0] + 80, mid[1] + 80]);
  await p.waitForTimeout(500);
  const zin = await p.evaluate(() => window.sbNono.view().z);
  for (let i = 0; i < 2; i++) { await touch("touchStart", [[mid[0] - 30, mid[1]], [mid[0] + 30, mid[1]]]); await touch("touchEnd", []); await p.waitForTimeout(80); }
  await p.waitForTimeout(600);
  const zdt = await p.evaluate(() => window.sbNono.view().z);
  check(`two-finger double-tap goes back to fit (${zin.toFixed(2)}× → ${zdt.toFixed(2)}×)`, zin > 1.5 && Math.abs(zdt - 1) < 0.01);
  const sc = await p.evaluate(() => ({ s: [scrollY, document.querySelector(".screen").scrollTop], moves: window.__moves }));
  check(`no page scroll while touching the board (scroll ${scroll0} → ${sc.s}; ${sc.moves.filter(Boolean).length} of ${sc.moves.length} touch moves held by the board)`,
    same2(scroll0, sc.s) && sc.moves.length > 20 && sc.moves.every(Boolean));
  // The zoom is remembered for this puzzle (saved with it) and a new puzzle starts at fit.
  await two([mid[0] - 30, mid[1] - 30], [mid[0] + 30, mid[1] + 30], [mid[0] - 80, mid[1] - 80], [mid[0] + 80, mid[1] + 80]);
  await p.waitForTimeout(800);
  await p.reload();
  await p.waitForTimeout(1500);
  const kept = await p.evaluate(() => window.sbNono.view().z);
  await p.goto(`${BASE}nonogram.html?pack=hard&p=2`);
  await p.waitForTimeout(1500);
  const fresh = await p.evaluate(() => window.sbNono.view().z);
  check(`zoom remembered on this puzzle (${kept.toFixed(2)}×), a new puzzle starts at fit (${fresh.toFixed(2)}×)`, kept > 1.5 && Math.abs(fresh - 1) < 0.01);

  // Star Battle 12×12: pinch zooms (the board's transform), and one finger still marks × while zoomed.
  await p.goto(`${BASE}starbattle.html?pack=triple&p=1`);
  await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await p.reload();
  await p.waitForTimeout(2000);
  const sb = await p.evaluate(() => { const r = document.getElementById("zview").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await two([sb[0] - 30, sb[1] - 30], [sb[0] + 30, sb[1] + 30], [sb[0] - 90, sb[1] - 90], [sb[0] + 90, sb[1] + 90]);
  await p.waitForTimeout(500);
  const sbz = await p.evaluate(() => ({ t: document.getElementById("board").style.transform, ctl: !document.getElementById("zoomCtl").hidden,
    count: document.getElementById("zcount").textContent, marks: document.querySelectorAll(".cell .xm, .cell svg").length }));
  const sbWin = await p.evaluate(() => { const w = document.getElementById("zview").getBoundingClientRect(), d = document.querySelector(".dock").getBoundingClientRect(),
    c = document.querySelector(".zcap").getBoundingClientRect(), s = document.querySelector(".screen").getBoundingClientRect(), n = document.getElementById("zcount").getBoundingClientRect();
    return { h: Math.round(w.height), free: Math.round(d.top - c.bottom), gl: Math.round(w.left - s.left), gr: Math.round(s.right - w.right), countAbove: n.bottom <= w.top + 1 && n.height > 0 }; });
  check(`Star Battle 12×12 zoomed: the window fills the free space, ${sbWin.h}px tall of ${sbWin.free}px, gutters ${sbWin.gl}/${sbWin.gr}; star count sits above it (${sbWin.countAbove})`,
    Math.abs(sbWin.h - sbWin.free) <= 8 && Math.abs(sbWin.gl - 16) <= 1 && Math.abs(sbWin.gr - 16) <= 1 && sbWin.countAbove);
  const sbCell = await p.evaluate(() => { const w = document.getElementById("zview").getBoundingClientRect();
    const c = [...document.querySelectorAll(".cell")].find((e) => { const b = e.getBoundingClientRect(); return b.left > w.left + 5 && b.top > w.top + 5 && b.right < w.right - 5 && b.bottom < w.bottom - 5; });
    const b = c.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: c.dataset.r, c: c.dataset.c }; });
  await touch("touchStart", [[sbCell.x, sbCell.y]]); await touch("touchEnd", []);
  await p.waitForTimeout(150);
  const sbMarked = await p.evaluate(({ r, c }) => !!document.querySelector(`.cell[data-r="${r}"][data-c="${c}"] .xm`), sbCell);
  check(`Star Battle 12×12: pinch zooms (${sbz.t}), Fit control shows, count moves to the hint line ("${sbz.count}"), no marks from the pinch (${sbz.marks}), one finger marks × (${sbMarked})`,
    /scale\((1\.[5-9]|2)/.test(sbz.t) && sbz.ctl && sbz.count.endsWith("stars") && sbz.marks === 0 && sbMarked);
  await ctx.close();
}

// In the phone app, Nonogram opens inside the app's own Star Battle page (the app opens only pages it knows): the
// built app/starbattle.html becomes Nonogram with ?game=nonogram, and is still Star Battle without it.
{
  const { pathToFileURL } = await import("node:url");
  const { join } = await import("node:path");
  const file = pathToFileURL(join(import.meta.dirname, "..", "_site", "app", "starbattle.html")).href;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const sent = [];
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.__sent = [];
    window.ReactNativeWebView = { postMessage: (m) => window.__sent.push(JSON.parse(m)) };
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${file}?game=nonogram&pack=hard&p=1`);
  await p.waitForTimeout(1500);
  const asNono = await p.evaluate(() => ({ title: document.querySelector(".title b")?.textContent, cells: document.querySelectorAll(".nc").length, url: location.search }));
  await p.goto(`${file}?pack=easy&p=1`);
  await p.waitForTimeout(1500);
  const asSb = await p.evaluate(() => ({ title: document.querySelector(".title b")?.textContent, cells: document.querySelectorAll(".cell").length }));
  // Library in the app asks to open the hosted page.
  await p.goto(`${BASE}home.html`);
  await p.waitForTimeout(800);
  const open = await p.evaluate(async () => { const { openGame } = await import("./bridge.js"); openGame("nonogram", "?pack=easy&p=2"); return window.__sent.at(-1); });
  check(`app: starbattle page becomes Nonogram with ?game=nonogram (${asNono.title}, ${asNono.cells} squares, ${asNono.url}), stays Star Battle without (${asSb.title}, ${asSb.cells}); Library opens ${open.page}${open.query}; no errors (${errs.length})`,
    asNono.title === "Nonogram" && asNono.cells === 225 && asNono.url.includes("game=nonogram") && asSb.title === "Star Battle" && asSb.cells === 64
    && open.page === "starbattle" && open.query === "?game=nonogram&pack=easy&p=2" && errs.length === 0);
  if (errs.length) console.log(errs.join("\n"));
  await ctx.close();
}

// Shikaku (Colin 10/24, docs/design/shikaku_mockup.html v2) on Easy #1, every buzz counted: (1) a drag draws a patch
// that lands with a medium buzz, a tick for each new shape on the way; (2) a drag that starts on a patch grows it (one
// patch, same colour, never starts over); a drag inside it changes nothing; (3) too small = dashed with a quiet line,
// two numbers = red with a plain line why and the warn buzz; (4) a tap takes a patch away, Undo brings it back;
// (5) hints alone finish it, drawing full and partial patches; the finish is the wave and the Solved card. Then the
// built app page hosts it (?game=shikaku), the Library/Packs/Stats list it, and its bottom bar matches Nonogram's.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.SB_HAPTIC_GAP = 0;
    window.__buzz = [];
    window.ReactNativeWebView = { postMessage: (m) => { const o = JSON.parse(m); if (o.type === "haptic" && !o.again) window.__buzz.push(o.as ?? o.kind); } };
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}shikaku.html?pack=easy&p=1`);
  await p.waitForTimeout(1200);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForTimeout(1500);
  const pz = await p.evaluate(() => window.sbShik.puzzle());
  const box = await p.locator("#board").boundingBox(), cs = box.width / pz.size;
  const at = (r, c) => [box.x + (c + 0.5) * cs, box.y + (r + 0.5) * cs];
  const drag = async (a, z) => { await p.mouse.move(...at(...a)); await p.mouse.down(); await p.mouse.move(...at(...z), { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(150); };
  const tap = async (a) => { await p.mouse.move(...at(...a)); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150); };
  const st = () => p.evaluate(() => ({ patches: window.sbShik.state().patches.map((q) => ({ ...q })), count: document.getElementById("count").textContent,
    tip: document.getElementById("tip").textContent, bad: document.getElementById("tip").classList.contains("bad"),
    cls: [...document.querySelectorAll("#patches .patch:not(.preview)")].map((e) => e.className) }));
  const take = () => p.evaluate(() => { const o = window.__buzz; window.__buzz = []; return o; });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A two-square-or-bigger answer patch that's wider than its number's column, to grow from the number.
  const i = pz.solution.findIndex((R) => R.w * R.h >= 4 && R.w >= 2);
  const S = pz.solution[i], [cr, cc] = pz.clues[i];
  await take();
  // (3) too small first: just the number's own square and one more inside the answer.
  const nb = cc + 1 < S.c + S.w ? [cr, cc + 1] : [cr, cc - 1];
  await drag([cr, cc], nb);
  const small = await st(), smallBuzz = await take();
  // (2) grow: from the small patch out to the answer's far corners.
  const far = [cr === S.r ? S.r + S.h - 1 : S.r, cc === S.c ? S.c + S.w - 1 : S.c];
  await drag(nb, far);
  let grown = await st();
  if (!grown.patches.some((q) => q.r === S.r && q.c === S.c && q.w === S.w && q.h === S.h)) { await drag(nb, [S.r, S.c]); await drag(nb, [S.r + S.h - 1, S.c + S.w - 1]); grown = await st(); }
  const growBuzz = await take();
  // dragging inside it changes nothing
  await drag([S.r, S.c], [S.r + S.h - 1, S.c + S.w - 1]);
  const inside = await st();
  // (3) red: a patch over two numbers (a row of the board that holds two clues next to each other horizontally, gap free).
  const pair = pz.clues.map((a, x) => pz.clues.slice(x + 1).find((b) => b[0] === a[0]) && [a, pz.clues.slice(x + 1).find((b) => b[0] === a[0])]).find((t) => t && !(t[0][0] >= S.r && t[0][0] < S.r + S.h));
  await take();
  await drag([pair[0][0], pair[0][1]], [pair[1][0], pair[1][1]]);
  const red = await st(), redBuzz = await take();
  // (4) tap removes; Undo brings it back; Undo again leaves the grown one alone.
  await tap([pair[0][0], pair[0][1]]);
  const removed = await st();
  await p.click("#undoBtn"); await p.waitForTimeout(150);
  const undone = await st();
  // (5) Colin 10/24: sliding into a patch from an empty square joins it (never redraws it), and a drag never wipes out
  // another patch (a red preview, then nothing changes).
  const inA = (q, r, c) => r >= q.r && r < q.r + q.h && c >= q.c && c < q.c + q.w;
  const outside = [[S.r, S.c - 1], [S.r, S.c + S.w], [S.r - 1, S.c], [S.r + S.h, S.c]].find(([r, c]) => r >= 0 && c >= 0 && r < pz.size && c < pz.size && !undone.patches.some((q) => inA(q, r, c)));
  await drag(outside, [S.r, S.c]);
  const joined = await st();
  const J = joined.patches.find((q) => inA(q, outside[0], outside[1]));
  await p.click("#undoBtn"); await p.waitForTimeout(150);
  const redP = undone.patches.find((q) => !(q.r === S.r && q.c === S.c && q.w === S.w && q.h === S.h));
  await take();
  await drag([redP.r, redP.c], [S.r, S.c]);
  const blocked = await st(), blockedBuzz = await take();
  check(`Shikaku join: a slide from an empty square into a patch grows it (${undone.patches.length} → ${joined.patches.length} patches, covers both: ${!!J && inA(J, S.r, S.c) && inA(J, S.r + S.h - 1, S.c + S.w - 1)})`,
    joined.patches.length === undone.patches.length && !!J && inA(J, S.r, S.c) && inA(J, S.r + S.h - 1, S.c + S.w - 1));
  check(`Shikaku: a drag never removes another patch (${same(blocked.patches, undone.patches)}), says "${blocked.tip}", warn (${blockedBuzz.at(-1)})`,
    same(blocked.patches, undone.patches) && /can't overlap/.test(blocked.tip) && blockedBuzz.at(-1) === "warn");
  check(`Shikaku draw: too small = dashed (${small.cls.at(-1)}), a quiet "${small.tip}" (${!small.bad}); a tick per new shape, medium on landing (${smallBuzz.join(" ")})`,
    small.patches.length === 1 && /part/.test(small.cls.at(-1)) && /needs \d+ more square/.test(small.tip) && !small.bad && smallBuzz.at(-1) === "L2" && smallBuzz.slice(0, -1).every((b) => b === "L1") && smallBuzz.length >= 2);
  check(`Shikaku grow: a drag from the patch grows it to the ${S.h}×${S.w} answer, one patch, same colour (${grown.patches.length} patch, k ${small.patches[0].k} → ${grown.patches[0]?.k}), "${grown.count}"; ticks on the way (${growBuzz.join(" ")})`,
    grown.patches.length === 1 && grown.patches[0].k === small.patches[0].k && grown.count === `1 of ${pz.clues.length} patches` && growBuzz.includes("L1") && growBuzz.at(-1) === "L2");
  check(`Shikaku: a drag inside a patch changes nothing (${same(inside.patches, grown.patches)})`, same(inside.patches, grown.patches));
  check(`Shikaku red: a patch over two numbers is hatched red (${/err/.test(red.cls.at(-1))}) with "${red.tip}" in red (${red.bad}), the warn buzz (${redBuzz.at(-1)})`,
    /err/.test(red.cls.at(-1)) && /2 numbers/.test(red.tip) && red.bad && redBuzz.at(-1) === "warn");
  check(`Shikaku: a tap takes a patch away (${red.patches.length} → ${removed.patches.length}), Undo brings it back (${undone.patches.length})`,
    removed.patches.length === red.patches.length - 1 && undone.patches.length === red.patches.length);
  // (5) hints alone finish it; note each hint's kind before Show me and the class of what it drew.
  const run = await p.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const kinds = [], drawn = [];
    for (let n = 0; n < 120 && !$("won"); n++) {
      if (!window.sbShik.state().hint) { $("hintBtn").click(); await wait(20); }
      const h = window.sbShik.state().hint;
      if (!h) break;
      kinds.push(h.data.kind);
      $("hintNext").click(); $("hintNext").click();
      if (h.data.kind === "partial") drawn.push(document.querySelector(".patch.land")?.className ?? "");
      $("hintNext").click();
      await wait(10);
    }
    await wait(2600);
    return { kinds, drawn, won: !!$("won"), wave: $("board").classList.contains("won"), card: $("won")?.innerText.split("\n")[0] ?? "",
      logged: JSON.parse(localStorage.getItem("solvebuddy.solves") || "[]").some((e) => e.g === "shikaku" && e.pack === "easy" && e.p === 1),
      solid: getComputedStyle(document.querySelector("#patches .patch")).backgroundColor };
  });
  const tally = run.kinds.reduce((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {});
  check(`Shikaku hints alone finish it (${Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(", ")}); the first points at the red patch; partial patches drawn dashed (${run.drawn.length}); solved: wave + solid (${run.solid}), card "${run.card}", logged (${run.logged})`,
    run.kinds[0] === "mistake" && tally.full > 0 && run.won && run.wave && run.logged && run.card === "Solved!" && !/253, 253, 249/.test(run.solid)
    && (tally.partial ? run.drawn.every((c) => /part/.test(c)) : true));
  // Hint history (Colin 11/1): that solve kept each hint with its time; "See your hints" on the Solved card opens it on Stats.
  const hl = await p.evaluate(() => { const e = JSON.parse(localStorage.getItem("solvebuddy.solves") || "[]").filter((x) => x.g === "shikaku").at(-1);
    const L = e?.hd?.log ?? []; return { n: L.length, inOrder: L.every((h, i) => !i || h.t >= L[i - 1].t), within: L.every((h) => h.t <= e.ms), steps: L.every((h) => h.n >= 1 && h.n <= 3), btn: !!document.querySelector(".won-hints") }; });
  await p.click(".won-hints"); await p.waitForTimeout(200); // in the app this switches to the Stats tab; here, open Stats as the tab would
  const note = await p.evaluate(() => localStorage.getItem("solvebuddy.openSolve"));
  await p.goto(`${BASE}stats.html`); await p.waitForTimeout(800);
  const hv = await p.evaluate(() => ({ title: document.querySelector(".sd-top h2")?.textContent ?? "", dots: document.querySelectorAll(".sd-tm").length, rows: document.querySelectorAll(".sd-steps").length }));
  check(`Hint history: note left (${!!note}); ${hl.n} hints kept in order (${hl.inOrder}) within the solve (${hl.within}); Solved card's "See your hints" (${hl.btn}) opens "${hv.title}" with ${hv.dots} dots and ${hv.rows} rows`,
    !!note && hl.n > 0 && hl.inOrder && hl.within && hl.steps && hl.btn && /^Shikaku #1$/.test(hv.title) && hv.dots === hl.n && hv.rows === hl.n);
  // Hint replay (Colin 11/1): each of those hints kept a frame; Stats lists them as tappable; the game opened with
  // ?replay= shows the board + hint card read-only, steps through Nudge/Explain, and saves nothing.
  const rows = await p.evaluate(() => document.querySelectorAll("[data-replay]").length);
  const before = await p.evaluate(() => ({ solves: localStorage.getItem("solvebuddy.solves"), saved: localStorage.getItem("solvebuddy.saved"), at: JSON.parse(localStorage.getItem("solvebuddy.solves")).filter((e) => e.g === "shikaku").at(-1).at }));
  await p.goto(`${BASE}shikaku.html?pack=easy&p=1&replay=${before.at}&i=1`); await p.waitForTimeout(1500);
  const rp1 = await p.evaluate(() => ({ title: document.querySelector(".rp-r1 b")?.textContent, card: !document.getElementById("hint").hidden, step: document.getElementById("hintStep")?.textContent,
    blocked: getComputedStyle(document.querySelector(".screen")).pointerEvents === "none",
    clear: document.querySelector(".rp-bar").getBoundingClientRect().bottom <= document.getElementById("board").getBoundingClientRect().top + 1 })); // 11/2: the bar covered the top rows
  await p.evaluate(() => document.querySelector('.rp-steps button[data-l="2"]').click()); await p.waitForTimeout(200);
  const rp2 = await p.evaluate(() => document.getElementById("hintStep")?.textContent);
  await p.evaluate(() => document.querySelector('[data-rp="next"]').click()); await p.waitForTimeout(200);
  const rp3 = await p.evaluate(() => document.querySelector(".rp-r1 b")?.textContent);
  await p.waitForTimeout(1200);
  const rpSame = await p.evaluate((b) => localStorage.getItem("solvebuddy.solves") === b.solves && localStorage.getItem("solvebuddy.saved") === b.saved, before);
  check(`Hint replay: ${rows} hints tappable on Stats; "${rp1.title}" shows the card (${rp1.card}, ${rp1.step}) read-only (${rp1.blocked}), board clear of the bar (${rp1.clear}); Explain → "${rp2}"; next → "${rp3}"; nothing saved (${rpSame})`,
    rows === hl.n && /^Hint 2 of /.test(rp1.title ?? "") && rp1.card && rp1.step === "Nudge" && rp1.blocked && rp1.clear && rp2 === "Explain" && /^Hint 3 of /.test(rp3 ?? "") && rpSame);
  // A puzzle whose first blank-board hints include a partial patch (checks/shikaku.ts counts them in every pack).
  await p.goto(`${BASE}shikaku.html?pack=hard&p=1`);
  await p.waitForTimeout(1200);
  const partial = await p.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let n = 0; n < 200 && !$("won"); n++) {
      $("hintBtn").click(); await wait(10);
      const h = window.sbShik.state().hint;
      if (!h) return null;
      $("hintNext").click(); $("hintNext").click();
      if (h.data.kind === "partial") {
        const el = document.querySelector(".patch.land");
        const out = { cls: el?.className ?? "", tech: h.data.technique, text: $("hintBody").textContent };
        $("hintNext").click();
        return out;
      }
      $("hintNext").click();
    }
    return null;
  });
  check(`Shikaku partial hint: "${partial?.tech}", draws a dashed patch (${partial?.cls}): "${partial?.text.slice(0, 70)}…"`,
    !!partial && /part/.test(partial.cls) && partial.text.length > 20);
  // Its bottom bar is Nonogram's: the same four buttons in the same places.
  const dockOf = async (url) => { await p.goto(`${BASE}${url}`); await p.waitForTimeout(1200);
    return p.evaluate(() => [...document.querySelectorAll(".dock .tool")].map((b) => { const r = b.getBoundingClientRect(); return `${b.id}:${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)}`; })); };
  const dS = await dockOf("shikaku.html?pack=easy&p=3"), dN = await dockOf("nonogram.html?pack=easy&p=3");
  check(`Shikaku's bottom bar matches Nonogram's (${dS.join(" ")})`, dS.length === 4 && same(dS, dN));
  await ctx.close();
}

// In the phone app, Shikaku opens inside the app's Star Battle page like Nonogram (?game=shikaku); the same page is
// still Nonogram with ?game=nonogram and Star Battle without.
{
  const { pathToFileURL } = await import("node:url");
  const { join } = await import("node:path");
  const file = pathToFileURL(join(import.meta.dirname, "..", "_site", "app", "starbattle.html")).href;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.__sent = [];
    window.ReactNativeWebView = { postMessage: (m) => window.__sent.push(JSON.parse(m)) };
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  const look = async (q) => { await p.goto(`${file}${q}`); await p.waitForTimeout(1500);
    return p.evaluate(() => ({ title: document.querySelector(".title b")?.textContent, shk: document.querySelectorAll(".scells i").length, nono: document.querySelectorAll(".nc").length, sb: document.querySelectorAll(".cell").length })); };
  const asShk = await look("?game=shikaku&pack=medium&p=2"), asNono = await look("?game=nonogram&pack=easy&p=1"), asSb = await look("?pack=easy&p=1");
  await p.goto(`${BASE}home.html`);
  await p.waitForTimeout(800);
  const open = await p.evaluate(async () => { const { openGame } = await import("./bridge.js"); openGame("shikaku", "?pack=easy&p=2"); return window.__sent.at(-1); });
  check(`app: starbattle page becomes Shikaku with ?game=shikaku (${asShk.title}, ${asShk.shk} squares), Nonogram with ?game=nonogram (${asNono.title}, ${asNono.nono}), Star Battle without (${asSb.title}, ${asSb.sb}); Library opens ${open.page}${open.query}; no errors (${errs.length})`,
    asShk.title === "Shikaku" && asShk.shk === 100 && asNono.title === "Nonogram" && asNono.nono === 25 && asSb.title === "Star Battle" && asSb.sb === 64
    && open.page === "starbattle" && open.query === "?game=shikaku&pack=easy&p=2" && errs.length === 0);
  if (errs.length) console.log(errs.join("\n"));
  await ctx.close();
}

// Library: Shikaku is the sixth tile and no longer "coming soon"; its packs are 8×8 / 10×10 / 12×12 with a thumb each
// (the last solved picture: Easy #1 above); a half-done one's sheet shows its board; Packs tab and Stats list it.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}home.html`);
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    localStorage.setItem("solvebuddy.solves", JSON.stringify([{ g: "shikaku", pack: "easy", p: 1, ms: 61000, hints: 0, at: Date.now() }]));
    localStorage.setItem("solvebuddy.saved", JSON.stringify({ "shikaku/easy/2": { p: 2, patches: [{ r: 0, c: 0, w: 2, h: 1, k: 0 }], ms: 5000, hints: 0 } }));
  });
  await p.reload();
  await p.waitForTimeout(900);
  const lib = await p.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const tiles = [...document.querySelectorAll(".tile")].map((t) => t.dataset.game);
    const soon = document.getElementById("soon").innerText;
    document.querySelector('.tile[data-game="shikaku"]').click();
    await wait(400);
    const rows = [...document.querySelectorAll(".c-row")].map((r) => ({ name: r.querySelector(".g b").textContent, thumb: !!r.querySelector(".pthumb .pv"), rects: r.querySelectorAll(".pthumb rect, .pthumb .pv-c, .pthumb text").length }));
    document.querySelector('.c-row[data-set="0"]').click();
    await wait(400);
    document.querySelector('.ptile[data-p="2"]').click();
    await wait(400);
    const sheet = document.getElementById("tile");
    return { tiles, soon, rows, sheet: !sheet.hidden && !!sheet.querySelector(".pv-shk svg rect"), note: sheet.querySelector("p")?.textContent ?? "",
      nums: sheet.querySelectorAll(".pv-shk svg text").length, lines: sheet.querySelectorAll(".pv-shk svg path").length };
  });
  check(`Library: Shikaku is tile 6 (${lib.tiles.join(", ")}), not under Coming soon ("${lib.soon.replace(/\n/g, " ")}")`, lib.tiles[5] === "shikaku" && !/Shikaku/.test(lib.soon));
  // The half-done sheet shows the grid, your patch and every number (Colin 10/24: it was blank).
  check(`Shikaku packs: ${lib.rows.map((r) => `${r.name}${r.rects ? ` (${r.rects} patches)` : ""}`).join(", ")}, each with a thumb; a half-done one's sheet shows its board with the grid (${lib.lines} lines) and numbers (${lib.nums}) ("${lib.note}")`,
    lib.rows.map((r) => r.name).join() === "8×8,10×10,12×12" && lib.rows.every((r) => r.thumb) && lib.rows[0].rects > 5 && lib.sheet
    && /1 of \d+ patches drawn/.test(lib.note) && lib.nums >= 10 && lib.lines === 7);
  await p.goto(`${BASE}packs.html`);
  await p.waitForTimeout(700);
  const blk = await p.evaluate(() => [...document.querySelectorAll('.btile[data-g="shikaku"]')].map((b) => `${b.querySelector(".n").textContent}: ${b.querySelectorAll(".c")[1].textContent}`));
  await p.goto(`${BASE}stats.html`);
  await p.waitForTimeout(500);
  const stat = await p.evaluate(() => document.getElementById("games").innerText.includes("Shikaku"));
  check(`Packs tab Shikaku block (${blk.join(" / ")}); Stats lists Shikaku (${stat})`, blk.length === 3 && blk[0] === "8×8: Easy" && stat);
  await ctx.close();
}

// Library: Nonogram is a fifth tile, with no "New" tag (Colin 10/24); its pack page lists 5×5 / 10×10 / 15×15 with
// a picture thumb each and no "zoom" label (Colin 10/24), nor on any other game's pack list; the Packs tab has its
// block; Stats lists it.
{
  await page.goto(`${BASE}home.html`);
  await page.waitForTimeout(800);
  const lib = await page.evaluate(async () => {
    const tiles = [...document.querySelectorAll(".tile")].map((t) => t.dataset.game);
    const tagged = !!document.querySelector(".newdot, .tile.new") || [...document.querySelectorAll(".tile")].some((t) => /new/i.test(t.innerText));
    document.querySelector('.tile[data-game="nonogram"]').click();
    await new Promise((r) => setTimeout(r, 400));
    const rows = [...document.querySelectorAll(".c-row")].map((r) => ({ name: r.querySelector(".g b").textContent, thumb: !!r.querySelector(".pthumb svg"), zoom: /zoom/i.test(r.innerText) || !!r.querySelector(".zchip") }));
    // every other game's pack list: no "zoom" either
    const others = [];
    for (const g of ["sudoku", "starbattle", "watersort"]) {
      document.querySelector('[data-act="back"]')?.click();
      await new Promise((r) => setTimeout(r, 300));
      document.querySelector(`.tile[data-game="${g}"]`).click();
      await new Promise((r) => setTimeout(r, 400));
      const v = document.querySelector("#view:not([hidden])") ?? document.body;
      if (/zoom/i.test(v.innerText) || v.querySelector(".zchip")) others.push(g);
    }
    return { tiles, tagged, rows, others };
  });
  // Tapping the Library tab again (the app calls sbHome) goes straight home from a pack, two screens deep (Colin 10/24).
  const home = await page.evaluate(async () => {
    document.querySelector('.tile[data-game="nonogram"]').click();
    await new Promise((r) => setTimeout(r, 300));
    document.querySelector(".c-row")?.click();
    await new Promise((r) => setTimeout(r, 300));
    const deep = !document.querySelector("#view").hidden;
    window.sbHome();
    await new Promise((r) => setTimeout(r, 300));
    return { deep, home: document.querySelector("#view").hidden && !document.querySelector(".home-main").hidden };
  });
  check(`Library tab tapped again: from a pack (${home.deep}) straight to the Library's first screen (${home.home})`, home.deep && home.home);
  check(`Library: Nonogram is tile 5 of ${lib.tiles.length} (${lib.tiles.join(", ")}), no "New" tag (${!lib.tagged})`,
    lib.tiles[4] === "nonogram" && !lib.tagged);
  check(`Nonogram packs: ${lib.rows.map((r) => `${r.name}${r.zoom ? " (zoom)" : ""}`).join(", ")}, each with a thumb, no "zoom" label here or on other games' packs (${lib.others.join(", ") || "none"})`,
    lib.rows.map((r) => r.name).join() === "5×5,10×10,15×15" && lib.rows.every((r) => r.thumb) && lib.rows.every((r) => !r.zoom) && lib.others.length === 0);
  await page.goto(`${BASE}packs.html`);
  await page.waitForTimeout(700);
  const blk = await page.evaluate(() => [...document.querySelectorAll('.btile[data-g="nonogram"]')].map((b) => `${b.querySelector(".n").textContent}: ${b.querySelectorAll(".c")[1].textContent}`));
  await page.goto(`${BASE}stats.html`);
  await page.waitForTimeout(500);
  const stat = await page.evaluate(() => document.getElementById("games").innerText.includes("Nonogram"));
  check(`Packs tab Nonogram block (${blk.join(" / ")}); Stats lists Nonogram (${stat})`, blk.length === 3 && blk[0] === "5×5: Easy" && stat);
}

// Water Sort pour (Colin 10/23 screenshot): the stream leaves from the lip of the mouth (its lowest corner) and falls
// into the other tube's opening; inside the pouring tube the liquid stays against the closed bottom and the poured
// colour shrinks from its top (empty space only at the open end); the other tube fills upward to meet the stream.
{
  await page.goto(`${BASE}watersort.html?pack=easy&p=1`);
  await page.waitForTimeout(1200);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(1800);
  const pour = await page.evaluate(async () => {
    const { canPour, pour: doPour } = await import("../engine/watersort/rules.ts");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const state = (await (await fetch("../packs/watersort-easy.json")).json()).puzzles[0].tubes;
    // A pour from a tube with colours left under the poured one.
    let from = -1, to = -1;
    for (let a = 0; a < state.length && from < 0; a++) for (let b = 0; b < state.length; b++) {
      if (a === b || !canPour(state, a, b)) continue;
      const k = doPour(state, a, b)[b].length - state[b].length;
      if (state[a].length - k >= 1) { from = a; to = b; break; }
    }
    const tube = (i) => document.querySelector(`.tube[data-i="${i}"]`); // picking a tube redraws them all
    const k = doPour(state, from, to)[to].length - state[to].length;
    tube(from).click(); await wait(60); tube(to).click();
    const src = tube(from), dst = tube(to);
    // The pouring tube's mouth corners on screen: its untransformed box turned by its transform about its centre.
    const corners = () => {
      const m = new DOMMatrix(getComputedStyle(src).transform);
      const b = src.offsetParent.getBoundingClientRect(), w = src.offsetWidth, h = src.offsetHeight;
      const cx = b.left + src.offsetLeft + w / 2, cy = b.top + src.offsetTop + h / 2;
      return [-1, 1].map((sx) => { const p = m.transformPoint(new DOMPoint(sx * w / 2, -h / 2)); return { x: cx + p.x, y: cy + p.y }; });
    };
    const sample = () => {
      const units = [...src.querySelectorAll(".liquid .u")], fill = [...dst.querySelectorAll(".liquid .u")];
      const liq = src.querySelector(".liquid");
      const st = document.querySelector(".stream")?.getBoundingClientRect();
      return { top: units.at(-1).offsetHeight, lower: units.slice(0, units.length - k).map((u) => u.offsetHeight),
        moved: units.some((u) => u.style.transform && u.style.transform !== "none"),
        anchored: Math.abs(liq.offsetTop + liq.offsetHeight - (src.clientHeight - 6)) <= 2 && Math.abs(liq.offsetHeight - units.reduce((t, u) => t + u.offsetHeight, 0)) <= 1,
        fill: fill.slice(-k).reduce((t, u) => t + u.offsetHeight, 0), stream: st && { x: st.left + st.width / 2, top: st.top, bottom: st.bottom }, corners: corners() };
    };
    await wait(470); const a = sample();
    await wait(130); const b = sample();
    const t = dst.getBoundingClientRect();
    await wait(800);
    const lip = a.corners.sort((p, q) => q.y - p.y)[0];
    return { from, to, a, b, lip, target: { left: t.left, right: t.right, top: t.top } };
  });
  const { a, b, lip, target } = pour;
  const dLip = a.stream ? Math.hypot(a.stream.x - lip.x, a.stream.top - lip.y) : 999;
  check(`Water Sort pour: the stream leaves from the mouth's lip (${dLip.toFixed(1)}px away) and falls into tube ${pour.to + 1}'s opening`,
    dLip <= 8 && a.stream.x > target.left + 8 && a.stream.x < target.right - 8 && a.stream.bottom > target.top + 10);
  check(`Water Sort pour: the poured colour shrinks from its top (${a.top} → ${b.top}px) while the colours under it stay (${a.lower} → ${b.lower}), against the closed bottom (${a.anchored && b.anchored}, nothing slides to the mouth: ${!a.moved && !b.moved})`,
    b.top < a.top && JSON.stringify(a.lower) === JSON.stringify(b.lower) && a.lower.length > 0 && a.anchored && b.anchored && !a.moved && !b.moved);
  check(`Water Sort pour: the other tube fills upward to meet the stream (${a.fill} → ${b.fill}px)`, b.fill > a.fill);
}

// Water Sort overlapping pours (Colin 10/23): the board changes as a pour starts, so a third tube can be picked up and
// poured mid-pour (both animations play at once, the end board is right); the pour's own tubes can't be picked up,
// and tapping the tube being poured into (or above it) speeds the pour up; Undo mid-pour is clean.
{
  const fresh = async () => { // the page saves the board as it closes, so clear the save after that too
    await page.evaluate(() => { localStorage.removeItem("solvebuddy.saved"); addEventListener("pagehide", () => localStorage.removeItem("solvebuddy.saved")); });
    await page.reload();
    await page.waitForTimeout(1800);
  };
  await page.goto(`${BASE}watersort.html?pack=easy&p=1`);
  await page.waitForTimeout(800);
  await fresh();
  // Shared in-page helpers: two pours with no tube in common, and the board as unit counts + colours.
  const setup = `(async () => {
    const { canPour, pour } = await import("../engine/watersort/rules.ts");
    const state = (await (await fetch("../packs/watersort-easy.json")).json()).puzzles[0].tubes;
    const moves = (st) => st.flatMap((_, a) => st.map((_, b) => [a, b])).filter(([a, b]) => a !== b && canPour(st, a, b));
    let p1, p2;
    for (const m of moves(state)) {
      const next = pour(state, m[0], m[1]);
      const m2 = moves(next).find(([a, b]) => ![a, b].some((x) => m.includes(x)));
      if (m2) { p1 = m; p2 = m2; break; }
    }
    const end = pour(pour(state, ...p1), ...p2);
    window.__ws = { state, p1, p2, end,
      tube: (i) => document.querySelector('.tube[data-i="' + i + '"]'),
      board: () => [...document.querySelectorAll(".tube")].map((t) => [...t.querySelectorAll(".u")].map((u) => u.style.backgroundColor).join("|")),
      want: (st) => { const el = document.createElement("span"); return st.map((t) => t.map((c) => { el.style.backgroundColor = ({ A: "#E8574F", B: "#3E86E8", C: "#F4C542", D: "#4CB86A", E: "#9B6BD6", F: "#F28C38", G: "#EE7BB0", H: "#2BB3B1", I: "#9C6B4E", J: "#A8D45A", K: "#2F4A8A", L: "#9AA3AD" })[c]; return el.style.backgroundColor; }).join("|")); },
      pouring: () => document.querySelectorAll('.tube[style*="z-index"]').length,
      wait: (ms) => new Promise((r) => setTimeout(r, ms)) };
  })()`;
  await page.evaluate(setup);
  const lap = await page.evaluate(async () => {
    const { p1, p2, end, tube, board, want, pouring, wait } = window.__ws;
    tube(p1[0]).click(); await wait(60); tube(p1[1]).click();
    await wait(200);
    tube(p2[0]).click(); await wait(30);
    const picked = tube(p2[0]).classList.contains("up"), firstStill = pouring() === 1;
    tube(p2[1]).click(); await wait(80);
    const both = pouring();
    tube(p1[0]).click(); await wait(30); // the pouring tube can't be picked up (it speeds its pour instead)
    const busyPicked = !!document.querySelector(".tube.up");
    await wait(1400);
    return { busyPicked, picked, firstStill, both, after: pouring(), streams: document.querySelectorAll(".stream").length,
      right: JSON.stringify(board()) === JSON.stringify(want(end)), moves: document.getElementById("count").textContent };
  });
  check(`Water Sort mid-pour: the pouring tube can't be picked up (${!lap.busyPicked}); a third tube picks up (${lap.picked}) while the first pour plays (${lap.firstStill}), and its pour plays alongside (${lap.both} at once)`,
    !lap.busyPicked && lap.picked && lap.firstStill && lap.both === 2);
  check(`Water Sort overlapping pours end right: board as the rules say (${lap.right}), ${lap.moves}, nothing left playing (${lap.after} tubes, ${lap.streams} streams)`,
    lap.right && lap.moves === "2 moves" && lap.after === 0 && lap.streams === 0);

  // Tapping the tube being poured into, or the space above it, finishes the pour quickly.
  await fresh();
  await page.evaluate(setup);
  const fast = await page.evaluate(async () => {
    const { p1, end, state, tube, pouring, wait } = window.__ws;
    const timed = async (speed) => {
      tube(p1[0]).click(); await wait(60);
      const t0 = performance.now();
      tube(p1[1]).click();
      await wait(150);
      speed();
      while (pouring() && performance.now() - t0 < 3000) await wait(10);
      return Math.round(performance.now() - t0);
    };
    const onTube = await timed(() => tube(p1[1]).click());
    document.getElementById("undoBtn").click(); await wait(100);
    const above = await timed(() => {
      const r = tube(p1[1]).closest(".tube-wrap").getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top - 30;
      document.elementFromPoint(x, y).dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: y }));
    });
    document.getElementById("undoBtn").click(); await wait(100);
    const slow = await timed(() => {});
    return { onTube, above, slow };
  });
  check(`Water Sort: tapping the tube being poured into speeds the pour up (${fast.onTube}ms, above it ${fast.above}ms, untouched ${fast.slow}ms)`,
    fast.onTube < 450 && fast.above < 450 && fast.slow > 850);

  // Undo mid-pour: the animation stops cleanly and the board goes back to the start.
  await fresh();
  await page.evaluate(setup);
  const un = await page.evaluate(async () => {
    const { p1, state, tube, board, want, pouring, wait } = window.__ws;
    tube(p1[0]).click(); await wait(60); tube(p1[1]).click();
    await wait(400);
    document.getElementById("undoBtn").click(); await wait(30);
    const now = { right: JSON.stringify(board()) === JSON.stringify(want(state)), playing: pouring(), streams: document.querySelectorAll(".stream").length,
      moves: document.getElementById("count").textContent, moved: [...document.querySelectorAll(".tube")].some((t) => t.style.transform) };
    await wait(1200);
    return { ...now, later: JSON.stringify(board()) === JSON.stringify(want(state)) && !pouring() };
  });
  check(`Water Sort Undo mid-pour: back to the start (${un.right}, still ${un.later} a second later), ${un.moves}, nothing playing (${un.playing} tubes, ${un.streams} streams, moved ${un.moved})`,
    un.right && un.later && un.moves === "0 moves" && !un.playing && !un.streams && !un.moved);
}

// Haptics on every game (Colin 10/24: he felt none in Nonogram, Water Sort, Star Battle, Block Drop). First: each built
// app page (the file the phone runs, Nonogram inside app/starbattle.html too) sends the app a haptic on a first move.
// Then, with every buzz counted (SB_HAPTIC_GAP = 0) (Nonogram's slash buzzes are in its own block): Star Battle's finished
// region = medium; Water Sort pick up / put down / soft no / pour / tube done / win; and the throttle: a fast drag
// buzzes at most every ~40ms.
{
  const { pathToFileURL } = await import("node:url");
  const { join } = await import("node:path");
  const app = (f) => { const [page, q = ""] = f.split("?"); return `${pathToFileURL(join(import.meta.dirname, "..", "_site", "app", page)).href}${q && `?${q}`}`; };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await ctx.addInitScript(() => {
    window.SOLVEBUDDY_APP = { haptics: true, nativeBack: true, splash: false };
    window.SB_HAPTIC_GAP = 0; // count every buzz (the 40ms throttle has its own check)
    window.__buzz = [];
    window.ReactNativeWebView = { postMessage: (m) => { const o = JSON.parse(m); if (o.type === "haptic") { (window.__raw ??= []).push({ ...o, t: performance.now() }); if (!o.again) window.__buzz.push(o.as ?? o.kind); } } }; // what the game meant (the app gets ticks, checked below)
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const wired = {};
  for (const [name, file, sel] of [["sudoku", "sudoku.html?pack=easy&p=1", ".cell"], ["starbattle", "starbattle.html?pack=easy&p=1", ".cell"],
    ["nonogram", "starbattle.html?game=nonogram&pack=easy&p=1", ".nc"], ["watersort", "watersort.html?pack=easy&p=1", ".tube"], ["blocks", "blocks.html", null]]) {
    await p.goto(app(file));
    await p.waitForTimeout(2600); // Block Drop's 3-2-1 countdown buzzes on its own
    if (sel) {
      await p.evaluate((sel) => {
        window.__buzz = [];
        const el = document.querySelector(sel), b = el.getBoundingClientRect(), pt = { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true };
        el.dispatchEvent(new PointerEvent("pointerdown", pt)); document.dispatchEvent(new PointerEvent("pointerup", pt)); el.click();
      }, sel);
      await p.waitForTimeout(100);
    }
    wired[name] = await p.evaluate(() => window.__buzz.length);
  }
  check(`every game's app page sends the app a haptic (${Object.entries(wired).map(([g, n]) => `${g} ${n}`).join(", ")})`,
    Object.values(wired).every((n) => n > 0));

  // The rest on the test pages, every buzz counted.
  await ctx.addInitScript(() => { window.SB_HAPTIC_GAP = 0; });
  const fresh = async (url) => {
    await p.goto(`${BASE}${url}`);
    await p.waitForTimeout(1000); // let the page finish loading before the reload
    await p.evaluate(() => { localStorage.removeItem("solvebuddy.saved"); localStorage.removeItem("solvebuddy.nonogramMode"); });
    await p.reload();
    await p.waitForTimeout(2200);
  };
  const tapAt = (sel) => p.evaluate((sel) => {
    const el = document.querySelector(sel), b = el.getBoundingClientRect(), pt = { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true };
    el.dispatchEvent(new PointerEvent("pointerdown", pt)); document.dispatchEvent(new PointerEvent("pointerup", pt));
  }, sel);
  const take = () => p.evaluate(() => { const o = window.__buzz; window.__buzz = []; return o; });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // Star Battle easy #1: region D's star is 4th row, 3rd column. Star first, then × the rest: the last × finishes it.
  await fresh("starbattle.html?pack=easy&p=1");
  await take();
  for (const [r, c] of [[3, 2], [3, 2], [1, 2], [2, 2], [0, 0], [0, 1], [0, 2], [3, 3]]) await tapAt(`.cell[data-r="${r}"][data-c="${c}"]`);
  const region = await take();
  check(`Star Battle: ×, star, then × on the region's other squares; the last one finishes the region with a firmer buzz (${region})`,
    same(region, ["L2", "L3", "L2", "L2", "L2", "L2", "L2", "L4"]));
  // Throttle: a drag across 6 squares in one instant buzzes once; the same drag at a finger's pace (50ms a square), 5
  // (the first move marks the start square and the next one together, so one of those two is inside 40ms).
  const dragRow = (r, pace) => p.evaluate(async ([r, pace]) => {
    window.SB_HAPTIC_GAP = undefined;
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    await wait(200); // past any earlier buzz (a firm one's second tick lands 70ms later)
    window.__buzz = [];
    const at = (c) => { const b = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`).getBoundingClientRect(); return { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true }; };
    document.querySelector(`.cell[data-r="${r}"][data-c="0"]`).dispatchEvent(new PointerEvent("pointerdown", at(0)));
    for (let c = 1; c < 6; c++) { if (pace) await wait(pace); document.dispatchEvent(new PointerEvent("pointermove", at(c))); }
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    const n = window.__buzz.length;
    window.SB_HAPTIC_GAP = 0;
    return n;
  }, [r, pace]);
  const fast = await dragRow(7, 0), paced = await dragRow(6, 50);
  check(`haptics throttle: a 6-square drag in one instant buzzes ${fast} time(s); at 50ms a square, ${paced}`, fast === 1 && paced === 5);

  // Water Sort easy #1 (reduced motion: pours are quick): an empty tube = the soft no; pick up = tap; put down = tick;
  // then the solver's moves: each pour thuds, a pour that finishes a tube thuds again as it lands, the last one wins.
  await fresh("watersort.html?pack=easy&p=1");
  const ws = await p.evaluate(async () => {
    const { solve } = await import("../engine/watersort/solve.ts");
    const { pour, isDone } = await import("../engine/watersort/rules.ts");
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const take = () => { const o = window.__buzz; window.__buzz = []; return o; };
    const tube = (i) => document.querySelector(`.tube[data-i="${i}"]`);
    let state = (await (await fetch("../packs/watersort-easy.json")).json()).puzzles[0].tubes;
    const out = {};
    take();
    tube(state.findIndex((t) => !t.length)).click(); out.empty = take();
    tube(0).click(); out.up = take();
    tube(0).click(); out.down = take();
    out.moves = [];
    for (const [a, b] of solve(state).path) {
      const after = pour(state, a, b), fills = after[b].length > 0 && isDone(after[b]);
      tube(a).click(); await wait(30); tube(b).click(); await wait(400);
      out.moves.push({ fills, buzz: take() });
      state = after;
    }
    return out;
  });
  const fillMoves = ws.moves.slice(0, -1).filter((m) => m.fills), plain = ws.moves.filter((m) => !m.fills), last = ws.moves.at(-1);
  check(`Water Sort: empty tube ${ws.empty}, pick up ${ws.up}, put down ${ws.down}; ${plain.length} pours "tap,thud", ${fillMoves.length} that finish a tube (${fillMoves.map((m) => m.buzz).join(" / ")}), last pour ${last.buzz}`,
    same(ws.empty, ["warn"]) && same(ws.up, ["tap"]) && same(ws.down, ["pick"]) && plain.every((m) => same(m.buzz, ["tap", "thud"]))
    && fillMoves.length > 0 && fillMoves.every((m) => same(m.buzz, ["tap", "thud", "thud"])) && last.buzz.includes("success") && !last.buzz.slice(2).includes("thud"));
  const sentKinds = await p.evaluate(() => [...new Set(window.__raw.map((o) => o.kind))]);
  // What the app actually gets (Colin 10/24, one step up): L1 two ticks ~70ms apart, L2 the app's medium thud, L3 thud
  // + a tick ~70ms later, L4 thud + thud ~70ms later, L5 success. Kinds: tap = L1, thud = L2, success = L5, warn = a
  // thud + a tick ~140ms later. A newer buzz cancels a pending second one (fast drags).
  await fresh("stats.html"); // a quiet page, so nothing else buzzes meanwhile (the Solved card does)
  const wire = await p.evaluate(async () => {
    const { haptic, hapticLevel } = await import("./bridge.js");
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const out = {};
    for (const k of ["tap", "thud", "warn", "success"]) {
      await wait(200);
      window.__raw = [];
      haptic(k);
      await wait(250);
      out[k] = { kinds: window.__raw.map((o) => o.kind), gap: window.__raw.length > 1 ? Math.round(window.__raw[1].t - window.__raw[0].t) : 0 };
    }
    for (const n of [1, 2, 3, 4, 5]) {
      await wait(200);
      window.__raw = [];
      hapticLevel(n);
      await wait(250);
      out[`L${n}`] = window.__raw.map((o) => o.kind).join("+");
    }
    // L1, then another L1 30ms later (SB_HAPTIC_GAP is 0 here): the first one's second tick is dropped.
    await wait(200);
    window.__raw = [];
    hapticLevel(1); await wait(30); hapticLevel(1); await wait(250);
    out.overlap = window.__raw.map((o) => o.kind + (o.again ? "'" : "")).join("+");
    return out;
  });
  check(`levels: ${[1, 2, 3, 4, 5].map((n) => `L${n} ${wire[`L${n}`]}`).join(", ")}; L1 then L1 30ms later: ${wire.overlap}`,
    wire.L1 === "pick+pick" && wire.L2 === "thud" && wire.L3 === "thud+pick" && wire.L4 === "thud+thud" && wire.L5 === "success" && wire.overlap === "pick+pick+pick'");
  check(`kinds: tap ${wire.tap.kinds} (${wire.tap.gap}ms), thud ${wire.thud.kinds}, warn ${wire.warn.kinds} (${wire.warn.gap}ms), success ${wire.success.kinds}; Water Sort play sent ${sentKinds.join(", ")}`,
    sentKinds.every((k) => ["pick", "thud", "success"].includes(k)) && same(wire.tap.kinds, ["pick", "pick"]) && wire.tap.gap >= 55 && wire.tap.gap <= 120
    && same(wire.thud.kinds, ["thud"]) && same(wire.warn.kinds, ["thud", "pick"]) && wire.warn.gap >= 120 && same(wire.success.kinds, ["success"]));
  await ctx.close();
}

// 10/27 quick fixes (S1–S5).
{
  // S1: the pause icon stays put whatever the time says.
  await page.goto(`${BASE}sudoku.html?pack=killer-expert&p=1`);
  await page.waitForTimeout(1500);
  const xs = await page.evaluate(() => ["0:52", "1:11", "9:59", "10:00", "29:06", "29:13", "38:56"].map((t) => {
    document.getElementById("time").textContent = t;
    return Math.round(document.querySelector(".pause-ico").getBoundingClientRect().left * 10) / 10;
  }));
  check(`S1 pause icon never moves (${[...new Set(xs)].join(", ")})`, new Set(xs).size === 1);
  // S2: the three outline corners of the board round with it (Sudoku here; Star Battle and Nonogram below).
  const frame = () => page.evaluate(() => { const st = getComputedStyle(document.getElementById("board"), "::after"); return `${st.borderRadius} ${st.boxShadow}`; });
  const fs = await frame();
  check(`S2 Sudoku board has its rounded frame (${fs})`, fs.startsWith("7px") && fs.includes("0px 0px 0px 4px"));
  // S3: the hint card is no scroll box (its scroll layer drew a line through the Done button).
  const ov = await page.evaluate(() => getComputedStyle(document.getElementById("hint")).overflowY);
  check(`S3 hint card has no scroll layer (overflow ${ov})`, ov === "visible");
  // S4: every cage line sits 3px in from the cell's grid line, bottom and right included.
  const off = await page.evaluate(() => {
    const bad = [], lineIn = (i) => (i % 3 === 2 ? 3 : 1);
    for (const l of document.querySelectorAll("svg.extra line")) for (const [a, b] of [["y1", "y2"], ["x1", "x2"]]) {
      const v = Number(l.getAttribute(a));
      if (v !== Number(l.getAttribute(b))) continue; // only the coordinate the line runs along
      const i = Math.floor((v - 3) / 39), o = v - 3 - 39 * i;
      if (o !== 3 && o !== 39 - lineIn(i) - 3) bad.push(`${a}=${v}`);
    }
    return bad;
  });
  check(`S4 cage lines evenly inset (${off.length} off${off.length ? `: ${off.slice(0, 4).join(" ")}` : ""})`, off.length === 0);
  // S5: tap a cell, then empty space: nothing stays selected.
  await page.click('.cell[data-r="4"][data-c="4"]');
  const before = await page.evaluate(() => document.querySelectorAll('.cell[style*="var(--sel)"]').length);
  const info = await page.locator(".info").boundingBox();
  await page.mouse.click(info.x + info.width / 2, info.y + info.height / 2);
  await page.waitForTimeout(100);
  const after = await page.evaluate(() => document.querySelectorAll('.cell[style*="var(--sel)"], .cell[style*="var(--peer)"]').length);
  check(`S5 tap outside the board lets go (selected ${before} → ${after})`, before === 1 && after === 0);
  await page.goto(`${BASE}starbattle.html?pack=double&p=1`);
  await page.waitForTimeout(1200);
  const fb = await frame();
  check(`S2 Star Battle board has its rounded frame (${fb})`, fb.startsWith("7px") && fb.includes("0px 0px 0px 4px"));
  await page.goto(`${BASE}nonogram.html`);
  await page.waitForTimeout(1200);
  const nr = await page.evaluate(() => getComputedStyle(document.querySelector(".nc.kbr")).borderBottomRightRadius);
  check(`S2 Nonogram bottom-right corner rounded (${nr})`, nr === "10px");
}

// 10/27 medium batch (S7, S8, S9, S11, S12).
{
  await page.goto(`${BASE}sudoku.html?pack=killer-expert&p=1`);
  await page.waitForTimeout(1200);
  await page.evaluate(() => { localStorage.removeItem("solvebuddy.saved"); localStorage.setItem("solvebuddy.settings", JSON.stringify({ mistakes: true })); });
  await page.reload();
  await page.waitForTimeout(1500);
  const lit = () => page.evaluate(() => [...document.querySelectorAll(".cell")].filter((c) => /var\(--(peer|same|sel)\)/.test(c.getAttribute("style")))
    .map((c) => `${c.dataset.r},${c.dataset.c}`));
  // S7: tap the placed 2 at R4C4: its row, column and box light up (21 cells); off in settings = an empty cell's usual area.
  await page.click('.cell[data-r="3"][data-c="3"]');
  const on = await lit();
  const want = new Set(); for (let i = 0; i < 9; i++) { want.add(`3,${i}`); want.add(`${i},3`); want.add(`${3 + Math.floor(i / 3)},${3 + (i % 3)}`); }
  check(`S7 tap a placed 2: its row, column and box light up (${on.length} cells)`, on.length === want.size && on.every((k) => want.has(k)));
  // S8: pencil 2 into R4C1 (same row as the 2): it shows red; a 1 there doesn't.
  await page.click('.cell[data-r="3"][data-c="0"]');
  await page.click('.seg[data-mode="corner"]');
  for (const n of [1, 2]) await page.click(`#pad [data-n="${n}"]`);
  const marks = await page.evaluate(() => [...document.querySelectorAll('.cell[data-r="3"][data-c="0"] .cn')].map((e) => `${e.textContent}${getComputedStyle(e).color === "rgb(179, 38, 30)" ? "!" : ""}`));
  check(`S8 a pencil mark that clashes shows red (${marks.join(" ")})`, marks.join() === "1,2!");
  // S9: three picked cells in a column share one outline: the middle one has no top or bottom edge.
  await page.evaluate(() => { const d = (r) => document.querySelector(`.cell[data-r="${r}"][data-c="8"]`); const pt = (el) => { const b = el.getBoundingClientRect(); return { bubbles: true, clientX: b.x + 5, clientY: b.y + 5 }; };
    d(6).dispatchEvent(new PointerEvent("pointerdown", pt(d(6)))); for (const r of [7, 8]) document.dispatchEvent(new PointerEvent("pointermove", pt(d(r))));
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); });
  const ring = await page.evaluate(() => document.querySelector('.cell[data-r="7"][data-c="8"]').style.boxShadow);
  check(`S9 a group of picked cells has one outline (middle cell: ${ring})`, ring.includes("inset 2px 0") && ring.includes("inset -2px 0") && !/inset 0 -?2px/.test(ring));
  // S11: Killer zooms (the board sits in a zoom window); Classic doesn't.
  const kz = await page.evaluate(() => document.getElementById("zview").classList.contains("zoomable"));
  await page.goto(`${BASE}sudoku.html?pack=easy&p=1`);
  await page.waitForTimeout(1200);
  const cz = await page.evaluate(() => document.getElementById("zview").classList.contains("zoomable"));
  check(`S11 Killer zooms (${kz}), Classic doesn't (${cz})`, kz && !cz);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.settings"));
  // S12: Shikaku shows the size live in the middle while drawing, and no standing "Drag to draw" line.
  await page.goto(`${BASE}shikaku.html?pack=easy&p=1`);
  await page.waitForTimeout(1500);
  const tip0 = await page.evaluate(() => document.getElementById("tip").textContent);
  const bx = await page.locator("#board").boundingBox(), n = await page.evaluate(() => window.sbShik.puzzle().size), cs = bx.width / n;
  const free = await page.evaluate(() => { const P = window.sbShik.puzzle(), has = new Set(P.clues.map(([r, c]) => `${r},${c}`));
    for (let r = 0; r < P.size - 1; r++) for (let c = 0; c < P.size - 2; c++) { let ok = true; for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) if (has.has(`${r + a},${c + b}`)) ok = false; if (ok) return [r, c]; }
    return [0, 0]; });
  await page.mouse.move(bx.x + (free[1] + 0.5) * cs, bx.y + (free[0] + 0.5) * cs); await page.mouse.down();
  await page.mouse.move(bx.x + (free[1] + 2.5) * cs, bx.y + (free[0] + 1.5) * cs, { steps: 6 });
  const tag = await page.evaluate(() => { const t = document.querySelector(".sizetag"); return t && { n: t.textContent, left: t.style.left, top: t.style.top }; });
  await page.mouse.up();
  await page.waitForTimeout(150);
  const gone = await page.evaluate(() => !document.querySelector(".sizetag"));
  const mid = (v) => `${(v / n) * 100}%`;
  check(`S12 Shikaku size shows live in the middle (${JSON.stringify(tag)}), gone after; no standing tip ("${tip0}")`,
    tag?.n === "6" && tag.left === mid(free[1] + 1.5) && tag.top === mid(free[0] + 1) && gone && tip0 === "");
}

// 10/27 mockup batch (S10, S13, S17).
{
  // S10: corner marks have fixed keypad spots at the edges; 5 just under the 2; nothing at the centre; in a cage-sum
  // cell 1 2 3 slide right.
  await page.goto(`${BASE}sudoku.html?pack=killer-expert&p=1`);
  await page.waitForTimeout(1200);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(1500);
  await page.click('.seg[data-mode="corner"]');
  for (const [r, c] of [[0, 0], [1, 0]]) {
    await page.click(`.cell[data-r="${r}"][data-c="${c}"]`);
    for (const n of [9, 5, 1, 3]) await page.click(`#pad [data-n="${n}"]`); // typed out of order
  }
  const spots = await page.evaluate(() => [[0, 0], [1, 0]].map(([r, c]) => Object.fromEntries([...document.querySelectorAll(`.cell[data-r="${r}"][data-c="${c}"] .cn`)]
    .map((e) => [e.textContent, `${parseFloat(e.style.left)},${parseFloat(e.style.top)}`]))));
  const [sumCell, plainCell] = spots;
  check(`S10 keypad spots: plain ${JSON.stringify(plainCell)}, cage-sum ${JSON.stringify(sumCell)}`,
    plainCell[1] === "21.5,6" && plainCell[3] === "27.3,6" && plainCell[5] === "33.1,6" && plainCell[9] === "6,32.5" && sumCell[1] === "21.5,6" && sumCell[9] === "6,32.5" // smallest first: top right ×3, bottom left, bottom right (10/27)
    && !Object.values(plainCell).includes("19.5,19.5"));
  // S13: the number on the Hint button opens "Hints used".
  await page.click('.seg[data-mode="normal"]');
  await page.click("#hintBtn");
  await page.waitForTimeout(150);
  await page.click("#hintClose");
  await page.waitForTimeout(350);
  const badge = await page.evaluate(() => document.getElementById("hintsUsed").textContent);
  await page.click("#hintBtn"); await page.waitForTimeout(150);
  const underCard = await page.evaluate(() => getComputedStyle(document.getElementById("hintsUsed")).visibility);
  check(`S13 the number hides while the hint card is up (${underCard})`, underCard === "hidden");
  await page.click("#hintClose"); await page.waitForTimeout(350);
  await page.click("#hintsUsed");
  await page.waitForTimeout(300);
  const sheet = await page.evaluate(() => { const el = document.getElementById("hintsSheet"); return el && !el.hidden ? el.querySelector("[data-text]").textContent : ""; });
  check(`S13 Hint button shows "${badge}", tapping it opens "${sheet}"`, badge === "⅓" && sheet === "You've used ⅔ of a hint on this puzzle."); // the peek at the card above used another third
  // S17: Water Sort par beside the moves; greyed with "hint used" after a hint.
  await page.goto(`${BASE}watersort.html?pack=hard&p=6`);
  await page.waitForTimeout(1200);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(1500);
  const par0 = await page.evaluate(() => document.getElementById("par").textContent);
  await page.click("#hintBtn");
  await page.waitForTimeout(150);
  const par1 = await page.evaluate(() => `${document.getElementById("par").textContent}|${document.getElementById("par").className}`);
  check(`S17 Water Sort par: "${par0}", after a hint "${par1}"`, par0 === "Par 30" && par1 === "Par 30 · hint used|par off");
}

// S18 (10/27): an imported Water Sort's own look, in Settings › This puzzle: tube rows (7 · 7 for Colin's 14-tube
// Level 171) and a colour's shade; both show at once and are still there after reopening. Packs don't show it.
{
  const T = [["B","E","K","L"],["G","C","C","D"],["G","B","E","A"],["B","J","I","F"],["L","C","H","D"],["D","J","F","I"],["A","G","J","H"],["A","G","A","K"],["J","E","H","I"],["F","C","B","K"],["D","K","F","E"],["L","H","L","I"],[],[]];
  await page.goto(`${BASE}watersort.html?pack=easy&p=1`);
  await page.waitForTimeout(1000);
  await page.click("#settingsBtn"); await page.waitForTimeout(300);
  const packHidden = await page.evaluate(() => document.getElementById("lookGroup").hidden);
  await page.evaluate((T) => { localStorage.removeItem("solvebuddy.waterLook"); localStorage.setItem("solvebuddy.imports", JSON.stringify([{ id: "imp-171", game: "watersort", tubes: T, colors: 12, name: "Water Sort · 14 tubes", addedAt: Date.now(), source: "hand" }])); }, T);
  await page.goto(`${BASE}watersort.html?import=imp-171`);
  await page.waitForTimeout(2000);
  const rows0 = await page.evaluate(() => [...document.querySelectorAll(".tube-row")].map((r) => r.children.length).join(" · "));
  await page.click("#settingsBtn"); await page.waitForTimeout(300);
  const chips = await page.evaluate(() => [...document.querySelectorAll("#lookRows button")].map((b) => b.textContent).join(" | "));
  await page.click('#lookRows [data-rows="7"]');
  await page.evaluate(() => { const i = document.querySelector('[data-shade="H"]'); i.value = "#7e9a32"; i.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.reload();
  await page.waitForTimeout(2000);
  const after = await page.evaluate(() => ({ rows: [...document.querySelectorAll(".tube-row")].map((r) => r.children.length).join(" · "),
    olive: [...document.querySelectorAll(".u")].filter((u) => u.style.backgroundColor === "rgb(126, 154, 50)").length,
    fits: [...document.querySelectorAll(".tube")].every((t) => t.getBoundingClientRect().right <= document.querySelector(".phone").getBoundingClientRect().right) }));
  check(`S18 import look: rows ${rows0} → ${after.rows} (choices ${chips}), reshaded olive ${after.olive}/4, fits ${after.fits}; packs don't offer it (${packHidden})`,
    rows0 === "6 · 6 · 2" && after.rows === "7 · 7" && chips.includes("7 · 7") && after.olive === 4 && after.fits && packHidden);
  await page.evaluate(() => { localStorage.removeItem("solvebuddy.waterLook"); localStorage.removeItem("solvebuddy.imports"); });
}

// S14 (10/27, option A): the slim hint card never reaches the board, on the biggest boards; it takes the bar's place.
for (const u of ["starbattle.html?pack=double&p=3", "starbattle.html?pack=triple&p=1", "nonogram.html?pack=hard&p=1", "watersort.html?pack=hard&p=6", "shikaku.html?pack=hard&p=2"]) {
  await page.goto(`${BASE}${u}`);
  await page.waitForTimeout(1500);
  await page.click("#hintBtn"); await page.waitForTimeout(150);
  await page.click("#hintNext"); await page.waitForTimeout(450);
  const r = await page.evaluate(() => { const H = document.getElementById("hint").getBoundingClientRect(), B = document.getElementById("board").getBoundingClientRect();
    return { gap: Math.round(H.top - B.bottom), bar: getComputedStyle(document.querySelector(".dock")).visibility, next: document.getElementById("hintNext").getBoundingClientRect().top < H.top + 40 }; });
  check(`S14 ${u}: card clears the board by ${r.gap}px, bar ${r.bar}, Next in the top row ${r.next}`, r.gap >= 0 && r.bar === "hidden" && r.next);
  await page.click("#hintClose"); await page.waitForTimeout(300);
}

// Hint walkthroughs (Colin 11/5): a Killer cage hint goes step by step. Each step shows its own reasons and red boxes, the
// last step places the number, and the whole hint counts as one.
{
  await page.goto(`${BASE}sudoku.html?pack=killer-expert&p=2`);
  await page.waitForTimeout(1000);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(2200);
  const r = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const red = () => [...document.querySelectorAll(".cell")].filter((c) => c.style.boxShadow.includes("accent-dark")).length;
    const label = () => $("hintStep").textContent;
    for (let i = 0; i < 150; i++) { // play hints until a walkthrough has 3+ reasons in one step
      $("hintBtn").click(); await wait(30);
      for (let g = 0; g < 8 && !$("hint").hidden; g++) {
        if (document.querySelectorAll("#hintWays .wrow").length >= 3) {
          const rows = [...document.querySelectorAll("#hintWays .wrow")].map((e) => e.textContent), at = label(), blocks = red();
          for (let k = 0; k < 8 && $("hintNextLabel").textContent !== "Done"; k++) { $("hintNext").click(); await wait(40); }
          const last = { title: $("hintTitle").textContent, at: label(), blue: document.querySelectorAll(".cell .v.shown").length };
          $("hintNext").click(); await wait(500); // the card slides away first
          return { rows, at, blocks, last, closed: $("hint").hidden };
        }
        $("hintNext").click(); await wait(30);
      }
      await wait(260);
    }
    return null;
  });
  check(`Killer walkthrough: ${r?.at}, ${r?.rows.length} reasons, ${r?.blocks} red boxes; ends "${r?.last.title}" (${r?.last.at}), number shown (${r?.last.blue}), Done closes it (${r?.closed})`,
    !!r && /^Step \d of \d$/.test(r.at) && r.rows.length >= 3 && r.blocks > 0 && /^It's an? \d$/.test(r.last.title) && r.last.blue === 1 && r.closed);
}

// Groups (Colin 11/6): make a group, it's saved; a word shows its groups; search filters; a game can be played to the end.
{
  await page.goto(`${BASE}groups.html`);
  await page.waitForTimeout(800);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.groups"));
  await page.reload();
  await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id), c = (s) => document.querySelector(s).click(), wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const set = (el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
    const out = {};
    c("[data-new]");
    set($("gname"), "Kitchen drawer");
    ["Whisk", "Peeler", "Tongs", "Key"].forEach((w, i) => set(document.querySelector(`[data-w="${i}"]`), w));
    c("[data-save]");
    out.saved = JSON.parse(localStorage.getItem("solvebuddy.groups")).groups.length;
    c('[data-tab="words"]');
    out.trapTop = document.querySelector("#list .grow b").textContent;
    c('[data-word="Key"]');
    out.inGroups = document.querySelectorAll(".gmark").length;
    c('[data-tab="groups"]');
    c('[data-tog="s"]');
    set($("q"), "kitchen");
    out.found = document.querySelectorAll("#list .grow").length;
    c('[data-tab="create"]');
    c("[data-random]");
    out.tiles = document.querySelectorAll(".gt").length;
    return out;
  });
  check(`Groups: new group saved (${r.saved}), trap word first (${r.trapTop}) in ${r.inGroups} groups, search finds ${r.found}, a game deals ${r.tiles} words`,
    r.saved === 6 && r.trapTop === "Key" && r.inGroups === 3 && r.found === 1 && r.tiles === 16);
}

// Five Letters (Colin 11/6): a wrong word shakes and isn't used, a guess colours its row, the right word wins.
{
  await page.goto(`${BASE}fiveletters.html`);
  await page.waitForTimeout(1200);
  const r = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const type = async (w) => { for (const l of w) document.querySelector(`[data-k="${l}"]`).click(); document.querySelector('[data-k="enter"]').click(); };
    await type("zzzzz");
    const bad = $("say").textContent;
    for (let i = 0; i < 5; i++) document.querySelector('[data-k="del"]').click();
    await type("crane"); await wait(1200);
    const colored = document.querySelectorAll(".ft.r, .ft.n, .ft.m").length, key = document.querySelector('[data-k="c"]').className;
    const answer = JSON.parse(localStorage.getItem("solvebuddy.fiveletters")).saved.answer;
    await type(answer); await wait(2600);
    return { bad, colored, key, won: !!$("won") };
  });
  check(`Five Letters: "${r.bad}", a guess colours 5 tiles (${r.colored}) and its keys (${r.key}), the word wins (${r.won})`, /not in the word list/.test(r.bad) && r.colored === 5 && /\b[rnm]\b/.test(r.key) && r.won);
}

// Five Letters (Colin 12/2, option A of docs/design/fiveletters_settings_mockup.html): Hint / Next word / All words on top,
// the keyboard at the very bottom, the hint card above the keyboard; Hint gives a letter you don't have (ringed key),
// then where one goes; Rapid fire (the gear) colours a guess at once and takes the next one straight away.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}fiveletters.html`); await p.waitForTimeout(800);
  await p.evaluate(() => localStorage.setItem("solvebuddy.fiveletters", JSON.stringify({ saved: { n: 1, answer: "trail", guesses: ["crane", "brain"], cur: "", shown: [], given: [], done: false, started: Date.now() } })));
  await p.reload(); await p.waitForTimeout(1000);
  const box = (sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }, sel);
  const dock = await box("#dock"), grid = await box("#grid"), pad = await box("#pad");
  const scr = await box(".screen"), layout = dock.bottom < grid.top && pad.top > grid.bottom && pad.bottom >= scr.bottom - 30; // the keyboard ends the screen
  const ask = async () => { await p.click("#hintBtn"); await p.waitForTimeout(250); return p.evaluate(() => document.getElementById("hintTitle").textContent); };
  const h1 = await ask();
  const card = await box("#hint"), ring1 = await p.evaluate(() => document.querySelector('[data-k="t"]').classList.contains("spot"));
  await p.click("#hintNext"); await p.waitForTimeout(250);
  const h2 = await ask(); await p.click("#hintNext"); await p.waitForTimeout(250);
  const h3 = await ask(); await p.click("#hintNext"); await p.waitForTimeout(250);
  const rings = await p.evaluate(() => [...document.querySelectorAll(".k.spot")].map((k) => k.dataset.k).join(""));
  check(`Five Letters top bar: buttons above the board (${dock.bottom < grid.top}), keyboard at the bottom (${Math.round(pad.bottom)}), hint card above the keys (${Math.round(card.bottom)} ≤ ${Math.round(pad.top)})`,
    layout && card.bottom <= pad.top + 2);
  check(`Five Letters hint: "${h1}" (T ringed ${ring1}), "${h2}", then "${h3}"; ringed keys ${rings}`,
    h1 === "The word has a T" && ring1 && h2 === "The word has an L" && h3 === "Letter 1 is a T" && rings === "tl");
  await p.click("#setBtn"); await p.waitForTimeout(200);
  const off = await p.getAttribute("#rapidSw", "aria-checked");
  await p.click("#rapidSw"); await p.click("#setDone");
  const r = await p.evaluate(async () => {
    const press = (k) => document.querySelector(`[data-k="${k}"]`).click();
    for (const l of "plait") press(l); press("enter");
    const flips = document.querySelectorAll(".ft.flip").length, colored = document.querySelectorAll('.ft[data-r="2"].r, .ft[data-r="2"].n, .ft[data-r="2"].m').length;
    for (const l of "tr") press(l); // straight away
    const typed = document.querySelectorAll('.ft[data-r="3"].full').length;
    return { flips, colored, typed, rapid: JSON.parse(localStorage.getItem("solvebuddy.fiveletters")).rapid };
  });
  check(`Five Letters Rapid fire: off by default (${off}); on, a guess colours at once (${r.colored} tiles, ${r.flips} flipping) and the next row types straight away (${r.typed})`,
    off === "false" && r.rapid === true && r.colored === 5 && r.flips === 0 && r.typed === 2);
  await ctx.close();
}

// Streak pop-up (Colin 12/3, mockup https://claude.ai/artifact/NsU1paGUWNuftCuj83ETQv): last week had 3 (a 1-week
// streak). This week's 1st and 2nd solves show "1 of 3" / "2 of 3", the 3rd "Streak kept!" (2 weeks); the 4th shows
// nothing. The Solved card waits until it's closed: by a tap outside (1st, 3rd) or Keep going (2nd).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, streakPop: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const pk = JSON.parse(await (await fetch(`${BASE}../packs/starbattle8-easy-starter.json`)).text()).puzzles;
  await p.goto(`${BASE}home.html`); await p.waitForTimeout(400);
  await p.evaluate(() => { const DAY = 864e5; localStorage.clear(); localStorage.setItem("solvebuddy.solves", JSON.stringify([0, 1, 2].map((i) => ({ g: "sudoku", pack: "easy", p: i + 1, ms: 1, hints: 0, at: Date.now() - 7 * DAY - i * 1000 })))); });
  const tap = async (i) => { for (let t = 0; t < 2; t++) { await p.locator(".cell").nth(i).click(); await p.waitForTimeout(40); } };
  const seen = [];
  for (let k = 0; k < 4; k++) {
    await p.goto(`${BASE}starbattle.html?pack=easy&p=${k + 1}`); await p.waitForTimeout(1200);
    for (let r = 0; r < 8; r++) await tap(r * 8 + pk[k].solution[r]);
    await p.waitForTimeout(2200);
    const st = await p.evaluate(() => ({ t: document.querySelector("#streakPop h2")?.textContent ?? "none", won: !document.getElementById("won")?.hidden }));
    if (st.t !== "none") {
      await p.locator(".sp-card h2").click(); await p.waitForTimeout(200); // a tap on the card itself keeps it
      const kept = await p.evaluate(() => !!document.getElementById("streakPop"));
      if (k === 1) await p.click(".sp-card .won-next"); else await p.click(".sp-scrim", { position: { x: 40, y: 60 } }); // Keep going, or the dimmed screen outside the card
      await p.waitForTimeout(300);
      const after = await p.evaluate(() => !document.getElementById("streakPop") && !document.getElementById("won").hidden);
      seen.push(`${st.t}${st.won ? " (card too early)" : ""}${kept ? "" : " (closed by its own tap)"}${after ? " → Solved" : " → stuck"}`);
    } else seen.push(`none${st.won ? " → Solved" : " → no card"}`);
  }
  check(`Streak pop-up: ${seen.join(" · ")}`, seen.join("|") === "1 of 3 this week → Solved|2 of 3 this week → Solved|Streak kept! → Solved|none → Solved");
  await ctx.close();
}

// Star Battle route hints (Colin 11/6): a hint walks to the next star and shows pretend marks when it tries one. A long
// route asks first, and "Just show me the star" puts a right star on the board and closes the hint.
{
  await page.goto(`${BASE}starbattle.html?pack=expert&p=1`);
  await page.waitForTimeout(1000);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(2200);
  // The first star is a long route with a What if: walk it to see the pretend marks, close, then take the star.
  const r = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const open = async () => { $("hintBtn").click(); for (let w = 0; w < 80 && $("hint").hidden; w++) await wait(25); };
    await open();
    let tried = null;
    for (let g = 0; g < 30 && !tried; g++) {
      if ($("hintTitle").textContent === "Try a star here") tried = { step: $("hintStep").textContent, ghosts: document.querySelectorAll(".pretend").length };
      else { $("hintNext").click(); await wait(40); }
    }
    $("hintClose").click(); await wait(400);
    await open();
    const before = $("count").textContent, card = $("hintTitle").textContent, label = $("hintNextLabel").textContent;
    $("hintGive").click(); await wait(500);
    return { tried, asked: { card, label, before, after: $("count").textContent, closed: $("hint").hidden } };
  });
  check(`Star Battle route hint: pretend marks at ${r.tried?.step} (${r.tried?.ghosts}); long route "${r.asked?.card}" / "${r.asked?.label}", stars ${r.asked?.before} → ${r.asked?.after}, closed (${r.asked?.closed})`,
    /^Step \d+ of \d+$/.test(r.tried?.step ?? "") && r.tried.ghosts > 0 && r.asked?.card === "This star is a long way off" && r.asked.label === "Walk me through it" && r.asked.before !== r.asked.after && r.asked.closed);
}

// S15 Water Sort (10/27): Explain shows the pour as a numbered chain; tapping a step outlines its tubes; the card stays
// clear of the tubes.
{
  await page.goto(`${BASE}watersort.html?pack=hard&p=6`);
  await page.waitForTimeout(1000);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(2200);
  const r = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((res) => setTimeout(res, ms));
    for (let i = 0; i < 40; i++) {
      $("hintBtn").click(); await wait(80); $("hintNext").click(); await wait(60);
      if (document.querySelectorAll("#hintWays .way").length >= 3) break;
      $("hintNext").click(); await wait(1200); $("hintNext").click(); await wait(300);
    }
    const rings = () => [...document.querySelectorAll(".tube.ring, .tube.target")].map((t) => Number(t.dataset.i) + 1).join(",");
    const chips = [...document.querySelectorAll("#hintWays .way")].map((b) => b.textContent);
    const first = rings();
    document.querySelectorAll("#hintWays .way")[chips.length - 1].click(); await wait(80);
    const H = $("hint").getBoundingClientRect(), last = [...document.querySelectorAll(".tube-num")].at(-1).getBoundingClientRect();
    return { chips, first, last: rings(), clear: H.top >= last.bottom - 1 };
  });
  check(`S15 Water Sort chain ${r.chips.join(" | ")}: outlines ${r.first} → ${r.last}; card clear of the tubes ${r.clear}`,
    r.chips.length >= 3 && r.first !== r.last && r.clear);
}

// F1 iPad (10/27, pictures https://claude.ai/artifact/EM1URxLzDX5jmYEExmw5h4): with the app's tablet flag, Sudoku and
// Star Battle sideways put the board on the left (grown to fill it) and the controls on the right; upright the board
// fills the width with one row of 9 keys; other pages show the phone layout scaled up. Without the flag (every check
// above) nothing changes.
{
  const ctx = await browser.newContext({ viewport: { width: 1194, height: 834 } });
  await ctx.addInitScript(() => { window.SOLVEBUDDY_APP = { tablet: true, splash: false }; });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const side = async (u) => { await p.goto(`${BASE}${u}`); await p.waitForTimeout(2200);
    return p.evaluate(() => { const B = document.getElementById("board").getBoundingClientRect(), D = document.querySelector(".dock").getBoundingClientRect();
      return { bw: Math.round(B.width), boardRight: B.right, dockLeft: D.left, land: document.documentElement.classList.contains("land") }; }); };
  const su = await side("sudoku.html?pack=easy&p=1"), sb = await side("starbattle.html?pack=double&p=1"), sh = await side("shikaku.html?pack=hard&p=1"), nn = await side("nonogram.html?pack=medium&p=1");
  // Water Sort (11/1, https://claude.ai/artifact/SNCdVxb1uVkxeTvCGmZh5H): tubes zoomed to fit; mid-pour the stream
  // falls inside the tube it pours into, and the tilted tube stays on screen.
  await p.goto(`${BASE}watersort.html?pack=easy&p=1`); await p.waitForTimeout(2200);
  const wsTube = await p.evaluate(() => Math.round(document.querySelector(".tube").getBoundingClientRect().width));
  const wsDockOk = await p.evaluate(() => document.getElementById("board").getBoundingClientRect().right < document.querySelector(".dock").getBoundingClientRect().left);
  await p.click('.tube[data-i="0"]'); await p.waitForTimeout(300); await p.click('.tube[data-i="4"]'); await p.waitForTimeout(450);
  const pourAt = await p.evaluate(() => { const S = document.querySelector(".stream")?.getBoundingClientRect(), T = document.querySelector('.tube[data-i="4"]').getBoundingClientRect(),
    F = document.querySelector('.tube[data-i="0"]').getBoundingClientRect(), x = S ? S.left + S.width / 2 : -1;
    return { inside: x > T.left && x < T.right, onScreen: F.top >= 0 }; });
  await p.waitForTimeout(1500);
  const poured = await p.evaluate(() => document.querySelector('.tube[data-i="4"]').getAttribute("aria-label"));
  check(`F1 iPad Water Sort sideways: tubes ${wsTube}px wide (phone 48), left of the bar (${wsDockOk}); a pour's stream falls in its tube (${pourAt.inside}), tube on screen (${pourAt.onScreen}), "${poured}"`,
    wsTube > 80 && wsDockOk && pourAt.inside && pourAt.onScreen && poured === "Tube 5: yellow, yellow");
  // Block Drop (11/1, https://claude.ai/artifact/5y153h8NjCpHgtfSMda6s3): the well as tall as the screen, title and
  // panels to its right, all of it on screen.
  const well = async () => { await p.goto(`${BASE}blocks.html`); await p.waitForTimeout(1500);
    return p.evaluate(() => { const Wl = document.getElementById("well").getBoundingClientRect(), Hd = document.querySelector("header").getBoundingClientRect(),
      Sd = document.querySelector(".side").getBoundingClientRect();
      return { w: Math.round(Wl.width), bottom: Wl.bottom, headRight: Hd.left > Wl.right, sideRight: Sd.left > Wl.right, onScreen: Wl.bottom <= innerHeight && Sd.bottom <= innerHeight }; }); };
  const bd = await well();
  check(`F1 iPad Block Drop sideways: well ${bd.w}px wide (phone 276), title (${bd.headRight}) and panels (${bd.sideRight}) to its right, on screen (${bd.onScreen})`,
    bd.w > 350 && bd.headRight && bd.sideRight && bd.onScreen);
  check(`F1 iPad sideways: Sudoku board ${su.bw}px left of the bar (${su.boardRight < su.dockLeft}), Star Battle ${sb.bw}px (${sb.boardRight < sb.dockLeft}), Shikaku ${sh.bw}px (${sh.boardRight < sh.dockLeft}; 11/1), Nonogram ${nn.bw}px (${nn.boardRight < nn.dockLeft}; 11/1)`,
    su.land && su.bw > 600 && su.boardRight < su.dockLeft && sb.bw > 600 && sb.boardRight < sb.dockLeft && sh.bw > 600 && sh.boardRight < sh.dockLeft && nn.bw > 600 && nn.boardRight < nn.dockLeft);
  // Five Letters on iPad (Colin 11/6): the whole grid fits on screen, beside the keyboard.
  await p.goto(`${BASE}fiveletters.html`); await p.waitForTimeout(1500);
  const fl = await p.evaluate(() => { const G = document.getElementById("grid").getBoundingClientRect(), K = document.getElementById("pad").getBoundingClientRect(); return { fits: G.bottom <= innerHeight && G.top >= 0, beside: G.right <= K.left, tall: Math.round(G.height) }; });
  check(`Five Letters on iPad sideways: grid ${fl.tall}px tall, on screen (${fl.fits}), beside the keyboard (${fl.beside})`, fl.fits && fl.beside && fl.tall > 500);
  // Sudoku numbers on iPad (Colin 11/5): the whole board scales together, so numbers keep their share of the square
  // and pencil marks stay well under them. Tapping the far corner still lands on that cell. Checked sideways and upright.
  const sudokuSizes = () => p.evaluate(() => {
    const cell = document.querySelector('.cell[data-r="8"][data-c="8"]').getBoundingClientRect(), v = document.querySelector(".cell .v").getBoundingClientRect();
    const hit = document.elementFromPoint(cell.left + cell.width / 2, cell.top + cell.height / 2)?.closest(".cell");
    const B = document.getElementById("board").getBoundingClientRect();
    return { cw: cell.width, share: v.height / cell.height, zoom: getComputedStyle(document.getElementById("zview")).zoom,
      hit: hit?.dataset.r === "8" && hit?.dataset.c === "8", onScreen: B.right <= innerWidth && B.bottom <= innerHeight, B: [B.left, innerWidth - B.right] }; });
  await p.goto(`${BASE}sudoku.html?pack=killer-expert&p=1`); await p.waitForTimeout(2200);
  const sz = await sudokuSizes();
  check(`Sudoku iPad sideways: square ${Math.round(sz.cw)}px, numbers fill ${Math.round(sz.share * 100)}% of it, no CSS zoom (${sz.zoom}), far corner tappable (${sz.hit}), on screen (${sz.onScreen})`,
    sz.cw > 65 && sz.share > 0.55 && sz.zoom === "1" && sz.hit && sz.onScreen);
  // Nonogram clue bar on iPad (Colin 11/6): in the empty space, never over the board, bigger numbers; sideways and upright.
  const nonoBar = async () => { await p.goto(`${BASE}nonogram.html?pack=hard&p=2`); await p.waitForTimeout(2200);
    const c = await p.locator('.cc[data-c="4"]').first().boundingBox(); await p.mouse.click(c.x + c.width / 2, c.y + c.height - 6); await p.waitForTimeout(600);
    return p.evaluate(() => { const B = document.getElementById("board").getBoundingClientRect(), C = document.getElementById("cbar").getBoundingClientRect(), D = document.querySelector(".dock").getBoundingClientRect(), N = document.querySelector("#cbarNums .nb").getBoundingClientRect();
      const clear = C.left >= B.right - 1 || C.top >= B.bottom - 1;
      return { clear, dock: C.bottom <= D.top + 1, on: C.right <= innerWidth && C.left >= 0, h: Math.round(N.height), fig: getComputedStyle(document.getElementById("cbar")).opacity }; }); };
  const nb = await nonoBar();
  check(`Nonogram clue bar on iPad sideways: clear of the board (${nb.clear}) and the bar (${nb.dock}), numbers ${nb.h}px tall`, nb.clear && nb.dock && nb.on && nb.h >= 76 && nb.fig === "1");
  await p.setViewportSize({ width: 834, height: 1194 });
  await p.goto(`${BASE}sudoku.html?pack=killer-expert&p=1`); await p.waitForTimeout(2200);
  const szUp = await sudokuSizes();
  const nbUp = await nonoBar();
  check(`Nonogram clue bar on iPad upright: clear of the board (${nbUp.clear}) and the bar (${nbUp.dock}), numbers ${nbUp.h}px tall`, nbUp.clear && nbUp.dock && nbUp.on && nbUp.h >= 76 && nbUp.fig === "1");
  await p.goto(`${BASE}sudoku.html?pack=killer-expert&p=1`); await p.waitForTimeout(800);
  check(`Sudoku iPad upright: square ${Math.round(szUp.cw)}px, numbers fill ${Math.round(szUp.share * 100)}%, far corner tappable (${szUp.hit}), centred (${szUp.B.map(Math.round).join(" / ")}), on screen (${szUp.onScreen})`,
    szUp.cw > 65 && szUp.share > 0.55 && szUp.hit && szUp.onScreen && Math.abs(szUp.B[0] - szUp.B[1]) < 4);
  await p.goto(`${BASE}sudoku.html?pack=easy&p=1`); await p.waitForTimeout(2200);
  const up = await p.evaluate(() => ({ bw: Math.round(document.getElementById("board").getBoundingClientRect().width),
    keysInRow: new Set([...document.querySelectorAll("#pad .key")].map((k) => k.offsetTop)).size, port: document.documentElement.classList.contains("port") }));
  await p.goto(`${BASE}shikaku.html?pack=hard&p=1`); await p.waitForTimeout(1500);
  const shUp = await p.evaluate(() => Math.round(document.getElementById("board").getBoundingClientRect().width));
  await p.goto(`${BASE}nonogram.html?pack=medium&p=1`); await p.waitForTimeout(1500);
  const nnUp = await p.evaluate(() => Math.round(document.getElementById("board").getBoundingClientRect().width));
  await p.goto(`${BASE}watersort.html?pack=medium&p=1`); await p.waitForTimeout(1500);
  const wsUp = await p.evaluate(() => Math.round(document.querySelector(".tube").getBoundingClientRect().width));
  const bdUp = await well();
  // Stats on iPad (Colin 11/1): the whole width, cards two across.
  await p.goto(`${BASE}stats.html`); await p.waitForTimeout(800);
  const stUp = await p.evaluate(() => { const c = [...document.querySelectorAll(".st-wrap > .st")].map((x) => x.getBoundingClientRect());
    return { w: Math.round(document.getElementById("stats").getBoundingClientRect().width), pairs: c.filter((r, i) => c.some((q, j) => j !== i && Math.abs(q.top - r.top) < 2)).length }; });
  // Library, Packs and Import (Colin 11/2): the whole width too, not the phone layout scaled up.
  const perRow = (sel) => p.evaluate((s) => { const t = [...document.querySelectorAll(s)].map((e) => Math.round(e.getBoundingClientRect().top)); return t.filter((v) => v === t[0]).length; }, sel);
  await p.goto(`${BASE}home.html`); await p.waitForTimeout(1200);
  const lib = await perRow(".tiles .tile");
  await p.goto(`${BASE}home.html?g=sudoku&set=0`); await p.waitForTimeout(2500);
  const nums = await perRow(".gp-tiles .ptile");
  await p.goto(`${BASE}packs.html`); await p.waitForTimeout(1200);
  const pks = await perRow(".btiles .btile");
  await p.goto(`${BASE}import.html`); await p.waitForTimeout(1500);
  const imp = await p.evaluate(() => ({ zoom: Number(getComputedStyle(document.querySelector(".phone")).zoom), w: Math.round(document.querySelector(".page").getBoundingClientRect().width),
    btn: Math.round(document.querySelector(".c-new")?.getBoundingClientRect().width ?? 0) }));
    check(`F1 iPad upright: Sudoku board ${up.bw}px, keys in ${up.keysInRow} row; Shikaku board ${shUp}px; Nonogram ${nnUp}px; Water Sort tubes ${wsUp}px; Block Drop well ${bdUp.w}px, panels beside it (${bdUp.sideRight}), on screen (${bdUp.onScreen}); Stats ${stUp.w}px wide, ${stUp.pairs} cards side by side; Library ${lib} tiles a row, a pack ${nums} numbers a row, Packs ${pks} cards a row, Import ${imp.w}px wide (zoom ${imp.zoom}), New import ${imp.btn}px`,
    up.port && up.bw > 650 && up.keysInRow === 1 && shUp > 650 && nnUp > 650 && wsUp > 80 && bdUp.w > 450 && bdUp.sideRight && bdUp.onScreen && stUp.w > 700 && stUp.pairs >= 2 && lib === 3 && nums === 10 && pks === 3 && imp.w > 700 && imp.zoom === 1 && imp.btn > 0 && imp.btn <= 360);
  await ctx.close();
}

// iPad tab pages (Colin 11/1 screenshots): Apple's tab bar sits at the TOP on iPad (ends ~64 down), so the face and
// title on Library, Packs, Stats and Import start below it, both ways up. A game page (no tab bar) keeps its old top.
{
  const tops = {};
  for (const [w, h] of [[1194, 834], [834, 1194]]) {
    for (const tabbar of ["72px", "0px"]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      await ctx.addInitScript((tb) => { window.SOLVEBUDDY_APP = { tablet: true, splash: false };
        const set = () => { const r = document.documentElement; if (!r) return false; r.style.setProperty("--tabbar", tb); r.style.setProperty("--safetop", "24px"); return true; };
        if (!set()) { const o = new MutationObserver(() => { if (set()) o.disconnect(); }); o.observe(document, { childList: true }); } }, tabbar);
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
      for (const pg of tabbar === "0px" ? ["stats"] : ["home", "packs", "stats", "import"]) {
        await p.goto(`${BASE}${pg}.html`); await p.waitForTimeout(1200);
        tops[`${pg}${tabbar === "0px" ? "-notabs" : ""}@${w}`] = await p.evaluate(() => Math.round(document.querySelector(".brandbar").getBoundingClientRect().top));
      }
      await ctx.close();
    }
  }
  const tabbed = Object.entries(tops).filter(([k]) => !k.includes("notabs")), plain = Object.entries(tops).filter(([k]) => k.includes("notabs"));
  check(`iPad tab pages start below the top tab bar: ${Object.entries(tops).map(([k, v]) => `${k} ${v}`).join(", ")}`,
    tabbed.length === 8 && tabbed.every(([, v]) => v >= 70 && v <= 100) && plain.every(([, v]) => v < 60));
}

// Star Battle (Colin 10/27 phone test): a hint's ×s are red while its card is up, the usual grey once it's done.
{
  await page.goto(`${BASE}starbattle.html?pack=easy&p=7`);
  await page.waitForTimeout(1000);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.saved"));
  await page.reload();
  await page.waitForTimeout(2000);
  const r = await page.evaluate(async () => {
    const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((res) => setTimeout(res, ms));
    for (let i = 0; i < 30; i++) {
      $("hintBtn").click(); for (let w = 0; w < 40 && $("hint").hidden; w++) await wait(25);
      let during = 0;
      for (let g = 0; g < 12 && !$("hint").hidden; g++) { $("hintNext").click(); await wait(40); during = Math.max(during, document.querySelectorAll(".xm.hinted").length); }
      await wait(350);
      if (during) return { during, after: document.querySelectorAll(".xm.hinted").length };
    }
    return null;
  });
  check(`hint ×s red while the card is up (${r?.during}), grey after Done (${r?.after})`, r && r.during > 0 && r.after === 0);
}

// Pack pictures (Colin 10/27, option C): every pack row on every game shows its first puzzle as it starts, with a size
// sticker; never your progress (the same before and after solving one).
{
  const rows = {};
  for (const g of ["starbattle", "sudoku", "shikaku", "nonogram"]) {
    await page.goto(`${BASE}home.html`);
    await page.waitForTimeout(900);
    await page.click(`[data-game="${g}"]`);
    await page.waitForTimeout(600);
    rows[g] = await page.evaluate(() => [...document.querySelectorAll(".c-row")].map((r) => r.querySelector(".pthumb > :first-child") ? r.querySelector(".psize")?.textContent ?? "?" : "none"));
  }
  const all = Object.values(rows).flat();
  check(`pack pictures with size stickers: ${Object.entries(rows).map(([g, r]) => `${g} ${r.join(",")}`).join(" · ")}`,
    all.length >= 12 && all.every((t) => /^\d+×\d+$/.test(t)));
}

// Stats (Colin 11/1, the "mix"): this week's rings + weekly streak, a filter that changes everything below, the podium,
// speed rows with a star for your best, hints card (how far you go, tricks), and tips; an empty phone still lists every game.
{
  await page.goto(`${BASE}stats.html`);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.solves"));
  await page.reload();
  await page.waitForTimeout(500);
  const empty = await page.evaluate(() => ({ games: document.getElementById("games").innerText, streak: document.getElementById("streakTxt").innerText, errs: document.querySelectorAll(".st").length }));
  await page.evaluate(() => {
    const DAY = 864e5, d = new Date(); d.setHours(12, 0, 0, 0); const mon = d.getTime() - ((d.getDay() + 6) % 7) * DAY;
    const e = (g, pack, ms, hints, at, hd) => ({ g, pack, p: 1, ms, hints, at, ...(hd ? { hd } : {}) });
    const log = [];
    for (let w = 1; w <= 4; w++) for (let i = 0; i < 3; i++) log.push(e("sudoku", "easy", 200000 + i * 30000, 0, mon - w * 7 * DAY + i * DAY));
    log.push(e("starbattle", "easy", 150000, 1, mon - 9 * DAY, { steps: [3, 1, 0], tricks: { "Star rules out": 2, "Check this": 1 } }));
    log.push(e("starbattle", "easy", 120000, 0, mon - 16 * DAY));
    log.push(e("nonogram", "easy", 60000, 0, Math.min(mon + 3600e3, Date.now() - 60e3)));
    localStorage.setItem("solvebuddy.solves", JSON.stringify(log));
  });
  await page.reload();
  await page.waitForTimeout(500);
  const all = await page.evaluate(() => ({
    streak: document.getElementById("streakTxt").innerText.replace(/\s+/g, " "),
    week: document.querySelectorAll(".hd-day").length,
    pod: [...document.querySelectorAll(".pod > b")].map((b) => b.textContent),
    stars: document.querySelectorAll(".speed svg path[stroke='#fff']").length,
    hints: document.querySelector(".hints").innerText,
    tips: document.getElementById("tips").innerText,
  }));
  await page.click('.st-chip[data-f="sudoku"]');
  await page.waitForTimeout(1300); // the total counts to its new value (12/30)
  const one = await page.evaluate(() => ({ on: document.querySelector(".st-chip.on").dataset.f, games: document.getElementById("games").innerText, big: document.querySelector(".play .st-big").textContent }));
  check(`Stats empty: every game listed (${["Sudoku", "Star Battle", "Water Sort", "Nonogram", "Shikaku"].every((g) => empty.games.includes(g))}), "${empty.streak.split("\n")[0]}"`,
    ["Sudoku", "Star Battle", "Water Sort", "Nonogram", "Shikaku"].every((g) => empty.games.includes(g)) && /No streak/.test(empty.streak));
  check(`Stats: "${all.streak}", 7 day rings (${all.week}), podium ${all.pod.join(" / ")}, ${all.stars} best stars; hints card has steps and the trick, not "Check this"; tips: ${all.tips.split("\n")[0]}`,
    /4-week streak/.test(all.streak) && all.week === 7 && all.pod[1] === "Sudoku" && all.stars >= 2
    && /Nudge 67%/.test(all.hints) && /Explain 33%/.test(all.hints) && /Star rules out/.test(all.hints) && !/Check this/.test(all.hints) && all.tips.length > 10);
  check(`Stats filter: Sudoku chip on (${one.on}), ${one.big} solves, pack-by-pack table ("${one.games.split("\n").slice(4, 6).join(" ")}")`,
    one.on === "sudoku" && one.big === "12" && /Not tried yet/.test(one.games) && !/Star Battle/.test(one.games));
  // Detail screens (Colin 11/1, https://claude.ai/artifact/34Nyu3RKJkLN5ZdvCsLJ76): every card opens its own screen,
  // the filter carries over (Sudoku chip is on now), "‹ Stats" comes back to the same spot.
  const opened = [];
  for (const k of ["week", "play", "heat", "clock", "podium", "speed", "good", "hints", "tips"]) {
    await page.evaluate((k) => { const c = document.querySelector(`[data-open="${k}"]`); c.scrollIntoView(); window.__y = scrollY; c.click(); }, k);
    await page.waitForTimeout(k === "good" ? 600 : 150);
    const d = await page.evaluate(() => ({ title: document.querySelector(".sd-top h2")?.textContent ?? "", sub: document.querySelector(".sd-top p")?.textContent ?? "",
      cards: document.querySelectorAll(".sd .st").length }));
    await page.click("#sdBack"); await page.waitForTimeout(150);
    const backOk = await page.evaluate(() => !!document.getElementById("week") && Math.abs(scrollY - window.__y) < 4);
    opened.push({ k, ...d, backOk });
  }
  const bad = opened.filter((o) => !o.title || !o.cards || !o.backOk || (o.k !== "week" && !/Sudoku/.test(o.sub)));
  check(`Stats detail screens: ${opened.map((o) => `${o.title} (${o.cards})`).join(", ")}; filter carries over, back lands on the same spot${bad.length ? ` — BAD: ${bad.map((o) => o.k).join(",")}` : ""}`,
    opened.length === 9 && !bad.length);
  // Hints → a puzzle with hint history → its screen → "‹ Hints" goes back to the hints screen.
  await page.evaluate(() => { const l = JSON.parse(localStorage.getItem("solvebuddy.solves")); const e = l.find((x) => x.g === "sudoku");
    e.hints = 1; e.hd = { steps: [1, 1, 1], tricks: { Pointing: 1 }, log: [{ t: 1000, k: "Pointing", n: 3 }] }; localStorage.setItem("solvebuddy.solves", JSON.stringify(l)); });
  await page.evaluate(() => document.querySelector('[data-open="hints"]').click()); await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector("[data-solve]").click()); await page.waitForTimeout(150);
  const hOne = await page.evaluate(() => ({ title: document.querySelector(".sd-top h2")?.textContent, back: document.getElementById("sdBack")?.textContent.trim(), on: document.querySelectorAll(".sd-steps i.on").length }));
  await page.click("#sdBack"); await page.waitForTimeout(150);
  const after = await page.evaluate(() => document.querySelector(".sd-top h2")?.textContent);
  await page.click("#sdBack"); await page.waitForTimeout(150);
  check(`Stats hint list: a puzzle opens "${hOne.title}" (${hOne.on} steps lit), "‹ ${hOne.back}" goes back to "${after}"`, /^Sudoku/.test(hOne.title ?? "") && hOne.on === 3 && hOne.back === "Hints" && after === "How you use hints");
  // "When you play" → tap a weekday: that day's puzzles appear, grouped by date; tap again closes it.
  await page.evaluate(() => document.querySelector('[data-open="clock"]').click()); await page.waitForTimeout(150);
  const wdi = await page.evaluate(() => [...document.querySelectorAll("[data-wd]")].find((b) => !b.disabled)?.dataset.wd);
  await page.click(`[data-wd="${wdi}"]`); await page.waitForTimeout(150);
  const wdOpen = await page.evaluate(() => ({ dates: document.querySelectorAll(".sd-date").length, items: document.querySelectorAll(".sd-day > span").length }));
  await page.click(`[data-wd="${wdi}"]`); await page.waitForTimeout(150);
  const wdShut = await page.evaluate(() => document.querySelectorAll(".sd-day").length);
  await page.click("#sdBack"); await page.waitForTimeout(150);
  check(`Stats "When you play": tapping a weekday lists its puzzles (${wdOpen.items} on ${wdOpen.dates} dates), tapping again closes it (${wdShut === 0})`, wdOpen.dates >= 1 && wdOpen.items >= 1 && wdShut === 0);
  await page.evaluate(() => localStorage.removeItem("solvebuddy.solves"));
}

// iCloud sync (Colin 11/1, web/sync.js): two pretend devices (separate storage) and a pretend iCloud the app would
// keep. The phone goes first, then the iPad merges, then the phone hears about it while its Stats page is open.
{
  const cloud = {};
  const device = async (seed) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p0 = await ctx.newPage();
    await p0.goto(`${BASE}stats.html`); // a plain browser page: no sync here, just seeding this device's storage
    await p0.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, seed);
    await p0.close();
    return ctx;
  };
  const open = async (ctx) => {
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
    await p.addInitScript((c) => { window.SOLVEBUDDY_APP = { haptics: true }; window.SB_CLOUD = c; window.__out = [];
      window.ReactNativeWebView = { postMessage: (m) => window.__out.push(m) }; }, { ...cloud });
    await p.goto(`${BASE}stats.html`);
    await p.waitForTimeout(800);
    return p;
  };
  // What the page sent to "iCloud": stored, and returned as the app would hand it to the other device.
  const upload = async (p) => {
    const sent = (await p.evaluate(() => window.__out.splice(0))).map((m) => JSON.parse(m)).filter((m) => m.type === "cloud");
    for (const m of sent) cloud[m.key] = m.value;
    return Object.fromEntries(sent.map((m) => [m.key, m.value]));
  };
  const now = Date.now(), e = (g, at) => ({ g, pack: "easy", p: 1, ms: 90000, hints: 0, at });
  const phone = await device({ "solvebuddy.solves": [e("sudoku", now - 3e6), e("sudoku", now - 2e6)], "solvebuddy.settings": { timer: false } });
  const ipad = await device({ "solvebuddy.solves": [e("shikaku", now - 1e6)], "solvebuddy.blocks": { best: 500, bestLines: 4, played: 2, saved: { s: 1 } } });
  const ph = await open(phone);
  const up1 = await upload(ph);
  const ip = await open(ipad);
  const up2 = await upload(ip);
  const ipadSolves = await ip.evaluate(() => JSON.parse(localStorage.getItem("solvebuddy.solves")).length);
  const ipadSettings = await ip.evaluate(() => localStorage.getItem("solvebuddy.settings"));
  const cloudBlocks = JSON.parse(JSON.parse(cloud["solvebuddy.blocks"] ?? "{}").v ?? "{}");
  const before = await ph.evaluate(() => document.querySelector(".play .st-big")?.textContent);
  await ph.evaluate((c) => window.sbCloud(c), up2); // the app passes the iPad's changes to the open phone page
  await ph.waitForTimeout(1400); // the total counts up (12/30)
  const after = await ph.evaluate(() => ({ big: document.querySelector(".play .st-big")?.textContent,
    n: JSON.parse(localStorage.getItem("solvebuddy.solves")).length, best: JSON.parse(localStorage.getItem("solvebuddy.blocks") || "{}").best,
    line: document.getElementById("syncLine")?.textContent ?? "" }));
  // A new solve on the phone goes straight out.
  await ph.evaluate(() => localStorage.setItem("solvebuddy.solves", JSON.stringify([...JSON.parse(localStorage.getItem("solvebuddy.solves")), { g: "nonogram", pack: "easy", p: 2, ms: 1, hints: 0, at: Date.now() }])));
  await ph.waitForTimeout(500);
  const up3 = await upload(ph);
  check(`iCloud sync: phone sent ${Object.keys(up1).length} things; iPad merged to ${ipadSolves} solves + phone's settings (${!!ipadSettings}); Block Drop best ${cloudBlocks.best} in iCloud without the half-done game (${!("saved" in cloudBlocks)})`,
    "solvebuddy.solves" in up1 && ipadSolves === 3 && ipadSettings === '{"timer":false}' && cloudBlocks.best === 500 && !("saved" in cloudBlocks));
  check(`iCloud sync: Stats line "${after.line}"`, /iCloud sync on/.test(after.line) && /from your other device just now/.test(after.line));
  check(`iCloud sync: the open phone Stats page redraws from ${before} to ${after.big} solves (${after.n} kept), Block Drop best ${after.best}; a new solve is sent (${JSON.parse(JSON.parse(up3["solvebuddy.solves"] ?? '{"v":"[]"}').v).length} in iCloud)`,
    before === "2" && after.big === "3" && after.n === 3 && after.best === 500 && JSON.parse(JSON.parse(up3["solvebuddy.solves"] ?? '{"v":"[]"}').v).length === 4);
  // A plain browser (no app) never syncs: no SB_CLOUD, nothing sent, sbCloud not defined.
  const plain = await (await device({})).newPage();
  await plain.goto(`${BASE}stats.html`);
  check(`iCloud sync: off in a plain browser (${await plain.evaluate(() => typeof window.sbCloud)})`, (await plain.evaluate(() => typeof window.sbCloud)) === "undefined");
  await Promise.all([phone.close(), ipad.close(), plain.context().close()]);
}

// "See your hints" in the app (Colin 11/1: tapping it did nothing; a game page can't switch tabs): the game closes, and
// the tab page it lands on sees the note and switches to Stats. Only a fresh note, and never in a plain browser.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { window.SOLVEBUDDY_APP = { haptics: true }; window.__out = []; window.ReactNativeWebView = { postMessage: (m) => window.__out.push(JSON.parse(m)) }; });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}sudoku.html?pack=easy&p=1`); await p.waitForTimeout(800);
  const game = await p.evaluate(async () => { const { openSolve } = await import("./bridge.js"); window.__out = []; openSolve(123); return window.__out.map((m) => m.type); });
  const res = {};
  for (const pg of ["home", "packs", "import"]) {
    await p.goto(`${BASE}${pg}.html`); await p.waitForTimeout(700);
    res[pg] = await p.evaluate(() => { window.__out = []; window.sbRefresh(); return window.__out.some((m) => m.type === "tab" && m.name === "Stats"); });
  }
  await p.evaluate(() => localStorage.setItem("solvebuddy.openSolve", JSON.stringify({ at: 1, when: Date.now() - 120000 })));
  const stale = await p.evaluate(() => { window.__out = []; window.sbRefresh(); return window.__out.some((m) => m.type === "tab"); });
  check(`"See your hints" in the app: the game closes (${game.join(",")}); Library/Packs/Import then switch to Stats (${Object.values(res).join(",")}); an old note doesn't (${!stale})`,
    game.includes("close") && !game.includes("tab") && Object.values(res).every(Boolean) && !stale);
  // 11/2: Library never saw the note (each page's storage catches up late), so the solve also rides with the close.
  const ride = await p.evaluate(() => { localStorage.removeItem("solvebuddy.openSolve"); window.__out = []; window.sbRefresh({ g: "sudoku", pack: "easy", p: 1, openSolve: 456 });
    return window.__out.some((m) => m.type === "tab" && m.name === "Stats"); });
  check(`"See your hints": the close carries the solve, and Library switches to Stats from it alone (${ride})`, ride);
  // Streak tap in the app (Colin 12/2): Library asks for the Stats tab, and Stats (its sbRefresh) opens "Your streak".
  await p.evaluate(() => localStorage.setItem("solvebuddy.solves", JSON.stringify([0, 1, 2].map((i) => ({ g: "sudoku", pack: "easy", p: i + 1, ms: 1, hints: 0, at: Date.now() - 7 * 864e5 - i * 1000 })))));
  await p.goto(`${BASE}home.html`); await p.waitForTimeout(700);
  const asked = await p.evaluate(() => { window.__out = []; document.getElementById("streak").click(); return window.__out.some((m) => m.type === "tab" && m.name === "Stats"); });
  await p.goto(`${BASE}stats.html`); await p.waitForTimeout(700);
  const opened = await p.evaluate(() => { window.sbRefresh(); return document.querySelector(".sd-top h2")?.textContent; });
  check(`Streak tap in the app: Library switches to Stats (${asked}), which opens "${opened}"`, asked && opened === "Your streak");
  await ctx.close();
}

// A finished puzzle opened from the Library (Colin 11/2): if you used hints on it, the pill opens them too.
// Sudoku's "grey out a number once all 9 are placed" (on by default; off in Game settings).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}sudoku.html?pack=easy&p=1`); await p.waitForTimeout(300);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("solvebuddy.solves", JSON.stringify([
    { g: "sudoku", pack: "easy", p: 1, ms: 226000, hints: 0, at: 1000 },
    { g: "sudoku", pack: "easy", p: 1, ms: 300000, hints: 5, at: 2000, hd: { steps: [5, 0, 0], tricks: {}, log: [1, 2, 3, 4, 5].map((t) => ({ t, k: "", n: 1 })) } },
    { g: "sudoku", pack: "easy", p: 2, ms: 100000, hints: 0, at: 3000 }])); });
  await p.goto(`${BASE}sudoku.html?pack=easy&p=1&view=1`); await p.waitForTimeout(1500);
  const v1 = await p.evaluate(() => document.querySelector(".won-pill2")?.innerText.replace(/\s+/g, " ").trim() ?? "");
  await p.click(".won-pill2"); await p.waitForTimeout(1200); // in a browser it goes to Stats, which opens that solve
  const note = await p.evaluate(() => `${location.pathname.split("/").pop()} ${document.querySelector(".sd-top h2")?.textContent} ${document.querySelectorAll(".sd-tm").length}`);
  await p.goto(`${BASE}sudoku.html?pack=easy&p=2&view=1`); await p.waitForTimeout(1500);
  const v2 = await p.evaluate(() => ({ plain: !!document.querySelector("span.won-pill"), btn: !!document.querySelector(".won-pill2") }));
  check(`Finished puzzle with hints: "${v1}" opens ${note}; one without hints keeps the plain pill (${v2.plain && !v2.btn})`,
    /Solved in 3:46 See your 5 hints/.test(v1) && note === "stats.html Sudoku #1 5" && v2.plain && !v2.btn);
  // Fill every 5 the puzzle is missing: the 5 key greys out and can't be used; Erase one and it comes back; off = never.
  await p.goto(`${BASE}sudoku.html?pack=easy&p=3`); await p.waitForTimeout(2500);
  const keyState = () => p.evaluate(() => { const k = document.querySelector('#pad [data-n="5"]'); return { done: k.classList.contains("done"), off: k.disabled }; });
  const fives = () => p.evaluate(() => [...document.querySelectorAll(".cell")].filter((c) => c.textContent.trim() === "5").length);
  const before = await keyState();
  let last = null; // put 5s in empty cells (right or wrong: it counts what's on the board) until there are nine
  for (let n = 0; n < 9 && (await fives()) < 9; n++) {
    const i = await p.evaluate(() => [...document.querySelectorAll(".cell")].findIndex((c) => !c.textContent.trim()));
    await p.locator(".cell").nth(i).click(); await p.click('#pad [data-n="5"]'); await p.waitForTimeout(60); last = i;
  }
  const nine = await fives(), after = await keyState();
  await p.locator(".cell").nth(last).click(); await p.waitForTimeout(60);
  const blocked = await p.evaluate(() => { document.querySelector('#pad [data-n="5"]').click(); return [...document.querySelectorAll(".cell")].filter((c) => c.textContent.trim() === "5").length; });
  await p.keyboard.press("Backspace"); await p.waitForTimeout(100);
  const back = await keyState();
  await p.keyboard.press("5"); await p.waitForTimeout(100);
  await p.click("#settingsBtn"); await p.waitForTimeout(300);
  const sw = await p.evaluate(() => document.querySelector('#settings [data-set="done"]')?.getAttribute("aria-checked"));
  await p.click('#settings [data-set="done"]'); await p.waitForTimeout(100); // on by default → off
  const offState = await keyState();
  check(`Sudoku grey-out: ${nine} 5s on the board → key greyed and disabled (${after.done && after.off}), a 10th can't go in (${blocked}); erase one → back (${!back.done}); switch in Game settings, off → never greyed (${!offState.done})`,
    !before.done && nine === 9 && after.done && after.off && blocked === 9 && !back.done && !offState.done && sw === "true");
  await ctx.close();
}

// Start fresh (Colin 11/2): solves from before the cutoff are hidden everywhere except the weekly streak; half-done
// games from before it are dropped; Block Drop is untouched; a new solve counts as usual and keeps the old ones stored.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const cut = Date.now() - 60e3;
  await ctx.addInitScript((c) => { window.SB_FRESH_AT = c; }, cut);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}home.html`); await p.waitForTimeout(300);
  await p.evaluate((cut) => {
    const DAY = 864e5, d = new Date(); d.setHours(12, 0, 0, 0); const mon = d.getTime() - ((d.getDay() + 6) % 7) * DAY;
    const log = [];
    for (let w = 1; w <= 2; w++) for (let i = 0; i < 3; i++) log.push({ g: "sudoku", pack: "easy", p: i + 1, ms: 100000, hints: 0, at: Math.min(mon - w * 7 * DAY + i * DAY, cut - 1000) });
    localStorage.clear();
    localStorage.setItem("solvebuddy.solves", JSON.stringify(log));
    localStorage.setItem("solvebuddy.finals", JSON.stringify({ "sudoku/easy/1": { entries: {} } }));
    localStorage.setItem("solvebuddy.saved", JSON.stringify({ "sudoku/easy/4": { p: 4, ms: 5000, at: cut - 5000 } }));
    localStorage.setItem("solvebuddy.blocks", JSON.stringify({ best: 9999, bestLines: 40, played: 7 }));
  }, cut);
  await p.goto(`${BASE}home.html`); await p.waitForTimeout(800);
  const home = await p.evaluate(async () => {
    const b = await import("./bridge.js");
    return { streak: document.getElementById("streak").innerText.trim(), shown: b.solves().length, kept: b.allSolves().length,
      saved: !!b.savedGame("sudoku", "easy", 4), solved: b.solvedIn("sudoku", "easy").size, blocks: b.blockScores().best };
  });
  // Tap the streak on Library (Colin 12/2): Stats opens on "Your streak"; the note is used up, so Stats opens plain next time.
  await p.click("#streak"); await p.waitForURL(/stats\.html/); await p.waitForTimeout(800);
  const tapped = await p.evaluate(() => document.querySelector(".sd-top h2")?.textContent);
  await p.goto(`${BASE}stats.html`); await p.waitForTimeout(800);
  const plainAfter = await p.evaluate(() => !document.querySelector(".sd-top") && !!document.getElementById("streakTxt"));
  check(`Library streak tap opens Stats on "${tapped}", and Stats opens plain afterwards (${plainAfter})`, tapped === "Your streak" && plainAfter);
  const streak = await p.evaluate(() => document.getElementById("streakTxt")?.innerText.replace(/\s+/g, " ").trim());
  const after = await p.evaluate(async () => { const b = await import("./bridge.js"); b.logSolve({ g: "sudoku", pack: "easy", p: 1, ms: 90000, hints: 0 }); return { shown: b.solves().length, kept: b.allSolves().length }; });
  check(`Start fresh: old solves hidden (${home.shown} shown, ${home.kept} kept, ${home.solved} ticked), streak still "${home.streak}" / "${streak}", old half-done game gone (${!home.saved}), Block Drop best ${home.blocks}; a new solve → ${after.shown} shown, ${after.kept} kept`,
    home.shown === 0 && home.kept === 6 && home.solved === 0 && /^2 weeks$/.test(home.streak) && /^2-week streak/.test(streak) && !home.saved && home.blocks === 9999 && after.shown === 1 && after.kept === 7);
  await ctx.close();
}

// Try it (Colin 11/10): off by default; on, it saves the board, rings your first move, Go back restores the board and
// rings that cell ("That didn't work") whether it was a star or an ×; Undo stops at the saved board; Keep keeps the moves.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}starbattle.html?pack=expert&p=5`); await p.waitForTimeout(1500);
  const offHidden = await p.evaluate(() => document.getElementById("tryBtn").hidden);
  await p.click("#settingsBtn"); await p.click('[data-set="tryIt"]'); await p.click("#settings .dark");
  const tap = (r, c) => p.evaluate(([r, c]) => {
    const el = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`), b = el.getBoundingClientRect(), pt = { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, bubbles: true };
    el.dispatchEvent(new PointerEvent("pointerdown", pt)); document.dispatchEvent(new PointerEvent("pointerup", pt));
  }, [r, c]);
  const marks = () => p.evaluate(() => [...document.querySelectorAll(".cell")].map((c) => c.querySelector("svg") ? "s" : c.querySelector(".xm:not(.auto)") ? "x" : ".").join(""));
  const view = () => p.evaluate(() => ({ btn: !document.getElementById("tryBtn").hidden && !document.getElementById("tryBtn").style.visibility,
    top: Math.round(document.getElementById("board").getBoundingClientRect().top), bar: !document.getElementById("trybar").hidden,
    tip: !document.getElementById("tryTip").hidden, first: document.querySelector(".firstn")?.closest(".cell")?.dataset.r + "," + document.querySelector(".firstn")?.closest(".cell")?.dataset.c,
    tried: [...document.querySelectorAll(".cell.tried")].map((c) => c.dataset.r + "," + c.dataset.c).join("|") }));
  await tap(0, 7); // a × before trying, so the saved board isn't empty
  const saved = await marks();
  await p.click("#tryBtn");
  const t0 = await view();
  await tap(4, 2); await tap(4, 2); await tap(6, 0); // star at 5,3 (two taps), then an ×
  const t1 = await view();
  await p.click("#undoBtn"); await p.click("#undoBtn"); await p.click("#undoBtn"); await p.click("#undoBtn"); // Undo stops at the save point
  const undone = await marks();
  await tap(4, 2); await tap(4, 2); await tap(6, 0);
  await p.click("#tryBack");
  const back = await view(), afterBack = await marks();
  // An × as the first move gets the same ring.
  await p.click("#tryBtn"); await tap(2, 2); await tap(3, 5); await p.click("#tryBack");
  const backX = await view(), afterX = await marks();
  // Keep: the moves stay, the bar goes.
  await p.click("#tryBtn"); await tap(1, 1); await p.click("#tryKeep");
  const kept = await view(), keptMarks = await marks();
  check(`Try it: hidden until turned on (${offHidden}); bar ${t0.bar}, 1st ring on ${t1.first}; Undo stops at the save (${undone === saved}); Go back restores the board (${afterBack === saved}), rings ${back.tried} with "That didn't work" (${back.tip}); an × first rings ${backX.tried} (${afterX === saved}); Keep keeps (${keptMarks !== saved && !kept.bar}); board never moves (${t0.top}/${t1.top}/${back.top})`,
    offHidden && t0.bar && !t0.btn && t1.first === "4,2" && undone === saved && afterBack === saved && back.tried === "4,2" && back.tip && back.btn && !back.bar
    && backX.tried === "2,2" && afterX === saved && keptMarks[9] === "x" && !kept.bar && kept.btn && t0.top === t1.top && t1.top === back.top);
  await ctx.close();
}

// Restart keeps the clock (Colin 11/10): "Keep my time" is on by default; on, the board clears and the time and hints
// stay; off, both go back to zero. Every game with Restart.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const out = [];
  for (const u of ["starbattle.html?pack=easy&p=3", "sudoku.html?pack=easy&p=3", "nonogram.html?pack=easy&p=3", "shikaku.html?pack=easy&p=3", "watersort.html?pack=easy&p=3"]) {
    await p.goto(`${BASE}${u}`); await p.waitForTimeout(1200);
    const restart = async () => { await p.click("#restartBtn"); await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const sh = [...document.querySelectorAll(".scrim")].find((x) => !x.hidden && x.querySelector('[data-act="yes"]'));
        return { on: sh.querySelector('[data-act="keep"]')?.getAttribute("aria-checked"), from: sh.querySelector("[data-from]")?.textContent }; });
      await p.evaluate(() => [...document.querySelectorAll('.scrim:not([hidden]) [data-act="yes"]')][0].click()); await p.waitForTimeout(1200);
      return r; };
    await p.waitForTimeout(3200); // a few seconds on the clock
    const a = await restart(); const t1 = await p.textContent("#time");
    await p.click("#restartBtn"); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('.scrim:not([hidden]) [data-act="keep"]').click()); // switch off
    await p.evaluate(() => document.querySelector('.scrim:not([hidden]) [data-act="yes"]').click()); await p.waitForTimeout(1200);
    const t2 = await p.textContent("#time");
    await p.evaluate(() => localStorage.removeItem("solvebuddy.keepTime"));
    out.push({ g: u.split(".")[0], on: a.on, from: a.from, t1, t2 });
  }
  check(`Restart keeps the clock: ${out.map((o) => `${o.g} ${o.on} "${o.from}" → ${o.t1}, off → ${o.t2}`).join("; ")}`,
    out.every((o) => o.on === "true" && /^The clock carries on from 0:0[3-9]$/.test(o.from) && o.t1 >= "0:04" && /^0:0[0-2]$/.test(o.t2)));
  await ctx.close();
}

// Five Letters numbered words (Colin 11/10): word #1 first, in order; All words shows how each went; a finished word
// opens read-only; "Play it again" doesn't change the record.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  const { answers } = JSON.parse(await (await fetch(`${BASE}../packs/fiveletters-words.json`)).text());
  await p.goto(`${BASE}fiveletters.html`); await p.waitForTimeout(1200);
  const type = async (w) => { for (const ch of w) await p.keyboard.press(ch); await p.keyboard.press("Enter"); await p.waitForTimeout(1300); };
  const sub1 = await p.textContent("#sub");
  await type(answers[0]);
  await p.evaluate(() => document.querySelectorAll(".scrim:not(#words)").forEach((x) => (x.hidden = true))); // the Solved! card
  await p.goto(`${BASE}fiveletters.html`); await p.waitForTimeout(1200);
  const sub2 = await p.textContent("#sub");
  await p.click("#wordsBtn"); await p.waitForTimeout(300);
  const tiles = await p.evaluate(() => [1, 2, 3].map((n) => { const t = document.querySelector(`.w[data-n="${n}"]`); return `${t.className.replace("w", "").trim() || "-"}:${t.querySelector("small").textContent.trim()}`; }).join(" "));
  const sum = await p.evaluate(() => document.getElementById("wordsSum").innerText.replace(/\s+/g, " "));
  await p.click('.w[data-n="1"]'); await p.waitForTimeout(300);
  const view = await p.evaluate(() => ({ sub: document.getElementById("sub").textContent, pad: document.getElementById("pad").hidden, bar: !document.getElementById("viewBar").hidden }));
  await p.click("#againBtn"); await p.waitForTimeout(300);
  const replaySub = await p.textContent("#sub");
  await type(answers[0]);
  const played = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem("solvebuddy.fiveletters")); return `${d.played}/${Object.keys(d.results).length}`; });
  const weekPlays = await p.evaluate(() => JSON.parse(localStorage.getItem("solvebuddy.solves") || "[]").filter((e) => e.g === "fiveletters" && e.x).length);
  check(`Five Letters: the won word counts toward the week, the replay doesn't (${weekPlays} in the log)`, weekPlays === 1);
  check(`Five Letters numbered words: "${sub1}" → won → "${sub2}"; All words ${tiles}; ${sum}; #1 opens "${view.sub}" read-only (${view.pad && view.bar}); replay "${replaySub}" leaves the record at ${played}`,
    sub1 === "#1 · Try 1 of 6" && sub2 === "#2 · Try 1 of 6" && tiles === "won:1 TRY now:PLAYING -:" && /^1 played 1 won 1\.0/.test(sum)
    && view.sub === "#1 · Solved in 1" && view.pad && view.bar && replaySub === "#1 · Try 1 of 6 · replay" && played === "1/1");
  await ctx.close();
}

// One-star Hard (Colin 11/10): the Single pack lists Easy, Hard, Expert; Hard #100 opens (12/2: 100 each) and draws an 8×8 board.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  await p.goto(`${BASE}packs.html`); await p.waitForTimeout(600);
  await p.click('.btile[data-g="starbattle"][data-set="0"]'); await p.waitForTimeout(900);
  const levels = await p.evaluate(() => [...document.querySelectorAll(".gp-level-head b")].map((e) => e.textContent).join());
  await p.goto(`${BASE}starbattle.html?pack=hard&p=100`); await p.waitForTimeout(1200);
  const cells = await p.evaluate(() => document.querySelectorAll(".cell").length);
  check(`Star Battle Single lists ${levels}; Hard #100 draws ${cells} cells`, levels === "Easy,Hard,Expert" && cells === 64);
  // Triple (Colin 12/2): Hard and Expert, 50 each; Expert #50 opens as a 12×12 three-star board.
  await p.goto(`${BASE}packs.html`); await p.waitForTimeout(600);
  await p.click('.btile[data-g="starbattle"][data-set="2"]'); await p.waitForTimeout(900);
  const tri = await p.evaluate(() => ({ levels: [...document.querySelectorAll(".gp-level-head b")].map((e) => e.textContent).join(), tiles: document.querySelectorAll(".ptile").length }));
  await p.goto(`${BASE}starbattle.html?pack=triple-expert&p=50`); await p.waitForTimeout(1500);
  const tcells = await p.evaluate(() => document.querySelectorAll(".cell").length);
  check(`Star Battle Triple lists ${tri.levels} (${tri.tiles} puzzles); Expert #50 draws ${tcells} cells`, tri.levels === "Hard,Expert" && tri.tiles === 100 && tcells === 144);
  await ctx.close();
}

check("no page errors anywhere", errors.length === 0);
if (errors.length) console.log(errors.join("\n"));
await browser.close();
process.exit(failed ? 1 : 0);
