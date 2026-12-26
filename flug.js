// Kameraflug in den PC: Nach dem letzten Bauteil übernimmt eine bildschirmfüllende Bühne dieselbe Zeichenfläche, die Kamera taucht ins Gehäuse ein.
export default function ({ T, box, mesh, mat, glow, fuse, rnd, make, say, clamp, smooth, noise, playing, name, setup }) {
  const el = make("div"), stage = make("div", "", el), text = make("div", "", stage), dt = make("p", "", text), dd = make("p", "", text); el.id = "flug"; el.setAttribute("aria-hidden", "true"); text.className = "teil"; document.getElementById("setup").after(el);
  const V = (...a) => new T.Vector3(...a), CHIP = [.23, .2], H = .072, TOP = -.8125;

  // Stationen: wo die Kamera ist, wohin sie schaut, wo oben ist, Bildwinkel. Maße wie im Gehäuse in world.js
  const way = [
    [0, [0, 0, 0], [0, 0, 0], [0, 1, 0], 32],
    [.11, [1.35, .75, 2.7], [.45, .2, -.1], [0, 1, 0], 44],
    [.21, [.62, .62, .78], [.86, .55, -.46], [0, 1, 0], 58],
    [.31, [.5, .5, .46], [.9, .36, -.46], [0, 1, 0], 64],
    [.41, [.12, -.02, .8], [-.45, -.17, .28], [0, 1, 0], 58],
    [.51, [-.66, -.08, .76], [-.72, -.19, .29], [0, 1, 0], 52],
    [.6, [-.98, .21, .5], [-.85, .17, -.5], [0, 1, .1], 66],
    [.68, [-1.0, .21, -.2], [-.72, .2, -.8], [-.35, .55, .6], 72],
    [.76, [-.86, .2, -.6], [-.2, .2, -.8], [0, 0, 1], 74],
    [.86, [-.3, .19, -.67], [.23, .2, -.81], [0, 0, 1], 72],
    [.93, [.1, .2, -.68], [.23, .2, -.82], [.75, 0, .65], 62],
    [1, [.227, .2, -.779], [.232, .2, -.83], [1, 0, .1], 50],
  ];
  const at = new T.CatmullRomCurve3(way.map(w => V(...w[1])), false, "centripetal"), look = new T.CatmullRomCurve3(way.map(w => V(...w[2])), false, "centripetal"), ups = way.map(w => V(...w[3]));

  // Datenbahnen auf dem Mainboard, Lichtpulse laufen darauf zum Chip
  const time = { value: 0 }, power = { value: 0 }, lanes = [], pos = [], info = [], idx = [];
  const lane = (pts, w, z = TOP, seed = rnd(lanes.length + 3)) => {
    let u = 0; const L = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0); lanes.push({ pts, L, z, seed });
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-5) continue; const nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w, n = pos.length / 3;
      for (const [p, d, s] of [[a, u, 1], [a, u, -1], [b, u + l, 1], [b, u + l, -1]]) { z > 0 ? pos.push(p[0] + nx * s, -.0112, p[1] + ny * s) : pos.push(p[0] + nx * s, p[1] + ny * s, z); info.push(d, seed, s, L); } idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); u += l; }
  };
  const [X, Y] = CHIP;
  for (let i = 0; i < 13; i++) { const y0 = .045 + i * .0292, y1 = Y + (i - 6) * .0095, d = Math.abs(y1 - y0), bend = X - H - .035 - Math.abs(i - 6) * .009; lane([[-1.19 + rnd(i) * .2, y0], [bend - d, y0], [bend, y1], [X - H - .002, y1]], .0024); }
  for (let i = 0; i < 9; i++) { const x1 = X + (i - 4) * .0125, x0 = .1 + i * .037, d = Math.abs(x1 - x0); lane([[x0, .5], [x0, .325 + d], [x1, .325], [x1, Y + H + .002]], .0022); }
  for (let i = 0; i < 6; i++) { const y1 = Y + (i - 2.5) * .016, y0 = Y - .1 + i * .045, d = Math.abs(y1 - y0); lane([[.5, y0], [.355 + d, y0], [.355, y1], [X + H + .002, y1]], .0022); }
  for (let i = 0; i < 7; i++) { const x1 = X + (i - 3) * .015; lane([[x1, -.03], [x1, Y - H - .002]], .0022); }
  for (let i = 0; i < 16; i++) { const y = .5 + i * .062; lane([[-.2, y], [-.09 + (i % 3) * .012, y], [-.06 + (i % 3) * .012, y + .02], [.02, y + .02]], .003); }
  for (let i = 0; i < 10; i++) { const x = -.98 + i * .035; lane([[x, .42 + rnd(i) * .1], [x, .58 + rnd(i + 5) * .2]], .003); }
  for (const y of [.186, .354]) lane([[-.8, y], [-.1, y]], .003, -.7325); for (const x of [-.555, -.345]) for (let k = -3; k < 4; k++) lane([[x - .03, .27 + k * .017], [x + .03, .27 + k * .017]], .002, -.7325);
  // z > 0 heißt: liegt auf der Rückplatte der Grafikkarte
  for (let i = 0; i < 26; i++) { const y = -.7 + i * .037, k = (i % 3) * .03; lane([[-1.28 + rnd(i) * .1, y], [-.55 + k, y], [-.5 + k, y + (i % 2 ? .02 : -.02)], [.1 + k, y + (i % 2 ? .02 : -.02)], [.13 + k, y], [.48, y]], .0028, 1); }
  const net = new T.BufferGeometry(); net.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); net.setAttribute("i", new T.BufferAttribute(new Float32Array(info), 4)); net.setIndex(idx);
  const traces = new T.Mesh(net, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: time, p: power }, vertexShader: "attribute vec4 i;varying vec4 v;void main(){v=i;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `
    varying vec4 v;uniform float t,p;void main(){float x=fract((v.x-t*(.16+v.y*.2))/.34+v.y*7.),k=pow(x,7.),e=1.-abs(v.z)*.35;
    vec3 a=mix(vec3(.30,.13,.72),vec3(.13,.5,.2),step(.5,fract(v.y*9.))),b=mix(vec3(.72,1.,.66),vec3(.9,.84,1.),step(.62,v.y));gl_FragColor=vec4(mix(a*e,b,k),.35+.65*p*(.55+k));}` }));
  // Datenpakete, die knapp über den Bahnen fliegen
  const runs = lanes.slice(0, 35), M = 90, packs = new T.InstancedMesh(new T.BoxGeometry(.016, .0045, .0045), new T.MeshBasicMaterial({ toneMapped: false }), M), tmp = new T.Object3D(); for (let i = 0; i < M; i++) packs.setColorAt(i, new T.Color(["#c9ffc4", "#6df266", "#b99cff"][i % 3])); packs.frustumCulled = false;
  const along = ({ pts, L, z }, s) => { let d = s * L; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === pts.length - 1) { const k = Math.min(1, d / l); tmp.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, z + .007); tmp.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return; } d -= l; } };
  // Der Chip am Ende des Flugs trägt den Namen
  const chip = new T.Group(), dark = mat("#120d1b", { roughness: .4 }), lidC = document.createElement("canvas"); lidC.width = lidC.height = 512; const x = lidC.getContext("2d"); x.translate(256, 256); x.rotate(Math.PI / 2); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.font = "900 150px Anybody, sans-serif"; const wide = x.measureText(name).width; x.save(); x.scale(Math.min(1, 400 / wide), 1); x.fillText(name, 0, 0); x.restore(); x.lineWidth = 9; x.strokeStyle = "#fff"; x.beginPath(); x.roundRect(-222, -222, 444, 444, 34); x.stroke(); for (let i = -3; i < 4; i++) { x.fillRect(i * 40 - 9, 130, 18, 34); x.fillRect(i * 40 - 9, -164, 18, 34); }
  const tex = new T.CanvasTexture(lidC); tex.anisotropy = 8; const sign = new T.MeshStandardMaterial({ color: "#000", emissive: "#6df266", emissiveMap: tex, alphaMap: tex, transparent: true, emissiveIntensity: 1.5 });
  mesh(box(H * 2, H * 2, .016, .004), dark, X, Y, TOP + .008, chip); mesh(box(H * 1.7, H * 1.7, .012, .003), mat("#2a1758", { roughness: .3 }), X, Y, TOP + .016, chip); const pinM = mat("#c9bce6", { metalness: 1, roughness: .25 });
  for (let i = -5; i < 6; i++) for (const [a, b, r] of [[H, i * .0115, 0], [-H, i * .0115, 0], [i * .0115, H, 1], [i * .0115, -H, 1]]) mesh(box(r ? .005 : .014, r ? .014 : .005, .004, .001), pinM, X + a, Y + b, TOP + .003, chip); fuse(chip);
  mesh(new T.PlaneGeometry(H * 1.62, H * 1.62), sign, X, Y, TOP + .0228, chip);
  // Zum Schluss Datentunnel über das ganze Bild, der in das Schwarz der Seite ausläuft
  const go = { value: 0 }, ratio = { value: 1 }, veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: time, k: go, a: ratio }, vertexShader: "varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}", fragmentShader: `
    varying vec2 p;uniform float t,k,a;float h(float n){return fract(sin(n*91.7)*43758.5);}
    void main(){vec2 q=vec2(p.x*a,p.y);float r=length(q)+.0001,w=atan(q.y,q.x)/6.28318+.5;vec3 c=vec3(8.,6.,13.)/255.;float on=smoothstep(0.,.22,k),off=1.-smoothstep(.62,.97,k);
    for(int j=0;j<3;j++){float n=70.+float(j)*46.,s=floor(w*n),z=h(s+float(j)*17.),f=abs(fract(w*n)-.5)*2.;float d=fract(.22/r*(.5+z)+t*(1.1+z*1.4)+z*9.+k*3.);float l=pow(d,6.)*smoothstep(.9,.2,f)*smoothstep(.02,.4,r)*step(.35,h(s*3.+float(j)));c+=mix(vec3(.43,.95,.4),mix(vec3(.45,.25,1.),vec3(1.),step(.85,z)),step(.5,h(s*7.)))*l*off;}
    c+=vec3(.75,1.,.7)*exp(-r*mix(1.,9.,smoothstep(0.,.35,k)))*off*.9;gl_FragColor=vec4(c,on);}` })); veil.renderOrder = 99; veil.frustumCulled = false; veil.visible = false;

  let o, root, cam, pc, place, shown = 0, live = false, lit, was = "", rushed = false; const P = V(), Q = new T.Quaternion(), A = V(), B = V(), U = V(), m4 = new T.Matrix4(), inv = new T.Matrix4();
  const signs = [[.2, .37, "Gehäuse"], [.4, .56, "Grafikkarte"], [.66, .84, "SSD"], [.85, .955, "Mainboard"]].map(([a, b, k]) => ({ a, b, k, v: setup.find(s => s[0] === k)?.[1] })).filter(s => s.v);
  const caption = q => { const s = signs.find(s => q > s.a && q < s.b); if (s && was !== s.k) { was = s.k; dt.textContent = globalThis.tr(s.k); dd.textContent = s.v; } text.classList.toggle("an", !!s); if (!s) was = ""; };
  return {
    el, stage,
    attach(...v) { [o, root, cam, pc, place] = v; const b = new T.Group(); b.add(traces, packs, chip); o.g.add(b); this.extra = b; b.visible = false; lit = new T.PointLight("#cbb5ff", 0, 3, 1); cam.add(lit, veil); root.parent.add(cam); },
    // Wird vor dem Zeichnen aufgerufen, nachdem der PC seine Lage hat. ready: PC ist fertig zusammengebaut
    active: () => el.getBoundingClientRect().top <= 0,
    prepare() { const b = el.getBoundingClientRect(); this.want = clamp(-b.top / (b.height - innerHeight)); return this.want; },
    leave() { if (!live) return; live = false; shown = 0; o.offen = 0; place(pc); pc.classList.remove("leer"); this.extra.visible = false; veil.visible = false; lit.intensity = 0; cam.clearViewOffset(); cam.position.set(0, 0, 11); cam.quaternion.identity(); cam.fov = 32; cam.near = .1; cam.updateProjectionMatrix(); caption(-1); stage.style.setProperty("--schein", 0); },
    fly(t, dt, on) {
      if (!live) { live = true; place(stage); pc.classList.add("leer"); this.extra.visible = true; shown = 0; }
      // Ist der PC noch nicht fertig, wartet die Kamera davor
      const want = o.fertig ? this.want : Math.min(this.want, .03); shown += (want - shown) * (1 - Math.exp(-dt * 6)); if (Math.abs(want - shown) < .00005) shown = want; const q = shown;
      let i = 1; while (i < way.length - 1 && q > way[i][0]) i++; const f = clamp((q - way[i - 1][0]) / (way[i][0] - way[i - 1][0])), u = (i - 1 + f) / (way.length - 1);
      root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); at.points[0].set(0, 0, 11).applyMatrix4(inv); look.points[0].set(0, 0, 0).applyMatrix4(inv); ups[0].set(0, 1, 0).transformDirection(inv);
      at.getPoint(u, A); look.getPoint(u, B); U.copy(ups[i - 1]).lerp(ups[i], smooth(f)).normalize();
      const small = innerWidth < 760, calmness = 1 - smooth(q / .3); A.x += Math.sin(t * .9) * .004 * (1 - calmness); A.y += Math.cos(t * .7) * .004 * (1 - calmness);
      A.applyMatrix4(root.matrixWorld); B.applyMatrix4(root.matrixWorld); U.transformDirection(root.matrixWorld); m4.lookAt(A, B, U); cam.position.copy(A); cam.quaternion.setFromRotationMatrix(m4);
      // Anfangs genau der Ausschnitt der kleinen Fläche, dann öffnet sich das Bild auf den ganzen Schirm
      const W = stage.clientWidth, Hh = stage.clientHeight, e = smooth(q / .1), r = pc.getBoundingClientRect(), top = small ? 0 : Hh * .02, mix = (a, b) => a + (b - a) * e, w = mix(r.width, W), h = mix(r.height, Hh);
      const fov = way[i - 1][4] + (way[i][4] - way[i - 1][4]) * smooth(f); cam.fov = small ? Math.min(84, fov * (1 + .22 * smooth(q / .2))) : fov; cam.near = Math.max(.004, .1 * (1 - q * 6)); cam.aspect = w / h; cam.setViewOffset(w, h, -mix(r.left, 0), -mix(top, 0), W, Hh);
      stage.style.setProperty("--schein", (on * (1 - smooth(q / .07))).toFixed(3)); stage.style.setProperty("--l", r.left + "px"); stage.style.setProperty("--w", r.width + "px"); stage.style.setProperty("--t", top + "px"); stage.style.setProperty("--h", r.height + "px");
      o.offen = clamp((q - .015) / .06); time.value = t; power.value = smooth((q - .4) / .2); lit.intensity = .5 * smooth((q - .1) / .1) * (1 - smooth((q - .55) / .2) * .72); sign.emissiveIntensity = 1.4 + Math.sin(t * 5) * .25 + smooth((q - .93) / .05) * 3;
      const show = q > .45; packs.visible = show; if (show) { for (let n = 0; n < M; n++) { const l = runs[n % runs.length]; along(l, (t * (.13 + rnd(n) * .16) / Math.max(.3, l.L) + rnd(n + 7)) % 1); tmp.updateMatrix(); packs.setMatrixAt(n, tmp.matrix); } packs.instanceMatrix.needsUpdate = true; }
      const k = clamp((q - .955) / .045); veil.visible = k > 0; go.value = k; ratio.value = W / Hh; caption(q);
      if (k > .1 && !rushed) { rushed = true; if (playing()) noise(300, 2600, .9, .16); } else if (k <= 0) rushed = false;
    },
  };
}
