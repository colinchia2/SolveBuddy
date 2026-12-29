// Free checks. Run before every push: npm run checks
import { makeFullGrid, isValidSolution } from "../engine/sudoku/fullGrid.ts";
import { countSolutions } from "../engine/sudoku/countSolutions.ts";
import { erase } from "../engine/sudoku/erase.ts";
import { grade } from "../engine/sudoku/grade.ts";
import { makeEasy, spread, EASY_MIN_PER, EASY_MAX_PER } from "../engine/sudoku/makePuzzle.ts";
import { type Hint, hint, playHints, tricksShown, writeMarks } from "../engine/sudoku/hint.ts";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { placeStars, regionSizes, growRegions, repair } from "../engine/starbattle/layout.ts";
import { solveWith as sbSolveWith } from "../engine/starbattle/grade.ts";
import { countSolutions as sbCount } from "../engine/starbattle/countSolutions.ts";
import { grade as sbGrade } from "../engine/starbattle/grade.ts";
import { MIN_REGION, MAX_REGION } from "../engine/starbattle/makePuzzle.ts";
import { hint as sbHint, EMPTY as SB_EMPTY, CROSS as SB_CROSS, STAR as SB_STAR } from "../engine/starbattle/hint.ts";

// GitHub runs the slowest checks on their own machines (.github/workflows) and names them here, so this run leaves them out.
// On this computer nothing is left out.
const elsewhere = (process.env.CHECKS_ELSEWHERE ?? "").split(",").filter(Boolean);
if (elsewhere.some((n) => !["double", "route"].includes(n))) throw new Error(`CHECKS_ELSEWHERE: unknown check in "${elsewhere}"`);
const here = (name: string) => { if (elsewhere.includes(name)) console.log(`ELSEWHERE  ${name}: runs on its own machine`); return !elsewhere.includes(name); };

let failed = 0;
function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
}

// A broken grid must be caught, or the check below proves nothing.
const broken = makeFullGrid();
[broken[0][0], broken[0][1]] = [broken[0][1], broken[0][0]];
check("validity test catches a broken grid", !isValidSolution(broken));

const grids = Array.from({ length: 200 }, makeFullGrid);
check("200 full Sudoku grids all follow the rules", grids.every(isValidSolution));
check("grids are random (no two of 200 alike)", new Set(grids.map((g) => g.join())).size === 200);

// The checker must tell 1 answer from 2+, or erasing can't be trusted.
const empty = Array.from({ length: 9 }, () => Array(9).fill(0));
check("checker: an empty grid has 2+ answers", countSolutions(empty) === 2);
check("checker: a full grid has exactly 1 answer", countSolutions(grids[0]) === 1);
const clash = grids[0].map((r) => [...r]);
clash[0][0] = clash[0][1]; // same number twice in a row
check("checker: a rule-breaking grid has 0 answers", countSolutions(clash) === 0);

const erased = Array.from({ length: 10 }, () => {
  const solution = makeFullGrid();
  const { puzzle } = erase(solution, 0);
  const keepsGivens = puzzle.every((row, r) => row.every((n, c) => n === 0 || n === solution[r][c]));
  return keepsGivens && countSolutions(puzzle) === 1;
});
check("10 erased puzzles each have exactly one answer", erased.every(Boolean));

// Every move the tricks make must match the real answer, or a hint could be wrong.
// The Medium and Hard packs: one answer, the right grade, and "Show me" over and over solves them using only
// what's on the board (numbers + pencil marks the hints write). Every rule-out must be true, every number right.
// A rule-out hint is true: its numbers really can't go in the striped cells, every center mark it writes keeps
// the answer, and a number it corner-marks really goes in one of those cells. It never shows an answer cell.
const ruleOutOk = (h: Hint, sol: number[][]) => !h.target
  && h.remove!.every(([r, c]) => !h.values!.includes(sol[r][c]))
  && (h.pencil ?? []).every((p) => p.marks.includes(sol[p.cell[0]][p.cell[1]]))
  && (!h.corner || h.corner.cells.some(([r, c]) => sol[r][c] === h.corner!.n));

for (const [file, level] of [["packs/sudoku9-medium.json", "Medium"], ["packs/sudoku9-hard.json", "Hard"]]) {
  if (!existsSync(file)) continue;
  const m = JSON.parse(readFileSync(file, "utf8")).puzzles[0];
  check(`${level} pack: one answer, graded ${level}`, countSolutions(m.givens) === 1 && grade(m.givens).level === level);
  const b = m.givens.map((r: number[]) => [...r]);
  const marks: Record<string, number[]> = {}, corners: Record<string, number[]> = {};
  let ok = true, ruleOuts = 0;
  for (let i = 0; i < 200 && ok; i++) {
    const h = hint(b, m.solution, marks, corners);
    if (h.kind !== "step") { ok = h.kind !== "mistake"; break; }
    if (h.remove) {
      ruleOuts++;
      ok = ruleOutOk(h, m.solution);
      writeMarks(h, marks, corners);
      continue;
    }
    const [r, c] = h.target!;
    ok &&= h.value === m.solution[r][c];
    b[r][c] = h.value;
    delete marks[`${r},${c}`], delete corners[`${r},${c}`];
  }
  check(`${level}: hints alone solve it from the board only (${ruleOuts} pencil-mark hints)`,
    ok && b.every((row: number[], r: number) => row.every((v, c) => v === m.solution[r][c])));
}

// On hard random puzzles, keep tapping Show me (numbers + pencil marks only) until solved or stuck:
// every number right, every rule-out true, every pencil mark keeps the answer.
{
  let bad = 0, pencils = 0;
  for (let i = 0; i < 10; i++) {
    const sol = makeFullGrid();
    const b = erase(sol, 0).puzzle;
    const marks: Record<string, number[]> = {}, corners: Record<string, number[]> = {};
    for (let j = 0; j < 300; j++) {
      const h = hint(b, sol, marks, corners);
      if (h.kind !== "step") { bad += h.kind === "mistake" ? 1 : 0; break; }
      if (h.remove) {
        pencils++;
        if (!ruleOutOk(h, sol)) bad++;
        writeMarks(h, marks, corners);
        continue;
      }
      const [r, c] = h.target!;
      if (sol[r][c] !== h.value) bad++;
      b[r][c] = h.value;
      delete marks[`${r},${c}`], delete corners[`${r},${c}`];
    }
  }
  check(`board-only hints on 10 hard puzzles: no wrong move (${pencils} pencil-mark hints)`, bad === 0);
}

// Trick tests: each has one answer, its very first hint is its trick (they start at the spot), and following the
// hints solves it. Expert: graded Expert.
if (existsSync("packs/sudoku9-tricks.json")) {
  const tests = JSON.parse(readFileSync("packs/sudoku9-tricks.json", "utf8")).puzzles;
  const ok = tests.map((p: Saved & { trick: string }) => {
    const play = playHints(p.givens, p.solution);
    return countSolutions(p.givens) === 1 && play.solved && play.shown[0].technique === p.trick;
  });
  check(`trick tests: ${tests.length} puzzles, each opening on its trick and solved by hints`, tests.length === 6 && ok.every(Boolean));
  // X-wing marks its number in its four corners only (Colin, 10/21), and the next hint places from those marks.
  const xw = tests.find((p: { trick: string }) => p.trick === "X-wing");
  const [h1, h2] = playHints(xw.givens, xw.solution).shown;
  const same = (a: number[][] = [], b: number[][] = []) => a.map(String).sort().join() === b.map(String).sort().join();
  // Y-wing in two hints (Colin, 10/21): first its three cells' two numbers, then the Y-wing reading those marks.
  const yw = tests.find((p: { trick: string }) => p.trick === "Y-wing");
  const [y1, y2] = playHints(yw.givens, yw.solution).shown;
  check("Y-wing hint: writes its 3 cells' pairs first, then rules out", y1.technique === "Y-wing" && y1.remove?.length === 0
    && y1.pencil?.length === 3 && y1.pencil.every((p) => p.marks.length === 2) && y2.technique === "Y-wing" && !!y2.remove?.length);
  check("X-wing hint: marks its number in its 4 corners, then a number follows", !h1.pencil && h1.corner?.n === h1.value
    && same(h1.corner.cells, h1.spots) && h1.spots!.length === 4 && h2.target !== null);
}
if (existsSync("packs/sudoku9-expert.json")) {
  const ex = JSON.parse(readFileSync("packs/sudoku9-expert.json", "utf8")).puzzles[0];
  const play = playHints(ex.givens, ex.solution);
  const seen = tricksShown(play.shown);
  check("Expert pack: one answer, graded Expert, hints solve it with X-wing or Y-wing",
    countSolutions(ex.givens) === 1 && grade(ex.givens).level === "Expert" && play.solved && (seen.has("X-wing") || seen.has("Y-wing")));
}

// Wrong pencil marks are fine (Colin 11/5): a hint never flags or clears them, or it gives the answer away. Wrong marks
// and lone marks change nothing; a hint with them is the same as a hint without them.
{
  const m = JSON.parse(readFileSync("packs/sudoku9-hard.json", "utf8")).puzzles[0];
  const empty: [number, number][] = [];
  m.givens.forEach((row: number[], r: number) => row.forEach((v, c) => { if (!v) empty.push([r, c]); }));
  const plain = JSON.stringify(hint(m.givens, m.solution));
  const wrongOf = (r: number, c: number, n: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== m.solution[r][c]).slice(0, n);
  const [r, c] = empty[0];
  const wrong = Object.fromEntries(empty.slice(0, 12).map(([a, b]) => [`${a},${b}`, wrongOf(a, b, 2)]));
  const lone = Object.fromEntries(empty.slice(0, 12).map(([a, b], i) => [`${a},${b}`, [i % 2 ? m.solution[a][b] : wrongOf(a, b, 1)[0]]]));
  const hw = hint(m.givens, m.solution, wrong), hl = hint(m.givens, m.solution, lone);
  check("wrong pencil marks aren't flagged: the hint is the same as with none", hw.kind !== "mistake" && JSON.stringify(hw) === plain);
  check("a lone pencil mark, right or wrong, isn't read as the cell's number", JSON.stringify(hl) === plain);
  const right = hint(m.givens, m.solution, { [`${r},${c}`]: [m.solution[r][c], wrongOf(r, c, 1)[0]] });
  check("two marks that keep the answer are still used, never flagged", right.kind !== "mistake");
  const board = m.givens.map((row: number[]) => [...row]);
  board[r][c] = wrongOf(r, c, 1)[0];
  check("a wrong number (not a mark) is still flagged first", hint(board, m.solution).kind === "mistake");
}

// Harder tricks rule a number out of cells instead: none of those cells may hold it in the answer.
// Erased all the way down so the harder tricks actually get used.
let pointingSeen = 0, pairsSeen = 0, claimingSeen = 0, hiddenSeen = 0, xwingSeen = 0, ywingSeen = 0;
const graded = Array.from({ length: 30 }, () => {
  const solution = makeFullGrid();
  const g = grade(erase(solution, 0).puzzle);
  pointingSeen += g.steps.filter((s) => s.technique === "Pointing").length;
  pairsSeen += g.steps.filter((s) => s.technique === "Pairs").length;
  claimingSeen += g.steps.filter((s) => s.technique === "Claiming").length;
  hiddenSeen += g.steps.filter((s) => s.technique === "Hidden pairs").length;
  xwingSeen += g.steps.filter((s) => s.technique === "X-wing").length;
  ywingSeen += g.steps.filter((s) => s.technique === "Y-wing").length;
  return g.steps.every((s) => s.remove
    ? s.remove.every(([r, c]) => !(s.values ?? [s.value]).includes(solution[r][c]))
    : solution[s.row][s.col] === s.value);
});
check(`grader: every trick move in 30 puzzles matches the answer (Pointing used ${pointingSeen} times, Claiming ${claimingSeen}, Pairs ${pairsSeen}, Hidden pairs ${hiddenSeen}, X-wing ${xwingSeen}, Y-wing ${ywingSeen})`,
  graded.every(Boolean) && pointingSeen > 0 && claimingSeen > 0 && pairsSeen > 0);
const oneHole = grids[1].map((r) => [...r]);
oneHole[4][4] = 0;
check("grader: one missing number = Easy", grade(oneHole).level === "Easy");
check("grader: empty grid is not Easy", grade(empty).level !== "Easy");

// A puzzle is only good if it has one answer, that answer is the saved one, and the easy tricks solve it.
type Saved = { givens: number[][]; solution: number[][] };
function goodEasy(p: Saved) {
  const givensMatch = p.givens.every((row, r) => row.every((n, c) => n === 0 || n === p.solution[r][c]));
  const { min, max } = spread(p.givens);
  const evenSpread = min >= EASY_MIN_PER && max <= EASY_MAX_PER;
  return isValidSolution(p.solution) && givensMatch && evenSpread && countSolutions(p.givens) === 1 && grade(p.givens).level === "Easy";
}
const lopsided = grids[2].map((r) => [...r]);
lopsided[8].fill(0); // an empty bottom row
check("spread test catches an empty row", spread(lopsided).min === 0);
check("maker: 10 new Easy puzzles are all good", Array.from({ length: 10 }, makeEasy).every(goodEasy));
const packFile = "packs/sudoku9-easy-starter.json";
if (existsSync(packFile)) {
  const pack = JSON.parse(readFileSync(packFile, "utf8"));
  check("saved pack: 10 puzzles, all good", pack.puzzles.length === 10 && pack.puzzles.every(goodEasy));

  // Hints: tapping "Show me" over and over must finish every puzzle, with only correct moves.
  const solvedByHints = pack.puzzles.every((p: Saved) => {
    const b = p.givens.map((r) => [...r]);
    for (let i = 0; i < 81; i++) {
      const h = hint(b, p.solution);
      if (h.kind !== "step") break;
      const [r, c] = h.target!;
      if (b[r][c] !== 0 || h.value !== p.solution[r][c]) return false;
      b[r][c] = h.value;
    }
    return b.every((row, r) => row.every((v, c) => v === p.solution[r][c]));
  });
  check("hints alone solve all 5 pack puzzles", solvedByHints);

  // A wrong number must be pointed out before any other hint.
  const p0: Saved = pack.puzzles[0];
  const b = p0.givens.map((r) => [...r]);
  const firstStep = hint(b, p0.solution);
  const [er, ec] = firstStep.target!;
  b[er][ec] = (p0.solution[er][ec] % 9) + 1; // a wrong number
  const h = hint(b, p0.solution);
  check("hint points at a mistake first", h.kind === "mistake" && h.target![0] === er && h.target![1] === ec);
}

// ---------- Star Battle ----------
const sbBroken = ["ABC", "ABC", "ABC"]; // 3×3 can't fit 3 non-touching stars
check("SB checker: an impossible layout has 0 answers", sbCount(sbBroken) === 0);
const sbTwo = ["ABCDEF", "ABCDEF", "ABCDEF", "ABCDEF", "ABCDEF", "ABCDEF"]; // columns as regions: many answers
check("SB checker: a loose layout has 2+ answers", sbCount(sbTwo) === 2);

const sbStars = Array.from({ length: 50 }, () => placeStars(8));
const starsOk = (s: number[]) => new Set(s).size === 8 && s.every((c, r) => r === 0 || Math.abs(c - s[r - 1]) > 1);
check("SB step 1: 50 star placements follow the rules", sbStars.every(starsOk));

type SbSaved = { regions: string[]; solution: number[] };
function goodSb(p: SbSaved) {
  const oneStarPerRegion = new Set(p.solution.map((c, r) => p.regions[r][c])).size === 8;
  const { min, max } = regionSizes(p.regions);
  return starsOk(p.solution) && oneStarPerRegion && min >= MIN_REGION && max <= MAX_REGION &&
    sbCount(p.regions) === 1 && sbGrade(p.regions).level === "Easy";
}
const sbPackFile = "packs/starbattle8-easy-starter.json";
if (existsSync(sbPackFile)) {
  const sbPack = JSON.parse(readFileSync(sbPackFile, "utf8"));
  check("SB saved pack: 100 different puzzles, one answer each, even regions, Easy", sbPack.puzzles.length === 100
    && new Set(sbPack.puzzles.map((p: SbSaved) => p.regions.join())).size === 100 && sbPack.puzzles.every(goodSb));

  // Every trick move must agree with the answer, and "Show me" over and over must finish each puzzle.
  const sbHintsOk = sbPack.puzzles.every((p: SbSaved) => {
    const b = p.regions.map(() => Array(8).fill(SB_EMPTY));
    for (let i = 0; i < 200; i++) {
      const h = sbHint(b, p.regions, p.solution);
      if (h.kind !== "step") break;
      if (h.star) {
        if (p.solution[h.star[0]] !== h.star[1]) return false;
        b[h.star[0]][h.star[1]] = SB_STAR;
      }
      for (const [r, c] of h.cross) {
        if (p.solution[r] === c) return false;
        b[r][c] = SB_CROSS;
      }
    }
    return p.solution.every((c, r) => b[r][c] === SB_STAR);
  });
  check("SB hints alone solve all 5 pack puzzles, every move correct", sbHintsOk);

  const p1: SbSaved = sbPack.puzzles[0];
  const b1 = p1.regions.map(() => Array(8).fill(SB_EMPTY));
  const wrongCol = p1.solution[0] === 0 ? 1 : 0;
  b1[0][wrongCol] = SB_STAR;
  const h1 = sbHint(b1, p1.regions, p1.solution);
  check("SB hint points at a wrong star first", h1.kind === "mistake" && h1.clear![1] === wrongCol);
}

// One-star Hard (Colin 11/10; 100 since 12/2): 100 puzzles, one answer each, even regions, graded Hard (a group move, never a What if),
// all different, and "Show me" over and over finishes every one with every move right.
const sbHardFile = "packs/starbattle8-hard.json";
check("SB Hard pack exists", existsSync(sbHardFile));
if (existsSync(sbHardFile)) {
  const hp = JSON.parse(readFileSync(sbHardFile, "utf8")).puzzles as SbSaved[];
  const hardOk = (p: SbSaved) => {
    const { min, max } = regionSizes(p.regions);
    return starsOk(p.solution) && min >= MIN_REGION && max <= MAX_REGION && sbCount(p.regions) === 1 && sbGrade(p.regions).level === "Hard";
  };
  check(`SB Hard pack: 100 different puzzles, one answer each, even regions, graded Hard`,
    hp.length === 100 && new Set(hp.map((p) => p.regions.join())).size === 100 && hp.every(hardOk));
  const hardHints = hp.every((p) => {
    const b = p.regions.map(() => Array(8).fill(SB_EMPTY));
    for (let i = 0; i < 300; i++) {
      const h = sbHint(b, p.regions, p.solution);
      if (h.kind !== "step" || h.chain) break;
      if (h.star) { if (p.solution[h.star[0]] !== h.star[1]) return false; b[h.star[0]][h.star[1]] = SB_STAR; }
      for (const [r, c] of h.cross) { if (p.solution[r] === c) return false; b[r][c] = SB_CROSS; }
    }
    return p.solution.every((c, r) => b[r][c] === SB_STAR);
  });
  check("SB Hard: hints alone solve all 50 with no What if, every move correct", hardHints);
}

// The harder tricks (Would block, groups, What if) must never make a move that disagrees with the answer.
const sbSound = Array.from({ length: 15 }, () => {
  const sol = placeStars(8);
  const regions = repair(growRegions(sol), sol, (r, found) => sbCount(r, 2, found));
  if (!regions) return true;
  return sbSolveWith(regions).steps.every((st) =>
    (!st.star || sol[st.star[0]] === st.star[1]) && st.cross.every(([r, c]) => sol[r] !== c));
});
check("SB all tricks: every move in 15 random puzzles matches the answer", sbSound.every(Boolean));

const sbExpertFile = "packs/starbattle8-expert.json";
if (existsSync(sbExpertFile)) {
  const exAll = JSON.parse(readFileSync(sbExpertFile, "utf8")).puzzles as SbSaved[];
  // Colin 12/2: 100 Experts. Every one: one answer, different, graded Expert.
  check("SB Expert pack: 100 different puzzles, one answer each, graded Expert", exAll.length === 100
    && new Set(exAll.map((p) => p.regions.join())).size === 100 && exAll.every((p) => starsOk(p.solution) && sbCount(p.regions) === 1 && sbGrade(p.regions).level === "Expert"));
  const ex = exAll[0];
  check("SB Expert puzzle: one answer, graded Expert", sbCount(ex.regions) === 1 && sbGrade(ex.regions).level === "Expert");
  const b = ex.regions.map(() => Array(8).fill(SB_EMPTY));
  let ok = true;
  let chainsOk = true, chains = 0;
  for (let i = 0; i < 300 && ok; i++) {
    const h = sbHint(b, ex.regions, ex.solution);
    if (h.kind !== "step") break;
    // The What if play-through must be honest: pretend star + each forced move really empties the named line.
    if (h.chain) {
      chains++;
      const t = b.map((row) => [...row]);
      t[h.cross[0][0]][h.cross[0][1]] = SB_STAR;
      for (const [r, c] of h.pretendCross!) if (t[r][c] === SB_EMPTY) t[r][c] = SB_CROSS;
      for (const st of h.chain) {
        if (st.star) t[st.star[0]][st.star[1]] = SB_STAR;
        for (const [r, c] of st.cross) if (t[r][c] === SB_EMPTY) t[r][c] = SB_CROSS;
      }
      chainsOk &&= h.chain.length <= 5 && h.dead!.cells.every(([r, c]) => t[r][c] === SB_CROSS);
    }
    if (h.star) ok = ex.solution[h.star[0]] === h.star[1], b[h.star[0]][h.star[1]] = SB_STAR;
    for (const [r, c] of h.cross) ok &&= ex.solution[r] !== c, b[r][c] = SB_CROSS;
  }
  check("SB Expert: hints alone solve it, every move correct", ok && ex.solution.every((c, r) => b[r][c] === SB_STAR));
  check(`SB Expert: every What if play-through (${chains}) ends with its line empty, 5 moves or fewer`, chains > 0 && chainsOk);

  // A wrong star's hint says WHY (Colin, 10/20), and its play-through really empties the line it names.
  let whyOk = true, played = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (ex.solution[r] === c) continue;
      const w = ex.regions.map(() => Array(8).fill(SB_EMPTY));
      w[r][c] = SB_STAR;
      const h = sbHint(w, ex.regions, ex.solution);
      whyOk &&= h.kind === "mistake" && /can't be right\. \S/.test(h.explain);
      if (!h.chain) continue;
      played++;
      const t = w.map((row) => [...row]);
      for (const [a, b] of h.pretendCross!) if (t[a][b] === SB_EMPTY) t[a][b] = SB_CROSS;
      for (const st of h.chain) {
        if (st.star) t[st.star[0]][st.star[1]] = SB_STAR;
        for (const [a, b] of st.cross) if (t[a][b] === SB_EMPTY) t[a][b] = SB_CROSS;
      }
      whyOk &&= h.chain.length <= 5 && h.dead!.cells.every(([a, b]) => t[a][b] === SB_CROSS);
    }
  }
  console.log(`      (${played} of 56 wrong stars get a play-through)`);
  check("SB wrong star: every hint says why, and every play-through is honest", whyOk);
}

// Buddy standard §1–2 (10/21): the header face sits at the same spot on Home, Packs and Stats, centre (34, safe top + 34),
// 40 wide in a 44 tap area; one 650ms linear "hello" for tap and idle; idle waits 10 quiet seconds and skips the rest.
{
  const css = readFileSync("web/screens.css", "utf8");
  const px = (re: RegExp) => { const m = css.match(re); return m ? m.slice(1).map(Number) : [NaN]; };
  const [padTop, padLeft] = px(/\.page \{[^}]*padding: (\d+)px (\d+)px/);
  const [mTop, mLeft] = px(/\.brandbar \{[^}]*margin: (-?\d+)px 0 0 (-?\d+)px/);
  const [btn, btnPad] = px(/\.logo-btn \{ width: (\d+)px;[^}]*padding: (\d+)px/);
  const [face] = px(/\.logo \{ width: (\d+)px; height: \1px/);
  check("header face: 44 tap area at (12, 12), 40 face centred at (34, safe top + 34)",
    btn === 44 && face === 40 && padLeft + mLeft === 12 && padTop + mTop === 12 && padLeft + mLeft + btnPad + face / 2 === 34 && btnPad * 2 + face === btn);
  check("header face: one hello, 650ms linear (wiggle, wink, smile), the old hop gone",
    /\.logo\.hello \{ animation: sbHello 0\.65s linear; \}/.test(css) && /20% \{ transform: rotate\(-14deg\) scale\(1\.12\); \}/.test(css)
    && /\.logo\.hello \.eye-r \{ animation: sbWink 0\.65s linear/.test(css) && /translateY\(7\.5px\) scaleY\(1\.25\)/.test(css) && !/sbHop|pick-scrim/.test(css));
  const pagesOk = ["home", "packs", "stats"].every((p) => /<header class="brandbar">\s*<button class="logo-btn" id="logoBtn"/.test(readFileSync(`web/${p}.html`, "utf8"))
    && readFileSync(`web/${p}.js`, "utf8").includes('headerLogo($("logoBtn")'));
  check("header face on Home, Packs and Stats; Packs and Stats taps go to Library",
    pagesOk && ["packs", "stats"].every((p) => readFileSync(`web/${p}.js`, "utf8").includes('post({ type: "tab", name: "Library" })')));
  const { IDLE_MS, idleWinkAllowed } = await import("../web/screens.js");
  const ok = { focused: true, hidden: false, reduced: false, splash: false, shown: true, popup: false };
  check("idle wink: after 10s; skipped in the background, with Reduce Motion, during the opening, with the face hidden or a pop-up up",
    IDLE_MS === 10000 && idleWinkAllowed(ok) && [["focused", false], ["hidden", true], ["reduced", true], ["splash", true], ["shown", false], ["popup", true]]
      .every(([k, v]) => !idleWinkAllowed({ ...ok, [k as string]: v })));
}

// Double Star Battle (10/22): every puzzle has one answer and Hint alone finishes it (details: starbattle_double.ts).
if (here("double")) {
  const { spawnSync } = await import("node:child_process");
  check("Double Star Battle: one answer each, Hint alone solves all 50",
    spawnSync(process.execPath, ["checks/starbattle_double.ts"], { encoding: "utf8" }).status === 0);
}

// Water Sort (10/22): 30 levels, each fair and finished by following Hint (details: watersort.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Water Sort: 30 fair levels, Hint alone solves each",
    spawnSync(process.execPath, ["checks/watersort.ts"], { encoding: "utf8" }).status === 0);
}

// Block Drop (10/22): pieces, turns, line clears, scoring, game over (details: blocks.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Block Drop: game logic checks pass", spawnSync(process.execPath, ["checks/blocks.ts"], { encoding: "utf8" }).status === 0);
}

// Import tab (10/22): day groups, size/stars rule, valid imports, the hand builder's verdicts (details: import.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Import: list grouping, import checks and the hand builder's verdicts", spawnSync(process.execPath, ["checks/import.ts"], { encoding: "utf8" }).status === 0);
}

// Star Battle for imports (10/22): any size 5–12 with 1–3 stars; packed puzzles unchanged (details: starbattle_any.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Star Battle any size and stars: one answer, Hint never wrong, packs grade and hint as before",
    spawnSync(process.execPath, ["checks/starbattle_any.ts"], { encoding: "utf8" }).status === 0);
}

// Triple Star Battle (12×12, 3 stars, 10/22): one answer each, Hint alone solves all 10 (details: starbattle_triple.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Triple Star Battle Hard + Expert: one answer each, Hint alone solves all 50 of each",
    ["packs/starbattle12-triple-expert.json", "packs/starbattle12-triple-whatif.json"].every((f) =>
      spawnSync(process.execPath, ["checks/starbattle_triple.ts", f], { encoding: "utf8" }).status === 0));
}

// Killer and Thermo Sudoku (10/22): one answer each, hints alone solve them, classic packs unchanged (sudoku_variants.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Killer + Thermo Sudoku: one answer each, Hint alone solves all 10, classic hints unchanged",
    spawnSync(process.execPath, ["checks/sudoku_variants.ts"], { encoding: "utf8" }).status === 0);
}

// Nonogram (10/23): line solver right, every pack picture has one answer, Hint alone solves all 15 (nonogram.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Nonogram: line solver, one answer each, Hint alone solves all 15 by line logic",
    spawnSync(process.execPath, ["checks/nonogram.ts"], { encoding: "utf8" }).status === 0);
}

// Shikaku (10/24): one answer each, Hint alone solves all 30 (full and partial patches), hints never wrong (shikaku.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Shikaku: one answer each, Hint alone solves all 30, hints never wrong (partial patches too)",
    spawnSync(process.execPath, ["checks/shikaku.ts"], { encoding: "utf8" }).status === 0);
}

// The snake games (12/27): 60 different levels, each solved from its stored answer and by following Hint (snakes.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Snake Burrows + Snake Drop: all 60 levels finish, Hint works from any mess you make",
    spawnSync(process.execPath, ["checks/snakes.ts"], { encoding: "utf8" }).status === 0);
  const t = readFileSync("web/snakes.js", "utf8");
  check("Snake games save hint detail, replay hints, and only draw while something moves",
    (t.match(/hintStep\(s, /g) ?? []).length >= 3 && t.includes("logSolve({ hd: s.hd, g: GAME") && t.includes("s.hd = saved.hd") && /replaySource\(\(\) => \(\{ board: /.test(t) && /if \(!moving\(\) && t > until\) \{ running = false; \}/.test(t));
}

// Weekly streak + hint detail (Colin 11/1): a week counts at 3 puzzles (any days, Mon–Sun); this week joins the streak
// once it's done; every game saves how far each hint went and its trick, in the saved game and the solve log.
{
  const { streaks, weekStart } = await import("../web/screens.js");
  const { hintStep } = await import("../web/bridge.js");
  const now = new Date(2026, 10, 1, 20).getTime(); // a Sunday evening
  const wk = (n: number, d: number) => weekStart(now) - n * 7 * 864e5 + d * 864e5 + 10 * 36e5;
  const log = (weeks: number[][]) => weeks.flatMap((days, n) => days.map((d) => ({ g: "sudoku", pack: "easy", p: 1, ms: 1, hints: 0, at: wk(n, d) })));
  const a = streaks(log([[0, 3], [0, 1, 1], [2, 4, 6], [1], [0, 0, 0], [5, 5, 5], [6, 6, 6]]), now); // this week 2: not yet
  const b = streaks(log([[0, 3, 6], [0, 1, 1], [2, 4, 6]]), now);
  const c = streaks(log([[0], [1, 2]]), now);
  check(`weekly streak: 2 last weeks done + this week at 2 = ${a.current} (best ${a.best}); this week done too = ${b.current}; never 3 in a week = ${c.current}`,
    a.current === 2 && a.best === 3 && b.current === 3 && b.best === 3 && c.current === 0 && c.best === 0);
  const s: any = {};
  hintStep(s, 1, "Pointing"); hintStep(s, 2); hintStep(s, 3); hintStep(s, 1, "Pointing"); hintStep(s, 1, "X-wing");
  check(`hint detail: steps ${s.hd.steps.join("/")}, tricks ${JSON.stringify(s.hd.tricks)}`,
    s.hd.steps.join() === "3,1,1" && s.hd.tricks.Pointing === 2 && s.hd.tricks["X-wing"] === 1);
  // Hint history (11/1): one entry per hint asked, with how far it went.
  check(`hint history: ${s.hd.log.map((h: any) => `${h.k} ${h.n}`).join(", ")}`, s.hd.log.length === 3 && s.hd.log.map((h: any) => `${h.k}${h.n}`).join() === "Pointing3,Pointing1,X-wing1");
  const wired = ["sudoku", "starbattle", "watersort", "nonogram", "shikaku"].filter((g) => {
    const t = readFileSync(`web/${g}.js`, "utf8");
    return (t.match(/hintStep\(s, /g) ?? []).length >= 2 && t.includes(`logSolve({ hd: s.hd, g: "${g}"`) && t.includes("hd: s.hd") && t.includes("s.hd = saved.hd");
  });
  // Start fresh (11/2): the solve log keeps everything, but only the streak sees solves from before FRESH_AT.
  {
    const b = await import("../web/bridge.js");
    const store: Record<string, string> = {}, old = (globalThis as any).localStorage;
    (globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
    store["solvebuddy.solves"] = JSON.stringify([{ g: "sudoku", pack: "easy", p: 1, ms: 1, hints: 0, at: b.FRESH_AT - 1 }]);
    b.logSolve({ g: "sudoku", pack: "easy", p: 2, ms: 1, hints: 0 });
    const shown = b.solves().length, kept = b.allSolves().length;
    (globalThis as any).localStorage = old;
    check(`Start fresh: cutoff ${new Date(b.FRESH_AT).toISOString().slice(0, 10)}; old solve hidden but kept (${shown} shown, ${kept} kept); streak reads every solve`,
      new Date(b.FRESH_AT).toISOString().slice(0, 10) === "2026-11-02" && shown === 1 && kept === 2 && /streaks\(log = allSolves\(\)/.test(readFileSync("web/screens.js", "utf8")));
  }
  check(`hint detail saved by every game (${wired.join(", ")})`, wired.length === 5);
  // Hint replay (11/1): every game keeps a frame per hint and can open as a replay, after its own puzzle loads.
  const replay = ["sudoku", "starbattle", "watersort", "nonogram", "shikaku"].filter((g) => {
    const t = readFileSync(`web/${g}.js`, "utf8");
    // (never between an if and its else: that once sent every normal puzzle down the "import" path)
    return /replaySource\(\(\) => \(\{ board: /.test(t) && /load\(idx, packName, true\);[\s\S]{0,400}?if \(REPLAY\) startReplay\(/.test(t) && !/startReplay\([^\n]*\n\s*else\b/.test(t); });
  check(`hint replay wired in every game (${replay.join(", ")})`, replay.length === 5);
  // "See your hints" (11/2: it landed on Library and stayed): the solve rides along with the close, every tab page
  // passes it on, and Stats keeps looking until the solve itself has arrived.
  const br = readFileSync("web/bridge.js", "utf8"), st = readFileSync("web/stats.js", "utf8");
  const tabs = ["home", "packs", "import"].filter((f) => /sbRefresh = \(left\) => \{\s*hopToStats\(left\)/.test(readFileSync(`web/${f}.js`, "utf8")));
  check(`"See your hints" hands the solve over with the close (tabs: ${tabs.join(", ")})`,
    /openSolve: askedSolve/.test(br) && /askedSolve = at;/.test(br) && /left\?\.openSolve/.test(br) && tabs.length === 3
    && /noteWatch = setInterval/.test(st) && /!solves\(\)\.some\(\(e\) => e\.at === n\.at\)\) return false/.test(st));
}

{
  // Sudoku numbers on iPad (Colin 11/5): CSS zoom left the numbers small on his iPad, so the board scales by transform.
  const page = readFileSync("web/sudoku.html", "utf8");
  check("Sudoku's iPad board scales by transform, not CSS zoom, with pencil marks at 8px",
    /\.zview \{ zoom: 1; transform: scale\(var\(--bz, 1\)\)/.test(page) && /html\.tablet \.cell \.ctr, html\.tablet \.cell \.cn \{ font-size: 8px; \}/.test(page));
}

// Hint walkthroughs (Colin 11/5): every Sudoku pack, played by hints, against his rules (details: sudoku_walk.ts).
{
  const { spawnSync } = await import("node:child_process");
  check("Sudoku hint walkthroughs: right number, true rule-outs, each stands alone, plain words",
    spawnSync(process.execPath, ["checks/sudoku_walk.ts"], { encoding: "utf8" }).status === 0);
}

// Nonogram on iPad (Colin 11/6): the clue bar sits off the board. iPhone keeps its own rules (all of this is under html.tablet).
check("Nonogram's iPad clue bar sits in the empty space, with bigger numbers", /html\.tablet \.cbar \{ left: calc\(32px \+ var\(--bw/.test(readFileSync("web/nonogram.html", "utf8")));

// Star Battle route hints (Colin 11/6): every pack solved by hints that head for the next star (details: starbattle_route.ts).
if (here("route")) {
  const { spawnSync } = await import("node:child_process");
  check("Star Battle route hints: right stars, nothing true crossed out, plain words, long routes ask first",
    spawnSync(process.execPath, ["checks/starbattle_route.ts"], { encoding: "utf8" }).status === 0);
}

// Five Letters (Colin 11/6): repeated letters score as often as they're in the word; the lists are clean.
{
  const { score, hintSpot } = await import("../engine/fiveletters/game.ts");
  const w = JSON.parse(readFileSync("packs/fiveletters-words.json", "utf8"));
  check("Five Letters scoring: repeated letters and right spots first", score("speed", "abide").join("") === "mmnmn" && score("erase", "speed").join("") === "nmmnn"
    && score("plant", "plant").join("") === "rrrrr" && score("llama", "hello").join("") === "nnmmm" && hintSpot(["plant"], "plumb", []) === 2);
  // The hint (Colin 12/2): a letter you haven't found (in word order, never one already given), then where one goes.
  const { hintLetter } = await import("../engine/fiveletters/game.ts");
  const hl = [hintLetter(["crane", "brain"], "trail", [], []), hintLetter(["crane", "brain"], "trail", ["t"], []),
    hintLetter(["crane", "brain"], "trail", ["t", "l"], []), hintLetter(["trail"], "trail", [], [])];
  check(`Five Letters hint: ${JSON.stringify(hl)} = T, then L, then spot 1, then nothing`,
    JSON.stringify(hl) === '[{"letter":"t"},{"letter":"l"},{"spot":0},null]');
  check(`Five Letters words: ${w.answers.length} answers, all guessable and five letters`, w.answers.length > 500 && w.answers.every((x: string) => x.length === 5 && w.guesses.includes(x)));
}

// Groups (Colin 11/6): traps are real, and every board has exactly one answer, even with lots of shared words.
{
  const { STARTERS, answers, bestFour, cleanWords, deal, traps } = await import("../engine/groups/game.ts");
  const four = bestFour(STARTERS)!;
  let dealt = 0, unique = true;
  for (let i = 0; i < 40; i++) { const d = deal(four); if (d) { dealt++; unique &&= answers(d) === 1 && new Set(d.flatMap((x) => x.words.map((w) => w.toLowerCase()))).size === 16; } }
  check(`Groups: best 4 has ${traps(four)} trap(s), 40 boards with one answer each`, traps(four) >= 1 && dealt === 40 && unique);
  const twins = [1, 2, 3, 4].map((id) => ({ id, name: "", d: 0, words: ["a", "b", "c", "d"] }));
  check("Groups: four identical groups never make a board, and word lists stay clean", deal(twins) === null && cleanWords(["Key", " key ", "", "Saw"]).join() === "Key,Saw");
}

// Weak signal (Colin 11/10): the app's pages open without asking the internet for anything, fonts included.
{
  const { spawnSync } = await import("node:child_process");
  const ok = spawnSync(process.execPath, ["scripts/build_site.ts"], { encoding: "utf8" }).status === 0;
  const pages = ok ? readdirSync("_site/app").map((f) => readFileSync(`_site/app/${f}`, "utf8")) : [];
  check("app pages carry their own fonts and load nothing from the internet", ok && pages.length >= 12
    && pages.every((h) => h.includes("font/woff2;base64") && !/(href|src)="https?:/.test(h) && !h.includes("fonts.googleapis")));
}

// Every game counts toward the week (Colin 12/2: a Five Letters word didn't count). Pack-less games log a play that
// the streak sees and per-pack stats don't.
{
  const b = await import("../web/bridge.js"), sc = await import("../web/screens.js");
  const store: Record<string, string> = {}, old = (globalThis as any).localStorage;
  (globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
  b.logPlay("fiveletters", 5000); b.logPlay("groups", 5000); b.logPlay("blocks", 5000);
  const week = sc.weekCounts(b.allSolves())[sc.weekKey(Date.now())] ?? 0, perPack = b.solves().length;
  (globalThis as any).localStorage = old;
  const src = (f: string) => readFileSync(`web/${f}.js`, "utf8");
  const wiredPlays = (src("fiveletters").match(/logPlay\("fiveletters"/g) ?? []).length === 2 && src("groups").includes('logPlay("groups"') && src("blocks").includes('logPlay("blocks"');
  const games = Object.keys(b.GAMES).every((g) => src(g).includes(`logSolve({ hd: s.hd, g: "${g}"`)
    || (src(g).includes(`start("${g}")`) && src(g).includes('from "./snakes.js"') && src("snakes").includes("logSolve({ hd: s.hd, g: GAME"))); // the two snake games share snakes.js
  check(`every game counts toward the week: 3 plays = ${week} this week, ${perPack} in per-pack stats; won + missed words, Groups, Block Drop and all pack games log`,
    week === 3 && perPack === 0 && wiredPlays && games);
}

// Lists open at once (Colin 12/15: even a short cascade felt slow with 450 Star Battle levels). No pack row or level
// tile animates on its own or waits its turn; the whole screen slides in as one piece, quickly, and never blocks taps.
{
  const home = readFileSync("web/home.js", "utf8") + readFileSync("web/import.js", "utf8"), css = readFileSync("web/screens.css", "utf8") + readFileSync("web/import.html", "utf8");
  const rule = (sel) => css.match(new RegExp(`(^|\\n)${sel.replace(".", "\\.")} \\{[^}]*\\}`))?.[0] ?? "";
  const noTileAnim = ![".c-row", ".ptile", ".btile"].some((sel) => /animation/.test(rule(sel))) && !/sbTileIn|var\(--i\)/.test(css)
    && !/CASCADE|--i:/.test(home);
  const slide = Number(css.match(/\.gameview\.enter \{ animation: sbSlideIn ([\d.]+)s/)?.[1]);
  const noBlock = !/\.gameview[^{]*\{[^}]*pointer-events:\s*none/.test(css);
  check(`lists open at once: no tile cascades, the screen slides in as one piece in ${slide}s, taps never blocked`,
    noTileAnim && slide > 0 && slide <= 0.3 && noBlock);
}

if (failed) process.exit(1);
