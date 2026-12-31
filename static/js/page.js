const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  root = document.documentElement;
const ask = new URLSearchParams(location.search),
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SEEN = [
  {
    off: "Your provider sees every site you visit, and when.",
    on: "Your provider sees that you use Tor. Not one site.",
    log: [
      ["22:41", "news.example"],
      ["22:47", "jobs.example"],
      ["22:58", "symptoms.example"],
      ["23:06", "your-bank.example"],
    ],
  },
  {
    off: "The site sees your address, and roughly where you are.",
    on: "The site sees an address of the Tor network, not yours.",
    log: [
      ["address", "203.0.113.42"],
      ["location", "London, UK"],
      ["provider", "your provider’s name"],
      ["last visit", "yesterday, same address"],
    ],
  },
  {
    off: "Whoever runs the Wi-Fi sees the sites you visit.",
    on: "Whoever runs the Wi-Fi sees that you use Tor. Not one site.",
    log: [
      ["15:02", "mail.example"],
      ["15:04", "dating.example"],
      ["15:11", "your-bank.example"],
      ["15:20", "clinic.example"],
    ],
  },
];
// What the switch means where the reader is: off, and on. In a part that it
// has nothing to say about, it does nothing either, and fades away.
const TELL = {
  top: ["They can see you. Try the switch.", "Anonymity enabled."],
  same: ["Your apps show where they go.", "Where your apps go is hidden."],
  see: ["The ravens read along.", "The ravens fly home with nothing."],
  tor: ["The site sees your address.", "The site sees only the last beacon."],
};
let on = ask.has("on"),
  who = 0,
  here = "top",
  timers = new WeakMap();

// What the veil hides turns into the word faldr, letter by letter.
const letter = (i) => {
  const n = "http://www.w3.org/2000/svg",
    s = document.createElementNS(n, "svg"),
    p = document.createElementNS(n, "path");
  s.setAttribute("viewBox", "0 -1 10 18");
  p.setAttribute("d", FALDR[i % 5]);
  s.append(p);
  return s;
};
function cloak(b, text, quick) {
  clearInterval(timers.get(b));
  const c = [...text].map((x, i) => {
    const e = document.createElement("i");
    e.setAttribute("aria-hidden", true);
    return [e, x, i];
  });
  const t = document.createElement("span");
  t.className = "sr";
  t.textContent = on ? "hidden" : text;
  b.replaceChildren(...c.map((q) => q[0]), t);
  const put = ([e, x, i], hid) => e.replaceChildren(hid ? letter(i) : x);
  c.forEach((q) => put(q, quick ? on : !on));
  if (quick) return;
  let n = 0;
  timers.set(
    b,
    setInterval(() => {
      if (c[n]) put(c[n], on);
      if (++n > c.length) clearInterval(timers.get(b));
    }, 34),
  );
}
function report(quick) {
  const s = SEEN[who];
  $("#verdict").textContent = on ? s.on : s.off;
  $("#log").replaceChildren(
    ...s.log.map(([k, v]) => {
      const li = document.createElement("li"),
        a = document.createElement("span"),
        b = document.createElement("b");
      a.textContent = k;
      li.append(a, b);
      cloak(b, v, quick);
      return li;
    }),
  );
}

let hero, gates;
function say() {
  $("#dock").classList.toggle("idle", !TELL[here]);
  if (!TELL[here]) return;
  $("#state").textContent = on ? "On" : "Off";
  $("#tell").textContent = TELL[here][+on];
}
function show(quick) {
  root.classList.toggle("on", on);
  for (const s of [hero, gates]) if (s) s.on = on;
  $$(".sw").forEach((b) => b.setAttribute("aria-checked", on));
  say();
  $(".is").textContent = on ? "On" : "Off";
  $(".safe").textContent = on ? "Your connections are anonymous." : "Your connections aren’t anonymous.";
  $("#net").textContent = on ? "Wi-Fi" : "–";
  $("#by").textContent = on ? "Automatic" : "–";
  $$(".apps b").forEach((b) => cloak(b, b.dataset.x, quick));
  report(quick);
  if (calm) {
    past.fill(+on);
    if (seen) requestAnimationFrame(tick);
  }
}
// The page changes at once and stays live: the switch slides, colours fade and
// the scene draws its veil. Snapshots of the page (view transitions) froze the
// switch on its way and flickered.
function flip() {
  on = !on;
  show(calm);
}
// The thumb follows a drag, and falls to the side it is let go on.
$$(".sw").forEach((b) => {
  const knob = b.querySelector("i");
  let from = null,
    at = 0,
    dragged = false;
  b.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    from = e.clientX;
    dragged = false;
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener("pointermove", (e) => {
    if (from === null) return;
    const d = e.clientX - from;
    if (!dragged && Math.abs(d) < 4) return;
    dragged = true;
    b.classList.add("held");
    at = Math.max(0, Math.min(1, +on + d / (b.offsetWidth - b.offsetHeight)));
    knob.style.setProperty("--at", at);
  });
  const drop = (e) => {
    if (from === null) return;
    from = null;
    if (!dragged) return;
    b.classList.remove("held");
    knob.style.removeProperty("--at");
    setTimeout(() => (dragged = false));
    if (e.type === "pointerup" && at > 0.5 !== on) flip();
  };
  b.addEventListener("pointerup", drop);
  b.addEventListener("pointercancel", drop);
  b.addEventListener("click", () => {
    if (!dragged) flip();
  });
});
$$("[data-who]").forEach((b) =>
  b.addEventListener("click", () => {
    who = +b.dataset.who;
    $$("[data-who]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    report(true);
  }),
);

// The switch rides in the opening until it would leave the view, and then
// glides to its place at the foot of the window.
const dock = $("#dock"),
  slot = $("#slot");
let low = false,
  flight = null;
// Its place in the opening, on the page. Only a new layout moves it.
function seat() {
  const s = slot.getBoundingClientRect(),
    pad = parseFloat(getComputedStyle(dock).paddingLeft);
  dock.style.left = low ? "" : Math.round(s.left + scrollX - pad) + "px";
  dock.style.top = low ? "" : Math.round(s.top + scrollY + (s.height - dock.offsetHeight) / 2) + "px";
}
function ride(quick) {
  root.classList.toggle("past", $(".logo").getBoundingClientRect().bottom < 40);
  // It leaves at one line and comes back at another, so it never wavers.
  const top = slot.getBoundingClientRect().top,
    next = low ? top < 170 : top < 90;
  if (next === low) {
    if (quick) seat();
    return;
  }
  const from = dock.getBoundingClientRect();
  flight?.cancel();
  flight = null;
  low = next;
  dock.classList.toggle("low", low);
  seat();
  if (quick || calm) return;
  const to = dock.getBoundingClientRect();
  flight = dock.animate(
    [{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0px 0px" }],
    { duration: 820, easing: "cubic-bezier(.4,.1,.2,1)" },
  );
}
addEventListener("resize", () => ride(true));
// On a phone the opening keeps its height when its text wraps anew, as when the
// font arrives, so each of its parts is watched too.
const laid = new ResizeObserver(() => ride(true));
[$(".say"), ...$(".say").children].forEach((e) => laid.observe(e));
const spots = ["top", "same", "see", "tor", "vpn", "know", "get"].map((id) => document.getElementById(id));
function where() {
  const m = innerHeight * 0.55,
    s = spots.findLast((e) => e.getBoundingClientRect().top < m);
  if (s && s.id !== here) {
    here = s.id;
    say();
    $$(".bar li a").forEach((a) =>
      a.hash === "#" + here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"),
    );
    $("#verdict").setAttribute("aria-live", here === "see" ? "polite" : "off");
  }
}
// One look at the page for each frame of a scroll, however many events come.
let due = false;
addEventListener(
  "scroll",
  () => {
    if (due) return;
    due = true;
    requestAnimationFrame(() => {
      due = false;
      ride();
      where();
    });
  },
  { passive: true },
);

// The window's graph runs while Huntu is on. The numbers are made up.
const graph = $("#graph"),
  pen = graph.getContext("2d"),
  wave = (t) => 0.52 + 0.24 * Math.sin(t * 0.9) + 0.13 * Math.sin(t * 2.3 + 1) + 0.08 * Math.sin(t * 4.1 + 2),
  little = (t) => 0.13 + 0.03 * Math.sin(t * 0.8) + 0.02 * Math.sin(t * 2.1);
let level = on ? 1 : 0,
  sum = 410,
  past = Array.from({ length: 170 }, (_, i) => level),
  lastTick = 0,
  seen = false;
new IntersectionObserver((e) => {
  seen = e[0].isIntersecting;
  if (seen) requestAnimationFrame(tick);
}).observe(graph);
function tick(now) {
  if (!seen) return;
  if (!calm || !lastTick) requestAnimationFrame(tick);
  const t = now / 1000,
    dt = Math.min(0.1, t - lastTick);
  lastTick = t;
  level += ((on ? 1 : 0) - level) * Math.min(1, dt * 2.6);
  if (calm) level = +on;
  const step = 0.09,
    k = Math.floor(t / step);
  while (tick.k !== k) {
    tick.k = tick.k === undefined || k - tick.k > 9 ? k : tick.k + 1;
    past.push(level);
    past.shift();
  }
  const d = Math.min(devicePixelRatio || 1, 2),
    W = graph.clientWidth,
    H = graph.clientHeight,
    w = Math.round(W * d),
    h = Math.round(H * d);
  if (graph.width !== w || graph.height !== h) {
    graph.width = w;
    graph.height = h;
  }
  pen.setTransform(d, 0, 0, d, 0, 0);
  pen.clearRect(0, 0, W, H);
  pen.setLineDash([]);
  pen.strokeStyle = "rgba(150,170,230,.13)";
  pen.lineWidth = 1;
  for (const y of [0.25, 0.5, 0.75]) {
    pen.beginPath();
    pen.moveTo(0, Math.round(H * y) + 0.5);
    pen.lineTo(W, Math.round(H * y) + 0.5);
    pen.stroke();
  }
  const n = past.length,
    x = (i) => ((i - (t / step - k)) / (n - 2)) * W,
    y = (f, i, a) => H - 6 - f((k - n + i) * step * 0.55) * a * (H - 16);
  const line = (f, use, col, w, dash) => {
    pen.beginPath();
    pen.setLineDash(dash || []);
    for (let i = 0; i < n; i++) pen.lineTo(x(i), y(f, i, use ? past[i] : 1));
    pen.strokeStyle = col;
    pen.lineWidth = w;
    pen.stroke();
  };
  line(wave, false, `rgba(200,212,240,${0.62 * (1 - level)})`, 1.5, [2, 5]);
  if (Math.max(...past) > 0.01) {
    pen.beginPath();
    for (let i = 0; i < n; i++) pen.lineTo(x(i), y(wave, i, past[i]));
    pen.lineTo(W, H);
    pen.lineTo(0, H);
    const g = pen.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(63,220,255,.30)");
    g.addColorStop(1, "rgba(63,220,255,0)");
    pen.fillStyle = g;
    pen.setLineDash([]);
    pen.fill();
    line(little, true, "#7d7bd6", 1.75);
    line(wave, true, "#3fdcff", 2.25);
  }
  const v = wave((k - 1) * step * 0.55) * level;
  sum += v * dt * 2.1;
  if (!tick.said || t - tick.said > 0.25) {
    tick.said = t;
    $("#down").textContent = on
      ? v * 2.3 >= 1
        ? (v * 2.3).toFixed(1) + " MiB/s"
        : Math.round(v * 2355) + " KiB/s"
      : "–";
    $("#up").textContent = on ? Math.round(little(t * 0.55) * 950 * level) + " KiB/s" : "–";
    $("#sum").textContent = on ? `This session: ${Math.round(sum)} MiB` : "";
  }
}
show(true);
ride(true);
dock.classList.add("seated");
where();
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => location.reload());

// The guide to installing: a system, a way to install on it, and commands to
// copy. Without this script everything in it is shown.
const pick = (name) => {
  root.dataset.pick = name;
  $$(".guide .who button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pick === name));
};
$$(".guide .who button").forEach((b) => b.addEventListener("click", () => pick(b.dataset.pick)));
pick(system);
$$(".for").forEach((part) => {
  const ways = [...part.querySelectorAll(".how")];
  if (!ways.length) return;
  const choose = (n) =>
    ways.forEach((w, i) => {
      w.hidden = i !== n;
      row.children[i].setAttribute("aria-pressed", i === n);
    });
  const row = document.createElement("div");
  row.className = "ways";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Ways to install");
  row.append(
    ...ways.map((w, i) => {
      const b = document.createElement("button");
      b.textContent = w.dataset.name;
      b.addEventListener("click", () => choose(i));
      return b;
    }),
  );
  row.hidden = ways.length < 2;
  ways[0].before(row);
  choose(0);
});
if (navigator.clipboard)
  $$(".steps pre").forEach((pre) => {
    // In one line: of several pasted at once, a question asked by the first
    // would take the next for its answer.
    const text = pre.textContent.split("\n").join(" && "),
      b = document.createElement("button");
    b.className = "copy";
    b.textContent = "Copy";
    b.addEventListener("click", async () => {
      await navigator.clipboard.writeText(text).then(
        () => (b.textContent = "Copied"),
        () => (b.textContent = "Not copied"),
      );
      setTimeout(() => (b.textContent = "Copy"), 1600);
    });
    pre.append(b);
  });
// The download for the reader's processor comes first. Safari and Firefox
// don't tell an Intel Mac from one with Apple silicon, so both stay in sight,
// and the common one leads.
const lead = (arch) =>
  $$("[data-arch]").forEach((a) => {
    const first = a.dataset.arch === arch || !a.parentNode.querySelector(`[data-arch="${arch}"]`);
    a.classList.toggle("go", first);
    a.classList.toggle("quiet", !first);
    a.style.order = first ? 0 : 1;
  });
lead(system === "mac" || /aarch64|arm/i.test(navigator.userAgent) ? "arm" : "x86");
navigator.userAgentData?.getHighEntropyValues?.(["architecture"]).then(
  ({ architecture }) => {
    if (architecture === "arm" || architecture === "x86") lead(architecture);
  },
  () => {},
);

// The scenes come last: whatever fails in them, the switch and the words work.
const stage = (...a) => {
  try {
    return Scenes(...a);
  } catch (e) {
    console.error(e);
  }
};
hero = stage($("#land"), $("#flat"), { scene: "a", on });
new IntersectionObserver(
  (e, o) => {
    if (e[0].isIntersecting) {
      gates = stage($("#land2"), $("#flat2"), { scene: "c", on });
      o.disconnect();
    }
  },
  { rootMargin: "200%" },
).observe($("#tor"));
