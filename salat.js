// Salatköpfe um den Laptop für "Lettuce Go Boom". Der wütende Kopf platzt genau dann, wenn es im Trailer auf dem Bildschirm knallt.
export default function ({ T, mat, glow, mesh, box, puff, rnd, clamp, smooth }) {
  const g = new T.Group(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), O = new T.Vector3(), none = new T.Matrix4().makeScale(0, 0, 0);

  // Ein Blatt liegt wie eine Schale um den Kopf, der Rand ist gewellt, die Rippe in der Mitte hell
  const leaf = (out, { a, r, top, open, wide, wave, seed }, col) => {
    const NU = 18, NV = 9, first = out.p.length / 3, c = new T.Color();
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1, v = j / NV, th = .12 + v * top * (1 - .2 * u * u), w = wide * Math.sin(Math.min(1, v * 1.5 + .2) * Math.PI / 2) / Math.max(.62, Math.sin(th)), an = a + u * w, edge = Math.max(v ** 3, Math.abs(u) ** 3 * v);
      const rr = r * (1 + open * v * v) + wave * edge * Math.sin(u * 8 + seed * 5 + v * 3) + (Math.abs(u) < .1 ? .018 : 0) * (1 - v), y = -Math.cos(th) * r * .92 + wave * edge * Math.cos(u * 7 + seed * 3) * .8;
      out.p.push(Math.sin(th) * rr * Math.cos(an), y, Math.sin(th) * rr * Math.sin(an));
      c.copy(col[0]).lerp(col[1], smooth(v * 1.5)).lerp(col[2], edge * .75); if (Math.abs(u) < .1) c.lerp(col[0], .7 * (1 - v)); out.c.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = first + j * (NU + 1) + i; out.i.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2); }
  };
  const build = fill => { const o = { p: [], c: [], i: [] }, b = new T.BufferGeometry(); fill(o); b.setAttribute("position", new T.Float32BufferAttribute(o.p, 3)); b.setAttribute("color", new T.Float32BufferAttribute(o.c, 3)); b.setIndex(o.i); b.computeVertexNormals(); return b; };
  const tint = l => l.map(c => new T.Color(c)), GREENS = tint(["#e6f7b0", "#4fb52c", "#a8ec4a"]), REDS = tint(["#d6e88a", "#8c2448", "#d8487a"]);
  const head = (col, face) => build(o => [[4, .36, 2.95, .02, 1, .025], [5, .43, 2.6, .05, .85, .04], [6, .5, 2.15, .16, .72, .055], [7, .55, 1.75, .3, .62, .07]].forEach(([n, r, top, open, wide, wave], k) => { for (let i = 0; i < n; i++) if (!face || k < 1 || Math.cos((i + k * .5) / n * 6.283 + rnd(i + k * 9) * .3 - Math.PI / 2) < .45) leaf(o, { a: (i + k * .5) / n * 6.283 + rnd(i + k * 9) * .3, r, top: top + rnd(i * 3 + k) * .15, open: open * (.85 + rnd(i * 7 + k) * .3), wide, wave, seed: i + k * 11 }, col); }));
  const skin = () => new T.MeshPhysicalMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .5, clearcoat: .35, clearcoatRoughness: .4 });
  const angryHead = head(GREENS, true), green = head(GREENS), red = head(REDS), plant = skin();

  // ---------- Schwebende Köpfe, zwei davon Lollo rosso ----------
  const list = [[2.75, .75, -.6, 1.05], [-3.3, 1.25, -2.2, .95, 1], [2.45, -1, .9, .8], [-1.6, 2.15, -2.3, .85], [1.75, 2.2, -2.3, .9, 1], [-3.4, -.35, -1.8, .8], [2.95, -.2, -1.8, .75]].map(([x, y, z, size, dark], i) => ({ m: mesh(dark ? red : green, plant, 0, 0, 0, g), home: new T.Vector3(x, y, z), size, i, push: 0 }));

  // ---------- Der wütende Kopf ----------
  const angry = new T.Group(), face = new T.Group(), hot = skin(), white = mat("#fbfff2"), ink = mat("#10240a"), boot = mat("#e0322b"); hot.emissive.set("#ff1a0a"); hot.emissiveIntensity = 0; g.add(angry); angry.add(face); face.position.z = .12; mesh(angryHead, hot, 0, 0, 0, angry);
  const bump = mesh(new T.SphereGeometry(.42, 36, 26), new T.MeshPhysicalMaterial({ color: "#c9ee8c", roughness: .45, emissive: "#ff1a0a", emissiveIntensity: 0 }), 0, 0, .3, face); bump.scale.set(1.05, .95, .9);
  for (const s of [-1, 1]) {
    mesh(new T.SphereGeometry(.13, 24, 18), white, s * .16, .07, .64, face).scale.set(1, 1.05, .55); mesh(new T.SphereGeometry(.06, 18, 14), ink, s * .135, .05, .715, face);
    const brow = mesh(box(.29, .08, .08, .03), ink, s * .17, .2, .7, face); brow.rotation.z = s * .5;
    mesh(new T.SphereGeometry(.13, 22, 16), white, 0, 0, 0, angry).userData.hand = s; const foot = mesh(new T.SphereGeometry(.13, 22, 16), boot, s * .17, -.6, .12, angry); foot.scale.set(1, .7, 1.45);
  }
  mesh(box(.36, .16, .06, .03), ink, 0, -.18, .67, face); for (const y of [-.145, -.215]) for (let i = 0; i < 4; i++) mesh(box(.072, .06, .05, .012), white, (i - 1.5) * .08, y, .695, face);
  const hands = angry.children.filter(o => o.userData.hand), HOME = new T.Vector3(-2.5, -.95, 1.15);

  // ---------- Knall: Blätter, Köpfe, Münzen, Feuer, Rauch und Druckwelle ----------
  const swarm = (geo, m, n) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; for (let i = 0; i < n; i++) o.setMatrixAt(i, none); g.add(o); return { o, n, at: 0, bits: Array.from({ length: n }, () => ({ p: new T.Vector3(), v: new T.Vector3(), r: 0, w: 0, size: 0, life: 0 })) }; };
  const single = build(o => leaf(o, { a: Math.PI / 2, r: .5, top: 1.7, open: .35, wide: .62, wave: .09, seed: 2 }, GREENS)); single.translate(0, .1, -.4);
  const leaves = swarm(single, plant, 90), heads = swarm(green, plant, 16), coins = swarm(new T.CylinderGeometry(.13, .13, .045, 26), mat("#ffc21a", { metalness: .55, roughness: .22, emissive: "#a85c00", emissiveIntensity: .45 }), 26);
  const fire = Array.from({ length: 14 }, (_, i) => { const s = puff(["#fff2a0", "#ffb21c", "#ff6a12"][i % 3], 0, g); if (i < 9) s.material.blending = T.AdditiveBlending; else s.material.color.set("#6a4632"); s.visible = false; return { s, i, v: new T.Vector3(), life: 0 }; });
  const ring = mesh(new T.TorusGeometry(1, .035, 10, 72), new T.MeshBasicMaterial({ color: "#ffe27a", transparent: true, depthWrite: false }), 0, 0, 0, g); ring.visible = false; let wave = 9, seed = 1, shake = 0;
  const R = () => rnd(seed++), throwAll = (s, n, from, speed, size, aim) => { for (let k = 0; k < n; k++) { const b = s.bits[s.at = (s.at + 1) % s.n]; b.p.copy(from); b.v.set((R() - .5) * 2, R() * 1.5 - .35, (R() - .5) * 2).normalize().multiplyScalar(speed * (.45 + R() * .75)); if (aim) b.v.add(aim); b.r = R() * 6; b.w = (R() - .5) * 14; b.size = size * (.7 + R() * .6); b.life = 1.5 + R() * .8; } };
  const boom = (from, big, aim) => {
    throwAll(leaves, big ? 45 : 26, from, 6.5, .75, aim); throwAll(coins, 13, from, 5.5, 1, aim); if (aim) throwAll(heads, 8, from, 4.6, .62, aim);
    fire.forEach(f => { f.life = 1; f.s.visible = true; f.s.position.copy(from); f.v.set((R() - .5) * 3, (R() - .3) * 2.6, (R() - .2) * 1.6); }); ring.position.copy(from); wave = 0; shake = big ? 1 : .7;
  };
  const fly = (s, dt) => { let busy = false; s.bits.forEach((b, i) => { if (b.life <= 0) return; busy = true; b.life -= dt; b.v.y -= 7.5 * dt; b.v.multiplyScalar(Math.exp(-dt * .7)); b.p.addScaledVector(b.v, dt); b.r += b.w * dt; s.o.setMatrixAt(i, b.life <= 0 ? none : M.compose(b.p, Q.setFromEuler(E.set(b.r, b.r * .7, b.r * .4)), S.setScalar(b.size * clamp(b.life * 3)))); }); if (busy) s.o.instanceMatrix.needsUpdate = true; };

  let out = 0, fuse = -1, gone = 9, last = 0, burst = false;
  return {
    g, boom, light() { if (fuse < 0 && gone > 1) fuse = 0; }, shake: () => shake, popped: () => { const b = burst; burst = false; return b; },
    // film = Sekunde der Schleife auf dem Bildschirm oder -1, booms = [Kopf platzt, Salat fliegt aus dem Bildschirm]
    update(t, dt, open, near, film, booms, still) {
      out += ((open > .55 ? 1 : 0) - out) * (1 - Math.exp(-dt * 3.2)); shake *= Math.exp(-dt * 6);
      list.forEach(o => {
        const b = clamp(out * 1.5 - o.i * .06), p = 1 - (1 - b) ** 3; o.push = Math.max(o.push * Math.exp(-dt * 2.4), shake > .6 ? 1 : 0);
        o.m.position.set(o.home.x * near * p * (1 + o.push * .1), .2 + (o.home.y - .2) * p + Math.sin(t * .9 + o.i * 2) * .1 * p + Math.sin(p * Math.PI) * .7, o.home.z * p - .6 * (1 - p)); o.m.scale.setScalar(o.size * p + .001);
        o.m.rotation.set(.85 + Math.sin(t * .6 + o.i) * .3 + o.push, t * .35 + o.i * 1.7 + (1 - p) * 7 + o.push * 2, Math.sin(t * .4 + o.i * 3) * .25);
      });
      HOME.set(near < .8 ? -1.4 : -1.5, -1.05, 1.6);
      // Zündschnur: vom Trailer gesteuert oder von einem Klick
      let heat = 0; const [b1, b2] = booms, on = film >= 0, hit = b => on && last >= 0 && last < b && film >= b && film - b < .6;
      if (fuse >= 0) { fuse += dt; heat = fuse / .8; } else if (on && gone > 1 && film < b1) heat = clamp((film - b1 + 1.75) / 1.75);
      if (!still && ((fuse >= .8) || (hit(b1) && gone > 1))) { boom(O.copy(angry.position), true); gone = 0; burst = fuse >= 0 ? "klick" : "film"; fuse = -1; heat = 0; }
      if (!still && hit(b2)) { boom(O.set(near < .8 ? 0 : .25, .35, .3), false, new T.Vector3(0, 2.2, 5.5)); burst = "film"; } last = film;
      gone += dt; const back = clamp((gone - 1.6) / .7), pop = back >= 1 ? 1 : back <= 0 ? 0 : 1 - Math.cos(back * 7.5) * (1 - back) ** 2, flash = heat > 0 ? (.5 + .5 * Math.sin(heat * heat * 46)) * heat : 0, hop = Math.abs(Math.sin(t * (3.4 + heat * 9))), p = smooth(out);
      angry.visible = pop > 0; angry.scale.setScalar((near < .8 ? .72 : .98) * pop * p * (1 + heat * heat * .45) + .001); angry.scale.y *= .95 + hop * .07;
      angry.position.set(HOME.x + (heat > .3 ? Math.sin(t * 60) * .025 * heat : 0), HOME.y + hop * (.1 + heat * .05), HOME.z); angry.rotation.set(0, .32 + Math.sin(t * 1.3) * .22 * (1 - heat), Math.sin(t * 3.4) * .06);
      hot.emissiveIntensity = flash * 1.1; bump.material.emissiveIntensity = flash * .9; hands.forEach(h => { const s = h.userData.hand; h.position.set(s * (.72 + heat * .05), .12 + heat * .35 + Math.sin(t * (6 + heat * 16) + s) * .1, .3); });
      if (still) return; fly(leaves, dt); fly(heads, dt); fly(coins, dt);
      fire.forEach(f => { if (f.life <= 0) return; f.life -= dt * (f.i < 9 ? 1.9 : .8); f.s.visible = f.life > 0; f.s.position.addScaledVector(f.v, dt); f.s.material.opacity = clamp(f.life) ** 1.3 * (f.i < 9 ? .95 : .5); f.s.scale.setScalar(1.1 + (1 - clamp(f.life)) * (f.i < 9 ? 2.6 : 3.4)); });
      wave += dt; ring.visible = wave < .6; if (ring.visible) { const w = wave / .6; ring.scale.setScalar(.3 + (1 - (1 - w) ** 3) * 3.4); ring.material.opacity = (1 - w) ** 1.5; ring.rotation.set(1.15, .2, 0); }
    },
  };
}
