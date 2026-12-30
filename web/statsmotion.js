// How the Stats tab moves (Buddy motion rules): each card draws itself once as it comes on screen, numbers count up,
// and switching the filter slides the highlight and grows or shrinks the bars from where they were.
// The page is always drawn finished first; this only plays over it, and does nothing with Reduce Motion on.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const SPRING = "cubic-bezier(.3,1.45,.45,1)";

// What the page showed just before a filter change.
export function remember(root) {
  const on = root.querySelector(".st-chip.on");
  return { chip: on && { x: on.offsetLeft, w: on.offsetWidth }, big: [...root.querySelectorAll(".st")].map((c) => [cardId(c), num(c.querySelector(".st-big")?.textContent)]),
    weeks: [...root.querySelectorAll(".wk")].map((g) => Number(g.dataset.h)) };
}
const cardId = (c) => c.dataset.open ?? "";
const num = (t) => (/^\d+%?$/.test(t ?? "") ? parseInt(t, 10) : null);

function roll(el, from, ms) {
  const end = el.textContent, to = num(end);
  if (to === null || to === from) return;
  const t0 = performance.now(), unit = end.endsWith("%") ? "%" : "";
  const step = (t) => {
    if (!el.isConnected) return;
    const k = Math.min(1, Math.max(0, (t - t0) / ms));
    el.textContent = k < 1 ? `${Math.round(from + (to - from) * (1 - (1 - k) ** 3))}${unit}` : end;
    if (k < 1) requestAnimationFrame(step);
  };
  step(t0); requestAnimationFrame(step);
}

let watch = null;
export function play(root, was = null) {
  watch?.disconnect();
  if (!root || calm.matches) return;
  const on = root.querySelector(".st-chip.on");
  if (was?.chip && on) on.animate([{ transform: `translateX(${was.chip.x - on.offsetLeft}px)`, width: `${was.chip.w}px`, color: "transparent" }, { transform: "none", width: `${on.offsetWidth}px`, color: "transparent", offset: 0.6 }, { transform: "none", width: `${on.offsetWidth}px` }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
  if (was) root.querySelectorAll(".wk").forEach((g, i) => { // bars start from last filter's height
    const h = Number(g.dataset.h), old = was.weeks[i] ?? 0;
    if (h) g.style.setProperty("--from", (old / h).toFixed(3));
  });
  const old = Object.fromEntries(was?.big ?? []);
  const start = (c) => {
    c.classList.replace("wait", "go");
    const big = c.querySelector(".st-big");
    if (big) roll(big, old[cardId(c)] ?? 0, 1100);
  };
  watch = new IntersectionObserver((seen) => {
    for (const e of seen) if (e.isIntersecting) { watch.unobserve(e.target); start(e.target); }
  }, { threshold: 0.25 });
  root.querySelectorAll(was ? ".st" : ".st, .st-hero").forEach((c) => {
    c.classList.add("wait");
    for (const sel of [".st-bar i", ".rung", ".st-tip", ".st-trick", ".pod", ".hd-day", ".hd-weeks > svg", ".st-spark", ".st-clock line"]) c.querySelectorAll(sel).forEach((x, i) => x.style.setProperty("--i", i));
    const r = c.getBoundingClientRect(); // already on screen: start now, so the finished number never flashes first
    if (r.top < innerHeight - r.height * 0.25 && r.bottom > r.height * 0.25) start(c); else watch.observe(c);
  });
}
