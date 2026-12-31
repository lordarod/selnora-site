/* Plays the 3D film as the page scrolls, and stands the app screens up in 3D. No libraries, no tracking. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const film = $('.film'), stage = $('.stage'), cv = $('canvas', stage), g = cv.getContext('2d', { alpha: false });
const from = $('.tag.from'), goal = $('.tag.goal'), copies = $$('.copy'), room = $('.room'), look = $('.look');
const cards = $$('.deck figure'), words = $$('.words>div'), real = $('.film .real');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-aspect-ratio: 17/20)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const sets = { d: { n: window.FILM.d.length, pts: window.FILM.d }, p: { n: window.FILM.p.length, pts: window.FILM.p } };
const rests = [0, .34, .6, 1];           // the four scenes used when motion is reduced

/* ---- decoding happens in a worker, so it never holds up scrolling; without one, the browser does it here */
let helper = null, jobs = new Map(), job = 0;
try {
  helper = new Worker(URL.createObjectURL(new Blob(['onmessage=async e=>{const{id,blob}=e.data;try{const b=await createImageBitmap(blob);postMessage({id,b},[b])}catch(x){postMessage({id})}}'], { type: 'text/javascript' })));
  helper.onmessage = ({ data }) => { const f = jobs.get(data.id); jobs.delete(data.id); f && (data.b ? f.ok(data.b) : f.here()); };
  helper.onerror = () => { helper = null; for (const f of jobs.values()) f.here(); jobs.clear(); };
} catch { helper = null; }
const unpack = blob => new Promise((ok, no) => {
  const here = () => createImageBitmap(blob).then(ok, no);
  if (!helper) return here();
  jobs.set(++job, { ok, here }); helper.postMessage({ id: job, blob });
});

/* ---- frames: files arrive coarse to fine, and only the ones near the current moment stay decoded */
let tier = 0;                               // 0 full quality, 1 lighter, 2 lightest: chosen by how fast this computer draws
class Reel {
  constructor(key, n) { this.key = key; this.n = n; this.blob = []; this.bmp = new Map(); this.busy = new Set(); this.at = 0; this.dir = 1; }
  async load(i) {
    if (this.blob[i]) return;
    try { const r = await fetch(`film/${this.key}/${String(i).padStart(3, '0')}.webp`); if (r.ok) { this.blob[i] = await r.blob(); this.pump(); } } catch { /* the nearest loaded frame is shown instead */ }
  }
  async start() {
    if (this.started) return; this.started = true;
    const q = [], seen = new Set();
    for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < this.n; i += s) if (!seen.has(i)) { seen.add(i); q.push(i); }
    q.splice(1, 0, this.n - 1);
    const one = async () => { while (q.length) await this.load(q.shift()); };
    await Promise.all(Array.from({ length: 6 }, one));
  }
  near(i) { for (let d = 0; d < this.n; d++) { if (this.blob[i - d]) return i - d; if (this.blob[i + d]) return i + d; } return -1; }
  /* at most three at a time, always picking what is needed now: a fast flick never leaves a queue of stale work */
  pump() {
    if (this.busy.size >= 3) return;
    const step = tier > 1 ? 2 : 1, base = Math.round(this.at / step) * step, list = [this.near(base)];
    for (let k = 0; k <= 7; k++) { list.push(base + k * step * this.dir); if (k < 3) list.push(base - k * step * this.dir); }
    for (const i of list) {
      if (i < 0 || i >= this.n || !this.blob[i] || this.bmp.has(i) || this.busy.has(i)) continue;
      this.busy.add(i);
      unpack(this.blob[i]).then(b => { this.bmp.set(i, b); this.trim(); fresh = true; wake(); }, () => {}).then(() => { this.busy.delete(i); this.pump(); });
      if (this.busy.size >= 3) return;
    }
  }
  trim() {
    if (this.bmp.size <= 16) return;
    const far = [...this.bmp.keys()].sort((a, b) => Math.abs(b - this.at) - Math.abs(a - this.at));
    while (this.bmp.size > 16) { const k = far.shift(); this.bmp.get(k).close(); this.bmp.delete(k); }
  }
  want(i, dir) { this.at = i; this.dir = dir; this.pump(); }
  drop() { for (const b of this.bmp.values()) b.close(); this.bmp.clear(); }
  best(i) { let r = null, d = 1e9; for (const k of this.bmp.keys()) if (Math.abs(k - i) < d) { d = Math.abs(k - i); r = k; } return r; }
}
const reels = { d: new Reel('d', sets.d.n), p: new Reel('p', sets.p.n) };
let key = '', reel, pos = 0, dir = 1, raf = 0, last = 0, W = 0, H = 0, vh = 0, box = null, fresh = true, drawn = '', live = false;
let filmH = 0, lookY = 0, lookH = 0, spots = [];

/* moving pictures are drawn on the canvas; the moment the film rests, the same picture is laid over it in full 4K */
const still = $('.still'); let calmly = 0, shown = -1;
function blurOut() { clearTimeout(calmly); calmly = 0; if (shown < 0) return; shown = -1; still.classList.remove('on'); }
function crisp(i) {
  if (shown === i || calmly || key !== 'd' || box.w * devicePixelRatio <= 1900) return;
  calmly = setTimeout(async () => {
    const pic = new Image(); pic.src = `film/x/${String(i).padStart(3, '0')}.webp`;
    try { await pic.decode(); } catch { return; }                       // without it, the moving picture simply stays
    if (!calmly || pos !== i || key !== 'd') return;
    still.src = pic.src; try { await still.decode(); } catch { return; }
    if (!calmly || pos !== i) return;
    still.style.objectPosition = (50 + 22 * ss(.6, .86, i / (reel.n - 1))) + '% 50%'; still.classList.add('on'); shown = i; calmly = 0;
  }, 110);
}
let sharp = 1, rest = 0;
/* slower computers draw smaller while moving, and go back to full sharpness as soon as the page rests */
function res(moving) {
  const k = sharp * (moving ? [1, .75, .6][tier] : 1), w = Math.round(W * k), h = Math.round(H * k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = ''; }
}
function size() {
  const r = stage.getBoundingClientRect(); W = r.width; vh = H = r.height;
  const was = key; key = tall.matches ? 'p' : 'd'; reel = reels[key]; if (was && was !== key) reels[was].drop();
  const src = key === 'p' ? [1200, 2133] : [2560, 1440], cover = Math.max(W / src[0], H / src[1]);
  sharp = Math.min(devicePixelRatio || 1, 1 / cover);      // never draw more pixels than a frame holds
  res(tier && live); drawn = '';
  /* everything scrolling needs is measured once here, so no frame has to ask the page for its layout */
  const y0 = scrollY; filmH = film.offsetHeight; const lr = look.getBoundingClientRect(); lookY = lr.top + y0; lookH = lr.height;
  spots = copies.map(c => ({ el: c, top: c.parentElement.offsetTop, end: c.parentElement.offsetTop + c.parentElement.offsetHeight - c.offsetHeight }));
  reel.start(); blurOut();
}
const put = (el, k, v) => { const m = el.memo ||= {}; if (m[k] !== v) { m[k] = v; el.style[k] = v; } };
/* ---- if a computer can't keep up while scrolling, lower the cost a step instead of stuttering */
let slow = 0, count = 0, sum = 0;
function pace(dt) {
  if (dt > 600) return; sum += dt; count++; if (sum < 700) return;
  const avg = sum / count; count = sum = 0;
  slow = avg > 25 ? slow + 1 : 0;
  if (slow >= 2 && tier < 2) { tier++; slow = 0; document.documentElement.dataset.tier = tier; size(); }
}
/* same maths as object-fit: cover, sliding right near the end so the devices stay in view on narrow windows */
function fit(t) {
  const a = key === 'p' ? 900 / 1600 : 16 / 9, s = Math.max(W / a, H), w = s * a;
  const ax = key === 'p' ? .5 : .5 + .22 * ss(.6, .86, t);
  return box = { x: (W - w) * ax, y: (H - s) * .5, w, h: s };
}
function paint(img, a) {
  const k = cv.width / W; g.globalAlpha = a; g.imageSmoothingQuality = 'high';
  g.drawImage(img, box.x * k, box.y * k, box.w * k, box.h * k);
}
function tag(el, x, y, o) {
  put(el, 'opacity', o); if (o > 0) put(el, 'transform', `translate(${box.x + x * box.w}px,${box.y + y * box.h}px)`);
}
function tick(now) {
  raf = 0; if (live) pace(now - last);
  const dt = live ? Math.min(64, now - last || 16) : 16; last = now;
  const y = scrollY; let t = clamp(y / (filmH - vh));
  if (calm.matches) t = rests.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a);
  const n = reel.n - 1, goalPos = t * n, gap = goalPos - pos;
  if (Math.abs(gap) > .02) dir = gap > 0 ? 1 : -1;
  const settled = calm.matches || Math.abs(gap) < .6;
  const aim = settled ? Math.round(goalPos) : goalPos;       // come to rest on a whole frame, so it is sharp
  pos += (aim - pos) * (calm.matches ? 1 : 1 - Math.exp(-dt / 85));
  if (Math.abs(aim - pos) < .01) pos = aim;
  if (y < filmH) {
    const i = Math.floor(pos), f = pos - i, tt = pos / n; fit(tt); reel.want(pos, dir);
    const a = reel.bmp.get(i), b = reel.bmp.get(i + 1), mark = key + pos.toFixed(3);
    if (fresh || mark !== drawn) {
      if (a) { paint(a, 1); if (f > .02 && b && tier < 2) paint(b, f); }
      else { const k = reel.best(pos); if (k !== null) paint(reel.bmp.get(k), 1); }
      drawn = mark; fresh = false;
    }
    if (pos !== shown) { if (shown >= 0 || pos !== Math.round(pos) || Math.abs(aim - pos) > .001) blurOut(); if (pos === aim && pos === Math.round(pos)) crisp(pos); }
    const P = sets[key].pts, q = P[Math.min(i, n)], q2 = P[Math.min(i + 1, n)], at = j => q[j] + (q2[j] - q[j]) * f;
    tag(from, at(0), at(1), 1 - ss(.02, .13, tt));
    tag(goal, at(2), at(3), 1 - ss(.36, .44, tt));
    put(real, 'opacity', ss(.8, .88, tt));
  }
  if (y < filmH + vh) for (const { el, top, end } of spots) {   // headlines rise in, then dissolve under the top bar
    const rest = vh * .13, at = Math.min(Math.max(top, y + rest), end) - y, off = rest - at;
    const into = el === copies[0] ? 1 : 1 - ss(rest + 2, rest + vh * .3, at), hide = into < .01 || off > vh * .7;
    put(el, 'visibility', hide ? 'hidden' : 'visible'); if (hide) continue;
    put(el, 'opacity', into);
    const mask = off > 1 ? `linear-gradient(transparent ${(off - rest + 24).toFixed(1)}px,#000 ${(off - rest + 114).toFixed(1)}px)` : 'none';
    put(el, 'maskImage', mask); put(el, 'webkitMaskImage', mask);
  }
  const lt = lookY - y;
  if (!calm.matches && lt < vh && lt + lookH > 0) {
    const lp = clamp(-lt / (lookH - vh)) * 2.5 - .12 + clamp(1 - lt / vh) * .12 - .12, up = tall.matches;
    cards.forEach((c, i) => {
      const d = lp - i, wait = clamp(-d), gone = i === cards.length - 1 ? 0 : clamp((d - .45) / .55), e = ss(0, 1, wait), out = gone * gone;
      const deep = Math.max(0, -d - 1);
      put(c, 'transform', `translate3d(${-out * 12}%,${e * 58 + deep * 9 - out * 74}%,${-e * 420 - deep * 320 + out * 520}px) rotateX(${e * 74 + deep * 3 - out * 38}deg) rotateY(${up ? -7 * (1 - e) : -17 * (1 - e) + out * 10}deg) rotateZ(${e * -5}deg)`);
      put(c, 'opacity', (1 - ss(.45, 1, gone)) * (1 - .45 * clamp(deep))); put(c, 'visibility', gone >= 1 ? 'hidden' : 'visible'); put(c, 'zIndex', 10 - i);
    });
    words.forEach((w, i) => {
      const d = lp - i, inn = i ? ss(-.44, -.22, d) : ss(-.3, -.1, d), o = i === words.length - 1 ? 0 : ss(.34, .54, d);
      put(w, 'opacity', inn * (1 - o)); put(w, 'transform', `translateY(${(1 - inn) * 70 - o * 90}px)`); put(w, 'visibility', inn * (1 - o) < .01 ? 'hidden' : 'visible');
    });
  }
  live = Math.abs(aim - pos) > .001 || y !== lastY; lastY = y;
  if (tier) { clearTimeout(rest); if (live) res(true); else rest = setTimeout(() => { res(false); wake(); }, 160); }
  if (live) wake();
}
let lastY = -1;
function wake() { if (!raf) raf = requestAnimationFrame(tick); }
function reset() { const t = reel ? pos / (reel.n - 1) : 0; size(); pos = t * (reel.n - 1); wake(); }
addEventListener('scroll', wake, { passive: true }); addEventListener('resize', reset);
document.fonts?.ready.then(reset);
calm.addEventListener('change', () => { cards.concat(words).forEach(e => { e.removeAttribute('style'); e.memo = {}; }); reset(); });
size(); wake();

$('.menu').addEventListener('click', e => { if (e.target.closest('a')) e.currentTarget.open = false; });
}
