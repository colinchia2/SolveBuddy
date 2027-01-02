// Shared by Home, Packs and Stats: the face, game colours, the browser-only tab bar, and streak maths.
import { allSolves, haptic } from "./bridge.js";

export const $ = (id) => document.getElementById(id);
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

// The SolveBuddy face (the app icon's logo): blue, light-bulb eyes. Classes let the wink move the right eye and smile.
export const FACE = `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#4D96FF"/>
<g fill="#FFFFFF" stroke="#5D4E37" stroke-width="3" stroke-linejoin="round"><path d="M33 22 A8 8 0 0 1 38 36.2 L37 41 H29 L28 36.2 A8 8 0 0 1 33 22 Z"/></g>
<path d="M29.5 45 H36.5 M30.5 49 H35.5" stroke="#5D4E37" stroke-width="3" stroke-linecap="round"/>
<g class="eye-r"><path d="M67 22 A8 8 0 0 1 72 36.2 L71 41 H63 L62 36.2 A8 8 0 0 1 67 22 Z" fill="#FFFFFF" stroke="#5D4E37" stroke-width="3" stroke-linejoin="round"/>
<path d="M63.5 45 H70.5 M64.5 49 H69.5" stroke="#5D4E37" stroke-width="3" stroke-linecap="round"/></g>
<path class="smile" d="M25 57 Q50 85 75 57" stroke="#5D4E37" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

// The header face (Buddy standard §2, 10/21). One "hello" (CSS .hello: wiggle, wink, smile) for a tap and the idle
// wink. Tap = hello + a light haptic, then onTap (Packs and Stats go to Library). Idle = after 10 quiet seconds (no
// touch in this page), hello again with no haptic, every further 10 quiet seconds. Never while the face is hidden (a
// game view on Home), a pop-up is up, the opening animation is playing (html.splash), the tab is in the background
// (the app calls sbFocus), or Reduce Motion is on.
export const IDLE_MS = 10000;
export function headerLogo(btn, onTap) {
  btn.innerHTML = FACE;
  const face = btn.querySelector(".logo");
  const hello = () => {
    face.classList.remove("hello");
    void face.getBoundingClientRect(); // restart it if it's mid-play
    face.classList.add("hello");
  };
  btn.onclick = () => {
    hello();
    haptic("tap");
    onTap?.();
  };
  let quietSince = Date.now(), focused = true;
  const touched = () => (quietSince = Date.now());
  for (const ev of ["pointerdown", "touchstart", "keydown", "wheel", "scroll"]) addEventListener(ev, touched, { capture: true, passive: true });
  globalThis.sbFocus = (on) => { focused = on; touched(); };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  setInterval(() => {
    if (Date.now() - quietSince < IDLE_MS) return;
    touched();
    if (idleWinkAllowed({ focused, hidden: document.hidden, reduced: calm.matches, splash: document.documentElement.classList.contains("splash"),
      shown: !!btn.offsetParent, popup: !!document.querySelector(".scrim:not([hidden])") })) hello();
  }, 500);
}
// Pure, so the checks can test it.
export const idleWinkAllowed = (s) => s.focused && !s.hidden && !s.reduced && !s.splash && s.shown && !s.popup;

// Each game keeps its own tile colour (Star Battle coral, Sudoku teal); the app around them is blue.
export const LOOK = {
  starbattle: { bg: "#FBE3D6", ink: "#C24E2A", path: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z", size: "8×8" },
  sudoku: { bg: "#D7EEEA", ink: "#1F6F73", path: "M4 4h16v16H4z M4 9.3h16 M4 14.7h16 M9.3 4v16 M14.7 4v16", size: "9×9" },
  watersort: { bg: "#ECE2F7", ink: "#6A45B0", path: "M6 3v14a3 3 0 0 0 6 0V3 M5 3h8 M6 11h6 M15 8v9a2.5 2.5 0 0 0 5 0V8 M14.5 8h6", size: "Tubes" },
  blocks: { bg: "#F8EBC9", ink: "#8C5F00", path: "M4 13h5v5H4z M9 13h5v5H9z M14 13h5v5h-5z M9 8h5v5H9z", size: "Endless" },
  // Nonogram (Colin 10/23): a grid with a filled corner block and a clue tick, in its own slate blue.
  nonogram: { bg: "#E2E6F4", ink: "#3D4C8F", path: "M4 4h16v16H4z M4 12h16 M12 4v16 M6.5 6.5h3v3h-3z M14.5 14.5h3v3h-3z", size: "5–15" },
  // Groups (Colin 11/6): four tiles, one lit.
  groups: { bg: "#EEE3FB", ink: "#6B4AA3", path: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z", size: "Yours" },
  // Five Letters (Colin 11/6): a row of letter tiles.
  fiveletters: { bg: "#DDF1E4", ink: "#2E9E5B", path: "M3 9h5v6H3z M9.5 9h5v6h-5z M16 9h5v6h-5z", size: "Endless" },
  // Shikaku (Colin 10/24): a square cut into rectangles, in its own green.
  shikaku: { bg: "#DDF1E4", ink: "#2E7D4F", path: "M4 4h16v16H4z M4 11h9 M13 4v16 M13 15h7", size: "8–12" },
  // Snake Burrows and Snake Drop (Colin 12/27): a snake winding into its hole; a snake dropping onto a ledge.
  burrows: { bg: "#F6E3D0", ink: "#A0561F", path: "M3 18h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h5 M18 7.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", size: "Levels" },
  // Tower Topplers (Arcade, Colin 1/2/2027): a cannon on its wheel, firing.
  crowdcannon: { bg: "#DCEBFB", ink: "#1F66C1", path: "M5 15.500L14 6l4 4-9 9 M8.500 21a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M19 5.500l1.500-1.500 M16.500 4V2.500 M20.500 8H22", size: "Early" },
  // Zombie Gates (Arcade, Colin 12/28): a skull.
  lemonade: { bg: "#FBEFB8", ink: "#8A6A00", path: "M5.500 8h13l-1.600 12.500H7.100z M6.200 12.500h11.600 M12 8l2.200-5H17", size: "Early" },
  zombies: { bg: "#DCE6DF", ink: "#3E5A49", path: "M12 3a7.500 7.500 0 0 0-7.500 7.500c0 2.400 1.200 4.300 3 5.500V20h9v-4c1.800-1.200 3-3.100 3-5.500A7.500 7.500 0 0 0 12 3z M9 10.500v1 M15 10.500v1 M10.500 20v-2.500 M13.500 20v-2.500", size: "Early" },
  snakedrop: { bg: "#DCEAF6", ink: "#2C6FA8", path: "M4 4h7a3 3 0 0 1 3 3v7 M10.5 11l3.5 3.5 3.500-3.500 M4 20h16", size: "Levels" },
};
// Shikaku's patch colours (docs/design/shikaku_mockup.html): [soft fill, strong colour]; touching patches never share
// one, and a solved puzzle shows each patch solid in its strong colour.
export const SHK_COLORS = [["#DCEAFE", "#2F6FD6"], ["#FBE3D6", "#C24E2A"], ["#DDF1E4", "#2E8B57"], ["#EEE3FB", "#7B4FC9"], ["#FFF1C7", "#C9930E"],
  ["#DDF2F4", "#1E8C99"], ["#FBE0EC", "#C2477D"]];
// A Shikaku board, small: patches = [{ r, c, w, h, k }] (k = colour). solid = the finished picture.
export function shikakuPicture(n, patches, size, solid = true) {
  const u = size / n;
  const rects = patches.map((P) => `<rect x="${(P.c * u + 0.6).toFixed(2)}" y="${(P.r * u + 0.6).toFixed(2)}" width="${(P.w * u - 1.2).toFixed(2)}" height="${(P.h * u - 1.2).toFixed(2)}" rx="${Math.max(1, u * 0.18).toFixed(2)}" fill="${SHK_COLORS[P.k % SHK_COLORS.length][solid ? 1 : 0]}"${solid ? "" : ` stroke="${SHK_COLORS[P.k % SHK_COLORS.length][1]}" stroke-width="1"`}/>`).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:block;background:#FFFDF9">${rects}</svg>`;
}
// Patches-style clues (Colin 10/24): a small tile in the clue's shape, in the clue's own colour, the number on it.
// Tile size as a share of a square: [width, height]. "a" (any) is a dashed square.
export const SHK_TILE = { s: [0.6, 0.6], t: [0.42, 0.74], w: [0.74, 0.42], a: [0.64, 0.64] };
export const shkClueColor = (i) => i % SHK_COLORS.length;
// A Shikaku board for the Resume sheet (Colin 10/24: "at least the grid with the numbers"): the grid, the patches you
// drew (soft) or the finished ones (solid), and every clue on top.
export function shikakuBoard(puzzle, patches, size, solid = false) {
  const n = puzzle.size, u = size / n;
  const lines = Array.from({ length: n - 1 }, (_, i) => { const p = ((i + 1) * u).toFixed(2); return `<path d="M${p} 0V${size}M0 ${p}H${size}" stroke="#E6DACD" stroke-width=".8"/>`; }).join("");
  const pic = shikakuPicture(n, patches, size, solid).replace(/^<svg[^>]*>|<\/svg>$/g, "");
  const fs = Math.max(7, u * 0.5).toFixed(1);
  const clues = puzzle.clues.map(([r, c, num, sh], i) => {
    const cx = (c + 0.5) * u, cy = (r + 0.5) * u;
    const txt = num ? `<text x="${cx.toFixed(2)}" y="${(cy + u * 0.17).toFixed(2)}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="${fs}" fill="${puzzle.style || solid ? "#fff" : "#2A211B"}">${num}</text>` : "";
    if (!puzzle.style) return txt;
    const [tw, th] = SHK_TILE[sh ?? "a"], col = SHK_COLORS[shkClueColor(i)][1];
    return `<rect x="${(cx - (tw * u) / 2).toFixed(2)}" y="${(cy - (th * u) / 2).toFixed(2)}" width="${(tw * u).toFixed(2)}" height="${(th * u).toFixed(2)}" rx="${(u * 0.12).toFixed(2)}" fill="${col}"${(sh ?? "a") === "a" ? ` fill-opacity=".55" stroke="${col}" stroke-dasharray="2 1.5"` : ""}/>${txt}`;
  }).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:block;background:#FFFDF9">${lines}${pic}${clues}</svg>`;
}
// Colour the answer's patches so no two touching ones match (for pictures of a puzzle nobody coloured by hand).
export function shikakuColors(rects) {
  const touch = (a, b) => a.r <= b.r + b.h && b.r <= a.r + a.h && a.c <= b.c + b.w && b.c <= a.c + a.w
    && !((a.r + a.h === b.r || b.r + b.h === a.r) && (a.c + a.w === b.c || b.c + b.w === a.c)); // corners don't count
  const out = [];
  rects.forEach((R, i) => {
    const used = new Set(out.filter((P, j) => j < i && touch(P, R)).map((P) => P.k));
    let k = (R.r * 7 + R.c * 3) % SHK_COLORS.length;
    for (let t = 0; t < SHK_COLORS.length && used.has(k); t++) k = (k + 1) % SHK_COLORS.length;
    out.push({ ...R, k });
  });
  return out;
}
// A solved Nonogram picture, small (pack rows, the Resume sheet): the filled squares in the puzzle's colour.
export function nonoPicture(sol, size, color) {
  const n = sol.length, u = size / n;
  let o = "";
  sol.forEach((row, r) => [...row].forEach((v, c) => { if (v === "X") o += `<rect x="${(c * u).toFixed(2)}" y="${(r * u).toFixed(2)}" width="${(u + 0.05).toFixed(2)}" height="${(u + 0.05).toFixed(2)}" fill="${color}"/>`; }));
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:block;background:#FFFDF9">${o}</svg>`;
}
export const gameIcon = (look, box, icon) => `<span class="gico" style="width:${box}px;height:${box}px;border-radius:${Math.round(box / 4.5)}px;background:${look.bg}" aria-hidden="true">
<svg width="${icon}" height="${icon}" viewBox="0 0 24 24" fill="none" stroke="${look.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${look.path}"/></svg></span>`;

// A small progress ring (calmer screens, Colin 10/23): shown with "5/20" instead of a full-width bar and a sentence.
export function ring(done, n, size = 18) {
  const r = 7, c = 2 * Math.PI * r, f = c * (done / Math.max(1, n));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="${r}" fill="none" stroke="rgba(42,33,27,0.12)" stroke-width="2.5"/>${done
    ? `<circle cx="9" cy="9" r="${r}" fill="none" stroke="#2F6FD6" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${f.toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 9 9)"/>` : ""}</svg>`;
}
// A pack's name split into its family and its own short name: "Starter – Single" → { group: "Starter", short: "Single" }.
// A name with no family ("Killer") has group "".
export function setParts(name) {
  const i = name.indexOf(" – ");
  return i < 0 ? { group: "", short: name } : { group: name.slice(0, i), short: name.slice(i + 3) };
}
export const CHEVRON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A99A8D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
export const DOWNLOAD = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1F57B5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12 M7 10l5 5 5-5 M4 19h16"/></svg>`;

export const FLAME =`<svg width="16" height="16" viewBox="0 0 24 24" fill="#E8743F" aria-hidden="true"><path d="M12 2c1.2 3.4 5 5.2 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.6 1 2.6 2 3 0-3.5.3-6 1-8.5z"/></svg>`;
const TAB_ICONS = {
  home: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
  packs: "M21 8l-9-5-9 5 9 5z M3 8v8l9 5 9-5V8 M12 13v8",
  stats: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  import: "M4 8h3l2-3h6l2 3h3v12H4z M8.5 13.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0",
};
export const tabIcon = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TAB_ICONS[name]}"/></svg>`;

// The tab bar a browser shows (the app hides it and uses Apple's native one).
export function tabs(current) {
  const t = [["home", "Library"], ["stats", "Stats"], ["import", "Import"]]; // Packs tab gone (Colin 12/3: Library lists every pack)
  return `<nav class="tabs" aria-label="Tabs">${t.map(([p, label]) =>
    `<a href="${p}.html"${p === current ? ' aria-current="page"' : ""}>${tabIcon(p)}${label}</a>`).join("")}</nav>`;
}

// Days are the phone's local days.
export const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const addDays = (ts, n) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); };

// Weekly streak (Colin 11/1): a week (Monday to Sunday) counts once you solve WEEK_GOAL puzzles in it, any days.
// current = weeks in a row, this week included once it's done (until then it runs up to last week); best = longest run.
export const WEEK_GOAL = 3;
export const weekStart = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
export const weekKey = (ts) => dayKey(weekStart(ts));
export function weekCounts(log = allSolves()) {
  const n = {};
  for (const e of log) n[weekKey(e.at)] = (n[weekKey(e.at)] ?? 0) + 1;
  return n;
}
// The Library's headline: the one thing that matters this week, in plain words (rule: the headline is live).
export function weekLine(log = allSolves(), now = Date.now()) {
  const n = weekCounts(log)[weekKey(now)] ?? 0, { current } = streaks(log, now), left = WEEK_GOAL - n;
  if (left <= 0) return current > 1 ? ["Streak kept.", `${current} weeks in a row`] : ["That's week one.", "Your streak has started"];
  const some = `${["", "One", "Two", "Three"][left]}${n ? " more" : ""} puzzle${left === 1 ? "" : "s"}`;
  return current ? [some, `keep${left === 1 ? "s" : ""} your ${current}-week streak`] : [some, `start${left === 1 ? "s" : ""} a streak`];
}
export function streaks(log = allSolves(), now = Date.now()) {
  const n = weekCounts(log), done = (t) => (n[weekKey(t)] ?? 0) >= WEEK_GOAL;
  let current = 0;
  let t = done(now) ? weekStart(now) : addDays(weekStart(now), -7);
  while (done(t)) { current++; t = addDays(t, -7); }
  let best = 0, run = 0, prev = null;
  for (const w of [...new Set(log.map((e) => weekStart(e.at)))].sort((a, b) => a - b)) {
    if (!done(w)) { run = 0; prev = w; continue; }
    run = prev !== null && dayKey(addDays(prev, 7)) === dayKey(w) && run ? run + 1 : 1;
    best = Math.max(best, run);
    prev = w;
  }
  return { current, best };
}
