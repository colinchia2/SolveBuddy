// Pick the Triple pack (12×12, 3 stars per row, column and region; Colin 10/22) from candidate files made by
// scripts/starbattle_triple_candidates.ts. Keeps only puzzles Hint alone finishes (no wrong move, never stuck) with
// every hint under MAX_MS, prefers ones that need What if (Expert), then the quickest hints. Only What if has a time
// limit (450ms), so a puzzle that needs it must stay under WHAT_IF_MAX_MS here: a phone up to 3× slower still never hits
// the limit and gets the same hints. (Candidates are timed with the limits off.)
// Run: WANT=50 LEVEL=hard node scripts/starbattle_make_triple.ts candidates1.jsonl candidates2.jsonl …
// LEVEL=hard (default) = no What if, the original pack file; LEVEL=expert = needs What if, its own pack (Colin 12/2).
// Tops the pack up to WANT (default 10), keeping the puzzles already in it: saves and solves point at their numbers (12/2).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { countAnswers } from "../engine/starbattle/countAnswers.ts";
import { regionSizes } from "../engine/starbattle/layout.ts";

const MAX_MS = 400, WHAT_IF_MAX_MS = 150, WANT = Number(process.env.WANT || 10);
const LEVEL = process.env.LEVEL || "hard";
const ID = LEVEL === "expert" ? "starbattle12-triple-whatif" : "starbattle12-triple-expert"; // the Hard file kept its first name
const FILE = `packs/${ID}.json`;
const old = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")).puzzles : [];
const all = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)));
const good = all.filter((c) => (LEVEL === "expert" ? c.whatIfs > 0 : !c.whatIfs) && c.level !== "Easy" && c.end === "solved" && c.wrong === 0 && c.slowest < (c.whatIfs ? WHAT_IF_MAX_MS : MAX_MS) && regionSizes(c.regions).min >= 3
  && countAnswers(c.regions, 3, 2) === 1);
const seen = new Set<string>(old.map((p: any) => p.regions.join()));
// Hard: graded Hard first, then the most different tricks (the quickest would be the easiest). Expert: quickest hints.
const picked = good.sort((a, b) => LEVEL === "expert" ? a.slowest - b.slowest
  : (b.level === "Hard" ? 1 : 0) - (a.level === "Hard" ? 1 : 0) || new Set(b.techniquesUsed).size - new Set(a.techniquesUsed).size || a.slowest - b.slowest)
  .filter((c) => !seen.has(c.regions.join()) && seen.add(c.regions.join())).slice(0, Math.max(0, WANT - old.length));
console.log(`${all.length} candidates, ${good.length} pass, kept ${picked.length}:`);
picked.forEach((c, i) => console.log(`  #${old.length + i + 1} ${c.level} · What if ×${c.whatIfs} · ${c.presses} hints · slowest ${c.slowest}ms`));
if (old.length + picked.length < WANT) throw new Error(`only ${picked.length} good puzzles: make more candidates`);
const pack = { id: ID, game: "starbattle", size: 12, stars: 3, difficulty: LEVEL === "expert" ? "Expert" : "Hard",
  puzzles: [...old, ...picked.map((c, i) => ({ id: `${ID}-${old.length + i + 1}`, regions: c.regions, solution: c.solution, techniquesUsed: c.techniquesUsed }))] };
writeFileSync(FILE, JSON.stringify(pack, null, 1));
console.log(`Saved ${pack.puzzles.length} to ${FILE}`);
