// Snake Burrows and Snake Drop (Colin 12/27, playable mockup docs/design/snake_games_mockup.html): both play pages. Same
// frame as the other games (timer, dock, hint card, saves, Solved! card); the board is one canvas. The rules and the
// solver behind Hint are in engine/burrows and engine/snakedrop. burrows.js / snakedrop.js just call start().
// Vibration (Colin 12/27): light on every move, firmer when a snake gets home, the strongest when the level is done.
import { Burrows } from "../engine/burrows/burrows.ts";
import { Drop } from "../engine/snakedrop/snakedrop.ts";
import { GAMES, clearSaved, goHome, haptic, hintStep, loadPack, logSolve, moreMenu, REPLAY, replaySource, savedGame, saveFinal, saveGame, showHintsUsed, smoothClose, solves } from "./bridge.js";
import { startReplay } from "./replay.js";
import { celebrate, openWipe, solveFacts, solvedBar } from "./celebrate.js";
import { SNAKE_COLORS as COL } from "./snakeart.js";

export async function start(GAME) {
const $ = (id) => document.getElementById(id), cv = $("board"), g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PACKS = {};
for (const [k, file] of GAMES[GAME].packs) PACKS[k] = await loadPack(file);
const query = new URLSearchParams(location.search), E = GAME === "burrows" ? Burrows : Drop, isB = GAME === "burrows";
let packName = PACKS[query.get("pack")] ? query.get("pack") : "easy", pack = PACKS[packName];
let idx = Math.max(0, Math.min(pack.puzzles.length - 1, Number(query.get("p") || 1) - 1));
const level = () => pack.puzzles[idx];
const settings = { timer: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem("solvebuddy.settings") || "{}")); } catch {}
const fmt = (ms) => { const t = Math.floor(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

let s; // the page: clock, hints, solved…
let S, past = []; // the board now (engine state), and one board per move for Undo
let W = 0, H = 0, u = 40, ox = 0, oy = 0, now = 0; // the canvas: its size, a square's size, the board's corner
let drag = null, play = [], going = [], pops = [], vis = {}, shake = 0, frames = [], falling = false, party = null, bits = [], land = 0, carry = 0, party0 = 0, swap = 0;
let ring = null, trail = null, afterPlay = null; // what the open hint shows on the board
const xy = (c) => { const w = S.w, x = ((c % w) + w) % w; return [ox + (x + .5) * u, oy + (Math.floor(c / w) + .5) * u]; };
// Only what a saved game needs (the level brings the rest).
const keep = (z) => (isB ? { gone: z.gone, holes: z.holes, snakes: z.snakes } : { snake: z.snake, fruit: z.fruit, crates: z.crates });
const atStart = () => E.key(S) === E.key(E.start(level())); // not the same as "nothing to undo": a reopened level may have lost its first moves
const back = (k) => E.copy({ ...E.start(level()), ...k });

function size() { const box = $("stage"); W = box.clientWidth; H = box.clientHeight; if (!W || !H || !S) return; const d = Math.min((devicePixelRatio || 1) * (cv.getBoundingClientRect().width / W || 1), 4);
  cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  // Centred, but the hint card (it covers the bottom bar and a little above it) never reaches the board: the board sits
  // higher, and on a short screen it's a little smaller. Sideways on iPad the card is beside the board.
  const root = document.documentElement.classList, side = root.contains("tablet") && root.contains("land"), room = side ? 0 : isB ? (root.contains("tablet") ? 150 : 104) : 44;
  u = Math.min((W - 22) / S.w, (H - 22 - room) / S.h, root.contains("tablet") ? 120 : 64); ox = (W - u * S.w) / 2;
  const slack = H - u * S.h; oy = side ? 11 : Math.max(11, Math.min(slack / 2, slack - room - 7)); vis = {}; wake(); }

// The board is only drawn while something moves, so an open puzzle doesn't use the battery.
let running = false, until = 0, last = 0;
function wake(ms = 900) { until = Math.max(until, performance.now() + ms); if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
const moving = () => drag || play.length || going.length || pops.length || bits.length || frames.length || falling || ring || trail || shake > 0 || land > 0 || (party && party.t < 2.5) || Object.values(vis).some((v) => v.t < 1);
const idle = () => !(play.length || going.length || frames.length || falling || drag?.up || Object.values(vis).some((v) => v.t < 1));
// Your own move closes an open hint.
function touched() { play = []; afterPlay = null; if (s.hint) { s.hint = null; } render(); wake(); }
function toast(t) { const el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 1800); }

/* ---- Snake Burrows ---- */
const settled = (id, cells) => { const v = vis[id]; return !v || v.t >= 1; };
function slide(i, e, c, last, quick) { const k = S.snakes[i], from = [...k.cells]; if (!Burrows.step(S, i, e, c)) return false; haptic("tap"); const dur = last ? 95 : quick ? 44 : 58; vis[k.id] = { from, e, dur, soft: last, t: Math.min(.9, carry / dur) }; return true; }
function home(i, e, c) { const k = S.snakes[i], hi = Burrows.holeAt(S, c, k.cols[0]); if (hi < 0 || Burrows.frozen(S, k)) return false;
  const body = e ? [...k.cells].reverse() : [...k.cells]; going.push({ path: [c, ...body], s0: 1, col: COL[k.cols[0]], ring: COL[k.cols[0]], p: 0, q: 0, hole: c }); party0 = c; const g0 = S.gone; Burrows.exit(S, i, hi);
  for (const t of S.stones) if (t.n > g0 && t.n <= S.gone) pops.push({ c: t.c, t: 0 }); return true; }
// The leading end chases the finger. Forgiving on purpose: a near miss of the hole counts, pulling back retraces the
// way it came, pushing an end that is stuck moves the other end, and a flick keeps sliding until something stops it.
function follow() { const i = S.snakes.findIndex(k => k.id === drag.id); if (i < 0) return drag = null; const k = S.snakes[i]; if (!settled(k.id)) return;
  const grid = Burrows.grid(S), e = drag.e, body = e ? [...k.cells].reverse() : k.cells, s0 = body[0], tx = drag.x + drag.ox, ty = drag.y + drag.oy;
  const dist = c => { const [x, y] = xy(c); return Math.hypot(x - tx, y - ty); }, mine = c => Burrows.holeAt(S, c, k.cols[0]) >= 0;
  const go = (end, c, last, quick) => { if (!drag.kept) { past.push(Burrows.copy(S)); drag.kept = true; touched(); } if (grid[c]) { home(i, end, c); drag = null; } else { if (end === drag.e) drag.trail.push(body.at(-1)); slide(i, end, c, last, quick); } };
  // First step toward its own hole if that is at most n steps away.
  const toHole = (c0, n) => { let row = [[c0, null]]; const been = new Set([c0]); while (n-- > 0) { const nx = []; for (const [c, f] of row) for (const m of Burrows.nbrs(S, c)) { if (been.has(m)) continue; been.add(m); if (mine(m)) return f ?? m; if (!grid[m]) nx.push([m, f ?? m]); } row = nx; } return null; };
  if (drag.slide) { const next = Burrows.nbrs(S, s0).find(c => c - s0 === drag.slide), near = toHole(s0, 2); if (near != null) return go(e, near); if (next == null || grid[next]) return drag = null; const after = Burrows.nbrs(S, next).find(c => c - next === drag.slide); return go(e, next, after == null || grid[after] && !mine(after), true); }
  if (!drag.moved) return;
  const q = [s0], from = new Map([[s0, -1]]); let best = s0, bd = dist(s0) - u * .12, magnet = null, md = 1e9; const far = new Map([[s0, 0]]);
  for (let n = 0; n < q.length; n++) { const c = q[n], hole = c !== s0 && grid[c], d = dist(c); if (hole) { if (d < md && d < u * (far.get(c) > 5 ? 1.15 : drag.up ? 2.4 : 1.65)) { md = d; magnet = c; } continue; } if (d < bd) { bd = d; best = c; }
    for (const m of Burrows.nbrs(S, c)) if (!from.has(m) && (!grid[m] || mine(m))) { from.set(m, c); far.set(m, far.get(c) + 1); q.push(m); } }
  // Pull back over its own body: go back the way it came (unless its hole is close: the hole wins).
  if (magnet == null && drag.trail.length) { const back = drag.trail.at(-1), d0 = dist(s0); if (!grid[back] && (body.slice(1).some(c => dist(c) < u * .7 && dist(c) < d0) || drag.trail.some(c => dist(c) < u * .6))) { drag.trail.pop(); return slide(i, 1 - e, back, false); } }
  if (magnet != null) best = magnet;
  if (best === s0) { if (!drag.kept && !drag.swapped && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > u * .45) { const o = body.at(-1), dx = drag.x - drag.x0, dy = drag.y - drag.y0, way = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * S.w; const c = Burrows.nbrs(S, o).find(c => c - o === way), own = Burrows.nbrs(S, s0).find(c => c - s0 === way), stuck = own == null || grid[own];
      if (stuck && c != null && (!grid[c] || mine(c))) { const [ax, ay] = xy(o); drag.swapped = true; drag.e = 1 - e; drag.ox = ax - drag.x0; drag.oy = ay - drag.y0; return follow(); } }
    if (drag.up) { if (drag.flick) { drag.slide = drag.flick; return follow(); } drag = null; } return; }
  let c = best, len = 1; while (from.get(c) !== s0) { c = from.get(c); len++; } go(drag.e, c, len === 1 && !(drag.up && drag.flick), len > 2); }
/* ---- Snake Drop ---- */
function turn(d) { if (GAME !== 'snakedrop' || s.solved || S.won || frames.length || falling || going.length) return; const f = [], n = Drop.move(S, d, f); if (!n) { shake = calm ? 0 : 1; haptic("warn"); wake(); return; }
  n.d = d; for (const z of f) z.d = d; past.push(S); touched();
  if (n.won && !f.length) { going.push({ path: [n.exit, ...S.snake], s0: 1, col: '#2F6FD6', ring: '#F0B411', p: 0, q: 0, hole: n.exit }); party0 = n.exit; S = n; return; }
  frames = f.map((s, i) => ({ s, k: i })); next(); }
// k 0 = the slither itself; 1, 2, 3... = one row of falling each, quicker every row, like real gravity.
function next() { const f = frames.shift(); if (!f) return; if (!f.k) haptic("tap"); const n = f.s, k = f.k, dur = k ? 150 * (Math.sqrt(k) - Math.sqrt(k - 1)) : 115, t = Math.min(.9, carry / dur);
  vis.s = { from: S.snake, e: k ? undefined : 0, dur, t, soft: !k && !frames.length, fell: k }; vis.b = { from: S.crates, dur, t }; S = n; }
function landed() { if (frames.length) return next(); if (S.dead && !falling) { falling = true; haptic("warn"); shake = calm ? 0 : 1; setTimeout(() => { if (!S.dead) return; const was = S.snake; S = past.pop(); vis = {}; glide(was, S.snake, 's'); falling = false; toast("Ouch! Back one move."); render(); }, 550); }
  else if (S.won) { if (!going.length && !s.solved) { const j = S.snake.indexOf(S.exit), a = S.snake.slice(j), z = S.snake.slice(0, j + 1).reverse(); going.push({ path: a.length >= z.length ? a : z, s0: 0, col: '#2F6FD6', ring: '#F0B411', p: 0, q: 0, hole: S.exit }); party0 = S.exit; } }
  else if (vis.s.fell) { haptic("tap"); if (calm) return; land = 1; for (const c of S.snake) if (S.ground.has(c + S.w)) { const [x, y] = xy(c); for (const d of [-1, 1]) bits.push({ x: x + d * u * .3, y: y + u * .42, vx: d * u * (.8 + Math.random()), vy: -u * (.5 + Math.random() * .8), r: 0, s: 0, w: u * .13, c: '#D9C3A5', t: 0, life: .35, round: true }); } } }
const glide = (a, b, id) => { if (a && b && a.length === b.length && !calm) vis[id] = { from: [...a], dur: 190, soft: true, t: 0, back: true }; };

/* ---- a level: open, turn to the next, finish ---- */
function load(i, name = packName, first = false) {
  packName = name; pack = PACKS[name]; idx = i; S = E.start(level());
  past = []; play = []; going = []; pops = []; frames = []; falling = false; drag = null; vis = {}; party = null; bits = []; land = 0; carry = 0; shake = 0; afterPlay = null;
  s = { hint: null, hints: 0, started: Date.now(), elapsed: 0, solved: false, rules: false, settingsOpen: false };
  const saved = savedGame(GAME, name, i + 1); // pick up where you left off
  if (saved?.board) { S = back(saved.board); past = (saved.undo ?? []).map(back);
    // Snake Drop keeps every move, so Undo and Hint can go all the way back. If the moves don't lead to this board, use the last 20 steps.
    if (saved.path && !saved.path.includes("x")) { const all = [E.start(level())]; for (const d of saved.path) { const n = Drop.move(all.at(-1), +d); if (!n || n.dead) break; n.d = +d; all.push(n); } if (E.key(all.at(-1)) === E.key(S)) { S = all.pop(); past = all; } }
    s.started = Date.now() - (saved.ms ?? 0); s.hints = saved.hints ?? 0; s.hd = saved.hd; }
  $("sub").textContent = `${pack.difficulty} · #${i + 1}`; $("time").textContent = fmt(Date.now() - s.started);
  history.replaceState(null, "", `?${query.get("game") ? `game=${GAME}&` : ""}pack=${name}&p=${i + 1}`);
  // "View solved puzzle": the level as it starts (a finished board is empty), with your best time.
  if (first && query.get("view")) { const best = solves().filter((e) => e.g === GAME && e.pack === name && e.p === i + 1).map((e) => e.ms);
    S = E.start(level()); past = []; s.solved = true; s.elapsed = best.length ? Math.min(...best) : 0; $("time").textContent = fmt(s.elapsed);
    solvedBar(s.elapsed, () => { clearSaved(GAME, packName, idx + 1); load(idx); }); }
  picker(); size(); render(); wake(); if (!s.solved) { learn(); lookStuck(); } }
// The old board slides off, then the new one slides in and takes touches right away.
function turnTo(way, then) { const me = ++swap; drag = null; if (calm || !cv.animate) return then(); const far = `translateX(${-way * 46}px)${way ? "" : " scale(.97)"}`, near = `translateX(${way * 46}px)${way ? "" : " scale(.97)"}`;
  cv.animate([{ transform: "none", opacity: 1 }, { transform: far, opacity: 0 }], { duration: 150, easing: "ease-in", fill: "forwards" }).onfinish = () => { if (me !== swap) return; then(); cv.getAnimations().forEach((a) => a.cancel());
    cv.animate([{ transform: near, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, easing: "cubic-bezier(.2,.9,.3,1)" }); }; }
// Start over: the board resets the moment you tap, then slides in. (It used to wait for the slide out, and the twice-a-second
// save could put the old board back in between, so it sometimes took two tries. Colin 12/28.)
function restart(kept) { swap++; cv.getAnimations?.().forEach((a) => a.cancel()); clearSaved(GAME, packName, idx + 1); load(idx); if (kept) Object.assign(s, { started: Date.now() - kept.ms, hints: kept.hints, hd: kept.hd }); render();
  if (!calm && cv.animate) cv.animate([{ transform: "scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, easing: "cubic-bezier(.2,.9,.3,1)" }); }
// Level done: a glow runs out from the last hole with confetti, then the Solved card rises.
function win() { s.solved = true; s.elapsed = (s.pausedAt ?? Date.now()) - s.started; s.hint = null; play = []; afterPlay = null; party = { c: party0, t: 0 }; haptic("success");
  const [x, y] = xy(party0), cols = Object.values(COL);
  if (!calm) for (let i = 0; i < 80; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 3.5 + Math.random() * 8.5; bits.push({ x, y, vx: Math.cos(a) * v * u, vy: Math.sin(a) * v * u, r: Math.random() * 6, s: (Math.random() - .5) * 12, w: 5 + Math.random() * 6, c: cols[i % 8], t: 0, life: 1.3 + Math.random() * .8, round: i % 3 === 0 }); }
  clearSaved(GAME, packName, idx + 1); saveFinal(GAME, packName, idx + 1, { done: true });
  const hints = Math.round((s.hints ?? 0) * 100) / 100, facts = solveFacts(GAME, packName, s.elapsed, hints);
  logSolve({ hd: s.hd, g: GAME, pack: packName, p: idx + 1, ms: s.elapsed, hints }); render(); wake();
  celebrate({ title: `${pack.difficulty} #${idx + 1}`, level: pack.difficulty, facts, hasNext: idx < pack.puzzles.length - 1, onNext: () => turnTo(1, () => load(idx + 1)), delay: calm ? 200 : 1000 }); }


/* ---- Hint: Nudge (which snake / where to) → Explain (why, with the way drawn) → Show me (plays it) ---- */
const inside = (cols) => (cols[1] ? ` The ${cols[1]} snake inside comes out next.` : "");
function burrowHint() { const r = atStart() ? { log: level().solution } : Burrows.solve(S, 700, true) ?? Burrows.solve(S, 1500);
  if (!r) return { stuck: 1, k: "Go back", title: "Try going back a move", body: "I can't see a way to finish from here yet. Undo a move, then ask again.", level: 1 };
  const m = r.log[0], k = S.snakes.find((z) => z.id === m.id), name = k.cols[0], next = r.log[1], other = next && next.exit != null && next.id !== m.id ? S.snakes.find((z) => z.id === next.id)?.cols[0] : null;
  const out = m.exit != null; return { move: m, ring: { id: m.id, e: m.steps[0]?.[0] ?? m.e }, trail: [...m.steps.map((z) => z[1]), ...(out ? [m.exit] : [])], k: out ? "Clear way home" : "Move aside", level: 1,
    nudge: out ? `The ${name} snake can get home now.` : `The ${name} snake is in the way.`, title: out ? `Take the ${name} snake to its hole.` : `Move the ${name} snake over here.`,
    body: out ? `Its way is clear. Follow the dots.${inside(k.cols)}` : other ? `That clears the way for the ${other} snake.` : "That makes room for the next move.", after: out ? "Home!" : "Out of the way." }; }
/* ---- Stuck (Snake Drop, Colin 12/28): the moment a level can't be won any more, say so. Every board you can reach from
   the start is worked out once per level, a little at a time, so checking a move is instant. ---- */
let can = null, canFor = null, stuckT = 0;
function learn() { if (isB || REPLAY || canFor === level()) return; const L = canFor = level(), q = [Drop.start(L)], id = new Map([[Drop.key(q[0]), 0]]), from = [[]], good = []; can = null; let n = 0;
  (function some() { if (canFor !== L) return; const t = performance.now(); while (n < q.length && performance.now() - t < 7) { for (let d = 0; d < 4; d++) { const v = Drop.move(q[n], d); if (!v || v.dead) continue; if (v.won) { good.push(n); continue; } const k = Drop.key(v); let i = id.get(k); if (i == null) { i = q.length; id.set(k, i); q.push(v); from.push([]); } from[i].push(n); } n++; }
    if (n < q.length) return void setTimeout(some, 4);
    const ok = new Uint8Array(q.length), todo = [...good]; for (const i of good) ok[i] = 1; while (todo.length) for (const p of from[todo.pop()]) if (!ok[p]) { ok[p] = 1; todo.push(p); }
    can = (z) => { const i = id.get(Drop.key(z)); return i == null ? !!Drop.solve(z) : !!ok[i]; }; lookStuck(); })(); }
function lookStuck() { if (isB || REPLAY || !can || !s || s.solved || S.won || S.dead) return; const was = s.stuck;
  if (can(S)) { if (was) { s.stuck = null; render(); } return; }
  let i = past.length - 1; while (i >= 0 && !can(past[i])) i--; s.stuck = { back: i < 0 ? 0 : past.length - i, shut: was?.shut ?? false }; if (!was) { haptic("warn"); s.hint = null; } render(); }
const soonStuck = () => { clearTimeout(stuckT); const at = S; stuckT = setTimeout(() => { if (S === at) lookStuck(); }, 260); };
const WAY = ["up", "right", "down", "left"];
function dropHint() { let b = 0, r = atStart() ? [...level().solution].map(Number) : Drop.solve(S);
  // Stuck: the fewest moves back to a board that can still be finished (if one can, every earlier one can too).
  if (!r && !(past.length && Drop.solve(past[0]))) return { stuck: 1, restart: true, k: "Start again", title: "You can't finish from here", body: "The wrong turn was a long way back. Start this level again and Hint will help from the first move.", level: 1 };
  if (!r) { let lo = 0, hi = past.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (Drop.solve(past[mid])) lo = mid; else hi = mid - 1; } b = past.length - lo;
    return { stuck: b, k: "Go back", title: "You can't finish from here", body: `Go back ${b === 1 ? "one move" : `${b} moves`} and it works again.`, level: 1 }; }
  const dirs = [], dots = []; let z = S, ate = null; for (const d of r) { const n = Drop.move(z, d); dirs.push(d); if (dots.length < 7) dots.push(n.snake[0]); if (n.fruit.length < z.fruit.length) ate = z.fruit.find((f) => !n.fruit.includes(f)); z = n; if (ate != null || n.won) break; }
  let q = z, goal = ate ?? (z.won ? S.exit : null); if (goal == null) for (const d of r.slice(dirs.length)) { const n = Drop.move(q, d); if (n.fruit.length < q.fruit.length) { goal = q.fruit.find((f) => !n.fruit.includes(f)); break; } q = n; } goal ??= S.exit;
  const isExit = goal === S.exit, there = ate != null || z.won; return { dirs, ring: { c: goal }, trail: dots, k: isExit ? "To the way out" : "Next fruit", level: 1,
    nudge: isExit ? "Head for the way out." : S.fruit.length > 1 ? "Go for this fruit next." : "Go for the last fruit.", title: `Start by going ${WAY[dirs[0]]}.`,
    body: dirs.length > 7 ? `It takes ${dirs.length} moves. The dots show the first few; Show me plays them all.` : there ? `Follow the dots ${isExit ? "to the way out" : "to the fruit"}.` : "Follow the dots. They set up the rest of the way.", after: ate != null ? "Got it! You're longer now." : "That's the first part. Ask again for the rest." }; }
function openHint() { if (s.solved || s.pausedAt || !idle()) return; if (s.stuck) { s.stuck.shut = false; return render(); } if (s.hint) { s.hint = null; return render(); }
  s.hints = (s.hints ?? 0) + 1 / 3; s.hint = isB ? burrowHint() : dropHint(); hintStep(s, 1, s.hint.k); render(); }
function advanceHint() { const h = s.hint; if (!h || play.length) return;
  if (h.restart) { S = E.start(level()); past = []; vis = {}; s.hint = null; return render(); }
  if (h.stuck) { for (let i = 0; i < h.stuck; i++) undo(true); s.hint = null; return render(); }
  if (h.level === 3) { s.hint = null; return render(); }
  s.hints = (s.hints ?? 0) + 1 / 3;
  if (h.level === 1) { h.level = 2; hintStep(s, 2); return render(); }
  hintStep(s, 3); if (isB) { const m = h.move; past.push(Burrows.copy(S)); play = [...m.steps.map(([e, c]) => ({ id: m.id, e, c })), ...(m.exit != null ? [{ id: m.id, e: m.e, c: m.exit, out: true }] : [])]; } else play = h.dirs.map((d) => ({ d }));
  h.busy = true; render(); afterPlay = () => { if (s.hint !== h || s.solved) return; h.busy = false; h.level = 3; render(); }; wake(); }

function undo(quiet) { if (falling || !past.length || s.solved) return; if (quiet !== true) { haptic("tap"); s.hint = null; } play = []; going = []; pops = []; frames = []; drag = null; afterPlay = null; const was = S; S = past.pop(); vis = {};
  if (!isB) { if (!was.won) glide(was.snake, S.snake, "s"); } else for (const k of S.snakes) glide(was.snakes.find((z) => z.id === k.id)?.cells, k.cells, k.id); lookStuck(); render(); wake(); }

function render() { showHintsUsed(s.solved ? 0 : s.hints); const h = s.hint;
  ring = h && h.level < 3 && !h.busy ? h.ring ?? null : null; trail = h && h.level === 2 && !h.busy ? h.trail ?? null : null;
  $("count").textContent = isB ? `${S.gone} of ${level().holes.length} home` : S.fruit.length ? `${S.fruit.length} fruit left` : "Way out is open";
  $("hintBtn").classList.toggle("pressed", !!h); $("hint").hidden = !h;
  if (h) { const [title, body, next] = h.stuck ? [h.title, h.body, isB ? "Undo a move" : h.restart ? "Start again" : "Go back"] : h.level === 1 ? [h.nudge, "", "Explain"] : h.level === 2 ? [h.title, h.body, "Show me"] : [h.after, "", "Done"];
    $("hintStep").textContent = h.stuck ? "Hint" : ["Nudge", "Explain", "Show me"][h.level - 1]; $("hintChip").hidden = true; [1, 2, 3].forEach((k) => $("d" + k).classList.toggle("on", h.level >= k));
    $("hintTitle").textContent = title; $("hintBody").textContent = body; $("hintBody").hidden = !body; $("hintNextLabel").textContent = next; }
  if (!isB) { const k = s.stuck; $("stuck").hidden = !k || k.shut; $("count").classList.toggle("bad", !!k); if (k) { $("count").textContent = "Stuck!"; $("stuckBack").hidden = !k.back; $("stuckBack").textContent = k.back === 1 ? "Go back 1 move" : `Go back ${k.back} moves`; $("stuckText").textContent = k.back ? "There's no way to finish from here." : "There's no way to finish from here. The wrong turn was a long way back."; } }
  $("rules").hidden = !s.rules; $("settings").hidden = !s.settingsOpen; document.querySelectorAll("[data-set]").forEach((b) => b.setAttribute("aria-checked", String(!!settings[b.dataset.set])));
  $("timer").classList.toggle("notime", !settings.timer); $("paused").hidden = !s.pausedAt; if (s.pausedAt) $("pausedText").textContent = `${$("sub").textContent} · ${fmt(s.pausedAt - s.started)}`; wake(); }

/* ---- drawing ---- */
const rr = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.abs(k); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a))})`; };
const label = (t, x, y, s, f = '#2A211B') => { g.fillStyle = f; g.font = `700 ${s}px Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + s * .05); };
const soft = v => v.soft ? 1 - (1 - v.t) ** 1.8 : v.t;
function pts(cells, v) { const t = v ? soft(v) : 1; return cells.map((c, i) => { const b = xy(c); if (!v || t >= 1 || v.from[i] == null) return b; const a = xy(v.from[i]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }); }
// The stretch of path P from a to b (in squares). .nose = a point half a square behind the head, for the way it faces.
function part(P, a, b, tailLeads) { const n = P.length - 1, at = s => { s = Math.max(0, Math.min(n, s)); const i = Math.min(n, Math.floor(s)), j = Math.min(n, i + 1), f = s - i; return [P[i][0] + (P[j][0] - P[i][0]) * f, P[i][1] + (P[j][1] - P[i][1]) * f]; };
  const o = [at(a)]; for (let i = Math.floor(a) + 1; i < b; i++) if (i - a > .02 && b - i > .02) o.push(P[i]); if (b - a > .001) o.push(at(b)); const nose = at(tailLeads ? b - .5 : a + .5); if (tailLeads) o.reverse(); o.nose = nose; return o; }
function body(cells, v) { const n = cells.length; if (!v || v.t >= 1 || v.e === undefined) { const p = pts(cells, v); return part(p, 0, n - 1); }
  const o = 1 - soft(v), P = (v.e ? [cells.at(-1), ...[...v.from].reverse()] : [cells[0], ...v.from]).map(xy); return part(P, o, Math.min(P.length - 1, n - 1 + o), v.e); }
function line(p, w, col) { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) { const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); g.arcTo(...p[i], ...p[i + 1], Math.min(u * .34, d(p[i], p[i - 1]), d(p[i], p[i + 1]))); }
  if (p.length === 1) g.lineTo(p[0][0] + .01, p[0][1]); else g.lineTo(...p.at(-1)); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.stroke(); }
function snake(p, col, inner, face, ice, sad, fat = 1) { if (!p.length) return; const w = u * .72 * fat;
  g.save(); g.translate(0, u * .07); line(p, w, 'rgba(42,33,27,.2)'); g.restore();
  line(p, w, mix(col, -.18)); g.save(); g.translate(0, -u * .03); line(p, w * .9, col);
  if (inner) line(p, w * .42, inner); else { g.setLineDash([.01, u * .5]); g.lineDashOffset = -u * .5; line(p.slice(0), w * .3, mix(col, .28)); g.setLineDash([]); } g.restore();
  if (face) { const [hx, hy] = p[0], n = p.nose || p[1] || [hx, hy + 1], d = Math.hypot(hx - n[0], hy - n[1]) || 1, fx = (hx - n[0]) / d, fy = (hy - n[1]) / d;
    g.beginPath(); g.arc(hx, hy - u * .03, w * .5, 0, 7); g.fillStyle = col; g.fill();
    // The face always looks at you the right way up (Colin 12/28: going up used to turn the smile into a frown). It leans the
    // way the snake is going. Smile = fine; frown and crossed eyes = hurt, or stuck.
    const X = hx + fx * u * .1, Y = hy - u * .1 + fy * u * .07, dark = '#2A211B'; g.lineCap = 'round'; g.strokeStyle = dark;
    for (const s of [-1, 1]) { const ex = X + s * u * .135; g.beginPath(); g.arc(ex, Y, u * .115, 0, 7); g.fillStyle = '#fff'; g.fill(); if (sad) { const r = u * .055; g.lineWidth = Math.max(1.5, u * .045); g.beginPath(); g.moveTo(ex - r, Y - r); g.lineTo(ex + r, Y + r); g.moveTo(ex + r, Y - r); g.lineTo(ex - r, Y + r); g.stroke(); } else { g.beginPath(); g.arc(ex + fx * u * .045, Y + fy * u * .045, u * .06, 0, 7); g.fillStyle = dark; g.fill(); } }
    const my = Y + u * (sad ? .245 : .18); g.beginPath(); g.moveTo(X - u * .1, my); g.quadraticCurveTo(X, my + u * (sad ? -.1 : .11), X + u * .1, my); g.lineWidth = Math.max(1.5, u * .045); g.stroke(); }
  if (ice) { g.globalAlpha = .62; line(p, w * 1.08, '#D9F1FF'); g.globalAlpha = 1; g.save(); g.translate(-u * .1, -u * .14); line(p, u * .05, 'rgba(255,255,255,.95)'); g.restore(); badge(p[p.length >> 1], ice); } }
function badge([x, y], n) { g.beginPath(); g.arc(x, y, u * .24, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#5CA9D6'; g.stroke(); label(n, x, y, u * .3, '#1F5F88'); }
function hole([x, y], col, k = 1, ice = 0) { const r = u * .44 * k; if (r <= 0) return; g.beginPath(); g.arc(x, y + u * .04, r, 0, 7); g.fillStyle = mix(col, -.3); g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill();
  g.lineWidth = r * .16; g.strokeStyle = mix(col, .38); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .66, y + Math.sin(a) * r * .66); g.lineTo(x + Math.cos(a + .18) * r * .88, y + Math.sin(a + .18) * r * .88); g.stroke(); }
  g.beginPath(); g.arc(x, y, r * .58, 0, 7); g.fillStyle = '#2B1E1A'; g.fill(); g.beginPath(); g.arc(x, y + r * .14, r * .46, 0, 7); g.fillStyle = '#150E0C'; g.fill();
  if (ice) { g.beginPath(); g.arc(x, y, r * 1.04, 0, 7); g.fillStyle = 'rgba(214,240,255,.72)'; g.fill(); badge([x, y], ice); } }
function dots(list) { list.forEach((c, i) => { const [x, y] = xy(c), k = .1 + .03 * Math.sin(now / 160 - i); g.beginPath(); g.arc(x, y, u * (k + .05), 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, u * k, 0, 7); g.fillStyle = '#2F6FD6'; g.fill(); }); }

const blend = (a, b, k) => { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = f(a), B = f(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k))})`; };
function wave(c) { if (!party || calm) return 0; const a = party.c, d = Math.hypot(c % S.w - a % S.w, (c / S.w | 0) - (a / S.w | 0)), z = party.t * 13 - d; return z > 0 && z < 3 ? Math.sin(z / 3 * Math.PI) : 0; }
// Holes with a snake on its way in: they swell a little, then close up behind it with a ring.
function holes() { for (const m of going) { const q = m.q, k = q ? 1 + .14 * Math.sin(Math.min(1, q * 2.5) * Math.PI) - Math.max(0, (q - .3) / .7) ** 2 * 1.02 : 1 + .06 * Math.sin(m.p * 1.6); hole(xy(m.hole), m.ring, k);
  if (q) { const [x, y] = xy(m.hole); g.globalAlpha = 1 - q; g.beginPath(); g.arc(x, y, u * (.45 + q * .45), 0, 7); g.lineWidth = u * .1 * (1 - q) + .5; g.strokeStyle = m.ring; g.stroke(); g.globalAlpha = 1; } } }
function slurp() { for (const m of going) { if (m.q) continue; const P = m.path.map(xy), end = P.length - 1 - m.p; if (end <= 0) continue; const a = Math.max(0, m.s0 - m.p); snake(part(P, a, end), m.col, null, m.p < m.s0 + .15, 0, false, Math.min(1, .3 + .7 * end)); } }
const fx = $("fx").getContext("2d"); let wet = false;
function confetti() { if (!bits.length && !wet) return; const el = $("fx"), r = el.getBoundingClientRect(), q = cv.getBoundingClientRect(), z = r.width / el.clientWidth || 1, d = Math.min(devicePixelRatio || 1, 2), w = el.clientWidth, h = el.clientHeight;
  if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) { el.width = Math.round(w * d); el.height = Math.round(h * d); }
  const g = fx; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.translate((q.left - r.left) / z, (q.top - r.top) / z); wet = bits.length > 0;
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.globalAlpha = Math.min(1, (b.life - b.t) * 3); g.fillStyle = b.c; if (b.round) { g.beginPath(); g.arc(0, 0, b.w / 2, 0, 7); g.fill(); } else { g.scale(1, Math.cos(b.r * 1.7)); g.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * .66); } g.restore(); } }

// A thick frame, so it's plain you can't leave the board (Colin 12/28).
function frame(dark, light) { const t = 7, w = u * S.w, h = u * S.h, r = u * .3; g.beginPath(); g.roundRect(ox - 4 - t / 2, oy - 4 - t / 2, w + 8 + t, h + 8 + t, r + t / 2); g.lineWidth = t; g.strokeStyle = dark; g.stroke();
  g.beginPath(); g.roundRect(ox - 4 - t + 1.5, oy - 4 - t + 1.5, w + 8 + 2 * t - 3, h + 8 + 2 * t - 3, r + t - 1); g.lineWidth = 2; g.strokeStyle = light; g.stroke(); }
function drawBurrows() { const w = S.w, h = S.h, wall = new Set(S.walls);
  rr(ox - 4, oy - 4, u * w + 8, u * h + 8, u * .3, '#CDB899'); 
  for (let c = 0; c < w * h; c++) { const x = ox + (c % w) * u, y = oy + (c / w | 0) * u; if (wall.has(c)) continue; const k = wave(c); rr(x + 1 - k * 2, y + 1 - k * u * .16, u - 2 + k * 4, u - 2 + k * 4, u * .14, k > .02 ? blend('#EADBC2', '#FFE9A8', k) : '#EADBC2'); }
  for (const c of wall) { const x = ox + (c % w) * u, y = oy + (c / w | 0) * u; rr(x + 1, y + 3, u - 2, u - 3, u * .16, '#5F636B'); rr(x + 1, y, u - 2, u - 5, u * .16, '#888D96'); rr(x + u * .13, y + u * .1, u * .74, u * .68, u * .1, '#969BA4'); }
  for (const o of S.holes) hole(xy(o.c), COL[o.col], 1, Burrows.frozen(S, o) ? o.ice - S.gone : 0);
  holes();
  const stone = (c, k, n) => { const [x, y] = xy(c), s = u * .9 * k; g.globalAlpha = Math.min(1, k); rr(x - s / 2, y - s / 2 + 2, s, s, u * .18, '#A39A8E'); rr(x - s / 2, y - s / 2 - 1, s, s - 3, u * .18, '#DAD3C9'); if (n) label(n, x, y - 1, u * .42); g.globalAlpha = 1; };
  for (const t of S.stones) if (S.gone < t.n) stone(t.c, 1, t.n - S.gone);
  for (const p of pops) { g.globalAlpha = 1 - p.t; const [x, y] = xy(p.c); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, d = p.t * u * .6; rr(x + Math.cos(a) * d - u * .1, y + Math.sin(a) * d - u * .1, u * .2, u * .2, 3, '#A39B93'); } g.globalAlpha = 1; }
  for (const k of S.snakes) { const p = body(k.cells, vis[k.id]); snake(p, COL[k.cols[0]], k.cols[1] && COL[k.cols[1]], true, Burrows.frozen(S, k) ? k.ice - S.gone : 0);
    if (!Burrows.frozen(S, k)) { const [x, y] = p.at(-1); g.beginPath(); g.arc(x, y - u * .03, u * .15, 0, 7); g.lineWidth = u * .06; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); }
    if (drag?.id === k.id || ring?.id === k.id) { const [x, y] = (drag?.id === k.id ? drag.e : ring.e) ? p.at(-1) : p[0]; g.beginPath(); g.arc(x, y, u * .5 + Math.sin(now / 150) * 2, 0, 7); g.lineWidth = 3; g.strokeStyle = '#2F6FD6'; g.stroke(); } }
  slurp();
  if (trail) dots(trail); }
function drawDrop() { const w = S.w, h = S.h, bw = u * w, bh = u * h; g.save(); g.beginPath(); g.roundRect(ox - 4, oy - 4, bw + 8, bh + 8, u * .35); g.clip();
  const sky = g.createLinearGradient(0, oy, 0, oy + bh); sky.addColorStop(0, '#8CCBF5'); sky.addColorStop(1, '#E9F6FD'); g.fillStyle = sky; g.fillRect(ox - 4, oy - 4, bw + 8, bh + 8);
  g.fillStyle = 'rgba(255,241,184,.6)'; g.beginPath(); g.arc(ox + bw * .84, oy + bh * .13, u * .6, 0, 7); g.fill();
  for (const [col, y, a] of [['#B9DFC4', .62, .1], ['#9ACFA6', .74, .07]]) { g.fillStyle = col; g.beginPath(); g.moveTo(ox - 4, oy + bh + 9); for (let i = 0; i <= 20; i++) g.lineTo(ox - 4 + (bw + 8) * i / 20, oy + bh * (y + Math.sin(i * .55 + y * 20) * a)); g.lineTo(ox + bw + 9, oy + bh + 9); g.fill(); }
  if (party && !calm) { const [x, y] = xy(party.c), k = Math.min(1, party.t * 1.1); g.globalAlpha = 1 - k; const gl = g.createRadialGradient(x, y, 0, x, y, u * (1 + k * 9)); gl.addColorStop(0, '#FFF3B0'); gl.addColorStop(.7, 'rgba(255,236,150,.75)'); gl.addColorStop(1, 'rgba(255,236,150,0)'); g.fillStyle = gl; g.fillRect(ox - 4, oy - 4, bw + 8, bh + 8); g.globalAlpha = 1; }
  if (S.won) holes(); else if (S.exit >= 0) { const [x, y] = xy(S.exit), open = !S.fruit.length; if (open) hole([x, y], '#F0B411', 1 + Math.sin(now / 200) * .05); else { rr(x - u * .5, y - u * .5, u, u, u * .16, '#6F665C'); rr(x - u * .5, y - u * .5, u, u * .9, u * .16, '#A79C90'); rr(x - u * .36, y - u * .38, u * .72, u * .66, u * .1, '#948A7E'); badge([x, y - u * .05], S.fruit.length); } } // shut = a solid stone block
  for (const c of S.ground) { const x = ox + (c % w) * u, y = oy + (c / w | 0) * u - (S.ground.has(c - w) ? 0 : wave(c) * u * .1), low = oy + (c / w | 0) * u + u - y, top = !S.ground.has(c - w), lf = c % w > 0 && S.ground.has(c - 1), rt = c % w < w - 1 && S.ground.has(c + 1), bt = S.ground.has(c + w), r = u * .22;
    g.beginPath(); g.roundRect(x - .5, y - .5, u + 1, low + 1, [top && !lf ? r : 0, top && !rt ? r : 0, !bt && !rt ? r : 0, !bt && !lf ? r : 0]); g.fillStyle = '#A8714A'; g.fill();
    g.fillStyle = '#8F5C3A'; const k = c * 7 % 5; g.beginPath(); g.ellipse(x + u * (.25 + k * .1), y + u * .66, u * .1, u * .06, 0, 0, 7); g.fill();
    if (top) { g.beginPath(); g.roundRect(x - .5, y - .5, u + 1, u * .3, [lf ? 0 : r, rt ? 0 : r, u * .1, u * .1]); g.fillStyle = '#4FA454'; g.fill(); g.fillStyle = '#7CC67A'; g.fillRect(x + (lf ? -.5 : r), y + 1, u - (lf ? -1 : r) - (rt ? 0 : r), u * .08); } }
  for (const c of S.thorn) { const [x, y] = xy(c); g.fillStyle = '#6B2F5B'; for (const [dx, k] of [[-.27, .75], [.27, .75], [0, 1]]) { g.beginPath(); g.moveTo(x + (dx - .2) * u, y + u * .5); g.lineTo(x + dx * u, y + u * (.5 - .85 * k)); g.lineTo(x + (dx + .2) * u, y + u * .5); g.fill(); g.fillStyle = '#8C4378'; } }
  for (const c of S.fruit) { const [x, y0] = xy(c), y = y0 + Math.sin(now / 350 + c) * u * .02; g.fillStyle = '#C9333A'; g.beginPath(); g.arc(x - u * .1, y + u * .05, u * .25, 0, 7); g.arc(x + u * .1, y + u * .05, u * .25, 0, 7); g.fill(); g.fillStyle = '#EE5A5F'; g.beginPath(); g.arc(x - u * .12, y, u * .16, 0, 7); g.fill(); g.strokeStyle = '#6B4226'; g.lineWidth = u * .06; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - u * .14); g.lineTo(x + u * .04, y - u * .32); g.stroke(); g.fillStyle = '#4FA454'; g.beginPath(); g.ellipse(x + u * .16, y - u * .28, u * .13, u * .07, -.5, 0, 7); g.fill(); }
  pts(S.crates, vis.b).forEach(([x, y]) => { const s = u * .94; rr(x - s / 2, y - s / 2, s, s, u * .1, '#A9692B'); rr(x - s * .4, y - s * .4, s * .8, s * .8, u * .05, '#E0A253'); g.strokeStyle = '#A9692B'; g.lineWidth = u * .1; g.beginPath(); g.moveTo(x - s * .36, y + s * .36); g.lineTo(x + s * .36, y - s * .36); g.stroke(); });
  if (S.won && going.length) slurp(); else if (!S.won || vis.s?.t < 1) { const p = body(S.snake, vis.s), q = Math.sin(land * Math.PI) * land; p.forEach(z => z[1] += q * u * .05); snake(p, '#2F6FD6', null, true, 0, S.dead || !!s.stuck, 1 + q * .12); } if (ring?.c != null) { const [x, y] = xy(ring.c); g.beginPath(); g.arc(x, y, u * .5 + Math.sin(now / 150) * 2, 0, 7); g.lineWidth = 3; g.strokeStyle = '#2F6FD6'; g.stroke(); } if (trail) dots(trail); g.restore(); frame('#6B4A32', '#8F6A4C'); }


/* ---- every frame ---- */
function loop(t) { const dt = Math.max(0, Math.min(50, t - last)); last = t; now = calm ? 0 : t; if (!moving() && t > until) { running = false; } else requestAnimationFrame(loop); if (!W) return;
  carry = 0; let hit = false; for (const k in vis) { const v = vis[k]; if (v.t < 1) { v.t += dt / v.dur; if (v.t >= 1) { carry = Math.max(carry, (v.t - 1) * v.dur); v.t = 1; if (k === "s" && !v.back) hit = true; } } } if (hit) { landed(); if (!isB && !frames.length) soonStuck(); }
  for (const m of going) if (m.p < m.path.length - 1) m.p += dt / 62 * Math.min(1.7, .75 + m.p * .22); else { if (!m.q) { haptic("thud"); render(); } m.q += Math.max(dt, .01) / 300; } going = going.filter((m) => m.q < 1); pops.forEach((p) => (p.t += dt / 420)); pops = pops.filter((p) => p.t < 1);
  if (party) party.t += dt / 1000; land = Math.max(0, land - dt / 240); const sec = dt / 1000; for (const b of bits) { b.t += sec; b.vy += u * 15 * sec; b.vx *= 1 - 1.2 * sec; b.x += b.vx * sec; b.y += b.vy * sec; b.r += b.s * sec; } bits = bits.filter((b) => b.t < b.life);
  if (drag) follow();
  if (play.length) { if (!isB) { if (!frames.length && (!vis.s || vis.s.t >= 1)) { const rest = play.slice(1), d = play[0].d, keepHint = s.hint, done = afterPlay; play = []; turn(d); play = rest; s.hint = keepHint; afterPlay = done; render(); } }
    else { const m = play[0], i = S.snakes.findIndex((k) => k.id === m.id); if (i < 0) play = []; else if (settled(m.id)) { play.shift(); m.out ? home(i, m.e, m.c) : slide(i, m.e, m.c, !play.length); } } }
  else if (afterPlay && idle()) { const f = afterPlay; afterPlay = null; f(); }
  if (!s.solved && (isB ? !S.snakes.length : S.won) && going.every((m) => m.q > .35) && (isB || party0 === S.exit && !(vis.s?.t < 1))) win();
  shake = Math.max(0, shake - dt / 250); g.clearRect(0, 0, W, H); g.save(); g.translate(Math.sin(shake * 18) * shake * 5, 0); isB ? (drawBurrows(), frame('#5F636B', '#888D96')) : drawDrop(); confetti(); g.restore(); }

/* ---- touch ---- */
const spot = (e) => { const r = cv.getBoundingClientRect(), z = r.width / W || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; }; let sw = null;
const locked = () => s.solved || s.pausedAt || REPLAY;
cv.addEventListener('pointerdown', e => { if (locked()) return; wake(); try { cv.setPointerCapture(e.pointerId); } catch {} const [x, y] = spot(e); if (play.length || s.hint?.busy) return; if (!isB) { sw = [x, y]; return; }
  let best = null, bd = u * 1.35; for (const k of S.snakes) k.cells.forEach(c => { const [a, b] = xy(c), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = k; } }); if (!best) return;
  if (Burrows.frozen(S, best)) { if (bd > u * .6) return; shake = calm ? 0 : 1; haptic("warn"); const n = best.ice - S.gone; return toast(`Frozen until ${n} more ${n === 1 ? "snake is" : "snakes are"} home`); }
  const d = c => { const [a, b] = xy(c); return Math.hypot(a - x, b - y); }; drag = { id: best.id, e: d(best.cells.at(-1)) < d(best.cells[0]) ? 1 : 0, x, y, x0: x, y0: y, ox: 0, oy: 0, trail: [], log: [[e.timeStamp, x, y]] }; });
cv.addEventListener('pointermove', e => { const [x, y] = spot(e); if (drag && !drag.up) { drag.x = x; drag.y = y; if (Math.hypot(x - drag.x0, y - drag.y0) > u * .18) drag.moved = true; drag.log.push([e.timeStamp, x, y]); if (drag.log.length > 12) drag.log.shift(); } if (sw) { const dx = x - sw[0], dy = y - sw[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) > 28 && !frames.length && (!vis.s || vis.s.t >= 1)) { turn(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0); sw = [x, y]; } } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { sw = null; if (!drag || drag.up) return; if (!drag.moved || n === 'pointercancel') return drag = null;
  // Speed over the last ~90 ms decides if it was a flick. Either way the snake finishes the trip.
  const old = drag.log.find(z => e.timeStamp - z[0] < 90), dt = old ? Math.max(8, e.timeStamp - old[0]) : 1, vx = old ? (drag.x - old[1]) / dt : 0, vy = old ? (drag.y - old[2]) / dt : 0;
  drag.up = true; if (Math.hypot(vx, vy) > .35) drag.flick = Math.abs(vx) > Math.abs(vy) ? Math.sign(vx) : Math.sign(vy) * S.w; });

for (const b of document.querySelectorAll("#pad [data-d]")) b.addEventListener("pointerdown", (e) => { e.preventDefault(); if (locked() || play.length || s.hint?.busy) return; turn(Number(b.dataset.d)); });
document.addEventListener("keydown", (e) => { if (locked()) return; const d = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key); if (d >= 0 && !isB && !play.length) { e.preventDefault(); turn(d); } if ((e.ctrlKey || e.metaKey) && e.key === "z") undo(); });

/* ---- the frame: the same buttons as every game ---- */
function picker() { const p = $("picker"); p.querySelectorAll("button, .lbl").forEach((b) => b.remove());
  for (const [name, pk] of Object.entries(PACKS)) { const l = document.createElement("span"); l.className = "lbl"; l.textContent = `${pk.difficulty}:`; l.style.marginLeft = "6px"; p.appendChild(l);
    pk.puzzles.forEach((_, i) => { const b = document.createElement("button"); b.textContent = i + 1; b.className = name === packName && i === idx ? "on" : ""; b.onclick = () => { $("won")?.remove(); load(i, name); }; p.appendChild(b); }); } }
$("backBtn").onclick = goHome; $("undoBtn").onclick = undo;
const openMore = moreMenu({ settingsNote: "Timer", onSettings: () => { s.settingsOpen = true; render(); },
  now: () => ({ ms: (s.pausedAt ?? Date.now()) - s.started, hints: s.hints ?? 0, hd: s.hd }),
  onRestart: restart });
$("settingsBtn").onclick = () => { s.settingsOpen = true; render(); }; $("restartBtn").onclick = () => openMore("confirm");
$("hintBtn").onclick = () => { haptic("pick"); openHint(); }; $("hintClose").onclick = () => { play = []; afterPlay = null; s.hint = null; render(); }; $("hintNext").onclick = () => { haptic("pick"); advanceHint(); };
if (!isB) { $("stuckBack").onclick = () => { haptic("pick"); for (let n = s.stuck?.back ?? 0; n > 0; n--) undo(true); }; $("stuckOver").onclick = () => { haptic("pick"); restart({ ms: (s.pausedAt ?? Date.now()) - s.started, hints: s.hints ?? 0, hd: s.hd }); }; $("stuckClose").onclick = () => { if (s.stuck) s.stuck.shut = true; render(); }; }
$("rulesBtn").onclick = () => { s.rules = true; render(); };
document.querySelectorAll("#rules [data-close]").forEach((b) => (b.onclick = () => { s.rules = false; render(); }));
document.querySelectorAll("#settings [data-close]").forEach((b) => (b.onclick = () => { s.settingsOpen = false; render(); }));
document.querySelectorAll("[data-set]").forEach((b) => (b.onclick = () => { settings[b.dataset.set] = !settings[b.dataset.set];
  try { localStorage.setItem("solvebuddy.settings", JSON.stringify({ ...JSON.parse(localStorage.getItem("solvebuddy.settings") || "{}"), [b.dataset.set]: settings[b.dataset.set] })); } catch {} render(); }));
function pause() { if (s.solved || s.pausedAt || REPLAY) return; drag = null; s.pausedAt = Date.now(); persist(); render(); }
$("timer").onclick = pause; $("resumeBtn").onclick = () => { if (!s.pausedAt) return; s.started += Date.now() - s.pausedAt; s.pausedAt = null; render(); };
document.addEventListener("visibilitychange", () => document.hidden && pause());
// The half-done level is saved twice a second, with the last 20 undo steps (Snake Drop: every move). Back at the start = nothing to save.
function persist() { if (!s || s.solved || REPLAY || S.dead || S.won || (isB && !S.snakes.length)) return;
  if (atStart()) return void (savedGame(GAME, packName, idx + 1) && clearSaved(GAME, packName, idx + 1));
  saveGame(GAME, packName, { p: idx + 1, board: keep(S), undo: past.slice(-20).map(keep), ...(isB ? {} : { path: [...past.slice(1), S].map((z) => z.d ?? "x").join("") }), ms: (s.pausedAt ?? Date.now()) - s.started, hints: s.hints ?? 0, hd: s.hd }); }
setInterval(() => { if (s && !s.solved && !s.pausedAt && !REPLAY) $("time").textContent = fmt(Date.now() - s.started); persist(); }, 500);
addEventListener("pagehide", persist);

smoothClose(); openWipe();
replaySource(() => ({ board: keep(S), hint: { ...s.hint, busy: false } })); // hint replay (bridge.js, replay.js)
new ResizeObserver(size).observe($("stage"));
load(idx, packName, true);
if (REPLAY) startReplay((f, lv) => { S = back(f.board); past = []; vis = {}; s.hint = { ...f.hint, level: lv }; render(); });
globalThis.__snake = { get S() { return S; }, get s() { return s; }, get idle() { return idle() && !afterPlay; }, get running() { return running; }, get past() { return past; }, xy, size: () => u, level, get oy() { return oy; } }; // for the page checks
}
