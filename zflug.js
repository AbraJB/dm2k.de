// Übergang auf der Studio-Seite: Das Z löst sich aus dem Logo, zerspringt und wird zum Tunnel, durch den man ins Spiel fliegt.
// Alles hängt am Scrollweg c (0 bis 1), nur Zittern, Blitze und Schweben laufen mit der Zeit weiter.
// Punkte und Farben stammen aus der Vorlage des Logos, die Einheit ist die der Logo-Datei.
const Z = [[30, 338], [930, 186], [712, 588], [1640, 482], [1768, 604], [300, 862], [566, 398], [140, 452], [212, 378]], GLANZ = [[96, 344], [842, 219], [830, 240], [150, 356]], HEART = [622, 520];
const INK = "#12081f", DEEP = "#14552a", MID = "#2fa53b", GREEN = "#6df266", LIGHT = "#d6ffd0", VIOLET = "#8b3dff", BREAK = .4, FRAMES = 5;
const BANDS = [["#1c7a3a", "#0a2c18"], ["#6a2be0", "#220a55"], ["#22913f", "#0b3a1e"], ["#7a35f5", "#2a0d66"], ["#2fb04a", "#0d4a24"]];

export default function ({ canvas, clamp, smooth }) {
  const x = canvas.getContext("2d"); let W = 1, H = 1, R = 1, q = 1, sx = 0, sy = 0, seed = 1;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, mix = (a, b, k) => a + (b - a) * k;
  // Splitter: Richtung, Tempo und Größe stehen fest, damit sie beim Zurückscrollen wieder an ihren Platz fliegen
  seed = 11; const BITS = Array.from({ length: 58 }, (_, i) => { const a = rnd() * 6.283, on = rnd(); return { a, from: [mix(-420, 420, on) * .8, (rnd() - .5) * 420], v: .5 + rnd() * 1.1, z: .35 + rnd() * .75, size: 16 + rnd() ** 2 * 66, spin: (rnd() - .5) * 14, color: [GREEN, MID, GREEN, VIOLET, "#c9a4ff", DEEP][i % 6], early: i % 4 === 0 }; });
  const RAYS = Array.from({ length: 72 }, (_, i) => ({ a: (i + rnd()) / 72 * 6.283, r: rnd(), b: .004 + rnd() * .014, f: 5 + rnd() * 9, color: ["#ffffff", "#c9a4ff", GREEN][i % 3] }));
  let dots = null;
  // Punkt der Logo-Vorlage in den Raum drehen und auf den Bildschirm werfen
  const view = (k, rx, ry, rz, ox, oy) => { const cx = Math.cos(rx), dx = Math.sin(rx), cy = Math.cos(ry), dy = Math.sin(ry), cz = Math.cos(rz), dz = Math.sin(rz), s = k * q;
    return (px, py, pz = 0) => { px -= HEART[0]; py -= HEART[1]; const a = px * cz - py * dz, b = px * dz + py * cz, u = a * cy + pz * dy, w = -a * dy + pz * cy, v = b * cx - w * dx, n = b * dx + w * cx, f = 2600 / Math.max(700, 2600 - n); return [ox + u * s * f, oy + v * s * f]; }; };
  const path = (p, pts, dx = 0, dy = 0, dz = 0) => { x.beginPath(); pts.forEach(([a, b], i) => { const [u, v] = p(a + dx, b + dy, dz); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); };
  const line = (w, color) => { x.lineWidth = w; x.strokeStyle = color; x.stroke(); };

  // Blitze kriechen an der Kante entlang und springen alle paar Millisekunden um
  const bolts = (p, n, power, s, t) => {
    seed = 1 + Math.floor(t * 15) * 97 % 90001; for (let i = 0; i < 4; i++) rnd();
    for (let i = 0; i < n; i++) {
      let e = Math.floor(rnd() * Z.length), k = rnd(); const long = 3 + Math.floor(rnd() * 6); x.beginPath();
      for (let j = 0; j <= long; j++) { const a = Z[e], b = Z[(e + 1) % Z.length], off = j % long ? 74 : 12, [u, v] = p(mix(a[0], b[0], k) + (rnd() - .5) * off, mix(a[1], b[1], k) + (rnd() - .5) * off); j ? x.lineTo(u, v) : x.moveTo(u, v); k += .07 + rnd() * .1; if (k > 1) { k -= 1; e = (e + 1) % Z.length; } }
      x.globalAlpha = power * (.5 + rnd() * .5); line(17 * s, i % 3 ? "rgb(139 61 255/.38)" : "rgb(109 242 102/.38)"); line(7 * s, i % 3 ? "#b98aff" : GREEN); line(2.6 * s, "#fff");
    }
    x.globalAlpha = 1;
  };

  // Das massive Z mit Kante, Glanz und Rasterpunkten
  const solid = (p, k, depth, glow, t) => {
    const s = k * q; x.lineJoin = "round";
    if (glow > .01) { path(p, Z); x.globalAlpha = glow * .22; line(190 * s, VIOLET); x.globalAlpha = glow * .3; line(120 * s, VIOLET); x.globalAlpha = 1; }
    const steps = Math.max(2, Math.ceil(depth / 14)); // nach hinten gestaffelt wirkt es wie ein dicker Block
    path(p, Z, 0, 26, -depth); line(92 * s, VIOLET); path(p, Z, 0, 13, -depth / 2); line(80 * s, INK); path(p, Z, 0, 26, 0); line(56 * s, INK);
    for (let i = 0; i <= steps; i++) { const f = i / steps; path(p, Z, 0, 26 * (1 - f), -depth * (1 - f)); x.fillStyle = i === steps ? INK : f < .5 ? "#0d3b1d" : DEEP; x.fill(); line(12 * s, x.fillStyle); }
    x.save(); path(p, Z); x.fillStyle = LIGHT; x.fill(); line(13 * s, INK); x.clip(); path(p, Z, 9, 10); x.fillStyle = GREEN; x.fill();
    dots ??= (() => { const l = []; for (let y = 560, r = 0; y < 880; y += 21, r++) for (let a = 60 + r % 2 * 12; a < 1000; a += 24) { const f = (y - 640) / 260 * (a < 760 ? 1 : Math.max(0, 1 - (a - 760) / 200)); if (f > .08) l.push([a, y, Math.min(1, f) * 10]); } return l; })();
    x.beginPath(); for (const [a, b, r] of dots) { const [u, v] = p(a, b); x.moveTo(u + r * s, v); x.arc(u, v, r * s, 0, 6.3); } x.fillStyle = "#2b8a35"; x.fill();
    x.beginPath(); x.rect(-9, -9, W + 18, H + 18); Z.forEach(([a, b], i) => { const [u, v] = p(a - 12, b - 14); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.fillStyle = MID; x.fill("evenodd");
    path(p, GLANZ); x.fillStyle = "#f3fff0"; x.fill();
    // Ein Lichtstreifen läuft über die Vorderseite
    const g = (t * .55 % 1.6) * 2600 - 700; path(p, [[g, 100], [g + 150, 100], [g - 250, 950], [g - 400, 950]]); x.fillStyle = "rgb(255 255 255/.5)"; x.fill();
    if (glow > .01) { x.fillStyle = `rgb(255 255 255/${glow * .75})`; path(p, Z); x.fill(); } x.restore();
  };

  const shards = (c, ox, oy) => {
    for (const b of BITS) {
      const f = b.early ? (c - .12) / .62 : (c - BREAK + .01) / .4; if (f <= 0 || f >= 1) continue;
      const near = 1 / Math.max(.08, 1 - f * b.z * 1.25), far = q * near, d = f * 900 * b.v, a = b.a, px = ox + (b.from[0] + Math.cos(a) * d) * far, py = oy + (b.from[1] + Math.sin(a) * d) * far, z = b.size * far * (b.early ? .7 : 1), r = b.spin * f + a; if (px < -z * 2 || py < -z * 2 || px > W + z * 2 || py > H + z * 2) continue;
      x.globalAlpha = Math.min(1, (1 - f) * 5, f * 14); x.beginPath(); for (const [u, v] of [[-1, -.25], [1.1, -.5], [.1, .55]]) x.lineTo(px + (u * Math.cos(r) - v * Math.sin(r)) * z, py + (u * Math.sin(r) + v * Math.cos(r)) * z * Math.cos(r * 1.3 + f * 3)); x.closePath(); x.lineJoin = "round"; line(z * .3, INK); x.fillStyle = b.color; x.fill();
    }
    x.globalAlpha = 1;
  };
  const rays = (power, inner, t) => {
    const D = Math.hypot(W, H) / 2;
    for (const l of RAYS) { const j = (t * l.f * .35 + l.r) % 1, r0 = D * (inner + l.r * .35 + j * .2); x.globalAlpha = power * (.25 + .6 * (1 - j)) ; x.fillStyle = l.color; x.beginPath(); x.moveTo(W / 2 + Math.cos(l.a) * r0, H / 2 + Math.sin(l.a) * r0); x.lineTo(W / 2 + Math.cos(l.a - l.b) * D * 1.2, H / 2 + Math.sin(l.a - l.b) * D * 1.2); x.lineTo(W / 2 + Math.cos(l.a + l.b) * D * 1.2, H / 2 + Math.sin(l.a + l.b) * D * 1.2); x.fill(); }
    x.globalAlpha = 1;
  };

  return {
    // unit: Pixel je Logo-Einheit, cx/cy: Mitte des Logos auf dem Bildschirm
    size(w, h, unit, cx, cy) { W = w; H = h; R = Math.min(devicePixelRatio || 1, 1.5, 2600 / w); canvas.width = Math.round(w * R); canvas.height = Math.round(h * R); q = unit; sx = cx + (HEART[0] - 905) * unit; sy = cy + (HEART[1] - 520) * unit; },
    clear() { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); },
    // Zeichnet das Bild und gibt zurück, was die Seite dahinter tun soll: Loch im Intro, Zoom und Wackeln
    draw(c, t) {
      this.clear(); x.setTransform(R, 0, 0, R, 0, 0); x.lineCap = "round";
      const m = smooth(c / BREAK), ox = mix(sx, W / 2, m), oy = mix(sy, H / 2, m), charge = smooth(c / .12), lift = smooth((c - .06) / (BREAK - .06)), swing = Math.sin(lift * Math.PI), top = clamp(H * .42 / (676 * q), 1.6, 2.9), out = { hole: null, gone: false, zoom: 1 - lift * .2, shake: charge * (1 - lift) * 5 + Math.exp(-((c - BREAK) ** 2) * 700) * 16 };
      const flash = Math.exp(-((c - BREAK) ** 2) * 2600);
      if (c < BREAK) {
        x.fillStyle = `rgb(8 6 13/${.72 * lift})`; x.fillRect(0, 0, W, H); rays(lift * .8, .62 - lift * .16, t);
        const k = 1 - .05 * Math.sin(charge * Math.PI) + (top - 1) * lift ** 2, j = charge * (1 - lift) * 5, p = view(k, swing * .5 + Math.sin(t * 1.7) * .03 * swing, swing * -.62 + Math.cos(t * 1.3) * .04 * swing, swing * -.1, ox + Math.sin(t * 61) * j * .6, oy + Math.cos(t * 73) * j * .6 - swing * H * .02);
        x.globalAlpha = smooth(c / .035); solid(p, k, 8 + lift * 150, Math.max(0, (c - BREAK + .1) / .1) ** 2 + charge * (1 - lift) * .25, t); x.globalAlpha = 1;
        bolts(p, 3 + Math.round(lift * 6), smooth(c / .05), k * q, t); shards(c, ox, oy);
      } else {
        const f = (c - BREAK) / (1 - BREAK), gap = .5 * (.12 + .88 * smooth(f / .22)), u = (1 + (FRAMES - 1) * .5 - .025) * f ** 1.2, all = [];
        // Mehrere Z hintereinander ergeben den Tunnel. Wer an der Kamera vorbei ist, fällt weg.
        for (let i = 0; i < FRAMES; i++) { const d = 1 + i * gap - u, k = top / Math.max(d, .001); if (d > .03) all.push({ i, k, p: view(k, 0, 0, i * .075 * smooth(f / .3) + Math.sin(t * .8 + i) * .012 * i, ox, oy) }); }
        const first = all[0]; if (!first || first.i > 0) out.gone = true; else { x.fillStyle = "rgb(8 6 13/.72)"; x.fillRect(0, 0, W, H); path(first.p, Z); x.lineJoin = "round"; x.globalAlpha = .25; line(170 * first.k * q, VIOLET); x.globalAlpha = 1; line(100 * first.k * q, VIOLET); line(62 * first.k * q, INK); line(30 * first.k * q, GREEN); out.hole = Z.map(([a, b]) => first.p(a, b).map(n => n.toFixed(1)).join(" ")).join("L"); }
        const wall = i => { const g = x.createRadialGradient(ox, oy, 0, ox, oy, Math.max(W, H) * .75); g.addColorStop(0, BANDS[i][1]); g.addColorStop(1, BANDS[i][0]); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, W, H); };
        x.save(); if (first?.i > 0) wall(first.i - 1); // man steckt schon im Tunnel, ringsum ist seine Wand
        all.forEach((o, n) => {
          const next = all[n + 1]; path(o.p, Z); x.clip();
          if (next) {
            wall(o.i);
            const pulse = Math.max(0, Math.sin(t * 7 - o.i * 1.4)) ** 3; if (pulse > .02) { x.globalAlpha = pulse * .3; x.fillStyle = o.i % 2 ? "#b98aff" : GREEN; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
            Z.forEach(([a, b]) => { const A = o.p(a, b), B = next.p(a, b); x.beginPath(); x.moveTo(...A); x.lineTo(...B); line(Math.max(2, 9 * next.k * q), INK); line(Math.max(1, 3 * next.k * q), o.i % 2 ? "#c9a4ff" : "#baffb4"); });
          } else x.clearRect(0, 0, W, H);
          // Auch die Kanten der vorderen Z nachziehen, wo sie das nächste anschneiden
          for (const e of all.slice(0, n + 1)) { if (!e.i && out.gone) continue; const w = e.k * q; path(e.p, Z); line(46 * w, INK); line(24 * w, e.i % 2 ? VIOLET : GREEN); line(6 * w, "#fff"); }
        });
        x.restore();
        const last = all.at(-1); if (last) bolts(last.p, 5, 1 - smooth((f - .55) / .3), Math.min(last.k * q, 2.4), t); if (first && !out.gone) bolts(first.p, 5, 1 - smooth(f / .4), Math.min(first.k * q, 3), t + 9);
        rays((1 - smooth((f - .6) / .4)) * .75, .5 + f * .25, t); shards(c, ox, oy);
      }
      if (flash > .01) { x.globalAlpha = flash * .7; x.fillStyle = "#6df266"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
      return out;
    },
  };
}
