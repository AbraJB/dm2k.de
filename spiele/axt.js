// Axtwurf: Axt aufladen, zielen, flüchtende Survivor treffen. Alle Maße in Metern, die Kamera schaut nach -z.
import { splitter } from "./teile.js?v=37";
const LEN = 45, VOLL = .85, FALL = 7.5, AXT = "M4 21L14.5 7.5l1.6 1.2L5.8 22zM12.8 6.2c1.9-2.6 4.6-3.6 8-3.2-.3 1.7.1 3.4 1.2 5.2-2.6.3-4.8 1.2-6.6 2.9z";
const BAHN = [-7.5, -11, -14.5, -18.5, -23, -28, -33];
export default {
  id: "axt", titel: "Axtwurf", kurz: "Axt aufladen, zielen, flüchtende Survivor treffen.", so: "Halten zum Aufladen, loslassen zum Werfen. Je weiter der Wurf, desto mehr Punkte.", tipp: "Die Axt fliegt im Bogen: Ziel weit weg etwas höher und dorthin, wo der Survivor gleich ist.", finger: "Halten, ziehen, loslassen. Die Axt fliegt im Bogen: Ziel weit weg etwas höher und ein Stück voraus.", farbe: ["#0b4a1d", "#1d8a3a"], pfeil: false,
  held(W) { const g = new W.T.Group(), a = W.hatchet(); a.position.set(-.18, .18, 0); a.rotation.z = -.5; g.add(a); let s = 0; return { g, size: 1.75, update(t, dt, hot) { s += dt * hot * 9; g.rotation.set(.1, Math.sin(t * .7) * .45, -s); if (hot < .02) s = s % 6.283 > .05 ? s + dt * 3 : 0; } }; },
  bau(api) {
    const { T, W, tone, noise, tr, num, clamp } = api, scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .05, 120), V = T.Vector3, rnd = W.rnd, D = new T.Object3D(), col = new T.Color();
    // ---------- Wald ----------
    { const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#07040f"); g.addColorStop(.3, "#1a0d42"); g.addColorStop(.5, "#4a25a8"); g.addColorStop(1, "#4a25a8"); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; scene.background = q; }
    scene.fog = new T.Fog("#3f2095", 9, 62); scene.add(new T.HemisphereLight("#9f86ff", "#12351c", 1.5)); const moon = new T.DirectionalLight("#dcd2ff", 2.2); moon.position.set(-8, 14, -10); scene.add(moon); const front = new T.DirectionalLight("#b8ffb0", 1.1); front.position.set(3, 5, 8); scene.add(front); scene.add(cam);
    W.mesh(new T.CircleGeometry(7, 64), new T.MeshBasicMaterial({ color: "#8d70ea", fog: false, toneMapped: false }), -5, 8.5, -78, scene); const ring = W.puff("#7a50e8", .8, scene); ring.material.fog = false; ring.position.set(-5, 8.5, -79); ring.scale.setScalar(42);
    const flat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .9, flatShading: true, ...o });
    { const g = new T.PlaneGeometry(130, 100, 64, 50).rotateX(-Math.PI / 2).translate(0, 0, -42), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.max(0, Math.abs(x) - 20 - rnd(i) * 3) * .16 + Math.max(0, -z - 40) * .06); col.set(rnd(i * 3) > .5 ? "#1c5a2c" : "#17482a").multiplyScalar(.75 + rnd(i) * .5); c.push(col.r, col.g, col.b); } g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); scene.add(new T.Mesh(g, flat("#ffffff", { vertexColors: true }))); }
    // Vordere Bäume stehen zwischen den Laufwegen und fangen Äxte ab, die hinteren sind Kulisse
    const trees = [[-4.2, -9.3], [4.9, -9.2], [-8.5, -12.8], [1.9, -12.7], [9.5, -13], [-3, -21], [5.5, -20.7], [-12, -20.6], [13, -21.2], [-7.5, -25.6], [1, -25.5], [9, -25.4], [-14.5, -30.5], [-3.8, -30.4], [6, -30.6], [15.5, -30.5]].map(([x, z], i) => ({ x, z, r: .26 + rnd(i) * .1, h: 9 + rnd(i + 3) * 4 }));
    const back = Array.from({ length: 90 }, (_, i) => { const side = i % 3; return side ? { x: (side === 1 ? -1 : 1) * (19 + rnd(i) * 26), z: -6 - rnd(i + 7) * 50, r: .3 + rnd(i + 1) * .25, h: 9 + rnd(i + 3) * 7 } : { x: (rnd(i) - .5) * 76, z: -38 - rnd(i + 7) * 24, r: .3 + rnd(i + 1) * .25, h: 10 + rnd(i + 3) * 8 }; }), all = [...trees, ...back];
    { const g = new T.CylinderGeometry(.45, 1, 1, 8, 5).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + (y < .02 ? .55 : 0) + (rnd(Math.round(p.getX(i) * 50) + Math.round(y * 9)) - .5) * .16; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      const m = new T.InstancedMesh(g, flat("#241640"), all.length), b = new T.InstancedMesh(new T.ConeGeometry(.5, 1, 5).translate(0, .5, 0), flat("#241640"), all.length * 6), crown = new T.InstancedMesh(new T.ConeGeometry(1, 1, 7).translate(0, .5, 0), flat("#ffffff"), all.length * 3);
      all.forEach((o, i) => { D.position.set(o.x, -.05, o.z); D.rotation.set((rnd(i) - .5) * .06, i, (rnd(i + 5) - .5) * .06); D.scale.set(o.r, o.h, o.r); D.updateMatrix(); m.setMatrixAt(i, D.matrix);
        for (let j = 0; j < 6; j++) { const a = rnd(i * 7 + j) * 6.283; D.position.set(o.x, o.h * (.32 + j * .1), o.z); D.rotation.set(0, 0, 0); D.rotateY(a); D.rotateZ(-1.1 - rnd(i + j) * .3); D.scale.set(.14, 1.3 + rnd(i * 3 + j) * 1.2, .14); D.updateMatrix(); b.setMatrixAt(i * 6 + j, D.matrix); }
        for (let j = 0; j < 3; j++) { const s = o.r * 9 * (1 - j * .22); D.position.set(o.x, o.h * (.5 + j * .19), o.z); D.rotation.set(0, i + j, 0); D.scale.set(s, o.h * .34, s); D.updateMatrix(); crown.setMatrixAt(i * 3 + j, D.matrix); crown.setColorAt(i * 3 + j, col.set(["#1f6b34", "#1a5530", "#2a2060"][(i + j) % 3])); } }); scene.add(m, b, crown); }
    { const m = new T.InstancedMesh(new T.ConeGeometry(.05, .5, 3).translate(0, .22, 0), flat("#ffffff"), 900); for (let i = 0; i < 900; i++) { const z = -2.5 - rnd(i) ** 1.5 * 36; D.position.set((rnd(i + 300) - .5) * (10 - z * 1.3), 0, z); D.rotation.set((rnd(i + 1) - .5) * .7, i, (rnd(i + 2) - .5) * .7); D.scale.setScalar(.5 + rnd(i + 9) * .8); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, col.set(["#2f8a44", "#3fae45", "#236b38"][i % 3])); } scene.add(m); }
    // Generator, Mauer und Paletten als Deckung: [x, z, halbe Breite, Höhe, halbe Tiefe]
    const walls = [[6.2, -16.6, 1.3, 1.5, .55], [-6.8, -16.6, 1.8, 1.5, .2], [.2, -9.3, .7, 1.15, .1], [-11, -9.2, 1.2, 1.3, .2], [10.5, -30.5, 1.6, 1.4, .2]], gen = W.generator(true); gen.g.scale.setScalar(.62); gen.g.position.set(6.2, 1.16, -16.6); scene.add(gen.g); gen.g.traverse(o => { if (o.isSprite) o.material.fog = false; });
    const lamp = new T.PointLight("#8cff80", 60, 16); lamp.position.set(6.2, 3, -15.5); scene.add(lamp);
    { const g = new T.Group(), stone = flat("#4a3a78"), wood = flat("#6b4fae"); walls.forEach(([x, z, w, h], n) => { if (!n) return; if (n === 2) { for (let i = 0; i < 6; i++) W.mesh(new T.BoxGeometry(.17, h, .05), wood, x - w + .12 + i * .235, h / 2, z, g); for (const y of [.2, .6, 1]) W.mesh(new T.BoxGeometry(w * 2, .13, .06), wood, x, y, z + .06, g); return; } for (let r = 0; r < 5; r++) for (let i = 0; i < Math.round(w * 2 / .6); i++) { const u = (i + (r % 2) * .5) * .6 - w + .3; if (u > w || r === 4 && rnd(i + n) > .55) continue; W.mesh(new T.BoxGeometry(.57, h / 5 - .02, .38 + rnd(i * r + n) * .08), stone, x + u, (r + .5) * h / 5, z, g); } }); scene.add(W.fuse(g)); }
    const fog = Array.from({ length: 16 }, (_, i) => { const s = W.puff(i % 3 ? "#7a50e8" : "#3fae55", .16, scene); s.userData = { x: (rnd(i) - .5) * 40, z: -10 - rnd(i + 3) * 26 }; s.scale.set(13, 2.6, 1); return s; });

    // ---------- Survivor ----------
    const skin = ["#f0c7a4", "#8d5a3c", "#d79b72"], jacket = ["#f3effc", "#6df266", "#b99cff", "#ffd9f0", "#8fe3ff"], hair = ["#171022", "#5a3217", "#c98f3a"], soft = (c, e = .12) => new T.MeshStandardMaterial({ color: c, roughness: .75, emissive: c, emissiveIntensity: e });
    const caps = (r, l) => new T.CapsuleGeometry(r, l, 4, 10), part = (geo, m, x, y, z, p) => W.mesh(geo, m, x, y, z, p);
    const figur = i => {
      const g = new T.Group(), body = new T.Group(), hip = new T.Group(); g.add(body); body.add(hip); hip.position.y = .92; const j = soft(jacket[i % 5]), s = soft(skin[i % 3]), p = soft(i % 2 ? "#3a2a78" : "#2b2140", .2), h = soft(hair[(i + 1) % 3], .05), shoe = soft("#d9cdf2");
      const torso = new T.Group(); hip.add(torso); part(caps(.17, .3).scale(1.15, 1, .8), j, 0, .28, 0, torso); part(caps(.15, .06).scale(1.1, 1, .85), p, 0, .02, 0, hip); part(new T.CylinderGeometry(.05, .06, .12, 10), s, 0, .57, 0, torso); const head = new T.Group(); head.position.y = .72; torso.add(head); part(new T.SphereGeometry(.125, 18, 14).scale(.92, 1.1, 1), s, 0, 0, 0, head); part(new T.SphereGeometry(.137, 18, 10, 0, 6.283, 0, 1.7).rotateX(-.35), h, 0, .02, -.012, head); if (i % 2) part(caps(.045, .12), h, 0, -.06, -.14, head).rotation.x = .35;
      if (i % 3 === 0) part(W.box(.28, .36, .14, .05), p, 0, .3, -.19, torso);
      const limb = (x, y, r, l, a, b, end, parent) => { const u = new T.Group(), k = new T.Group(); u.position.set(x, y, 0); parent.add(u); part(caps(r, l - r), a, 0, -l / 2, 0, u); k.position.y = -l; u.add(k); part(caps(r * .85, l - r), b, 0, -l / 2, 0, k); end(k, l); return { u, k }; };
      const legs = [-.095, .095].map(x => limb(x, 0, .075, .43, p, p, (k, l) => part(W.box(.1, .09, .25, .035), shoe, 0, -l - .01, .05, k), hip)), arms = [-.24, .24].map(x => limb(x, .46, .052, .29, j, s, (k, l) => part(new T.SphereGeometry(.052, 10, 8), s, 0, -l, 0, k), torso));
      g.visible = false; scene.add(g); const shadow = part(new T.CircleGeometry(.42, 20).rotateX(-1.571), new T.MeshBasicMaterial({ color: "#05030a", transparent: true, opacity: .5, depthWrite: false }), 0, .025, 0, g);
      return { g, body, torso, head, legs, arms, shadow, on: false };
    };
    const crowd = Array.from({ length: 8 }, (_, i) => figur(i)), bits = splitter(api, scene, 140, .09, .05);
    const pose = (o, dt) => { // Laufbewegung, geduckt läuft sie flacher
      o.ph += dt * (o.duck ? 5 : 4.2 + o.v * 1.65); const run = clamp(o.v / 3), s = Math.sin(o.ph);
      o.legs.forEach((l, i) => { const a = o.ph + i * Math.PI, d = o.duck; l.u.rotation.x = -Math.sin(a) * .95 * run - d * 1.5; l.k.rotation.x = (.15 + Math.max(0, Math.cos(a)) * 1.5) * run + d * 2.1; }); o.arms.forEach((l, i) => { l.u.rotation.x = Math.sin(o.ph + i * Math.PI) * 1.1 * run - o.duck * .5; l.k.rotation.x = -1.45 * run - o.duck; l.u.rotation.z = (i ? 1 : -1) * .12; });
      o.torso.rotation.set(.22 * run + o.duck * .6, s * .16 * run, 0); o.head.rotation.x = -.15 * run - o.duck * .4; o.body.position.y = Math.abs(Math.cos(o.ph)) * .06 * run - o.duck * .42;
    };

    // ---------- Äxte ----------
    const hand = new T.Group(), grip = new T.Group(); cam.add(hand); hand.add(grip); const mine = W.hatchet(); mine.scale.setScalar(.27); mine.rotation.y = Math.PI / 2; grip.add(mine); { const glove = soft("#3a2a78", .25), sleeve = soft("#1c5a2c", .25); part(W.box(.085, .11, .1, .04), glove, 0, -.13, 0, grip); part(caps(.045, .3), sleeve, .03, -.29, .14, grip).rotation.x = -.85; }
    const axes = Array.from({ length: 9 }, () => { const g = new T.Group(), s = new T.Group(), a = W.hatchet(); W.fuse(a); a.scale.setScalar(.5); a.rotation.y = -Math.PI / 2; s.add(a); g.add(s); g.visible = false; scene.add(g); return { g, s, v: new V(), fly: false, age: 9, from: new V() }; }), trail = Array.from({ length: 24 }, () => { const s = W.puff("#6df266", 0, scene); s.material.fog = false; return { s, life: 0 }; }); let tn = 0, an = 0;
    // Nur Metall und Lack spiegeln die Umgebung, der Wald bleibt matt
    for (const o of [mine, gen.g, ...axes.map(a => a.g)]) o.traverse(q => { if (q.material?.isMeshPhysicalMaterial) { q.material.envMap = api.env; q.material.envMapIntensity = .8; } });
    const cross = api.make("div", "", api.layer); cross.id = "cross"; cross.hidden = true; cross.innerHTML = '<svg viewBox="0 0 76 76"><circle class="rail" cx="38" cy="38" r="31"/><circle class="fill" cx="38" cy="38" r="31" pathLength="1"/><circle class="dot" cx="38" cy="38" r="3.5"/></svg>'; const fill = cross.querySelector(".fill");
    const ammo = api.make("div", "", api.layer); ammo.id = "ammo"; ammo.hidden = true; const icons = Array.from({ length: 5 }, () => { ammo.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 24 24"><path d="${AXT}"/></svg>`); return ammo.lastElementChild; }), word = api.make("span", "", ammo); api.say(word, () => tr("Nachladen"));
    let left = 0, load = 0, hold = false, stock = 5, reload = 0, cool = 0, wait = 0, row = 0, hits = 0, thrown = 0, far = 0, ax = 0, ay = 0, sx = 0, sy = 0, swing = 9, shake = 0, wide = 1, lost = 0, lastTick = 0; const dir = new V(), A = new V(), B = new V(), P = new V(), ray = new T.Raycaster(), two = new T.Vector2();
    const supply = () => { icons.forEach((s, i) => s.classList.toggle("off", i >= stock)); word.hidden = !reload; };
    // Am Handy verdeckt der Finger das Ziel, dort sitzt das Fadenkreuz etwas darüber
    const aim = p => { sx = p.px; sy = p.touch ? Math.max(90, p.py - 84) : p.py; ax = sx / api.w * 2 - 1; ay = 1 - sy / api.h * 2; };
    const spawn = () => {
      const o = crowd.find(q => !q.on), used = new Set(crowd.filter(q => q.on).map(q => q.z)), lanes = BAHN.slice(0, wide < .8 ? 5 : 7).filter(z => !used.has(z)); if (!o || !lanes.length) return; const side = Math.random() < .5 ? -1 : 1, z = lanes[Math.random() * lanes.length | 0], e = -z * Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
      Object.assign(o, { on: true, z, edge: e + 1.2, x: side * (e + 1), dir: -side, base: 3.3 + Math.random() * 1.4 + (1 - left / LEN) * 1.2, v: 0, ph: Math.random() * 6, duck: 0, halt: Math.random() < .45 ? (Math.random() - .5) * e * 1.3 : null, pause: 0, dead: 0, fear: 0 }); o.v = o.base; o.g.visible = true; o.g.scale.setScalar(1); o.g.rotation.set(0, o.dir * Math.PI / 2, 0); o.body.rotation.set(0, 0, 0); o.shadow.visible = true;
    };
    const throwAxe = () => {
      const k = clamp(load / VOLL), o = axes[an]; an = (an + 1) % axes.length; ray.setFromCamera(two.set(ax, ay), cam); A.copy(ray.ray.direction).multiplyScalar(26).add(cam.position); o.from.set(.3, -.12, -.7).applyMatrix4(cam.matrixWorld); o.g.position.copy(o.from); dir.copy(A).sub(o.from).normalize(); o.v.copy(dir).multiplyScalar(15 + 23 * k); o.fly = true; o.age = 0; o.s.rotation.set(0, 0, 0); o.g.visible = true; o.near = false; swing = 0; load = 0; hold = false; cool = .3; thrown++; stock--; if (!stock) { reload = 1.3; setTimeout(() => { if (reload) tone(180, 90, .2, .4, "square"); }, 80); } supply(); noise(500, 1900, .28, .9, 1.2); tone(260, 120, .16, .25, "triangle");
    };
    const thunk = (o, soft) => { o.fly = false; o.age = 0; if (lost !== o) row = 0; noise(soft ? 300 : 700, 90, .14, .9, 1.5); tone(soft ? 90 : 170, 50, .14, .6, "sine"); bits.los(o.g.position, 7, 2.2, soft ? ["#2f8a44", "#17482a"] : ["#6b4fae", "#4a3a78"]); };
    const hit = (s, o) => {
      const d = Math.round(Math.hypot(s.x, s.z)), long = d >= 24; row++; hits++; far = Math.max(far, d); const n = d * 10 * Math.min(4, 1 + Math.floor(row / 3)) + (long ? 150 : 0); api.add(n); s.dead = .001; s.fall = s.dir; o.fly = false; o.g.visible = false; shake = .05; P.set(s.x, 1.1, s.z); bits.los(P, 20, 3.6, ["#8a55ff", "#6df266", "#f3effc"]); B.set(s.x, 2.2, s.z); const [x, y] = api.screen(B, cam); api.pop(`${d} m  +${num(n)}`, x, y); if (long) api.pop(tr("Weitwurf!"), api.w / 2, api.h * .26, "big");
      noise(1200, 150, .2, 1, .8); tone(140, 50, .22, .9, "sine"); tone(640 + row * 40, 1280 + row * 40, .14, .3, "square");
    };
    return { scene, cam, crowd, axes, aim, get stock() { return stock; },
      size(w, h) { cam.aspect = w / h; cam.fov = clamp(T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(24)) / cam.aspect)), 46, 74); wide = cam.aspect; cam.updateProjectionMatrix(); hand.position.set(Math.min(.4, .3 * cam.aspect + .02), -.2, -.7); hand.scale.setScalar(wide < .8 ? .8 : 1); },
      begin() { left = LEN; load = reload = cool = row = hits = thrown = far = 0; hold = false; stock = 5; wait = .1; swing = 9; crowd.forEach(o => { o.on = false; o.g.visible = false; }); axes.forEach(o => { o.fly = false; o.g.visible = false; }); cross.hidden = ammo.hidden = false; aim({ px: api.w / 2, py: api.h / 2 }); supply(); for (let i = 0; i < 2; i++) spawn(); },
      stop() { cross.hidden = ammo.hidden = true; hold = false; load = 0; }, leave() { cross.hidden = ammo.hidden = true; },
      move: aim, down(p) { aim(p); if (stock && !reload) { hold = true; load = Math.max(load, .001); } else tone(120, 90, .06, .3, "square"); }, up(p, cancel) { aim(p); if (hold && !cancel) { if (load > .12) throwAxe(); else { hold = false; load = 0; } } hold = false; if (cancel) load = 0; },
      key(e) { if (e.code === "KeyR" && stock < 5 && !reload) { stock = 0; reload = 1.3; supply(); return true; } },
      update(t, dt, run) {
        dt = Math.min(dt, .05);
        if (run) {
          left -= dt; api.time(Math.max(0, Math.ceil(left)), left / LEN); if (left < 5 && Math.ceil(left) !== lastTick) { lastTick = Math.ceil(left); tone(880, 860, .06, .2, "square"); }
          cool = Math.max(0, cool - dt); if (hold && !cool) { const was = load; load += dt; if (was < VOLL && load >= VOLL) tone(1500, 1500, .07, .25, "sine"); } if (reload && (reload -= dt) <= 0) { reload = 0; stock = 5; supply(); tone(300, 600, .12, .35, "square"); }
          wait -= dt; const max = wide < .8 ? 4 : 6; if (wait < 0 && crowd.filter(o => o.on && !o.dead).length < max) { spawn(); wait = .5 + left / LEN * .7; }
        } else if (!crowd.some(o => o.on) && !api.calm && (wait -= dt) < 0) { left = LEN; spawn(); wait = 1.5; }
        cross.style.transform = `translate(${sx}px,${sy}px)`; const k = clamp(load / VOLL); fill.style.strokeDashoffset = 1 - k; cross.classList.toggle("full", k === 1);
        // Kamera folgt dem Fadenkreuz ein wenig
        const e = 1 - Math.exp(-dt * 6); shake *= Math.exp(-dt * 9); cam.position.set(shake * Math.sin(t * 70), 1.65 + shake * Math.cos(t * 83) + (api.calm ? 0 : Math.sin(t * 1.3) * .012), 0); cam.rotation.set(cam.rotation.x + ((run ? ay * .05 : 0) + .015 - cam.rotation.x) * e, cam.rotation.y + ((run ? -ax * .1 : 0) - cam.rotation.y) * e, 0); cam.updateMatrixWorld();
        swing += dt; { const f = swing < .3 ? swing / .3 : 1, back = k * 1.05, gone = swing < .3 || !stock || reload || !run; grip.rotation.set(-.15 + back + (k === 1 ? Math.sin(t * 40) * .012 : 0) - (swing < .3 ? Math.sin(f * Math.PI) * 1.2 : 0), 0, -.12); grip.position.set(-ax * -.02, k * .12 - (swing < .3 ? 0 : 0), k * .1); const low = run ? (reload || !stock ? 1 : 0) : 1; hand.userData.low = (hand.userData.low ?? 1) + (low - (hand.userData.low ?? 1)) * (1 - Math.exp(-dt * 10)); hand.position.y = -.2 - hand.userData.low * .7; mine.visible = !(gone && swing < .3); hand.visible = hand.userData.low < .98; }
        crowd.forEach(o => {
          if (!o.on) return; const g = o.g;
          if (o.dead) { o.dead += dt; const f = clamp(o.dead / .35), m = clamp((o.dead - .55) / .5); o.body.rotation.set(-1.45 * f * f, 0, 0); o.body.position.y = .12 * f; o.shadow.visible = false; g.scale.setScalar(1 - m * .999); g.position.y = m * .8; if (m > 0 && Math.random() < .5) { const q = trail[tn]; tn = (tn + 1) % trail.length; q.s.position.set(o.x + (Math.random() - .5) * .7, .5 + m, o.z); q.life = .8; q.s.material.color.set("#8a55ff"); } if (m === 1) { o.on = false; g.visible = false; } return; }
          let want = o.base * (o.fear > 0 ? 1.45 : 1); o.fear -= dt; if (o.halt !== null && (o.x - o.halt) * o.dir > 0) { o.pause = .7 + Math.random() * .8; o.halt = null; if (Math.random() < .35) o.turn = true; } if (o.pause > 0) { o.pause -= o.fear > 0 ? dt * 6 : dt; want = 0; if (o.pause <= 0 && o.turn) { o.dir *= -1; o.turn = false; } } o.v += (want - o.v) * (1 - Math.exp(-dt * 9)); o.duck += ((o.pause > 0 ? 1 : 0) - o.duck) * (1 - Math.exp(-dt * 10));
          o.x += o.dir * o.v * dt; g.position.set(o.x, 0, o.z); const yaw = o.dir * Math.PI / 2; g.rotation.y += (yaw - g.rotation.y) * (1 - Math.exp(-dt * 11)); pose(o, dt); if (o.x * o.dir > o.edge) { o.on = false; g.visible = false; }
        });
        axes.forEach(o => {
          if (!o.fly) { if (o.g.visible && (o.age += dt) > 5) o.g.visible = false; return; }
          o.age += dt; const n = 4, h = dt / n; for (let i = 0; i < n && o.fly; i++) {
            const p = o.g.position; o.v.y -= FALL * h; p.addScaledVector(o.v, h);
            for (const s of crowd) if (run && s.on && !s.dead && o.fly) { const dx = p.x - s.x, dz = p.z - s.z, top = 1.85 - s.duck * .5; const q = Math.hypot(dx, dz); if (q < .46 && p.y > .05 && p.y < top + .12) { lost = o; hit(s, o); } else if (q < 2.2) s.fear = 1.2; }
            if (!o.fly) break; for (const s of trees) if (Math.hypot(p.x - s.x, p.z - s.z) < s.r * .95 + .06) { thunk(o); break; } if (!o.fly) break; for (const [x, z, w2, h2, d2] of walls) if (Math.abs(p.x - x) < w2 && Math.abs(p.z - z) < d2 + .08 && p.y < h2) { thunk(o); break; } if (!o.fly) break; if (p.y < .1 || p.z < -60) { p.y = Math.max(.1, p.y); thunk(o, true); }
          }
          A.copy(o.g.position).add(o.v); o.g.lookAt(A); if (o.fly) { o.s.rotation.x = o.age * 17; const q = trail[tn]; tn = (tn + 1) % trail.length; q.s.position.copy(o.g.position); q.life = .5; q.s.material.color.set("#6df266"); } else o.s.rotation.x = .5;
        });
        trail.forEach(q => { q.life = Math.max(0, q.life - dt * 1.7); q.s.visible = q.life > 0; q.s.material.opacity = q.life * .6; q.s.scale.setScalar(.35 + (1 - q.life) * .5); });
        fog.forEach((s, i) => { s.position.set(s.userData.x + Math.sin(t * .1 + i * 2) * 3, .7, s.userData.z); }); gen.update(t, 0); lamp.intensity = 40 + gen.bulb.emissiveIntensity * 9; bits.update(t, dt);
        if (run && left <= 0) { const n = hits, a = thrown ? Math.round(hits / thrown * 100) : 0, f = far; api.end(() => `${num(n)} ${tr("Treffer")}, ${a} % ${tr("Genauigkeit")}${f ? `, ${tr("weitester Wurf")} ${f} m` : ""}.`); }
      } };
  },
};
