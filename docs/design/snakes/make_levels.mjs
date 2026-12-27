// Finds levels for the snake mockups and proves each can be solved. node make_levels.mjs  -> levels.json
import fs from 'fs'; import vm from 'vm';
const m = { exports: {} }; vm.runInNewContext(fs.readFileSync(new URL('engine.js', import.meta.url), 'utf8'), { module: m, console, Date }); const { Burrows, Drop } = m.exports;
let seed = +(process.argv[2] || 7); const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)], shuf = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COL = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'teal'];

function burrow(o) { const { w, h } = o, N = w * h, use = new Uint8Array(N), walls = [], stones = [];
  const put = (list, f) => { for (let t = 0; t < 40; t++) { const x = ri(0, w - 1), y = ri(1, h - 2), a = y * w + x, b = y * w + w - 1 - x; if (use[a] || use[b]) continue; use[a] = use[b] = 1; list.push(f(a)); if (b !== a) list.push(f(b)); return; } };
  for (let i = 0; i < o.walls; i++) put(walls, c => c);
  for (let i = 0; i < o.stones; i++) { const n = ri(1, Math.max(1, o.snakes - 2)); put(stones, c => ({ c, n })); }
  const cols = shuf(COL).slice(0, Math.min(8, o.snakes + (o.doubles || 0))), snakes = [];
  for (let i = 0; i < o.snakes; i++) { let ok = false; const L = ri(o.len[0], o.len[1]);
    for (let t = 0; t < 60 && !ok; t++) { let c = ri(0, N - 1); if (use[c]) continue; const a = [c]; const dir = {}; 
      while (a.length < L) { const n = Burrows.nbrs({ w, h }, a.at(-1)).filter(q => !use[q] && !a.includes(q)); if (!n.length) break; const st = a.length > 1 ? a.at(-1) * 2 - a.at(-2) : -1; a.push(n.includes(st) && R() < .65 ? st : pick(n)); }
      if (a.length === L) { a.forEach(q => use[q] = 1); snakes.push({ cells: a, cols: [cols[i]] }); ok = true; } } if (!ok) return null; }
  for (let i = 0; i < (o.doubles || 0); i++) snakes[i].cols.push(cols[o.snakes + i]);
  const holes = []; for (const col of snakes.flatMap(s => s.cols)) { const free = [...Array(N).keys()].filter(c => !use[c] && (c < w || c >= N - w || c % w === 0 || c % w === w - 1)); if (!free.length) return null; const c = pick(free); use[c] = 1; holes.push({ c, col }); }
  const total = holes.length; for (let i = 0; i < (o.iceS || 0); i++) snakes.at(-1 - i).ice = ri(1, total - 3); for (let i = 0; i < (o.iceH || 0); i++) holes[(o.doubles || 0) + i].ice = ri(1, total - 2);
  return { w, h, walls, stones, holes, snakes }; }
const BL = [
  { new: 'Drag a snake by either end to the hole of its color', w: 5, h: 6, snakes: 3, len: [2, 3], walls: 1, stones: 0, aside: 0, first: 2 },
  { new: 'Some snakes have to wait their turn', w: 6, h: 7, snakes: 4, len: [3, 4], walls: 3, stones: 0, aside: 0, first: 1 },
  { new: 'Stones break after that many snakes are home', w: 6, h: 7, snakes: 5, len: [3, 4], walls: 2, stones: 2, aside: 1, first: 1 },
  { new: 'A striped snake has another one inside', w: 6, h: 8, snakes: 5, len: [3, 4], walls: 3, stones: 1, doubles: 1, aside: 1, first: 1 },
  { new: 'Frozen snakes thaw after that many are home', w: 7, h: 8, snakes: 6, len: [3, 5], walls: 4, stones: 1, iceS: 1, doubles: 1, aside: 1, first: 1 },
  { new: 'Holes can be frozen too', w: 7, h: 9, snakes: 7, len: [3, 5], walls: 5, stones: 2, doubles: 1, iceS: 1, iceH: 1, aside: 2, first: 1 }];
const out = { burrows: [], drop: [] };
for (const o of BL) { let best = null; const t = Date.now(); let tries = 0, ok = 0;
  while (Date.now() - t < 40000) { const L = burrow(o); tries++; if (!L) continue; const s = Burrows.start(L); const first = s.snakes.filter((_, i) => Burrows.reach(s, i).exit).length;
    if (first > o.first) continue; const r = Burrows.solve(s, 250); if (!r) continue; ok++; if (r.aside > o.aside + 1) continue;
    const steps = r.log.reduce((n, m) => n + m.steps.length + 1, 0), touch = r.log.length, score = -Math.abs(r.aside - o.aside) * 30 + steps - first * 5 + (first ? 0 : 3);
    if ((o.aside === 0 && r.aside) || !Burrows.replay(L, r.log)) continue; if (!best || score > best.score) best = { score, L, r, first, steps, touch }; }
  if (!best) { console.log('NONE', o.new, tries, ok); continue; } console.log('burrows', out.burrows.length + 1, 'tries', tries, 'ok', ok, 'aside', best.r.aside, 'steps', best.steps, 'first', best.first);
  out.burrows.push({ note: o.new, ...best.L, solution: best.r.log }); }

function drop(o) { const { w, h } = o, g = Array.from({ length: h }, () => Array(w).fill('.')); const gy = h - 2; const gap = o.gap ? ri(3, w - 3 - o.gap) : -1;
  for (let x = 0; x < w; x++) if (!(o.gap && x >= gap && x < gap + o.gap)) { g[gy][x] = g[gy + 1][x] = '#'; }
  for (let i = 0; i < o.plats; i++) { const L = ri(1, 4), x = ri(0, w - L), y = ri(2, h - 4), t = R() < .35 ? 2 : 1; for (let a = 0; a < L; a++) for (let b = 0; b < t; b++) g[y + b][x + a] = '#'; }
  const air = () => { for (let t = 0; t < 99; t++) { const x = ri(0, w - 1), y = ri(1, h - 3); if (g[y][x] === '.') return [x, y]; } return null; };
  const top = () => { for (let t = 0; t < 99; t++) { const p = air(); if (p && g[p[1] + 1][p[0]] === '#') return p; } return null; };
  const sy = h - 3, sx = ri(0, 1); const sn = []; for (let i = 0; i < 3; i++) { if (g[sy][sx + i] !== '.' || g[sy + 1][sx + i] !== '#') return null; sn.unshift(sy * w + sx + i); g[sy][sx + i] = 's'; }
  for (const [ch, n, f] of [['O', 1, top], ['*', o.fruit, air], ['^', o.thorns || 0, top], ['B', o.crates || 0, top]]) for (let i = 0; i < n; i++) { const p = f(); if (!p) return null; g[p[1]][p[0]] = ch; }
  const map = g.map(r => r.join('').replaceAll('s', '.')); const ex = map.findIndex(r => r.includes('O')); if (ex > h - 5 && o.want > 12) return null; return { map, snake: sn }; }
const DL = [
  { new: 'Eat all the fruit, then reach the way out', w: 8, h: 8, plats: 2, fruit: 1, want: 10 },
  { new: 'Gravity pulls you down when nothing holds you up', w: 8, h: 8, plats: 3, fruit: 2, gap: 2, want: 16 },
  { new: 'Longer snakes reach higher', w: 9, h: 9, plats: 4, fruit: 3, gap: 2, want: 22 },
  { new: 'Watch the thorns', w: 9, h: 9, plats: 5, fruit: 3, gap: 2, thorns: 2, want: 27 },
  { new: 'Crates can be pushed, and stood on', w: 9, h: 9, plats: 5, fruit: 2, gap: 2, thorns: 1, crates: 1, want: 30, crate: true },
  { new: 'All of it together', w: 10, h: 10, plats: 6, fruit: 3, gap: 3, thorns: 2, crates: 1, want: 38, crate: true }];
for (const o of DL) { let best = null; const t = Date.now(); let tries = 0;
  while (Date.now() - t < 40000) { const L = drop(o); tries++; if (!L) continue; const r = Drop.solve(Drop.start(L), 20000); if (!r || r.length > o.want + 3) continue;
    // Every item should matter: without its crate the level must be unsolvable or longer.
    if (o.crate) { const r2 = Drop.solve(Drop.start({ ...L, map: L.map.map(q => q.replace('B', '.')) }), 60000); if (r2 !== null) continue; }
    const turns = r.filter((d, i) => i && d !== r[i - 1]).length, score = -Math.abs(r.length - o.want) + turns * .3; if (!best || score > best.score) best = { score, L, r }; }
  if (!best) { console.log('NONE', o.new, tries); continue; } console.log('drop', out.drop.length + 1, 'tries', tries, 'moves', best.r.length); console.log(best.L.map.join('\n'));
  out.drop.push({ note: o.new, ...best.L, solution: best.r }); }
fs.writeFileSync(new URL('levels.json', import.meta.url), JSON.stringify(out));
