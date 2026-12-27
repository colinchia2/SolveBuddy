// Rules + solvers for the two snake mockups. Plain script: inlined in the page, and loaded by make_levels.mjs.
const Burrows = {
  // State: {w,h,gone, walls:[cell], stones:[{c,n}], holes:[{c,col,ice}], snakes:[{cells,cols:[outer,inner?],ice}]}
  start(L) { return { w: L.w, h: L.h, gone: 0, walls: L.walls, stones: L.stones, holes: L.holes.map(h => ({ ...h })),
    snakes: L.snakes.map((s, id) => ({ id, cells: [...s.cells], cols: [...s.cols], ice: s.ice || 0 })) }; },
  copy(s) { return { ...s, holes: s.holes.map(h => ({ ...h })), snakes: s.snakes.map(x => ({ ...x, cells: [...x.cells], cols: [...x.cols] })) }; },
  nbrs(s, c) { const x = c % s.w, y = c / s.w | 0, o = []; if (x) o.push(c - 1); if (x < s.w - 1) o.push(c + 1); if (y) o.push(c - s.w); if (y < s.h - 1) o.push(c + s.w); return o; },
  grid(s, skip = -1) { const g = new Uint8Array(s.w * s.h); for (const c of s.walls) g[c] = 1; for (const t of s.stones) if (s.gone < t.n) g[t.c] = 1;
    for (const h of s.holes) g[h.c] = 1; s.snakes.forEach((k, i) => { if (i !== skip) for (const c of k.cells) g[c] = 1; }); return g; },
  frozen(s, k) { return (k.ice || 0) > s.gone; },
  holeAt(s, c, col) { return s.holes.findIndex(h => h.c === c && h.col === col && !this.frozen(s, h)); },
  // end 0 = head leads, 1 = tail leads. Returns true if it moved.
  step(s, i, end, c) { const k = s.snakes[i]; if (this.frozen(s, k) || this.grid(s)[c]) return false;
    if (!this.nbrs(s, end ? k.cells.at(-1) : k.cells[0]).includes(c)) return false;
    if (end) { k.cells.push(c); k.cells.shift(); } else { k.cells.unshift(c); k.cells.pop(); } return true; },
  exit(s, i, hi) { s.holes.splice(hi, 1); s.gone++; const k = s.snakes[i]; if (k.cols.length > 1) k.cols.shift(); else s.snakes.splice(i, 1); },
  // Every shape snake i can slide into while the others stay put; stops at the first way into its hole.
  reach(s, i, wantExit = true) { const k = s.snakes[i]; if (this.frozen(s, k)) return { list: [] };
    const g = this.grid(s, i), N = s.w * s.h, key = a => { let v = 0; for (const c of a) v = v * N + c; return v; };
    const q = [{ a: k.cells, p: null, e: 0, c: 0 }], seen = new Set([key(k.cells)]);
    const targets = new Map(s.holes.flatMap((h, hi) => h.col === k.cols[0] && !this.frozen(s, h) ? [[h.c, hi]] : []));
    for (let n = 0; n < q.length && n < 6000; n++) { const u = q[n];
      for (const e of [0, 1]) { const from = e ? u.a.at(-1) : u.a[0];
        for (const c of this.nbrs(s, from)) {
          if (wantExit && targets.has(c)) return { exit: { node: u, e, hole: targets.get(c), c } };
          if (g[c] || u.a.includes(c)) continue;
          const a = e ? [...u.a.slice(1), c] : [c, ...u.a.slice(0, -1)], kk = key(a);
          if (!seen.has(kk)) { seen.add(kk); q.push({ a, p: u, e, c }); } } } }
    return { list: q.slice(1) }; },
  path(u) { const o = []; for (; u.p; u = u.p) o.unshift([u.e, u.c]); return o; },
  key(s) { return s.gone + '|' + s.holes.map(h => h.c) + '|' + s.snakes.map(k => k.id + ':' + k.cols.length + ':' + k.cells).join(';'); },
  // Take every snake that can already reach its hole.
  settle(s, log) { for (let again = true; again;) { again = false;
    for (let i = 0; i < s.snakes.length; i++) { const r = this.reach(s, i); if (!r.exit) continue;
      const id = s.snakes[i].id; log.push({ id, steps: this.path(r.exit.node), exit: r.exit.c, e: r.exit.e });
      s.snakes[i].cells = [...r.exit.node.a]; this.exit(s, i, r.exit.hole); again = true; break; } } return s; },
  // Fewest "move this one aside" moves first. Returns {log, aside} or null (gave up or none).
  solve(s0, ms = 1500) { const t = Date.now(), l0 = [], a = this.settle(this.copy(s0), l0); if (!a.snakes.length) return { log: l0, aside: 0 };
    const q = [{ s: a, log: l0, d: 0 }], seen = new Set([this.key(a)]);
    for (let n = 0; n < q.length; n++) { const u = q[n];
      for (let i = 0; i < u.s.snakes.length; i++) for (const node of this.reach(u.s, i, false).list) {
        if (Date.now() - t > ms) return null;
        const v = this.copy(u.s); v.snakes[i].cells = [...node.a]; const k0 = this.key(v); if (seen.has(k0)) continue; seen.add(k0);
        const log = [...u.log, { id: v.snakes[i].id, steps: this.path(node) }]; this.settle(v, log);
        if (!v.snakes.length) return { log, aside: u.d + 1 };
        const kk = this.key(v); if (kk !== k0) { if (seen.has(kk)) continue; seen.add(kk); }
        q.push({ s: v, log, d: u.d + 1 }); } }
    return null; },
  replay(L, log) { const s = this.start(L); for (const m of log) { const i = s.snakes.findIndex(k => k.id === m.id);
      for (const [e, c] of m.steps) if (!this.step(s, i, e, c)) return false;
      if (m.exit != null) { const k = s.snakes[i], hi = this.holeAt(s, m.exit, k.cols[0]);
        if (hi < 0 || this.frozen(s, k) || !this.nbrs(s, m.e ? k.cells.at(-1) : k.cells[0]).includes(m.exit)) return false; this.exit(s, i, hi); } }
    return !s.snakes.length; },
};

const Drop = {
  // Map: # ground, * fruit, ^ thorns, O exit, B crate, . air. snake: cells, head first.
  start(L) { const w = L.map[0].length, h = L.map.length, s = { w, h, ground: new Set(), thorn: new Set(), exit: -1, fruit: [], crates: [], snake: [...L.snake], won: false, dead: false };
    L.map.forEach((r, y) => [...r].forEach((ch, x) => { const c = y * w + x; if (ch === '#') s.ground.add(c); if (ch === '^') s.thorn.add(c); if (ch === 'O') s.exit = c; if (ch === '*') s.fruit.push(c); if (ch === 'B') s.crates.push(c); })); return s; },
  copy(s) { return { ...s, fruit: [...s.fruit], crates: [...s.crates], snake: [...s.snake] }; },
  key(s) { return s.snake + '|' + s.fruit + '|' + s.crates; },
  // dir: 0 up 1 right 2 down 3 left. Returns the new state, or null if that way is blocked. frames = one state per row fallen.
  move(s0, d, frames) { if (s0.won || s0.dead) return null; const { w, h } = s0, hd = s0.snake[0], x = hd % w, y = hd / w | 0;
    const go = (x, y) => { const X = x + [0, 1, 0, -1][d], Y = y + [-1, 0, 1, 0][d]; return X < 0 || X >= w || Y < 0 || Y >= h ? -1 : Y * w + X; };
    const c = go(x, y); if (c < 0 || s0.ground.has(c) || s0.thorn.has(c) || s0.snake.slice(0, -1).includes(c)) return null;
    const s = this.copy(s0), eats = s.fruit.includes(c);
    if (c === s.snake.at(-1)) return null;
    if (c === s.exit && s.fruit.length) return null;
    const b = s.crates.indexOf(c);
    if (b >= 0) { if (d === 2) return null; const n = go(c % w, c / w | 0); if (n < 0 || s.ground.has(n) || s.thorn.has(n) || n === s.exit || s.fruit.includes(n) || s.crates.includes(n) || s.snake.includes(n)) return null; s.crates[b] = n; }
    s.snake.unshift(c); if (eats) s.fruit = s.fruit.filter(f => f !== c); else s.snake.pop();
    if (c === s.exit) { s.won = true; return s; }
    if (frames) frames.push(this.copy(s));
    for (;;) { const solid = n => s.ground.has(n) || s.fruit.includes(n); let snakeUp = false; const up = new Set();
      for (let ch = true; ch;) { ch = false;
        if (!snakeUp && s.snake.some(p => { const n = p + w; return solid(n) || up.has(n); })) { snakeUp = true; ch = true; }
        for (const k of s.crates) if (!up.has(k)) { const n = k + w; if (solid(n) || s.thorn.has(n) || up.has(n) || n === s.exit || (snakeUp && s.snake.includes(n))) { up.add(k); ch = true; } } }
      const lost = s.crates.filter(k => !up.has(k)); if (snakeUp && !lost.length) break;
      s.crates = s.crates.map(k => up.has(k) ? k : k + w).filter(k => k < w * h);
      if (!snakeUp) { s.snake = s.snake.map(p => p + w); if (s.snake.some(p => s.thorn.has(p)) || s.snake.every(p => p >= w * h)) s.dead = true;
        else if (s.snake[0] === s.exit && !s.fruit.length) s.won = true; }
      if (frames) frames.push(this.copy(s)); if (s.dead || s.won) break; }
    s.crates.sort((a, b) => a - b); return s; },
  // Shortest way out. Returns moves, null = truly none, undefined = gave up.
  solve(s0, cap = 250000) { const q = [{ s: s0, p: null, d: -1 }], seen = new Set([this.key(s0)]);
    for (let n = 0; n < q.length; n++) { if (n > cap) return undefined; const u = q[n];
      for (let d = 0; d < 4; d++) { const v = this.move(u.s, d); if (!v || v.dead) continue; const node = { s: v, p: u, d };
        if (v.won) { const o = []; for (let z = node; z.p; z = z.p) o.unshift(z.d); return o; }
        const k = this.key(v); if (!seen.has(k)) { seen.add(k); q.push(node); } } } return null; },
};
if (typeof module !== 'undefined') module.exports = { Burrows, Drop };
