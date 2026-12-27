// node check.mjs [shotDir]: plays all 12 mockup levels to the end by hints, then a real drag, swipe, undo and fall.
import { chromium } from "playwright"; const dir = process.argv[2]?.startsWith("--") ? null : process.argv[2], b = await chromium.launch({ channel: "chrome" }); let bad = 0; const ok = (n, v) => { console.log(v ? "PASS" : "FAIL", n); if (!v) bad++; };
const url = new URL("../snake_games_mockup.html", import.meta.url).href, errs = [];
const mk = async (w = 390, h = 740) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage(); p.on("pageerror", e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(400); return p; };
const idle = p => p.waitForFunction(() => !__t.busy, null, { timeout: 15000 });
async function run(game, i) { const p = await mk(); await p.click("#tab-" + game); await p.waitForTimeout(550); await p.click("#lv" + i); await p.waitForTimeout(600); if (dir) await p.screenshot({ path: `${dir}/${game}${i + 1}.png` });
  let slow = 0; for (let n = 0; n < 60 && !(await p.evaluate(() => __t.over)); n++) { const t = Date.now(); await p.click("#hintBtn"); await p.waitForSelector("#card:not([hidden])"); slow = Math.max(slow, Date.now() - t); if (dir && n === 0 && i === 3) await p.screenshot({ path: `${dir}/${game}-hint.png` });
    const m = await p.textContent("#msg"); if (/can.t see/.test(m)) { console.log(game, i + 1, m); break; } await p.click("#go"); await p.waitForTimeout(60); await idle(p); await p.waitForTimeout(80); }
  const f = await p.evaluate(() => [__t.felt.filter(k => k === 'tap').length, __t.felt.filter(k => k === 'thud').length, __t.felt.filter(k => k === 'success').length, __t.L]), want = game === 'burrows' ? f[3].burrows[i].holes.length : 1; ok(`${game} ${i + 1} vibrates: ${f[0]} light, ${f[1]} firm, ${f[2]} finish`, f[0] > 0 && f[1] === want && f[2] === 1);
  ok(`${game} ${i + 1} solved by hints (slowest hint ${slow} ms)`, await p.evaluate(() => __t.over)); if (dir && i === 0) await p.screenshot({ path: `${dir}/${game}-won.png` }); await p.context().close(); }
if (!process.argv.includes("--touch")) await Promise.all(["burrows", "drop"].filter(g => !process.argv.includes("--only") || process.argv.includes(g)).map(async g => { for (let i = 0; i < 6; i += 2) await Promise.all([run(g, i), run(g, i + 1)]); }));
if (process.argv.includes("--only")) { ok("no page errors " + errs.slice(0, 3), !errs.length); await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(bad ? 1 : 0); }
const p = await mk(); await p.click("#tab-burrows"); await p.waitForTimeout(550); await p.click("#lv0"); await p.waitForTimeout(600);
// Real finger drag: pull the first snake that has a free way out, end by end, with the solver's own route.
const plan = await p.evaluate(() => { const r = Burrows.solve(__t.S).log[0], k = __t.S.snakes.find(z => z.id === r.id), bx = document.getElementById("cv").getBoundingClientRect(), P = c => { const [x, y] = __t.xy(c); return [x + bx.left, y + bx.top]; };
  return { steps: r.steps.map(([e, c]) => [e, P(c)]).concat([[r.e, P(r.exit)]]), head: P(k.cells[0]), tail: P(k.cells.at(-1)), n: __t.S.snakes.length }; });
let e = null; for (const [en, q] of plan.steps) { if (en !== e) { if (e !== null) await p.mouse.up(); const s = await p.evaluate(e => { const k = __t.S.snakes[0]; return null; }, en); const from = en ? plan.tail : plan.head; await p.mouse.move(...from); await p.mouse.down(); e = en; } await p.mouse.move(...q, { steps: 4 }); await p.waitForTimeout(90); }
await p.mouse.up(); await idle(p); ok("a finger drag takes a snake home", await p.evaluate(n => __t.S.snakes.length === n - 1, plan.n)); await p.click("#undo"); ok("undo brings it back", await p.evaluate(n => __t.S.snakes.length <= n && __t.S.gone === 0, plan.n));
// Forgiving touch, on a small made-up board: row 3 is open, blue hole at its far right.
{ const T = async (name, setup, moves, want, hold = 0) => { await p.evaluate(s => __t.put({ w: 6, h: 6, gone: 0, walls: [], stones: [], holes: [{ c: 35, col: 'red' }, ...(s.hole ? [{ c: s.hole, col: 'blue' }] : [])], snakes: [{ id: 1, cells: s.cells, cols: ['blue'], ice: 0 }, { id: 2, cells: [30, 31], cols: ['red'], ice: 0 }], ...s.more }), setup);
    const P = ([x, y]) => p.evaluate(([x, y]) => { const r = document.getElementById("cv").getBoundingClientRect(), a = __t.xy(0); return [r.left + a[0] + x * __t.u, r.top + a[1] + y * __t.u]; }, [x, y]);
    await p.mouse.move(...await P(moves[0])); await p.mouse.down(); for (const m of moves.slice(1)) { await p.mouse.move(...await P(m), { steps: 4 }); if (hold) await p.waitForTimeout(hold); } await p.mouse.up(); await p.waitForTimeout(80); await idle(p); await p.waitForTimeout(60);
    const got = await p.evaluate(() => __t.S.snakes.find(k => k.id === 1)?.cells.join() ?? "home"); ok(name + (got === want ? "" : ` (got ${got})`), got === want); };
  await T("a grab one square off still picks the snake up", { cells: [14, 13, 12] }, [[2.3, 3], [4, 2.4]], "16,15,14", 250);
  await T("a flick keeps going to the wall", { cells: [14, 13, 12] }, [[2, 2], [3, 2]], "17,16,15");
  await T("a flick slides into its hole", { cells: [14, 13, 12], hole: 17 }, [[2, 2], [3, 2]], "home");
  await T("letting go near the hole still counts", { cells: [14, 13, 12], hole: 17 }, [[2, 2], [3, 2], [4.2, 2.6]], "home", 250);
  await T("dragging within a square and a half of the hole goes in", { cells: [14, 13, 12], hole: 17 }, [[2, 2], [3, 2], [3.7, 2.7]], "home", 250);
  await T("letting go two squares from the hole goes in", { cells: [14, 13, 12], hole: 17 }, [[2, 2], [3, 2]], "home", 250);
  await T("a flick two rows off the hole still finds it", { cells: [14, 13, 12], hole: 29 }, [[2, 2], [3, 2]], "home");
  await T("far from the hole it stays where you put it", { cells: [14, 13, 12], hole: 5 }, [[2, 2], [2, 3]], "20,14,13", 250);
  await T("a slow drag stops where the finger stops", { cells: [14, 13, 12] }, [[2, 2], [3, 2]], "15,14,13", 250);
  await T("pulling back retraces the way", { cells: [14, 13, 12] }, [[2, 2], [4, 2], [2, 2]], "14,13,12", 350);
  await T("pushing the stuck end moves the other end", { cells: [15, 16, 17] , more: {} }, [[5, 2], [4, 2]], "14,15,16", 250); }
await p.click("#tab-drop"); await p.waitForTimeout(550); await p.click("#lv0"); await p.waitForTimeout(600); const d0 = await p.evaluate(() => [1, 0, 3].find(d => { const n = Drop.move(__t.S, d); return n && !n.dead; })), want = await p.evaluate(d => Drop.move(__t.S, d).snake.join(), d0);
const bx = await p.locator("#cv").boundingBox(), [vx, vy] = [[0, -35], [35, 0], [0, 35], [-35, 0]][d0]; await p.mouse.move(bx.x + 150, bx.y + 150); await p.mouse.down(); await p.mouse.move(bx.x + 150 + vx, bx.y + 150 + vy, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(150); await idle(p);
ok("a swipe moves the snake one square", (await p.evaluate(() => __t.S.snake.join())) === want);
await p.click("#lv2"); await p.waitForTimeout(600); const die = await p.evaluate(() => { const q = [[__t.S, []]], seen = new Set(); for (let n = 0; n < q.length; n++) for (let d = 0; d < 4; d++) { const v = Drop.move(q[n][0], d); if (!v) continue; if (v.dead) return [...q[n][1], d]; const k = Drop.key(v); if (!seen.has(k)) { seen.add(k); q.push([v, [...q[n][1], d]]); } } });
for (const d of die) { await p.click("#go-" + ["up", "right", "down", "left"][d]); await p.waitForTimeout(60); await idle(p); await p.waitForTimeout(40); } await p.waitForTimeout(1300); ok("a fall puts you back one move", /back one move/.test(await p.textContent("#msg")) && !(await p.evaluate(() => __t.S.dead)));
for (const [w, h] of [[360, 600], [720, 800]]) { const q = await mk(w, h); await q.click("#tab-drop"); ok(`fits ${w}x${h}`, await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector(".dock").getBoundingClientRect().bottom <= innerHeight)); if (dir) await q.screenshot({ path: `${dir}/s${w}.png` }); }
ok("no page errors " + errs.slice(0, 3), !errs.length); await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(bad ? 1 : 0);
