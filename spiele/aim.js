// Aim-Spiel: 20 Sekunden Scheiben schießen
const LEN = 20;
export default {
  id: "aim", titel: "Aim", kurz: "20 Sekunden Schießstand. Triff so viele Ziele, wie du kannst.", so: "20 Sekunden. Triff so viele Ziele, wie du kannst.", tipp: "Violette Ziele sind kleiner und geben mehr Punkte.", farbe: ["#6a35ea", "#9a70ff"], halle: ["#08060d", "#35177f"],
  held(W) { const g = new W.T.Group(), a = W.disc(); a.scale.setScalar(1.9); g.add(a); const holes = [[.2, .25], [-.3, .1], [.05, -.35], [-.1, .42]].map(([x, y]) => W.mesh(new W.T.CylinderGeometry(.075, .075, .02, 20).rotateX(1.571), W.mat("#000000", { roughness: .9, clearcoat: 0 }), x, y, .09, a)); return { g, size: 3.2, update(t, dt, hot) { g.rotation.set(Math.sin(t * .7) * .16, Math.sin(t * .8) * .5, t * .1); holes.forEach((h, i) => { h.visible = hot > i * .22 + .05; }); } }; },
  bau(api) {
    const { T, W, tone, tr, num } = api, scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60), o = W.arena(); cam.position.z = 11; api.lights(scene); scene.add(o.g); scene.environmentIntensity = 1;
    let left = LEN, hits = 0, shots = 0, row = 0, x = 0, y = 0;
    return { scene, cam, size(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); o.vis = 6.31 * cam.aspect; },
      begin() { o.begin(); left = LEN; hits = shots = row = 0; },
      move(p) { x = p.x; y = p.y; },
      down(p) {
        x = p.x; y = p.y; shots++; const got = o.shoot(x, y, p.touch ? 1.4 : 1); tone(260, 45, .13, .5, "sawtooth");
        if (got) { row++; hits++; const n = got * Math.min(4, 1 + Math.floor(row / 5)); api.add(n); tone(700 + row * 45, 1400 + row * 45, .09, .25, "square"); api.pop("+" + n, p.px, p.py); } else { row = 0; const n = Math.min(api.score, 25); api.add(-n); if (n) api.pop("-" + n, p.px, p.py, "no"); }
      },
      update(t, dt, run) {
        if (run) { left -= dt; api.time(Math.max(0, Math.ceil(left)), left / LEN); }
        o.update(t, Math.min(dt, .05), run, x, y, left);
        if (run && left <= 0) { const h = hits, a = shots ? Math.round(hits / shots * 100) : 0; api.end(() => `${num(h)} ${tr("Treffer")}, ${a} % ${tr("Genauigkeit")}.`); }
      } };
  },
};
