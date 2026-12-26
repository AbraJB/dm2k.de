// Alle 3D-Objekte. Jedes wird aus Grundformen gebaut, es werden keine Bilddateien geladen.
import * as T from "./lib/three.module.min.js";
import { RoundedBoxGeometry } from "./lib/RoundedBoxGeometry.js";

const GREEN = "#6df266", VIOLET = "#6a35ea", LILAC = "#b99cff", BLACK = "#0d0a14", WHITE = "#f3effc";
const mat = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .12, ...o });
const glow = (color, power = 1.6) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: .4 });
const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); parent?.add(o); return o; };
const box = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const rnd = s => { const v = Math.sin(s * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const extrude = (shape, depth, bevel, seg = 6) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 28 }); g.translate(0, 0, -depth / 2); return g; };

// Fasst alle starren Teile gleichen Materials zusammen, damit die Grafikkarte weniger Aufrufe hat. Was sich eigenständig bewegt, trägt userData.keep.
function fuse(root) {
  const sets = new Map(), gone = []; root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert();
  const walk = o => { for (const q of o.children) { if (q.userData.keep) continue; if (q.isMesh && !q.isInstancedMesh && !q.material.map && !q.material.emissiveMap) { if (!sets.has(q.material)) sets.set(q.material, []); sets.get(q.material).push(q); gone.push(q); } walk(q); } }; walk(root);
  for (const [m, list] of sets) {
    const geos = list.map(q => { const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); return g.applyMatrix4(back.clone().multiply(q.matrixWorld)); }), all = new T.BufferGeometry();
    for (const k of ["position", "normal"]) { const out = new Float32Array(geos.reduce((n, g) => n + g.attributes[k].array.length, 0)); let at = 0; for (const g of geos) { out.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } all.setAttribute(k, new T.BufferAttribute(out, 3)); }
    root.add(new T.Mesh(all, m));
  }
  gone.forEach(q => q.parent.remove(q)); return root;
}

// Umgebung aus farbigen Leuchtflächen, daher die grün-violetten Glanzkanten
export function environment(renderer) {
  const s = new T.Scene(); s.background = new T.Color("#0b0714");
  const panel = (c, p, x, y, z, w, h) => { const m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p), side: T.DoubleSide }), x, y, z, s); m.lookAt(0, 0, 0); };
  panel("#ffffff", 9, 0, 9, 3, 9, 4); panel("#ffffff", 4, 3, 3, 10, 5, 3); panel(GREEN, 9, -9, 1, 1, 3, 9); panel("#8a55ff", 13, 9, 0, 0, 3, 10); panel("#8a55ff", 4, 0, -8, 3, 12, 4);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

// Teile, die um das Objekt schweben. Vordere Teile bewegen sich beim Wechsel schneller.
function debris(g, n, makeOne, seed) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const m = makeOne(i), a = i / n * 6.283 + rnd(i + seed), r = 2.9 + rnd(i * 3 + seed) * 2.6;
    const home = new T.Vector3(Math.cos(a) * r * 1.25, Math.sin(a) * r * .72, -2.5 + rnd(i * 5 + seed) * 5);
    if (home.y < -1.1) { home.y = -.9 - rnd(i) * .5; home.z = -2 - rnd(i + 2); } // unten bleibt Platz für Text
    if (home.y > 1.5) { home.y = 1.1 + rnd(i) * .5; home.z = Math.min(home.z, -.4); }
    m.position.copy(home); m.rotation.set(i, i * 2, i * 3); g.add(m); list.push({ m, home, s: .4 + rnd(i + 9) });
  }
  return (t, d) => list.forEach(({ m, home, s }, i) => {
    const depth = 1 + (home.z + 2.5) * .5;
    m.position.set(home.x + d * depth * 3.2, home.y + Math.sin(t * s + i) * .22, home.z); m.rotation.x = i + t * s * .6 + d * 4; m.rotation.y = i * 2 + t * s * .4;
  });
}

// Weiche Wolke für Rauch, Nebel und Lichthöfe
let cloud;
function puff(color, opacity, parent) {
  if (!cloud) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.4, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 128, 128); cloud = new T.CanvasTexture(c); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: cloud, color, opacity, transparent: true, depthWrite: false })); parent.add(s); return s;
}

// ---------- Tastatur ----------
const U = .42, L = (codes, labels, w) => codes.map((c, i) => [c, labels[i], w?.[i] ?? 1]);
const keys = (s, p = "Key") => [...s].map(c => p + c);
const ROWS = [
  [["Escape", "Esc", 1], [0, 0, .25], ...L([1, 2, 3, 4].map(n => "F" + n), ["F1", "F2", "F3", "F4"]), [0, 0, .25], ...L([5, 6, 7, 8].map(n => "F" + n), ["F5", "F6", "F7", "F8"]), [0, 0, .25], ...L([9, 10, 11, 12].map(n => "F" + n), ["F9", "F10", "F11", "F12"]), [0, 0, .25], ["Delete", "Entf", 1]],
  [["Backquote", "^", 1], ...L([...keys("1234567890", "Digit"), "Minus", "Equal"], [..."1234567890ß´"]), ["Backspace", "⟵", 2], ["Home", "Pos1", 1]],
  [["Tab", "Tab", 1.5], ...L([...keys("QWERTYUIOP"), "BracketLeft", "BracketRight"], [..."QWERTZUIOPÜ+"]), ["Backslash", "#", 1.5], ["PageUp", "Bild↑", 1]],
  [["CapsLock", "Fest", 1.75], ...L([...keys("ASDFGHJKL"), "Semicolon", "Quote"], [..."ASDFGHJKLÖÄ"]), ["Enter", "Enter", 2.25], ["PageDown", "Bild↓", 1]],
  [["ShiftLeft", "Shift", 2.25], ...L([...keys("ZXCVBNM"), "Comma", "Period", "Slash"], [..."YXCVBNM,.-"]), ["ShiftRight", "Shift", 1.75], ["ArrowUp", "↑", 1], ["End", "Ende", 1]],
  [["ControlLeft", "Strg", 1.25], ["MetaLeft", "Win", 1.25], ["AltLeft", "Alt", 1.25], ["Space", "", 6.25], ["AltRight", "AltGr", 1], ["Fn", "Fn", 1], ["ControlRight", "Strg", 1], ["ArrowLeft", "←", 1], ["ArrowDown", "↓", 1], ["ArrowRight", "→", 1]],
];
// Tastenkappe: unten breit, oben schmaler und leicht eingedellt
const capCache = {};
function capGeometry(w) {
  if (capCache[w]) return capCache[w];
  const W = w * U - .035, D = U - .035, g = new RoundedBoxGeometry(W, .27, D, 5, .045), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / .27 + .5, x = p.getX(i), z = p.getZ(i); p.setX(i, x - Math.sign(x) * Math.min(Math.abs(x), .055 * h)); p.setZ(i, z * (1 - .24 * h) - .012 * h); if (h > .9) p.setY(i, p.getY(i) - .022 * (1 - Math.min(1, Math.abs(z) / (D * .4)) ** 2)); }
  g.computeVertexNormals(); g.rotateX(Math.PI / 2); return capCache[w] = g;
}
export function keyboard(name) {
  const g = new T.Group(), KW = 16 * U, KH = 6 * U + .12, all = [], byCode = {}, byLabel = {};
  const layer = (z, spin, ...ms) => { const p = new T.Group(); p.add(...ms); g.add(p); return { p, z, spin }; };
  const frame = new T.Shape(), R = (s, w, h, r) => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
  R(frame, KW / 2 + .2, KH / 2 + .2, .24); const hole = new T.Path(); R(hole, KW / 2 + .04, KH / 2 + .04, .08); frame.holes.push(hole);
  const violet = mat("#5b28dc", { roughness: .38, clearcoat: .8, clearcoatRoughness: .2 });
  // Farbverlauf, der als Beleuchtung unter den Tasten durchläuft
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 4; const c2 = cv.getContext("2d"), gr = c2.createLinearGradient(0, 0, 256, 0);
  [[0, GREEN], [.28, "#1c8a36"], [.5, "#7a3dff"], [.75, "#c9a6ff"], [1, GREEN]].forEach(([a, b]) => gr.addColorStop(a, b)); c2.fillStyle = gr; c2.fillRect(0, 0, 256, 4);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = T.RepeatWrapping;
  const light = new T.MeshBasicMaterial({ map: tex });
  const strip = extrude((() => { const s = new T.Shape(); R(s, KW / 2 + .17, KH / 2 + .17, .22); return s; })(), .05, .02); { const p = strip.attributes.position, uv = strip.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / KW + p.getY(i) * .12, .5); }
  const plate = new T.PlaneGeometry(KW + .06, KH + .06);
  const pins = new T.InstancedMesh(box(.2, .2, .16, .03), mat("#b8202f", { roughness: .3 }), 90), stems = new T.InstancedMesh(box(.1, .1, .14, .02), mat(GREEN), 90), m4 = new T.Matrix4(); let n = 0;
  const layers = [
    layer(.55, [.02, .05, .03], mesh(extrude(frame, .2, .05), violet, 0, 0, .0)),
    layer(-.25, [0, -.04, 0], mesh(plate, light, 0, 0, -.03), pins, stems),
    layer(-1.1, [.04, .05, -.04], mesh(box(KW, KH, .05), mat("#1c8a36", { roughness: .5 }), 0, 0, -.1)),
    layer(-1.8, [-.03, .06, .03], mesh(strip, light, 0, 0, -.17)),
    layer(-2.5, [.05, -.05, .05], mesh(extrude((() => { const s = new T.Shape(); R(s, KW / 2 + .2, KH / 2 + .2, .24); return s; })(), .16, .06), mat(BLACK, { roughness: .45 }), 0, 0, -.32)),
  ];
  for (let i = 0; i < 26; i++) mesh(box(.12 + rnd(i) * .4, .1 + rnd(i + 4) * .22, .08, .02), i % 4 ? mat(BLACK) : glow(GREEN, 1), (rnd(i + 11) - .5) * KW * .9, (rnd(i + 22) - .5) * KH * .8, -.06, layers[2].p);
  // Beschriftung aller Tasten auf einer gemeinsamen Textur
  const flat = ROWS.flat().filter(k => k[0]), at = document.createElement("canvas"); at.width = at.height = 1024; const a2 = at.getContext("2d"); a2.textAlign = "center"; a2.textBaseline = "middle";
  const inName = new Set(name.toUpperCase());
  const M = { dark: mat("#15101f", { roughness: .45, clearcoat: .6 }), mod: mat("#4a1fc4", { roughness: .4, clearcoat: .6 }), hot: mat(GREEN, { roughness: .3 }), white: mat("#e9e2fb", { roughness: .4 }) };
  let idx = 0;
  ROWS.forEach((row, r) => {
    let x = -KW / 2;
    for (const [code, label, w] of row) {
      const cx = x + w * U / 2, cy = KH / 2 - U / 2 - r * U - (r ? .12 : 0); x += w * U; if (!code) continue;
      const hot = label.length === 1 && inName.has(label), kind = hot || code === "Escape" || code === "Enter" ? "hot" : code === "Space" ? "white" : /^(Key|Digit|Comma|Period|Slash|Minus|Equal|Back(q|sl)|Bracket|Semi|Quote|F\d)/.test(code) ? "dark" : "mod";
      const k = new T.Group(); mesh(capGeometry(w), M[kind], 0, 0, 0, k); g.add(k);
      if (label) {
        const u = idx % 10, v = Math.floor(idx / 10); idx++;
        a2.fillStyle = kind === "hot" ? "#08060d" : "#f3effc"; a2.font = `600 ${label.length > 4 ? 27 : label.length > 2 ? 34 : label.length > 1 ? 44 : 64}px Rubik, sans-serif`; a2.fillText(label, u * 102.4 + 51, v * 102.4 + 53);
        const q = new T.PlaneGeometry(.27, .27), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (u + uv.getX(i)) / 10, 1 - (v + 1 - uv.getY(i)) / 10);
        const t = mesh(q, null, 0, .012, .139, k); t.userData.label = true;
      }
      const s = idx * 3.1 + r * 7, o = { k, home: new T.Vector3(cx, cy, .3), dir: new T.Vector3(cx * .28 + (rnd(s) - .5) * 1.1, cy * .75 + (rnd(s + 1) - .5) * 1.5, .7 + rnd(s + 2) * 2.3), spin: new T.Vector3((rnd(s + 3) - .5) * 3.4, (rnd(s + 4) - .5) * 3.4, (rnd(s + 5) - .5) * 2.4), down: 0, held: 0 };
      k.userData.key = o; all.push(o); byCode[code] = o; if (label.length === 1) byLabel[label] = o;
      pins.setMatrixAt(n, m4.setPosition(cx, cy, .04)); stems.setMatrixAt(n++, m4.setPosition(cx, cy, .13));
    }
  });
  pins.count = stems.count = n;
  const atlas = new T.CanvasTexture(at); atlas.colorSpace = T.SRGBColorSpace; atlas.anisotropy = 8;
  const ink = new T.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false }); g.traverse(o => { if (o.userData.label) o.material = ink; });
  // Drehregler oben rechts
  const knob = new T.Group(), kx = KW / 2 - U / 2, ky = KH / 2 - U / 2; mesh(new T.CylinderGeometry(.17, .18, .26, 48).rotateX(Math.PI / 2), mat(LILAC, { metalness: 1, roughness: .22 }), 0, 0, 0, knob); mesh(new T.TorusGeometry(.19, .02, 12, 48), glow(GREEN, 1.6), 0, 0, -.1, knob); mesh(box(.025, .11, .02, .008), glow(GREEN, 1.5), 0, .08, .13, knob); g.add(knob);
  const waves = []; let typed = 0, next = 2.2, prev = 0;
  const press = o => { if (!o) return false; o.held = .1; waves.push({ x: o.home.x, y: o.home.y, t: prev }); if (waves.length > 5) waves.shift(); return true; };
  return {
    g, size: 7.2, press: code => press(byCode[code]), hit: obj => { while (obj && !obj.userData.key) obj = obj.parent; return press(obj?.userData.key); },
    update(t, d, e) {
      const dt = Math.min(.05, Math.max(0, t - prev)); prev = t; tex.offset.x = -t * .16;
      // Tippt von selbst den Namen
      if (t > next && Math.abs(e) < .05) { const ch = name.toUpperCase()[typed]; press(byLabel[ch]); typed = (typed + 1) % name.length; next = t + (typed ? .26 : 2.6); }
      for (const l of layers) { const w = Math.min(1, Math.abs(e)); l.p.position.set(0, l.z * e * .42, l.z * e * .8 + Math.sin(t * .8 + l.z) * .04 * w); l.p.rotation.set(l.spin[0] * e, l.spin[1] * e, l.spin[2] * e); }
      all.forEach((o, i) => {
        o.held -= dt; o.down += ((o.held > 0 ? 1 : 0) - o.down) * (1 - Math.exp(-dt * 34));
        let z = -o.down * .13;
        for (const w of waves) { const a = t - w.t, q = Math.hypot(o.home.x - w.x, o.home.y - w.y) - a * 5.5; if (a < 1.4) z += Math.exp(-q * q * 7) * .13 * (1 - a / 1.4); }
        const f = Math.min(1, Math.abs(e)), { k, home, dir, spin } = o;
        k.position.set(home.x + dir.x * e, home.y + dir.y * e + Math.sin(t * .9 + i) * .06 * f, home.z + dir.z * e + z);
        k.rotation.set(spin.x * e + Math.sin(t * .5 + i) * .15 * f, spin.y * e, spin.z * e);
      });
      knob.position.set(kx + .5 * e, ky + .9 * e, .3 + 2.2 * e); knob.rotation.set(e, e * .5, -t * .7);
    },
  };
}

// ---------- Schwert im Ring ----------
function sword() {
  const g = new T.Group(), core = new T.Group(); g.add(core);
  const metal = mat(GREEN, { metalness: .85, roughness: .18 });
  const rings = [[1.95, .13, 5.5], [1.6, .05, 6.283], [2.3, .045, 4.2]].map(([r, w, arc], i) => mesh(new T.TorusGeometry(r, w, 20, 140, arc), i === 1 ? glow(GREEN, 1.8) : metal, 0, 0, 0, core));
  for (let i = 0; i < 18; i++) { const a = i / 18 * 5.3 + .1, m = mesh(box(.1, .3, .16, .03), i % 3 ? metal : glow(WHITE, .9), Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0, rings[0]); m.rotation.z = a; }
  const sw = new T.Group(); core.add(sw);
  const s = new T.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(.17, 3.1); s.lineTo(0, 3.6); s.lineTo(-.17, 3.1); s.closePath();
  const steel = mat("#d9cdf5", { metalness: 1, roughness: .16 });
  mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 1 }), steel, 0, -1.15, -.01, sw);
  mesh(box(.06, 2.7, .27, .02), glow(GREEN, 2), 0, .35, 0, sw);
  const guard = mesh(new T.CapsuleGeometry(.13, 1.35, 10, 24).rotateZ(1.57), mat(VIOLET, { metalness: .4 }), 0, -1.25, 0, sw); guard.scale.z = 1.5;
  for (const k of [-1, 1]) mesh(new T.OctahedronGeometry(.24), metal, k * .85, -1.25, 0, sw);
  mesh(new T.CylinderGeometry(.11, .13, .85, 24), mat(BLACK, { roughness: .7 }), 0, -1.75, 0, sw);
  for (let i = 0; i < 6; i++) mesh(new T.TorusGeometry(.125, .025, 10, 28).rotateX(1.35), mat(VIOLET), 0, -1.43 - i * .13, 0, sw);
  mesh(new T.IcosahedronGeometry(.24, 1), glow(GREEN, 1.2), 0, -2.3, 0, sw);
  const fly = debris(g, 22, i => { const m = mesh(new T.IcosahedronGeometry(.1 + rnd(i) * .28, 0), i % 3 ? mat(BLACK, { flatShading: true, roughness: .4 }) : mat(GREEN, { flatShading: true, metalness: .6 })); m.scale.y = 1.6; return m; }, 1);
  return { g, size: 5.4, bg: "#0a2114", glow: "#1d8a42", word: "#2aa552", update(t, d) { sw.position.y = Math.sin(t * 1.2) * .14; sw.rotation.y = t * .9 + d * 5; core.rotation.z = -.32; rings[0].rotation.z = t * .35; rings[1].rotation.set(Math.sin(t * .6) * .5, t * .5, 0); rings[2].rotation.set(.5, Math.cos(t * .5) * .6, -t * .5); fly(t, d); } };
}

// ---------- Zielscheibe ----------
function target() {
  const g = new T.Group();
  const rings = [2.05, 1.62, 1.2].map((r, i) => { const o = new T.Group(); g.add(o); mesh(new T.TorusGeometry(r, [.17, .1, .08][i], 24, 120), [mat(BLACK, { roughness: .2 }), mat(WHITE, { roughness: .15 }), glow(GREEN, 1.6)][i], 0, 0, 0, o); return o; });
  for (let i = 0; i < 4; i++) { const o = new T.Group(); o.rotation.z = i * Math.PI / 2; rings[0].add(o); mesh(box(.2, 1.05, .2, .08), mat(GREEN, { roughness: .18 }), 0, 2.05, 0, o); mesh(box(.42, .28, .42, .08), mat(BLACK), 0, 2.05, 0, o); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, m = mesh(box(.03, .13, .04, .01), glow(LILAC, 1), Math.cos(a) * 1.62, Math.sin(a) * 1.62, .1, rings[1]); m.rotation.z = a - 1.57; }
  const core = mesh(new T.OctahedronGeometry(.72), mat(LILAC, { metalness: .3, roughness: .05, iridescence: 1, flatShading: true }), 0, 0, 0, g), heart = mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: GREEN, wireframe: true }), 0, 0, 0, g);
  const fly = debris(g, 18, i => { const m = mesh(new T.TetrahedronGeometry(.14 + rnd(i) * .22), mat([GREEN, BLACK, LILAC][i % 3], { flatShading: true, roughness: .12, iridescence: .6 })); m.scale.z = .45; return m; }, 4);
  // Brimstone-Moment: drei Rauchkuppeln, von selbst und bei jedem Klick
  const smoke = Array.from({ length: 48 }, (_, i) => puff(["#efe6ff", "#c9a6ff", "#8fe88a"][i % 3], 0, g)), beams = [-2.9, 0, 2.9].map(x => mesh(new T.CylinderGeometry(.05, .16, 9, 20, 1, true), new T.MeshBasicMaterial({ color: "#d9ffcf", transparent: true, depthWrite: false }), x, 3, -1, g)); let t0 = -5, now = 0;
  return { g, size: 5.2, shake: .07, act() { t0 = now; }, bg: "#3b169f", glow: "#7d48ff", word: "#9a70ff", update(t, d) { now = t; if (t - t0 > 11) t0 = t; const a = t - t0, k = Math.max(0, 1 - (t % 2.2) * 3.5, 1 - a * 2);
    beams.forEach((b, i) => { const p = (a - i * .12) / .45; b.visible = p > 0 && p < 1; b.scale.x = b.scale.z = 1 - p * .8; b.material.opacity = 1 - p; });
    smoke.forEach((s, i) => { const c = i % 3, p = (a - .25 - c * .12) / 5, q = Math.min(1, p * 9), h = i * 2.4, r = (.25 + rnd(i) * .75) * q; s.visible = p > 0 && p < 1; s.position.set((c - 1) * 2.9 + Math.cos(h) * r * 1.1, -1.25 + rnd(i + 5) * 1.5 * q, -1 + Math.sin(h) * r); s.scale.setScalar((.7 + rnd(i + 2) * .9) * (.4 + q * .8)); s.material.opacity = .5 * Math.min(1, (1 - p) * 3); }); rings[0].scale.setScalar(1 + k * .13); rings[0].rotation.set(Math.sin(t * .5) * .3, Math.sin(t * .7) * .4, t * .2 + d * 3); rings[1].rotation.set(t * .7, t * .5, 0); rings[2].rotation.set(-t * .6, t * .9, 0); core.rotation.set(t * .5, t, 0); heart.rotation.set(-t * .3, t * .6, t * .2); core.scale.setScalar(1 + k * .35); fly(t, d); } };
}

// ---------- Schwebende Block-Insel ----------
function island() {
  const g = new T.Group(), core = new T.Group(); g.add(core); core.rotation.x = .42;
  const S = .42, cube = box(S * .985, S * .985, S * .985, .035), sets = {}, add = (k, x, y, z) => (sets[k] ??= []).push([x * S, y * S, z * S]);
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    const r = Math.hypot(x, z) + rnd(x * 7 + z * 13) * 1.1; if (r > 5.3) continue;
    const hill = x < -1 && z < 1 && r < 4.4 ? 1 : 0, lake = Math.hypot(x - 2, z - 2.4) < 1.5;
    add(lake ? "water" : rnd(x + z * 9) > .5 ? "grass" : "grass2", x, hill - (lake ? .18 : 0), z);
    if (hill) add("dirt", x, 0, z);
    const deep = Math.round(4.6 - r * .8 + rnd(x * 3 + z) * 1.4); for (let y = 1; y <= deep; y++) add(y < 2 ? "dirt" : rnd(x * y + z) > .88 ? "ore" : "stone", x, -y, z);
  }
  for (let y = 1; y < 5; y++) add("log", 3, y, -2);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = 4; y < 7; y++) if (Math.abs(x) + Math.abs(z) + (y - 4) * 1.2 < 3.6 && (x || z || y > 4)) add(rnd(x * 5 + y + z * 3) > .4 ? "leaf" : "leaf2", 3 + x, y, -2 + z);
  // Burg
  for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) { if (x % 3 && z % 3) continue; const tower = !(x % 3) && !(z % 3); for (let y = 0; y < (tower ? 5 : 3); y++) add(tower && y === 3 ? "lamp" : "wall", -4 + x + .5, 2 + y, -3 + z); }
  const M = { grass: mat("#5fe058", { roughness: .7, clearcoat: .2 }), grass2: mat("#48c545", { roughness: .7, clearcoat: .2 }), dirt: mat("#4d2796", { roughness: .8, clearcoat: 0 }), stone: mat("#2a1a4a", { roughness: .8, clearcoat: .1 }), ore: glow(GREEN, 1.3), water: mat("#8f6bff", { roughness: .05 }), log: mat("#1b1230", { roughness: .8 }), leaf: mat("#8a55ff", { roughness: .6, clearcoat: .2 }), leaf2: mat("#a77bff", { roughness: .6, clearcoat: .2 }), wall: mat("#e4daf8", { roughness: .6, clearcoat: .1 }), lamp: glow(GREEN, 1.2) };
  const m4 = new T.Matrix4();
  for (const k in sets) { const im = new T.InstancedMesh(cube, M[k], sets[k].length); sets[k].forEach((p, i) => im.setMatrixAt(i, m4.setPosition(...p))); core.add(im); }
  const fly = debris(g, 16, i => { const m = mesh(cube, [M.grass, M.dirt, M.leaf, M.wall][i % 4]); m.scale.setScalar(.5 + rnd(i) * .9); return m; }, 7);
  return { g, size: 5.6, bg: "#14652f", glow: "#47d65b", word: "#a4f79b", update(t, d) { core.rotation.y = .6 + t * .28 + d * 2.6; core.position.y = -.35 + Math.sin(t * .9) * .13; fly(t, d); } };
}

// ---------- Auto und Ball ----------
function rocket() {
  const g = new T.Group(), ball = new T.Group(), car = new T.Group(); g.add(ball, car);
  const ico = new T.IcosahedronGeometry(1, 0), v = ico.attributes.position, seen = [];
  mesh(new T.SphereGeometry(1.32, 64, 48), mat(WHITE, { roughness: .3 }), 0, 0, 0, ball);
  for (let i = 0; i < v.count; i++) { const p = new T.Vector3().fromBufferAttribute(v, i); if (seen.some(q => q.distanceTo(p) < .1)) continue; seen.push(p); const h = mesh(new T.CylinderGeometry(.46, .5, .09, 5), mat(VIOLET, { roughness: .2 }), 0, 0, 0, ball); h.position.copy(p).multiplyScalar(1.29); h.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p); const r = mesh(new T.TorusGeometry(.5, .03, 8, 5).rotateX(1.571), glow(GREEN, 1.3), 0, 0, 0, ball); r.position.copy(p).multiplyScalar(1.3); r.quaternion.copy(h.quaternion); }
  const side = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  mesh(extrude(side([[-1.5, -.1], [-1.55, .32], [-.7, .42], [.6, .36], [1.5, .1], [1.62, -.1]]), .95, .09), mat(GREEN, { roughness: .2 }), 0, 0, 0, car);
  mesh(extrude(side([[-1.05, .42], [-.7, .8], [.1, .82], [.75, .38]]), .68, .07), mat(BLACK, { roughness: .06 }), 0, 0, 0, car);
  mesh(box(1.1, .06, .5, .02), mat(GREEN), -.3, .9, 0, car);
  mesh(box(.42, .07, 1.35, .03), mat(VIOLET), -1.5, .85, 0, car); for (const z of [-.42, .42]) mesh(box(.12, .5, .08, .02), mat(BLACK), -1.45, .6, z, car);
  mesh(box(.5, .1, 1.2, .04), mat(VIOLET), 1.45, -.12, 0, car); for (const z of [-.36, .36]) mesh(box(.1, .1, .26, .03), glow(WHITE, 2), 1.6, .1, z, car);
  const wheels = [];
  for (const x of [-.95, .95]) for (const z of [-.62, .62]) { const w = new T.Group(); w.position.set(x, -.16, z); car.add(w); mesh(new T.CylinderGeometry(.36, .36, .26, 36).rotateX(1.571), mat("#0a0810", { roughness: .8, clearcoat: 0 }), 0, 0, 0, w); mesh(new T.TorusGeometry(.2, .035, 10, 30), glow(GREEN, 1.4), 0, 0, Math.sign(z) * .13, w); for (let i = 0; i < 3; i++) { const b = mesh(box(.36, .07, .05, .02), mat(LILAC, { metalness: .8 }), 0, 0, Math.sign(z) * .14, w); b.rotation.z = i * 1.047; } wheels.push(w); }
  const flames = Array.from({ length: 34 }, (_, i) => mesh(new T.IcosahedronGeometry(.2, 1), new T.MeshBasicMaterial({ color: ["#f1ffe6", GREEN, "#8a55ff"][i % 3], transparent: true }), 0, 0, 0, car));
  const fly = debris(g, 14, i => { const m = mesh(new T.SphereGeometry(.1 + rnd(i) * .16, 24, 16), i % 2 ? glow(GREEN, 1.4) : mat(VIOLET)); return m; }, 11);
  return { g, size: 6, bg: "#0b0716", glow: "#4c1fc0", word: "#5e30d8", update(t, d) {
    const hop = Math.abs(Math.sin(t * 1.5));
    ball.position.set(1.35, .45 + hop * .55, -.5); ball.rotation.set(t * .9, t * .5, -t * 1.1 - d * 4);
    car.position.set(-.95 + Math.sin(t * 1.5) * .18, -1 + Math.sin(t * 2.1) * .08, .7); car.rotation.set(.16, -.5 + Math.sin(t * .8) * .12 + d, .3 + Math.sin(t * 1.5) * .06);
    wheels.forEach(w => { w.rotation.z = -t * 9; });
    flames.forEach((f, i) => { const p = (t * 1.9 + i / 34) % 1; f.position.set(-1.7 - p * 2.3, .1 + Math.sin(i * 9 + t * 8) * .17 * p, Math.cos(i * 5) * .22 * (1 - p) ); f.scale.setScalar((1 - p) * 1.35); f.material.opacity = 1 - p * p; });
    fly(t, d);
  } };
}
const BULLET = new T.LatheGeometry([[0, .55], [.06, .48], [.13, .25], [.14, 0], [.17, 0], [.17, -.5], [.19, -.52], [.19, -.58], [0, -.58]].reverse().map(p => new T.Vector2(...p)), 28);

// ---------- Scharfschützengewehr ----------
function rifle() {
  const g = new T.Group(), gun = new T.Group(), body = new T.Group(); g.add(gun); gun.add(body);
  const black = mat("#120d1b", { roughness: .35, metalness: .5 }), steel = mat("#b7a6d9", { metalness: 1, roughness: .2 });
  const rod = (r1, r2, len, x, y, m, p = body, z = 0) => mesh(new T.CylinderGeometry(r1, r2, len, 32).rotateZ(-Math.PI / 2), m, x, y, z, p);
  const s = new T.Shape(); s.moveTo(-3, .16); s.lineTo(-3, -.82); s.quadraticCurveTo(-2.7, -.92, -2.5, -.8); s.lineTo(-1.95, -.5); s.quadraticCurveTo(-1.75, -.5, -1.7, -.72); s.quadraticCurveTo(-1.62, -1.1, -1.35, -1.08); s.quadraticCurveTo(-1.05, -1.05, -1.08, -.8); s.quadraticCurveTo(-1.05, -.42, -.8, -.38); s.lineTo(.3, -.34); s.lineTo(1.5, -.2); s.quadraticCurveTo(1.6, 0, 1.45, .08); s.lineTo(-.7, .1); s.lineTo(-1.2, .24); s.lineTo(-2.3, .24); s.closePath();
  const h = new T.Path(); h.absellipse(-1.72, -.2, .34, .15, 0, 6.283, true, -.25); s.holes.push(h);
  mesh(extrude(s, .16, .09, 8), mat("#4fd64c", { roughness: .42, clearcoat: .7 }), 0, 0, 0, body);
  mesh(box(.12, 1, .36, .05), black, -3.08, -.33, 0, body); mesh(box(.9, .14, .3, .05), mat(VIOLET), -2.1, .28, 0, body);
  rod(.15, .15, 1.9, -.35, .16, black); rod(.075, .1, 2.6, 1.85, .16, black); rod(.13, .13, .42, 3.2, .16, steel); for (let i = 0; i < 3; i++) mesh(box(.05, .3, .1, .02), black, 3.08 + i * .12, .16, 0, body);
  mesh(box(.5, .42, .2, .04), black, -.35, -.55, 0, body); const tg = mesh(new T.TorusGeometry(.17, .03, 10, 30, 3.3), black, -.82, -.45, 0, body); tg.rotation.z = 3; mesh(box(.04, .16, .05, .02), steel, -.82, -.44, 0, body);
  // Zielfernrohr
  const sc = new T.LatheGeometry([[0, -.92], [.2, -.92], [.21, -.62], [.12, -.45], [.12, .3], [.25, .55], [.26, .95], [0, .95]].map(p => new T.Vector2(...p)), 44).rotateZ(-Math.PI / 2);
  mesh(sc, black, -.35, .62, 0, body); const lens = mesh(new T.CircleGeometry(.22, 40).rotateY(Math.PI / 2), glow(GREEN, 1.6), .605, .62, 0, body); mesh(new T.CircleGeometry(.17, 40).rotateY(-Math.PI / 2), glow("#8a55ff", 1.6), -1.275, .62, 0, body);
  mesh(new T.CylinderGeometry(.09, .09, .2, 24), mat(VIOLET), -.3, .8, 0, body); for (const x of [-.7, .05]) { mesh(new T.TorusGeometry(.13, .04, 12, 30).rotateY(Math.PI / 2), mat(VIOLET), x, .62, 0, body); mesh(box(.14, .22, .16, .03), black, x, .4, 0, body); }
  const bolt = new T.Group(); body.add(bolt); mesh(new T.CylinderGeometry(.035, .035, .42, 16).rotateX(1.2), steel, -1.1, .1, .28, bolt); mesh(new T.SphereGeometry(.08, 24, 16), glow(GREEN, .9), -1.1, .03, .48, bolt);
  for (const z of [-1, 1]) { const l = mesh(new T.CylinderGeometry(.035, .03, 1.1, 14), black, 1.25, -.62, z * .22, body); l.rotation.x = -z * .35; l.rotation.z = -.15; }
  // Mündungsfeuer, Kugel und Hülse
  const flash = new T.Group(); flash.position.set(3.45, .16, 0); body.add(flash);
  for (let i = 0; i < 6; i++) { const m = mesh(new T.ConeGeometry(.12, i ? .7 : 1.5, 6).translate(0, i ? .35 : .75, 0).rotateZ(-Math.PI / 2), new T.MeshBasicMaterial({ color: i ? GREEN : "#f1ffe6" }), 0, 0, 0, flash); if (i) { m.rotation.x = i * 1.256; m.children.length; m.rotateZ(.75); } }
  const shell = mesh(BULLET, mat(GREEN, { metalness: .9, roughness: .18 }), 0, 0, 0, gun); shell.scale.setScalar(.5);
  const fly = debris(g, 18, i => { const m = mesh(BULLET, mat(["#6df266", BLACK, VIOLET][i % 3], { metalness: .8, roughness: .2 })); m.scale.setScalar(.45 + rnd(i) * .6); return m; }, 4);
  const barrel = Array.from({ length: 7 }, () => puff("#d9ffcf", 0, body)); let t0 = 0, now = 0;
  return { g, kit: { gun, body, flash, shell }, size: 6.9, bg: "#0a2114", glow: "#1d8a42", word: "#2aa552", shake: .12, act() { t0 = now; }, update(t, d) {
    now = t; const c = (t - t0) % 2.8, k = Math.exp(-c * 6), b = c > .5 && c < 1.3 ? Math.sin((c - .5) / .8 * Math.PI) : 0;
    gun.rotation.set(.12, -.42 + Math.sin(t * .6) * .14 + d, .2 + k * .1 + Math.sin(t * .9) * .03); gun.position.set(-k * .3, .05 + Math.sin(t * 1.1) * .08, 0);
    bolt.position.x = -b * .4; flash.visible = c < .09; flash.scale.setScalar(.8 + c * 6); flash.rotation.x = Math.floor(t) * 1.1; barrel.forEach((s, i) => { const p = c / 1.5 - i * .05; s.visible = p > 0 && p < 1; s.position.set(3.45 + i * .1 * p, .2 + p * 1.1 + Math.sin(p * 6 + i) * .1, 0); s.scale.setScalar(.2 + p * .8); s.material.opacity = .45 * (1 - p); }); lens.material.emissiveIntensity = 1.2 + k * 3;
    const q = Math.max(0, c - .7); shell.visible = q > 0 && q < 1.1; shell.position.set(-.7 - q * .8, .2 + q * 3.1 - q * q * 4.6, .4 + q * 2); shell.rotation.set(q * 9, 0, q * 14); fly(t, d);
  } };
}

// ---------- Kristall ----------
function nexus() {
  const g = new T.Group(), core = new T.Group(); g.add(core); core.rotation.x = .22;
  const gem = (r, h) => new T.LatheGeometry([[0, -h * .62], [r * .8, -h * .16], [r, h * .1], [r * .55, h * .42], [0, h * .62]].map(p => new T.Vector2(...p)), 6).toNonIndexed();
  const facet = geo => { geo.computeVertexNormals(); return geo; };
  const violet = mat("#7a3dff", { roughness: .06, metalness: .15, iridescence: .7, emissive: "#3b12a8", emissiveIntensity: .8 }), stone = mat("#1a1129", { roughness: .55, clearcoat: .4 }), trim = mat("#e4daf8", { metalness: .7, roughness: .25 });
  const main = mesh(facet(gem(.95, 3.3)), violet, 0, .75, 0, core), rings = [];
  [[1.95, 1.7, .34, -1.95], [1.6, 1.35, .3, -1.62], [1.15, .85, .3, -1.32]].forEach(([a, b, h, y]) => { mesh(new T.CylinderGeometry(b, a, h, 6), stone, 0, y, 0, core); const r = mesh(new T.TorusGeometry(b * 1.01, .035, 8, 6).rotateX(Math.PI / 2), glow(GREEN, 1.5), 0, y + h / 2, 0, core); r.rotation.y = Math.PI / 6; });
  for (let i = 0; i < 6; i++) {
    const o = new T.Group(); o.rotation.y = i * Math.PI / 3; core.add(o);
    const claw = new T.CatmullRomCurve3([[1.4, -1.7, 0], [2, -1, 0], [1.95, -.1, 0], [1.45, .55, 0]].map(p => new T.Vector3(...p)));
    const tube = new T.TubeGeometry(claw, 30, .2, 6), p = tube.attributes.position, v = new T.Vector3(); for (let j = 0; j <= 30; j++) { const c = claw.getPointAt(j / 30), k = 1 - .92 * (j / 30) ** 1.6; for (let q = 0; q <= 6; q++) { const n = j * 7 + q; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(k).add(c); p.setXYZ(n, v.x, v.y, v.z); } } tube.computeVertexNormals();
    mesh(tube, i % 2 ? trim : stone, 0, 0, 0, o); mesh(facet(gem(.13, .5)), glow(GREEN, 1), 1.98, -.55, 0, o);
  }
  for (const [r, w] of [[1.5, .03], [1.75, .018]]) rings.push(mesh(new T.TorusGeometry(r, w, 10, 120), glow(GREEN, 1.7), 0, .8, 0, core));
  const small = Array.from({ length: 7 }, (_, i) => mesh(facet(gem(.16, .7)), i % 2 ? violet : mat(GREEN, { roughness: .08 }), 0, 0, 0, core));
  const fly = debris(g, 18, i => { const m = mesh(facet(gem(.12 + rnd(i) * .16, .6 + rnd(i + 3) * .5)), i % 3 ? violet : mat("#c8ffb0", { roughness: .1 })); return m; }, 17);
  const shock = [0, 1].map(i => mesh(new T.TorusGeometry(1, .03, 10, 120).rotateX(1.571), new T.MeshBasicMaterial({ color: i ? "#efe6ff" : GREEN, transparent: true }), 0, .5, 0, core)); let t0 = -5, now = 0;
  return { g, size: 5.3, max: .8, shake: .08, act() { t0 = now; }, bg: "#14652f", glow: "#47d65b", word: "#a4f79b", update(t, d) {
    core.rotation.y = t * .3 + d * 2.6; core.position.y = .1 + Math.sin(t * .9) * .08; main.position.y = .85 + Math.sin(t * 1.4) * .14; now = t; if (t - t0 > 7) t0 = t; const h = t - t0, burst = Math.sin(Math.min(1, h / 1.6) ** .5 * Math.PI); main.rotation.y = -t * .9 - (1 - Math.exp(-h * 2)) * 6.283; main.scale.setScalar(1 + burst * .14); violet.emissiveIntensity = .7 + Math.sin(t * 2.2) * .35 + burst * 1.6;
    shock.forEach((s, i) => { const p = (h - i * .15) / 1.1; s.visible = p > 0 && p < 1; s.scale.setScalar(.6 + p * 3.6); s.material.opacity = 1 - p; });
    rings[0].rotation.set(1.57 + Math.sin(t * .8) * .4, Math.cos(t * .7) * .4, 0); rings[1].rotation.set(1.57 + Math.cos(t * .6) * .5, Math.sin(t * .9) * .4, 0);
    small.forEach((m, i) => { const a = t * .8 + i / 7 * 6.283; const r = 1.62 + burst * 1.3; m.position.set(Math.cos(a) * r, .9 + Math.sin(t * 1.3 + i * 2) * .5 + burst * .4, Math.sin(a) * r); m.rotation.y = t * 2; }); fly(t, d);
  } };
}

// ---------- Generator im Nebel ----------
// Beil der Huntress, Klinge zeigt nach rechts
export function hatchet() {
  const axe = new T.Group(), steel = mat("#c9bce6", { metalness: 1, roughness: .22 });
  mesh(new T.CylinderGeometry(.055, .075, 1.5, 16), mat("#5a32b0", { roughness: .6 }), 0, -.2, 0, axe); for (let i = 0; i < 5; i++) mesh(new T.TorusGeometry(.075, .02, 8, 24).rotateX(1.4), mat(LILAC), 0, -.85 + i * .07, 0, axe);
  { const s = new T.Shape(); s.moveTo(-.14, .16); s.lineTo(.16, .14); s.quadraticCurveTo(.4, .2, .62, .42); s.quadraticCurveTo(.78, 0, .6, -.46); s.quadraticCurveTo(.4, -.2, .16, -.14); s.lineTo(-.14, -.14); s.closePath(); mesh(extrude(s, .05, .04, 3), steel, 0, .42, 0, axe); mesh(box(.05, .72, .06, .02), glow(GREEN, 1.2), .6, .4, 0, axe); }
  return axe;
}
// plain = nur die Maschine, ohne Blätter und fliegendes Beil
export function generator(plain) {
  const g = new T.Group(), core = new T.Group(); g.add(core);
  const iron = mat("#2b2140", { roughness: .5, metalness: .55, clearcoat: .4 }), dark = mat("#120c1c", { roughness: .6, metalness: .3 }), rust = mat("#5a32b0", { roughness: .5, metalness: .4 }), steel = mat("#c9bce6", { metalness: 1, roughness: .22 });
  for (const z of [-.75, .75]) mesh(box(4.1, .16, .2, .04), dark, 0, -1.72, z, core); for (const x of [-1.8, -.6, .6, 1.8]) mesh(box(.18, .1, 1.7, .03), dark, x, -1.6, 0, core);
  mesh(box(2.5, 1.05, 1.15, .1), iron, .1, -1, 0, core); mesh(box(2.6, .16, 1.25, .05), rust, .1, -.45, 0, core);
  mesh(box(.5, 1.5, 1.3, .08), rust, -1.55, -.82, 0, core); for (let i = 0; i < 8; i++) mesh(box(.06, .07, 1.1, .02), dark, -1.83, -1.35 + i * .15, 0, core); for (let i = 0; i < 7; i++) mesh(box(.42, .05, .04, .01), dark, -1.55, -1.3 + i * .15, .67, core);
  const pistons = [-.75, -.18, .39, .96].map(x => { mesh(new T.CylinderGeometry(.24, .26, .3, 32), dark, x, -.28, 0, core); const p = new T.Group(); p.position.x = x; core.add(p); mesh(new T.CylinderGeometry(.07, .07, .7, 20), steel, 0, 0, 0, p); mesh(new T.CylinderGeometry(.2, .2, .22, 32), mat(GREEN, { roughness: .25 }), 0, .4, 0, p); mesh(new T.TorusGeometry(.2, .025, 10, 32).rotateX(1.571), glow(GREEN, 1.3), 0, .4, 0, p); return p; });
  const wheel = new T.Group(); wheel.position.set(1.62, -.85, .1); core.add(wheel); mesh(new T.TorusGeometry(.62, .11, 18, 60).rotateY(1.571), dark, 0, 0, 0, wheel); mesh(new T.TorusGeometry(.5, .03, 10, 60).rotateY(1.571), glow(GREEN, 1.2), .08, 0, 0, wheel); for (let i = 0; i < 5; i++) { const b = mesh(box(.08, 1.1, .1, .03), steel, 0, 0, 0, wheel); b.rotation.x = i * .628; } mesh(new T.CylinderGeometry(.13, .13, .3, 24).rotateZ(1.571), rust, 0, 0, 0, wheel);
  [-.65, 0, .65].forEach((x, i) => { mesh(new T.CylinderGeometry(.17, .17, .06, 32).rotateX(1.571), steel, x, -.92, .59, core); mesh(new T.CircleGeometry(.14, 32), glow(i === 1 ? GREEN : LILAC, .9), x, -.92, .625, core); const n = mesh(box(.02, .12, .01, .004), dark, x, -.89, .64, core); n.rotation.z = i - .8; });
  const cable = (pts, m, r = .045) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 40, r, 10), m, 0, 0, 0, core);
  cable([[-1.2, -.5, .5], [-1.1, -.1, .75], [-.3, -.75, .9], [.5, -1.3, .75], [1.2, -1.2, .6]], mat(GREEN)); cable([[-1.4, -.2, -.3], [-1.5, .9, -.5], [-1.35, 1.7, -.5]], dark); cable([[1.1, -.5, -.5], [1.4, .2, -.7], [1.3, 1.7, -.5]], dark);
  // Lampenmast
  for (const x of [-1.35, 1.3]) mesh(new T.CylinderGeometry(.06, .08, 3.1, 16), dark, x, .35, -.5, core); mesh(box(3.3, .13, .13, .04), dark, 0, 1.85, -.5, core);
  const bulb = glow("#f1ffe6", 3), lamps = [-1.1, 0, 1.1].map(x => { const o = new T.Group(); o.position.set(x, 1.85, -.4); o.rotation.x = .3; core.add(o); mesh(new T.CylinderGeometry(.2, .4, .34, 32, 1, true).rotateX(-1.571), mat(VIOLET, { side: T.DoubleSide }), 0, 0, .15, o); mesh(new T.SphereGeometry(.2, 24, 16), bulb, 0, 0, .2, o); return o; });
  const halos = lamps.map(o => { const s = puff(GREEN, .7, o); s.position.z = .45; return s; });
  const fog = Array.from({ length: 12 }, (_, i) => puff(i % 3 ? "#6a35ea" : "#2f8a4a", .3, g)), smoke = Array.from({ length: 9 }, () => puff("#a78fe0", .3, core));
  mesh(new T.CylinderGeometry(.1, .1, .9, 20), dark, 1.45, -.1, -.35, core); mesh(new T.CylinderGeometry(.14, .12, .16, 20), steel, 1.45, .36, -.35, core);
  const sparks = Array.from({ length: 16 }, () => mesh(new T.IcosahedronGeometry(.035, 0), new T.MeshBasicMaterial({ color: "#d9ffcf" }), 0, 0, 0, core));
  const leaf = (() => { const s = new T.Shape(); s.moveTo(0, -.3); s.quadraticCurveTo(.2, 0, 0, .34); s.quadraticCurveTo(-.2, 0, 0, -.3); const q = new T.ShapeGeometry(s, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .7); q.computeVertexNormals(); return q; })();
  const fly = debris(g, plain ? 0 : 20, i => mesh(leaf, mat(["#2b2140", "#6a35ea", "#3fae45"][i % 3], { side: T.DoubleSide, roughness: .6 })), 23);
  // Beil der Huntress: fliegt von selbst und bei jedem Klick vorbei
  const axe = hatchet(); g.add(axe); axe.scale.x = -1; // Klinge zeigt in Flugrichtung, also nach links
  const trail = Array.from({ length: 14 }, () => puff(GREEN, 0, g)); let t0 = -4, now = 0; const path = p => [4.6 - p * 9.4, -.5 + Math.sin(p * Math.PI) * 1.5, 2.2 - p * 1.2];
  return { g, core, bulb, halos, pistons, wheel, size: 5.6, shake: .06, act() { t0 = now; }, bg: "#0b0716", glow: "#3d1a94", word: "#5e30d8", update(t, d) {
    now = t; if (t - t0 > 6) t0 = t; const a = (t - t0) / 1.15; axe.visible = !plain && a < 1; axe.position.set(...path(a)); { const u = a * 12.566; axe.rotation.set(.25, .35, u - .7 * Math.sin(u)); } trail.forEach((s, i) => { const p = a - i * .022; s.visible = !plain && p > 0 && p < 1; s.position.set(...path(p)); s.scale.setScalar(.75 - i * .04); s.material.opacity = .34 * (1 - i / 14); });
    core.rotation.set(.2, -.5 + Math.sin(t * .35) * .28 + d * 2, 0); core.position.set(Math.sin(t * 38) * .008, -.05 + Math.sin(t * 45) * .008, 0);
    pistons.forEach((p, i) => { p.position.y = .12 + Math.sin(t * 8 + i * 1.57) * .19; }); wheel.rotation.x = t * 5;
    const f = Math.sin(t * 1.7) > .93 || Math.sin(t * 2.9 + 1) > .97 ? .25 : 1; bulb.emissiveIntensity = 3 * f; halos.forEach(s => { s.material.opacity = .75 * f; s.scale.setScalar(1.7 + Math.sin(t * 9) * .06); });
    fog.forEach((s, i) => { s.position.set(Math.sin(t * .13 + i * 1.9) * 4.2 + d * 3, -1.75 + rnd(i) * .9, -1.6 + rnd(i + 5) * 3.6); s.scale.set(4 + rnd(i) * 2, 1.7, 1); });
    smoke.forEach((s, i) => { const p = (t * .35 + i / 9) % 1; s.position.set(1.45 + Math.sin(p * 5 + i) * .15 + p * .5, .5 + p * 1.9, -.35); s.scale.setScalar(.25 + p * 1.1); s.material.opacity = .4 * (1 - p); });
    sparks.forEach((s, i) => { const p = (t * .9 + i * .02) % 1.6; s.visible = p < .7; const a = i * 2.4; s.position.set(.95 + Math.cos(a) * p * 1.8, -.2 + p * (2 + rnd(i) * 1.5) - p * p * 5, .55 + Math.abs(Math.sin(a)) * p * 1.6); }); fly(t, d);
  } };
}

// ---------- Weltkugel ----------
const LAND = `000000000000000000000000000000
000000000000000000000000000000
00000001fe0ff80000000000000000
0000000fe3fffc00d0000018000000
0000192fc7fff80000002003800000
000018bec07ff800000201fff41000
03c003cbf83fe0000c0037ffffff80
87ffffffae3f80007fcff7ffffffff
03ffffffbc1c0600effffffffffffe
07fffff8300c0003dfffffffffff5c
0083fff83a000022cfffffffffe040
0000fffe3f0000209fffffffff80c0
00007fffbf80005ffffffffffff080
00001ffffc00001ffffffffffff000
00001ffffc00001ffd7bffffffd000
00001ffff800005df877ffffff9000
00001fffe000007073fbfffff60000
00001fffe000007097fbfffffa2000
00000fffc000003e00fffffff0c000
000007ff8000007f98fffffff90000
000001f0800000fffef7fffff80000
000000f0000001fffff8fffff00000
00000060400001ffff7f1fdfc00000
00000072080001ffff3e0f1e800000
0000001e000003ffffbc0e1f080000
00000003000003fffff00607000000
000000011d0001fffff80601000000
000000003f0000fffff80000040000
000000003fe00043fff00008300000
000000003fe00001ffe00006e00000
000000007ff80001ffc00002688000
000000007ffe0000ff800002007000
000000007fff0000ff800000c03800
000000003fff0000ff800000000000
000000001ffe0000ffc80000019000
000000000ffe0000ff98000007d800
0000000007fe0000ff1000000ff800
0000000007fc00007f3000003ffc00
000000000ff000007e0000003ffe00
000000000ff000007e0000003ffe00
000000000fe000003c0000001ffe00
000000000fc0000020000000103c00
000000001f80000000000000001c02
000000001e00000000000000000002
000000000c00000000000000000004
000000001c00000000000000000008
000000001800000000000000000000
000000001800000000000000000000
000000000000000000000000000000
000000000000000000000000000000
000000000000000000000000000000
000000000100000000000000000000
0000000004000000000f01fffff800
000000000e000002efffefffffffc0
0000102f4f0001fffffffffffffff0
001ffffff8001fffffffffffffffe0
023fffffc01c3fffffffffffffffc0
007fffffff3fffffffffffffffffe0
ffdfffffffffffffffffffffffffff
ffffffffffffffffffffffffffffff`.split("\n");
export function globe(plain) {
  const g = new T.Group(), tilt = new T.Group(), ball = new T.Group(), R = 2; g.add(tilt); tilt.rotation.z = -.38; tilt.add(ball);
  const at = (lat, lon, r = R) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new T.Vector3(Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(b) * r); };
  mesh(new T.SphereGeometry(R, 72, 48), mat("#24107a", { roughness: .42, clearcoat: .35, clearcoatRoughness: .4 }), 0, 0, 0, ball);
  const spots = [], up = new T.Vector3(0, 1, 0), N = 7600;
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, lon = (i * 137.50776) % 360 - 180, lat = Math.asin(y) * 180 / Math.PI, r = Math.min(59, Math.floor((90 - lat) / 3)), c = Math.min(119, Math.floor((lon + 180) / 3)); if (parseInt(LAND[r][c >> 2], 16) >> (3 - c % 4) & 1) spots.push(at(lat, lon, R + .02)); }
  const land = new T.InstancedMesh(new T.CylinderGeometry(.038, .042, .09, 6), mat("#ffffff", { roughness: .4, clearcoat: .5 }), spots.length), o = new T.Object3D(), col = new T.Color();
  spots.forEach((p, i) => { o.position.copy(p); o.quaternion.setFromUnitVectors(up, p.clone().normalize()); o.scale.set(1, .7 + rnd(i) * .9, 1); o.updateMatrix(); land.setMatrixAt(i, o.matrix); land.setColorAt(i, col.set(["#6df266", "#4fd64c", "#36b340", "#8cf77f"][Math.floor(rnd(i + 8) * 4)])); }); ball.add(land);
  // Nadeln an echten Orten, verbunden durch Flugbögen
  const pin = new T.LatheGeometry([[0, 0], [.03, .1], [.13, .32], [.17, .44], [.15, .56], [.08, .64], [0, .66]].map(p => new T.Vector2(...p)), 32);
  const places = [[52.5, 13.4], [40.7, -74], [-23.5, -46.6], [-33.9, 18.4], [28.6, 77.2], [35.7, 139.7], [-33.9, 151.2], [64.1, -21.9]].map(([a, b]) => at(a, b));
  const pins = places.map((p, i) => { const q = new T.Group(); q.position.copy(p); q.quaternion.setFromUnitVectors(up, p.clone().normalize()); ball.add(q); mesh(pin, mat(i % 2 ? WHITE : LILAC, { roughness: .15 }), 0, .06, 0, q); mesh(new T.SphereGeometry(.075, 20, 16), mat(BLACK), 0, .52, .1, q); const ring = mesh(new T.TorusGeometry(.16, .012, 8, 40).rotateX(1.571), new T.MeshBasicMaterial({ color: WHITE, transparent: true }), 0, .09, 0, q); return { q, ring }; });
  const arcs = places.map((a, i) => { const b = places[(i + 1) % places.length], mid = a.clone().add(b).normalize().multiplyScalar(R * (1.15 + a.distanceTo(b) * .16)), c = new T.QuadraticBezierCurve3(a, mid, b); mesh(new T.TubeGeometry(c, 48, .012, 6), new T.MeshBasicMaterial({ color: "#c9a6ff" }), 0, 0, 0, ball); return { c, dot: mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshBasicMaterial({ color: "#f1ffe6" }), 0, 0, 0, ball) }; });
  // Klick auf die Kugel wirft dort eine neue Nadel ab
  const sea = ball.children[0], drops = [], pinMat = mat(GREEN, { roughness: .12, emissive: GREEN, emissiveIntensity: .35 }); let now = 0, whirl = 0;
  const drop = p => { const q = new T.Group(); q.position.copy(p); q.quaternion.setFromUnitVectors(up, p.clone().normalize()); ball.add(q); const m = mesh(pin, pinMat, 0, 0, 0, q), ring = mesh(new T.TorusGeometry(.2, .02, 8, 40).rotateX(1.571), new T.MeshBasicMaterial({ color: GREEN, transparent: true }), 0, .08, 0, q); m.scale.setScalar(1.5); drops.push({ q, m, ring, t: now }); if (drops.length > 12) ball.remove(drops.shift().q); };
  const orbit = mesh(new T.TorusGeometry(2.75, .035, 12, 160).rotateX(1.571), mat(WHITE, { metalness: .8, roughness: .2 }), 0, 0, 0, tilt); for (let i = 0; i < 4; i++) { const a = i * 1.571; mesh(new T.ConeGeometry(.11, i ? .3 : .55, 4).rotateX(1.571), i ? mat(BLACK) : glow(GREEN, 1.4), Math.sin(a) * 2.75, 0, Math.cos(a) * 2.75, orbit).rotation.y = a; }
  const fly = debris(g, plain ? 0 : 14, i => { const m = mesh(pin, mat([GREEN, WHITE, BLACK][i % 3], { roughness: .2 })); m.scale.setScalar(.6 + rnd(i) * .8); return m; }, 31);
  return { g, size: 5.5, act(ray) { const h = ray.intersectObject(sea)[0]; if (h) drop(ball.worldToLocal(h.point.clone())); else whirl += 6.283; }, bg: "#3b169f", glow: "#7d48ff", word: "#9a70ff", update(t, d) {
    now = t; whirl *= .97; ball.rotation.y = -.35 + Math.sin(t * .22 + .2) * 1.7 + d * 3 + whirl; drops.forEach(({ m, ring, t: s }) => { const p = Math.min(1, (t - s) / .55), x = p - 1; m.position.y = .04 + (1 - (1 + 2.7 * x ** 3 + 1.7 * x ** 2)) * 2.4; const f = Math.max(0, (t - s - .3) / .9); ring.visible = f > 0 && f < 1; ring.scale.setScalar(.5 + f * 4); ring.material.opacity = 1 - f; }); orbit.rotation.set(.35, -t * .5, 0); tilt.position.y = Math.sin(t * .9) * .08;
    pins.forEach(({ q, ring }, i) => { const p = (t * .5 + i * .37) % 1; q.scale.setScalar(1 + Math.max(0, Math.sin(p * 6.283 * 2)) * Math.exp(-p * 5) * .6); ring.scale.setScalar(.6 + p * 2); ring.material.opacity = 1 - p; });
    arcs.forEach(({ c, dot }, i) => dot.position.copy(c.getPoint((t * .35 + i * .21) % 1))); fly(t, d);
  } };
}

// ---------- PC, der sich beim Scrollen zusammensetzt ----------
// Reihenfolge der Teile wie in CONFIG.setup: Gehäuse, Mainboard, Grafikkarte, Prozessor, Kühler, RAM, SSD, Netzteil
export function computer() {
  const g = new T.Group(), parts = [], fans = [], lit = [];
  const black = mat("#17111f", { roughness: .45 }), violet = mat("#5b28dc", { roughness: .35 }), steel = mat("#c9bce6", { metalness: 1, roughness: .25 }), pcb = mat("#1a1430", { roughness: .5 });
  const glass = new T.MeshPhysicalMaterial({ color: "#b99cff", transparent: true, opacity: .13, roughness: .03, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
  const lamp = (c, p) => { const m = glow(c, p); lit.push([m, p]); return m; }, green = lamp(GREEN, 1.6), lilac = lamp("#8a55ff", 1.8);
  const part = (dir, spin) => { const p = new T.Group(); g.add(p); parts.push({ p, dir: new T.Vector3(...dir), spin: new T.Vector3(...spin) }); return p; };
  const wing = mat("#3a2b5e", { roughness: .35 }), blade = extrude((() => { const s = new T.Shape(); s.moveTo(.1, -.04); s.quadraticCurveTo(.3, -.16, .44, -.06); s.quadraticCurveTo(.46, .1, .4, .17); s.quadraticCurveTo(.26, .06, .1, .06); s.closePath(); return s; })(), .012, .006, 2);
  const fan = (r, x, y, z, parent, m = green, frame = true) => {
    const f = new T.Group(), rot = new T.Group(); f.position.set(x, y, z); f.scale.setScalar(r / .5); parent.add(f); f.add(rot);
    if (frame) { const s = new T.Shape(); s.moveTo(-.54, -.54); s.lineTo(.54, -.54); s.lineTo(.54, .54); s.lineTo(-.54, .54); s.closePath(); const h = new T.Path(); h.absarc(0, 0, .49, 0, 6.283); s.holes.push(h); mesh(extrude(s, .14, .015, 2), black, 0, 0, 0, f); }
    mesh(new T.TorusGeometry(.485, .022, 10, 60), m, 0, 0, .08, f); mesh(new T.CylinderGeometry(.13, .13, .12, 30).rotateX(1.571), black, 0, 0, 0, rot); mesh(new T.TorusGeometry(.09, .012, 8, 30), m, 0, 0, .06, rot);
    for (let i = 0; i < 7; i++) { const b = mesh(blade, wing, 0, 0, 0, rot); b.rotation.set(.45, 0, i / 7 * 6.283, "ZXY"); } fuse(rot); rot.userData.keep = true; fuse(f); f.userData.keep = true; fans.push(rot); return f;
  };
  // Gehäuse
  const c = part([0, -.4, 0], [0, 2.6, 0]);
  // Grundriss wie beim echten H6 Flow: die Ecke hinter den drei Lüftern ist abgeschrägt und schließt bündig mit ihnen ab
  const plan = extrude(new T.Shape([[-1.42, -.92], [1.42, -.92], [1.42, .2], [.6, .92], [-1.42, .92]].map(q => new T.Vector2(...q))), .06, .03, 5).rotateX(-Math.PI / 2); mesh(plan, violet, 0, -1.72, 0, c); mesh(plan, violet, 0, 1.72, 0, c); mesh(box(2.02, 3.4, .06, .02), black, -.4, 0, -.92, c);
  { const w = .56, s = new T.Shape([[-w, -1.69], [w, -1.69], [w, 1.69], [-w, 1.69]].map(q => new T.Vector2(...q))); for (let i = 0; i < 3; i++) { const h = new T.Path(); h.absarc(-.058 * -1, 1.06 - i * 1.02, .43, 0, 7); s.holes.push(h); } const wall = new T.Group(); wall.position.set(1.029, 0, -.581); wall.rotation.y = -.72; c.add(wall); mesh(extrude(s, .03, .006, 2), black, 0, 0, 0, wall); for (let i = 0; i < 3; i++) for (let k = -4; k < 5; k++) mesh(box(Math.sqrt(.43 ** 2 - (k * .09) ** 2) * 2, .012, .012, .004), steel, .058, 1.06 - i * 1.02 + k * .09, -.012, wall); } mesh(box(.06, 3.4, 1.8, .02), black, -1.41, 0, 0, c);
  { const s = new T.Shape([[-1.36, .84], [.3, .84], [1.12, .1], [1.12, -.74], [-1.36, -.74]].map(q => new T.Vector2(...q))), h = new T.Path(); h.absellipse(.3, .5, .17, .1, 0, 7, false, -.7); s.holes.push(h); const m = mesh(extrude(s, .04, .008, 2), black, 0, -1.02, 0, c); m.rotation.x = -Math.PI / 2; const ring = mesh(new T.TorusGeometry(.14, .022, 10, 40), pcb, .3, -.99, -.5, c); ring.rotation.set(Math.PI / 2, 0, .7); ring.scale.set(1.25, .8, 1); } mesh(box(2.44, .025, .03, .01), lilac, -.12, -1.02, .76, c); mesh(box(2.86, .02, .02, .005), green, 0, -1.65, .94, c);
  mesh(box(.07, 3.36, .07, .02), black, -1.38, 0, .88, c); // vorne rechts stößt Glas an Glas, wie beim echten H6 Flow
  for (const [x, z] of [[-1.1, -.65], [.4, -.65], [-1.1, .65], [1.1, .65]]) mesh(new T.CylinderGeometry(.13, .1, .14, 24), black, x, -1.85, z, c);
  for (let i = 0; i < 3; i++) { const f = fan(.44, 1, 1.06 - i * 1.02, -.46, c, i % 2 ? lilac : green); f.rotation.y = -.72; } const back = fan(.42, -1.32, 1, -.2, c, lilac); back.rotation.y = Math.PI / 2;
  const side = mesh(new T.PlaneGeometry(2.74, 3.32), glass, 0, 0, .93, c), front = mesh(new T.PlaneGeometry(1.12, 3.32).rotateY(Math.PI / 2), glass, 1.44, 0, .365, c);
  // Mainboard
  const b = part([-.6, 1.2, 4.2], [-.5, .8, .3]);
  mesh(box(1.75, 2, .05, .02), pcb, -.35, .55, -.84, b); mesh(box(.3, .8, .22, .05), violet, -1.02, 1, -.72, b); mesh(box(.75, .24, .2, .05), violet, -.42, 1.4, -.72, b); mesh(box(.5, .4, .1, .04), violet, .2, -.2, -.78, b); mesh(box(.42, .42, .05, .01), steel, -.42, .85, -.8, b);
  for (let i = 0; i < 2; i++) mesh(box(1.15, .06, .09, .02), i ? black : steel, -.45, 0 - i * .3, -.79, b); for (let i = 0; i < 4; i++) mesh(box(.04, .95, .08, .01), black, .06 + i * .1, .92, -.79, b);
  mesh(box(.02, .7, .02, .005), green, -.86, 1, -.63, b); mesh(box(.36, .02, .02, .005), green, .2, -.2, -.725, b); mesh(box(.2, .52, .1, .02), black, .44, .28, -.78, b); mesh(box(.06, .24, .08, .01), black, -.83, .27, -.775, b); mesh(new T.CylinderGeometry(.03, .03, .06, 16).rotateX(Math.PI / 2), steel, -.07, .27, -.785, b);
  // Grafikkarte
  // steckt waagerecht im oberen Steckplatz, die Lüfter zeigen nach unten
  const v = part([2.6, -.8, 3.6], [.4, -1.2, .4]), gx = -.4;
  mesh(box(1.84, .34, 1.02, .07), black, gx, -.22, -.22, v); mesh(box(1.86, .035, 1.06, .012), pcb, gx, -.03, -.24, v); mesh(box(.95, .05, .12, .01), steel, -.45, -.01, -.79, v); mesh(box(.03, .5, 1.02, .01), steel, -1.325, -.2, -.24, v);
  for (let i = 0; i < 5; i++) { const w = mesh(box(.05, .012, .6, .004), violet, gx - .62 + i * .09, -.008, -.2, v); w.rotation.y = .5; }
  mesh(box(1.72, .03, .02, .008), lilac, gx, -.345, .29, v); { const t = document.createElement("canvas"); t.width = 512; t.height = 96; const x = t.getContext("2d"); x.font = "900 84px Anybody, sans-serif"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText("RADEON", 8, 52); const q = new T.CanvasTexture(t), m = new T.MeshStandardMaterial({ color: "#000", emissive: "#cbb5ff", emissiveMap: q, alphaMap: q, transparent: true, emissiveIntensity: 1.6 }); lit.push([m, 1.6]); mesh(new T.PlaneGeometry(.92, .1725), m, gx - .3, -.19, .292, v); }
  mesh(box(.5, .16, .02, .01), violet, gx + .58, -.19, .285, v); for (let i = 0; i < 3; i++) { const f = fan(.27, gx - .59 + i * .59, -.385, -.22, v, green, false); f.rotation.x = Math.PI / 2; }
  // Prozessor
  const u = part([-1.2, 2.6, 3.2], [1.6, 1.2, 1.6]); mesh(box(.36, .36, .04, .01), mat("#1c8a36"), -.42, .85, -.765, u); mesh(box(.29, .29, .05, .03), steel, -.42, .85, -.735, u); mesh(box(.12, .12, .01, .004), green, -.42, .85, -.706, u);
  // Kühler
  // Turm steht auf dem Prozessor, der Lüfter bläst nach hinten zum Gehäuselüfter
  const k = part([-2.4, 1.6, 3.4], [.8, -1.4, .2]), pipe = mat(LILAC, { metalness: 1, roughness: .2 }); mesh(box(.44, .44, .08, .02), steel, -.42, .85, -.67, k);
  for (let i = 0; i < 15; i++) mesh(box(.42, .84, .02, .006), i % 5 === 2 ? violet : steel, -.45, .86, -.5 + i * .052, k); for (const x of [-.57, -.45, -.33]) for (const y of [.62, 1.1]) { mesh(new T.CylinderGeometry(.026, .026, .82, 12).rotateX(Math.PI / 2), pipe, x, y, -.12, k); mesh(new T.CylinderGeometry(.026, .026, .3, 12), pipe, x, .85 + (y - .86) * .55, -.6, k); }
  mesh(box(.46, .88, .05, .02), black, -.45, .86, .27, k); mesh(box(.02, .66, .02, .005), lilac, -.59, .86, .295, k); mesh(box(.02, .66, .02, .005), lilac, -.31, .86, .295, k); { const f = fan(.38, -.16, .86, -.13, k, lilac); f.rotation.y = Math.PI / 2; }
  // Arbeitsspeicher
  const r = part([1.6, 3, 1.6], [.4, .3, -.9]); for (let i = 0; i < 2; i++) { mesh(box(.055, .9, .3, .012), black, .16 + i * .2, .92, -.62, r); mesh(box(.06, .88, .06, .02), i ? green : lilac, .16 + i * .2, .92, -.45, r); }
  // SSD
  const s = part([2.8, .6, 2.4], [2, .6, 1]); mesh(box(.72, .19, .03, .008), mat("#1f56c9"), -.45, .27, -.75, s); for (let i = 0; i < 3; i++) mesh(box(.15, .13, .03, .008), black, -.66 + i * .21, .27, -.73, s); mesh(box(.72, .015, .035, .004), green, -.45, .37, -.75, s);
  // Netzteil
  const n = part([-3, -1.4, 2.6], [.2, 1.4, .4]); mesh(box(1.15, .5, 1.25, .05), black, -.75, -1.39, .02, n); mesh(box(.9, .3, .02, .01), violet, -.75, -1.39, .655, n); mesh(box(.5, .05, .025, .01), green, -.75, -1.39, .665, n);
  // Kabel: durch den Durchlass nach oben, Enden stecken in Mainboard und Grafikkarte
  const cordMeshes = [], wire = mat(GREEN, { roughness: .4 }), cable = (pts, ox, oy, oz) => { for (let i = -1; i < 2; i++) cordMeshes.push(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0] + i * ox, p[1] + i * oy, p[2] + i * oz))), 48, .021, 8), wire, 0, 0, 0, n)); }, plugs = [];
  cable([[-.2, -1.4, -.2], [.08, -1.38, -.36], [.24, -1.18, -.52], [.28, -.95, -.55], [.5, -.45, -.62], [.62, .05, -.58], [.58, .28, -.6], [.46, .3, -.72]], .012, .05, 0); plugs.push(mesh(box(.14, .34, .1, .02), pcb, .45, .3, -.7, n));
  cable([[-.2, -1.45, .02], [.12, -1.42, -.2], [.3, -1.2, -.42], [.36, -.95, -.45], [.62, -.66, -.3], [.68, -.36, -.16], [.5, -.2, -.12]], 0, .012, .048); plugs.push(mesh(box(.1, .1, .2, .02), pcb, .53, -.2, -.12, n));
  // LED-Streifen: grün-violette Welle rund um den Innenraum
  const spots = [], strip = (a, b, n) => { for (let i = 0; i < n; i++) spots.push(new T.Vector3(...a).lerp(new T.Vector3(...b), (i + .5) / n)); };
  strip([-1.34, -1.62, -.86], [-1.34, 1.62, -.86], 30); strip([-1.34, 1.63, -.86], [.54, 1.63, -.86], 18); strip([.6, 1.63, -.82], [1.36, 1.63, -.16], 10); strip([1.4, 1.62, -.13], [1.4, -1.62, -.13], 30); strip([-1.32, 1.635, .84], [1.36, 1.635, .84], 28); strip([1.36, 1.635, .84], [1.36, 1.635, -.1], 10); strip([.6, -1.635, -.82], [1.36, -1.635, -.16], 10); strip([1.36, -1.635, -.1], [1.36, -1.635, .84], 10); strip([1.36, -1.635, .84], [-1.32, -1.635, .84], 28);
  const led = new T.InstancedMesh(box(.062, .062, .035, .01), new T.MeshBasicMaterial({ toneMapped: false }), spots.length), M = new T.Matrix4(), hue = new T.Color(), cG = new T.Color("#5dff50"), cV = new T.Color("#7a2dff"); spots.forEach((p, i) => { led.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z)); led.setColorAt(i, cG); }); led.frustumCulled = false; c.add(led);
  const inside = [["#6df266", -.9, 1.3, .3], ["#8a55ff", .9, -.7, .5]].map(([q, x, y, z]) => { const l = new T.PointLight(q, 0, 5); l.position.set(x, y, z); c.add(l); return l; });
  // Figur auf der Netzteilabdeckung
  const hero = pirate(); g.add(hero.g);

  // Jedes Teil fliegt erst vor seinen Platz und schiebt sich dann gerade hinein. Der Ablauf läuft nach Zeit, damit beim Anhalten nichts halb eingebaut hängen bleibt.
  side.userData.keep = front.userData.keep = true; for (const l of cordMeshes) l.userData.keep = true; plugs.forEach(q => { q.userData.keep = true; }); parts.forEach(q => fuse(q.p));
  let power = 0, end = 0, flash = 0, speed = .5; const want = parts.map(() => false), go = parts.map(() => 0), ease = x => x * x * (3 - 2 * x), soft = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  return { g, size: 4.5, all() { parts.forEach(q => { q.p.visible = true; }); hero.g.visible = side.visible = front.visible = true; plugs.forEach(q => { q.visible = true; }); }, act() { hero.punch(); flash = 1; }, update(t, ps, dt) {
    const n = parts.length, now = dt >= 1; let behind = 0;
    for (let i = 0; i < n; i++) { const q = ps[i] ?? 1; if (q > .4) want[i] = true; else if (q < .15) want[i] = false; if (want[i] !== go[i] > .5) behind++; }
    speed += (.5 + Math.max(0, behind - 1) * .09 - speed) * (1 - Math.exp(-dt * 2)); const pace = dt * speed;
    for (let i = 0; i < n; i++) go[i] = now ? +want[i] : want[i] ? (i && go[i - 1] < .6 ? go[i] : Math.min(1, go[i] + pace)) : (go[i + 1] > .45 || end > .02 ? go[i] : Math.max(0, go[i] - pace * 1.4));
    const full = go.every(x => x >= 1) && want.every(Boolean); end = now ? +full : Math.min(1, Math.max(0, end + (full ? dt * .42 : -dt * 1.8)));
    parts.forEach(({ p, dir, spin }, i) => {
      const a = go[i]; p.visible = a > .001; if (!i) { const e = 1 - soft(a); p.position.copy(dir).multiplyScalar(e); p.rotation.set(spin.x * e, spin.y * e, spin.z * e); p.scale.setScalar(.5 + .5 * (1 - e)); return; }
      // Seitlich heranschweben und Hineinschieben gehen fließend ineinander über, am Platz wird es ganz sanft langsamer
      const e = 1 - soft(a / .74), slot = soft((a - .44) / .56), wait = 1.9, arc = Math.sin(Math.min(1, a / .74) * Math.PI) * .12;
      p.position.set(dir.x * e, dir.y * e + arc * e, (wait + (dir.z - wait) * e) * (1 - slot)); p.rotation.set(spin.x * e * .7, spin.y * e * .7, spin.z * e * .7); p.scale.setScalar(.35 + .65 * soft(a / .4));
    });
    // Zum Schluss: Kabel stecken, Figur springt hinein, Glas schließt, alles geht an
    const at = (a, b) => ease(Math.min(1, Math.max(0, (end - a) / (b - a)))), plug = at(0, .3), hop = at(.22, .5), shut = at(.45, .68), on = end > .66 ? 1 : 0;
    cordMeshes.forEach(({ geometry: q }) => { q.setDrawRange(0, Math.floor(plug * 48) * 48); }); plugs.forEach(q => { q.visible = plug > .97; });
    hero.g.visible = hop > .001; hero.g.position.set(.72, -.995 + Math.sin(hop * Math.PI) * .5, .46 + (1 - hop) * 2.2); hero.g.scale.setScalar(Math.min(1, hop * 3) * .97); hero.update(t, dt);
    side.visible = front.visible = shut > .001; side.position.z = .93 + (1 - shut) * 1.1; front.position.x = 1.44 + (1 - shut) * 1.1; glass.opacity = .13 * shut;
    power += (on - power) * (now ? 1 : 1 - Math.exp(-dt * 2.6)); flash *= Math.exp(-dt * 2.2);
    fans.forEach((f, i) => { f.rotation.z -= Math.min(dt, .1) * (.6 + power * (13 + i % 3)); });
    lit.forEach(([m, p], i) => { m.emissiveIntensity = p * (.2 + power * (.85 + Math.sin(t * 2.6 + i * 2) * .22) + flash * .8); });
    const bright = go[0] * (.42 + power * .58) + flash * .6; spots.forEach((_, i) => { const w = .5 + .5 * Math.sin(i * .11 - t * (1.4 + power * 1.8)), pulse = .72 + .28 * Math.sin(i * .37 - t * 4.2); hue.lerpColors(cG, cV, w * w * (3 - 2 * w)).multiplyScalar(bright * pulse); led.setColorAt(i, hue); }); led.instanceColor.needsUpdate = true;
    inside.forEach((l, i) => { l.intensity = (power * (5 + Math.sin(t * 1.7 + i * 3) * 1.5) + flash * 8); });
    return power;
  } };
}

// Lachende Luffy-Figur in Weiß, nach Boss' Vorlage aus Grundformen gebaut
function pirate() {
  const g = new T.Group(), body = new T.Group(), top = new T.Group(), head = new T.Group(); g.add(body);
  const V3 = p => new T.Vector3(...p), skin = mat("#eeb083", { roughness: .5, clearcoat: .35 }), white = mat("#f1eef7", { roughness: .5, clearcoat: .3 }), fluff = mat("#ffffff", { roughness: .75, clearcoat: 0 }), purple = mat("#6b3bd6", { roughness: .45 }), gold = mat("#e8b93c", { metalness: .7, roughness: .3 }), tan = mat("#cf9f63", { roughness: .7, clearcoat: 0 }), groove = mat("#a97a43", { roughness: .8 }), ink = mat("#140d18"), scar = mat("#c97a62", { roughness: .6 });
  const ball = (r, m, p, parent, sc) => { const o = mesh(new T.SphereGeometry(r, 26, 20), m, ...p, parent); if (sc) o.scale.set(...sc); return o; };
  const limb = (a, b, r1, r2, m, parent) => { const p = V3(a), q = V3(b), o = mesh(new T.CylinderGeometry(r2, r1, p.distanceTo(q), 24), m, 0, 0, 0, parent); o.position.copy(p).lerp(q, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()); ball(r1, m, a, parent); ball(r2, m, b, parent); return o; };
  const tube = (pts, r, m, parent, close) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V3), close), pts.length * 12, r, 12, close), m, 0, 0, 0, parent);
  // Flauschiger Saum: Ring aus kleinen Wolken quer zur Richtung
  const cuff = (at, dir, r, n, size, parent) => { const c = new T.Group(); c.position.set(...at); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), V3(dir).normalize()); parent.add(c); for (let i = 0; i < n; i++) { const a = i / n * 6.283; ball(size * (.85 + rnd(i + n) * .35), fluff, [Math.cos(a) * r, (rnd(i * 3) - .5) * size * .5, Math.sin(a) * r], c); } };
  mesh(new T.CylinderGeometry(.27, .29, .05, 56), ink, 0, .025, 0, g); mesh(new T.TorusGeometry(.275, .011, 10, 64).rotateX(Math.PI / 2), glow(GREEN, 1.5), 0, .05, 0, g);
  // Sitzt nach hinten gelehnt, ein Bein angewinkelt, eins in die Luft gestreckt
  body.position.y = .05; ball(.115, white, [0, .11, -.02], body, [1.15, .9, 1]);
  const foot = parent => { const f = new T.Group(), sole = new T.Shape(); parent.add(f); sole.moveTo(-.036, -.075); sole.quadraticCurveTo(0, -.108, .036, -.075); sole.quadraticCurveTo(.034, -.01, .054, .055); sole.quadraticCurveTo(.05, .118, 0, .12); sole.quadraticCurveTo(-.05, .118, -.054, .055); sole.quadraticCurveTo(-.034, -.01, -.036, -.075);
    mesh(extrude(sole, .018, .006, 3), tan, 0, 0, 0, f); for (let i = 0; i < 9; i++) { const y = -.068 + i * .02; mesh(box(i < 5 ? .056 : .08, .005, .006, .002), groove, 0, y, .016, f); }
    ball(.05, skin, [0, .02, -.04], f, [.92, 1.75, .8]); ball(.044, skin, [0, -.055, -.045], f); for (let i = 0; i < 5; i++) ball(.017 - i * .0014, skin, [-.036 + i * .0185, .122 - Math.abs(i - 1) * .006, -.018], f); tube([[-.05, .03, -.012], [-.034, .066, -.074], [0, .092, -.07], [.034, .066, -.074], [.05, .03, -.012]], .009, ink, f); return f; };
  const legA = new T.Group(), legB = new T.Group(); legA.position.set(-.075, .12, .02); legB.position.set(.08, .12, .02); body.add(legA, legB);
  limb([0, 0, 0], [-.13, .13, .14], .09, .082, white, legA); cuff([-.135, .128, .152], [-.5, -.25, .8], .066, 11, .036, legA); limb([-.13, .13, .14], [-.165, .035, .225], .045, .036, skin, legA); const fa = foot(legA); fa.position.set(-.17, .05, .285); fa.rotation.set(-.12, -.28, .22); fa.scale.setScalar(1.12);
  limb([0, 0, 0], [.2, .1, .12], .09, .08, white, legB); cuff([.215, .108, .128], [.85, .4, .4], .065, 11, .036, legB); limb([.2, .1, .12], [.41, .2, .19], .044, .035, skin, legB); const fb = foot(legB); fb.position.set(.475, .245, .235); fb.rotation.set(-.15, .75, -.3); fb.scale.setScalar(1.12);
  // Lila Schärpe mit langem Ende bis zum Boden
  const belt = mesh(new T.TorusGeometry(.107, .03, 14, 40).rotateX(Math.PI / 2), purple, 0, .165, -.035, body); belt.rotation.x = -.3; tube([[.09, .16, .04], [.17, .11, 0], [.2, .05, -.06], [.235, .015, -.1]], .026, purple, body); for (const a of [-.5, 0, .5]) limb([.225, .02, -.09], [.225 + Math.cos(a) * .075, .012, -.09 - Math.sin(a) * .08], .02, .01, purple, body);
  // Oberkörper mit offener Jacke
  top.position.set(0, .16, -.035); top.rotation.x = -.36; body.add(top); limb([0, 0, 0], [0, .19, 0], .095, .1, skin, top); ball(.056, skin, [-.042, .165, .068], top, [1, .75, .6]); ball(.056, skin, [.042, .165, .068], top, [1, .75, .6]); for (const a of [-.75, .75]) { const x = mesh(box(.105, .008, .008, .003), scar, 0, .135, .1, top); x.rotation.z = a; }
  const coat = new T.MeshPhysicalMaterial({ color: "#f1eef7", roughness: .5, clearcoat: .3, side: T.DoubleSide }); mesh(new T.LatheGeometry([[.13, -.02], [.138, .04], [.138, .12], [.122, .19], [.07, .235], [.055, .25]].map(p => new T.Vector2(...p)), 44, .55, Math.PI * 2 - 1.1), coat, 0, 0, 0, top); for (const x of [-1, 1]) for (const y of [.03, .08, .13]) ball(.014, gold, [x * .085, y, .113], top); for (const x of [-1, 1]) tube([[x * .072, -.015, .112], [x * .076, .1, .116], [x * .064, .19, .102], [x * .04, .235, .06]], .011, white, top);
  // Strohhut hängt auf dem Rücken
  const straw = new T.MeshPhysicalMaterial({ color: "#eab944", roughness: .6, side: T.DoubleSide }), hat = new T.Group(); hat.position.set(-.09, .15, -.16); hat.rotation.set(-1.35, 0, .3); top.add(hat); mesh(new T.LatheGeometry([[.1, 0], [.16, -.004], [.2, -.012], [.206, -.006], [.16, .008], [.1, .012]].map(p => new T.Vector2(...p)), 50), straw, 0, 0, 0, hat); const cap = mesh(new T.SphereGeometry(.108, 34, 18, 0, 7, 0, Math.PI / 2), straw, 0, 0, 0, hat); cap.scale.y = .8; mesh(new T.CylinderGeometry(.11, .112, .03, 40), mat("#d4202c"), 0, .018, 0, hat);
  // Kopf: weit offener, lachender Mund
  head.position.set(0, .24, .005); head.rotation.x = .1; top.add(head); limb([0, -.02, 0], [0, .04, 0], .04, .04, skin, head); ball(.148, skin, [0, .15, 0], head, [.98, 1, .95]); for (const x of [-1, 1]) ball(.03, skin, [x * .145, .135, 0], head, [.5, 1, .8]);
  const R = .1455, onto = (shape, lift, m) => { const q = new T.ShapeGeometry(shape, 26), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sqrt(Math.max(.0001, R * R - x * x * 1.04 - y * y)) * .95 + lift); } q.computeVertexNormals(); m.side = T.DoubleSide; return mesh(q, m, 0, .15, 0, head); };
  const mouth = k => { const s = new T.Shape(); s.moveTo(-.07 * k, -.028 + .008 * (k - 1)); s.quadraticCurveTo(0, -.012 * (2 - k), .07 * k, -.028 + .008 * (k - 1)); s.bezierCurveTo(.082 * k, -.08 * k, .045 * k, -.118 * k, 0, -.118 * k); s.bezierCurveTo(-.045 * k, -.118 * k, -.082 * k, -.08 * k, -.07 * k, -.028 + .008 * (k - 1)); return s; };
  onto(mouth(1.12), .009, mat("#1a0f16")); onto(mouth(1), .0125, mat("#7d1426", { roughness: .5 })); const row = new T.Shape(); row.moveTo(-.066, -.03); row.quadraticCurveTo(0, -.014, .066, -.03); row.quadraticCurveTo(.066, -.046, .058, -.053); row.quadraticCurveTo(0, -.038, -.058, -.053); row.quadraticCurveTo(-.066, -.046, -.066, -.03); onto(row, .016, mat("#ffffff", { roughness: .3 })); ball(.036, mat("#ec7f8c", { roughness: .4 }), [0, .058, .107], head, [1.05, .55, .45]); ball(.017, skin, [0, .148, .143], head);
  for (const x of [-1, 1]) { const b = tube([[x * .025, .222, .124], [x * .06, .243, .118], [x * .095, .232, .1]], .011, fluff, head); b.scale.z = 1.02; }
  // Haare wie weiße Flammen
  const curl = new T.LatheGeometry(new T.SplineCurve([[0, -.055], [.034, -.045], [.052, -.012], [.047, .03], [.03, .075], [.012, .112], [.002, .125]].map(p => new T.Vector2(...p))).getPoints(20), 20), up = new T.Vector3(0, 1, 0); for (let i = 0; i < 46; i++) { const y = 1 - i / 45 * 1.32, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > .42 && d.y < .62) continue; const o = mesh(curl, fluff, d.x * .142, .158 + d.y * .142, d.z * .135, head); o.quaternion.setFromUnitVectors(up, d.clone().add(new T.Vector3((rnd(i) - .5) * .7, .55, -.12 + (rnd(i + 7) - .5) * .5)).normalize()); o.scale.setScalar(.82 + rnd(i + 3) * .5); }
  // Wolkenschal schwebt um Schultern und Kopf
  const cloud = new T.Group(); top.add(cloud); const path = new T.CatmullRomCurve3([[-.3, .02, .06], [-.37, .1, -.02], [-.31, .2, -.1], [-.2, .3, -.17], [0, .33, -.2], [.2, .33, -.17], [.31, .25, -.08], [.36, .32, .02], [.29, .37, .06]].map(V3)), puffs = new T.InstancedMesh(new T.SphereGeometry(1, 22, 16), fluff, 40), PM = new T.Matrix4(), spot = []; puffs.frustumCulled = false; cloud.add(puffs); for (let i = 0; i < 40; i++) { const k = i / 39, p = path.getPoint(k); spot.push([p.x + (rnd(i + 2) - .5) * .03, p.y + (rnd(i + 5) - .5) * .035, p.z + (rnd(i + 8) - .5) * .03, .036 + Math.sin(k * Math.PI) * .018 + rnd(i) * .014]); }
  // Eine Hand vor den Augen, eine auf dem Bauch
  const hand = (parent, m) => { const h = new T.Group(); parent.add(h); mesh(box(.07, .076, .034, .016), m, 0, 0, 0, h); for (let i = 0; i < 4; i++) limb([.03, .028 - i * .0185, 0], [.088 - Math.abs(i - 1.4) * .007, .029 - i * .019, -.012], .0115, .0098, m, h); limb([-.01, -.03, .005], [.03, -.056, .012], .0125, .01, m, h); return h; };
  const armA = new T.Group(), armB = new T.Group(); top.add(armA, armB); limb([-.115, .18, 0], [-.235, .27, .06], .058, .062, white, armA); limb([-.235, .27, .06], [-.15, .4, .13], .06, .052, white, armA); cuff([-.142, .408, .137], [.55, .75, .4], .042, 9, .026, armA); limb([-.14, .41, .138], [-.09, .428, .158], .029, .027, skin, armA); const ha = hand(armA, skin); ha.position.set(-.045, .428, .168); ha.rotation.set(-.06, .12, -.06); ha.scale.setScalar(1.22);
  limb([.115, .18, 0], [.205, .07, .03], .058, .06, white, armB); cuff([.202, .062, .036], [-.6, -.4, .6], .045, 9, .027, armB); limb([.2, .06, .036], [.085, .045, .125], .032, .027, skin, armB); const hb = hand(armB, skin); hb.position.set(.05, .05, .128); hb.rotation.set(0, .35, Math.PI - .1); hb.scale.setScalar(1.05);
  for (const q of [legA, legB, head, armB, cloud, top, body]) { fuse(q); q.userData.keep = true; } fuse(g); g.rotation.y = .42; let hit = 9; return { g, punch() { if (hit > 1) hit = 0; }, update(t, dt) {
    hit += Math.min(dt, .1); const j = Math.min(1, hit / .95), wild = hit < 2.2 ? 1 - hit / 2.2 : 0;
    // Lachanfälle kommen in Wellen, ein Klick löst einen großen aus
    const wave = Math.max(0, Math.sin(t * .8)) ** 2 * .75 + .25 + wild, ha2 = Math.sin(t * 13) * wave; top.rotation.x = -.36 + ha2 * .022 - wild * .08; top.position.y = .16 + Math.abs(ha2) * .006; head.rotation.set(.1 - wave * .09 + ha2 * .02, Math.sin(t * .9) * .06, Math.sin(t * 1.3) * .05);
    legB.rotation.set(0, 0, Math.sin(t * 2.6) * .05 * wave + wild * Math.sin(t * 15) * .16); legA.rotation.set(Math.sin(t * 2.6 + 2) * .04 * wave + wild * Math.sin(t * 15 + 2) * .12, 0, 0); armB.position.z = Math.abs(ha2) * .006;
    spot.forEach(([x, y, z, q], i) => { const w = q * (1 + Math.sin(t * 2.2 - i * .45) * .12); puffs.setMatrixAt(i, PM.makeScale(w, w, w).setPosition(x, y, z)); }); puffs.instanceMatrix.needsUpdate = true; cloud.position.y = Math.sin(t * 1.5) * .012;
    const h = Math.sin(j * Math.PI) * (j < 1 ? 1 : 0), land = hit > .95 && hit < 1.5 ? Math.sin((hit - .95) / .55 * Math.PI * 2) * (1 - (hit - .95) / .55) * .14 : 0; body.position.y = .05 + h * .24; body.rotation.y = j < 1 ? (j * j * (3 - 2 * j)) * Math.PI * 2 : 0; body.scale.set(1 + land - h * .05, 1 - land + h * .08, 1 + land - h * .05);
  } };
}

// ---------- Basis: baut sich Teil für Teil auf, der Hubschrauber bringt Nachschub ----------
function outpost() {
  const g = new T.Group(), core = new T.Group(); g.add(core);
  const still0 = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dark = mat("#171022", { roughness: .55, metalness: .35 }), steel = mat("#c9bce6", { metalness: 1, roughness: .25 }), violet = mat("#6a35ea"), deep = mat("#3b1f8c", { roughness: .45 }), green = mat(GREEN), lamp = glow(GREEN, 1.5), sand = mat("#8f7ac2", { roughness: .95, clearcoat: 0 });
  // Drahtkorb mit Sandfüllung
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = cv.height = 256; x.fillStyle = "#c9b8ec"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? "rgba(70,40,140,.10)" : "rgba(255,255,255,.12)"; x.fillRect(rnd(i) * 256, rnd(i + 7) * 256, 10 + rnd(i + 3) * 22, 3); }
  x.strokeStyle = "#35215f"; x.lineWidth = 5; for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(i * 42.6, 0); x.lineTo(i * 42.6, 256); x.moveTo(0, i * 42.6); x.lineTo(256, i * 42.6); x.stroke(); } x.lineWidth = 16; x.strokeRect(0, 0, 256, 256);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const cloth = new T.MeshStandardMaterial({ map: tex, roughness: .8 }), U1 = .64, crate = new T.BoxGeometry(U1 - .03, U1 * .92, U1 - .03), fill = new T.SphereGeometry(.3, 18, 8, 0, 6.283, 0, 1.571).scale(.95, .35, .95);
  mesh(box(5, .3, 4, .14), deep, 0, -.16, 0, core); mesh(box(5.04, .05, 4.04, .02), lamp, 0, -.2, 0, core); mesh(box(4.7, .04, 3.7, .02), mat("#4c2ba6", { roughness: .9, clearcoat: 0 }), 0, .0, 0, core);
  const parts = [], part = (px, py, pz, build) => { const p = new T.Group(); core.add(p); build(p); parts.push({ p, home: new T.Vector3(px, py, pz) }); return p; };
  const hesco = (cx, cz, h = 0) => part(cx, .32 + h * .6, cz, p => { mesh(crate, cloth, 0, 0, 0, p); mesh(fill, sand, 0, .28, 0, p); });
  const X = [-1.95, -1.3, -.65, 0, .65, 1.3, 1.95], Z = [-.98, -.33, .32];
  X.forEach(v => hesco(v, -1.62)); Z.forEach(v => { hesco(-1.95, v); hesco(1.95, v); });
  [-1.95, -1.3, 1.3, 1.95].forEach(v => hesco(v, .97)); [-1.95, 0, .65, 1.95].forEach(v => hesco(v, -1.62, 1)); [-1.95, 1.95].forEach(v => hesco(v, .97, 1));
  // Tor aus Stahl
  const doors = []; part(0, 0, .97, p => { for (const v of [-.88, .88]) { mesh(box(.14, 1.25, .16, .03), dark, v, .62, 0, p); mesh(box(.16, .08, .18, .02), lamp, v, 1.28, 0, p); } for (const v of [-1, 1]) { const d = new T.Group(); d.position.set(v * .8, .52, 0); p.add(d); mesh(box(.76, .86, .07, .02), steel, -v * .39, 0, 0, d); for (const y of [-.25, .25]) mesh(box(.7, .07, .1, .02), violet, -v * .39, y, 0, d); const b = mesh(box(.86, .06, .09, .02), violet, -v * .39, 0, 0, d); b.rotation.z = v * .6; doors.push([d, v]); } });
  // Wachturm mit Scheinwerfer
  const spot = new T.Group(); part(-1.25, 0, -.85, p => { for (const a of [-.34, .34]) for (const b of [-.34, .34]) mesh(new T.CylinderGeometry(.045, .055, 1.9, 12), dark, a, .95, b, p); for (const y of [.55, 1.2]) for (const b of [-.34, .34]) { const r = mesh(box(.86, .05, .05, .01), dark, 0, y, b, p); r.rotation.z = y > 1 ? .6 : -.6; } mesh(box(1, .09, 1, .03), violet, 0, 1.9, 0, p); for (const [a, b, w, d] of [[0, .46, 1, .1], [0, -.46, 1, .1], [.46, 0, .1, .9], [-.46, 0, .1, .9]]) mesh(box(w, .3, d, .05), sand, a, 2.1, b, p); for (const a of [-.42, .42]) for (const b of [-.42, .42]) mesh(new T.CylinderGeometry(.03, .03, .8, 10), dark, a, 2.4, b, p); const roof = mesh(new T.ConeGeometry(.86, .34, 4).rotateY(.785), green, 0, 2.95, 0, p); roof.castShadow = false; spot.position.set(0, 2.42, .42); p.add(spot); mesh(new T.CylinderGeometry(.13, .09, .2, 24).rotateX(1.571), dark, 0, 0, 0, spot); mesh(new T.CircleGeometry(.11, 24), glow("#f1ffe6", 3), 0, 0, .105, spot); const beam = mesh(new T.ConeGeometry(.75, 3, 32, 1, true).translate(0, -1.5, 0).rotateX(-1.571), new T.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, 0, .1, spot); beam.renderOrder = 2; });
  // Kommandocontainer mit Antenne
  part(1.05, 0, -.85, p => { mesh(box(1.15, .72, .72, .05), violet, 0, .37, 0, p); for (let i = 0; i < 7; i++) mesh(box(.05, .56, .03, .01), deep, -.46 + i * .155, .37, .365, p); mesh(box(.24, .5, .04, .02), dark, .32, .28, .37, p); mesh(box(.9, .05, .74, .01), lamp, 0, .7, 0, p); mesh(new T.CylinderGeometry(.02, .03, 1.1, 10), steel, -.4, 1.25, 0, p); mesh(new T.SphereGeometry(.05, 14, 10), lamp, -.4, 1.82, 0, p); });
  const dish = new T.Group(); parts.at(-1).p.add(dish); dish.position.set(.25, .95, 0); mesh(new T.CylinderGeometry(.03, .05, .4, 12), dark, 0, -.08, 0, dish); mesh(new T.SphereGeometry(.3, 28, 12, 0, 6.283, 0, 1.1).rotateX(-1.9), mat(WHITE, { side: T.DoubleSide }), 0, .3, -.2, dish);
  // Mörser
  const mortar = part(.55, 0, .25, p => { mesh(new T.CylinderGeometry(.3, .34, .08, 32), dark, 0, .06, 0, p); const m = mesh(new T.CylinderGeometry(.1, .13, .95, 28, 1, true), green, .12, .5, 0, p); m.material = mat(GREEN, { side: T.DoubleSide }); m.rotation.z = -.35; mesh(new T.TorusGeometry(.105, .025, 10, 28).rotateX(1.571), steel, .29, .95, 0, p).rotation.z = -.35; for (const z of [-1, 1]) { const l = mesh(new T.CylinderGeometry(.025, .025, .75, 10), steel, .42, .34, z * .15, p); l.rotation.set(z * -.35, 0, .4); } });
  part(-.35, 0, -.35, p => { [[0, .16, 0], [.42, .16, .05], [.2, .46, .02]].forEach(([a, b, c], i) => { const q = mesh(box(.38, .28, .32, .03), i === 2 ? green : dark, a, b, c, p); q.rotation.y = i * .3; mesh(box(.1, .29, .33, .01), i === 2 ? dark : green, a, b, c, p).rotation.y = i * .3; }); });
  // Fahne
  const flagG = new T.PlaneGeometry(.95, .56, 18, 6), base = flagG.attributes.position.array.slice(); part(1.95, .55, -.33, p => { mesh(new T.CylinderGeometry(.025, .035, 2, 12), steel, 0, 1, 0, p); mesh(new T.SphereGeometry(.06, 16, 12), lamp, 0, 2.03, 0, p); mesh(flagG, mat(GREEN, { side: T.DoubleSide, roughness: .6 }), .5, 1.68, 0, p); });
  // Stacheldraht vor der Mauer
  for (const v of [-1, 1]) part(v * 1.55, .2, 1.6, p => { const pts = Array.from({ length: 150 }, (_, i) => { const a = i / 149 * 6.283 * 7; return new T.Vector3(-.75 + i / 149 * 1.5, Math.sin(a) * .2, Math.cos(a) * .2); }); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 420, .013, 6), steel, 0, 0, 0, p); for (const a of [-.75, .75]) mesh(new T.CylinderGeometry(.025, .025, .55, 8), dark, a, .02, 0, p); });
  // Hubschrauber mit Kiste am Seil
  const heli = new T.Group(), rotor = new T.Group(), tail = new T.Group(); core.add(heli); heli.scale.setScalar(.82);
  mesh(new T.SphereGeometry(.5, 40, 28).scale(1.25, .82, .8), violet, 0, 0, 0, heli); mesh(new T.SphereGeometry(.42, 36, 24).scale(1.05, .8, .86), mat("#0d0a14", { roughness: .05 }), .34, .07, 0, heli); const boom = mesh(new T.CylinderGeometry(.05, .17, 1.5, 24).rotateZ(1.571), violet, -1.15, .1, 0, heli); boom.rotation.z = -.06; mesh(box(.3, .55, .06, .03), green, -1.85, .32, 0, heli); mesh(box(.7, .22, .42, .08), dark, -.08, .42, 0, heli); mesh(box(.9, .04, .82, .02), lamp, 0, -.14, 0, heli).scale.z = .98;
  for (const z of [-.36, .36]) { mesh(new T.CylinderGeometry(.03, .03, 1.35, 12).rotateZ(1.571), dark, .05, -.6, z, heli); for (const a of [-.3, .35]) mesh(new T.CylinderGeometry(.022, .022, .35, 8), dark, a, -.45, z * .9, heli); }
  rotor.position.set(-.05, .62, 0); heli.add(rotor); mesh(new T.CylinderGeometry(.05, .05, .2, 14), steel, 0, 0, 0, rotor); for (let i = 0; i < 4; i++) { const b = new T.Group(); b.rotation.y = i * 1.571; rotor.add(b); mesh(box(1.45, .02, .13, .008), dark, .78, .06, 0, b); mesh(box(.14, .024, .135, .008), lamp, 1.45, .06, 0, b); }
  tail.position.set(-1.88, .42, .07); heli.add(tail); for (let i = 0; i < 2; i++) { const b = mesh(box(.5, .05, .015, .005), steel, 0, 0, 0, tail); b.rotation.z = i * 1.571; }
  const rope = mesh(new T.CylinderGeometry(.012, .012, 1, 6).translate(0, -.5, 0), steel, 0, 0, 0, core), load = new T.Group(); core.add(load); mesh(box(.46, .38, .46, .04), green, 0, 0, 0, load); mesh(box(.12, .4, .48, .01), dark, 0, 0, 0, load); mesh(box(.48, .4, .1, .01), dark, 0, 0, 0, load);
  const dust = Array.from({ length: 10 }, () => puff("#b99cff", 0, core)), shot = Array.from({ length: 10 }, () => puff("#d9ffcf", 0, core)), shell = mesh(BULLET, steel, 0, 0, 0, core); shell.scale.setScalar(.3);
  // Vorschau des nächsten Bauteils und der Hammer
  const ghost = mesh(new T.BoxGeometry(U1, U1, U1), new T.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: .4, depthWrite: false }), 0, 0, 0, core); const hammer = new T.Group(), swing = new T.Group(); core.add(hammer); hammer.add(swing);
  mesh(new T.CylinderGeometry(.06, .075, 1.25, 18), violet, 0, .62, 0, swing); mesh(new T.CylinderGeometry(.08, .08, .4, 18), dark, 0, .22, 0, swing); mesh(box(.62, .28, .28, .05), steel, 0, 1.3, 0, swing); mesh(box(.06, .31, .31, .02), lamp, -.2, 1.3, 0, swing);
  const fly = debris(g, 14, i => { const m = i % 2 ? mesh(new T.CylinderGeometry(.2, .2, .06, 6), mat(["#6df266", "#f3effc", "#6a35ea"][i % 3], { metalness: .7, roughness: .25 })) : mesh(box(.34, .34, .34, .05), i % 4 ? cloth : green); m.scale.setScalar(.7 + rnd(i) * .5); return m; }, 31);
  const STEP = .13, LAST = parts.length * STEP; let t0 = -99, now = -99, fired = -99, at = new T.Vector3(1.4, 1, 1.4);
  return { g, size: 6.3, max: .8, shake: .1, act() { fired = now; }, bg: "#210c5e", glow: "#6a35ea", word: "#a07cff", update(t, d, _, still) {
    // Beim Hinwischen beginnt der Aufbau von vorn
    if (t - now > .5 || (Math.abs(d) > .6 && t > t0 + LAST)) t0 = t; const dt = Math.min(.05, Math.max(0, t - now)); now = t; if (Math.abs(d) > .45 && t - t0 < .4) t0 = t; const el = still || still0 ? 99 : t - t0 - .1, f = t - fired, idx = Math.floor(el / STEP);
    core.rotation.set(.4, -.5 + Math.sin(t * .32) * .24 + d * 1.8, 0); core.position.y = -.92 + Math.sin(t * .8) * .05;
    parts.forEach(({ p, home }, i) => { const q = Math.min(1, Math.max(0, (el - i * STEP) / .42)), b = q - 1, e = 1 + 2.4 * b ** 3 + 1.4 * b ** 2, far = home.distanceTo(mortar.position) * .11, h = f > far && f < far + .4 ? Math.sin((f - far) / .4 * Math.PI) * .16 : 0; p.visible = q > 0; p.position.set(home.x, home.y + (1 - e) * 1.5 + h, home.z); p.scale.setScalar(.35 + .65 * e); });
    const next = parts[Math.min(parts.length - 1, Math.max(0, idx + 1))], busy = el < LAST; ghost.visible = busy; if (busy) ghost.position.set(next.home.x, Math.max(.32, next.home.y), next.home.z);
    const goal = busy ? next.home : { x: 1.05, y: .35, z: 1.5 }; at.x += (goal.x + .55 - at.x) * (1 - Math.exp(-dt * 11)); at.y += (goal.y + .1 - at.y) * (1 - Math.exp(-dt * 11)); at.z += (goal.z + .25 - at.z) * (1 - Math.exp(-dt * 11));
    if (still || still0) at.set(1.6, .45, 1.75); hammer.position.copy(at); const w = busy ? Math.abs(Math.sin(el / STEP * Math.PI / 2)) : Math.max(0, Math.sin(t * 2.2)) ** 8; swing.rotation.set(.25, busy ? 0 : .5, -.25 + w * 1.15);
    const o = Math.min(1, Math.max(0, (el - LAST) / .8)); doors.forEach(([m, v]) => { m.rotation.y = v * (1 - (1 - o) ** 3) * (1 + Math.sin(t * .7) * .1) * 1.05; });
    spot.rotation.set(.42 + Math.sin(t * .5) * .12, Math.sin(t * .7) * .9 + .5, 0); dish.rotation.y = t * .8;
    const fp = flagG.attributes.position; for (let i = 0; i < fp.count; i++) { const u = (base[i * 3] + .475) / .95; fp.setZ(i, Math.sin(u * 6 - t * 6) * .11 * u); fp.setY(i, base[i * 3 + 1] + Math.sin(u * 4 - t * 5) * .03 * u); } fp.needsUpdate = true;
    // Anflug, abseilen, Abflug
    const p = still || still0 ? .34 : (Math.max(0, el - 1.6) % 13) / 13, on = el > 1.6, ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, a = ease(p / .28), b = ease((p - .62) / .3), hx = 6 * (1 - a) + .05 - 7 * b, hy = 2.55 + (1 - a) * 1.1 + b * 1.6, drop = ease((p - .3) / .22), len = .55 + drop * 1.15;
    heli.visible = on && b < 1; heli.position.set(hx, hy + Math.sin(t * 1.9) * .06, .15); heli.rotation.set(Math.sin(t * 1.3) * .05, Math.PI, (a < 1 ? (1 - a) * -.28 : 0) - Math.sin(b * Math.PI) * .3 + Math.sin(t * 1.6) * .03); rotor.rotation.y = t * 27; tail.rotation.z = t * 33;
    const gone = p > .56, sway = Math.sin(t * 2.1) * .07 * (1 - drop); load.visible = on && a > .02; load.position.set(gone ? .05 : hx + sway, gone ? .22 : Math.max(.22, hy - .45 - len), .55 - .4 * (1 - drop)); load.rotation.y = gone ? .6 : t * .5 % 6.283; if (gone) load.scale.setScalar(1 - ease((p - .86) / .1)); else load.scale.setScalar(1);
    rope.visible = on && !gone; rope.position.set(hx, hy - .4, .15); rope.scale.y = Math.max(.1, hy - .4 - load.position.y - .15); rope.rotation.set(-Math.atan2(load.position.z - .15, rope.scale.y), 0, Math.atan2(load.position.x - hx, rope.scale.y));
    dust.forEach((s, i) => { const q = (t * .7 + i / 10) % 1, k = i * .628; s.visible = on && a > .9 && b < .15; s.position.set(.05 + Math.cos(k) * (.4 + q * 1.5), .12 + q * .2, .4 + Math.sin(k) * (.4 + q)); s.scale.setScalar(.3 + q * .8); s.material.opacity = .28 * (1 - q); });
    if (f > 5 && !busy && el < 90) fired = t; shell.visible = f > 0 && f < .9; shell.position.set(.85 + f * 3.2, 1.05 + f * 5 - f * f * 1.4, .25); shell.rotation.z = -.5 - f * .4; shot.forEach((s, i) => { const q = f / 1.3 - i * .03; s.visible = q > 0 && q < 1; s.position.set(.86 + q * .5 + Math.sin(i * 2.4) * q * .5, 1.05 + q * 1.1, .25 + Math.cos(i * 2.4) * q * .5); s.scale.setScalar(.25 + q * 1); s.material.opacity = .5 * (1 - q); });
    fly(t, d);
  } };
}

// ---------- Tresor: wird geknackt, geht auf, Alarm und Geldregen ----------
function vault() {
  const g = new T.Group(), core = new T.Group(); g.add(core); const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const iron = mat("#2a2040", { metalness: .55, roughness: .38 }), dark = mat("#120c1c", { metalness: .4, roughness: .5 }), steel = mat("#c9bce6", { metalness: 1, roughness: .2 }), violet = mat("#6a35ea", { metalness: .2 }), cash = mat("#3fae45", { roughness: .6 }), paper = mat(WHITE, { roughness: .7 }), ring = glow(GREEN, 1.4), lilac = glow("#8a55ff", 1.6);
  // Wand mit rundem Ausschnitt
  const w = new T.Shape(); w.moveTo(-1.8, -2); w.lineTo(1.8, -2); w.quadraticCurveTo(2, -2, 2, -1.8); w.lineTo(2, 1.8); w.quadraticCurveTo(2, 2, 1.8, 2); w.lineTo(-1.8, 2); w.quadraticCurveTo(-2, 2, -2, 1.8); w.lineTo(-2, -1.8); w.quadraticCurveTo(-2, -2, -1.8, -2); const h = new T.Path(); h.absarc(0, 0, 1.42, 0, 6.283); w.holes.push(h);
  mesh(extrude(w, 1.3, .07, 5), iron, 0, 0, 0, core); mesh(new T.TorusGeometry(1.5, .055, 16, 90), ring, 0, 0, .72, core); mesh(box(4.3, .22, 1.75, .06), violet, 0, -2.13, 0, core); mesh(box(4.32, .04, 1.77, .01), ring, 0, -2.05, 0, core);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26; mesh(new T.SphereGeometry(.075, 18, 12), steel, Math.cos(a) * 1.74, Math.sin(a) * 1.74, .72, core); }
  // Innenraum mit Geldbündeln und Barren
  mesh(new T.CylinderGeometry(1.44, 1.44, 1.5, 60, 1, true).rotateX(1.571), mat("#3b1f8c", { side: T.BackSide, roughness: .4 }), 0, 0, -.15, core); mesh(new T.CircleGeometry(1.44, 60), mat("#25125f"), 0, 0, -.88, core); const inner = puff("#9a70ff", .8, core); inner.position.set(0, .2, -.6); inner.scale.setScalar(2.8);
  for (const y of [-.72, .16]) { mesh(box(2.4, .07, 1, .02), dark, 0, y, -.25, core); mesh(box(2.4, .03, .03, .01), ring, 0, y, .26, core); }
  const wad = (x, y, z, r) => { const b = new T.Group(); b.position.set(x, y, z); b.rotation.y = r; core.add(b); mesh(box(.46, .13, .24, .015), cash, 0, 0, 0, b); mesh(box(.12, .137, .25, .01), paper, 0, 0, 0, b); };
  for (let i = 0; i < 15; i++) wad(-.8 + (i % 5) * .13 + (i % 5 > 2 ? .3 : 0), -.61 + (i / 5 | 0) * .14, -.1 + rnd(i) * .1, (rnd(i + 4) - .5) * .4); for (let i = 0; i < 8; i++) wad(-.55 + (i % 2) * .52, .27 + (i / 2 | 0) * .14, -.1 + rnd(i) * .08, (rnd(i) - .5) * .3);
  const bar = (() => { const q = new T.Shape(); q.moveTo(-.13, 0); q.lineTo(.13, 0); q.lineTo(.09, .13); q.lineTo(-.09, .13); q.closePath(); return extrude(q, .42, .012, 2); })(); [[0, 0], [.29, 0], [.58, 0], [.15, .15], [.44, .15], [.29, .3]].forEach(([x, y]) => mesh(bar, steel, .4 + x, -.67 + y, 0, core)); [[0, 0], [.29, 0], [.145, .15]].forEach(([x, y]) => mesh(bar, mat("#8dff7f", { metalness: .9, roughness: .15 }), .62 + x, .21 + y, 0, core));
  // Tür mit Riegeln und Drehrad
  const door = new T.Group(), leaf = new T.Group(), wheel = new T.Group(), bolts = []; door.position.set(-1.62, 0, .74); core.add(door); leaf.position.x = 1.62; door.add(leaf);
  mesh(new T.CylinderGeometry(1.6, 1.6, .24, 80).rotateX(1.571), iron, 0, 0, .14, leaf); mesh(new T.CylinderGeometry(1.36, 1.36, .5, 80).rotateX(1.571), dark, 0, 0, -.2, leaf); mesh(new T.TorusGeometry(1.52, .07, 16, 90), steel, 0, 0, .26, leaf); mesh(new T.TorusGeometry(1.08, .035, 12, 80), lilac, 0, 0, .27, leaf); mesh(new T.CylinderGeometry(.98, 1.02, .1, 70).rotateX(1.571), violet, 0, 0, .3, leaf);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; mesh(new T.SphereGeometry(.05, 14, 10), steel, Math.cos(a) * 1.3, Math.sin(a) * 1.3, .27, leaf); }
  mesh(new T.TorusGeometry(1.05, .04, 12, 80), ring, 0, 0, -.45, leaf); for (const a of [.785, -.785]) mesh(box(2.1, .16, .08, .03), steel, 0, 0, -.48, leaf).rotation.z = a; mesh(new T.CylinderGeometry(.3, .3, .16, 40).rotateX(1.571), violet, 0, 0, -.5, leaf);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, b = new T.Group(); b.rotation.z = a; leaf.add(b); const m = mesh(new T.CylinderGeometry(.11, .11, .62, 24).rotateZ(1.571), steel, 1.2, 0, -.24, b); bolts.push(m); }
  wheel.position.z = .52; leaf.add(wheel); mesh(new T.CylinderGeometry(.12, .16, .4, 30).rotateX(1.571), dark, 0, 0, -.12, wheel); mesh(new T.TorusGeometry(.6, .06, 16, 70), steel, 0, 0, .06, wheel); mesh(new T.CylinderGeometry(.2, .2, .14, 36).rotateX(1.571), steel, 0, 0, .06, wheel); mesh(new T.CylinderGeometry(.12, .12, .04, 30).rotateX(1.571), ring, 0, 0, .14, wheel);
  for (let i = 0; i < 5; i++) { const r = new T.Group(); r.rotation.z = i * 1.2566; wheel.add(r); mesh(new T.CylinderGeometry(.045, .055, .84, 16).rotateZ(1.571), steel, .42, 0, .06, r); mesh(new T.SphereGeometry(.105, 22, 16), mat(GREEN), .88, 0, .06, r); }
  for (const y of [-.8, .8]) { mesh(new T.CylinderGeometry(.14, .14, .5, 26), steel, -1.68, y, .84, core); mesh(box(.5, .26, .12, .03), dark, -1.5 + 1.62, y, .2, door).position.x = .12; }
  // Decoder mit Anzeige, hängt an der Wand
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = 256; cv.height = 192; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; const dec = new T.Group(); dec.position.set(2.02, -.25, .95); dec.rotation.set(0, .1, -.06); core.add(dec);
  mesh(box(.98, 1.42, .24, .08), violet, 0, 0, 0, dec); mesh(box(.86, .68, .04, .02), dark, 0, .28, .12, dec); mesh(new T.PlaneGeometry(.8, .6), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, .28, .145, dec); const pads = Array.from({ length: 9 }, (_, i) => mesh(box(.2, .11, .06, .02), i % 4 ? dark : mat(GREEN), -.26 + (i % 3) * .26, -.25 - (i / 3 | 0) * .16, .13, dec)); mesh(new T.CylinderGeometry(.03, .03, .5, 12), dark, .34, .9, 0, dec); mesh(new T.SphereGeometry(.06, 16, 12), ring, .34, 1.16, 0, dec);
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[2, -.95, .95], [1.95, -1.6, 1.25], [1.45, -1.8, 1.2], [1.2, -1.45, .8]].map(v => new T.Vector3(...v))), 40, .04, 10), mat(GREEN), 0, 0, 0, core);
  let shown = ""; const screen = (n, open) => { const word = globalThis.tr?.("OFFEN") ?? "OFFEN", k = n + "|" + open + word; if (k === shown) return; shown = k; x.fillStyle = open ? "#6df266" : "#0b0714"; x.fillRect(0, 0, 256, 192); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = open ? "#08060d" : "#6df266"; x.font = `800 ${open ? 74 : 84}px Rubik`; x.fillText(open ? word : n + "%", 128, open ? 100 : 76); if (!open) { x.fillStyle = "#33254f"; x.fillRect(24, 136, 208, 26); x.fillStyle = "#6df266"; x.fillRect(24, 136, 2.08 * n, 26); } tex.needsUpdate = true; };
  // Alarmleuchten
  const sirens = [[-1.2, "#8a55ff"], [1.2, GREEN]].map(([px, c]) => { const o = new T.Group(); o.position.set(px, 2.12, .1); core.add(o); mesh(new T.CylinderGeometry(.3, .34, .14, 32), dark, 0, 0, 0, o); const m = glow(c, .3); mesh(new T.CapsuleGeometry(.2, .16, 8, 26), m, 0, .2, 0, o); const l = puff(c, 0, o); l.position.y = .25; l.scale.setScalar(3); return { m, l }; });
  // Geldscheine
  const nv = document.createElement("canvas"), n2 = nv.getContext("2d"); nv.width = 256; nv.height = 120; n2.fillStyle = "#59d653"; n2.fillRect(0, 0, 256, 120); n2.strokeStyle = "#14652f"; n2.lineWidth = 7; n2.strokeRect(10, 10, 236, 100); n2.fillStyle = "#d9ffcf"; n2.beginPath(); n2.arc(128, 60, 37, 0, 7); n2.fill(); n2.stroke(); n2.fillStyle = "#14652f"; n2.textAlign = "center"; n2.textBaseline = "middle"; n2.font = "900 34px Rubik, sans-serif"; n2.fillText("JB", 128, 63); n2.font = "800 26px Rubik, sans-serif"; n2.fillText("100", 48, 34); n2.fillText("100", 208, 88);
  const ntex = new T.CanvasTexture(nv); ntex.colorSpace = T.SRGBColorSpace; ntex.anisotropy = 4; const sheet = new T.PlaneGeometry(.78, .37, 10, 1), sp = sheet.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin(sp.getX(i) * 5.5) * .06); sheet.computeVertexNormals(); const note = new T.MeshStandardMaterial({ map: ntex, side: T.DoubleSide, roughness: .7 });
  const bills = Array.from({ length: 30 }, () => mesh(sheet, note, 0, 0, 0, core)), coin = new T.CylinderGeometry(.2, .2, .05, 36);
  const fly = debris(g, 16, i => i % 3 ? mesh(sheet, note) : mesh(coin, i % 2 ? steel : mat("#8dff7f", { metalness: .9, roughness: .15 })), 41);
  const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, LOOP = 12.5; let t0 = 0, now = -99, burst = -99;
  return { g, size: 5.4, max: .76, shake: .09, act() { const c = (now - t0) % LOOP; if (c < 2.4 || c > 11.2) t0 = now - 2.4; else burst = now; }, bg: "#0a2114", glow: "#1d8a42", word: "#2aa552", update(t, d, _, still) {
    if (t - now > .5) t0 = t; now = t; const c = still || calm ? 6.3 : (t - t0) % LOOP, hack = Math.min(1, c / 2.4), turn = ease((c - 2.4) / 1.1) - ease((c - 10.9) / .9), o = (c - 3.3) / 1.3, back = o < 1 ? (o < 0 ? 0 : 1 + 2.1 * (o - 1) ** 3 + 1.1 * (o - 1) ** 2) : 1, open = back * (1 - ease((c - 9.7) / 1.2)), pull = ease((c - 2.4) / .9) - ease((c - 4.5) / .4) + ease((c - 9.2) / .4) - ease((c - 10.9) / .5), alarm = c > 3.5 && c < 10.4, jolt = c > 10.9 && c < 11.2 ? Math.sin(c * 90) * .02 : hack < 1 ? Math.sin(t * 50) * .006 : 0;
    core.rotation.set(.12 + Math.sin(t * .5) * .04, -.42 + Math.sin(t * .38) * .16 + d * 2, 0); core.position.set(jolt, .02 + Math.sin(t * .9) * .06, 0);
    screen(c > 10.9 ? 0 : Math.floor(hack * 100), c >= 2.4 && c < 10.9); pads.forEach((m, i) => { m.position.z = .13 - (hack < 1 && Math.floor(t * 11) * 7 % 9 === i ? .03 : 0); });
    wheel.rotation.z = -turn * 9.42 + (hack < 1 ? Math.sin(t * 9) * .05 : 0); bolts.forEach(m => { m.position.x = 1.34 - pull * .3; }); door.rotation.y = -open * 1.95; inner.material.opacity = .25 + open * .6;
    sirens.forEach(({ m, l }, i) => { const f = alarm ? Math.max(0, Math.sin(t * 9 + i * Math.PI)) : .06; m.emissiveIntensity = .3 + f * 3.4; l.material.opacity = f * .75; });
    bills.forEach((m, i) => { const e = c - 4 - i * .085, age = e % 2.6, start = 4 + i * .085 + Math.floor(e / 2.6) * 2.6, extra = t - burst - i * .012, own = e > 0 && start < 9.1, q = extra > 0 && extra < 2.2 ? extra : own ? age : -1; m.visible = q >= 0; if (q < 0) return; const a = rnd(i + 2) * 6.283, v = .5 + rnd(i * 3) * 1.1; m.position.set(Math.cos(a) * v * q * 1.15 + .25 * q, .1 + (Math.sin(a) * .7 + 1.5) * q - q * q * 1.25, .1 + q * (1.3 + rnd(i + 8) * .9)); m.rotation.set(i + q * 4.2, i * 2 + q * 2.6, i + q * 1.8); m.scale.setScalar(Math.min(1, q * 4) * Math.min(1, (2.6 - q) * 3) * .82); });
    fly(t, d);
  } };
}

// ---------- Laptop für den Developing-Bereich ----------
export function laptop() {
  const g = new T.Group(), body = new T.Group(), signs = new T.Group(), W = 3.8, D = 2.5; g.add(body, signs);
  const shell = mat("#241a3a", { metalness: .55, roughness: .3 }), dark = mat("#0d0a14", { roughness: .5 }), violet = mat("#5b28dc"), steel = mat("#c9bce6", { metalness: 1, roughness: .25 }), green = glow(GREEN, 1.3);
  const base = new T.Group(), lid = new T.Group(); base.position.y = lid.position.y = -.95; lid.position.y += .1; lid.position.z = -D / 2 + .06; body.add(base, lid);
  mesh(box(W, .17, D, .07), shell, 0, 0, 0, base); mesh(box(W - .3, .02, 1.28, .01), dark, 0, .085, -.3, base); mesh(box(1.2, .02, .72, .01), violet, 0, .085, .78, base); mesh(box(W - .5, .035, .02, .008), green, 0, -.02, D / 2, base);
  mesh(new T.CylinderGeometry(.07, .07, W - .7, 24).rotateZ(Math.PI / 2), steel, 0, .1, -D / 2 + .05, base);
  const cols = 14, rows = 5, total = cols * rows, caps = new T.InstancedMesh(box(.205, .07, .2, .03), mat("#ffffff", { roughness: .45 }), total), press = new Float32Array(total), M = new T.Matrix4(), col = new T.Color(); base.add(caps);
  for (let i = 0; i < total; i++) caps.setColorAt(i, col.set(i === 0 || i === 41 ? GREEN : i % cols === cols - 1 || i % cols === 0 ? "#5b28dc" : "#2c2145"));
  mesh(box(W, 2.44, .1, .07), shell, 0, 1.2, 0, lid); mesh(box(W - .1, 2.34, .02, .01), dark, 0, 1.2, .048, lid);
  // Zeichen aus Röhren: auf dem Deckel und schwebend um den Laptop
  const rod = (pts, r, m, parent) => { const v = pts.map(p => new T.Vector3(p[0], p[1], 0)); for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], c = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 18), m, 0, 0, 0, parent); c.position.copy(a).lerp(b, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); } v.forEach(p => mesh(new T.SphereGeometry(r, 18, 14), m, p.x, p.y, 0, parent)); };
  const bend = (pts, r, m, parent) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0))); mesh(new T.TubeGeometry(c, 60, r, 16), m, 0, 0, 0, parent); for (const p of [pts[0], pts.at(-1)]) mesh(new T.SphereGeometry(r, 18, 14), m, p[0], p[1], 0, parent); };
  const logo = new T.Group(); logo.position.set(0, 1.2, -.06); logo.rotation.y = Math.PI; lid.add(logo);
  rod([[-.32, .3], [-.62, 0], [-.32, -.3]], .055, green, logo); rod([[.32, .3], [.62, 0], [.32, -.3]], .055, green, logo); rod([[.12, .36], [-.12, -.36]], .055, green, logo);
  const brace = s => [[.26, .62], [.08, .56], [.02, .34], [0, .14], [-.18, 0], [0, -.14], [.02, -.34], [.08, -.56], [.26, -.62]].map(p => [p[0] * s, p[1]]), round = s => [[.18, .6], [-.04, .3], [-.1, 0], [-.04, -.3], [.18, -.6]].map(p => [p[0] * s, p[1]]);
  const G = mat(GREEN), V = mat("#7a45f5"), L2 = mat(WHITE);
  const list = [
    [[-2.75, .75, -.6], m => bend(brace(1), .105, G, m), 1.25], [[2.75, .7, -.6], m => bend(brace(-1), .105, G, m), 1.25],
    [[-2.35, -1.05, 1], m => rod([[.25, .32], [-.2, 0], [.25, -.32]], .1, V, m), .85], [[2.45, -.95, .9], m => rod([[-.25, .32], [.2, 0], [-.25, -.32]], .1, L2, m), .8],
    [[-1.6, 2.15, -2.3], m => rod([[.16, .42], [-.16, -.42]], .1, L2, m), .8], [[1.7, 2.2, -2.3], m => { rod([[-.3, .14], [.3, .14]], .09, V, m); rod([[-.3, -.14], [.3, -.14]], .09, V, m); }, .85],
    [[-3.3, -.4, -1.6], m => bend(round(1), .1, V, m), .9], [[3.35, -.1, -1.6], m => bend(round(-1), .1, V, m), .9],
    [[.15, 2.75, -2.4], m => { mesh(new T.SphereGeometry(.13, 20, 16), G, 0, .24, 0, m); bend([[.02, -.12], [.03, -.24], [-.1, -.42]], .1, G, m); }, .9],
  ].map(([home, build, size], i) => { const m = new T.Group(); build(m); signs.add(m); return { m, home: new T.Vector3(...home), size, i }; });
  // Diskette, springt beim Herunterladen aus dem Bildschirm
  const disk = new T.Group(); mesh(box(1, 1, .08, .04), violet, 0, 0, 0, disk); mesh(box(.52, .32, .1, .02), steel, .02, .34, 0, disk); mesh(box(.12, .22, .11, .01), dark, .14, .34, 0, disk); mesh(box(.74, .48, .092, .02), mat(WHITE), 0, -.2, 0, disk);
  rod([[0, -.04], [0, -.32]], .03, green, disk); rod([[-.12, -.22], [0, -.34], [.12, -.22]], .03, green, disk); disk.children.slice(-8).forEach(c => { c.position.z += .06; }); disk.visible = false; g.add(disk);
  // Bildschirm: Code tippt sich ein, danach schneidet sich das Projektbild ins Bild
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = 1152; cv.height = 720; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  mesh(new T.PlaneGeometry(3.52, 2.2), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 1.2, .062, lid);
  const K = "#b99cff", S = "#6df266", C = "#f3effc", R = "#8f7fb5", q = v => ['"' + (v.length > 24 ? v.slice(0, 23) + "…" : v) + '"', S];
  const tr = s => globalThis.tr?.(s) ?? s, idle = () => [[["while", K], [" (true) {", C]], [["  " + tr("ideeHaben"), S], ["();", C]], [["  " + tr("programmieren"), S], ["();", C]], [["  " + tr("testen"), S], ["();", C]], [["}", C]]];
  let now, code = idle(), count = 0, clock = 0, drawn = "", image = null, fly = 9, out = 0, lastN = 0;
  const draw = (n, k, blink) => {
    x.globalAlpha = 1; x.fillStyle = "#0b0714"; x.fillRect(0, 0, 1152, 720); x.fillStyle = "#1c1430"; x.fillRect(0, 0, 1152, 62);
    ["#6df266", "#7a45f5", "#f3effc"].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(38 + i * 36, 31, 10, 0, 7); x.fill(); });
    x.font = "600 50px ui-monospace, Consolas, Menlo, monospace"; x.textBaseline = "middle"; let y = 152, left = n, cx = 60, cy = y;
    for (const line of code) { let px = 60; for (const [text, color] of line) { const part = text.slice(0, Math.max(0, left)); left -= text.length; x.fillStyle = color; x.fillText(part, px, y); px += x.measureText(part).width; if (part) { cx = px; cy = y; } } y += 86; }
    if (blink) { x.fillStyle = S; x.fillRect(cx + 6, cy - 30, 26, 58); }
    if (k > 0 && now) {
      const e = 1220 - k * 1400; x.save(); x.beginPath(); x.moveTo(e + 130, 0); x.lineTo(1300, 0); x.lineTo(1300, 720); x.lineTo(e - 130, 720); x.clip();
      if (image?.naturalWidth) { const s = Math.max(1152 / image.naturalWidth, 720 / image.naturalHeight), w = image.naturalWidth * s, h = image.naturalHeight * s; x.drawImage(image, (1152 - w) / 2, (720 - h) / 2, w, h); }
      else {
        const f = x.createLinearGradient(0, 0, 1152, 720); f.addColorStop(0, now.pal.glow); f.addColorStop(1, now.pal.bg); x.fillStyle = f; x.fillRect(0, 0, 1152, 720);
        x.save(); x.globalAlpha = .16; x.fillStyle = "#fff"; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(i * 210 - 40, 0); x.lineTo(i * 210 + 40, 0); x.lineTo(i * 210 - 220, 720); x.lineTo(i * 210 - 300, 720); x.fill(); } x.restore();
        x.textAlign = "center"; x.fillStyle = "#f3effc"; const name = now.name.toUpperCase(); x.font = "900 200px Anybody"; const w = x.measureText(name).width; x.font = `900 ${Math.min(230, 200 * 1010 / w)}px Anybody`; x.fillText(name, 576, now.sprache ? 335 : 370);
        if (now.sprache) { x.font = "600 54px Rubik"; x.fillStyle = S; x.fillText(now.sprache, 576, 520); } x.textAlign = "left";
      }
      x.restore();
    }
    tex.needsUpdate = true;
  };
  return { g, body, act() { out = 0; for (let i = 0; i < 24; i++) press[Math.random() * total | 0] = 1; }, drop() { fly = 0; }, renew() { const p = now; drawn = ""; this.show(p); }, show(p) {
    if (p === now && drawn) return; now = p; clock = 0; image = null; drawn = "x"; lastN = 0;
    code = p ? [[["const", K], [` ${tr("projekt")} = {`, C]], [["  name: ", C], q(p.name), [",", C]], ...(p.sprache ? [[[`  ${tr("sprache")}: `, C], q(p.sprache), [",", C]]] : []), ...(p.version ? [[["  version: ", C], q(p.version), [",", C]]] : []), [["};", C]], [[tr("starten"), S], [`(${tr("projekt")});`, C]]] : idle();
    count = code.flat().reduce((a, b) => a + b[0].length, 0); if (p?.bild) { image = new Image(); image.onload = () => { drawn = "x"; }; image.src = p.bild; }
  }, update(t, dt, open, near) {
    lid.rotation.x = Math.PI / 2 - .02 - open * 1.83; clock += open > .8 ? dt : 0;
    const speed = now ? 1.5 : 3.4, loop = now ? clock : clock % 8.5, n = Math.min(count, Math.floor(loop / speed * count)), k = now ? Math.min(1, Math.max(0, (clock - speed - .35) / .55)) : 0, e = k * k * (3 - 2 * k), blink = n < count || (clock * 1.8 | 0) % 2 === 0, key = n + "|" + k.toFixed(3) + (k < 1 && blink);
    if (key !== drawn) { draw(n, e, blink); drawn = key; } if (n > lastN) press[(n * 37 + 11) % total] = 1; lastN = n;
    for (let i = 0; i < total; i++) { press[i] *= Math.exp(-dt * 11); const r = i / cols | 0; caps.setMatrixAt(i, M.makeTranslation((i % cols - (cols - 1) / 2) * .24, .12 - press[i] * .045, -.8 + r * .25)); } caps.instanceMatrix.needsUpdate = true;
    // Zeichen fliegen beim Aufklappen aus dem Bildschirm auf ihre Plätze
    out += ((open > .55 ? 1 : 0) - out) * (1 - Math.exp(-dt * 3.2)); green.emissiveIntensity = .5 + open * .9 + Math.sin(t * 2.4) * .2;
    list.forEach(({ m, home, size, i }) => { const b = Math.min(1, Math.max(0, out * 1.5 - i * .055)), p = 1 - (1 - b) ** 3; m.position.set(home.x * near * p, .2 + (home.y - .2) * p + Math.sin(t * .9 + i * 2) * .1 * p + Math.sin(p * Math.PI) * .7, home.z * p - .6 * (1 - p)); m.scale.setScalar(size * p + .001); m.rotation.set(Math.sin(t * .6 + i) * .25, Math.sin(t * .5 + i * 1.7) * .6 + (1 - p) * 7, Math.sin(t * .4 + i * 3) * .16); });
    if (fly < 9) { fly += dt; const a = Math.min(1, fly / .5), up = 1 - (1 - a) ** 3, f = Math.max(0, fly - .75); disk.visible = fly < 2; disk.position.set(0, .3 + up * .35 - f * f * 9, -.6 + up * 3); disk.scale.setScalar(.15 + up * .95); disk.rotation.set(f * 1.5, (1 - up) * 9 + Math.sin(fly * 2) * .2, (1 - up) * -2 + f * .8); }
  } };
}

// ---------- Handy für Apps, blättert durch die Bildschirmfotos ----------
export function phone() {
  const g = new T.Group(), body = new T.Group(), things = new T.Group(), W = 1.62, H = 3.4; g.add(body, things);
  const round = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const steel = mat("#8a5cff", { metalness: .85, roughness: .24 }), dark = mat("#0d0a14", { roughness: .3 }), back = mat("#1f1338", { roughness: .35 }), green = glow(GREEN, 1.3), G = mat(GREEN), V = mat("#7a45f5"), L = mat(WHITE), D = mat("#2b8a35");
  mesh(extrude(round(W, H, .24), .12, .03), steel, 0, 0, 0, body); mesh(extrude(round(W - .05, H - .05, .22), .17, .012), dark, 0, 0, 0, body); mesh(extrude(round(W - .12, H - .12, .19), .02, .008), back, 0, 0, -.095, body);
  mesh(box(.05, .42, .07, .02), steel, W / 2 + .035, .62, 0, body); mesh(box(.05, .24, .07, .02), steel, W / 2 + .035, .18, 0, body);
  mesh(extrude(round(.62, .9, .16), .05, .02), steel, -.38, 1.08, -.14, body); for (const y of [1.28, .88]) { mesh(new T.CylinderGeometry(.17, .17, .06, 36).rotateX(Math.PI / 2), dark, -.38, y, -.19, body); mesh(new T.SphereGeometry(.08, 20, 14), V, -.38, y, -.19, body); }
  mesh(new T.CylinderGeometry(.045, .045, .03, 20).rotateX(Math.PI / 2), green, -.18, 1.08, -.18, body);
  const cv = document.createElement("canvas"), x = cv.getContext("2d"), CW = 720, CH = 1560; cv.width = CW; cv.height = CH; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const face = new T.ShapeGeometry(round(W - .13, H - .13, .18), 24), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (W - .13) + .5, uv.getY(i) / (H - .13) + .5); mesh(face, new T.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, .102, body);
  // Was um das Handy schwebt: Einkäufe oder schlichte Kugeln
  const tube = (pts, r, m, p) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), 28, r, 12), m, 0, 0, 0, p), ball = (r, m, X, Y, Z, p) => mesh(new T.SphereGeometry(r, 30, 22), m, X, Y, Z, p);
  const goods = [
    m => { const a = ball(.36, G, 0, 0, 0, m); a.scale.y = .9; tube([[0, .28, 0], [.02, .42, 0], [.1, .55, 0]], .03, D, m); const l = ball(.13, D, .22, .46, 0, m); l.scale.set(1.2, .45, .6); l.rotation.z = .5; },
    m => { mesh(box(.52, .78, .52, .04), L, 0, -.08, 0, m); const r = new T.Shape(); r.moveTo(-.25, 0); r.lineTo(.25, 0); r.lineTo(.03, .26); r.lineTo(-.03, .26); r.closePath(); mesh(extrude(r, .47, .015), V, 0, .31, 0, m); mesh(box(.06, .14, .5, .01), L, 0, .6, 0, m); mesh(box(.54, .3, .54, .03), V, 0, -.12, 0, m); },
    m => { const c = mesh(new T.CylinderGeometry(.42, .42, .1, 48).rotateX(Math.PI / 2), G, 0, 0, 0, m); mesh(new T.TorusGeometry(.34, .025, 10, 48), D, 0, 0, .05, m); const e = mesh(new T.TorusGeometry(.15, .035, 12, 30, 4.3), D, .03, 0, .06, m); e.rotation.z = 1; mesh(box(.22, .045, .03, .01), D, -.08, .05, .07, m); mesh(box(.22, .045, .03, .01), D, -.08, -.05, .07, m); return c; },
    m => { const s = new T.Shape(); s.moveTo(-.42, -.24); s.lineTo(.2, -.24); s.lineTo(.46, 0); s.lineTo(.2, .24); s.lineTo(-.42, .24); s.closePath(); const h = new T.Path(); h.absarc(.24, 0, .06, 0, 7); s.holes.push(h); mesh(extrude(s, .05, .025), V, 0, 0, 0, m); mesh(new T.TorusGeometry(.07, .025, 8, 20), L, -.22, .07, .06, m); mesh(new T.TorusGeometry(.07, .025, 8, 20), L, -.02, -.07, .06, m); const b = mesh(box(.36, .04, .03, .01), L, -.12, 0, .06, m); b.rotation.z = .9; },
    m => { const c = mesh(new T.ConeGeometry(.17, .8, 28), V, 0, 0, 0, m); c.rotation.z = Math.PI; for (const a of [-.35, 0, .35]) { const l = ball(.09, G, Math.sin(a) * .3, .52, 0, m); l.scale.set(.6, 2, .6); l.rotation.z = -a; } },
    m => { const w = new T.Group(), wire = (a, b, r = .025) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), c = mesh(new T.CylinderGeometry(r, r, p.distanceTo(q), 10), L, 0, 0, 0, w); c.position.copy(p).lerp(q, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()); }; m.add(w);
      for (const z of [-.22, .22]) { wire([-.45, .25, z], [.45, .32, z]); wire([-.32, -.15, z], [.38, -.12, z]); for (let i = 0; i < 5; i++) wire([-.45 + i * .225, .25 + i * .0175, z], [-.32 + i * .175, -.15 + i * .0075, z], .016); wire([.45, .32, z], [.62, .42, z]); wire([-.3, -.15, z], [-.28, -.34, z]); wire([.36, -.12, z], [.3, -.34, z]); for (const X of [-.28, .3]) mesh(new T.TorusGeometry(.07, .035, 10, 22), G, X, -.42, z, w); }
      wire([.62, .42, -.22], [.62, .42, .22], .035); wire([-.45, .25, -.22], [-.45, .25, .22]); wire([.45, .32, -.22], [.45, .32, .22]); for (let i = 0; i < 4; i++) wire([-.32 + i * .23, -.15, -.22], [-.32 + i * .23, -.15, .22], .016); },
  ];
  const homes = [[-1.75, 1.35, .3], [1.75, 1.2, -.3], [1.85, -.35, .7], [-1.8, -.2, .5], [1.45, -1.55, .2], [-1.6, -1.5, .4]];
  const sets = {}; const kit = key => sets[key] ??= homes.map((h, i) => { const m = new T.Group(); if (key === "einkauf") goods[i](m); else ball(.12 + rnd(i) * .16, [G, V, L][i % 3], 0, 0, 0, m); things.add(m); return { m, h, i }; });
  let now, shots = [], at = 0, slide = 1, wait = 0, out = 0, drawn = "", list = [], hop = 0;
  const paint = (i, cut) => {
    x.save(); x.beginPath(); x.rect(0, 0, CW, CH * cut); x.clip(); const im = shots[i]; x.fillStyle = "#0b0714"; x.fillRect(0, 0, CW, CH);
    if (im?.naturalWidth) { const s = Math.max(CW / im.naturalWidth, CH / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; x.drawImage(im, (CW - w) / 2, (CH - h) / 2, w, h); }
    else { const f = x.createLinearGradient(0, 0, CW, CH); f.addColorStop(0, now.pal.glow); f.addColorStop(1, now.pal.bg); x.fillStyle = f; x.fillRect(0, 0, CW, CH); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#f3effc"; const n = now.name.toUpperCase(); x.font = "900 100px Anybody"; const w = x.measureText(n).width; x.font = `900 ${Math.min(150, 100 * 600 / w)}px Anybody`; x.fillText(n, CW / 2, CH / 2); }
    x.restore();
  };
  // Beim Bildwechsel fährt ein Scanner über den Bildschirm, dahinter steht schon das nächste Bild
  const beam = mesh(box(W + .16, .035, .05, .012), glow(GREEN, 2.6), 0, 0, .17, body), haze = puff(GREEN, 0, body); beam.visible = false;
  const scan = e => { const y = e * CH, f = x.createLinearGradient(0, y - 260, 0, y); f.addColorStop(0, "rgba(109,242,102,0)"); f.addColorStop(1, "rgba(109,242,102,.55)"); x.fillStyle = f; x.fillRect(0, y - 260, CW, 260); x.fillStyle = "#e4ffe0"; x.fillRect(0, y - 5, CW, 10); };
  const next = () => { if (shots.length > 1 && slide >= 1) { at = (at + 1) % shots.length; slide = 0; } wait = 0; };
  // Einkauf: Apfel, Milch und Karotte springen nacheinander in den Wagen, danach hüpft die Münze
  const TURN = 2.7, FLY = 1.05, shop = [0, 1, 4], from = new T.Vector3(), into = new T.Vector3(); let clock = 0;
  return { g, body, act() { hop = 1; next(); }, drop() { hop = 1; }, show(p) {
    if (p === now) return; now = p; at = 0; slide = 1; wait = 0; drawn = ""; shots = (p.bilder ?? []).map(src => { const im = new Image(); im.onload = () => { drawn = ""; dispatchEvent(new Event("scroll")); }; im.src = src; return im; }); list.forEach(o => { o.m.visible = false; }); list = kit(p.deko ?? "kugeln"); list.forEach(o => { o.m.visible = true; });
  }, update(t, dt, open, near, still) {
    if (!now) return; if (!still) wait += dt; if (wait > 4.6 && slide >= 1) next(); slide = still ? 1 : Math.min(1, slide + dt / 1.15); hop *= Math.exp(-dt * 5); body.scale.setScalar(1 + hop * .06);
    const e = slide * slide * (3 - 2 * slide), key = at + "|" + e.toFixed(3); if (key !== drawn) { drawn = key; if (slide < 1) paint((at + shots.length - 1) % shots.length, 1); paint(at, e); if (slide < 1) scan(e); tex.needsUpdate = true; }
    beam.visible = slide < 1; beam.position.y = haze.position.y = (.5 - e) * (H - .13); haze.position.z = .2; haze.material.opacity = Math.sin(slide * Math.PI) * .55; haze.scale.set(3.4, .9, 1);
    out += (open - out) * (1 - Math.exp(-dt * 4)); green.emissiveIntensity = 1 + Math.sin(t * 3) * .5;
    const buy = now.deko === "einkauf" && !still && out > .9; clock = buy ? clock + dt : 0; const round = clock / TURN | 0, c = clock % TURN, who = buy ? shop[round % 3] : -1, f = Math.min(1, c / FLY), land = c - FLY, bump = buy && land > 0 ? Math.exp(-land * 5) * Math.sin(land * 17) : 0;
    list.forEach(({ m, h, i }) => { const k = Math.min(1, Math.max(0, out * 1.5 - i * .08)), p = 1 - (1 - k) ** 3; m.position.set(h[0] * near * p, h[1] * p + Math.sin(t * .9 + i * 2) * .1, h[2] * p - .5 * (1 - p)); m.scale.setScalar(p * near * (1 + hop * .25) + .001); m.rotation.set(Math.sin(t * .6 + i) * .22 + .15, Math.sin(t * .5 + i * 1.7) * .7 + (1 - p) * 6, Math.sin(t * .4 + i * 3) * .2);
      if (i === who) {
        const q = f * f * (3 - 2 * f), back = Math.min(1, Math.max(0, (c - FLY - .75) / .6)), size = m.scale.x;
        if (f < 1) { from.copy(m.position); into.set(homes[5][0] * near, homes[5][1] + .1 + Math.sin(t * .9 + 10) * .1, homes[5][2]); m.position.lerpVectors(from, into, q); m.position.y += Math.sin(q * Math.PI) * .75; m.position.z += Math.sin(q * Math.PI) * 1.15; m.rotation.x += q * 5; m.rotation.z += q * 3; m.scale.setScalar(size * (1 - .62 * q)); }
        else m.scale.setScalar(size * (back ? 1 - (1 - back) ** 3 * (1 + 2.2 * back) : 0) + .001);
      } else if (i === 5) { m.position.y -= bump * .16; m.scale.y *= 1 - bump * .12; m.rotation.z += bump * .12; }
      else if (i === 2 && buy && land > .1) { const j = Math.min(1, (land - .1) / .9); m.position.y += Math.sin(j * Math.PI) * .38; m.rotation.y += (1 - (1 - j) ** 3) * Math.PI * 4; }
    });
  } };
}

// ---------- Aim-Spiel: Ziele, Splitter und die Waffe aus der eigenen Sicht ----------
// Zielscheibe
let face; const drawFace = () => { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 256; ["#6df266", "#08060d", "#6df266", "#f3effc", "#08060d"].forEach((f, i) => { x.fillStyle = f; x.beginPath(); x.arc(128, 128, 128 - i * 27, 0, 7); x.fill(); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
export function disc() { const o = new T.Group(); mesh(new T.CylinderGeometry(.6, .6, .12, 48).rotateX(1.571), mat(BLACK), 0, 0, 0, o); mesh(new T.TorusGeometry(.6, .07, 14, 60), glow(GREEN, 1.3), 0, 0, .03, o); mesh(new T.CircleGeometry(.56, 48), new T.MeshStandardMaterial({ map: face ??= drawFace(), roughness: .4 }), 0, 0, .075, o); return o; }
export function arena() {
  const g = new T.Group(), { kit } = rifle(), hold = new T.Group(), aim = new T.Group(), { gun, body, flash, shell } = kit; g.add(aim); aim.add(hold); hold.add(gun); gun.rotation.set(0, -Math.PI / 2, 0); body.position.set(-1.2, 0, 0); shell.visible = flash.visible = false;
  const small = () => { const o = new T.Group(); mesh(new T.OctahedronGeometry(.3), mat("#d9c8ff", { flatShading: true, roughness: .12, emissive: "#7a45f5", emissiveIntensity: .7 }), 0, 0, 0, o); mesh(new T.TorusGeometry(.42, .035, 12, 48), glow("#a071ff", 2.4), 0, 0, 0, o); return o; };
  const pool = Array.from({ length: 14 }, (_, i) => { const m = i % 7 < 4 ? disc() : small(), o = { m, small: i % 7 >= 4, on: false, age: 0 }; m.visible = false; g.add(m); return o; });
  const bit = new T.InstancedMesh(new T.TetrahedronGeometry(.13), mat("#ffffff", { flatShading: true, roughness: .2 }), 150), bits = Array.from({ length: 150 }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3(), r: 0 })), D = new T.Object3D(), col = new T.Color(); bit.frustumCulled = false; g.add(bit); for (let i = 0; i < 150; i++) bit.setColorAt(i, col.set(GREEN)); let nb = 0;
  const ray = mesh(new T.CylinderGeometry(.018, .018, 1, 8).rotateX(1.571).translate(0, 0, .5), new T.MeshBasicMaterial({ color: "#d9ffcf", transparent: true }), 0, 0, 0, g); ray.visible = false; const halo = puff(GREEN, 0, g), look = new T.Vector3(), tip = new T.Vector3();
  let wait = 0, since = 9, count = 0; const half = z => (11 - z) / 11;
  const o = { g, vis: 10,
    begin() { pool.forEach(p => { p.on = false; }); wait = .15; count = 0; },
    // x und y von -1 bis 1, wide macht das Treffen mit dem Finger etwas leichter
    shoot(x, y, wide) {
      since = 0; let best = null, near = 9;
      for (const p of pool) if (p.on && p.age > .06) { const k = half(p.m.position.z), dx = x * o.vis / 2 * k - p.m.position.x, dy = y * 3.155 * k - p.m.position.y, q = Math.hypot(dx, dy) / ((p.small ? .5 : .68) * wide); if (q < 1 && q < near) { best = p; near = q; } }
      const z = best ? best.m.position.z : -4, k = half(z); look.set(x * o.vis / 2 * k, y * 3.155 * k, z); if (!best) return null; best.on = false; best.m.visible = false; halo.position.copy(best.m.position);
      for (let i = 0; i < 16; i++) { const b = bits[nb], a = rnd(count * 17 + i) * 6.283, s = 1.5 + rnd(count * 5 + i * 3) * 4; b.life = 1; b.p.copy(best.m.position); b.v.set(Math.cos(a) * s, Math.sin(a) * s + 1.2, rnd(i + count) * 4); b.r = i; bit.setColorAt(nb, col.set(best.small ? (i % 2 ? "#8a55ff" : "#e9e2fb") : i % 3 ? GREEN : "#171022")); nb = (nb + 1) % 150; } bit.instanceColor.needsUpdate = true; count++;
      return best.small ? 250 : 100;
    },
    update(t, dt, run, ax, ay, left = 20) {
      const w = o.vis, phone = w < 6; since += dt; wait -= dt;
      // Während des Spiels schnell, davor nur zur Zierde
      if (wait < 0) { const f = pool.filter(p => !p.on), p = f[Math.random() * f.length | 0]; if (p) {
        const side = Math.random() < .5 ? -1 : 1, z = -3 + Math.random() * 3, e = w / 2 * half(z), pop = run && Math.random() < .45; Object.assign(p, { on: true, age: 0, pop, stay: 1.25 });
        if (pop) { p.m.position.set((Math.random() * 2 - 1) * e * .78, -.7 + Math.random() * 2.2, z); p.vx = p.vy = p.g = 0; } else { p.m.position.set(side * (e + .7), -1 + Math.random() * 1.6, z); const T0 = (run ? 2 : 4.6) + Math.random() * .8 - (phone ? .1 : 0); p.vx = -side * (2 * e + 1.4) / T0; p.g = run ? 1.5 : .35; p.vy = p.g * T0 / 2 * (.8 + Math.random() * .35); }
      } wait = run ? .3 + left / 20 * .22 : 1.3; }
      pool.forEach((p, i) => { if (!p.on) { p.m.visible = false; return; } p.age += dt; const m = p.m, s = Math.min(1, p.age * 7), out = p.pop ? Math.min(1, Math.max(0, (p.stay - p.age) * 7)) : 1; p.vy -= p.g * dt; m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.visible = true; m.scale.setScalar(Math.max(.001, (1 - (1 - s) ** 3 * 1) * out)); if (p.small) m.rotation.set(t * 2 + i, t * 3, 0); else m.rotation.set(Math.sin(t * 2 + i) * .3, Math.sin(t * 1.6 + i) * .5, t * .5); if ((p.pop && p.age > p.stay) || Math.abs(m.position.x) > w / 2 * half(m.position.z) + 1.5 || m.position.y < -4.5) p.on = false; });
      bits.forEach((b, i) => { b.life = Math.max(0, b.life - dt * 1.3); b.v.y -= dt * 9; b.p.addScaledVector(b.v, dt); D.position.copy(b.p); D.rotation.set(t * 7 + i, t * 5 + i, b.r); D.scale.setScalar(b.life > 0 ? b.life * 1.2 : .0001); D.updateMatrix(); bit.setMatrixAt(i, D.matrix); }); bit.instanceMatrix.needsUpdate = true;
      const k = Math.exp(-since * 11), show = run ? 1 : 0; aim.userData.in = (aim.userData.in ?? 0) + (show - (aim.userData.in ?? 0)) * (1 - Math.exp(-dt * 7)); const inn = aim.userData.in; aim.visible = inn > .02;
      aim.position.set(phone ? .34 : .95, (phone ? -.98 : -.9) - (1 - inn) * 1.4 - k * .02, 6.4 + k * .28); D.position.copy(aim.position); D.lookAt(ax * w / 2 * 1.3, ay * 3.155 * 1.3 + .3, -3.3); aim.quaternion.slerp(D.quaternion, 1 - Math.exp(-dt * 20)); hold.rotation.x = -k * .22; hold.scale.setScalar(phone ? .23 : .34); D.rotation.set(0, 0, 0);
      flash.visible = since < .06; flash.scale.setScalar(1.3); flash.rotation.x = count * 1.3; if (since < .09) { flash.getWorldPosition(tip); g.worldToLocal(tip); ray.position.copy(tip); ray.lookAt(g.localToWorld(look.clone())); ray.scale.set(1, 1, tip.distanceTo(look)); ray.material.opacity = 1 - since / .09; } ray.visible = since < .09; halo.material.opacity = Math.max(0, .9 - since * 4); halo.scale.setScalar(1 + since * 7);
    } };
  return o;
}

// ---------- Baustelle: ein Hammer setzt den Play-Knopf aus Blöcken zusammen ----------
export function yard() {
  const g = new T.Group(), core = new T.Group(); g.add(core); const dark = mat("#171022", { roughness: .5 }), violet = mat("#6a35ea"), steel = mat("#c9bce6", { metalness: 1, roughness: .22 }), lamp = glow(GREEN, 1.5);
  const ring = new T.Group(); core.add(ring); mesh(new T.TorusGeometry(1.86, .17, 24, 110), violet, 0, 0, 0, ring); mesh(new T.TorusGeometry(1.86, .05, 12, 110), glow("#a071ff", 1.6), 0, 0, .17, ring); mesh(new T.CylinderGeometry(1.8, 1.8, .12, 80).rotateX(1.571), dark, 0, 0, -.18, ring);
  const S = .36, cubes = []; [1, 3, 5, 6, 5, 3, 1].forEach((n, r) => { for (let i = 0; i < n; i++) { const o = mesh(box(S - .02, S - .02, .42, .05), (i + r) % 4 === 3 ? mat("#a4f79b", { roughness: .25 }) : mat("#4fd64c", { roughness: .3 }), 0, 0, 0, core); cubes.push({ o, home: new T.Vector3(-.82 + i * S, (3 - r) * S, .14) }); } });
  cubes.sort((a, b) => a.home.y - b.home.y || a.home.x - b.home.x);
  // Hütchen und Absperrung
  const cone = (x, y, z, s) => { const c = new T.Group(); c.position.set(x, y, z); c.scale.setScalar(s); core.add(c); mesh(box(.86, .1, .86, .04), dark, 0, 0, 0, c); mesh(new T.CylinderGeometry(.07, .34, 1.05, 40), mat(GREEN), 0, .55, 0, c); mesh(new T.CylinderGeometry(.17, .235, .22, 40), mat(WHITE), 0, .58, 0, c); mesh(new T.CylinderGeometry(.275, .31, .1, 40), mat(WHITE), 0, .26, 0, c); return c; };
  const cones = [cone(-2.35, -1.95, .9, 1), cone(2.45, -1.95, .5, .82), cone(-1.55, -2, 1.5, .62)];
  const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = 512; cv.height = 64; x.fillStyle = "#6df266"; x.fillRect(0, 0, 512, 64); x.fillStyle = "#08060d"; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 64, 64); x.lineTo(i * 64 + 32, 64); x.lineTo(i * 64 + 80, 0); x.lineTo(i * 64 + 48, 0); x.fill(); } const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 6;
  const fence = new T.Group(); fence.position.set(.75, -1.72, 1.55); fence.rotation.y = -.22; core.add(fence); mesh(box(2.3, .34, .1, .03), dark, 0, .2, 0, fence); mesh(new T.PlaneGeometry(2.24, .28), new T.MeshStandardMaterial({ map: tex, roughness: .45 }), 0, .2, .056, fence); const lights = [-.95, .95].map(v => { mesh(box(.09, .95, .09, .02), steel, v, .02, -.08, fence); mesh(box(.12, .07, .6, .02), dark, v, -.42, -.05, fence); const m = glow(GREEN, .2); mesh(new T.SphereGeometry(.13, 24, 16), m, v, .58, -.06, fence); const h = puff(GREEN, 0, fence); h.position.set(v, .58, 0); return { m, h }; });
  const hammer = new T.Group(), swing = new T.Group(); g.add(hammer); hammer.add(swing); mesh(new T.CylinderGeometry(.07, .09, 1.5, 20), violet, 0, .75, 0, swing); mesh(new T.CylinderGeometry(.1, .1, .5, 20), dark, 0, .28, 0, swing); mesh(box(.78, .36, .36, .06), steel, 0, 1.58, 0, swing); mesh(box(.07, .4, .4, .02), lamp, -.24, 1.58, 0, swing);
  const sparks = Array.from({ length: 18 }, () => mesh(new T.TetrahedronGeometry(.06), new T.MeshBasicMaterial({ color: "#d9ffcf" }), 0, 0, 0, core)), at = new T.Vector3(2, 0, 1), STEP = .2, N = cubes.length, HOLD = N * STEP + 3.4, LOOP = HOLD + 1.3; let t0 = 0, now = -9, hit = -9;
  return { g, act() { const c = (now - t0) % LOOP; if (c < HOLD) t0 = now - HOLD; }, update(t, dt, still) {
    if (t - now > .5) t0 = t; now = t; const c = still ? N * STEP + 1 : (t - t0) % LOOP, idx = Math.floor(c / STEP), busy = idx < N, burst = Math.max(0, c - HOLD), done = c > N * STEP && !burst, beat = done ? Math.max(0, 1 - (c - N * STEP) * 1.6) : 0;
    core.rotation.set(0, Math.sin(t * .5) * .2 - .12, 0); g.position.y = .12 + Math.sin(t * .9) * .04; ring.scale.setScalar(1 + Math.sin(beat * Math.PI) * .07);
    cubes.forEach(({ o, home }, i) => { const q = Math.min(1, Math.max(0, (c - i * STEP) / (STEP * .9))), e = 1 - (1 - q) ** 2; o.visible = q > 0 && burst < 1.25; const a = rnd(i) * 6.283, v = 1.5 + rnd(i + 5) * 3; o.position.set(home.x + Math.cos(a) * v * burst, home.y + (Math.sin(a) * v + 2) * burst - 5 * burst * burst, home.z + (1 - e) * 1.3 + burst * (1 + rnd(i + 3) * 3)); o.rotation.set(burst * 6 * rnd(i), burst * 7 * rnd(i + 1), 0); o.scale.setScalar((.4 + .6 * e) * (1 + Math.sin(beat * Math.PI) * .08) * Math.max(.001, 1 - Math.max(0, burst - .8) * 2.2)); });
    const next = busy ? cubes[idx].home : null, f = (c % STEP) / STEP, k = 1 - Math.exp(-dt * 16); if (still) at.set(1.85, -.2, .9); else { at.x += ((next ? next.x + 1.25 : 2.1) - at.x) * k; at.y += ((next ? next.y - .95 : -.1 + Math.sin(t * 1.7) * .1) - at.y) * k; at.z += ((next ? 1.05 : .9) - at.z) * k; } hammer.position.copy(at); swing.rotation.set(-.25, 0, busy ? .75 - Math.sin(f * Math.PI) * .75 : -.35 + Math.sin(t * 1.4) * .08);
    if (busy && f > .82) hit = t; sparks.forEach((s, i) => { const q = (t - hit) * 2.6 - rnd(i) * .1, h = cubes[Math.min(N - 1, idx)].home, a = i * 2.4; s.visible = q > 0 && q < 1 && busy; s.position.set(h.x + Math.cos(a) * q * .9, h.y + Math.sin(a) * q * .9, .5 + q * .6); s.scale.setScalar(1 - q); });
    lights.forEach(({ m, h }, i) => { const v = Math.sin(t * 4.5 + i * Math.PI) > 0 ? 1 : 0; m.emissiveIntensity = .2 + v * 3; h.material.opacity = v * .7; }); cones.forEach((q, i) => { q.rotation.z = Math.sin(t * 9 + i) * .05 * (burst ? 1 : 0); q.position.y = -1.95 + (burst ? Math.abs(Math.sin(burst * 7 + i)) * .3 * Math.max(0, 1 - burst) : 0); });
  } };
}

// ---------- Plattenspieler ----------
export function turntable(name) {
  const g = new T.Group(), deck = new T.Group(), X = -.5; g.add(deck);
  const shell = mat("#1b1230", { metalness: .4 }), steel = mat("#d8caf2", { metalness: 1, roughness: .2 }), green = glow(GREEN, 1.4), violet = mat("#6a35ea"), dark = mat("#0d0a14");
  mesh(box(4.9, .46, 3.7, .16), shell, 0, 0, 0, deck); mesh(box(4.94, .05, 3.74, .02), green, 0, -.07, 0, deck);
  for (const [x, z] of [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]]) mesh(new T.CylinderGeometry(.24, .28, .2, 28), dark, x, -.32, z, deck);
  // Platte mit Rillen, das Etikett zeigt das Cover
  const plate = new T.Group(); plate.position.set(X, .27, 0); deck.add(plate); mesh(new T.CylinderGeometry(1.62, 1.66, .12, 80), steel, 0, 0, 0, plate);
  const beads = new T.InstancedMesh(new T.BoxGeometry(.05, .05, .03), green, 72), M = new T.Matrix4(); plate.add(beads); for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; M.makeRotationY(-a + Math.PI / 2).setPosition(Math.cos(a) * 1.65, 0, Math.sin(a) * 1.65); beads.setMatrixAt(i, M); }
  const canvas = s => { const c = document.createElement("canvas"); c.width = c.height = s; return [c, c.getContext("2d")]; };
  const [gc, gx] = canvas(1024); gx.fillStyle = "#0b0812"; gx.fillRect(0, 0, 1024, 1024); for (let r = 190; r < 506; r += 3.2) { const quiet = [262, 335, 412].some(q => Math.abs(r - q) < 4); gx.strokeStyle = quiet ? "#050308" : `rgb(${40 + rnd(r) * 26} ${32 + rnd(r) * 22} ${58 + rnd(r) * 34})`; gx.lineWidth = quiet ? 5 : 1.5; gx.beginPath(); gx.arc(512, 512, r, 0, 7); gx.stroke(); }
  // Lichtkeile, damit man das Drehen sieht
  for (const a of [.4, 3.55]) { const w = gx.createConicGradient(a, 512, 512); w.addColorStop(0, "rgb(150 110 255/0)"); w.addColorStop(.05, "rgb(150 110 255/.3)"); w.addColorStop(.1, "rgb(150 110 255/0)"); gx.fillStyle = w; gx.beginPath(); gx.arc(512, 512, 506, 0, 7); gx.arc(512, 512, 190, 0, 7, true); gx.fill(); }
  const groove = new T.CanvasTexture(gc); groove.colorSpace = T.SRGBColorSpace; groove.anisotropy = 8; const vinyl = mat("#0b0812"), disc = mesh(new T.CylinderGeometry(1.52, 1.52, .05, 96), [vinyl, new T.MeshPhysicalMaterial({ map: groove, roughness: .34, clearcoat: .7, clearcoatRoughness: .25 }), vinyl], 0, .09, 0, plate);
  const [lc, lx] = canvas(512), [sc, sx] = canvas(512), label = new T.CanvasTexture(lc), art = new T.CanvasTexture(sc); for (const q of [label, art]) { q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; }
  mesh(new T.CircleGeometry(.56, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: label, roughness: .6 }), 0, .12, 0, plate); mesh(new T.CylinderGeometry(.035, .035, .18, 16), steel, 0, .18, 0, plate);
  // Hülle hinter dem Gerät
  const sleeve = new T.Group(); mesh(box(2.5, 2.5, .07, .02), dark, 0, 0, 0, sleeve); mesh(new T.PlaneGeometry(2.44, 2.44), new T.MeshStandardMaterial({ map: art, roughness: .5 }), 0, 0, .04, sleeve); sleeve.position.set(-1.05, 1.25, -2.25); sleeve.rotation.set(-.16, .12, .06); deck.add(sleeve);
  // Tonarm: wandert mit dem Lied nach innen
  const arm = new T.Group(); arm.position.set(1.8, .5, -1.15); deck.add(arm); mesh(new T.CylinderGeometry(.3, .34, .34, 40), shell, 1.8, .32, -1.15, deck); mesh(new T.CylinderGeometry(.16, .16, .3, 32), steel, 0, 0, 0, arm);
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, .1, -.55], [0, .1, .2], [.06, .1, 1], [0, .06, 1.9]].map(p => new T.Vector3(...p))), 50, .045, 14), steel, 0, 0, 0, arm); mesh(new T.CylinderGeometry(.17, .17, .32, 30).rotateX(Math.PI / 2), violet, 0, .1, -.62, arm); mesh(box(.2, .1, .42, .04), green, 0, .02, 2.08, arm); mesh(new T.ConeGeometry(.03, .1, 10).rotateX(Math.PI), steel, 0, -.07, 2.2, arm);
  // Regler und Knöpfe
  mesh(box(.12, .03, 1.1, .01), dark, 2.05, .235, .75, deck); const fader = mesh(box(.3, .12, .16, .04), violet, 2.05, .28, .6, deck); const knob = mesh(new T.CylinderGeometry(.19, .21, .12, 32), green, -2.1, .28, 1.45, deck); mesh(new T.CylinderGeometry(.11, .12, .1, 28), violet, 1.55, .27, 1.52, deck);
  // Noten schweben auf, solange Musik läuft
  const notes = [GREEN, "#9a70ff", WHITE, GREEN, "#9a70ff"].map((c, i) => {
    const n = new T.Group(), m = mat(c), two = i % 2; const head = x => { const h = mesh(new T.SphereGeometry(.17, 24, 18), m, x, 0, 0, n); h.scale.set(1.2, .85, .8); h.rotation.z = .4; mesh(new T.CylinderGeometry(.04, .04, .8, 14), m, x + .16, .4, 0, n); };
    head(0); if (two) { head(.6); const b = mesh(box(.72, .15, .1, .04), m, .46, .8, 0, n); b.rotation.z = .02; } else { const f = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.16, .8, 0], [.3, .62, 0], [.46, .5, 0], [.4, .25, 0]].map(p => new T.Vector3(...p))), 24, .045, 10), m, 0, 0, 0, n); f.position.z = 0; }
    g.add(n); return n;
  });
  const cover = im => {
    for (const [c, x, q] of [[lc, lx, label], [sc, sx, art]]) {
      if (im) x.drawImage(im, 0, 0, 512, 512); else { const v = x.createLinearGradient(0, 0, 512, 512); v.addColorStop(0, "#6df266"); v.addColorStop(.5, "#6df266"); v.addColorStop(.5, "#6a35ea"); v.addColorStop(1, "#6a35ea"); x.fillStyle = v; x.fillRect(0, 0, 512, 512); x.fillStyle = "#08060d"; x.textAlign = "center"; x.font = `900 ${c === lc ? 84 : 118}px Anybody, sans-serif`; x.fillText(name, 256, c === lc ? 160 : 292, 440); }
      q.needsUpdate = true;
    }
  }; cover();
  let speed = 0, swing = 0, push = 0, spin = 0;
  return { g, disc, cover, scratch() { push = -13; }, update(t, dt, on, part) {
    speed += ((on ? 3.5 : 0) - speed) * (1 - Math.exp(-dt * 1.6)); push *= Math.exp(-dt * 5); spin += (speed + push) * dt; plate.rotation.y = -spin;
    const want = on ? .5 + part * .27 : 0; swing += (want - swing) * (1 - Math.exp(-dt * 2.2)); arm.rotation.y = -swing; arm.rotation.x = -.1 * Math.min(1, Math.abs(want - swing) * 6) - (on ? 0 : .02); fader.position.z = .75 + Math.sin(t * .3) * .12; knob.material.emissiveIntensity = on ? 1.4 + Math.sin(t * 6) * .4 : .25;
    const live = Math.min(1, speed / 3.5); beads.visible = true; notes.forEach((n, i) => { const k = (t * .16 + i / 5) % 1, a = i * 1.9 + t * .12; n.position.set(Math.sin(a) * 2.1 + (i - 2) * .35, .7 + k * 2.6, .6 + Math.cos(a) * .7); n.rotation.set(0, Math.sin(t + i) * .5, Math.sin(t * .9 + i * 2) * .25); n.scale.setScalar(live * Math.sin(k * Math.PI) ** .6 * .8 + .0001); });
    sleeve.position.y = 1.25 + Math.sin(t * 1.1) * .03; deck.position.y = on ? Math.abs(Math.sin(t * 4)) * .025 * live : 0;
  } };
}

// ---------- Mangaband: dreht sich beim Wechsel einmal, die Seiten flattern, danach steht das neue Cover vorn ----------
export function manga(paint) {
  const g = new T.Group(), book = new T.Group(), W = 2.5, H = 3.75, D = .46; g.add(book);
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; return [c, c.getContext("2d"), q]; };
  const [, fx, front] = canvas(1024, 1536), [, px, page] = canvas(512, 768), [, ex, edge] = canvas(64, 256), [, sx, seal] = canvas(256, 256); fx.scale(2, 2);
  // Schnittkante aus vielen Seiten und eine gezeichnete Innenseite
  ex.fillStyle = "#e6dff5"; ex.fillRect(0, 0, 64, 256); for (let i = 0; i < 64; i += 2) { ex.fillStyle = `rgb(120 100 160/${.15 + rnd(i) * .4})`; ex.fillRect(i, 0, 1, 256); }
  px.fillStyle = WHITE; px.fillRect(0, 0, 512, 768); px.lineWidth = 9; px.strokeStyle = BLACK; [[[30, 30], [482, 30], [482, 220], [30, 290]], [[30, 312], [270, 276], [230, 520], [30, 520]], [[292, 273], [482, 243], [482, 520], [252, 520]], [[30, 542], [482, 542], [482, 738], [30, 738]]].forEach((q, n) => { px.save(); px.beginPath(); q.forEach((p, i) => i ? px.lineTo(...p) : px.moveTo(...p)); px.closePath(); px.fillStyle = ["#fff", BLACK, VIOLET, "#fff"][n]; px.fill(); px.stroke(); px.clip(); px.fillStyle = n === 1 ? GREEN : BLACK; const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2; for (let i = 0; i < 40; i++) { const a = rnd(i + n * 50) * 6.283, d = .01 + rnd(i + n) * .03; px.beginPath(); px.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 50); px.lineTo(cx + Math.cos(a - d) * 500, cy + Math.sin(a - d) * 500); px.lineTo(cx + Math.cos(a + d) * 500, cy + Math.sin(a + d) * 500); px.fill(); } px.restore(); });
  const paper = new T.MeshStandardMaterial({ map: edge, roughness: .8 }), shell = mat("#6a35ea"), dark = mat("#171022"), leaf = new T.MeshStandardMaterial({ map: page, roughness: .75, side: T.DoubleSide });
  mesh(new T.BoxGeometry(W - .1, H - .14, D - .08), paper, .02, 0, 0, book); mesh(box(W, H, .04, .015), shell, 0, 0, -D / 2, book); mesh(box(.05, H, D + .03, .02), dark, -W / 2, 0, 0, book);
  mesh(box(.02, H * .72, .16, .008), glow(GREEN, 1.1), -W / 2 - .025, 0, 0, book);
  const first = mesh(new T.PlaneGeometry(W - .12, H - .16), leaf, .02, 0, D / 2 - .035, book);
  const hinge = z => { const q = new T.Group(); q.position.set(-W / 2 + .02, 0, z); book.add(q); return q; };
  const lid = hinge(D / 2); mesh(box(W, H, .04, .015), dark, W / 2, 0, 0, lid); mesh(new T.PlaneGeometry(W - .015, H - .015), new T.MeshBasicMaterial({ map: front, toneMapped: false }), W / 2, 0, .0225, lid);
  const leaves = Array.from({ length: 7 }, (_, i) => { const q = hinge(D / 2 - .03 + i * .001); mesh(new T.PlaneGeometry(W - .12, H - .16), leaf, W / 2, 0, 0, q); return q; });
  // Siegel mit der Wertung
  const stamp = new T.Group(); stamp.position.set(W / 2 - .06, H / 2 - .12, D / 2 + .16); book.add(stamp); const star = new T.Shape(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, r = i % 2 ? .5 : .6; star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } star.closePath(); mesh(extrude(star, .08, .02, 3), glow(GREEN, .5), 0, 0, 0, stamp); const face = mesh(new T.CircleGeometry(.48, 48), new T.MeshBasicMaterial({ map: seal, transparent: true, toneMapped: false }), 0, 0, .065, stamp);
  // Geschwindigkeitslinien und Splitter
  const n = 54, lines = new T.InstancedMesh(new T.PlaneGeometry(1, 1).translate(.5, 0, 0), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .9 }), n), M = new T.Object3D(), col = new T.Color(); lines.frustumCulled = false; lines.position.z = -1.6; g.add(lines); for (let i = 0; i < n; i++) lines.setColorAt(i, col.set([WHITE, GREEN, "#8a55ff"][i % 3]));
  const bits = Array.from({ length: 12 }, (_, i) => mesh(i % 3 ? new T.TetrahedronGeometry(.12 + rnd(i) * .1) : new T.OctahedronGeometry(.15), mat([GREEN, "#7a45f5", WHITE][i % 3], { flatShading: true }), 0, 0, 0, g));
  let age = 9, waiting = -1, last = -1;
  const draw = i => { const s = paint(fx, i); front.needsUpdate = true; stamp.visible = !!s; if (s) { sx.clearRect(0, 0, 256, 256); sx.fillStyle = BLACK; sx.textAlign = "center"; sx.textBaseline = "middle"; sx.font = "900 150px Anybody, sans-serif"; sx.fillText(s, 128, 138, 200); seal.needsUpdate = true; } last = i; };
  return { g, show(i, still) { if (last < 0 || still) { draw(i); age = 9; return; } waiting = i; if (age > .55) age = 0; }, update(t, dt, still) {
    age += dt; const T1 = 1.25, q = Math.min(1, age / T1), e = q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2; if (waiting >= 0 && (e > .4 || still)) { draw(waiting); waiting = -1; }
    const wind = Math.sin(q * Math.PI), idle = still ? 0 : Math.max(0, Math.sin(t * .7)) ** 6 * .12; book.rotation.set(wind * .12, e * Math.PI * 2, -wind * .1); book.position.y = Math.sin(t * 1.1) * .07 + wind * .25; book.scale.setScalar(1 - wind * .08);
    lid.rotation.y = -(wind * .95 + idle); leaves.forEach((l, i) => { l.rotation.y = -Math.max(0, wind * (.88 - i * .11) + Math.sin(age * 22 - i) * .06 * wind + idle * (.8 - i * .1)); }); first.visible = true;
    const pop = Math.min(1, Math.max(0, (age - T1 * .8) / .45)), hit = pop === 1 ? 1 : 1 + 2.7 * (pop - 1) ** 3 + 1.7 * (pop - 1) ** 2; stamp.scale.setScalar(Math.max(.001, hit)); stamp.rotation.z = -.2 + Math.sin(t * 1.3) * .06;
    const burst = Math.max(0, 1 - age / 1.1), step = still ? 0 : Math.floor(t * 12); for (let i = 0; i < n; i++) { const a = (i + rnd(i)) / n * 6.2832, r = 2.35 + rnd(i * 3 + step) * .5 + (1 - burst) * .5, l = (.35 + rnd(i * 7 + step) * 1.5) * (.28 + burst * 1.5); M.position.set(Math.cos(a) * r, Math.sin(a) * r * 1.12, 0); M.rotation.set(0, 0, a); M.scale.set(l, (.018 + rnd(i) * .03) * (.7 + burst * 1.6), 1); M.updateMatrix(); lines.setMatrixAt(i, M.matrix); } lines.instanceMatrix.needsUpdate = true;
    bits.forEach((b, i) => { const a = i * 2.4 + t * .22, r = 2.1 + rnd(i + 9) * .7 + wind * .9; b.position.set(Math.cos(a) * r, Math.sin(a * 1.0) * r * .95, -.75 + Math.sin(a * 2 + i) * .45); b.rotation.set(t * .7 + i, t * .9 + i * 2 + wind * 4, 0); });
  } };
}

export const WORLDS = { gewehr: rifle, ziel: target, kristall: nexus, generator: () => generator(), globus: () => globe(), basis: outpost, tresor: vault, ring: sword, block: island, ball: rocket };
export { T, mat, glow, mesh, box, rnd, extrude, fuse, puff, GREEN, VIOLET, LILAC, BLACK, WHITE };
