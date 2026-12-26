// Finale: Die 3D-Objekte der ganzen Seite geraten in einen Strudel und setzen zusammen den Namen. Zeichnet mit der Fläche der Bühne oben, die hier unten gerade frei ist.
export default function ({ T, renderer, canvas, scene, objs, extrude, rnd, make, clamp, smooth, calm, tone, noise, playing, name }) {
  const el = make("div"), stage = make("div", "", el), home = canvas.parentElement, next = canvas.nextSibling, rows = name.split(/(?<=[a-z])(?=[A-Z])/).map(r => r.toUpperCase()); make("div", "", stage, "frei"); el.id = "finale"; el.setAttribute("aria-hidden", "true"); if (calm) el.className = "ruhig"; document.getElementById("keys").before(el);
  const world = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 80); world.environment = scene.environment; cam.position.z = 14;
  const sun = new T.DirectionalLight("#fff", 1.6), g = new T.PointLight("#6df266", 90, 30), v = new T.PointLight("#8a55ff", 110, 30); sun.position.set(2, 5, 8); g.position.set(-7, 2, 5); v.position.set(7, -3, 4); world.add(sun, g, v);

  // ---------- Kleine Ausgaben der Objekte, jede ein einziges Netz mit Farben an den Ecken ----------
  const join = parts => { const P = [], N = [], C = [], c = new T.Color(); for (const [geo, color, ...m] of parts) { const q = geo.index ? geo.toNonIndexed() : geo.clone(); for (const f of m) f(q); const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); c.set(typeof color === "function" ? color(p.getX(i), p.getY(i), p.getZ(i), i) : color); C.push(c.r, c.g, c.b); } } const out = new T.BufferGeometry(); for (const [k, a] of [["position", P], ["normal", N], ["color", C]]) out.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3)); out.computeBoundingSphere(); const s = .62 / out.boundingSphere.radius, o = out.boundingSphere.center; return out.translate(-o.x, -o.y, -o.z).scale(s, s, s); };
  const to = (x, y, z) => q => q.translate(x, y, z), rz = a => q => q.rotateZ(a), rx = a => q => q.rotateX(a), shape = pts => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; }, B = (x, y, z) => new T.BoxGeometry(x, y, z), slab = (pts, d) => new T.ExtrudeGeometry(shape(pts), { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).translate(0, 0, -d / 2);
  const G = "#6df266", L = "#b7ffae", W = "#f3effc", V = "#7a45ff", K = "#1a1129", cap = B(1, 1, .6); { const p = cap.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setXY(i, p.getX(i) * .74, p.getY(i) * .74); cap.computeVertexNormals(); }
  const kinds = [
    join([[B(.14, 1.7, .12), V], [slab([[-.12, .42], [.2, .4], [.62, .72], [.7, .3], [.6, -.18], [.2, .06], [-.12, .04]], .08), W, to(.02, .35, 0)]]), // Axt
    join([[new T.IcosahedronGeometry(.8, 2), (x, y, z, i) => Math.sin(x * 4 + 1) + Math.sin(y * 5) + Math.cos(z * 4.5) > -.25 ? G : V]]), // Globus
    join([[slab([[-.62, .36], [.62, .36], [.86, .1], [.98, -.52], [.72, -.62], [.42, -.2], [-.42, -.2], [-.72, -.62], [-.98, -.52], [-.86, .1]], .3), G], [B(.34, .1, .1), K, to(-.48, .08, .2)], [B(.1, .34, .1), K, to(-.48, .08, .2)], [new T.CylinderGeometry(.13, .13, .14, 8), W, rx(Math.PI / 2), to(.36, .05, .22)], [new T.CylinderGeometry(.13, .13, .14, 8), W, rx(Math.PI / 2), to(.6, .15, .22)]]), // Controller
    join([[B(1, 1.36, .3), W, to(.03, 0, 0)], [B(1.08, 1.44, .06), G, to(0, 0, .18)], [B(1.08, 1.44, .06), G, to(0, 0, -.18)], [B(.08, 1.44, .4), V, to(-.55, 0, 0)], [B(.5, .5, .03), V, to(.05, .22, .22)]]), // Buch
    join([[cap, L], [B(.34, .1, .02), K, to(0, -.08, .31)], [B(.1, .34, .02), K, to(0, 0, .31)]]), // Taste
    join([[new T.OctahedronGeometry(.8, 0).scale(.62, 1.15, .62), (x, y, z, i) => Math.floor(i / 3) % 2 ? L : G]]), // Kristall
    join([[new T.CylinderGeometry(.27, .27, 1, 10), G, to(0, -.2, 0)], [new T.ConeGeometry(.27, .62, 10), W, to(0, .61, 0)], [new T.CylinderGeometry(.31, .31, .1, 10), V, to(0, -.72, 0)]].map(p => p)), // Patrone
    join([[B(1.4, .74, .16), "#59d653"], [B(.4, .4, .2), L]]), // Geldbündel
  ];
  const small = Math.min(innerWidth, screen.width) < 760, N = small ? 960 : 1600, mat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .7, clearcoatRoughness: .2 }), per = Math.ceil(N / kinds.length);
  const sets = kinds.map(k => { const s = new T.InstancedMesh(k, mat, per); s.frustumCulled = false; world.add(s); return s; });
  const bits = Array.from({ length: per * kinds.length }, (_, i) => ({ set: sets[i % kinds.length], n: Math.floor(i / kinds.length), a: rnd(i) * 6.283, r: rnd(i + 300), h: rnd(i + 700) - .5, w: .6 + rnd(i + 900) * .8, sx: rnd(i + 40) * 6.283, sy: rnd(i + 80) * 6.283, late: rnd(i + 500), x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0, home: false }));
  // Lichtblitz und Druckwelle beim Umschlagen
  const flare = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, core: { value: 0 }, t: { value: 0 } }, vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `
    varying vec2 p;uniform float k,core,t;void main(){float r=length(p),a=atan(p.y,p.x);float s=exp(-r*11.)*1.3+exp(-r*4.2)*.34*(1.+.35*sin(a*9.+t*3.)*sin(a*5.-t*2.));float w=exp(-abs(r-k*1.05)*mix(60.,16.,k))*(1.-k)*step(.001,k);
    vec3 o=(mix(vec3(.42,.2,1.),vec3(.8,1.,.75),clamp(core*exp(-r*6.)*1.4,0.,1.))*s*core+vec3(.55,1.,.5)*w)*smoothstep(1.,.7,r);float m=max(o.r,max(o.g,o.b));gl_FragColor=vec4(o/max(m,.001),min(1.,m));}` })); flare.scale.setScalar(26); flare.position.z = -.5; flare.renderOrder = 5; world.add(flare);

  // ---------- Buchstaben abtasten ----------
  let visW = 10, visH = 9, size = .3, fitted = "";
  const measure = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || fitted === w + "x" + h) return; fitted = w + "x" + h; cam.aspect = w / h; cam.updateProjectionMatrix(); visH = 2 * 14 * Math.tan(cam.fov * Math.PI / 360); visW = visH * cam.aspect;
    // Im Hochformat stehen die Namensteile untereinander (Abra, JB), sonst werden die Buchstaben zu schmal
    const tight = visW < visH, lines = tight ? rows : [rows.join("")], c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), CW = c.width = 1200, wide = visW * (tight ? .9 : .84), gap = 14, font = () => { x.font = "900 300px Anybody, sans-serif"; x.letterSpacing = gap + "px"; }; font();
    const ms = lines.map(l => x.measureText(l)), full = Math.max(...ms.map(m => m.width)) - gap, up = Math.max(...ms.map(m => m.actualBoundingBoxAscent)), ink = up + Math.max(...ms.map(m => m.actualBoundingBoxDescent)), lead = ink * 1.14, high = ink + lead * (lines.length - 1), tall = Math.min(visH * .56, wide * (tight ? .52 * lines.length : .34)), CH = c.height = Math.round(CW * tall / wide);
    font(); x.setTransform(CW / full, 0, 0, CH / high, 0, 0); x.fillStyle = "#fff"; lines.forEach((l, i) => x.fillText(l, (full - ms[i].width + gap) / 2, up + lead * i));
    const px = x.getImageData(0, 0, CW, CH).data, on = (a, b) => px[(Math.floor(b) * CW + Math.floor(a)) * 4 + 3] > 120; let area = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 120) area += 4;
    let step = Math.sqrt(area / (bits.length * .9) * 1.155), spots; for (;;) { spots = []; for (let j = 0, b = step * .5; b < CH; b += step * .866, j++) for (let a = step * (j % 2 ? 1 : .5); a < CW; a += step) if (on(a, b)) spots.push([a, b]); if (spots.length <= bits.length) break; step *= 1.02; }
    size = step / CW * wide * (visW < visH ? 1.2 : 1.34); spots.sort((p, q) => rnd(p[0] * 3 + p[1]) - rnd(q[0] * 3 + q[1]));
    bits.forEach((o, i) => { const s = spots[i]; o.home = !!s; if (s) { o.x = (s[0] / CW - .5) * wide; o.y = (.5 - s[1] / CH) * tall; } else { const a = rnd(i + 11) * 6.283; o.x = Math.cos(a) * visW * (.5 + rnd(i) * .2); o.y = Math.sin(a) * visH * (.46 + rnd(i + 5) * .2); } });
  };
  new ResizeObserver(() => measure()).observe(stage);
  const o3 = new T.Object3D(), mouse = { x: 99, y: 99, push: 0 }, view = e => { const b = stage.getBoundingClientRect(); return [((e.clientX - b.x) / b.width - .5) * visW, (.5 - (e.clientY - b.y) / b.height) * visH]; };
  if (!calm) { stage.addEventListener("pointermove", e => { [mouse.x, mouse.y] = view(e); mouse.push = 1; }); stage.addEventListener("pointerleave", () => { mouse.x = mouse.y = 99; }); addEventListener("pointerup", e => { if (e.pointerType === "touch") mouse.x = mouse.y = 99; }); }
  stage.addEventListener("click", e => { if (calm || p < .8) return; const [x, y] = view(e); for (const o of bits) { const dx = o.x + o.ox - x, dy = o.y + o.oy - y, d = Math.hypot(dx, dy) + .2, f = 13 / (1 + d * d * .35); o.vx += dx / d * f; o.vy += dy / d * f; } tone(150, 45, .4, .6, "sine"); });

  let live = false, p = 0, spin = 0, burst = -1, prevP = 0;
  const big = small ? objs.filter((_, i) => i % 2) : objs, giants = big.map((o, i) => ({ o, a: i / big.length * 6.283 })); // am Handy nur jedes zweite große Objekt, das hält die Seite flüssig
  const enter = () => { live = true; stage.prepend(canvas); measure(); giants.forEach(({ o }) => world.add(o.root)); }, leave = () => { live = false; home.insertBefore(canvas, next); giants.forEach(({ o }) => { scene.add(o.root); o.root.visible = false; }); p = prevP = 0; };
  return {
    el,
    draw(t, dt) {
      const b = el.getBoundingClientRect(), vh = innerHeight; if (b.top > vh || b.bottom < 0) { if (live) leave(); return; } if (!live) enter(); measure(); mouse.push *= Math.exp(-dt * 2.2); // nur bewegte Zeiger wirbeln, danach steht der Name wieder ganz da
      const goal = calm ? 1 : clamp((vh * .75 - b.top) / (b.height - vh * .55)); p += (goal - p) * (calm ? 1 : 1 - Math.exp(-dt * 5)); spin += dt * (.35 + smooth(p / .5) * 3.4 * (1 - smooth((p - .55) / .15)));
      if (!calm && prevP < .5 && p >= .5) { burst = t; if (playing()) { tone(90, 32, .7, .8, "sine"); noise(2400, 200, .7, .18); } } else if (p < .45) burst = -1; prevP = p;
      const pull = smooth(p / .5), form = clamp((p - .5) / .33), R = Math.max(visW * .62, 5.2), squash = visW < visH ? 1.25 : .62, tight = 1 - pull * .93;
      // Trichter: außen langsam, innen schnell, nach hinten in die Tiefe gezogen
      const swirl = (a, r, h, s) => { const w = a + spin * s * (1.5 - r * .7) + (1 - r) * 5 * pull, q = r * R * tight; o3.position.set(Math.cos(w) * q, Math.sin(w) * q * squash + h * 1.6 * tight, Math.sin(w + .7) * q * .55 - (1 - r) * 4 * pull); };
      giants.forEach((q, i) => { const { o, a } = q, grow = smooth((p + .12) / .16 - i * .09), k = grow * (1 - smooth((p - .3 - i * .012) / .16)); o.root.visible = !calm && k > .01; if (!o.root.visible) return; swirl(a, .74 + .2 * (i % 2), 0, .9); o.root.position.copy(o3.position); o.root.position.z += 1; o.root.scale.setScalar(k * Math.min(2.5, visW * .27) / o.size * (visW < visH ? 1.25 : 1)); o.root.rotation.set(Math.sin(t * .7 + i) * .4, spin * 1.1 + i, Math.sin(t * .5 + i * 2) * .3 + pull * 2); o.g.rotation.set(0, 0, 0); o.update(t, 0, 0); });
      const sweep = calm ? -99 : (t * .32 % 1.7 - .35) * visW - visW / 2;
      for (const s of bits) {
        const e0 = clamp(form * 1.75 - s.late * .75), c = e0 - 1, e = e0 <= 0 ? 0 : 1 + 2.1 * c ** 3 + 1.1 * c ** 2; swirl(s.a, .18 + s.r * .95, s.h, s.w);
        // Beim Formen fliegen sie im Bogen aus dem Kern an ihren Platz
        const arc = Math.sin(clamp(e0) * Math.PI) * 1.4, drift = s.home ? 0 : 1; let x = o3.position.x * (1 - e) + (s.x + Math.cos(t * .3 + s.a) * .2 * drift) * e, y = o3.position.y * (1 - e) + (s.y + Math.sin(t * .4 + s.a) * .3 * drift) * e, z = o3.position.z * (1 - e) + arc * (1 + s.r * 2.4) - (drift ? 2 * e : 0);
        if (!calm) { const dx = s.x + s.ox - mouse.x, dy = s.y + s.oy - mouse.y, d = dx * dx + dy * dy, near = e0 >= 1 && d < 2.4 ? (1 - d / 2.4) * 60 * mouse.push : 0, l = Math.sqrt(d) + .01; s.vx += (dx / l * near - s.ox * 38 - s.vx * 6.5) * dt; s.vy += (dy / l * near - s.oy * 38 - s.vy * 6.5) * dt; s.ox += s.vx * dt; s.oy += s.vy * dt; x += s.ox; y += s.oy; z += Math.min(1.6, Math.hypot(s.ox, s.oy) * 1.1); }
        const g = 1 - e, d = Math.abs(s.x - sweep + s.y * .35), wave = e0 >= 1 && d < 1 ? (1 + Math.cos(d * Math.PI)) / 2 : 0, wild = Math.hypot(s.ox, s.oy);
        o3.position.set(x, y, z + wave * .45); o3.rotation.set(s.sx * g + t * s.w * g * 2 + .16 + wild, s.sy * g + t * g * 1.4 + Math.sin(t * .9 + s.x * .7) * .32 + wave * Math.PI + wild * 2, (s.a - 3.14) * g + (s.r - .5) * .5); o3.scale.setScalar(size * (.86 + s.r * .16) * (drift ? .75 : 1) * (1 + wave * .3) * (calm ? 1 : smooth((p + .15) / .15) * (1 + .5 * g))); o3.updateMatrix(); s.set.setMatrixAt(s.n, o3.matrix);
      }
      sets.forEach(s => { s.instanceMatrix.needsUpdate = true; }); const u = flare.material.uniforms, since = burst < 0 ? 9 : t - burst; u.t.value = t; u.k.value = clamp(since / 1.1); u.core.value = calm ? 0 : pull * (1 - smooth((p - .5) / .12)) * 1.1; flare.visible = !calm;
      cam.position.set(Math.sin(t * .4) * .25 + (mouse.x < 90 ? mouse.x * .05 : 0), (mouse.y < 90 ? mouse.y * .05 : 0), 14); cam.lookAt(0, 0, 0); if (since < .4) { cam.position.x += Math.sin(t * 90) * .1 * (1 - since / .4); }
      renderer.clear(); renderer.render(world, cam);
    },
  };
}
