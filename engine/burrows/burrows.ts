// Snake Burrows (Colin 12/27): the rules and the solver behind Hint. Playable mockup: docs/design/snakes/.
// A level: a grid with blocks (walls), numbered stones that break once that many snakes are home, holes (each takes one
// snake of its colour, then closes) and snakes. A striped snake (two colours) leaves a second snake behind when it goes
// in. ice = n: a snake or hole frozen until n snakes are home. Cells are numbered row by row, left to right.
export type Snake = { id: number; cells: number[]; cols: string[]; ice: number };
export type Hole = { c: number; col: string; ice?: number };
export type State = { w: number; h: number; gone: number; walls: number[]; stones: { c: number; n: number }[]; holes: Hole[]; snakes: Snake[] };
export type Level = { w: number; h: number; walls: number[]; stones: { c: number; n: number }[]; holes: Hole[]; snakes: { cells: number[]; cols: string[]; ice?: number }[] };
// One move of the plan: slide snake `id` step by step ([end, cell]; end 0 = its head leads, 1 = its tail), then, when
// exit is set, into the hole there with end e.
export type Move = { id: number; steps: [number, number][]; exit?: number; e?: number };
type Node = { a: number[]; p: Node | null; e: number; c: number };

export const Burrows = {
  // State: {w,h,gone, walls:[cell], stones:[{c,n}], holes:[{c,col,ice}], snakes:[{cells,cols:[outer,inner?],ice}]}
  start(L: Level): State { return { w: L.w, h: L.h, gone: 0, walls: L.walls, stones: L.stones, holes: L.holes.map(h => ({ ...h })),
    snakes: L.snakes.map((s, id) => ({ id, cells: [...s.cells], cols: [...s.cols], ice: s.ice || 0 })) }; },
  copy(s: State): State { return { ...s, holes: s.holes.map(h => ({ ...h })), snakes: s.snakes.map(x => ({ ...x, cells: [...x.cells], cols: [...x.cols] })) }; },
  nbrs(s: { w: number; h: number }, c: number): number[] { const x = c % s.w, y = c / s.w | 0, o: number[] = []; if (x) o.push(c - 1); if (x < s.w - 1) o.push(c + 1); if (y) o.push(c - s.w); if (y < s.h - 1) o.push(c + s.w); return o; },
  grid(s: State, skip = -1): Uint8Array { const g = new Uint8Array(s.w * s.h); for (const c of s.walls) g[c] = 1; for (const t of s.stones) if (s.gone < t.n) g[t.c] = 1;
    for (const h of s.holes) g[h.c] = 1; s.snakes.forEach((k, i) => { if (i !== skip) for (const c of k.cells) g[c] = 1; }); return g; },
  frozen(s: State, k: { ice?: number }): boolean { return (k.ice || 0) > s.gone; },
  holeAt(s: State, c: number, col: string): number { return s.holes.findIndex(h => h.c === c && h.col === col && !this.frozen(s, h)); },
  // end 0 = head leads, 1 = tail leads. Returns true if it moved.
  step(s: State, i: number, end: number, c: number): boolean { const k = s.snakes[i]; if (this.frozen(s, k) || this.grid(s)[c]) return false;
    if (!this.nbrs(s, end ? k.cells.at(-1)! : k.cells[0]).includes(c)) return false;
    if (end) { k.cells.push(c); k.cells.shift(); } else { k.cells.unshift(c); k.cells.pop(); } return true; },
  exit(s: State, i: number, hi: number): void { s.holes.splice(hi, 1); s.gone++; const k = s.snakes[i]; if (k.cols.length > 1) k.cols.shift(); else s.snakes.splice(i, 1); },
  // Every shape snake i can slide into while the others stay put; stops at the first way into its hole.
  reach(s: State, i: number, wantExit = true): { list: Node[]; exit?: { node: Node; e: number; hole: number; c: number } } { const k = s.snakes[i]; if (this.frozen(s, k)) return { list: [] };
    const g = this.grid(s, i), N = s.w * s.h, key = (a: number[]) => { let v = 0; for (const c of a) v = v * N + c; return v; };
    const q: Node[] = [{ a: k.cells, p: null, e: 0, c: 0 }], seen = new Set([key(k.cells)]);
    const targets = new Map(s.holes.flatMap((h, hi) => (h.col === k.cols[0] && !this.frozen(s, h) ? [[h.c, hi] as [number, number]] : [])));
    for (let n = 0; n < q.length && n < 6000; n++) { const u = q[n];
      for (const e of [0, 1]) { const from = e ? u.a.at(-1)! : u.a[0];
        for (const c of this.nbrs(s, from)) {
          if (wantExit && targets.has(c)) return { exit: { node: u, e, hole: targets.get(c)!, c } };
          if (g[c] || u.a.includes(c)) continue;
          const a = e ? [...u.a.slice(1), c] : [c, ...u.a.slice(0, -1)], kk = key(a);
          if (!seen.has(kk)) { seen.add(kk); q.push({ a, p: u, e, c }); } } } }
    return { list: q.slice(1) }; },
  path(u: Node): [number, number][] { const o: [number, number][] = []; for (; u.p; u = u.p) o.unshift([u.e, u.c]); return o; },
  key(s: State): string { return s.gone + '|' + s.holes.map(h => h.c) + '|' + s.snakes.map(k => k.id + ':' + k.cols.length + ':' + k.cells).join(';'); },
  // Take every snake that can already reach its hole.
  settle(s: State, log: Move[]): State { for (let again = true; again;) { again = false;
    for (let i = 0; i < s.snakes.length; i++) { const r = this.reach(s, i); if (!r.exit) continue;
      const id = s.snakes[i].id; log.push({ id, steps: this.path(r.exit.node), exit: r.exit.c, e: r.exit.e });
      s.snakes[i].cells = [...r.exit.node.a]; this.exit(s, i, r.exit.hole); again = true; break; } } return s; },
  // A plan that finishes from here, or null (none found in time). quick = false: fewest "move this one aside" moves first
  // (how levels are graded). quick = true: whatever gets the most snakes home first, so a hint comes back fast.
  solve(s0: State, ms = 1500, quick = false): { log: Move[]; aside: number } | null {
    const t = Date.now(), l0: Move[] = [], a = this.settle(this.copy(s0), l0); if (!a.snakes.length) return { log: l0, aside: 0 };
    type Q = { s: State; log: Move[]; d: number }; const lanes: Q[][] = []; const push = (q: Q) => { const k = quick ? 99 - q.s.gone * 3 + q.d : q.d; (lanes[k] ??= []).push(q); };
    push({ s: a, log: l0, d: 0 }); const seen = new Set([this.key(a)]);
    for (;;) { const lane = lanes.find((x) => x?.length); if (!lane) return null; const u = lane.shift()!;
      for (let i = 0; i < u.s.snakes.length; i++) for (const node of this.reach(u.s, i, false).list) {
        if (Date.now() - t > ms) return null;
        const v = this.copy(u.s); v.snakes[i].cells = [...node.a]; const k0 = this.key(v); if (seen.has(k0)) continue; seen.add(k0);
        const log: Move[] = [...u.log, { id: v.snakes[i].id, steps: this.path(node) }]; this.settle(v, log);
        if (!v.snakes.length) return { log, aside: u.d + 1 };
        const kk = this.key(v); if (kk !== k0) { if (seen.has(kk)) continue; seen.add(kk); }
        push({ s: v, log, d: u.d + 1 }); } } },
  replay(L: Level, log: Move[]): boolean { const s = this.start(L); for (const m of log) { const i = s.snakes.findIndex(k => k.id === m.id);
      for (const [e, c] of m.steps) if (!this.step(s, i, e, c)) return false;
      if (m.exit != null) { const k = s.snakes[i], hi = this.holeAt(s, m.exit, k.cols[0]);
        if (hi < 0 || this.frozen(s, k) || !this.nbrs(s, m.e ? k.cells.at(-1)! : k.cells[0]).includes(m.exit)) return false; this.exit(s, i, hi); } }
    return !s.snakes.length; },
};
