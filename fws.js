// Seite von FuZzWork Studio: Intro, Spiele mit 3D-Laptop, Bilder und Download. Der Inhalt steht in config.js unter "studio".
import { $, calm, make, clamp, smooth, tr, say, slider, music, playing, wasPlaying, tone, noise } from "./basis.js?v=42";
const S = CONFIG.studio, GAMES = S.spiele, lab = $("lab"), hero = $("hero"), start = $("start"), intro = $("intro"), zett = $("zett"), local = u => !/^[a-z]+:/i.test(u);
let gl = null, H = innerHeight, W = innerWidth;
if (wasPlaying) { music(true); addEventListener("pointerdown", () => { if (!$("music").classList.contains("on")) music(true); }, { once: true, capture: true }); }

// ---------- Inhalt ----------
for (const p of GAMES) if (p.bald) for (const k of ["version", "groesse", "download", "hinweis", "datenschutz"]) delete p[k]; // vor dem Release gibt es nur Trailer und Bilder
const drawer = $("play"), film = drawer.querySelector("video"); let paused = false;
const small = (p, e) => {
  if (p.hinweis) say(make("p", "", e, "small"), p.hinweis);
  if (p.datenschutz) { const d = make("p", "", e, "small"); d.append(say(new Text(), p.datenschutz.text, "data"), " "); const a = say(make("a", "", d), p.datenschutz.link); a.href = p.datenschutz.url; a.target = "_blank"; a.rel = "noopener"; }
};
const buttons = (p, e) => {
  const acts = make("div", "", e, "acts"); if (p.bald) say(make("strong", "", acts, "bald"), "Erscheint bald");
  if (p.download) {
    const a = make("a", "", acts, "get"); a.href = p.download; a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5l5 5 5-5"/><path d="M4 21h16"/></svg>'; if (local(p.download)) a.download = "";
    const s = say(make("span", "", a), "Herunterladen"); say(a, () => `${tr("Herunterladen")}: ${p.name}`, "ariaLabel");
    a.addEventListener("click", () => { gl?.drop(); tone(620, 140, .28, .35, "triangle"); s.textContent = tr("Download gestartet"); setTimeout(() => { s.textContent = tr("Herunterladen"); }, 2600); });
  }
  // Trailer im Fenster, die Hintergrundmusik macht so lange Pause
  if (p.trailer) {
    const b = make("button", "", acts, "watch" + (p.download ? "" : " get")); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>'; say(make("span", "", b), "Trailer ansehen"); say(b, () => `${tr("Trailer ansehen")}: ${p.name}`, "ariaLabel");
    b.onclick = () => { gl?.rest(); quiet(); $("playname").textContent = p.name; $("playtab").href = p.trailer.gross; film.poster = p.bild ?? ""; film.src = innerWidth < 760 || navigator.connection?.saveData ? p.trailer.klein : p.trailer.gross; film.volume = Math.max(.3, slider.value / 100); paused = playing(); if (paused) music(false); drawer.showModal(); film.play().catch(() => {}); film.focus(); };
  }
};
$("playend").onclick = () => drawer.close(); drawer.onclose = () => { film.pause(); film.removeAttribute("src"); film.load(); if (paused) music(true); };
say($("motto"), S.text);
const items = GAMES.map(p => {
  const e = make("article", "", $("projects"), "project"), title = make("h2", p.logo ? "" : p.name, e); e.id = p.kurz; if (p.logo) Object.assign(make("img", "", title, "logo"), { src: p.logo, alt: p.name });
  const facts = [p.sprache, p.version && "Version " + p.version, p.groesse].filter(Boolean); if (facts.length) make("div", facts.join(", "), e, "soft");
  say(make("p", "", e), p.text); buttons(p, e); small(p, e); return e;
});
const shows = GAMES.filter(p => p.bilder?.length).map(p => {
  const e = make("section", "", $("galerien"), "galerie"), l = make("ol", "", e); say(e, () => `${tr("Bilder aus dem Spiel")}: ${p.name}`, "ariaLabel"); e.style.setProperty("--n", p.bilder.length);
  return { e, li: p.bilder.map(([src, text]) => { const i = make("li", "", l); Object.assign(make("img", "", i), { loading: "lazy", decoding: "async", alt: "", src }); say(make("p", "", i), text); return i; }) };
});
for (const p of GAMES) { if (p.logo) Object.assign(make("img", "", $("ende"), "logo"), { src: p.logo, alt: p.name, loading: "lazy" }); buttons(p, $("ende")); small(p, $("ende")); }

// ---------- Intro ----------
// Umriss des großen Z im fertigen Logo, gemessen im letzten Bild der beiden Filme. "logo" ist die Breite und Höhe, die frei bleiben muss.
const outline = [[40, 343], [828, 212], [590, 620], [1520, 545], [1550, 575], [275, 797], [500, 397], [145, 440], [200, 375]], heart = [545, 510];
const FILMS = { quer: { w: 1600, h: 900, logo: [1411, 720], at: ([x, y]) => [x * .89 + 91, y * .89 + 5.5] }, hoch: { w: 900, h: 1600, logo: [792, 500], at: ([x, y]) => [x / 2 + 50, y / 2 + 550] } };
let shape = "", fit = { s: 1, x: 0, y: 0 }, loud = false, resume = false;
const jumped = GAMES.some(p => "#" + p.kurz === location.hash);
const place = () => {
  W = hero.clientWidth; H = hero.clientHeight; const want = W / H < .8 ? "hoch" : "quer", f = FILMS[want];
  if (want !== shape) { shape = want; const path = `projekte/fuzzwork/intro-${want}`; intro.width = f.w; intro.height = f.h; const first = !intro.src; if (calm || jumped || !first) { intro.poster = path + ".webp"; } intro.src = path + ".mp4"; if (first && !calm && !jumped) play(false); }
  // So groß wie möglich, aber das Logo bleibt immer ganz im Bild. Bleibt Rand übrig, läuft der Film weich aus.
  const cover = Math.max(W / f.w, H / f.h), s = Math.min(cover, W * .94 / f.logo[0], H * .86 / f.logo[1]); fit = { s, x: (W - f.w * s) / 2, y: (H - f.h * s) / 2 };
  intro.style.transform = `translate(${fit.x}px,${fit.y}px) scale(${s})`; intro.style.setProperty("--mx", fit.x > 1 ? "160px" : "0px"); intro.style.setProperty("--my", fit.y > 1 ? "160px" : "0px");
};
function play(sound) {
  loud = sound; intro.muted = !sound; intro.volume = Math.max(.3, slider.value / 100); if (sound) { intro.currentTime = 0; resume = playing(); if (resume) music(false); }
  hero.classList.add("laeuft"); intro.play().catch(() => { intro.poster = `projekte/fuzzwork/intro-${shape}.webp`; intro.load(); done(); });
}
const done = () => { hero.classList.remove("laeuft"); if (loud && resume) music(true); loud = resume = false; };
const quiet = () => { if (!intro.paused && !intro.ended) { intro.currentTime = Math.max(0, intro.duration - .05) || 0; } };
intro.onended = done; intro.onerror = () => { intro.removeAttribute("src"); intro.poster = `projekte/fuzzwork/intro-${shape}.webp`; done(); };
$("ton").onclick = () => play(true);
const go = (e, soft) => e.scrollIntoView({ behavior: soft && !calm ? "smooth" : "instant" });
$("los").onclick = () => go(items[0], true);

// c: 0 = Intro, 1 = das Z ist größer als der Bildschirm
let opened = -1;
const open = c => {
  if (c === opened) return; opened = c; hero.style.visibility = c >= 1 ? "hidden" : "visible"; if (c > .02) quiet();
  if (c <= 0 || c >= 1) { lab.style.setProperty("--flut", 0); hero.style.clipPath = zett.style.clipPath = "none"; zett.style.visibility = "hidden"; return; }
  const at = FILMS[shape].at, k = 1.02 * 34 ** (c * c * .55 + c * .45), [hx, hy] = at(heart), cx = fit.x + hx * fit.s, cy = fit.y + hy * fit.s, m = smooth(c * 1.4), ox = cx + (W / 2 - cx) * m, oy = cy + (H / 2 - cy) * m;
  const path = outline.map(p => { const [x, y] = at(p); return `${(ox + (x - hx) * fit.s * k).toFixed(1)} ${(oy + (y - hy) * fit.s * k).toFixed(1)}`; }).join("L"), solid = 1 - smooth((c - .1) / .3);
  // Erst füllt sich das Z grün, dann wird es zum Loch
  const full = c < .1; zett.style.visibility = full ? "visible" : "hidden"; zett.style.opacity = smooth(c / .07); if (full) { zett.style.clipPath = `path("M${path}Z")`; hero.style.clipPath = "none"; } else hero.style.clipPath = `path(evenodd,"M-9 -9H${W + 9}V${H + 9}H-9ZM${path}Z")`;
  lab.style.setProperty("--flut", solid.toFixed(3));
};

// ---------- 3D ----------
GAMES.forEach(p => { p.pal ??= { bg: "#052410", glow: "#12803a" }; }); // Farben auf dem Laptop, solange Film und Bild noch laden
const m = { x: 0, y: 0, tx: 0, ty: 0 }; addEventListener("pointermove", e => { if (e.pointerType === "touch") return; m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; if (!moving()) queue(); }, { passive: true });
const build = async () => {
  const x = await import("./world.js?v=42"), { T } = x, r = new T.WebGLRenderer({ canvas: lab.querySelector("canvas"), antialias: true, alpha: true, powerPreference: "high-performance" }), s = new T.Scene(), c = new T.PerspectiveCamera(32, 1, .1, 60), root = new T.Group();
  r.toneMapping = T.NeutralToneMapping; s.environment = x.environment(r); s.add(root); c.position.z = 11;
  const l = new T.DirectionalLight("#ffffff", 1.4), a = new T.PointLight("#6df266", 40, 14), b = new T.PointLight("#8a55ff", 40, 14); l.position.set(2, 4, 6); a.position.set(-3, 1, 4); b.position.set(4, -1, 3); s.add(l, a, b);
  const o = x.laptop(calm), salad = GAMES.some(p => p.deko === "salat") ? (await import("./salat.js?v=42")).default({ ...x, clamp, smooth }) : null; root.add(o.g); if (salad) root.add(salad.g);
  let vis = 10, green = false; const light = () => { if (green && !calm) { salad.light(); tone(300, 900, .75, .12, "sawtooth"); } else o.act(); };
  const size = () => { const w = lab.clientWidth, h = lab.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); vis = 6.31 * w / h; };
  size(); new ResizeObserver(() => { size(); queue(); }).observe(lab); lab.addEventListener("click", light); new IntersectionObserver(([e]) => { if (!e.isIntersecting) o.rest(); }).observe(lab);
  gl = {
    rest: () => o.rest(), drop: () => { o.drop(); if (green && !calm) salad.light(); },
    // c: 0 = der Laptop steht in der Mitte, 1 und mehr = Spiele. Beim Wechsel dreht er sich einmal um sich selbst.
    draw(t, dt, c0) {
      const tight = innerWidth < 760, k = Math.min(1, c0), turn = c0 > 1 ? Math.sin((c0 - Math.floor(c0)) * Math.PI) ** 2 : 0, now = Math.max(1, Math.round(c0)), p = GAMES[now - 1]; green = !!salad && p.deko === "salat"; o.signs.visible = !green; if (salad) salad.g.visible = green; o.show(p);
      root.scale.setScalar(tight ? Math.min(.95, vis / 4.3) * (1 - k * .16) : Math.min(1.12, vis / 7.4) * (1 - k * .12)); root.position.set(tight ? 0 : -vis * .235 * k, tight ? k * 1.25 - .1 : -.25 + k * .25, 0);
      o.body.rotation.set(.2 + m.y * .12, Math.max(0, c0 - 1) * Math.PI * 2 + k * .42 + m.x * .28 + Math.sin(t * .5) * .07, 0); o.body.position.y = Math.sin(t * .9) * .05; o.update(t, dt, 1 - turn * .62, tight ? .62 : 1 - k * .2);
      if (green) {
        salad.update(t, dt, 1 - turn, tight ? .62 : Math.min(1 - k * .2, (vis * .245 / root.scale.x - .6) / 2.75), o.film(), p.knall ?? [], calm, tight); // auf schmalen Bildschirmen rücken die Köpfe näher, damit der Text frei bleibt
        const q = salad.shake(); if (q > .01 && !calm) { root.position.x += Math.sin(t * 71) * q * .09; root.position.y += Math.cos(t * 83) * q * .09; }
        const hit = salad.popped(); if (hit) { const e = items[now - 1]; e.classList.remove("knall"); void e.offsetWidth; e.classList.add("knall"); if (hit === "klick") { noise(900, 60, .9, .5, .6); tone(120, 32, .7, .8, "sine"); } }
      }
      r.render(s, c);
    },
  };
  queue();
};

// ---------- Ablauf ----------
let waiting = 0, prev = 0; function queue() { waiting ||= requestAnimationFrame(ms => { waiting = 0; tick(ms); }); }
const moving = () => lab.getBoundingClientRect().bottom > 0 && (calm || opened > 0) && !drawer.open;
function tick(ms) {
  const dt = Math.min(.05, (ms - prev) / 1000 || 0), t = calm ? 2 : ms / 1000; prev = ms; m.x += (m.tx - m.x) * (calm ? 0 : 1 - Math.exp(-dt * 6)); m.y += (m.ty - m.y) * (calm ? 0 : 1 - Math.exp(-dt * 6));
  if (!calm) open(clamp(-start.getBoundingClientRect().top / (start.offsetHeight - H)));
  let c = 0; items.forEach((e, i) => { const b = e.getBoundingClientRect(), hold = Math.max(0, b.height - H), d = b.top > 0 ? b.top / H : Math.min(0, (b.top + hold) / H); if (d < 1) c = i + 1 - Math.max(0, d); e.style.setProperty("--o", clamp(1.75 - Math.abs(i < items.length - 1 || d > 0 ? d : 0) * 2.7).toFixed(3)); e.style.setProperty("--d", calm || d < 0 ? 0 : d.toFixed(4)); });
  if (gl && lab.getBoundingClientRect().bottom > 0 && (calm || opened > 0) && !drawer.open) gl.draw(t, dt, c);
  if (!calm) shows.forEach(({ e, li }) => {
    const b = e.getBoundingClientRect(); if (b.top > H || b.bottom < 0) return; const at = clamp(-b.top / (b.height - H)) * (li.length - 1);
    // Jedes Bild bleibt kurz stehen, bevor das nächste kommt
    li.forEach((n, i) => { const k = i ? smooth((at - i + 1 - .3) / .7) : 1, x = 118 - k * 136; n.style.visibility = k > .001 && at < i + 1 ? "visible" : "hidden"; n.style.clipPath = k < 1 ? `polygon(${x + 16}% 0,140% 0,140% 100%,${x - 16}% 100%)` : "none"; n.style.setProperty("--z", (1.14 - clamp((at - i + 1) / 2) * .14).toFixed(4)); });
  });
  if (moving()) queue();
}
place(); new ResizeObserver(() => { place(); opened = -1; queue(); }).observe(hero); addEventListener("scroll", queue, { passive: true }); drawer.addEventListener("close", queue);
// Direkter Link zu einem Spiel, zum Beispiel dm2k.de/fws#lettuce
const jump = () => { const i = GAMES.findIndex(p => "#" + p.kurz === location.hash); if (i >= 0) go(items[i]); }; jump(); addEventListener("hashchange", jump); addEventListener("load", jump, { once: true });
queue(); build().catch(err => console.warn("3D nicht verfügbar:", err));
