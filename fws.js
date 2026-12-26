// Seite von FuZzWork Studio: Intro, Spiele mit 3D-Laptop, Bilder und Download. Der Inhalt steht in config.js unter "studio".
import { $, calm, make, clamp, smooth, tr, say, slider, music, playing, wasPlaying, tone, noise } from "./basis.js?v=43";
import flight from "./zflug.js?v=43";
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
  return { e, li: p.bilder.map(([src, text]) => { const i = make("li", "", l); Object.assign(make("img", "", i), { loading: "lazy", decoding: "async", alt: "", sizes: "(max-width:760px) 640px, max(100vw, 178vh)", srcset: `${src} 1920w, ${src.replace(".webp", "-4k.webp")} 3840w`, src }); say(make("p", "", i), text); return i; }) };
});
for (const p of GAMES) { if (p.logo) Object.assign(make("img", "", $("ende"), "logo"), { src: p.logo, alt: p.name, loading: "lazy" }); buttons(p, $("ende")); small(p, $("ende")); }

// ---------- Intro ----------
// "logo" ist die Breite und Höhe, die frei bleiben muss. "q" ist die Größe des Logos im letzten Bild der Filme, bezogen auf seine Vorlage.
const FILMS = { quer: { datei: "intro-quer-2k", w: 1600, h: 900, logo: [1411, 720], q: .7752 }, hoch: { datei: "intro-hoch-hd", w: 900, h: 1600, logo: [792, 500], q: .4355 } }, zflug = flight({ canvas: zett, clamp, smooth });
let shape = "", fit = { s: 1, x: 0, y: 0 }, loud = false, resume = false;
const jumped = GAMES.some(p => "#" + p.kurz === location.hash);
const place = () => {
  W = hero.clientWidth; H = hero.clientHeight; const want = W / H < .8 ? "hoch" : "quer", f = FILMS[want];
  if (want !== shape) { shape = want; const path = `projekte/fuzzwork/${f.datei}`; const first = !intro.src; if (calm || jumped || !first) { intro.poster = path + ".webp"; } intro.src = path + ".mp4"; if (first && !calm && !jumped) play(false); }
  // So groß wie möglich, aber das Logo bleibt immer ganz im Bild. Bleibt Rand übrig, läuft der Film weich aus.
  const cover = Math.max(W / f.w, H / f.h), s = Math.min(cover, W * .94 / f.logo[0], H * .86 / f.logo[1]); fit = { s, x: (W - f.w * s) / 2, y: (H - f.h * s) / 2 };
  intro.style.width = f.w * s + "px"; intro.style.height = f.h * s + "px"; intro.style.transform = `translate(${fit.x}px,${fit.y}px)`; intro.style.setProperty("--mx", fit.x > 1 ? "160px" : "0px"); intro.style.setProperty("--my", fit.y > 1 ? "160px" : "0px"); if (!calm) zflug.size(W, H, f.q * s, W / 2, H / 2);
};
function play(sound) {
  loud = sound; intro.muted = !sound; intro.volume = Math.max(.3, slider.value / 100); if (sound) { intro.currentTime = 0; resume = playing(); if (resume) music(false); }
  hero.classList.add("laeuft"); intro.play().catch(() => { intro.poster = `projekte/fuzzwork/${FILMS[shape].datei}.webp`; intro.load(); done(); });
}
const done = () => { hero.classList.remove("laeuft"); if (loud && resume) music(true); loud = resume = false; };
const quiet = () => { if (!intro.paused && !intro.ended) { intro.currentTime = Math.max(0, intro.duration - .05) || 0; } };
intro.onended = done; intro.onerror = () => { intro.removeAttribute("src"); intro.poster = `projekte/fuzzwork/${FILMS[shape].datei}.webp`; done(); };
$("ton").onclick = () => play(true);
const go = (e, soft) => e.scrollIntoView({ behavior: soft && !calm ? "smooth" : "instant" });
// "Zum Spiel" fliegt in Ruhe durch das Z, jede eigene Bewegung bricht den Flug ab
let trip = 0; for (const n of ["wheel", "touchstart", "keydown"]) addEventListener(n, () => { trip = 0; }, { passive: true });
$("los").onclick = () => {
  if (calm) return go(items[0]); const id = trip = Math.random(), from = scrollY, way = items[0].getBoundingClientRect().top, t0 = performance.now();
  const step = () => { if (trip !== id) return; const k = clamp((performance.now() - t0) / 4200); scrollTo({ top: from + way * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2), behavior: "instant" }); if (k < 1) requestAnimationFrame(step); }; step();
};

// c: 0 = Intro, 1 = durch das Z hindurch. Den Flug selbst zeichnet zflug.js.
let opened = -1, landed = jumped, deep = false;
const open = (c, t) => {
  const still = c <= 0 || c >= 1; if (still && c === opened) return; const up = c > opened; opened = c; hero.style.visibility = c >= 1 ? "hidden" : "visible"; zett.style.visibility = still ? "hidden" : "visible"; hero.style.setProperty("--c", c.toFixed(3)); if (c > .02) quiet();
  if (still) { zflug.clear(); hero.style.clipPath = "none"; intro.style.scale = intro.style.translate = "none"; }
  else {
    const o = zflug.draw(c, t); if (o.gone) hero.style.visibility = "hidden"; hero.style.clipPath = o.hole ? `path(evenodd,"M-9 -9H${W + 9}V${H + 9}H-9ZM${o.hole}Z")` : "none";
    intro.style.scale = o.zoom; intro.style.translate = `${(1 - o.zoom) * W / 2 + Math.sin(t * 67) * o.shake}px ${(1 - o.zoom) * H / 2 + Math.cos(t * 79) * o.shake}px`;
  }
  // Töne nur, wenn die Musik an ist
  if (up && c > .4 && !deep) { deep = true; if (playing() && c < 1) { noise(500, 5200, .5, .5, .8); tone(70, 1100, .55, .22, "sawtooth"); } } else if (c < .36) deep = false;
  if (c < .5) landed = false; else if (up && c > .94 && !landed && gl) { landed = true; gl.land(); }
};

// ---------- 3D ----------
GAMES.forEach(p => { p.pal ??= { bg: "#052410", glow: "#12803a" }; }); // Farben auf dem Laptop, solange Film und Bild noch laden
const m = { x: 0, y: 0, tx: 0, ty: 0 }; addEventListener("pointermove", e => { if (e.pointerType === "touch") return; m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; if (!moving()) queue(); }, { passive: true });
const build = async () => {
  const x = await import("./world.js?v=43"), { T } = x, r = new T.WebGLRenderer({ canvas: lab.querySelector("canvas"), antialias: true, alpha: true, powerPreference: "high-performance" }), s = new T.Scene(), c = new T.PerspectiveCamera(32, 1, .1, 60), root = new T.Group();
  r.toneMapping = T.NeutralToneMapping; s.environment = x.environment(r); s.add(root); c.position.z = 11;
  const l = new T.DirectionalLight("#ffffff", 1.4), a = new T.PointLight("#6df266", 40, 14), b = new T.PointLight("#8a55ff", 40, 14); l.position.set(2, 4, 6); a.position.set(-3, 1, 4); b.position.set(4, -1, 3); s.add(l, a, b);
  const o = x.laptop(calm), salad = GAMES.some(p => p.deko === "salat") ? (await import("./salat.js?v=43")).default({ ...x, clamp, smooth }) : null; root.add(o.g); if (salad) root.add(salad.g);
  let vis = 10, green = false; const light = () => { if (green && !calm) { salad.light(); tone(300, 900, .75, .12, "sawtooth"); } else o.act(); };
  const size = () => { const w = lab.clientWidth, h = lab.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); vis = 6.31 * w / h; };
  size(); new ResizeObserver(() => { size(); queue(); }).observe(lab); lab.addEventListener("click", light); new IntersectionObserver(([e]) => { if (!e.isIntersecting) o.rest(); }).observe(lab);
  gl = {
    rest: () => o.rest(), land() { if (green) salad.boom(new T.Vector3(0, .35, .3), false, new T.Vector3(0, 2.2, 5.5)); if (playing()) { noise(900, 60, .8, .5, .6); tone(120, 32, .6, .7, "sine"); } }, drop: () => { o.drop(); if (green && !calm) salad.light(); },
    // c: 0 = der Laptop steht in der Mitte, 1 und mehr = Spiele. Beim Wechsel dreht er sich einmal um sich selbst.
    draw(t, dt, c0) {
      const tight = innerWidth < 760, k = Math.min(1, c0), turn = c0 > 1 ? Math.sin((c0 - Math.floor(c0)) * Math.PI) ** 2 : 0, now = Math.max(1, Math.round(c0)), p = GAMES[now - 1]; green = !!salad && p.deko === "salat"; o.signs.visible = !green; if (salad) salad.g.visible = green; o.show(p);
      root.scale.setScalar(tight ? Math.min(.95, vis / 4.3) * (1 - k * .16) : Math.min(1.12, vis / 7.4) * (1 - k * .12)); root.position.set(tight ? 0 : -vis * .235 * k, tight ? k * 1.25 - .1 : -.25 + k * .25, 0);
      o.body.rotation.set(.2 + m.y * .12, Math.max(0, c0 - 1) * Math.PI * 2 + k * .42 + m.x * .28 + Math.sin(t * .5) * .07, 0); o.body.position.y = Math.sin(t * .9) * .05; if (opened < 1 && !calm) { const near = smooth((opened - .4) / .6); root.scale.multiplyScalar(.45 + near * .55); o.body.rotation.y -= (1 - near) * 2.4; } o.update(t, dt, 1 - turn * .62, tight ? .62 : 1 - k * .2);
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
  if (!calm) open(clamp(-start.getBoundingClientRect().top / (start.offsetHeight - H)), t);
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
