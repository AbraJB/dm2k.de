// Bereich "Anime": was gerade läuft, die Tierlist und die Cover dazu. Alle Bilder werden hier gezeichnet, es sind keine fremden Cover.
const rnd = n => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
const G = "#6df266", V = "#6a35ea", L = "#b99cff", K = "#08060d", W = "#f3effc";
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };
const rays = (c, x, y, n, fill, w = .5) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = 3.1416 / n * w * 2; poly(c, [[x, y], [x + Math.cos(a) * 1100, y + Math.sin(a) * 1100], [x + Math.cos(a + d) * 1100, y + Math.sin(a + d) * 1100]], fill); } };
const speed = (c, x, y, r, n, fill, seed = 0) => { for (let i = 0; i < n; i++) { const a = (i + rnd(i + seed)) / n * 6.2832, d = .006 + rnd(i * 3 + seed) * .022, s = r * (.85 + rnd(i * 7 + seed) * .6); poly(c, [[x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a - d) * 1200, y + Math.sin(a - d) * 1200], [x + Math.cos(a + d) * 1200, y + Math.sin(a + d) * 1200]], fill); } };
const dots = (c, x0, y0, w, h, step, size, fill) => { c.fillStyle = fill; c.beginPath(); for (let j = 0, y = y0; y < y0 + h; y += step * .87, j++) for (let x = x0 + (j % 2) * step / 2; x < x0 + w; x += step) { const r = size((x - x0) / w, (y - y0) / h) * step * .62; if (r > .4) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } } c.fill(); };
const fill = (c, a, b) => { const f = c.createLinearGradient(0, 0, 0, 768); f.addColorStop(0, a); f.addColorStop(1, b); c.fillStyle = f; c.fillRect(0, 0, 512, 768); };
const orb = (c, x, y, r, a, b) => { const f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, "#fff"); f.addColorStop(.28, a); f.addColorStop(.55, b); f.addColorStop(1, b + "00"); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2); };
const flame = (c, x, y, w, h, color, seed) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - w / 2, y); const n = 7; for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n, b = a + w / n, tip = h * (.55 + rnd(i + seed) * .45) * (1 - Math.abs((i + .5) / n - .5) * .9); c.bezierCurveTo(a - w * .03, y - tip * .5, a + w * .1, y - tip * .6, a + w * .05 + (rnd(i * 5 + seed) - .5) * w * .1, y - tip); c.bezierCurveTo(b + w * .02, y - tip * .55, b - w * .05, y - tip * .3, b, y - h * .12); } c.lineTo(x + w / 2, y); c.fill(); };

// Jedes Motiv füllt 512 x 768
const MOTIVE = {
  strohhut(c) {
    fill(c, "#3b17a8", "#1a0a52"); rays(c, 256, 330, 16, "#5a2ce0"); dots(c, 0, 470, 512, 300, 22, (x, y) => y, "#8f63ff");
    c.lineCap = "round"; for (const s of [-1, 1]) { c.save(); c.translate(256, 410); c.rotate(s * .62); c.fillStyle = W; c.strokeStyle = K; c.lineWidth = 12; c.beginPath(); c.roundRect(-210, -22, 420, 44, 20); for (const e of [-1, 1]) for (const q of [-1, 1]) { c.moveTo(e * 214 + 34, q * 24); c.arc(e * 214, q * 24, 34, 0, 7); } c.stroke(); c.fill(); c.restore(); }
    c.lineWidth = 12; c.strokeStyle = K; c.fillStyle = "#c9f7a8"; c.beginPath(); c.ellipse(256, 392, 216, 62, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(130, 384); c.bezierCurveTo(128, 200, 384, 200, 382, 384); c.bezierCurveTo(330, 416, 182, 416, 130, 384); c.fillStyle = "#e4ffc9"; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(130, 384); c.quadraticCurveTo(129, 352, 134, 326); c.bezierCurveTo(190, 362, 322, 362, 378, 326); c.quadraticCurveTo(383, 352, 382, 384); c.bezierCurveTo(330, 416, 182, 416, 130, 384); c.fillStyle = "#35c13b"; c.fill(); c.stroke();
    c.lineWidth = 5; c.strokeStyle = "#7db45c"; for (const q of [-.6, -.2, .2, .6]) { c.beginPath(); c.moveTo(256 + q * 30, 252); c.quadraticCurveTo(256 + q * 130, 280, 256 + q * 176, 322); c.stroke(); } c.beginPath(); c.ellipse(256, 398, 186, 38, 0, .25, 2.9); c.stroke();
  },
  karten(c) {
    fill(c, "#0c6a2a", "#052a12"); speed(c, 256, 360, 250, 60, "#23a544", 3); flame(c, 256, 700, 500, 640, "#2fbf47", 2); flame(c, 256, 690, 380, 500, "#8ff587", 8); 
    [[-.42, "karo", -120], [0, "pik", 0], [.42, "herz", 120]].forEach(([a, s, dx]) => { c.save(); c.translate(256 + dx * .75, 420 + Math.abs(dx) * .22); c.rotate(a); c.fillStyle = W; c.strokeStyle = K; c.lineWidth = 11; c.beginPath(); c.roundRect(-92, -138, 184, 276, 22); c.fill(); c.stroke();
      const sign = (x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = s === "pik" ? K : V; c.beginPath(); if (s === "karo") { c.moveTo(0, -60); c.lineTo(44, 0); c.lineTo(0, 60); c.lineTo(-44, 0); } else { const d = s === "pik" ? -1 : 1; c.moveTo(0, 56 * d); c.bezierCurveTo(-90, -10 * d, -50, -70 * d, 0, -26 * d); c.bezierCurveTo(50, -70 * d, 90, -10 * d, 0, 56 * d); if (s === "pik") { c.moveTo(0, 14); c.lineTo(24, 66); c.lineTo(-24, 66); } } c.fill(); c.restore(); };
      sign(0, 0, 1); sign(-64, -106, .27); sign(64, 106, .27); c.restore(); });
  },
  dolche(c, titled) {
    fill(c, "#12082e", K); speed(c, 256, 350, 210, 70, "#3a1a8a", 5); orb(c, 256, 350, 300, "#8a55ff", "#4a1fb8");
    for (const s of [-1, 1]) { c.save(); c.translate(256, 360); c.scale(s, 1); c.rotate(.6); c.lineJoin = "round"; c.strokeStyle = K; c.lineWidth = 12; const blade = [[-26, 60], [-34, -120], [4, -262], [30, -110], [22, 60]]; poly(c, blade); c.stroke(); c.fillStyle = "#d9c8ff"; c.fill(); poly(c, [[4, -262], [30, -110], [22, 60], [0, 60]], "#8f63ff"); c.beginPath(); c.roundRect(-62, 58, 120, 26, 10); c.stroke(); c.fillStyle = G; c.fill(); c.beginPath(); c.roundRect(-18, 84, 34, 120, 12); c.stroke(); c.fillStyle = "#2b1a55"; c.fill(); c.restore(); }
    if (titled) return;
    c.fillStyle = "#08060de6"; c.strokeStyle = G; c.lineWidth = 7; c.beginPath(); c.rect(66, 566, 380, 108); c.fill(); c.stroke(); c.lineWidth = 14; for (const [x, y, a, b] of [[66, 566, 1, 1], [446, 566, -1, 1], [66, 674, 1, -1], [446, 674, -1, -1]]) { c.beginPath(); c.moveTo(x + a * 34, y); c.lineTo(x, y); c.lineTo(x, y + b * 34); c.stroke(); }
    c.fillStyle = W; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 60px Anybody, sans-serif"; c.fillText("LEVEL UP", 256, 624);
  },
  schatten(c) {
    fill(c, "#7a45f5", "#1a0a52"); speed(c, 256, 330, 260, 60, "#9a70ff", 9); flame(c, 256, 790, 620, 760, "#4a1fb8", 4); flame(c, 256, 790, 480, 640, "#24105f", 12);
    for (const [x, y, s] of [[104, 470, .62], [408, 470, .62], [256, 330, 1]]) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = K; c.beginPath(); c.moveTo(0, -196); c.bezierCurveTo(30, -150, 96, -120, 100, -40); c.bezierCurveTo(102, 6, 92, 40, 66, 66); c.lineTo(108, 82); c.lineTo(214, 34); c.lineTo(196, 116); c.bezierCurveTo(222, 200, 226, 320, 230, 520); c.lineTo(-230, 520); c.bezierCurveTo(-226, 320, -222, 200, -196, 116); c.lineTo(-214, 34); c.lineTo(-108, 82); c.lineTo(-66, 66); c.bezierCurveTo(-92, 40, -102, 6, -100, -40); c.bezierCurveTo(-96, -120, -30, -150, 0, -196); c.fill(); for (const e of [-1, 1]) { poly(c, [[e * 14, -8], [e * 66, -34], [e * 58, -2], [e * 26, 10]], G); } c.restore(); }
  },
  kugeln(c) {
    fill(c, "#0d0718", "#1d0d4d"); speed(c, 256, 370, 230, 80, "#2b1178", 1); orb(c, 150, 250, 210, "#8ff587", "#1f9a35"); orb(c, 372, 480, 210, "#c9b1ff", "#6a35ea"); orb(c, 256, 366, 170, "#ffffff", "#b99cff");
    c.lineJoin = "round"; for (let k = 0; k < 7; k++) { const a = rnd(k) * 6.28, pts = [[256, 366]]; for (let i = 1; i < 7; i++) pts.push([256 + Math.cos(a) * i * 46 + (rnd(k * 9 + i) - .5) * 60, 366 + Math.sin(a) * i * 56 + (rnd(k * 5 + i) - .5) * 60]); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.strokeStyle = k % 2 ? G : W; c.lineWidth = 7 - k * .5; c.stroke(); }
    c.strokeStyle = W; c.lineWidth = 8; for (const [r, a] of [[196, .3], [228, 3.2]]) { c.beginPath(); c.ellipse(256, 366, r, r * .34, -.7, a, a + 2.4); c.stroke(); }
  },
};
const other = (c, a, i) => { const p = [["#3b17a8", "#1a0a52", "#5a2ce0", G], ["#0c6a2a", "#052a12", "#1b8f3a", W], ["#12082e", K, "#3a1a8a", L]][i % 3]; fill(c, p[0], p[1]); rays(c, 256, 340, 18, p[2]); dots(c, 0, 440, 512, 330, 24, (x, y) => y * .9, p[2]); const s = a.name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join(""); c.save(); c.translate(256, 350); c.rotate(-.12); c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 300px Anybody, sans-serif"; const w = c.measureText(s).width, k = Math.min(1, 400 / w); c.scale(k, k); c.lineJoin = "round"; c.strokeStyle = K; c.lineWidth = 34; c.strokeText(s, 0, 0); c.fillStyle = p[3]; c.fillText(s, 0, 0); c.restore(); };
const art = (c, a, i, titled) => { c.save(); MOTIVE[a.motiv] ? MOTIVE[a.motiv](c, titled) : other(c, a, i); c.restore(); };
const title = (c, name) => {
  c.save(); poly(c, [[0, 610], [512, 560], [512, 768], [0, 768]], K); poly(c, [[0, 598], [512, 548], [512, 562], [0, 612]], G); c.fillStyle = W; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.translate(28, 0); c.transform(1, -.0977, 0, 1, 0, 0);
  const words = name.toUpperCase().split(" "); let size = 76, lines; for (; size > 24; size -= 3) { c.font = `900 ${size}px Anybody, sans-serif`; lines = [""]; for (const w of words) { const q = lines.at(-1) ? lines.at(-1) + " " + w : w; if (c.measureText(q).width > 456 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = q; } if (lines.length * size * .98 < 132 && lines.every(l => c.measureText(l).width <= 456)) break; }
  const top = 694 - lines.length * size * .98 / 2 + size * .8; lines.forEach((l, i) => c.fillText(l, 0, top + i * size * .98)); c.restore();
};

const TIERS = ["S", "A", "B", "C", "D"], tier = w => w >= 10 ? "S" : w >= 9 ? "A" : w >= 8 ? "B" : w >= 7 ? "C" : "D";
// Verbindet die abgeglichene Liste mit den eigenen Angaben aus config.js
const merge = (auto, own) => auto?.length ? [...auto.map(a => { const o = own.find(q => q.id === a.id) ?? {}; return { ...a, ...(o.name && { name: o.name }), motiv: o.motiv, folge: Math.max(a.folge || 0, a.status === "schaue" && o.folge || 0) }; }), ...own.filter(q => !q.id)] : own;
const MOST = 12, ORDER = { schaue: 0, fertig: 1, pause: 2, geplant: 3, abgebrochen: 4 };
export default ({ $, make, say, tr, num, calm, click, wake, auto }) => {
  // Lange Listen: Jede Reihe ohne Wertung zeigt höchstens zwölf, der Rest steht als Zahl dahinter
  const all = merge(auto, CONFIG.anime?.liste ?? []).sort((a, b) => ORDER[a.status] - ORDER[b.status] || (b.wertung || 0) - (a.wertung || 0)), more = {}, list = all.filter(a => { if (a.wertung || a.status === "schaue") return true; more[a.status] = (more[a.status] ?? 0) + 1; return more[a.status] <= MOST; }), section = $("anime"); if (!list.length) { section.remove(); $("pages").remove(); document.querySelector('nav a[href="#anime"]')?.remove(); return null; }
  const state = a => tr({ schaue: "Schaue ich gerade", fertig: "Fertig geschaut", pause: "Pausiert", geplant: "Will ich noch schauen", abgebrochen: "Abgebrochen" }[a.status] ?? "");
  const score = a => a.wertung ? `${a.wertung} ${tr("von 10")}` : tr("Noch keine Wertung"), buttons = [];
  const pictures = list.map((a, i) => { const e = document.createElement("canvas"); e.width = 256; e.height = 384; const c = e.getContext("2d"); c.scale(.5, .5); art(c, a, i); return e; });
  const player = { list, now: 0, book: null, cover(c, i) { art(c, list[i], i, true); title(c, list[i].name); }, pick(i, touch) {
    i = (i + list.length) % list.length; const fresh = i !== player.now; player.now = i; if (touch) { player.wait = 14; click(); const q = $("book").getBoundingClientRect(); if (q.bottom < innerHeight * .25) $("book").scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "center" }); } buttons.forEach(([b, n]) => b.setAttribute("aria-pressed", n === i)); label(); if (fresh || touch) player.book?.show(i); if (fresh && !calm) $("bookname").parentElement.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 450, easing: "cubic-bezier(.2,.9,.2,1)" }); wake();
  }, wait: 6, tick(dt) { player.wait -= dt; if (player.wait < 0) { player.wait = 6; player.pick(player.now + 1); } } };
  const label = () => { const a = list[player.now]; $("bookname").textContent = a.name; $("bookinfo").textContent = `${state(a)}, ${score(a)}`; };
  // Was gerade läuft, mit der Folge als großer Zahl
  const now = $("animenow"); list.forEach((a, i) => { if (a.status !== "schaue") return; const b = make("button", "", now), t = make("span", "", b); say(make("small", "", t), "Schaue ich gerade"); make("strong", a.name, t); if (a.folge) { const f = make("span", "", b, "ep"); say(make("small", "", f), "Folge"); const n = make("b", num(a.folge), f); a.count = n; say(n, () => num(a.folge)); } buttons.push([b, i]); b.onclick = () => player.pick(i, true); });
  // Tierlist nach Wertung, ohne Wertung nach Status
  const tiers = $("tiers"), row = (name, cls, of) => { if (!of.length) return; const r = make("li", "", tiers, cls), h = make("div", "", r, "rank"); say(make("b", "", h), name); const cards = make("div", "", r, "cards"); of.forEach((a, k) => { const i = list.indexOf(a), b = make("button", "", cards); b.style.setProperty("--n", Math.min(k, 9)); b.append(pictures[i]); make("span", a.name, b); say(b, () => `${a.name}, ${state(a)}, ${score(a)}`, "ariaLabel"); buttons.push([b, i]); b.onclick = () => player.pick(i, true); }); return cards; };
  const rated = list.filter(a => a.wertung), low = Math.max(-1, ...rated.map(a => TIERS.indexOf(tier(a.wertung)))); TIERS.slice(0, low + 1).forEach(n => row(n, "t" + n, rated.filter(a => tier(a.wertung) === n)));
  for (const [s, n] of [["fertig", "Gesehen"], ["pause", "Pause"], ["geplant", "Geplant"], ["abgebrochen", "Abbruch"]]) { const cards = row(n, "rest", list.filter(a => !a.wertung && a.status === s)), rest = (more[s] ?? 0) - MOST; if (rest > 0) say(make("p", "", cards), () => `+ ${num(rest)} ${tr("weitere")}`); }
  if (CONFIG.anime.profil) { $("mal").href = CONFIG.anime.profil; $("mal").hidden = false; }
  if (calm) for (const r of tiers.children) r.classList.add("in"); else { const o = new IntersectionObserver(e => e.forEach(q => { if (q.isIntersecting) { q.target.classList.add("in"); o.unobserve(q.target); } }), { rootMargin: "0px 0px -22% 0px" }); [...tiers.children].forEach(r => o.observe(r)); }
  say($("bookinfo"), () => { const a = list[player.now]; return `${state(a)}, ${score(a)}`; }); player.pick(0); return player;
};
