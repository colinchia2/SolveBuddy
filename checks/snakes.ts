// Snake Burrows and Snake Drop check (12/27): 30 different levels each; every stored answer finishes its level; then a
// "player" makes a mess with random moves and follows Hint home (Burrows), or is told how far to go back (Drop).
// Also times the hint. Run: node checks/snakes.ts
import { readFileSync } from "node:fs";
import { Burrows } from "../engine/burrows/burrows.ts";
import { Drop } from "../engine/snakedrop/snakedrop.ts";
let bad = 0, seed = 5, slow = 0, lost = 0, tries = 0; const seen = new Set<string>();
const R = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const fail = (t: string) => { bad++; console.log("FAIL", t); };
for (const lv of ["easy", "medium", "hard"]) {
  const B = JSON.parse(readFileSync(`packs/burrows-${lv}.json`, "utf8")).puzzles, D = JSON.parse(readFileSync(`packs/snakedrop-${lv}.json`, "utf8")).puzzles;
  if (B.length !== 10 || D.length !== 10) fail(`${lv}: ${B.length} + ${D.length} levels`);
  for (const p of B) { const k = JSON.stringify([p.holes, p.snakes]); if (seen.has(k)) fail(`${p.id} repeats`); seen.add(k);
    if (!Burrows.replay(p, p.solution)) fail(`${p.id}: stored answer`);
    if (p.holes.length !== p.snakes.flatMap((s: any) => s.cols).length) fail(`${p.id}: holes and snakes don't match`);
    for (let round = 0; round < 2; round++) { let s = Burrows.start(p); // 60 random slides, then hints all the way home
      for (let i = 0; i < 60; i++) { const k = Math.floor(R() * s.snakes.length), e = R() < .5 ? 0 : 1, end = e ? s.snakes[k].cells.at(-1)! : s.snakes[k].cells[0], n = Burrows.nbrs(s, end); Burrows.step(s, k, e, n[Math.floor(R() * n.length)]); }
      tries++; const t = performance.now(), r = Burrows.solve(s, 700, true) ?? Burrows.solve(s, 1500); slow = Math.max(slow, performance.now() - t);
      if (!r) { lost++; continue; } if (!Burrows.replay({ ...s, snakes: s.snakes } as any, r.log)) fail(`${p.id}: a hint that doesn't work`); } }
  // The way out is solid until the last fruit is gone (Colin 12/28): try every board you can reach and look for a snake inside it.
  for (const p of D) { const q = [Drop.start(p)], met = new Set([Drop.key(q[0])]); let through = 0; for (let n = 0; n < q.length; n++) for (let d = 0; d < 4; d++) { const f: any[] = [], v = Drop.move(q[n], d, f); if (!v) continue; if ([v, ...f].some((z) => z.fruit.length && (z.snake.includes(z.exit) || z.crates.includes(z.exit)))) through++; if (v.dead || v.won) continue; const k = Drop.key(v); if (!met.has(k)) { met.add(k); q.push(v); } } if (through) fail(`${p.id}: goes through the closed way out`); if (p.solution.length !== p.moves) fail(`${p.id}: move count`); }
  for (const p of D) { const k = p.map.join(); if (seen.has(k)) fail(`${p.id} repeats`); seen.add(k);
    let s = Drop.start(p); for (const d of p.solution) { const n = Drop.move(s, Number(d)); if (!n) break; s = n; } if (!s.won) fail(`${p.id}: stored answer`);
    if (p.map.some((r: string) => r.includes("B")) && Drop.solve(Drop.start({ ...p, map: p.map.map((r: string) => r.replace("B", ".")) }), 60000) !== null) fail(`${p.id}: its crate isn't needed`);
    s = Drop.start(p); for (let i = 0; i < 12; i++) { const n = Drop.move(s, Math.floor(R() * 4)); if (n && !n.dead && !n.won) s = n; }
    const t = performance.now(), r = Drop.solve(s); slow = Math.max(slow, performance.now() - t); if (r === undefined) fail(`${p.id}: hint gave up`); } }
if (lost > tries * .05) fail(`Burrows hint gave up ${lost} of ${tries} times`);
if (slow > 3000) fail(`slowest hint ${Math.round(slow)}ms`);
console.log(`${bad ? "FAIL" : "PASS"} snakes: ${seen.size} levels · messed-up boards solved ${tries - lost} of ${tries} · slowest hint ${Math.round(slow)}ms`);
process.exit(bad ? 1 : 0);
