// Der Geist: schwebt als kleiner 3D-Begleiter über die Seite, weicht den Texten aus und gibt Tipps zu den Geheimcodes.
// Ein- und ausschalten in config.js über "geist". Alle Sprüche stehen hier, links Deutsch, rechts Englisch.
import { T, mat, glow, mesh, puff, GREEN, VIOLET, BLACK, WHITE } from "./world.js?v=40";

const TEXT = {
  hallo: ["Buh! Tipp mich an, ich kenne die Geheimcodes dieser Seite.", "Boo! Tap me, I know the secret codes on this page."],
  codes: {
    ABRA: ["Psst, ein Code steckt im Namen vom Chef. Tipp die ersten vier Buchstaben auf deiner Tastatur.", "Psst, one code hides in the boss's name. Type the first four letters on your keyboard."],
    RAID: ["Was macht ein Raider in Rob Run? Vier Buchstaben, dann regnet es Geld.", "What does a raider do in Rob Run? Four letters and it rains money."],
    GG: ["Was schreibt man nach einer guten Runde in den Chat? Zwei Buchstaben reichen.", "What do you type in chat after a good match? Two letters will do."],
  },
  handy: ["Tipp ganz oben fünfmal schnell auf den grünen Namen unter der Tastatur. Da steckt was drin.", "At the very top, quickly tap the green name below the keyboard five times. Something is hidden there."],
  mehr: ["Tipp noch mal fünfmal auf den grünen Namen ganz oben. Da kommt noch was.", "Tap the green name at the very top five times again. There is more to come."],
  alle: ["Du hast alle Geheimcodes gefunden. Willkommen im Spukclub!", "You found every secret code. Welcome to the haunted club!"],
  gefunden: ["{x} gefunden! Noch {n}.", "Found {x}! {n} to go."],
  zufrueh: ["Huch, da bin ich wieder.", "Whoops, back again."],
  wirbel: ["Hui, mir ist ganz schwindelig!", "Whoa, I'm so dizzy!"],
  flug: ["Huiii! Noch mal!", "Wheee! Again!"],
  wach: ["Ich hab nicht geschlafen. Ich hab gespukt.", "I wasn't sleeping. I was haunting."],
  weg: ["Versteck dich", "Go hide"], name: ["Geist antippen", "Tap the ghost"], holen: ["Geist zurückholen", "Bring the ghost back"],
  // Sprüche zu dem, was gerade zu sehen ist: Spiele nach "bild" aus config.js, Abschnitte nach ihrer id
  orte: {
    start: ["Drück mal ein paar Tasten, die 3D-Tastatur macht mit.", "Press a few keys, the 3D keyboard plays along."],
    gewehr: ["Durch Wände schießen? Ich schweb lieber durch.", "Shooting through walls? I just float through."],
    ziel: ["Rauch von Brimstone ist super. Da sieht mich keiner.", "Brimstone smokes are great. Nobody sees me in there."],
    kristall: ["Support heißt: immer jemand an deiner Seite. So wie ich.", "Support means someone is always by your side. Like me."],
    generator: ["Hörst du das Summen? Dann lieber ducken, hier fliegen Äxte.", "Hear that humming? Better duck, axes fly around here."],
    globus: ["No Move ist leicht. Ich hab ja nicht mal Füße.", "No Move is easy. I don't even have feet."],
    basis: ["Schöne Basis. Mich hält sie aber nicht auf.", "Nice base. It won't stop me, though."],
    tresor: ["700 Jahre Knast? Für mich ein verlängertes Wochenende.", "700 years in jail? That's a long weekend for me."],
    developing: ["Das hier ist selbst programmiert. Ich hab nur zugeschaut.", "This was all coded in-house. I just watched."],
    setup: ["Tipp mal auf den PC. Da drin ist es schön warm.", "Tap the PC. It's nice and warm in there."],
    flug: ["Ich kenn den Weg, ich wohn hier drin.", "I know the way, I live in here."],
    finale: ["Fass die Buchstaben ruhig mal an. Die halten das aus.", "Go ahead, touch the letters. They can take it."],
    anime: ["Tipp auf ein Cover, dann zeigt dir das Heft den Anime.", "Tap a cover and the book shows you that anime."],
    gaestebuch: ["Schreib was Nettes rein. Ich kann nur Buh.", "Write something nice. All I can write is boo."],
    unten: ["Schon ganz unten? Dann spiel doch eine Runde mit.", "All the way down already? Then join in for a round."],
  },
};

// ---------- Figur ----------
function figure() {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const R = 40, S = 56, geo = new T.BufferGeometry(), pos = new Float32Array((R + 1) * S * 3), idx = [];
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) { const a = r * S + s, b = r * S + (s + 1) % S, c = a + S, d = b + S; idx.push(a, b, c, b, d, c); }
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const skin = mat(WHITE, { roughness: .42, clearcoat: .55, emissive: "#8f7bd6", emissiveIntensity: .22 });
  const cloth = mesh(geo, skin, 0, 0, 0, body), inside = mesh(geo, new T.MeshBasicMaterial({ color: "#35149a", side: T.BackSide }), 0, 0, 0, body); cloth.frustumCulled = inside.frustumCulled = false;
  // Tuch: oben eine Kuppel, unten ein welliger Saum, der der Bewegung nachhängt
  const shape = (t, dx, dy) => {
    let i = 0;
    for (let r = 0; r <= R; r++) {
      const v = r / R, dome = Math.min(1, v / .42), low = Math.max(0, (v - .42) / .58), a = dome * Math.PI / 2, rad = v < .42 ? Math.sin(a) : 1 + .06 * low - .1 * Math.sin(low * Math.PI), y = v < .42 ? .35 + Math.cos(a) * .95 : .35 - low * 1.45, w = low * low;
      for (let s = 0; s < S; s++) {
        const q = s / S * 6.2832, wave = Math.sin(q * 6 + t * 2.6), rr = Math.max(.0001, rad * (1 + w * .085 * Math.sin(q * 6 + t * 2.6 + 1.2)));
        pos[i++] = Math.cos(q) * rr - dx * w * .75 + Math.sin(t * 1.9 + low * 2) * w * .07; pos[i++] = y + w * (wave * .13 + dy * .45); pos[i++] = Math.sin(q) * rr * .94;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  // Gesicht
  const face = new T.Group(); body.add(face); const dark = mat("#120a22", { roughness: .12 }), shine = new T.MeshBasicMaterial({ color: "#ffffff" });
  const eye = x => { const e = new T.Group(); e.position.set(x, .38, .865); e.rotation.y = x * .95; face.add(e); const ball = new T.Group(); e.add(ball);
    const m = mesh(new T.SphereGeometry(1, 28, 20), dark, 0, 0, 0, ball); m.scale.set(.165, .235, .085); mesh(new T.SphereGeometry(.058, 14, 10), shine, -.05, .09, .075, ball); mesh(new T.SphereGeometry(.028, 10, 8), shine, .06, -.07, .08, ball);
    const arc = mesh(new T.TorusGeometry(.15, .038, 10, 24, Math.PI), dark, 0, -.05, .05, e); return { e, ball, arc }; };
  const eyes = [eye(-.36), eye(.36)];
  const mouth = mesh(new T.SphereGeometry(1, 24, 16), dark, 0, .02, .965, face), smile = mesh(new T.TorusGeometry(.115, .03, 10, 24, Math.PI), dark, 0, .06, .98, face); smile.rotation.z = Math.PI;
  const blush = new T.MeshStandardMaterial({ color: "#c79bff", transparent: true, opacity: .75, roughness: .8 }); for (const x of [-1, 1]) { const b = mesh(new T.SphereGeometry(1, 18, 12), blush, x * .6, .12, .765, face); b.scale.set(.12, .07, .03); b.rotation.y = x * .68; }
  // Ärmchen
  const arms = [-1, 1].map(x => { const a = new T.Group(); a.position.set(x * .93, -.12, .24); body.add(a); const m = mesh(new T.SphereGeometry(1, 24, 18), skin, x * .2, 0, 0, a); m.scale.set(.32, .155, .17); return a; });
  // Headset
  const set = new T.Group(), black = mat("#1b1230"); body.add(set); mesh(new T.TorusGeometry(1.1, .075, 14, 60, Math.PI), black, 0, .36, 0, set);
  const light = glow(GREEN, 1.5); for (const x of [-1, 1]) { mesh(new T.CylinderGeometry(.31, .31, .2, 36).rotateZ(1.5708), black, x * 1.07, .33, 0, set); mesh(new T.TorusGeometry(.2, .036, 12, 40).rotateY(1.5708), light, x * 1.175, .33, 0, set); mesh(new T.TorusGeometry(.27, .07, 12, 36).rotateY(1.5708), mat(VIOLET), x * .98, .33, 0, set); }
  const curve = new T.QuadraticBezierCurve3(new T.Vector3(-1.1, .12, .1), new T.Vector3(-1.02, -.34, .72), new T.Vector3(-.42, -.24, 1.12)); mesh(new T.TubeGeometry(curve, 24, .03, 8), black, 0, 0, 0, set); const mic = mesh(new T.SphereGeometry(.085, 18, 14), light, -.4, -.24, 1.12, set); mic.scale.set(1.25, .85, .85);
  const halo = puff("#8a55ff", .5, g); halo.scale.setScalar(4.6); halo.position.z = -1.6;
  let blink = 2, open = 1, mouthOpen = 0, wave = 0, up = 0;
  // mood: "ruhig", "froh", "staunt", "schlaeft", "schwindel"
  return { g, body, light, update(t, dt, { mood, look, dx, dy, waving, talk }) {
    shape(t, dx, dy); const ease = 1 - Math.exp(-dt * 14), shut = mood === "froh" || mood === "schlaeft";
    blink -= dt; if (blink < -.14) blink = 2 + Math.random() * 3.5; open += ((blink < 0 ? .08 : mood === "staunt" ? 1.22 : 1) - open) * (1 - Math.exp(-dt * 30));
    eyes.forEach(({ e, ball, arc }, i) => { ball.visible = !shut; arc.visible = shut; arc.rotation.z = mood === "schlaeft" ? Math.PI : 0; arc.position.y = mood === "schlaeft" ? .04 : -.05; ball.scale.set(mood === "staunt" ? 1.12 : 1, open, 1); ball.rotation.z = mood === "schwindel" ? t * (i ? 9 : -9) : 0; e.position.x = (i ? .36 : -.36) + look.x * .07; e.position.y = .38 - look.y * .06; });
    const want = mood === "staunt" ? 1 : talk ? .35 + .35 * Math.abs(Math.sin(t * 11)) : mood === "schlaeft" ? .3 + .15 * Math.sin(t * 1.7) : 0; mouthOpen += (want - mouthOpen) * ease;
    mouth.visible = mouthOpen > .06; smile.visible = !mouth.visible; mouth.scale.set(.06 + mouthOpen * .06, .02 + mouthOpen * .13, .05); mouth.position.x = smile.position.x = look.x * .05;
    up += ((mood === "staunt" ? 1 : mood === "froh" ? .75 : 0) - up) * ease; wave += ((waving ? 1 : 0) - wave) * ease;
    arms[0].rotation.z = .45 - up * 1.35 - dy * .5 + Math.sin(t * 1.8) * .1; arms[1].rotation.z = -.45 + up * 1.35 + dy * .5 - Math.sin(t * 1.8 + 1) * .1 + wave * (1.15 + Math.sin(t * 13) * .42);
    light.emissiveIntensity = 1.35 + Math.sin(t * 3) * .35;
  } };
}

// ---------- Verhalten ----------
export default ({ $, make, clamp, calm, tone, spoken, language, environment }) => {
  const say = p => p[language() === "de" ? 0 : 1], keep = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } };
  const root = make("div", "", document.body); root.id = "ghost"; const canvas = make("canvas", "", root); canvas.setAttribute("aria-hidden", "true"); const grip = make("button", "", root), zz = make("div", "", root, "zzz"); zz.setAttribute("aria-hidden", "true"); for (const s of "zzz") make("i", s, zz);
  const bubble = make("div", "", document.body); bubble.id = "ghostsays"; const line = make("p", "", bubble); line.setAttribute("role", "status"); const away = make("button", "", bubble);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 30); renderer.toneMapping = T.NeutralToneMapping; cam.position.z = 9.4; scene.environment = environment(renderer); scene.environmentIntensity = .8;
  const sun = new T.DirectionalLight("#ffffff", 1.3), a = new T.PointLight(GREEN, 16, 12), b = new T.PointLight("#8a55ff", 26, 12); sun.position.set(1, 4, 6); a.position.set(-3, -1, 2.4); b.position.set(3, 0, 1.6); scene.add(sun, a, b);
  const me = figure(); scene.add(me.g);

  let size = 0, W = 0, H = 0, x = 0, y = 0, vx = 0, vy = 0, home = { x: 0, y: 0 }, pinned = null, hidden = keep("geist") === "weg", here = false, drag = null, mouse = null, prev = 0, lastY = scrollY, speed = 0, still = 0, look = { x: 0, y: 0 };
  let mood = "ruhig", moodTill = 0, waveTill = 0, talkTill = 0, spin = 0, pop = 0, seen = performance.now(), asleep = false, taps = 0, tapAt = 0, turn = 0, tip = 0, shown = null, gone, now = 0, checked = 0, tilt = 0;
  const feel = (m, s) => { mood = m; moodTill = now + s; };
  const fit = () => { const small = innerWidth < 760; size = small ? 112 : 176; W = document.documentElement.clientWidth; H = innerHeight; root.style.setProperty("--s", size + "px"); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(size, size, false); checked = 0; };

  // ---------- Platz suchen ----------
  // Prüft Stellen am linken und rechten Rand und nimmt die, an der am wenigsten Text und Knöpfe liegen
  const WATCH = "a,button,h3,p,dt,dd,li,input,strong,#dots,footer h2,section h2,.cards canvas,.frei,dialog[open]";
  function place() {
    const r = size * .36, rects = [];
    for (const e of document.querySelectorAll(WATCH)) {
      if (root.contains(e) || bubble.contains(e)) continue; const q = e.getBoundingClientRect(); if (q.bottom < 0 || q.top > H || q.right < 0 || q.left > W || !q.width || q.width * q.height > W * H * .6) continue;
      if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; rects.push([q, /^(A|BUTTON|INPUT)$/.test(e.tagName) ? 2.5 : 1]);
    }
    let best = null, low = Infinity; const top = innerWidth < 1200 ? 150 : 120;
    for (const px of [W - r - 18, r + 18, W - r - 18 - W * .13, r + 18 + W * .13]) for (let k = 0; k <= 9; k++) {
      const py = top + r + (H - top - 2 * r - 70) * k / 9; let cost = Math.hypot(px - home.x, py - home.y) / 9000 + Math.abs(k - 4) * .006 + (px < W / 2 ? .05 : 0) + (Math.min(px, W - px) > r + 20 ? .15 : 0);
      for (const [q, n] of rects) { const w = Math.min(px + r, q.right) - Math.max(px - r, q.left), h = Math.min(py + r, q.bottom) - Math.max(py - r, q.top); if (w > 0 && h > 0) cost += n * (.25 + w * h / (4 * r * r)); }
      if (cost < low) { low = cost; best = { x: px, y: py }; }
    }
    home = best;
  }

  // ---------- Sprechblase ----------
  const print = () => { if (shown) line.textContent = shown(); away.textContent = say(TEXT.weg); grip.ariaLabel = say(hidden ? TEXT.holen : TEXT.name); };
  spoken.push(print);
  function speak(text, extra = s => s) { shown = () => extra(say(text)); print(); bubble.classList.add("on"); talkTill = now + Math.min(2.2, line.textContent.length * .035); clearTimeout(gone); gone = setTimeout(quiet, 3200 + line.textContent.length * 65); follow(); }
  function quiet() { if (bubble.matches(":focus-within")) grip.focus({ preventScroll: true }); bubble.classList.remove("on"); clearTimeout(gone); }
  function follow() {
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight, right = x > W / 2, r = size * .4; let bx = right ? x - r - bw : x + r, by = y - bh * .5 - size * .16;
    if (bx < 12 || bx + bw > W - 12) { bx = clamp(right ? x - bw + r * .8 : x - r * .8, 12, W - bw - 12); by = y - r - bh - 4; if (by < 60) by = y + r + 4; }
    bubble.classList.toggle("left", !right); bubble.style.transform = `translate(${bx.toFixed(1)}px,${clamp(by, 60, H - bh - 10).toFixed(1)}px)`;
  }

  // ---------- Tipps ----------
  const touch = matchMedia("(pointer: coarse)").matches, found = () => { let s = ""; try { s = localStorage.getItem("codes") || ""; } catch {} return s.split(","); };
  function hint() { const left = Object.keys(TEXT.codes).filter(c => !found().includes(c)); return !left.length ? TEXT.alle : touch ? left.length < 3 ? TEXT.mehr : TEXT.handy : TEXT.codes[left[tip++ % left.length]]; }
  function spot() {
    const at = [...document.querySelectorAll("#stage,#developing,#setup,#flug,#anime,#gaestebuch,#finale,footer")].find(e => { const q = e.getBoundingClientRect(); return q.top <= H * .5 && q.bottom > H * .5; }); if (!at) return null;
    if (at.id === "stage") { const i = [...$("dots").children].findIndex(d => d.ariaCurrent === "true"); return i > 0 ? TEXT.orte[CONFIG.spiele[i - 1].bild] : touch ? null : TEXT.orte.start; }
    return TEXT.orte[at.id || "unten"];
  }
  function poke() {
    if (hidden) { hidden = false; keep("geist", "da"); pinned = null; place(); feel("froh", 2); speak(TEXT.zufrueh); tone(300, 760, .22, .2, "sine"); return; }
    const t = performance.now(); taps = t - tapAt < 900 ? taps + 1 : 1; tapAt = t;
    if (asleep) { wake(); feel("staunt", .9); pop = 1; speak(TEXT.wach); tone(300, 900, .16, .25, "sine"); return; }
    if (taps === 5) { taps = 0; feel("schwindel", 2.6); spin += 25; speak(TEXT.wirbel); tone(900, 200, .7, .2, "sine"); return; }
    spin += 6.2832; pop = 1; feel(turn % 2 ? "staunt" : "froh", 1.1); tone(turn % 2 ? 380 : 460, turn % 2 ? 820 : 640, .2, .22, "sine");
    if (taps > 1) return; speak((turn++ % 2 && spot()) || hint());
  }
  function hide() { hidden = true; pinned = null; keep("geist", "weg"); quiet(); print(); }
  function wake() { asleep = false; seen = performance.now(); root.classList.remove("sleeps"); }
  away.onclick = () => { grip.focus({ preventScroll: true }); hide(); if (calm) { settle(); draw(); } };
  addEventListener("keydown", e => { if (e.key === "Escape") quiet(); });
  // extras.js meldet jeden gefundenen Code
  addEventListener("geheimcode", e => { if (!here || hidden) return; wake(); feel("froh", 3); if (!calm) { spin += 12.5664; pop = 1; } const { code, rest } = e.detail; setTimeout(() => { if (!hidden) speak(rest ? TEXT.gefunden : TEXT.alle, s => s.replace("{x}", code).replace("{n}", rest)); }, 600); });

  // ---------- Antippen, ziehen, werfen ----------
  grip.addEventListener("pointerdown", e => { if (e.button) return; drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: x - e.clientX, oy: y - e.clientY, on: false }; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener("pointermove", e => { if (!drag || calm) return; if (!drag.on && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) { drag.on = true; hidden = false; keep("geist", "da"); print(); wake(); quiet(); root.classList.add("held"); } drag.x = e.clientX; drag.y = e.clientY; });
  let skip = false;
  const drop = e => {
    if (!drag) return; const d = drag; drag = null; root.classList.remove("held"); if (!d.on) return; skip = e.type === "pointerup"; setTimeout(() => { skip = false; });
    if (e.type === "pointerup" && (e.clientX < 26 || e.clientX > W - 26)) return hide(); const fast = Math.hypot(vx, vy) > 1100; pinned = { x: clamp(x + vx * .16, size * .4, W - size * .4), y: clamp(y + vy * .16, size * .5, H - size * .45), at: scrollY }; if (fast) { feel("froh", 1.6); spin += 12.5664; speak(TEXT.flug); tone(320, 1100, .4, .2, "sine"); }
  };
  grip.addEventListener("pointerup", drop); grip.addEventListener("pointercancel", drop);
  grip.addEventListener("click", () => { if (skip) return; poke(); if (calm) { settle(); draw(); } });
  addEventListener("pointermove", e => { if (e.pointerType !== "touch") mouse = { x: e.clientX, y: e.clientY }; if (asleep) { if (Math.hypot(e.clientX - x, e.clientY - y) < size) wake(); } else seen = performance.now(); }, { passive: true });
  for (const n of ["keydown", "pointerdown", "scroll"]) addEventListener(n, wake, { passive: true });

  // ---------- Bewegung ----------
  const target = () => hidden ? { x: home.x < W / 2 ? -size * .1 : W + size * .1, y: home.y } : pinned ?? home;
  function draw(t = 1.2, dt = .016) {
    const busy = now < moodTill, m = asleep ? "schlaeft" : busy ? mood : drag?.on || Math.abs(speed) > 3.2 ? "staunt" : "ruhig";
    const to = asleep ? { x: 0, y: .4 } : mouse && !calm ? { x: clamp((mouse.x - x) / 420, -1, 1), y: clamp((mouse.y - y) / 420, -1, 1) } : { x: x > W / 2 ? -.4 : .4, y: 0 }, k = 1 - Math.exp(-dt * 7); look.x += (to.x - look.x) * k; look.y += (to.y - look.y) * k;
    const side = hidden ? (home.x < W / 2 ? 1 : -1) : 0; tilt += (clamp(-vx / 1500, -.45, .45) - side * .42 - tilt) * k;
    pop *= Math.exp(-dt * 6); spin *= Math.exp(-dt * 4.2); if (calm) pop = spin = 0;
    me.g.scale.set(1 - pop * .16 * Math.cos(pop * 9), 1 + pop * .2 * Math.cos(pop * 9), 1); me.body.rotation.set(look.y * .28 + (asleep ? .16 : 0), look.x * .55 - spin, tilt); me.body.position.y = .1;
    me.update(t, dt, { mood: m, look, dx: clamp(vx / 900, -1, 1), dy: clamp(-vy / 900, -1, 1), waving: now < waveTill, talk: now < talkTill });
    renderer.render(scene, cam); root.style.transform = `translate3d(${(x - size / 2).toFixed(2)}px,${(y - size / 2).toFixed(2)}px,0)`; if (bubble.classList.contains("on")) follow();
  }
  const settle = () => { place(); const g = target(); x = g.x; y = g.y; vx = vy = 0; };
  function tick(ms) {
    requestAnimationFrame(tick); const dt = clamp((ms - prev) / 1000, .001, .05); prev = ms; now = ms / 1000; if (document.querySelector("dialog[open]")) return;
    const dy = scrollY - lastY; lastY = scrollY; speed += (dy / dt / H - speed) * .15; still = Math.abs(dy) > 1 ? 0 : still + dt;
    if (pinned && Math.abs(scrollY - pinned.at) > H * .6) pinned = null;
    if (still > .25 && now - checked > .9) { checked = now; if (!pinned && !hidden && !drag) place(); }
    if (!asleep && !hidden && !drag && ms - seen > 40000) { asleep = true; quiet(); root.classList.add("sleeps"); }
    const g = target(), bob = hidden ? 3 : asleep ? 5 : 9; let gx = g.x + Math.sin(now * .8) * bob * .7, gy = g.y + Math.sin(now * 1.5) * bob, stiff = 16, damp = 6.4;
    if (drag?.on) { gx = drag.x + drag.ox; gy = drag.y + drag.oy; stiff = 260; damp = 26; }
    else y -= clamp(dy, -60, 60) * .22; // beim Scrollen zieht es ihn kurz mit
    vx += ((gx - x) * stiff - vx * damp) * dt; vy += ((gy - y) * stiff - vy * damp) * dt; x += vx * dt; y += vy * dt;
    draw(now, dt);
  }
  fit(); addEventListener("resize", () => { fit(); if (pinned) pinned = null; if (here) { place(); if (calm) { settle(); draw(); } } });
  print();
  return () => { if (here) return; here = true; prev = performance.now(); now = prev / 1000; place(); root.classList.add("on");
    if (calm) { settle(); draw(); let wait; addEventListener("scroll", () => { clearTimeout(wait); wait = setTimeout(() => { settle(); draw(); }, 160); }, { passive: true }); spoken.push(draw); return; }
    const g = target(); x = g.x < W / 2 ? -size : W + size; y = H * .2; wake(); requestAnimationFrame(tick);
    if (!keep("geistda")) { keep("geistda", "1"); if (!hidden) setTimeout(() => { if (!hidden && !shown) { waveTill = now + 2.6; feel("froh", 1.4); speak(TEXT.hallo); } }, 1500); }
  };
};
