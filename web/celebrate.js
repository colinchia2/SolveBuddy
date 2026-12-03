// Fun bits shared by the game pages (approved mockups, canvas row "Game polish", 10/21):
// - celebrate(): the Solved! card (medal, star burst, badges, Next / View puzzle / Home) with a buzz.
// - openWipe(): the blue wipe as a game opens.
// - shootingStar(): a star arcs from one spot into another (Star Battle's counter).
import { allSolves, goHome, haptic, hintAmount, hintThirds, openSolve, pageGame, solves } from "./bridge.js";
import { WEEK_GOAL, streaks, weekCounts, weekKey } from "./screens.js";

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.5 6.6-.8z";
const star = (size, fill, style = "") => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="${style}" aria-hidden="true"><path d="${STAR}" fill="${fill}"/></svg>`;
const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

// What the card says about this solve, worked out BEFORE it goes into the solve log.
// Hints in thirds (each step a third): "⅓ of a hint", "1 hint", "1⅓ hints" (Colin, 10/22; wording 10/23, bridge.js).
export const hintCount = hintAmount;
const HINT_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg>`;
export function solveFacts(game, pack, ms, hints) {
  const before = solves().filter((e) => e.g === game && e.pack === pack);
  return { ms, hints, best: before.length > 0 && before.every((e) => ms < e.ms) };
}

// The card rises after the board's own win wave (delay ms). Returns nothing; buttons call back.
// heading + medal (Nonogram, Colin 10/23): a solved picture says its name ("A heart!") and shows itself as the medal;
// without them it's the usual "Solved!" and blue star disc.
// extra = badges a game adds in front (Water Sort's par, Colin 10/27).
export function celebrate({ title, level, facts, hasNext, onNext, delay = 1000, heading = "Solved!", medal = "", extra = "" }) {
  document.getElementById("won")?.remove();
  const { current } = streaks(); // the solve is already logged, so this week counts once it reaches the goal
  const fills = ["#2F6FD6", "#FFC94D", "#C24E2A", "#4D96FF", "#FFC94D"];
  const burst = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, dist = 70 + (i % 3) * 18;
    return star(16, fills[i % 5], `position:absolute;left:40px;top:40px;--dx:${Math.round(Math.cos(a) * dist)}px;--dy:${Math.round(Math.sin(a) * dist)}px;animation:sbBurst .9s calc(var(--wait) + ${(0.45 + (i % 4) * 0.04).toFixed(2)}s) ease-out both`);
  }).join("");
  const badges = [
    extra,
    hintThirds(facts.hints) === 0 && `<span class="badge blue" style="--at:.75s"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>No hints</span>`,
    hintThirds(facts.hints) > 0 && `<span class="badge hintb" style="--at:.75s">${HINT_ICON}${hintCount(facts.hints)} used</span>`,
    facts.best && `<span class="badge gold" style="--at:.9s">${star(14, "#C98A00")}Your best ${level} time</span>`,
    current > 0 && `<span class="badge coral" style="--at:1.05s"><svg width="14" height="14" viewBox="0 0 24 24" fill="#E8743F" aria-hidden="true"><path d="M12 2c1.2 3.4 5 5.2 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.6 1 2.6 2 3 0-3.5.3-6 1-8.5z"/></svg>${current}-week streak</span>`,
  ].filter(Boolean).join("");

  const el = document.createElement("div");
  el.id = "won";
  el.style.setProperty("--wait", `${delay / 1000}s`);
  el.innerHTML = `<div class="won-scrim"></div>
    <section class="won-card" role="dialog" aria-label="Solved">
      <div class="medal">
        <span class="ring"></span>${burst}
        ${medal ? `<span class="disc pic">${medal}</span>` : `<span class="disc">${star(46, "#fff")}</span>`}
      </div>
      <div class="won-in" style="--at:.5s"><h2>${heading}</h2><p>You finished ${title} in <b>${fmt(facts.ms)}</b></p></div>
      ${badges ? `<div class="badges">${badges}</div>` : ""}
      ${hintThirds(facts.hints) > 0 ? `<button class="won-hints won-in" style="--at:1.05s" data-act="hints">See your hints<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : ""}
      ${hasNext ? `<button class="won-next won-in" style="--at:1.1s" data-act="next">Next puzzle<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14 M13 6l6 6-6 6"/></svg></button>` : ""}
      <div class="two won-in" style="--at:1.2s">
        <button class="ghost" data-act="view">View puzzle</button>
        <button class="ghost" data-act="home">Home</button>
      </div>
    </section>
    <div class="won-bar" hidden>
      <button class="won-pill" data-act="again">${star(18, "#2F6FD6")}Solved in ${fmt(facts.ms)}</button>
      ${hasNext ? `<button class="won-go" data-act="next">Next<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14 M13 6l6 6-6 6"/></svg></button>` : ""}
    </div>`;
  document.querySelector(".phone").appendChild(el);
  // The first three solves of a week show the streak pop-up first; the Solved card rises once it's closed.
  const popped = streakPop({ delay, onDone: () => { el.style.setProperty("--wait", "0s"); el.hidden = false; setTimeout(() => haptic("thud"), 350); } });
  if (popped) el.hidden = true;
  else setTimeout(() => haptic("thud"), delay + 350); // the medal lands

  const bar = el.querySelector(".won-bar");
  const show = (card) => {
    el.querySelector(".won-scrim").hidden = !card;
    el.querySelector(".won-card").hidden = !card;
    bar.hidden = card;
    el.classList.toggle("viewing", !card);
  };
  el.onclick = (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "next") { el.remove(); onNext(); }
    else if (act === "home") goHome();
    else if (act === "hints") openSolve(solves().at(-1)?.at); // the solve was just logged
    else if (act === "view") show(false);
    else if (act === "again") { el.style.setProperty("--wait", "0s"); show(true); }
  };
}

// Streak pop-up (Colin 12/3, mockup https://claude.ai/artifact/NsU1paGUWNuftCuj83ETQv): the 1st, 2nd and 3rd puzzle
// you finish in a week (any game) shows the week's three-part ring filling, before the Solved card. The 3rd closes it:
// "Streak kept!". From the 4th on, nothing. Keep going, or a tap outside the card, closes it (no ×). Only right after a
// solve went into the log (a replay logs nothing). Returns whether it showed. Five Letters misses and Block Drop call it
// on their own (they have no Solved card).
export function streakPop({ delay = 600, onDone } = {}) {
  if (globalThis.SB_NO_STREAK_POP) return false; // the page checks written before it
  const all = allSolves(), last = all.at(-1), now = Date.now();
  if (!last || now - last.at > 15000) return false;
  const n = weekCounts(all)[weekKey(now)] ?? 0;
  if (n < 1 || n > WEEK_GOAL) return false;
  const { current } = streaks(all, now), done = n === WEEK_GOAL;
  const arcs = Array.from({ length: 3 }, (_, i) => {
    const a0 = (i * 2 * Math.PI) / 3 + 0.16 - Math.PI / 2, a1 = ((i + 1) * 2 * Math.PI) / 3 - 0.16 - Math.PI / 2;
    const pt = (a) => `${(60 + 46 * Math.cos(a)).toFixed(1)} ${(60 + 46 * Math.sin(a)).toFixed(1)}`;
    return `<path${i === n - 1 ? ' class="sp-new"' : ""} d="M${pt(a0)}A46 46 0 0 1 ${pt(a1)}" fill="none" stroke="${i < n ? "#E8743F" : "rgba(42,33,27,0.12)"}" stroke-width="12" stroke-linecap="round"/>`;
  }).join("");
  const mid = done ? `<path d="M42 61l12 12 24-26" fill="none" stroke="#E8743F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<text x="60" y="72" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="34" fill="#2A211B">${n}</text>`;
  const more = n === 1 ? "Two more" : "One more", verb = n === 1 ? "" : "s";
  const title = done ? (current > 1 ? "Streak kept!" : "Streak started!") : `${n} of ${WEEK_GOAL} this week`;
  const text = done ? (current > 1 ? `Three puzzles this week. That makes it <b>${current} weeks</b> in a row.` : "Three puzzles this week. That's week one.")
    : current ? `${more} keep${verb} your <b>${current}-week</b> streak alive.` : `${more} start${verb} a streak.`;
  const flame = `<svg width="14" height="14" viewBox="0 0 24 24" fill="#E8743F" aria-hidden="true"><path d="M12 2c1.2 3.4 5 5.2 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.6 1 2.6 2 3 0-3.5.3-6 1-8.5z"/></svg>`;
  const burst = done ? Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${62 + (i % 3) * 14}px;background:${["#E8743F", "#FFC94D", "#2F6FD6"][i % 3]}"></i>`).join("") : "";
  const el = document.createElement("div");
  el.id = "streakPop";
  el.style.setProperty("--wait", `${delay / 1000}s`);
  el.innerHTML = `<div class="sp-scrim" data-act="close"></div>
    <section class="sp-card${done ? " win" : ""}" role="dialog" aria-label="${title}">
      <div class="sp-medal">${burst}<svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">${arcs}${mid}</svg></div>
      <h2>${title}</h2><p>${text}</p>${current ? `<span class="sp-chip">${flame}${current}-week streak</span>` : ""}
      <button class="won-next" data-act="close">${done ? "Nice" : "Keep going"}</button>
    </section>`;
  document.querySelector(".phone").appendChild(el);
  setTimeout(() => haptic(done ? "success" : "pick"), delay + 400);
  el.onclick = (e) => {
    if (!e.target.closest("[data-act=close]")) return; // a tap on the card itself does nothing
    el.remove();
    onDone?.();
  };
  return true;
}

// "View solved puzzle" (from a pack's numbers): the finished board with a small bar, and Play again.
// If you used hints on it, the pill also opens them (Colin 11/2: a second way in besides Stats): the newest solve
// of this puzzle that had hints.
export function solvedBar(ms, onAgain) {
  document.getElementById("won")?.remove();
  const el = document.createElement("div");
  el.id = "won";
  el.className = "viewing";
  const q = new URLSearchParams(location.search), g = pageGame(), pack = q.get("pack"), p = Number(q.get("p"));
  const used = (e) => e.hd?.log?.length || e.hints || 0;
  const withHints = pack ? solves().filter((e) => e.g === g && e.pack === pack && e.p === p && used(e) > 0).at(-1) : null;
  const n = withHints ? used(withHints) : 0;
  el.innerHTML = `<div class="won-bar">
    ${withHints ? `<button class="won-pill won-pill2" data-act="hints"><span class="wp-t">${star(14, "#2F6FD6")}Solved in ${fmt(ms)}</span>
      <span class="wp-h">See your ${n === 1 ? "hint" : `${n} hints`}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></button>`
    : `<span class="won-pill">${star(18, "#2F6FD6")}Solved in ${fmt(ms)}</span>`}
    <button class="won-go" data-act="again"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7 M3 4v5h5"/></svg>Play again</button>
  </div>`;
  document.querySelector(".phone").appendChild(el);
  el.querySelector("[data-act=again]").onclick = () => { el.remove(); onAgain(); };
  const h = el.querySelector("[data-act=hints]");
  if (h) h.onclick = () => { haptic("pick"); openSolve(withHints.at); };
}

// The blue wipe a game opens with: a circle grows from near the bottom, then fades to show the page.
export function openWipe() {
  const w = document.createElement("div");
  w.className = "wipe";
  w.setAttribute("aria-hidden", "true");
  document.querySelector(".phone").appendChild(w);
  w.addEventListener("animationend", () => w.remove());
}

// A star arcs up from the bottom-left of `from` into `to`, with a short sparkle trail; `to` bumps when it lands.
export function shootingStar(from, to, wait = 0.75) {
  const phone = document.querySelector(".phone").getBoundingClientRect();
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const x0 = a.left - phone.left + 12, y0 = a.bottom - phone.top + 20;
  const x1 = b.left - phone.left + 8, y1 = b.top - phone.top + b.height / 2 - 12;
  const path = `path('M ${x0} ${y0} Q ${(x0 + x1) / 2 - 40} ${y1 + (y0 - y1) * 0.35} ${x1} ${y1}')`;
  const fills = ["#C24E2A", "#FFC94D", "#4D96FF", "#FFC94D", "#4D96FF"];
  fills.forEach((fill, i) => {
    const s = document.createElement("div");
    s.className = "flyer";
    s.innerHTML = star(i ? 14 - i * 2 : 26, fill);
    s.style.offsetPath = path;
    s.style.animationDelay = `${(wait + i * 0.06).toFixed(2)}s`;
    document.querySelector(".phone").appendChild(s);
    s.addEventListener("animationend", () => s.remove());
  });
  to.style.animation = `sbBump .35s ${wait + 0.8}s ease both`;
}
