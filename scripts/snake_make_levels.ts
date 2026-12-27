// Make the Snake Burrows and Snake Drop packs: 10 each of Easy, Medium and Hard for both (Colin 12/27). Every level is
// solved by the engine before it's kept. Overwrites the packs. ~3 minutes: node scripts/snake_make_levels.ts
import { spawn } from "node:child_process"; import { writeFileSync } from "node:fs";
import { Burrows } from "../engine/burrows/burrows.ts"; import { Drop } from "../engine/snakedrop/snakedrop.ts";
let seed = 1; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const ri = (a: number, b: number) => a + Math.floor(R() * (b - a + 1)), pick = (a: any[]) => a[Math.floor(R() * a.length)];
const shuf = (a: any[]) => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COL = ["red", "blue", "green", "yellow", "purple", "orange", "pink", "teal"];

function burrow(o: any): any { const { w, h } = o, N = w * h, use = new Uint8Array(N), walls: number[] = [], stones: any[] = [];
  const put = (list: any[], f: any) => { for (let t = 0; t < 40; t++) { const x = ri(0, w - 1), y = ri(1, h - 2), a = y * w + x, b = y * w + w - 1 - x; if (use[a] || use[b]) continue; use[a] = use[b] = 1; list.push(f(a)); if (b !== a) list.push(f(b)); return; } };
  for (let i = 0; i < o.walls; i++) put(walls, (c: number) => c);
  for (let i = 0; i < o.stones; i++) { const n = ri(1, Math.max(1, o.snakes - 2)); put(stones, (c: number) => ({ c, n })); }
  const cols = shuf(COL).slice(0, Math.min(8, o.snakes + (o.doubles || 0))), snakes: any[] = [];
  for (let i = 0; i < o.snakes; i++) { let ok = false; const L = ri(o.len[0], o.len[1]);
    for (let t = 0; t < 60 && !ok; t++) { let c = ri(0, N - 1); if (use[c]) continue; const a = [c]; 
      while (a.length < L) { const n = Burrows.nbrs({ w, h }, a.at(-1)).filter(q => !use[q] && !a.includes(q)); if (!n.length) break; const st = a.length > 1 ? a.at(-1) * 2 - a.at(-2) : -1; a.push(n.includes(st) && R() < .65 ? st : pick(n)); }
      if (a.length === L) { a.forEach(q => use[q] = 1); snakes.push({ cells: a, cols: [cols[i]] }); ok = true; } } if (!ok) return null; }
  for (let i = 0; i < (o.doubles || 0); i++) snakes[i].cols.push(cols[o.snakes + i]);
  const holes: any[] = []; for (const col of snakes.flatMap(s => s.cols)) { const free = [...Array(N).keys()].filter(c => !use[c] && (c < w || c >= N - w || c % w === 0 || c % w === w - 1)); if (!free.length) return null; const c = pick(free); use[c] = 1; holes.push({ c, col }); }
  const total = holes.length; for (let i = 0; i < (o.iceS || 0); i++) snakes.at(-1 - i).ice = ri(1, total - 3); for (let i = 0; i < (o.iceH || 0); i++) holes[(o.doubles || 0) + i].ice = ri(1, total - 2);
  return { w, h, walls, stones, holes, snakes }; }

function drop(o: any): any { const { w, h } = o, g = Array.from({ length: h }, () => Array(w).fill('.')); const gy = h - 2; const gap = o.gap ? ri(3, w - 3 - o.gap) : -1;
  for (let x = 0; x < w; x++) if (!(o.gap && x >= gap && x < gap + o.gap)) { g[gy][x] = g[gy + 1][x] = '#'; }
  for (let i = 0; i < o.plats; i++) { const L = ri(1, 4), x = ri(0, w - L), y = ri(2, h - 4), t = R() < .35 ? 2 : 1; for (let a = 0; a < L; a++) for (let b = 0; b < t; b++) g[y + b][x + a] = '#'; }
  const air = () => { for (let t = 0; t < 99; t++) { const x = ri(0, w - 1), y = ri(1, h - 3); if (g[y][x] === '.') return [x, y] as [number, number]; } return null; };
  const top = () => { for (let t = 0; t < 99; t++) { const p = air(); if (p && g[p[1] + 1][p[0]] === '#') return p; } return null; };
  const sy = h - 3, sx = ri(0, 1); const sn: number[] = []; for (let i = 0; i < 3; i++) { if (g[sy][sx + i] !== '.' || g[sy + 1][sx + i] !== '#') return null; sn.unshift(sy * w + sx + i); g[sy][sx + i] = 's'; }
  for (const [ch, n, f] of [['O', 1, top], ['*', o.fruit, air], ['^', o.thorns || 0, top], ['B', o.crates || 0, top]] as any) for (let i = 0; i < n; i++) { const p = f(); if (!p) return null; g[p[1]][p[0]] = ch; }
  const map = g.map(r => r.join('').replaceAll('s', '.')); const ex = map.findIndex(r => r.includes('O')); if (ex > h - 5 && o.want > 12) return null; return { map, snake: sn }; }

// What each level is made of, easiest first (index 0–29 = Easy 1 … Hard 10).
const b = (w: number, h: number, snakes: number, len: number[], walls: number, stones: number, doubles: number, iceS: number, iceH: number, aside: number, first = 1) => ({ w, h, snakes, len, walls, stones, doubles, iceS, iceH, aside, first });
const BURROWS = [
  b(5, 6, 3, [2, 3], 1, 0, 0, 0, 0, 0, 2), b(5, 6, 3, [3, 3], 1, 0, 0, 0, 0, 0), b(5, 7, 4, [2, 4], 2, 0, 0, 0, 0, 0), b(6, 7, 4, [3, 4], 3, 0, 0, 0, 0, 0), b(6, 7, 4, [3, 4], 2, 1, 0, 0, 0, 0),
  b(6, 7, 5, [3, 4], 2, 1, 0, 0, 0, 0), b(6, 7, 5, [3, 4], 2, 2, 0, 0, 0, 1), b(6, 7, 4, [3, 4], 2, 0, 1, 0, 0, 0), b(6, 8, 5, [3, 4], 3, 1, 1, 0, 0, 0), b(6, 8, 5, [3, 5], 3, 1, 1, 0, 0, 1),
  b(6, 8, 5, [3, 4], 3, 1, 1, 0, 0, 1), b(6, 8, 5, [3, 5], 3, 1, 0, 1, 0, 1), b(6, 8, 5, [3, 5], 3, 1, 1, 1, 0, 1), b(7, 8, 6, [3, 4], 4, 1, 1, 0, 0, 1), b(7, 8, 6, [3, 5], 4, 1, 1, 1, 0, 1),
  b(7, 8, 6, [3, 5], 4, 1, 0, 0, 1, 1), b(7, 8, 6, [3, 5], 4, 2, 1, 1, 0, 1), b(7, 8, 6, [3, 5], 4, 1, 1, 0, 1, 1), b(7, 9, 7, [3, 5], 5, 1, 1, 1, 0, 1), b(7, 9, 7, [3, 5], 5, 1, 1, 1, 1, 1),
  b(7, 8, 6, [3, 5], 4, 1, 1, 1, 0, 2), b(7, 9, 7, [3, 5], 5, 1, 1, 0, 1, 2), b(7, 9, 7, [3, 5], 5, 2, 1, 1, 0, 2), b(7, 9, 7, [3, 5], 5, 2, 1, 1, 1, 2), b(7, 8, 6, [3, 5], 4, 2, 2, 0, 1, 2),
  b(7, 9, 6, [3, 5], 6, 2, 2, 1, 1, 2), b(7, 9, 7, [3, 5], 6, 2, 1, 1, 1, 2), b(7, 9, 7, [3, 5], 6, 1, 1, 1, 1, 3), b(7, 9, 7, [3, 5], 5, 2, 1, 1, 1, 3), b(7, 9, 7, [3, 5], 6, 2, 1, 1, 1, 3)];
const d = (w: number, h: number, plats: number, fruit: number, gap: number, thorns: number, crates: number, want: number) => ({ w, h, plats, fruit, gap, thorns, crates, crate: crates > 0, want });
const DROP = [
  d(8, 8, 1, 1, 0, 0, 0, 8), d(8, 8, 2, 1, 0, 0, 0, 10), d(8, 8, 3, 2, 0, 0, 0, 12), d(8, 8, 3, 2, 2, 0, 0, 13), d(8, 8, 3, 2, 2, 0, 0, 15), d(8, 8, 4, 2, 2, 0, 0, 16), d(8, 8, 4, 2, 2, 0, 0, 17), d(8, 8, 4, 3, 2, 0, 0, 18), d(9, 9, 4, 2, 2, 0, 0, 19), d(9, 9, 4, 3, 2, 0, 0, 20),
  d(9, 9, 4, 2, 2, 1, 0, 20), d(9, 9, 5, 3, 2, 1, 0, 22), d(9, 9, 5, 3, 2, 1, 0, 23), d(8, 8, 4, 2, 2, 0, 1, 20), d(9, 9, 5, 3, 2, 2, 0, 24), d(9, 9, 5, 2, 2, 0, 1, 24), d(9, 9, 5, 3, 3, 2, 0, 26), d(9, 9, 5, 2, 2, 1, 1, 26), d(9, 9, 5, 3, 2, 2, 0, 28), d(9, 9, 5, 3, 2, 1, 1, 28),
  d(9, 9, 5, 3, 2, 2, 0, 30), d(9, 9, 5, 2, 2, 1, 1, 30), d(10, 10, 6, 3, 2, 2, 0, 32), d(10, 10, 6, 3, 3, 2, 1, 32), d(10, 10, 6, 3, 2, 2, 0, 35), d(10, 10, 6, 3, 2, 1, 1, 35), d(10, 10, 6, 4, 3, 2, 0, 37), d(10, 10, 6, 3, 3, 2, 1, 38), d(10, 10, 6, 4, 2, 2, 1, 40), d(10, 10, 6, 4, 3, 2, 1, 42)];

function makeBurrow(o: any, ms: number) { let best: any = null; const t = Date.now();
  while (Date.now() - t < ms || (!best && Date.now() - t < ms * 4)) { const L = burrow(o); if (!L) continue; const s = Burrows.start(L), first = s.snakes.filter((_: any, i: number) => Burrows.reach(s, i).exit).length;
    if (first > o.first) continue; const r = Burrows.solve(s, 300); if (!r || (o.aside === 0 && r.aside) || r.aside > o.aside + 1 || !Burrows.replay(L, r.log)) continue;
    const steps = r.log.reduce((n, m) => n + m.steps.length + 1, 0), score = -Math.abs(r.aside - o.aside) * 30 + steps - first * 5;
    if (!best || score > best.score) best = { score, L: { ...L, aside: r.aside, solution: r.log } }; }
  return best?.L; }
function makeDrop(o: any, ms: number) { let best: any = null; const t = Date.now();
  while (Date.now() - t < ms || (!best && Date.now() - t < ms * 4)) { const L = drop(o); if (!L) continue; const r = Drop.solve(Drop.start(L), 20000); if (!r || r.length > o.want + 3 || r.length < o.want * .6) continue;
    if (o.crate && Drop.solve(Drop.start({ ...L, map: L.map.map((q: string) => q.replace("B", ".")) }), 60000) !== null) continue; // its crate must matter
    const turns = r.filter((x, i) => i && x !== r[i - 1]).length, score = -Math.abs(r.length - o.want) + turns * .3; if (!best || score > best.score) best = { score, L: { ...L, moves: r.length, solution: r.join("") } }; }
  return best?.L; }

if (process.argv[2] === "job") { const [, , , game, list] = process.argv;
  for (const i of list.split(",").map(Number)) { seed = 1227 * (i + 1) + (game === "drop" ? 7 : 0); const L = game === "drop" ? makeDrop(DROP[i], 18000) : makeBurrow(BURROWS[i], 18000); console.log(JSON.stringify({ i, L })); } }
else { const N = 4, out: any = { burrows: [], drop: [] };
  await Promise.all(["burrows", "drop"].flatMap((g) => Array.from({ length: N }, (_, k) => new Promise<void>((done) => { const c = spawn(process.execPath, [import.meta.filename, "job", g, Array.from({ length: 30 }, (_, i) => i).filter((i) => i % N === k).join(",")]); let buf = "";
    c.stdout.on("data", (x) => (buf += x)); c.stderr.on("data", (x) => process.stderr.write(x)); c.on("close", () => { for (const l of buf.trim().split("\n")) { const { i, L } = JSON.parse(l); out[g][i] = L; if (!L) console.log("NONE", g, i); } done(); }); }))));
  for (const [g, game, label] of [["burrows", "burrows", (p: any) => `${p.w}×${p.h}`], ["drop", "snakedrop", (p: any) => `${p.map[0].length}×${p.map.length}`]] as any) ["Easy", "Medium", "Hard"].forEach((difficulty, k) => { const id = `${game}-${difficulty.toLowerCase()}`;
    writeFileSync(`packs/${id}.json`, JSON.stringify({ id, game, difficulty, sizeLabel: "", puzzles: out[g].slice(k * 10, k * 10 + 10).map((p: any, i: number) => ({ id: `${id}-${i + 1}`, ...p })) })); });
  console.log("burrows aside", out.burrows.map((p: any) => p?.aside).join(" "), "\ndrop moves", out.drop.map((p: any) => p?.moves).join(" ")); }
