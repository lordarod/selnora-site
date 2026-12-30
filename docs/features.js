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

  /* features page: the iPad follows the topic you point at, tap or tab to */
  $$(".group").forEach((g) => {
    const stage = g.querySelector(".stage"), cap = stage.querySelector("figcaption"), topics = $$(".topic", g);
    const pick = (t) => { topics.forEach((o) => o.classList.toggle("on", o === t)); show(stage, t.dataset.show, t.dataset.z); cap.textContent = t.dataset.cap; };
    topics.forEach((t) => { t.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") pick(t); }); t.addEventListener("focus", () => pick(t)); t.addEventListener("click", () => pick(t)); });
  });
  /* the iPad you were looking at grows into the one on the next page, and back again */
  const carry = (url) => {
    if (!url) return; const file = new URL(url).pathname.split("/").pop();
    const t = $$(".topic[href]").find((a) => a.getAttribute("href") === file); if (!t) return;
    t.focus({ preventScroll: true }); t.closest(".group").querySelector(".tablet").style.viewTransitionName = "device";
  };
  if (document.querySelector(".group")) {
    addEventListener("pageswap", (e) => { if (e.viewTransition) carry(e.activation?.entry?.url); });
    addEventListener("pagereveal", (e) => { $$(".tablet").forEach((t) => { t.style.viewTransitionName = ""; }); if (e.viewTransition) carry(window.navigation?.activation?.from?.url); });
  }

  /* topic page: look closer at one part of the screen */
  $$(".looks").forEach((l) => {
    const stage = document.querySelector(".big .stage, .big.stage"), told = document.querySelector(".told"), b = $$("button", l);
    show(stage, b[0].dataset.show, b[0].dataset.z);
    b.forEach((o) => o.addEventListener("click", () => { b.forEach((k) => k.setAttribute("aria-pressed", k === o)); show(stage, o.dataset.show, o.dataset.z); told.textContent = o.dataset.t; o.scrollIntoView({ block: "nearest", inline: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }));
  });

  const usd = (n) => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
  /* net worth: switch accounts on and off */
  const accts = document.querySelector(".worth ~ .accts");
  if (accts) {
    const out = document.querySelector(".worth output"), have = document.querySelector(".have"), owe = document.querySelector(".owe"), box = $$("input", accts), max = 43700;
    let now = 34000, raf;
    const sum = () => {
      let h = 0, o = 0; box.forEach((c) => { if (c.checked) { const v = +c.value; v > 0 ? h += v : o -= v; } });
      have.style.width = 100 * h / max + "%"; owe.style.width = 100 * o / max + "%";
      const from = now, to = h - o, t0 = performance.now(); cancelAnimationFrame(raf);
      const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
      const tick = (t) => { const k = still ? 1 : Math.min(1, Math.max(0, (t - t0) / 450)); now = from + (to - from) * (1 - (1 - k) ** 3); out.textContent = usd(now); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    };
    accts.addEventListener("change", sum);
  }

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

  const goal = T("goal");
  if (goal) {
    const r = goal.querySelector("input");
    const run = () => { const n = Math.ceil(3900 / r.value), d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); put(goal, ".slide output", usd(+r.value)); put(goal, ".big-n output", d.toLocaleDateString("en-US", { month: "long", year: "numeric" })); put(goal, ".say", n + " months from now"); };
    r.addEventListener("input", run); run();
  }

  const lock = T("lock");
  if (lock) lock.querySelector("input").addEventListener("change", (e) => { put(lock, ".big-n output", e.target.checked ? "Locked" : "Not locked"); put(lock, ".say", e.target.checked ? "Nobody can open this file without the password. That includes us, so write it down." : "Anyone who gets this file can open it and read your finances."); });
}
