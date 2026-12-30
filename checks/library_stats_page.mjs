// The Library's live headline and Resume card, and how Stats draws itself (12/30). Made-up solves, hidden Chrome.
// Run: node web/server.ts (in another window), then node checks/library_stats_page.mjs [folder for pictures]
import { chromium } from "playwright";
const B = "http://localhost:4321/web/", OUT = process.argv[2], br = await chromium.launch({ channel: "chrome" });
let failed = 0; const check = (n, ok, got = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${ok ? "" : `  got ${JSON.stringify(got)}`}`); if (!ok) failed++; };
// thisWeek = solves this week, weeks = full weeks before it; saved = half-done puzzles.
const seed = ({ thisWeek, weeks, saved, app }) => {
  window.SB_FRESH_AT = 0; window.SB_NO_STREAK_POP = true;
  if (app) { window.SOLVEBUDDY_APP = {}; window.ReactNativeWebView = { postMessage() {} }; }
  if (localStorage.getItem("seeded")) return; localStorage.setItem("seeded", "1");
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const L = [], add = (at) => L.push({ g: L.length % 2 ? "sudoku" : "starbattle", pack: "easy", p: 1 + (L.length % 9), ms: 2e5, hints: 0, at });
  for (let w = weeks; w >= 1; w--) for (let j = 0; j < 3; j++) { const t = new Date(d); t.setDate(t.getDate() - w * 7 + j * 2); add(t.getTime() + 36e6); }
  for (let j = 0; j < thisWeek; j++) add(d.getTime() + 1000 * (j + 1));
  localStorage.setItem("solvebuddy.solves", JSON.stringify(L));
  localStorage.setItem("solvebuddy.saved", JSON.stringify(Object.fromEntries((saved ?? []).map(([k, ago, x]) => [k, { p: k.split("/")[2], ms: 260000, hints: 0, at: Date.now() - ago * 864e5, ...x }]))));
};
const open = async (page, s, o = {}, go) => {
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, ...o }), p = await c.newPage(), errs = [];
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  p.on("pageerror", (e) => errs.push(e.message)); await c.addInitScript(seed, s);
  try { await p.goto(B + page); await p.waitForTimeout(1300); await go(p); } catch (e) { check(`${page} ran`, false, e.message); }
  if (errs.length) check(`${page}: no page errors`, false, errs); await c.close();
};
const lead = async (p) => (await p.innerText("#lead")).replace(/\s+/g, " "), card = (p) => p.evaluate(() => document.querySelector(".resume .rs-t")?.innerText ?? null);
const shot = (p, n) => OUT && p.screenshot({ path: `${OUT}/r_${n}.png` });
const says = (s, want) => open("home.html", s, {}, async (p) => { const t = await lead(p); check(`${s.thisWeek} this week after ${s.weeks}: "${want}"`, t === want, t); });
const sud = { entries: { "0,1": 5 } };
await Promise.all([
  says({ thisWeek: 0, weeks: 0 }, "Three puzzles start a streak"), says({ thisWeek: 1, weeks: 0 }, "Two more puzzles start a streak"),
  says({ thisWeek: 2, weeks: 4 }, "One more puzzle keeps your 4-week streak"), says({ thisWeek: 3, weeks: 0 }, "That's week one. Your streak has started"),
  open("home.html", { thisWeek: 2, weeks: 4, saved: [["sudoku/easy/7", 0.2, sud], ["starbattle/easy/3", 2, { marks: { "0,0": 2 } }]] }, {}, async (p) => {
    check("Resume: the newest half-done puzzle, once", /^Sudoku · Easy #7\n4:20 so far · \d+ of 81 filled$/.test(await card(p)) && (await p.$$(".resume")).length === 1, await card(p));
    const box = await p.evaluate(() => { const a = document.querySelector(".rs-pic").getBoundingClientRect(), b = document.querySelector(".rs-pic .pv").getBoundingClientRect(); return [b.width, b.height, b.left - a.left, b.top - a.top]; });
    check("its picture fits", box[0] <= 77 && box[1] <= 77 && Math.abs(box[2]) < 2 && Math.abs(box[3]) < 2, box); await shot(p, "home");
    await p.evaluate(() => { const L = JSON.parse(localStorage["solvebuddy.solves"]); L.push({ g: "sudoku", pack: "easy", p: 7, ms: 3e5, hints: 0, at: Date.now() }); localStorage["solvebuddy.solves"] = JSON.stringify(L); const s = JSON.parse(localStorage["solvebuddy.saved"]); delete s["sudoku/easy/7"]; localStorage["solvebuddy.saved"] = JSON.stringify(s); sbRefresh(); });
    await p.waitForTimeout(900); check("solved: the headline rewrites and the next one steps in", (await lead(p)) === "Streak kept. 5 weeks in a row" && /^Star Battle/.test(await card(p)), [await lead(p), await card(p)]);
    check("coming back does not replay the opening", !(await p.$(".arrive")));
    await p.click(".resume"); await p.waitForTimeout(900); check("tapping it opens that puzzle", /starbattle\.html\?pack=easy&p=3$/.test(p.url()), p.url()); }),
  open("home.html", { thisWeek: 0, weeks: 0, saved: [["sudoku/easy/7", 15, sud]] }, {}, async (p) => check("a puzzle left over two weeks ago isn't shown", (await card(p)) === null, await card(p))),
  open("home.html", { thisWeek: 0, weeks: 0, saved: [["starbattle/import/claude-20261022-133733", 1, { p: "claude-20261022-133733", marks: { "0,0": 2 } }]] }, {}, async (p) => {
    check("an imported puzzle resumes too", /^Star Battle · Imported\n.* of 20 stars$/.test(await card(p)), await card(p)); await shot(p, "import"); await p.click(".resume"); await p.waitForTimeout(1200);
    check("and opens", (await p.$$(".cell")).length === 100, p.url()); }),
  ...[["watersort/easy/1", { moves: 3 }], ["nonogram/easy/1", { marks: { "0,0": 1 } }], ["shikaku/easy/1", { patches: [] }], ["burrows/easy/1", {}], ["snakedrop/easy/1", {}]].map(([k, x]) => open("home.html", { thisWeek: 0, weeks: 0, saved: [[k, 1, x]] }, {}, async (p) => {
    const b = await p.evaluate(() => { const a = document.querySelector(".rs-pic")?.getBoundingClientRect(), b = document.querySelector(".rs-pic .pv")?.getBoundingClientRect(); return a && b && [Math.round(b.width), Math.round(b.height), Math.round(b.left - a.left), Math.round(b.top - a.top)]; });
    check(`Resume draws ${k.split("/")[0]}`, b && b[0] > 20 && b[2] >= -1 && b[3] >= -1 && b[0] + b[2] <= 77 && b[1] + b[3] <= 77, b); await shot(p, k.split("/")[0]); })),
  open("stats.html", { thisWeek: 2, weeks: 6 }, {}, async (p) => {
    const n = await p.innerText('[data-open="play"] .st-big'); check("Stats counts up to the real total", n === "20", n);
    await p.click('.st-chip[data-f="sudoku"]'); await p.waitForTimeout(1300); const s = await p.innerText('[data-open="play"] .st-big'); check("a filter lands on its own total", s === "10", s);
    await p.click('.st-chip[data-f="all"]'); for (let y = 0; y < 4500; y += 450) { await p.evaluate((v) => { document.querySelector(".page").scrollTop = v; }, y); await p.waitForTimeout(130); }
    check("every card has drawn by the bottom", !(await p.$(".wait")));
    await p.evaluate(() => { document.querySelector(".page").scrollTop = 0; sbRefresh(); }); await p.waitForTimeout(1300);
    const seen = await p.evaluate(async () => { const L = JSON.parse(localStorage["solvebuddy.solves"]); L.push({ ...L[0], at: Date.now() }); localStorage["solvebuddy.solves"] = JSON.stringify(L); sbRefresh(); const s = new Set(); for (let t = performance.now(); performance.now() - t < 1300;) { s.add(document.querySelector('[data-open="play"] .st-big').textContent); await new Promise(requestAnimationFrame); } return [...s]; });
    check("a new solve ticks the total on, never from zero", seen.join() === "20,21", seen);
    await p.evaluate(() => sbRefresh()); await p.waitForTimeout(200); await p.evaluate(() => sbRefresh()); check("coming back with nothing new doesn't replay", !(await p.$(".go, .wait"))); }),
  open("home.html", { thisWeek: 2, weeks: 4 }, { reducedMotion: "reduce" }, async (p) => { await p.reload(); await p.waitForTimeout(150); check("Reduce Motion: the Library is simply there", await p.evaluate(() => !document.getAnimations().length)); }),
  open("stats.html", { thisWeek: 2, weeks: 4 }, { reducedMotion: "reduce" }, async (p) => { await p.reload(); await p.waitForTimeout(150); check("Reduce Motion: Stats is simply there", await p.evaluate(() => !document.getAnimations().length && !document.querySelector(".wait, .go"))); }),
  open("home.html?tablet=1", { app: 1, thisWeek: 2, weeks: 4, saved: [["sudoku/easy/7", 0.2, sud]] }, { viewport: { width: 1180, height: 820 } }, async (p) => { check("iPad: fits", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && !!document.querySelector(".resume"))); await shot(p, "pad"); }),
  open("stats.html?tablet=1", { app: 1, thisWeek: 2, weeks: 4 }, { viewport: { width: 1180, height: 820 } }, async (p) => shot(p, "padstats")),
]);
console.log(failed ? `${failed} FAILED` : "ALL PASS"); await br.close(); process.exit(failed ? 1 : 0);
