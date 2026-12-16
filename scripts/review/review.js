// Recitation review page (served by scripts/audio-review.ts on 127.0.0.1 only).
// All text is set with textContent; nothing is parsed as HTML.
const $ = (id) => document.getElementById(id);
const player = $("player");
let data;
let chapter = 1;
let current = 0; // index in the visible list
let stopAt = null;
let raf = 0;

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const k of kids) e.append(k);
  return e;
};
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const round = (s) => Math.max(0, Math.round(s * 20) / 20);

function times(n) {
  const r = data.review[n];
  const t = data.timings.kurals[n];
  return r ? { start: r.start, end: r.end } : { start: t.start, end: t.end };
}

function play(n, wider = false) {
  const t = data.timings.kurals[n];
  const { start, end } = times(n);
  const src = `/mp3/${t.chapter}`;
  if (!player.src.endsWith(src)) player.src = src;
  player.currentTime = Math.max(0, start - (wider ? 3 : 0));
  stopAt = end + (wider ? 3 : 0);
  player.play();
  cancelAnimationFrame(raf);
  const watch = () => {
    if (stopAt !== null && player.currentTime >= stopAt) {
      player.pause();
      stopAt = null;
      return;
    }
    if (!player.paused) raf = requestAnimationFrame(watch);
  };
  raf = requestAnimationFrame(watch);
}

async function decide(n, status, patch = {}) {
  const decision = { ...times(n), ...patch, status, at: new Date().toISOString() };
  const res = await fetch(`/api/decision/${n}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(decision),
  });
  if (!res.ok) {
    alert(`Not saved: ${await res.text()}`);
    return;
  }
  data.review[n] = decision;
  render();
}

/** Moving a boundary keeps the current decision pending again until it is re-marked. */
function adjust(n, which, value) {
  const next = { ...times(n), [which]: round(value) };
  if (next.end <= next.start) return;
  // Unsaved and unmarked: the new boundaries count only once the listener marks OK or Wrong.
  data.review[n] = { ...next, at: "" };
  render();
  play(n);
}

function visible() {
  return data.kurals
    .slice((chapter - 1) * 10, chapter * 10)
    .filter((k) => !$("unreviewed").checked || !data.review[k.n]?.status);
}

function card(k, i) {
  const n = k.n;
  const { start, end } = times(n);
  const status = data.review[n]?.status;
  const nudge = (which, d) =>
    el("button", {
      type: "button",
      textContent: `${d > 0 ? "+" : "−"}${Math.abs(d)}`,
      onclick: () => adjust(n, which, times(n)[which] + d),
    });
  return el(
    "article",
    {
      className: `card ${status ?? "todo"} ${i === current ? "current" : ""}`,
      onclick: () => {
        current = i;
        markCurrent();
      },
    },
    el(
      "h2",
      { textContent: `Kural ${n}` },
      el("span", {
        className: "badge",
        textContent: status ? status.toUpperCase() : "not reviewed",
      }),
    ),
    el("p", { lang: "ta", className: "poem", textContent: `${k.l1}\n${k.l2}` }),
    el(
      "div",
      { className: "row" },
      el("button", { type: "button", textContent: "▶ Play", onclick: () => play(n) }),
      el("button", {
        type: "button",
        textContent: "Play wider (±3 s)",
        onclick: () => play(n, true),
      }),
      el("span", {
        className: "time",
        textContent: `${fmt(start)} → ${fmt(end)} (${(end - start).toFixed(1)} s)`,
      }),
    ),
    el(
      "div",
      { className: "row" },
      el("span", { textContent: "Start" }),
      nudge("start", -2),
      nudge("start", -0.5),
      nudge("start", 0.5),
      nudge("start", 2),
      el("button", {
        type: "button",
        textContent: "Set start here",
        onclick: () => adjust(n, "start", player.currentTime),
      }),
      el("span", { textContent: "End" }),
      nudge("end", -2),
      nudge("end", -0.5),
      nudge("end", 0.5),
      nudge("end", 2),
      el("button", {
        type: "button",
        textContent: "Set end here",
        onclick: () => adjust(n, "end", player.currentTime),
      }),
    ),
    el(
      "div",
      { className: "row" },
      el("button", {
        type: "button",
        className: "ok",
        textContent: "✓ OK, exactly this couplet",
        onclick: () => decide(n, "ok"),
      }),
      el("button", {
        type: "button",
        className: "wrong",
        textContent: "✗ Wrong",
        onclick: () => decide(n, "wrong"),
      }),
    ),
  );
}

function markCurrent() {
  document
    .querySelectorAll(".card")
    .forEach((c, i) => c.classList.toggle("current", i === current));
  document.querySelectorAll(".card")[current]?.scrollIntoView({ block: "nearest" });
}

function render() {
  const list = visible();
  current = Math.min(current, Math.max(0, list.length - 1));
  const conf = data.timings.chapters[chapter];
  const note =
    conf && !conf.ok
      ? el("p", {
          className: "warn",
          textContent: `Low-confidence alignment (${conf.reason}). Check boundaries carefully; “Play wider” and “Set start/end here” help.`,
        })
      : "";
  $("list").replaceChildren(note, ...list.map(card));
  const all = Object.values(data.review);
  $("progress").textContent =
    `${all.filter((d) => d.status === "ok").length} OK · ${all.filter((d) => d.status === "wrong").length} wrong · ${1330 - all.filter((d) => d.status).length} to go`;
}

function fillChapters() {
  const sel = $("chapter");
  sel.replaceChildren(
    ...data.chapters.map((c) => {
      const done = data.kurals
        .slice((c.n - 1) * 10, c.n * 10)
        .filter((k) => data.review[k.n]?.status).length;
      const low = data.timings.chapters[c.n]?.ok === false ? " ⚠" : "";
      return el("option", {
        value: String(c.n),
        textContent: `${c.n}. ${c.ta} · ${c.en} (${done}/10)${low}`,
      });
    }),
  );
  sel.value = String(chapter);
}

document.addEventListener("keydown", (e) => {
  if (
    e.target instanceof HTMLSelectElement ||
    e.target instanceof HTMLInputElement ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  const list = visible();
  const k = list[current];
  if (!k) return;
  const n = k.n;
  const t = times(n);
  const actions = {
    " ": () => (player.paused ? play(n) : player.pause()),
    w: () => play(n, true),
    j: () => {
      current = Math.min(current + 1, list.length - 1);
      markCurrent();
    },
    k: () => {
      current = Math.max(current - 1, 0);
      markCurrent();
    },
    o: () =>
      decide(n, "ok").then(() => {
        fillChapters();
      }),
    x: () =>
      decide(n, "wrong").then(() => {
        fillChapters();
      }),
    a: () => adjust(n, "start", t.start - 0.5),
    s: () => adjust(n, "start", t.start + 0.5),
    d: () => adjust(n, "end", t.end - 0.5),
    f: () => adjust(n, "end", t.end + 0.5),
    "[": () => adjust(n, "start", player.currentTime),
    "]": () => adjust(n, "end", player.currentTime),
  };
  const act = actions[e.key.toLowerCase()];
  if (act) {
    e.preventDefault();
    act();
  }
});

$("chapter").addEventListener("change", (e) => {
  chapter = Number(e.target.value);
  current = 0;
  render();
});
$("unreviewed").addEventListener("change", () => {
  current = 0;
  render();
});

fetch("/api/data")
  .then((r) => r.json())
  .then((d) => {
    data = d;
    fillChapters();
    render();
  });
