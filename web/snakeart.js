// The two snake games' colours, and a small still picture of a level (Library's Resume / View solved card).
export const SNAKE_COLORS = { red:'#E5484D', blue:'#2F8CF0', green:'#43AA4E', yellow:'#F0B411', purple:'#8B5CE0', orange:'#F47B20', pink:'#EC6BAE', teal:'#0FA08F' };
const C = 20; // px per square
const mid = (c, w) => [(c % w + .5) * C, (Math.floor(c / w) + .5) * C];
const body = (cells, w, col, inner) => { const p = cells.map((c) => mid(c, w).join(" ")).join("L"), [x, y] = mid(cells[0], w);
  return `<path d="M${p}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>${inner ? `<path d="M${p}" fill="none" stroke="${inner}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` : ""}`
    + `<circle cx="${x - 3}" cy="${y}" r="2.4" fill="#fff"/><circle cx="${x + 3}" cy="${y}" r="2.4" fill="#fff"/><circle cx="${x - 3}" cy="${y}" r="1.2" fill="#2A211B"/><circle cx="${x + 3}" cy="${y}" r="1.2" fill="#2A211B"/>`; };
const hole = (c, w, col) => { const [x, y] = mid(c, w); return `<circle cx="${x}" cy="${y}" r="8.5" fill="${col}"/><circle cx="${x}" cy="${y}" r="5" fill="#1D1512"/>`; };
const cell = (c, w, fill, r = 3, pad = .6) => `<rect x="${c % w * C + pad}" y="${Math.floor(c / w) * C + pad}" width="${C - pad * 2}" height="${C - pad * 2}" rx="${r}" fill="${fill}"/>`;
// board = a saved board (snakes.js keep()), or null for the level as it starts.
export function burrowsPicture(p, board) { const w = p.w, h = p.h, b = board ?? { gone: 0, holes: p.holes, snakes: p.snakes }, wall = new Set(p.walls);
  let o = `<rect width="${w * C}" height="${h * C}" fill="#CDB899"/>`; for (let c = 0; c < w * h; c++) o += cell(c, w, wall.has(c) ? "#888D96" : "#EADBC2");
  for (const t of p.stones) if (b.gone < t.n) o += cell(t.c, w, "#F1ECE4", 4, 1.5);
  for (const k of b.holes) o += hole(k.c, w, SNAKE_COLORS[k.col]); for (const k of b.snakes) o += body(k.cells, w, SNAKE_COLORS[k.cols[0]], k.cols[1] && SNAKE_COLORS[k.cols[1]]);
  return `<svg width="${w * C}" height="${h * C}" viewBox="0 0 ${w * C} ${h * C}" aria-hidden="true">${o}</svg>`; }
export function dropPicture(p, board) { const w = p.map[0].length, h = p.map.length, at = (ch) => p.map.flatMap((r, y) => [...r].flatMap((x, i) => (x === ch ? [y * w + i] : []))), b = board ?? { snake: p.snake, fruit: at("*"), crates: at("B") };
  let o = `<rect width="${w * C}" height="${h * C}" fill="#BFE1F8"/>`; const ground = new Set(at("#"));
  for (const c of ground) o += cell(c, w, "#A8714A", 0, -.2) + (ground.has(c - w) ? "" : `<rect x="${c % w * C}" y="${Math.floor(c / w) * C}" width="${C}" height="5" fill="#4FA454"/>`);
  for (const c of at("^")) { const [x, y] = mid(c, w); o += `<path d="M${x - 8} ${y + 10}l4-12 4 12zM${x} ${y + 10}l4-12 4 12z" fill="#6B2F5B"/>`; }
  for (const c of at("O")) o += hole(c, w, b.fruit.length ? "#A79C90" : "#F0B411"); for (const c of b.crates) o += cell(c, w, "#E0A253", 2, 1);
  for (const c of b.fruit) { const [x, y] = mid(c, w); o += `<circle cx="${x}" cy="${y + 1}" r="6" fill="#E5484D"/><path d="M${x} ${y - 5}q4-5 7-2" stroke="#4FA454" stroke-width="2" fill="none"/>`; }
  return `<svg width="${w * C}" height="${h * C}" viewBox="0 0 ${w * C} ${h * C}" aria-hidden="true">${o}${body(b.snake.filter((c) => c < w * h), w, "#2F6FD6")}</svg>`; }
