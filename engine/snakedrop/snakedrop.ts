// Snake Drop (Colin 11/5, 12/27): the rules and the solver behind Hint. Playable mockup: docs/design/snakes/.
// Steer a snake (up 0, right 1, down 2, left 3), eat all the fruit (each makes it longer), then reach the way out.
// The way out is a solid block until the last fruit is eaten (Colin 12/28: your body used to fall through it). Once it's open,
// touching it with any part of the snake finishes the level.
// Gravity pulls the snake down when no part of it rests on something. Thorns hurt; crates can be pushed and stood on.
export type State = { w: number; h: number; ground: Set<number>; thorn: Set<number>; exit: number; fruit: number[]; crates: number[]; snake: number[]; won: boolean; dead: boolean };
export type Level = { map: string[]; snake: number[] };
type Node = { s: State; p: Node | null; d: number };

export const Drop = {
  // Map: # ground, * fruit, ^ thorns, O exit, B crate, . air. snake: cells, head first.
  start(L: Level): State { const w = L.map[0].length, h = L.map.length, s: State = { w, h, ground: new Set(), thorn: new Set(), exit: -1, fruit: [], crates: [], snake: [...L.snake], won: false, dead: false };
    L.map.forEach((r, y) => [...r].forEach((ch, x) => { const c = y * w + x; if (ch === '#') s.ground.add(c); if (ch === '^') s.thorn.add(c); if (ch === 'O') s.exit = c; if (ch === '*') s.fruit.push(c); if (ch === 'B') s.crates.push(c); })); return s; },
  copy(s: State): State { return { ...s, fruit: [...s.fruit], crates: [...s.crates], snake: [...s.snake] }; },
  key(s: State): string { return s.snake + '|' + s.fruit + '|' + s.crates; },
  // dir: 0 up 1 right 2 down 3 left. Returns the new state, or null if that way is blocked. frames = one state per row fallen.
  move(s0: State, d: number, frames?: State[]): State | null { if (s0.won || s0.dead) return null; const { w, h } = s0, hd = s0.snake[0], x = hd % w, y = hd / w | 0;
    const go = (x: number, y: number) => { const X = x + [0, 1, 0, -1][d], Y = y + [-1, 0, 1, 0][d]; return X < 0 || X >= w || Y < 0 || Y >= h ? -1 : Y * w + X; };
    const c = go(x, y); if (c < 0 || s0.ground.has(c) || s0.thorn.has(c) || s0.snake.slice(0, -1).includes(c)) return null;
    const s = this.copy(s0), eats = s.fruit.includes(c);
    if (c === s.snake.at(-1)) return null;
    if (c === s.exit && s.fruit.length) return null;
    const b = s.crates.indexOf(c);
    if (b >= 0) { if (d === 2) return null; const n = go(c % w, c / w | 0); if (n < 0 || s.ground.has(n) || s.thorn.has(n) || n === s.exit || s.fruit.includes(n) || s.crates.includes(n) || s.snake.includes(n)) return null; s.crates[b] = n; }
    s.snake.unshift(c); if (eats) s.fruit = s.fruit.filter(f => f !== c); else s.snake.pop();
    if (c === s.exit) { s.won = true; return s; }
    if (frames) frames.push(this.copy(s));
    for (;;) { const solid = (n: number) => s.ground.has(n) || s.fruit.includes(n) || (n === s.exit && s.fruit.length > 0); let snakeUp = false; const up = new Set<number>();
      for (let ch = true; ch;) { ch = false;
        if (!snakeUp && s.snake.some(p => { const n = p + w; return solid(n) || up.has(n); })) { snakeUp = true; ch = true; }
        for (const k of s.crates) if (!up.has(k)) { const n = k + w; if (solid(n) || s.thorn.has(n) || up.has(n) || n === s.exit || (snakeUp && s.snake.includes(n))) { up.add(k); ch = true; } } }
      const lost = s.crates.filter(k => !up.has(k)); if (snakeUp && !lost.length) break;
      s.crates = s.crates.map(k => up.has(k) ? k : k + w).filter(k => k < w * h);
      if (!snakeUp) { s.snake = s.snake.map(p => p + w); if (s.snake.some(p => s.thorn.has(p)) || s.snake.every(p => p >= w * h)) s.dead = true;
        else if (s.snake.includes(s.exit) && !s.fruit.length) s.won = true; }
      if (frames) frames.push(this.copy(s)); if (s.dead || s.won) break; }
    s.crates.sort((a, b) => a - b); return s; },
  // Shortest way out. Returns moves, null = truly none, undefined = gave up.
  solve(s0: State, cap = 250000): number[] | null | undefined { const q: Node[] = [{ s: s0, p: null, d: -1 }], seen = new Set([this.key(s0)]);
    for (let n = 0; n < q.length; n++) { if (n > cap) return undefined; const u = q[n];
      for (let d = 0; d < 4; d++) { const v = this.move(u.s, d); if (!v || v.dead) continue; const node: Node = { s: v, p: u, d };
        if (v.won) { const o: number[] = []; for (let z: Node = node; z.p; z = z.p) o.unshift(z.d); return o; }
        const k = this.key(v); if (!seen.has(k)) { seen.add(k); q.push(node); } } } return null; },
};
