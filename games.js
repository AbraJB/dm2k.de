// Games-Seite: Auswahl der Spiele und der gemeinsame Rahmen. Jedes Spiel liegt als eigene Datei im Ordner "spiele".
import { $, calm, make, clamp, lang, tr, say, spoken, num, music, wasPlaying, tone, noise, click } from "./basis.js?v=41";
import * as W from "./world.js?v=41";
import axt from "./spiele/axt.js?v=41";
import skill from "./spiele/skill.js?v=41";
import geo from "./spiele/geo.js?v=41";
import aim from "./spiele/aim.js?v=41";
const { T } = W, GAMES = [axt, skill, geo, aim], arcade = $("arcade"), field = $("field"), store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const best = Object.fromEntries(GAMES.map(g => [g.id, +store(g.id) || 0])), boss = g => CONFIG.rekorde?.[g.id] || 0;
if (wasPlaying) { music(true); addEventListener("pointerdown", () => { if (!$("music").classList.contains("on")) music(true); }, { once: true, capture: true }); }

// ---------- Auswahl ----------
const picks = GAMES.map(g => {
  const f = make("div", "", $("floor")); for (const [k, v] of Object.entries({ bg: g.farbe[0], glow: g.farbe[1] })) f.style.setProperty("--" + k, v);
  const a = make("a", "", $("picks"), "pick"); a.href = "#" + g.id; a.style.setProperty("--fg", g.farbe[2] || "var(--ink)");
  say(make("h2", "", a), g.titel); say(make("p", "", a), g.kurz); const r = make("p", "", a, "rec"); a.fresh = () => { r.textContent = best[g.id] ? `${tr("Dein Rekord")}: ${num(best[g.id])}` : boss(g) ? `${tr("Rekord von AbraJB")}: ${num(boss(g))}` : ""; }; spoken.push(a.fresh); a.fresh();
  return a;
});
const tall = () => innerWidth <= 760 || innerWidth <= innerHeight; let hot = -1;
const heat = i => { hot = i; arcade.style.setProperty("--cols", i < 0 || tall() ? "1fr 1fr 1fr 1fr" : picks.map((_, n) => n === i ? "1.35fr" : "1fr").join(" ")); };
picks.forEach((a, i) => { a.onpointerenter = e => { if (e.pointerType !== "touch") heat(i); }; a.onfocus = () => heat(i); a.onpointerleave = a.onblur = () => heat(-1); });

// ---------- Bühne ----------
let renderer, env, hub, ratio = Math.min(devicePixelRatio, 1.75), w = 1, h = 1;
try { renderer = new T.WebGLRenderer({ canvas: $("gl"), antialias: true, alpha: true, powerPreference: "high-performance" }); renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.05; env = W.environment(renderer); } catch (e) { console.warn("3D nicht verfügbar:", e); }
const lights = scene => { scene.environment = env; const l = new T.DirectionalLight("#ffffff", 1.4), a = new T.PointLight("#6df266", 40, 14), b = new T.PointLight("#8a55ff", 40, 14); l.position.set(2, 4, 6); a.position.set(-3, 1, 4); b.position.set(4, -1, 3); scene.add(l, a, b); };
if (renderer) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60); cam.position.z = 11; lights(scene);
  const heros = GAMES.map(g => { const o = g.held(W), r = new T.Group(); r.add(o.g); scene.add(r); return { ...o, r, big: 1, spin: 0 }; });
  hub = { scene, cam, update(t, dt) { heros.forEach((o, i) => {
    // Jedes Objekt steht über seiner Spalte und wächst, wenn man darauf zeigt
    const b = picks[i].getBoundingClientRect(), k = 6.31 / h, small = tall(), cx = small ? b.x + b.width * .8 : b.x + b.width * .52, cy = small ? b.y + b.height * .5 : b.y + b.height * .37, size = small ? Math.min(b.width * .42, b.height * 1.02) : Math.min(b.width * .98, b.height * .5);
    o.big += ((hot === i ? 1.12 : 1) - o.big) * (1 - Math.exp(-dt * 8)); o.spin += ((hot === i ? 1 : 0) - o.spin) * (1 - Math.exp(-dt * 5));
    o.r.position.set((cx - w / 2) * k, (h / 2 - cy) * k + Math.sin(t * .9 + i * 1.7) * .06, 0); o.r.scale.setScalar(size * k / o.size * o.big); o.update(t, dt, o.spin);
  }); } };
}

// ---------- Spiel ----------
let game = null, run = false, score = 0, ended = 0; const built = {}, last = {}, point = { x: 0, y: 0, px: 0, py: 0 };
const show = () => { $("score").textContent = num(score); };
const api = {
  T, W, tone, noise, tr, num, calm, clamp, make, say, spoken, lights, layer: $("layer"), photo: $("photo"),
  get renderer() { return renderer; }, get env() { return env; }, get w() { return w; }, get h() { return h; }, get ratio() { return ratio; }, get score() { return score; }, get lang() { return lang; },
  add(n) { score = Math.max(0, score + n); show(); },
  // Anzeige oben links und der Balken darüber
  time(text, part) { text = String(text); if ($("left").textContent !== text) $("left").textContent = text; $("bar").style.transform = `scaleX(${clamp(part)})`; },
  pop(text, x, y, cls = "") { const p = make("span", text, $("layer"), "pop " + cls); p.style.left = clamp(x, 70, w - 70) + "px"; p.style.top = clamp(y, 130, h - 60) + "px"; setTimeout(() => p.remove(), cls.includes("big") ? 1300 : 800); },
  // Punkt im Raum als Stelle auf dem Bildschirm
  screen(v, cam) { const q = v.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; },
  end(sub) { stop({ score, sub }); },
};
const cur = () => game && built[game.id];
const text = () => {
  if (!game) return; const l = last[game.id], b = boss(game);
  $("title").textContent = tr(game.titel); $("start").textContent = tr(l ? "Nochmal" : "Spiel starten");
  $("msg").textContent = l ? `${num(l.score)} ${tr("Punkte")}. ${b && l.score > b ? tr("Du hast AbraJB geschlagen!") : l.fresh ? tr("Neuer eigener Rekord!") : ""}` : tr(game.so);
  $("sub").textContent = [l ? l.sub?.() : tr(matchMedia("(pointer:coarse)").matches ? game.finger ?? game.tipp : game.tipp), best[game.id] ? `${tr("Dein Rekord")}: ${num(best[game.id])}.` : "", b ? `${tr("Rekord von AbraJB")}: ${num(b)}.` : ""].filter(Boolean).join(" ");
};
spoken.push(text);
say($("back").lastElementChild, () => tr(game ? "Alle Games" : "Hauptseite")); const back = () => { $("back").lastElementChild.textContent = tr(game ? "Alle Games" : "Hauptseite"); $("back").href = game ? "#" : "index.html"; $("back").ariaLabel = tr(game ? "Alle Games" : "Hauptseite"); };
function start() {
  if (!cur() || run) return; run = true; score = 0; $("top").hidden = false; show(); arcade.classList.add("run"); tone(330, 660, .12, .25, "triangle"); cur().begin(); field.focus({ preventScroll: true });
}
function stop(result) {
  if (!run) return; run = false; ended = performance.now(); arcade.classList.remove("run"); $("top").hidden = true; document.querySelectorAll(".pop").forEach(p => p.remove()); cur()?.stop?.(!!result); if (!result) return text();
  const fresh = result.score > best[game.id]; if (fresh) { best[game.id] = result.score; store(game.id, result.score); } last[game.id] = { ...result, fresh }; text(); picks.forEach(a => a.fresh()); $("start").focus({ preventScroll: true });
  if (result.score) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, .22, .25, "triangle"), i * 110));
}
// Direkt nach dem Ende kurz sperren, sonst startet hektisches Weitertippen sofort eine neue Runde
$("start").onclick = () => { if (performance.now() - ended > 600) start(); };
function open(id) {
  const next = GAMES.find(g => g.id === id) ?? null; if (next === game) return;
  const swap = () => {
    stop(); cur()?.leave?.(); game = next; arcade.className = game ? "ingame" : "hub"; if (game?.pfeil === false) arcade.classList.add("nocursor"); $("box").hidden = field.hidden = !game; heat(-1); back(); document.title = (game ? tr(game.titel) + " | " : "Games | ") + CONFIG.name;
    if (game) { const c = game.halle ?? game.farbe; arcade.style.setProperty("--bg", c[0]); arcade.style.setProperty("--glow", c[1]); if (renderer) { built[game.id] ??= game.bau(api); size(); cur().enter?.(); } text(); if (!renderer) { $("msg").textContent = tr("Dein Browser zeigt hier leider kein 3D."); $("start").hidden = true; } else $("start").focus({ preventScroll: true }); }
    frame(performance.now(), true);
  };
  click(); !calm && document.startViewTransition && ready ? document.startViewTransition(swap) : swap();
}
const route = () => open(location.hash.slice(1)); addEventListener("hashchange", route);

// ---------- Eingabe ----------
const aimAt = (px, py) => { point.px = clamp(px, 0, w); point.py = clamp(py, 0, h); point.x = point.px / w * 2 - 1; point.y = 1 - point.py / h * 2; };
const from = e => { const r = field.getBoundingClientRect(); aimAt(e.clientX - r.x, e.clientY - r.y); point.touch = e.pointerType === "touch"; point.id = e.pointerId; point.key = false; return point; };
field.addEventListener("pointerdown", e => { if (!run || e.button) return; e.preventDefault(); try { field.setPointerCapture(e.pointerId); } catch {} cur().down?.(from(e)); });
field.addEventListener("pointermove", e => { if (game) cur()?.move?.(from(e)); });
for (const n of ["pointerup", "pointercancel"]) field.addEventListener(n, e => { if (run) cur().up?.(from(e), n === "pointercancel"); });
field.addEventListener("wheel", e => { if (run) cur().wheel?.(e.deltaY); }, { passive: true });
field.addEventListener("contextmenu", e => e.preventDefault());
// Mit der Tastatur: Pfeile bewegen das Fadenkreuz, Leertaste drückt
const held = new Set();
addEventListener("keydown", e => {
  if (!game) return; if (e.key === "Escape") { if (run) stop(); else location.hash = ""; return; }
  if (!run || e.target.closest?.("button,a,input")) return;
  if (cur().key?.(e)) return e.preventDefault();
  if (/^Arrow/.test(e.key)) { held.add(e.key); e.preventDefault(); }
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) { point.key = true; point.touch = false; cur().down?.(point); } }
});
addEventListener("keyup", e => { held.delete(e.key); if (run && e.code === "Space" && point.key) cur().up?.(point); });
addEventListener("blur", () => held.clear());

// ---------- Ablauf ----------
function size() { w = arcade.clientWidth; h = arcade.clientHeight; $("back").classList.toggle("short", !!game && w <= 480); if (!renderer) return; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); hub.cam.aspect = w / h; hub.cam.updateProjectionMatrix(); cur()?.size?.(w, h); }
let prev = performance.now(), slow = 0, waiting = 0, ready = false;
function frame(ms, once) {
  const real = clamp((ms - prev) / 1000, .001, .25), t = ms / 1000; prev = ms;
  if (held.size && run) { const v = Math.min(w, h) * .9 * real; aimAt(point.px + ((held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0)) * v, point.py + ((held.has("ArrowDown") ? 1 : 0) - (held.has("ArrowUp") ? 1 : 0)) * v); cur().move?.(point); }
  if (renderer) {
    const o = game ? cur() : hub; o.update(calm && !run ? 2 : t, real, run);
    if (o.render) o.render(renderer); else renderer.render(o.scene, o.cam);
    // Zu langsam: lieber etwas gröber zeichnen als ruckeln
    slow = clamp(slow + (real > .028 ? 1 : -1), 0, 90); if (slow === 90 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; size(); }
  }
  if (!once) waiting = requestAnimationFrame(frame);
}
new ResizeObserver(size).observe(arcade); size(); await document.fonts.load("900 60px Anybody").catch(() => {});
route(); if (!game) { arcade.className = "hub"; back(); } ready = true; cancelAnimationFrame(waiting); waiting = requestAnimationFrame(frame);
if (location.hostname === "localhost") globalThis.GAMES_TEST = { api, built, start, stop, frame, point, get run() { return run; }, halt: () => cancelAnimationFrame(waiting) };
