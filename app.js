const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = (tag, text, parent, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent?.append(e); return e; };
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
const N = CONFIG.spiele.length, STEP = 1.1, view = $("view"), stage = $("stage");

// ---------- Sprache ----------
// Deutsch, wenn der Browser deutsch ist, sonst Englisch. Der Knopf oben schaltet um und merkt sich die Wahl.
let lang = (navigator.languages?.[0] ?? navigator.language ?? "de").toLowerCase().startsWith("de") ? "de" : "en"; try { lang = localStorage.getItem("sprache") || lang; } catch {}
const tr = globalThis.tr = s => lang === "en" ? CONFIG.englisch[s] ?? s : s;
const spoken = [], say = (el, text, prop = "textContent") => { const set = () => { el[prop] = typeof text === "function" ? text() : tr(text); }; spoken.push(set); set(); return el; };
document.querySelectorAll("[data-t]").forEach(e => say(e, e.textContent)); document.querySelectorAll("[data-l]").forEach(e => say(e, e.dataset.l, "ariaLabel"));
say($("lang").lastChild, () => lang === "de" ? "English" : "Deutsch"); say($("lang"), () => lang === "de" ? "Switch to English" : "Auf Deutsch umschalten", "ariaLabel"); say(document.documentElement, () => lang, "lang"); say($("lang"), () => lang === "de" ? "en" : "de", "lang");
$("lang").onclick = () => {
  const swap = () => { lang = lang === "de" ? "en" : "de"; spoken.forEach(f => f()); try { localStorage.setItem("sprache", lang); } catch {} gl?.lab?.renew(); if (calm) queue(); };
  !calm && document.startViewTransition ? document.startViewTransition(swap) : swap();
};
const num = n => Math.round(n).toLocaleString(lang === "de" ? "de-DE" : "en-US");
stage.style.height = (N * STEP + 1.08) * 100 + "svh";

// ---------- Inhalte ----------
document.title = CONFIG.name;
$("who").textContent = CONFIG.name; $("last").textContent = [...CONFIG.spiele].sort((a, b) => b.stunden - a.stunden)[0].name;
say($("hint"), CONFIG.setupHinweis);
const building = !CONFIG.clips.length;
if (building) {
  const c = $("clips"); c.className = "building"; $("cliplist").remove(); const tape = cls => { const b = make("div", "", c, "tape " + cls), r = make("div", "", b); b.ariaHidden = "true"; for (let i = 0; i < 16; i++) make("span", "Under Construction", r); };
  tape("back"); const p = make("div", "", c); p.id = "yard"; make("canvas", "", p).ariaHidden = "true"; tape("front"); say(make("p", "", c, "soon"), "Meine besten Clips kommen bald.");
}
const letters = (w, h, n = 0) => [...w].forEach(c => make("i", c, h).style.setProperty("--n", n++));
const time = (s, n) => tr(s.zeit).replace("{n}", num(n));
const words = [CONFIG.name, ...CONFIG.spiele.map(s => s.name)].map((w, i) => {
  const h = make(i ? "h2" : "h1", "", $("words")); h.ariaLabel = w; let n = 0;
  w.split(/ |(?<=-)/).forEach((part, k, all) => { if (k) { const s = make("span", " ", h); s.className = k === all.length - 1 ? "gap last" : "gap"; s.dataset.join = all[k - 1].endsWith("-") ? "" : "\u00a0"; } [...part].forEach(c => make("i", c, h).style.setProperty("--n", n++)); });
  return h;
});
const label = () => `${tr("Discord-Name kopieren")}: ${CONFIG.discord}`;
async function copyDiscord() {
  try { await navigator.clipboard.writeText(CONFIG.discord); $("note").textContent = tr("Discord-Name kopiert."); $("copy2").textContent = tr("Kopiert!"); }
  catch { $("note").textContent = `Discord: ${CONFIG.discord}`; $("copy2").textContent = CONFIG.discord; }
  setTimeout(() => { $("copy2").textContent = label(); $("note").textContent = ""; }, 2600);
}
say($("copy2"), label); $("copy2").onclick = copyDiscord;
const dc = make("button", "", $("links")); dc.innerHTML = icon(ICONS.discord); say(dc, "Discord-Name kopieren", "ariaLabel"); say(dc, "Discord-Name kopieren", "title"); dc.onclick = copyDiscord;
for (const l of CONFIG.links) { const a = make("a", "", $("links")); a.href = l.url; a.target = "_blank"; a.rel = "noopener"; a.ariaLabel = a.title = l.text; a.innerHTML = icon(ICONS[l.art]); }
const hours = [];
CONFIG.spiele.forEach(s => {
  const p = make("div", "", $("panels"), "panel"), l = make("div", "", p); if (s.info) say(make("p", "", l, "info"), s.info);
  if (s.rang) make("p", "", l).append(say(new Text(), "Höchster Rang: ", "data"), say(make("b"), s.rang)); if (s.titel) say(make("b", "", make("p", "", l)), s.titel); hours.push(say(make("strong", "", p), () => time(s, s.stunden)));
});
const panels = [...document.querySelectorAll(".panel")];
const dots = ["Start", ...CONFIG.spiele.map(s => s.name)].map((n, i) => { const b = make("button", n, $("dots")); b.onclick = () => go(i); return b; });
const shots = CONFIG.clips.map(c => {
  const a = make("a", "", $("cliplist")); a.href = c.url; a.onclick = e => extras?.clip(e, c); a.target = "_blank"; a.rel = "noopener";
  const s = make("div", "", a, "shot"); s.innerHTML = '<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="29" fill="#6df266"/><path d="M23 17l20 12-20 12z" fill="#08060d"/></svg>';
  make("b", c.titel, a); make("span", c.spiel, a); return { s, i: CONFIG.spiele.findIndex(g => g.name === c.spiel) };
});
// Developing: ein Bildschirm pro Projekt
const lab = $("lab"), P = CONFIG.projekte.length, devPal = [{ bg: "#1d0d4d", glow: "#6a35ea" }, { bg: "#052410", glow: "#12803a" }, { bg: "#08060d", glow: "#3a1a8a" }], devColor = i => devPal[i % 3];
const drawer = $("play"), frame = drawer.querySelector("iframe"), local = u => !/^[a-z]+:/i.test(u);
letters("Developing", $("devword")); if (!P) say($("devnote"), CONFIG.projekteLeer); if (!P) $("developing").style.height = "140svh";
// Preisvergleich: Artikel für Artikel wird zusammengezählt, die Läden tauschen dabei die Plätze
const race = (v, parent) => {
  const box = make("div", "", parent, "race"), list = make("ul", "", box), rows = make("ol", "", box), euro = n => n.toLocaleString(lang === "de" ? "de-DE" : "en-US", { style: "currency", currency: "EUR" }); box.setAttribute("aria-hidden", "true");
  const goods = v.liste.map(([n]) => say(make("li", "", list), n)), sum = (i, n) => v.liste.slice(0, n).reduce((a, [, p]) => a + p[i], 0), max = Math.max(...v.laeden.map((_, i) => sum(i, v.liste.length)));
  const shops = v.laeden.map((n, i) => { const r = make("li", "", rows); say(make("span", "", r), n); const bar = make("i", "", make("em", "", r)), b = make("b", "", r); say(make("small", "", r), "Günstigster"); return { r, bar, b, i, shown: 0 }; }); rows.style.setProperty("--n", shops.length);
  const N = v.liste.length; let step = calm ? N : 0, raf = 0, timer = 0;
  const write = () => shops.forEach(o => { o.b.textContent = euro(o.shown); });
  const count = () => { let busy = false; shops.forEach(o => { const to = sum(o.i, step), d = to - o.shown; if (Math.abs(d) < .005 || calm) o.shown = to; else { o.shown += d * .16; busy = true; } }); write(); raf = busy ? requestAnimationFrame(count) : 0; };
  const set = () => { goods.forEach((g, i) => g.classList.toggle("on", i < step)); const order = [...shops].sort((a, b) => sum(a.i, step) - sum(b.i, step) || a.i - b.i); order.forEach((o, k) => { o.r.style.setProperty("--y", k); o.r.classList.toggle("best", !k && step === N); o.bar.style.transform = `scaleX(${sum(o.i, step) / max})`; }); if (!raf) raf = requestAnimationFrame(count); };
  const beat = () => { step = step === N ? 0 : step + 1; set(); timer = setTimeout(beat, step === N ? 4200 : step ? 1150 : 900); };
  spoken.push(write); set(); if (!calm) new IntersectionObserver(([o]) => { clearTimeout(timer); if (o.isIntersecting) timer = setTimeout(beat, 700); }, { threshold: .4 }).observe(box);
};
const items = CONFIG.projekte.map(p => {
  const e = make("article", "", $("projects"), "project"); make("h3", p.name, e); const facts = [p.sprache, p.version && "Version " + p.version, p.groesse].filter(Boolean); if (facts.length) make("div", facts.join(", "), e, "soft"); say(make("p", "", e), p.text);
  const acts = make("div", "", e, "acts"), link = (text, url, cls) => { const a = make("a", "", acts, cls); if (text) say(a, text); a.href = url; if (!local(url)) { a.target = "_blank"; a.rel = "noopener"; } return a; };
  if (p.download) { const a = link("", p.download, "get"); a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5l5 5 5-5"/><path d="M4 21h16"/></svg>'; const s = say(make("span", "", a), "Herunterladen"); say(a, () => `${tr("Herunterladen")}: ${p.name}`, "ariaLabel"); if (local(p.download)) a.download = ""; else if (/\.(apk|exe|msi|zip|7z|rar|jar)$/i.test(p.download)) a.removeAttribute("target"); a.addEventListener("click", () => { gl?.lab?.drop(); tone(620, 140, .28, .35, "triangle"); s.textContent = tr("Download gestartet"); setTimeout(() => { s.textContent = tr("Herunterladen"); }, 2600); }); }
  if (p.testen) { const a = link("Im Browser testen", p.testen); if (local(p.testen)) a.onclick = v => { v.preventDefault(); $("playname").textContent = p.name; $("playtab").href = frame.src = p.testen; drawer.showModal(); frame.focus(); }; }
  if (p.code) link("Code ansehen", p.code);
  if (!acts.children.length) acts.remove(); if (p.hinweis) say(make("p", "", e, "small"), p.hinweis); if (p.vergleich) race(p.vergleich, e);
  return e;
});
say(frame, "Programm testen", "title"); $("playend").onclick = () => drawer.close(); drawer.onclose = () => { frame.src = "about:blank"; };
const gear = CONFIG.setup.map(([k, v, url]) => { const d = make("div", "", $("gear")); say(make("dt", "", d), k); const e = make("dd", url ? "" : v, d); if (url) { const a = make("a", v, e); a.href = url; a.target = "_blank"; a.rel = "noopener"; } return e; });
const bands = [...$("band").children]; bands.forEach(b => { for (let r = 0; r < 4; r++) CONFIG.spiele.forEach(s => make("span", s.name, b)); });

if (calm) $("bio").textContent = CONFIG.bio[0];
else { let line = 0, n = CONFIG.bio[0].length, dir = -1, wait = 45; $("bio").textContent = CONFIG.bio[0];
  setInterval(() => { if (wait-- > 0) return; wait = 0; n += dir; if (n <= 0) { line = (line + 1) % CONFIG.bio.length; dir = 1; n = 0; wait = 5; } $("bio").textContent = CONFIG.bio[line].slice(0, n) || "\u00a0"; if (dir > 0 && n >= CONFIG.bio[line].length) { dir = -1; wait = 55; } }, 45); }

// Riesenwort: so breit wie möglich, die Schrift wird dafür gedehnt
function fit() {
  const W = view.clientWidth, H = view.clientHeight, tall = W < H * .9;
  [...words, $("devword")].forEach(h => {
    const two = h.querySelector(".gap") && (tall || h.ariaLabel.length > 13), lines = two ? 2 : 1;
    h.querySelectorAll(".gap").forEach(g => { g.textContent = g.dataset.join; if (two && g.classList.contains("last")) g.innerHTML = "<br>"; });
    const cap = H * (tall ? .3 / lines : lines > 1 ? .4 : .6); let size = 100, pick = 50;
    h.style.fontSize = "100px";
    for (let w = 150; w >= 50; w -= 10) { h.style.fontStretch = w + "%"; const s = Math.min(cap, 100 * W * .95 / h.offsetWidth); if (w === 150 || s > size) { size = s; pick = w; } if (s >= cap) break; }
    h.style.fontStretch = pick + "%"; h.style.fontSize = size + "px";
  });
}

// ---------- Steuerung ----------
let raw = 0, cur = 0, active = -1, started = false, boom = 0, A = 0, vA = 0, kick = 0, mouse = { x: 0, y: 0 }, m = { x: 0, y: 0 };
const unit = () => view.clientHeight * STEP;
const go = i => scrollTo({ top: stage.offsetTop + clamp(i, 0, N) * unit(), behavior: calm ? "instant" : "smooth" });
$("toGames").onclick = e => { e.preventDefault(); go(1); };
document.querySelectorAll('nav a[href^="#"]:not(#toGames)').forEach(a => { a.onclick = e => { e.preventDefault(); document.querySelector(a.hash).scrollIntoView({ behavior: calm ? "instant" : "smooth" }); }; });
let down = null;
view.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) down = { x: e.clientX, y: e.clientY }; });
addEventListener("pointerup", e => { if (down) { const x = e.clientX - down.x; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(e.clientY - down.y)) go(Math.round(raw) - Math.sign(x)); else if (started && !gl?.tap(e)) kick = 1; } down = null; });
addEventListener("pointercancel", () => { down = null; });
addEventListener("keydown", e => { if (started && !e.repeat && Math.round(cur) === 0 && gl?.press(e.code)) click(); });
addEventListener("keydown", e => { if (e.target === slider || scrollY > stage.offsetHeight - innerHeight || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); go(Math.round(raw) + (e.key === "ArrowRight" ? 1 : -1)); });
addEventListener("pointermove", e => {
  if (e.pointerType === "touch") return;
  mouse = { x: e.clientX / innerWidth * 2 - 1, y: e.clientY / innerHeight * 2 - 1 };
  if (calm) return;
  for (const b of [...$("links").children, $("copy2")]) { const r = b.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, on = Math.abs(x) < r.width / 2 + 26 && Math.abs(y) < r.height / 2 + 26; b.style.transform = on ? `translate(${x * .28}px,${y * .28}px) scale(1.08)` : ""; }
  for (const a of $("cliplist")?.children ?? []) { const r = a.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height; a.style.transform = x > 0 && x < 1 && y > 0 && y < 1 ? `rotateY(${(x - .5) * 18}deg) rotateX(${(.5 - y) * 18}deg) translateZ(20px)` : ""; }
});
function begin(sound) { if (started) return; started = true; view.classList.remove("wait"); $("enter").hidden = true; $("enter").style.display = "none"; kick = calm ? 0 : 1; boom = calm ? 1 : 0; box.hidden = false; if (sound) { thump(); music(true); } }
view.classList.add("wait");
$("enter").onclick = () => { begin(true); $("sound").focus({ preventScroll: true }); };
addEventListener("scroll", () => { if (scrollY > 30) begin(false); }, { passive: true });

// ---------- Musik und Ton ----------
// CONFIG.musik ist eine Liste von Audiodateien. Sie laufen nacheinander und dann wieder von vorn.
const box = $("music"), slider = $("volume");
let on = false, volume = 40, track = 0, audio, ac, gain;
try { const v = localStorage.getItem("lautstaerke"); if (v !== null) volume = clamp(+v || 0, 0, 100); } catch {}
function setVolume(v) {
  volume = v; slider.value = v; slider.style.setProperty("--v", v + "%");
  try { localStorage.setItem("lautstaerke", v); } catch {}
  if (audio) audio.volume = v / 100; if (gain) gain.gain.value = v / 100;
}
const name = () => { $("sound").ariaLabel = $("sound").title = tr(on ? "Musik ausschalten" : "Musik einschalten"); }; spoken.push(name); name();
function music(want) {
  on = want; box.classList.toggle("on", on); $("sound").ariaPressed = String(on); name();
  if (!audio) {
    audio = Object.assign(new Audio(CONFIG.musik[0]), { volume: volume / 100 });
    audio.onended = () => { track = (track + 1) % CONFIG.musik.length; audio.src = CONFIG.musik[track]; audio.play().catch(() => music(false)); };
  }
  on ? audio.play().catch(() => { if (on) music(false); }) : audio.pause();
}
setVolume(volume); slider.oninput = () => setVolume(+slider.value); $("sound").onclick = () => music(!on);
// Kurze Effekte: Zusammenbau und Tastenklicks
function tone(freq, to, len, vol, type) { try { if (!ac) { ac = new AudioContext(); gain = ac.createGain(); gain.gain.value = volume / 100; gain.connect(ac.destination); } const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(gain); o.start(t); o.stop(t + len + .05); } catch {} }
function click() { if (ac) tone(900 + Math.random() * 500, 180, .05, .3, "square"); }
function thump() { setTimeout(() => { tone(150, 38, .5, 1, "sine"); tone(1200, 300, .07, .25, "square"); }, 190); tone(60, 50, .05, .01, "sine"); }

// ---------- 3D ----------
const PAL = [{ bg: "#08060d", glow: "#3a1a8a", word: "#5227c4" }];
let gl = null, ready = false; const pictures = [];
// Die abgeglichene Liste darf den Start nicht aufhalten, nach anderthalb Sekunden gilt die aus config.js
const animeList = CONFIG.anime?.automatisch ? await Promise.race([fetch("anime.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(l => Array.isArray(l) ? l.filter(a => a?.name && a.status) : null).catch(() => null), new Promise(r => setTimeout(r, 1500))]) : null;
const anime = await import("./anime.js?v=26").then(x => x.default({ $, make, say, tr, num, calm, click, auto: animeList, wake: () => { if (ready) queue(); } })).catch(err => { console.warn("Anime nicht verfügbar:", err); });
const musik = await import("./musik.js?v=26").then(x => x.default({ $, make, say, tr, num, calm, wake: () => { if (ready) queue(); } })).catch(err => { console.warn("Musik nicht verfügbar:", err); });
await document.fonts.load("600 40px Rubik").catch(() => {});
try {
  const { T, environment, keyboard, computer, laptop, phone, arena, yard, turntable, manga, WORLDS } = await import("./world.js?v=26");
  const renderer = new T.WebGLRenderer({ canvas: $("gl"), antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60); scene.environment = environment(renderer);
  const key = new T.DirectionalLight("#ffffff", .9); key.position.set(2, 5, 6); scene.add(key);
  const rimG = new T.PointLight("#6df266", 60, 20), rimV = new T.PointLight("#8a55ff", 55, 20); rimG.position.set(-5, 1, 3); rimV.position.set(5, -2, 2); scene.add(rimG, rimV);
  const objs = [keyboard(CONFIG.name), ...CONFIG.spiele.map(s => (WORLDS[s.bild] || WORLDS.ring)())];
  objs.forEach(o => { o.root = new T.Group(); o.root.add(o.g); scene.add(o.root); }); objs.slice(1).forEach(o => PAL.push(o));
  // Vorschaubilder für die Clips aus denselben 3D-Objekten
  renderer.setPixelRatio(1); renderer.setSize(640, 480, false); cam.aspect = 4 / 3; cam.position.set(0, 0, 11); cam.updateProjectionMatrix();
  shots.forEach(({ s, i }, n) => { const o = objs[i + 1]; objs.forEach(q => { q.root.visible = q === o; }); o.update(1.4 + n, 0, 0, true); o.g.rotation.set(.12, .5 - n * .3, 0); renderer.render(scene, cam); const im = new Image(); im.alt = ""; im.src = $("gl").toDataURL("image/webp", .9); s.prepend(im); s.style.setProperty("--b", o.bg || "#08060d"); s.style.setProperty("--g", o.glow || "#3a1a8a"); });
  // Ein Standbild pro Spiel für den Filmstreifen
  renderer.setSize(400, 300, false);
  CONFIG.spiele.forEach((s, i) => { const o = objs[i + 1]; objs.forEach(q => { q.root.visible = q === o; }); o.update(1.4 + i, 0, 0, true); o.g.rotation.set(.12, .45 - (i % 3) * .4, 0); renderer.render(scene, cam); pictures[i] = { bg: o.bg, glow: o.glow, src: $("gl").toDataURL("image/webp", .85) }; });
  let fitS = 1, lift = 0, w0 = 0; const ray = new T.Raycaster();
  gl = {
    resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const vis = 6.31 * cam.aspect; fitS = vis; w0 = w; lift = w < 760 ? .5 : .12; },
    press: code => objs[0].press(code),
    tap(e) { const n = Math.round(cur), b = view.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.x) / b.width * 2 - 1, 1 - (e.clientY - b.y) / b.height * 2), cam); if (n) { const o = objs[n]; o.act?.(ray); shake = Math.max(shake, calm ? 0 : o.shake || 0); return !!o.act; } const h = ray.intersectObject(objs[0].g, true)[0]; const hit = !!h && objs[0].hit(h.object); if (hit) click(); return hit; },
    draw(t) {
      objs.forEach((o, i) => {
        const d = i - cur, a = Math.abs(d); o.root.visible = a < .97; if (!o.root.visible) return;
        const s = Math.min(i ? o.max || 1.02 : .88, fitS * (i ? .94 : w0 < 760 ? 1.12 : .9) / o.size) * (1 - a * .35);
        o.root.position.set(d * Math.max(7, fitS * .95) + (i || w0 < 760 ? 0 : .55 * A), lift - (i || w0 < 760 ? 0 : .1 * A) - a * a * 1.2, -a * 3); o.root.scale.setScalar(s);
        o.root.rotation.set(m.y * .22 + (i ? .08 : -.62), m.x * .4 + d * 1.3 + (i ? 0 : Math.sin(t * .6) * .16 - .12), i ? 0 : (w0 < 760 ? .42 : .16) + Math.sin(t * .45) * .04);
        const e = i ? 0 : (1 - A) * .85 + smooth(-d * 2.2) * 1.25;
        o.g.rotation.set(0, kickSpin * (a < .5 ? 1 : 0), 0); o.update(t, d, e);
      });
      cam.position.set(m.x * .35 + shake * Math.sin(t * 71), -m.y * .25 + shake * Math.cos(t * 83), 11); cam.lookAt(0, 0, 0);
      renderer.render(scene, cam);
    },
  };
  // Weitere Bühnen (Laptop und PC), werden erst aufgebaut, wenn sie in die Nähe kommen
  const extra = (el, build) => {
    let run; const make3d = () => {
      const r = new T.WebGLRenderer({ canvas: el.querySelector("canvas"), antialias: true, alpha: true }), s = new T.Scene(), c = new T.PerspectiveCamera(32, 1, .1, 60), root = new T.Group(); r.toneMapping = T.NeutralToneMapping; s.environment = environment(r); s.add(root); c.position.z = 11;
      const l = new T.DirectionalLight("#ffffff", 1.4), a = new T.PointLight("#6df266", 40, 14), b = new T.PointLight("#8a55ff", 40, 14); l.position.set(2, 4, 6); a.position.set(-3, 1, 4); b.position.set(4, -1, 3); s.add(l, a, b);
      const o = build(root, el); const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); o.size?.(6.31 * c.aspect); };
      size(); if (o.all) { o.all(); r.render(s, c); } // einmal alles zeichnen, damit später nichts ruckelt
      new ResizeObserver(size).observe(el); return (...v) => { o.draw(...v); r.render(s, c); };
    };
    return (...v) => { const b = el.getBoundingClientRect(); if (b.top > innerHeight * 1.6 || b.bottom < 0) return; run ??= make3d(); if (b.top < innerHeight) run(...v); };
  };
  // Der PC steht frei auf der Seite: Größe und Höhe so wählen, dass das Gehäuse in jeder Drehung ganz im Bild und unter den Knöpfen oben bleibt
  const freeSize = (vis, H) => {
    const top = 3.154 * (1 - 2 * (innerWidth < 760 ? 70 : 52) / H), low = -3.154 * .9, side = vis / 2 * .96;
    for (let k = 1.44; k > .4; k -= .02) {
      let a = -9, b = 9, w = 0; for (const rx of [.01, .27]) for (const ry of [-.97, -.5, -.03]) for (const x of [-1.46, 1.46]) for (const y of [-1.93, 1.79]) for (const z of [-.96, .96]) {
        const X = (x * Math.cos(ry) + z * Math.sin(ry)) * k, q = z * Math.cos(ry) - x * Math.sin(ry), Y = (y * Math.cos(rx) - q * Math.sin(rx)) * k, d = (11 - (y * Math.sin(rx) + q * Math.cos(rx)) * k) / 11; w = Math.max(w, Math.abs(X / d)); a = Math.max(a, low * d - Y); b = Math.min(b, top * d - Y);
      }
      if (w <= side && b - a > .09) return [k, (a + b) / 2];
    }
    return [.4, 0];
  };
  gl.pc = extra($("pc"), (root, el) => { const o = computer(); root.add(o.g); const all = o.all; let mid = 0; el.addEventListener("click", () => { o.act(); tone(180, 520, .16, .5, "sawtooth"); }); return { all,
    size: vis => { const [k, y] = freeSize(vis, el.clientHeight); root.scale.setScalar(k); mid = y; },
    draw(t, ps, dt) { root.rotation.set(.14 + m.y * .12, -.5 + Math.sin(t * .45) * .16 + m.x * .3, 0); root.position.y = mid + Math.sin(t * .9) * .04; el.style.setProperty("--on", o.update(t, ps, dt).toFixed(3)); },
  }; });
  gl.aim = extra($("range"), root => { const o = arena(); root.add(o.g); gl.arena = o; return { size: v => { o.vis = v; }, draw: (...v) => o.update(...v) }; });
  gl.deck = extra($("deck"), root => { const o = turntable(CONFIG.name); root.add(o.g); if (musik) { musik.deck = o; musik.cover(); } $("deck").addEventListener("click", () => { o.scratch(); tone(300, 900, .09, .35, "sawtooth"); setTimeout(() => tone(800, 200, .12, .35, "sawtooth"), 100); }); return {
    size: v => { root.scale.setScalar(Math.min(1.02, v / 6.4)); },
    draw(t, dt) { root.position.y = -.5 * root.scale.x; root.rotation.set(.62 + m.y * .1, -.38 + m.x * .22 + Math.sin(t * .4) * .05, 0); o.update(t, calm ? 5 : dt, !!musik?.on(), musik?.part() ?? 0); },
  }; });
  if (anime) gl.book = extra($("book"), root => { const o = manga((c, i) => { anime.cover(c, i); return anime.list[i].wertung ? String(anime.list[i].wertung) : ""; }); root.add(o.g); anime.book = { show: i => o.show(i, calm) }; o.show(anime.now); $("book").addEventListener("click", () => { anime.pick(anime.now + 1, true); tone(500, 180, .1, .3, "triangle"); }); return {
    size: v => { root.scale.setScalar(Math.min(1.12, v / 5.4)); },
    draw(t, dt) { root.rotation.set(.06 + m.y * .16, -.42 + m.x * .4 + Math.sin(t * .5) * .1, .03); if (!calm) anime.tick(dt); o.update(t, dt, calm); },
  }; });
  if (building) gl.yard = extra($("yard"), root => { const o = yard(); root.add(o.g); $("clips").addEventListener("click", () => o.act()); return { size: v => { root.scale.setScalar(Math.min(1.08, v / 5.6)); }, draw: (t, dt) => { root.position.y = .3; root.rotation.set(.1 + m.y * .1, m.x * .25, 0); o.update(t, dt, calm); } }; });
  gl.dev = extra(lab, root => { const o = laptop(), h = CONFIG.projekte.some(p => p.handy) ? phone() : null, hand = i => !!h && !!CONFIG.projekte[i - 1]?.handy; root.add(o.g); if (h) root.add(h.g); let vis = 10, held = false; gl.lab = { act: () => (held ? h : o).act(), drop: () => (held ? h : o).drop(), renew: () => o.renew() }; lab.addEventListener("click", () => gl.lab.act()); return {
    size: v => { vis = v; },
    // c: 0 = Einstieg, 1 bis P = Projekte. Beim Wechsel dreht sich der Laptop einmal um sich selbst.
    draw(t, dt, c, open) {
      const small = innerWidth < 760, k = Math.min(1, c), turn = Math.sin((c - Math.floor(c)) * Math.PI) ** 2, now = Math.round(c);
      // Zwischen Laptop und Handy schrumpft das eine weg, während das andere kommt
      held = hand(now); const swap = hand(Math.floor(c)) !== hand(Math.ceil(c)) ? smooth(Math.abs(c % 1 - .5) * 3) : 1; o.g.visible = !held; if (h) h.g.visible = held;
      if (held) { h.show(CONFIG.projekte[now - 1]); h.g.scale.setScalar(swap * (small ? .92 : 1.22) + .001); h.g.position.y = small ? .02 : 0; h.body.rotation.set(.04 + m.y * .15, c * Math.PI * 2 + (small ? .22 : .34) + m.x * .35 + Math.sin(t * .6) * .12, small ? 0 : -.05); h.body.position.y = Math.sin(t * .9) * .05; h.update(t, dt, 1 - turn, small ? .8 : .86, calm); }
      else { o.show(now ? CONFIG.projekte[now - 1] : null); o.g.scale.setScalar(swap + .001); }
      root.scale.setScalar(small ? Math.min(.95, vis / 4.3) * (1 - k * .16) : Math.min(1.12, vis / 7.4) * (1 - k * .12)); root.position.set(small ? 0 : -vis * .235 * k, small ? (P ? k * 1.25 - .1 : .1) : (P ? -.25 : 0) + k * .25, 0);
      o.body.rotation.set(.2 + (1 - open) * .35 + m.y * .12, c * Math.PI * 2 + k * .42 + m.x * .28 + Math.sin(t * .5) * .07, 0); o.body.position.y = Math.sin(t * .9) * .05;
      if (!held) o.update(t, dt, open * (1 - turn * .62), small ? .62 : 1 - k * .2);
    },
  }; });
} catch (err) { console.warn("3D nicht verfügbar:", err); $("setup").classList.add("flat"); }
for (const s of CONFIG.spiele) if (PAL.length <= N) PAL.push({ bg: "#1d0d4d", glow: "#6a35ea", word: "#9a70ff" });
const sheets = view.querySelectorAll(".sheet");
const extras = await import("./extras.js?v=26").then(x => x.default({ $, make, say, tr, num, go, tone, calm, clamp, drawer, frame, arena: () => gl?.arena, wake: () => queue() })).catch(err => { console.warn("Extras nicht verfügbar:", err); });
const gaps = await import("./gaps.js?v=26").then(x => x.default({ $, make, clamp, calm, click, name: CONFIG.name, games: { list: CONFIG.spiele, dev: P }, pictures, devColor, playing: () => !!musik?.on() })).catch(err => { console.warn("Übergänge nicht verfügbar:", err); });
const paint = (e, i, p) => { if (e.dataset.i !== String(i)) { e.dataset.i = i; e.style.setProperty("--bg", p.bg); e.style.setProperty("--glow", p.glow); } };
// Farbwechsel als schräger Schnitt, der mit dem Objekt durchs Bild zieht
const wipe = (pair, c, max, color) => { const a = Math.min(max, Math.floor(c)), b = Math.min(max, a + 1), k = c - a, x = 115 - k * 130; paint(pair[0], a, color(a)); paint(pair[1], b, color(b)); pair[1].style.clipPath = `polygon(${x + 14}% 0,130% 0,130% 100%,${x - 14}% 100%)`; pair[1].style.visibility = k > .001 ? "visible" : "hidden"; };
const devSheets = lab.querySelectorAll(".sheet"); CONFIG.projekte.forEach((p, i) => { p.pal = devColor(i + 1); });
let dev = 0;
words.forEach((h, i) => { h.style.color = PAL[i].word; });

let shake = 0, kickSpin = 0, spinV = 0, prev = 0, lastY = scrollY, vel = 0, slide = 0, counting = 0;
const layout = () => { fit(); gl?.resize(); };
await document.fonts.load("900 100px Anybody").catch(() => {}); layout(); new ResizeObserver(layout).observe(view);

// Immer nur ein Bild gleichzeitig anfordern
let waiting = 0; function queue() { waiting ||= requestAnimationFrame(ms => { waiting = 0; tick(ms); }); }
function tick(ms) {
  const t = calm ? 2 : ms / 1000, real = clamp((ms - prev) / 1000, .001, .3), dt = Math.min(real, .05); prev = ms;
  const y = scrollY; vel += ((y - lastY) / dt / innerHeight - vel) * .12; lastY = y;
  m.x += (mouse.x - m.x) * .07; m.y += (mouse.y - m.y) * .07;
  // Zusammenbau als Federbewegung
  if (started) { if (calm) A = 1; else { boom += dt; const was = A; vA += ((1 - A) * 95 - vA * 11) * dt; A += vA * dt; if (was < .97 && A >= .97) shake = .16; } } else A = -.12 + Math.sin(t * .7) * .06;
  shake *= Math.exp(-dt * 7);
  if (kick) { spinV += 9; kick = 0; } spinV += (-kickSpin * 14 - spinV * 3.2) * dt; kickSpin += spinV * dt;
  const inStage = y < stage.offsetHeight;
  if (inStage) {
    raw = clamp((y - stage.offsetTop) / unit(), 0, N); const f = Math.floor(raw), goal = f + smooth((raw - f - .18) / .64);
    cur = calm ? Math.round(raw) : cur + (goal - cur) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - cur) < .0004) cur = goal;
    wipe(sheets, cur, N, i => PAL[i]);
    words.forEach((h, i) => {
      const d = i - cur, on = Math.abs(d) < .95; h.style.visibility = on ? "visible" : "hidden"; if (!on) return;
      h.style.setProperty("--d", d.toFixed(4)); h.style.transform = `translate(calc(-50% + ${(-m.x * 22).toFixed(1)}px),calc(-50% + ${(-m.y * 14).toFixed(1)}px))`;
      if (!i) [...h.querySelectorAll("i")].forEach((l, n) => { const q = started ? clamp((boom - .12 - n * .035) / .55) : 0; l.style.setProperty("--drop", calm && started ? 0 : (1 - (1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2)).toFixed(4)); });
    });
    panels.forEach((p, i) => { const d = i - cur, o = clamp(1 - Math.abs(d) * 3.2); p.style.opacity = o; p.style.visibility = o > .02 && started ? "visible" : "hidden"; p.style.transform = `translateX(${(d * 60).toFixed(2)}vw)`; });
    const now = Math.round(cur);
    if (now !== active) { active = now; dots.forEach((q, i) => { q.ariaCurrent = String(i === now); }); counting = 0; const bar = $("dots"), q = dots[now]; bar.scrollTo({ left: q.offsetLeft - bar.clientWidth / 2 + q.offsetWidth / 2, behavior: "smooth" }); }
    if (active > 0 && counting < 1) { counting = calm ? 1 : Math.min(1, counting + dt / 1.1); hours[active - 1].textContent = time(CONFIG.spiele[active - 1], CONFIG.spiele[active - 1].stunden * (1 - (1 - counting) ** 4)); }
    gl?.draw(t);
  }
  if (!calm) {
    slide += dt * (90 + Math.abs(vel) * 700);
    bands.forEach((b, i) => { const w = b.scrollWidth / 4, x = slide * (i ? .7 : 1) % w; b.style.transform = `translate3d(${i ? x - w : -x}px,0,0) skewX(${clamp(-vel * 9, -16, 16)}deg)`; });
  }
  const H = lab.clientHeight, top = lab.parentElement.getBoundingClientRect().top;
  if (top < H * 1.7 && lab.parentElement.getBoundingClientRect().bottom > 0) {
    // Ist ein Text höher als der Bildschirm, bleibt sein Projekt stehen und das 3D-Bild wandert so weit mit nach oben
    let r = -top / H, lift = 0; items.forEach((e, i) => { const rest = -top - e.offsetTop - e.offsetParent.offsetTop; if (rest < 0) return; const hold = Math.min(rest, Math.max(0, e.offsetHeight - H)), on = (rest - hold) / H; r = i + 1 + on; lift = hold * (i < P - 1 ? clamp(1 - on * 1.5) : 1); });
    if (lift !== lab.lift) lab.querySelector("canvas").style.transform = (lab.lift = lift) ? `translateY(${-lift}px)` : "";
    const q = clamp(r, 0, P), f = Math.floor(q), goal = f + smooth((q - f - .18) / .64); dev = calm ? Math.round(q) : dev + (goal - dev) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - dev) < .0004) dev = goal;
    wipe(devSheets, dev, P, devColor); const w = $("devword"), d = r < 0 ? -r * .6 : -dev; w.style.visibility = d > -.95 ? "visible" : "hidden"; w.style.setProperty("--d", calm ? 0 : d.toFixed(4)); if (calm && dev) w.style.visibility = "hidden";
    items.forEach((e, i) => { const d = i + 1 - r; e.style.setProperty("--o", clamp(1.75 - Math.abs(d) * 2.7).toFixed(3)); e.style.setProperty("--d", calm ? 0 : d.toFixed(4)); });
    gl?.dev?.(t, calm ? 5 : dt, dev, calm ? 1 : smooth((r + .72) / .66));
  }
  // Erst wird der Link lesbar, danach fliegt das passende Teil in den PC
  const phone = innerWidth < 760, from = phone ? .78 : .68, span = phone ? .2 : .28;
  const ps = gear.map(d => { const y = d.getBoundingClientRect().top / innerHeight, p = clamp((.96 - y) / .18); if (d.p !== p) d.style.setProperty("--p", (d.p = p).toFixed(3)); return clamp((from - y) / span); });
  gl?.pc?.(t, ps, calm ? 1 : dt);
  gl?.yard?.(t, dt);
  gaps?.(t, dt, vel);
  gl?.deck?.(t, dt);
  gl?.book?.(t, dt);
  gl?.aim?.(ms / 1000, dt, ...(extras?.play(real) ?? [false, 0, 0]));
  if (!calm || extras?.busy()) queue();
}
ready = true; queue();
if (calm) for (const e of ["scroll", "resize", "click"]) addEventListener(e, () => queue());
