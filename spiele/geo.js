// Mini-GeoGuessr: fünf Runden, abwechselnd Aufnahmen aus dem All und Umrisse von Ländern. Der Pin kommt auf einen 3D-Globus.
// Kartendaten: Natural Earth (gemeinfrei), Aufnahmen: NASA (gemeinfrei)
import { splitter } from "./teile.js?v=31";
const RUNDEN = 5, ZEIT = 40, R = 2, rad = a => a * Math.PI / 180, deg = a => a * 180 / Math.PI;
// Datei in "orte", Breite, Länge, Name deutsch und englisch
const ORTE = [
  ["nil", 27.2, 31.2, "Nil bei Nacht, Ägypten", "The Nile at night, Egypt"],
  ["venedig", 45.437, 12.335, "Venedig, Italien", "Venice, Italy"],
  ["dubai", 25.17, 55.15, "Dubai, Vereinigte Arabische Emirate", "Dubai, United Arab Emirates"],
  ["richat", 21.124, -11.401, "Richat-Struktur, Mauretanien", "Richat Structure, Mauritania"],
  ["newyork", 40.71, -73.98, "New York bei Nacht, USA", "New York at night, USA"],
  ["fuji", 35.361, 138.728, "Fuji, Japan", "Mount Fuji, Japan"],
  ["tokio", 35.68, 139.76, "Tokio bei Nacht, Japan", "Tokyo at night, Japan"],
  ["sanfrancisco", 37.77, -122.35, "Bucht von San Francisco, USA", "San Francisco Bay, USA"],
  ["rio", -23.0, -43.36, "Rio de Janeiro, Brasilien", "Rio de Janeiro, Brazil"],
  ["kapstadt", -34.1, 18.55, "Kapstadt, Südafrika", "Cape Town, South Africa"],
  ["sinai", 28.6, 33.8, "Sinai, Ägypten", "Sinai, Egypt"],
  ["neapel", 40.82, 14.43, "Vesuv und Neapel, Italien", "Vesuvius and Naples, Italy"],
  ["kilimandscharo", -3.067, 37.356, "Kilimandscharo, Tansania", "Kilimanjaro, Tanzania"],
  ["gibraltar", 35.97, -5.5, "Straße von Gibraltar", "Strait of Gibraltar"],
  ["ganges", 21.85, 89.3, "Gangesdelta, Bangladesch", "Ganges Delta, Bangladesh"],
  ["istanbul", 41.03, 28.99, "Istanbul, Türkei", "Istanbul, Turkey"],
  ["bahamas", 24.0, -76.6, "Bahamas", "The Bahamas"],
  ["betsiboka", -15.95, 46.4, "Betsiboka, Madagaskar", "Betsiboka River, Madagascar"],
  ["lissabon", 38.7, -9.15, "Lissabon, Portugal", "Lisbon, Portugal"],
  ["galapagos", -0.43, -91.11, "Isabela, Galápagos-Inseln, Ecuador", "Isabela, Galápagos Islands, Ecuador"],
  ["manicouagan", 51.38, -68.7, "Manicouagan-Krater, Kanada", "Manicouagan crater, Canada"],
  ["baikal", 53.5, 108.1, "Baikalsee, Russland", "Lake Baikal, Russia"],
  ["namib", -25.0, 15.6, "Namib-Wüste, Namibia", "Namib Desert, Namibia"],
  ["london", 51.5, -0.05, "London, Großbritannien", "London, United Kingdom"],
  ["okavango", -19.4, 22.8, "Okavangodelta, Botswana", "Okavango Delta, Botswana"],
  ["florida", 24.68, -81.4, "Florida Keys, USA", "Florida Keys, USA"],
  ["everest", 27.988, 86.925, "Mount Everest, Nepal und China", "Mount Everest, Nepal and China"]
];
// Länder, deren Umriss man erkennen kann
const UMRISSE = "IT FR ES PT GB IE NO SE FI IS GR TR PL RO UA HR CH AT CZ DE JP KR IN LK VN TH PH ID AU NZ EG MA LY ZA MG KE SO MX CU BR AR CL PE CO SA MN NP".split(" ");
const mischen = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const weit = (a, b, c, d) => 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2)));
const drin = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [p, q] = ring[j]; if ((b > y) !== (q > y) && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };
const flaeche = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s) / 2; };
export default {
  id: "geo", titel: "Mini-GeoGuessr", kurz: "Ort oder Umriss erkennen und den Pin auf den Globus setzen.", so: "Erkenne den Ort oder das Land und setz deinen Pin. Je näher, desto mehr Punkte.", tipp: "5 Runden, bis zu 5.000 Punkte pro Runde. Ziehen dreht den Globus, das Mausrad zoomt.", finger: "5 Runden, bis zu 5.000 Punkte pro Runde. Ziehen dreht den Globus, zwei Finger zoomen.", farbe: ["#3b169f", "#7d48ff"],
  held(W) { const g = new W.T.Group(), o = W.globe(true); g.add(o.g); return { g, size: 5.3, update(t, dt, hot) { o.update(t, 0); g.rotation.x = .1 + hot * .15; } }; },
  bau(api) {
    const { T, W, tone, noise, tr, num, clamp, make, say } = api, V = T.Vector3, up = new V(0, 1, 0), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60), paper = new T.Scene(), pcam = new T.PerspectiveCamera(32, 1, .1, 60); api.lights(scene); api.lights(paper); pcam.position.z = 11;
    const at = (lat, lon, r = R) => new V(Math.cos(rad(lat)) * Math.sin(rad(lon)) * r, Math.sin(rad(lat)) * r, Math.cos(rad(lat)) * Math.cos(rad(lon)) * r), back = v => { v = v.clone().normalize(); return [deg(Math.asin(clamp(v.y, -1, 1))), deg(Math.atan2(v.x, v.z))]; };
    // ---------- Globus ----------
    const ball = new T.Group(); scene.add(ball); const seaMat = W.mat("#24107a", { roughness: .55, clearcoat: .3 }), sea = W.mesh(new T.SphereGeometry(R, 96, 64).rotateY(-Math.PI / 2), seaMat, 0, 0, 0, ball);
    { const p = []; for (let i = 0; i < 420; i++) { const a = W.rnd(i) * 6.283, y = W.rnd(i + 9) * 2 - 1, q = Math.sqrt(1 - y * y) * 30; p.push(Math.cos(a) * q, y * 30, -Math.abs(Math.sin(a) * q) - 6); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); scene.add(new T.Points(g, new T.PointsMaterial({ color: "#d9c8ff", size: .09, transparent: true, opacity: .8 }))); }
    let land = null, laden = null;
    const load = () => laden ??= fetch(new URL("./welt.json?v=31", import.meta.url)).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => {
      land = {}; for (const [k, [de, en, polys]] of Object.entries(d)) land[k] = { name: [de, en], polys: polys.map(rings => rings.map(f => { let x = f[0], y = f[1]; const o = [[x / 50, y / 50]]; for (let i = 2; i < f.length; i += 2) { x += f[i]; y += f[i + 1]; o.push([x / 50, y / 50]); } return o; })) };
      const H = Math.min(2048, api.renderer.capabilities.maxTextureSize / 2), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = H * 2; c.height = H; x.fillStyle = "#24107a"; x.fillRect(0, 0, H * 2, H); const S = H / 180, X = a => (a + 180) * S, Y = a => (90 - a) * S;
      x.strokeStyle = "#3a1fa6"; x.lineWidth = H / 1000; x.beginPath(); for (let a = -165; a < 180; a += 15) { x.moveTo(X(a), 0); x.lineTo(X(a), H); } for (let a = -75; a < 90; a += 15) { x.moveTo(0, Y(a)); x.lineTo(H * 2, Y(a)); } x.stroke();
      const greens = ["#4fd64c", "#3dbd43", "#61e05b", "#2fa83b", "#46c94a"], line = [];
      Object.entries(land).forEach(([k, l]) => { x.fillStyle = k === "AQ" ? "#cfc2f2" : greens[(k.charCodeAt(0) * 3 + k.charCodeAt(1)) % 5]; for (const rings of l.polys) { x.beginPath(); for (const r of rings) { r.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.closePath(); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (Math.abs(p[0]) > 179.9 && Math.abs(q[0]) > 179.9 || p[1] < -89 || q[1] < -89) return; const m = Math.ceil(Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) / 2.5); for (let j = 0; j < m; j++) for (const u of [j / m, (j + 1) / m]) { const v = at(p[1] + (q[1] - p[1]) * u, p[0] + (q[0] - p[0]) * u, R + .003); line.push(v.x, v.y, v.z); } }); } x.fill("evenodd"); } });
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; seaMat.map = tex; seaMat.color.set("#ffffff"); seaMat.needsUpdate = true; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(line, 3)); ball.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: "#0c3a1c", transparent: true, opacity: .75 })));
    });
    const shape = new T.LatheGeometry([[0, 0], [.03, .1], [.13, .32], [.17, .44], [.15, .56], [.08, .64], [0, .66]].map(p => new T.Vector2(...p)), 32), pin = (color, dot) => { const q = new T.Group(), m = new T.Group(), lean = new T.Group(); q.add(lean); lean.add(m); W.mesh(shape, W.mat(color, { roughness: .15, emissive: color, emissiveIntensity: .25 }), 0, 0, 0, m); for (const z of [.13, -.13]) W.mesh(new T.SphereGeometry(.07, 20, 16), W.mat(dot), 0, .46, z, m); const ring = W.mesh(new T.TorusGeometry(.2, .02, 8, 40).rotateX(1.571), new T.MeshBasicMaterial({ color, transparent: true }), 0, .02, 0, q); q.visible = false; ball.add(q); return { q, m, lean, ring, n: new V(), age: 9 }; };
    const mine = pin("#f3effc", "#6a35ea"), goal = pin("#6df266", "#08060d"), bow = W.mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: "#f3effc" }), 0, 0, 0, ball), bits = splitter(api, scene, 90, .07);
    const set = (p, lat, lon) => { const v = at(lat, lon); p.q.position.copy(v); p.n.copy(v).normalize(); p.ring.quaternion.setFromUnitVectors(up, p.n); p.q.visible = true; p.age = 0; };
    const tip = new V(), dirn = new V(), turn = new T.Quaternion();
    // Das Feld links ist im 3D-Bild ausgestanzt, dort scheint die Aufnahme durch. So bleibt die Kante schräg, auch wenn der Globus groß ist.
    const stamp = new T.Scene(), flat = new T.OrthographicCamera(0, 1, 1, 0, -1, 1), hole = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.ZeroFactor, depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide })); hole.frustumCulled = false; stamp.add(hole);
    // ---------- Umriss ----------
    const sheet = new T.Group(); paper.add(sheet); const inkA = W.mat("#6df266", { roughness: .3 }), inkB = W.mat("#2b8a35");
    const outline = k => {
      const l = land[k], big = l.polys.reduce((a, b) => flaeche(b[0]) > flaeche(a[0]) ? b : a), mid = r => { let a = 0, b = 0; r.forEach(p => { a += p[0]; b += p[1]; }); return [a / r.length, b / r.length]; }, [mx, my] = mid(big[0]), f = Math.cos(rad(my)), A = flaeche(big[0]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      const near = l.polys.filter(p => { const [a, b] = mid(p[0]); return Math.hypot((a - mx) * f, b - my) < (k === "ID" ? 40 : 16) && flaeche(p[0]) > A * .0015; }), conv = r => r.map(([a, b]) => new T.Vector2((a - mx) * f, b - my));
      near.forEach(p => conv(p[0]).forEach(v => { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); })); const s = 4 / Math.max(x1 - x0, y1 - y0), fit = v => v.set((v.x - (x0 + x1) / 2) * s, (v.y - (y0 + y1) / 2) * s);
      sheet.children.slice().forEach(o => { o.geometry.dispose(); sheet.remove(o); }); for (const p of near) { const q = new T.Shape(conv(p[0]).map(fit)); q.holes = p.slice(1).map(h => new T.Path(conv(h).map(fit))); const g = new T.ExtrudeGeometry(q, { depth: .28, bevelEnabled: false }); g.translate(0, 0, -.14); sheet.add(new T.Mesh(g, [inkA, inkB])); } sheet.userData = { w: (x1 - x0) * s, h: (y1 - y0) * s };
    };
    // ---------- Oberfläche ----------
    const ui = make("div", "", api.layer); ui.id = "geo"; ui.hidden = true; const tell = make("p", "", ui), go = make("button", "", ui); tell.id = "geosay"; tell.setAttribute("role", "status"); go.id = "geogo";
    const kind = make("p", "", api.layer); kind.id = "geokind"; kind.hidden = true; const zoom = make("div", "", api.layer); zoom.id = "geozoom"; zoom.hidden = true;
    for (const [s, l, d] of [["+", "Näher ran", -1], ["−", "Weiter weg", 1]]) { const b = make("button", s, zoom); say(b, l, "ariaLabel"); b.onclick = () => { zoomTo *= d < 0 ? .7 : 1.43; }; }
    const img = api.photo.querySelector("img"); let state = "ruhe", round = 0, left = 0, list = [], q = null, guess = null, res = [], small = false, region = [0, 0, 1, 1], tick = 0;
    // Blickrichtung (Breite, Länge) und Abstand zur Oberfläche
    let lat = 25, lon = 10, vLat = 0, vLon = 0, dist = 8, zoomTo = 8, fly = null, cx = 0, cy = 0; const far = 8.2, fingers = new Map(); let moved = 0, pinch = 0; const ray = new T.Raycaster();
    const label = () => {
      go.textContent = tr(state === "zeig" ? round === RUNDEN ? "Ergebnis" : "Weiter" : "Raten"); go.disabled = state === "rate" && !guess || state === "lade"; const n = q && (q.land ? land[q.land].name : q.name)[api.lang === "de" ? 0 : 1];
      tell.replaceChildren(); if (state === "zeig") { const r = res.at(-1); make("b", n, tell); tell.append(r.km === null ? tr("Kein Pin gesetzt. 0 Punkte.") : `${r.km < 1 ? tr("Volltreffer!") : `${num(r.km)} km ${tr("daneben.")}`} ${num(r.p)} ${tr("Punkte")}.`); } else tell.append(tr(state === "lade" ? "Der Globus wird geladen." : state === "fehler" ? "Die Karte konnte nicht geladen werden. Bitte versuch es noch mal." : guess ? "Pin sitzt. Du kannst ihn noch versetzen." : small ? "Tipp auf den Globus." : "Klick auf den Globus, wo das ist."));
      kind.textContent = !q ? "" : tr(q.land ? "Welches Land ist das?" : "Aufnahme aus dem All: NASA");
    }; api.spoken.push(label);
    const next = () => {
      q = list[round++]; guess = null; mine.q.visible = goal.q.visible = bow.visible = false; left = ZEIT; state = "rate"; fly = { lat: 22, lon: lon, dist: far }; sheet.visible = !!q.land; img.classList.remove("on"); api.photo.classList.remove("zoom"); if (q.land) outline(q.land); else { img.onload = () => { img.classList.add("on"); void api.photo.offsetWidth; api.photo.classList.add("zoom"); }; img.src = q.src; }
      const n = list[round]; if (n?.src) new Image().src = n.src; label(); tone(420, 640, .12, .25, "triangle");
    };
    const reveal = () => {
      if (state !== "rate") return; let km = null, p = 0, to = q.land ? null : [q.lat, q.lon];
      if (q.land) { const P = land[q.land].polys; if (guess && P.some(r => drin(r[0], guess[1], guess[0]) && !r.slice(1).some(h => drin(h, guess[1], guess[0])))) { km = 0; to = guess; } else { let b = 1e9; if (guess) for (const r of P) for (const [x, y] of r[0]) { const d = weit(...guess, y, x); if (d < b) { b = d; to = [y, x]; } } if (guess) km = b; else { const r = P.reduce((a, c) => flaeche(c[0]) > flaeche(a[0]) ? c : a)[0]; to = [r.reduce((a, c) => a + c[1], 0) / r.length, r.reduce((a, c) => a + c[0], 0) / r.length]; } } p = km === null ? 0 : Math.round(5000 * Math.exp(-km / 1500)); }
      else if (guess) { km = weit(...guess, ...to); p = Math.round(5000 * Math.exp(-Math.max(0, km - 60) / 2000)); if (km <= 60) km = Math.max(1, km); }
      res.push({ km, p }); api.add(p); state = "zeig"; label();
      const wide = guess ? deg(weit(...guess, ...to) / 6371) : 0, mid = guess ? back(at(...guess).add(at(...to)).add(at(...to).multiplyScalar(.01))) : to; fly = { lat: clamp(mid[0], -80, 80), lon: mid[1], dist: clamp(1.7 + wide * .075, 1.9, far) };
      setTimeout(() => { if (state !== "zeig") return; set(goal, ...to); if (guess && km > 1) { const a = at(...guess).normalize(), b = at(...to).normalize(), w = a.angleTo(b), pts = Array.from({ length: 40 }, (_, i) => { const u = i / 39; return (w > 3.13 ? a.clone().lerp(b, u) : a.clone().multiplyScalar(Math.sin((1 - u) * w)).add(b.clone().multiplyScalar(Math.sin(u * w))).divideScalar(Math.sin(w) || 1)).normalize().multiplyScalar(R + .015 + Math.sin(u * Math.PI) * w * .16); }); bow.geometry.dispose(); bow.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, .004 + fly.dist * .0022, 8); bow.visible = true; }
        if (p >= 4000) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, .2, .22, "triangle"), i * 80)); ball.updateMatrixWorld(); bits.los(ball.localToWorld(at(...to, R + .2)), 45, 1.5, ["#6df266", "#f3effc", "#8a55ff"]); } else tone(300, 180, .3, .3, "triangle"); }, 420); tone(700, 300, .18, .3, "triangle"); go.focus({ preventScroll: true });
    };
    go.onclick = () => { if (state === "rate") reveal(); else if (state === "zeig") { if (round < RUNDEN) { next(); } else { const r = [...res]; api.end(() => `${tr("Von 25.000 möglichen. Beste Runde:")} ${num(Math.max(...r.map(x => x.p)))} ${tr("Punkte")}.`); } } };
    const place = () => { if (state !== "rate") return; ray.setFromCamera(new T.Vector2(cx, cy), cam); const h = ray.intersectObject(sea)[0]; if (!h) return; guess = back(ball.worldToLocal(h.point.clone())); set(mine, ...guess); label(); tone(900, 240, .12, .4, "triangle"); setTimeout(() => noise(900, 200, .08, .5), 180); };
    const local = p => { cx = (p.px - region[0]) / region[2] * 2 - 1; cy = 1 - (p.py - region[1]) / region[3] * 2; };
    const close = () => { ui.hidden = kind.hidden = zoom.hidden = api.photo.hidden = true; img.removeAttribute("src"); img.classList.remove("on"); fingers.clear(); state = "ruhe"; q = null; mine.q.visible = goal.q.visible = bow.visible = false; };
    return { scene, cam, get q() { return q; }, get state() { return state; }, go, get land() { return land; }, view: (a, b, d) => { lat = a; lon = b; dist = zoomTo = d; fly = null; },
      enter() { load().catch(() => { laden = null; }); }, stop: close, leave: close,
      size(w, h) { small = w <= 760 || w <= h; const cut = Math.min(h * .44 - w * .08, h * .4), side = w * .52 - h * .14; region = small ? [0, cut, w, h - cut] : [side, 0, w - side, h]; const edge = small ? [[0, 0], [w, 0], [w, h * .44 - w * .08], [0, h * .44]] : [[0, 0], [w * .52, 0], [side, h], [0, h]]; hole.geometry.dispose(); hole.geometry = new T.ShapeGeometry(new T.Shape(edge.map(([x, y]) => new T.Vector2(x / w, 1 - y / h)))); cam.aspect = region[2] / region[3]; cam.updateProjectionMatrix(); const pw = small ? w : w * .5, ph = small ? h * .44 : h; pcam.aspect = pw / ph; pcam.updateProjectionMatrix(); api.geo = { pw, ph }; },
      begin() {
        res = []; round = 0; q = null; state = "lade"; ui.hidden = kind.hidden = zoom.hidden = api.photo.hidden = false; label();
        load().then(() => { if (state !== "lade") return; const o = mischen(ORTE).slice(0, 3).map(([f, a, b, de, en]) => ({ src: new URL(`./orte/${f}.webp`, import.meta.url).href, lat: a, lon: b, name: [de, en] })), u = mischen(UMRISSE).slice(0, 2).map(land_ => ({ land: land_ })); list = [o[0], u[0], o[1], u[1], o[2]]; next(); }).catch(e => { console.warn(e); laden = null; if (state === "lade") { state = "fehler"; label(); } });
      },
      down(p) { if (p.key) { cx = cy = 0; return place(); } local(p); if (Math.abs(cx) > 1 || Math.abs(cy) > 1) return; fingers.set(p.id, [p.px, p.py]); moved = fingers.size > 1 ? 99 : 0; pinch = 0; vLat = vLon = 0; if (state !== "zeig") fly = null; },
      move(p) {
        const f = fingers.get(p.id); if (!f || p.key) return; const dx = p.px - f[0], dy = p.py - f[1]; fingers.set(p.id, [p.px, p.py]);
        if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomTo = dist = clamp(dist * pinch / d, .55, far); pinch = d; return; }
        moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; fly = null; const k = deg(2 * Math.tan(rad(16)) * dist / region[3] / R); vLon = -dx * k / Math.max(.3, Math.cos(rad(lat))); vLat = dy * k; lon += vLon; lat = clamp(lat + vLat, -85, 85);
      },
      up(p, cancel) { if (p.key) return; const had = fingers.delete(p.id); pinch = 0; if (had && !cancel && moved < 7 && !fingers.size) { local(p); place(); } },
      wheel(d) { fly = null; zoomTo = clamp(zoomTo * Math.exp(clamp(d, -120, 120) * .0022), .55, far); },
      key(e) { const s = dist * 1.5; if (e.key === "ArrowLeft") lon -= s; else if (e.key === "ArrowRight") lon += s; else if (e.key === "ArrowUp") lat = clamp(lat + s, -85, 85); else if (e.key === "ArrowDown") lat = clamp(lat - s, -85, 85); else if (e.key === "+") zoomTo = clamp(zoomTo * .7, .55, far); else if (e.key === "-") zoomTo = clamp(zoomTo * 1.43, .55, far); else if (e.key === "Enter") { if (!go.disabled) go.click(); return true; } else return false; fly = null; return true; },
      update(t, dt, run) {
        if (run) { if (state === "rate") { left -= dt; if (left < 6 && Math.ceil(left) !== tick) { tick = Math.ceil(left); tone(880, 860, .06, .2, "square"); } if (left <= 0) reveal(); } api.time(`${Math.max(1, round)}/${RUNDEN}`, state === "rate" ? left / ZEIT : 0); }
        if (fly) { const e = api.calm ? 1 : 1 - Math.exp(-dt * 3.5), d = ((fly.lon - lon + 540) % 360 + 360) % 360 - 180; lon += d * e; lat += (fly.lat - lat) * e; zoomTo = dist += (fly.dist - dist) * e; if (Math.abs(d) + Math.abs(fly.lat - lat) + Math.abs(fly.dist - dist) < .02) fly = null; }
        else { zoomTo = clamp(zoomTo, .55, far); dist += (zoomTo - dist) * (1 - Math.exp(-dt * 10)); if (!fingers.size) { lon += vLon; lat = clamp(lat + vLat, -85, 85); const f = Math.exp(-dt * 5); vLon *= f; vLat *= f; } else { vLon *= .8; vLat *= .8; } }
        if (!run && !api.calm) lon += dt * 5; ball.rotation.set(rad(lat), 0, 0); ball.rotateY(-rad(lon)); cam.position.z = R + dist; cam.position.y = run && small ? -.05 * dist : 0;
        const s = clamp(dist * .15, .12, 1.1); // Der Pin neigt sich im Bild nach oben, damit man seine Spitze auch von oben sieht
        tip.set(0, 1, 0).applyQuaternion(turn.copy(ball.quaternion).invert()).multiplyScalar(1.4); for (const p of [mine, goal]) { p.age += dt; p.lean.quaternion.setFromUnitVectors(up, dirn.copy(p.n).add(tip).normalize()); const k = Math.min(1, p.age / .4) - 1; p.m.position.y = -(2.7 * k ** 3 + 1.7 * k ** 2) * 2.2; p.q.scale.setScalar(s); const f = clamp((p.age - .25) / .9); p.ring.visible = f > 0 && f < 1; p.ring.scale.setScalar(.5 + f * 4); p.ring.material.opacity = 1 - f; }
        if (sheet.userData.w) { const vw = 6.31 * pcam.aspect, k = Math.min(vw * (small ? .62 : .66) / sheet.userData.w, 6.31 * (small ? .52 : .62) / sheet.userData.h); sheet.scale.setScalar(k); sheet.position.set(small ? 0 : -vw * .04, small ? -.35 : -.25, 0); sheet.rotation.set(-.18 + Math.sin(t * .7) * .06, Math.sin(t * .5) * .28, 0); } bits.update(t, dt);
      },
      render(r) {
        const { w, h } = api, g = api.geo; r.setScissorTest(false); r.setViewport(0, 0, w, h); r.clear(); r.autoClear = false; r.setScissorTest(true);
        if (state === "ruhe" || state === "lade" || state === "fehler") { const m = state === "ruhe" ? [0, 0, w, h] : region; cam.aspect = m[2] / m[3]; cam.updateProjectionMatrix(); r.setViewport(m[0], h - m[1] - m[3], m[2], m[3]); r.setScissor(m[0], h - m[1] - m[3], m[2], m[3]); r.render(scene, cam); }
        else { cam.aspect = region[2] / region[3]; cam.updateProjectionMatrix(); r.setViewport(region[0], h - region[1] - region[3], region[2], region[3]); r.setScissor(region[0], h - region[1] - region[3], region[2], region[3]); r.render(scene, cam); r.setScissorTest(false); r.setViewport(0, 0, w, h); r.render(stamp, flat); r.setScissorTest(true); if (q?.land) { r.clearDepth(); r.setViewport(0, h - g.ph, g.pw, g.ph); r.setScissor(0, h - g.ph, g.pw, g.ph); r.render(paper, pcam); } }
        r.setScissorTest(false); r.setViewport(0, 0, w, h); r.autoClear = true;
      } };
  },
};
