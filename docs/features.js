/* Features pages. Every page reads fine without this file: links work and the first picture shows. */
{
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  /* move an iPad picture so the point x,y (in %) sits in the middle at s times its size */
  const zoom = (img, z) => {
    const [x, y, s] = (z || "50,50,1").split(",").map(Number), at = (v) => Math.min(0, Math.max(100 - 100 * s, 50 - v * s));
    img.style.transform = `translate(${at(x)}%,${at(y)}%) scale(${s})`;
  };
  const show = (stage, name, z) => $$(".glass img", stage).forEach((i) => {
    const on = i.dataset.name === name; i.classList.toggle("on", on); if (on) zoom(i, z);
  });

  /* the poster you open grows into the top of the next page, and shrinks back when you return */
  const field = document.querySelector(".cover");
  const name = (el, a, b) => { if (el) { el.style.viewTransitionName = a; el.querySelector(".art").style.viewTransitionName = b; } };
  const find = (url) => { const f = url && new URL(url).pathname.split("/").pop(); return $$(".poster").find((a) => a.getAttribute("href") === f); };
  let from = null;
  addEventListener("click", (e) => { from = e.target.closest?.(".poster"); }, true);
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return; e.viewTransition.ready.catch(() => {}); e.viewTransition.finished.catch(() => {}); const p = field ? from : find(e.activation?.entry?.url);
    if (p) { name(field, "none", "none"); name(p, "field", "art"); }
  });
  addEventListener("pagereveal", (e) => {
    $$(".poster").forEach((p) => name(p, "", "")); name(field, "", "");
    if (!e.viewTransition || field) return; const p = find(window.navigation?.activation?.from?.url);
    if (p) { name(p, "field", "art"); e.viewTransition.finished.catch(() => {}).then(() => name(p, "", "")); }
  });

  /* the iPad follows the step you are reading */
  const steps = $$(".steps article"), stage = document.querySelector(".hold .stage");
  if (steps.length) {
    const go = (s) => { steps.forEach((o) => o.classList.toggle("on", o === s)); show(stage, s.dataset.show, s.dataset.z); };
    const small = matchMedia("(max-width:860px)"); let now = null;
    const look = () => { const y = innerHeight * (small.matches ? .74 : .52); const s = steps.findLast((o) => o.getBoundingClientRect().top <= y) || steps[0]; if (s !== now) go(now = s); };
    addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); look();
  }

  const usd = (n) => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
  /* reports: the sample household's twelve months, by month, quarter or year */
  const chart = document.querySelector(".chart");
  if (chart) {
    const M = [["Nov 2025", 11205, 8290], ["Dec 2025", 11378, 9218], ["Jan 2026", 11015, 8122], ["Feb 2026", 11298, 8419], ["Mar 2026", 19995, 8090], ["Apr 2026", 11139, 8058], ["May 2026", 10990, 7756], ["Jun 2026", 11119, 8005], ["Jul 2026", 10985, 7484], ["Aug 2026", 10987, 7507], ["Sep 2026", 10954, 8444], ["Oct 2026", 11150, 8030]];
    const by = (n) => { if (n === 1) return M; const r = []; for (let i = 0; i < 12; i += n) { const g = M.slice(i, i + n); r.push([g[0][0].slice(0, n === 12 ? 8 : 3) + " to " + g.at(-1)[0], g.reduce((s, m) => s + m[1], 0), g.reduce((s, m) => s + m[2], 0)]); } return r; };
    const seg = $$(".seg button"), dd = $$(".read dd"), when = document.querySelector(".when");
    const draw = (n, sel) => {
      const R = by(n), top = Math.max(...R.map((r) => r[1]));
      chart.replaceChildren(...R.map((r, i) => {
        const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `${r[0]}: income ${usd(r[1])}, spending ${usd(r[2])}`);
        for (const [c, v] of [["in-bar", r[1]], ["out-bar", r[2]]]) { const u = document.createElement("u"); u.className = c; u.style.height = 96 * v / top + "%"; b.append(u); }
        b.addEventListener("click", () => read(R, i)); b.addEventListener("pointerenter", () => read(R, i)); b.addEventListener("focus", () => read(R, i)); return b;
      })); read(R, sel ?? R.length - 1);
    };
    const read = (R, i) => { const [w, a, b] = R[i]; when.textContent = w; [usd(a), usd(b), usd(a - b), (100 * (a - b) / a).toFixed(1) + "%"].forEach((t, k) => { dd[k].textContent = t; }); $$("button", chart).forEach((x, k) => x.setAttribute("aria-pressed", k === i)); };
    seg.forEach((s) => s.addEventListener("click", () => { seg.forEach((o) => o.setAttribute("aria-pressed", o === s)); draw(+s.dataset.n); }));
    draw(1, 4);
  }

  /* the small examples: each board names the one it runs */
  const T = (n) => document.querySelector(`[data-tool=${n}]`), put = (r, q, t) => { r.querySelector(q).textContent = t; };
  const press = (list, on) => list.forEach((o) => o.setAttribute("aria-pressed", o === on));

  /* one button shows one panel */
  $$("[data-pick]").forEach((w) => { const b = $$("[data-to]", w); b.forEach((x) => x.addEventListener("click", () => { press(b, x); $$("[data-is]", w).forEach((p) => { p.hidden = p.dataset.is !== x.dataset.to; }); })); });

  const ring = T("ring");
  if (ring) {
    const run = () => {
      const left = 350 - $$(".chips button[aria-pressed=true]", ring).reduce((s, b) => s + +b.value, 254), used = (350 - left) / 350, arc = ring.querySelector(".arc");
      arc.style.strokeDashoffset = 100 - 100 * Math.min(1, used); arc.style.stroke = used > 1 ? "var(--red)" : used >= .85 ? "var(--amber)" : "";
      put(ring, ".big-n output", left < 0 ? usd(-left) + " over" : usd(left) + " left"); put(ring, ".say", used > 1 ? "Over budget" : used >= .85 ? "Close to the limit" : "Comfortable");
    };
    $$(".chips button", ring).forEach((b) => b.addEventListener("click", () => { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); run(); })); run();
  }

  const flow = T("flow");
  if (flow) {
    const r = flow.querySelector("input"), X = (d) => 8 + d * 19.4, Y = (v) => 190 - v / 3600 * 180;
    const run = () => {
      const due = +r.value, v = []; let b = 2300;
      for (let d = 1; d <= 30; d++) { b -= 20; if (d === 8) b -= 1150; if (d === 10) b -= 140; if (d === due) b -= 600; if (d === 15 || d === 29) b += 1900; v.push(b); }
      const low = Math.min(...v), day = v.indexOf(low) + 1; let p = `M${X(0)} ${Y(2300)}`; v.forEach((n, i) => { p += `H${X(i + 1)}V${Y(n)}`; });
      flow.querySelector(".line").setAttribute("d", p); flow.querySelector(".under").setAttribute("d", p + `V${Y(0)}H${X(0)}Z`);
      const dot = flow.querySelector(".dot"); dot.setAttribute("cx", X(day)); dot.setAttribute("cy", Y(low));
      put(flow, ".slide output", "Day " + due); put(flow, ".big-n output", usd(low) + " on day " + day);
      const s = flow.querySelector(".say"); s.textContent = low < 300 ? "Below your $300 buffer. Try a later date." : "Above your $300 buffer all month."; s.style.color = low < 300 ? "var(--amber)" : "var(--mint)";
    };
    r.addEventListener("input", run); run();
  }

  const hold = T("hold");
  if (hold) {
    const r = $$("input", hold);
    const run = () => {
      const a = 40 * r[0].value, b = 60 * r[1].value, v = a + b, g = v - 12720;
      put(hold, ".big-n output", usd(v)); $$(".slide output", hold).forEach((o, i) => { o.textContent = "$" + r[i].value; });
      put(hold, ".gain", (g < 0 ? "−" : "+") + usd(Math.abs(g))); put(hold, ".split", Math.round(100 * a / v) + "% stocks"); hold.querySelector(".bar i").style.width = 100 * a / v + "%";
    };
    r.forEach((i) => i.addEventListener("input", run)); run();
  }

  const debt = T("debt");
  if (debt) {
    const plan = (pay) => { let b = 8000, n = 0, c = 0; while (b > 0 && n < 600) { const i = b * .19 / 12; c += i; b += i - pay; n++; } if (b < 0) c += 0; return [n, c]; };
    const long = (n) => { const y = Math.floor(n / 12), m = n % 12; return [y && y + (y > 1 ? " years" : " year"), m && m + (m > 1 ? " months" : " month")].filter(Boolean).join(" "); };
    const r = debt.querySelector("input"), [n0, c0] = plan(200);
    const run = () => { const [n, c] = plan(200 + +r.value); put(debt, ".slide output", "+" + usd(+r.value)); put(debt, ".big-n output", long(n)); put(debt, ".sooner", n < n0 ? long(n0 - n) : "Add a little"); put(debt, ".saved", usd(c0 - c)); };
    r.addEventListener("input", run); run();
  }

  /* net worth: one event at a time, and what it does to each balance */
  const moves = T("moves");
  if (moves) {
    const start = [3200, 12500, 28000, -1450], cells = $$(".tally div", moves), b = $$(".chips button", moves);
    const E = { pay: [[-1450, 0, 0, 1450], "No change. The cash went down, and so did the debt."], save: [[-500, 500, 0, 0], "No change. It only switched accounts."], laptop: [[0, 0, 0, -900], "Down $900. You feel it when you buy, not when the bill comes."], payday: [[2400, 0, 0, 0], "Up $2,400. New money is what moves the total."] };
    b.forEach((o) => o.addEventListener("click", () => {
      press(b, o); const [d, t] = E[o.value], now = start.map((v, i) => v + d[i]);
      cells.forEach((c, i) => { c.className = d[i] > 0 ? "up" : d[i] < 0 ? "down" : ""; c.querySelector("b").textContent = usd(now[i]); });
      put(moves, ".big-n output", usd(now.reduce((s, v) => s + v, 0))); put(moves, ".say", t);
    }));
  }

  const goal = T("goal");
  if (goal) {
    const r = goal.querySelector("input");
    const run = () => { const n = +r.value; put(goal, ".slide output", n + " months"); put(goal, ".big-n output", usd(Math.ceil(3900 / n)) + " a month"); put(goal, ".say", "for " + n + " months"); };
    r.addEventListener("input", run); run();
  }

  const lock = T("lock");
  if (lock) lock.querySelector("input").addEventListener("change", (e) => { put(lock, ".big-n output", e.target.checked ? "Locked" : "Not locked"); put(lock, ".say", e.target.checked ? "Nobody can open this file without the password. That includes us, so write it down." : "Anyone who gets this file can open it and read your finances."); });
}
