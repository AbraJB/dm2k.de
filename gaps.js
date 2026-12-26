// Übergänge zwischen den Abschnitten. Jeder passt zu dem, was danach kommt.
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export default function ({ $, make, clamp, calm, click, name, games, pictures, devColor, playing }) {
  const vh = () => innerHeight;
  // Zeichenfläche, die nur arbeitet, solange der Übergang im Bild ist
  const surface = (el, ratio, build, draw) => {
    const canvas = el.querySelector("canvas"), c = canvas.getContext("2d"); let data, W, H;
    const size = () => { W = el.clientWidth; H = el.clientHeight; const d = Math.min(devicePixelRatio, ratio); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); data = build(W, H, data); };
    size(); new ResizeObserver(() => { if (el.clientWidth !== W || el.clientHeight !== H) { size(); last && paint(...last); } }).observe(el);
    let last; const paint = (t, dt) => { const b = el.getBoundingClientRect(); last = [t, dt]; if (b.top > vh() || b.bottom < 0) return; c.clearRect(0, 0, W, H); draw(c, data, W, H, b.top, t, dt); };
    return paint;
  };

  // ---------- Developing zu Setup: Der Code läuft über Leiterbahnen in den Chip und weiter in den PC ----------
  const board = $("board"); board.style.setProperty("--top", devColor(games.dev).bg); board.style.setProperty("--glow", devColor(games.dev).glow);
  const circuit = surface(board, 1.5, (W, H) => {
    const S = Math.min(W * .4, H * .44, 270), cx = W / 2, cy = H / 2, small = W < 760, inner = small ? 6 : 10, outer = small ? 3 : 7, traces = [], pins = [];
    const add = (pts, low, n) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); traces.push({ pts, L, low, late: rnd(n) * .3, speed: 150 + rnd(n + 50) * 130, shift: rnd(n + 90) * 900 }); };
    for (const low of [0, 1]) {
      const Y = y => low ? H - y : y, end = (n, max) => Math.min(max - 14, 16 + rnd(n) * H * .12);
      for (let i = 0; i < inner; i++) {
        const o = (i + .5) / inner - .5, px = cx + o * S * .84, sx = cx + o * S * (small ? 1.7 : 1.9), y2 = cy - S / 2 - 16 - (1 - Math.abs(o) * 2) * 8, dx = Math.min(Math.abs(sx - px), y2 - 32);
        add([[px + Math.sign(o) * dx, Y(end(i + low * 40, y2 - dx))], [px + Math.sign(o) * dx, Y(y2 - dx)], [px, Y(y2)], [px, Y(cy - S / 2)]], low, i + low * 40); pins.push([px, Y(cy - S / 2 - 5), 0]);
      }
      for (const side of [-1, 1]) for (let i = 0; i < outer; i++) {
        const from = S * (small ? .92 : 1.16), sx = cx + side * (from + (W / 2 - from) * (i + .4) / outer), py = cy - S * .42 + S * .36 * i / Math.max(1, outer - 1), k = 26 + i * 3, n = i + side * 9 + low * 70 + 200;
        add([[sx, Y(end(n, py - k))], [sx, Y(py - k)], [sx - side * k, Y(py)], [cx + side * S / 2, Y(py)]], low, n); pins.push([cx + side * (S / 2 + 5), Y(py), 1]);
      }
    }
    return { S, cx, cy, traces, pins };
  }, (c, { S, cx, cy, traces, pins }, W, H, top, t) => {
    const p = calm ? 1 : clamp((vh() * .94 - top) / (H * .55 + vh() * .42)), on = clamp((p - .47) / .08);
    const way = T => { c.beginPath(); T.pts.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); };
    c.lineCap = c.lineJoin = "round"; c.lineWidth = W < 760 ? 3 : 4.5;
    for (const T of traces) {
      c.setLineDash([]); c.strokeStyle = T.low ? "#2a1a55" : "#4522a0"; way(T); c.stroke();
      const q = clamp((p - (T.low ? .52 : .06) - T.late * .4) / .28), run = T.L * q;
      const [x, y] = T.pts[0]; c.beginPath(); c.arc(x, y, c.lineWidth * 1.9, 0, 7); c.fillStyle = T.low ? "#08060d" : "#f3effc"; if (T.low || q) c.fill(); c.strokeStyle = (T.low ? q >= 1 : q) ? "#6df266" : c.strokeStyle; c.stroke();
      if (!q) continue;
      // Unten fließt der Strom vom Chip weg, deshalb wird dort von hinten gezeichnet
      const base = c.lineWidth; c.strokeStyle = "#6df266"; c.setLineDash([run, T.L + 9]); c.lineDashOffset = T.low ? run - T.L : 0; way(T); c.stroke();
      if (!calm && q > .2) { const s = (t * T.speed + T.shift) % (T.L + 260); if (s < run - 14) { c.strokeStyle = "#f3effc"; c.lineWidth = base * 1.25; c.setLineDash([14, T.L * 2 + 40]); c.lineDashOffset = -(T.low ? T.L - s - 14 : s); way(T); c.stroke(); c.lineWidth = base; } }
    }
    c.setLineDash([]); c.lineDashOffset = 0;
    if (on) { const R = S * (1.15 + (calm ? 0 : Math.sin(t * 2.4) * .05)), g = c.createRadialGradient(cx, cy, S * .3, cx, cy, R); g.addColorStop(0, `rgb(109 242 102/${.5 * on})`); g.addColorStop(1, "rgb(109 242 102/0)"); c.fillStyle = g; c.fillRect(cx - R, cy - R, R * 2, R * 2); }
    c.fillStyle = on > .5 ? "#a4f79b" : "#8a72c8"; for (const [x, y, side] of pins) c.fillRect(x - (side ? 7 : 4), y - (side ? 4 : 7), side ? 14 : 8, side ? 8 : 14);
    const kick = 1 + Math.sin(on * Math.PI) * .07; c.save(); c.translate(cx, cy); c.scale(kick, kick);
    const box = (s, r, fill) => { c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, r); c.fillStyle = fill; c.fill(); };
    box(S, S * .08, "#0d0817"); box(S * .92, S * .06, "#1c1231"); box(S * .7, S * .05, on > .5 ? "#6df266" : "#2c1c4e");
    c.beginPath(); c.arc(-S * .4, -S * .4, S * .018, 0, 7); c.fillStyle = "#8a72c8"; c.fill();
    c.fillStyle = on > .5 ? "#08060d" : "#6a4fb0"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${S * .2}px Anybody, sans-serif`; const w = c.measureText(name).width, z = Math.min(1, S * .6 / w); c.scale(z, z); c.fillText(name, 0, S * .015); c.restore();
  });

  // ---------- Setup zu Clips: Filmstreifen mit einem Bild pro Spiel ----------
  const film = $("film"), strip = film.querySelector("div");
  for (let r = 0; r < 4; r++) games.list.forEach((s, i) => { const f = make("figure", "", strip), q = pictures[i]; f.style.setProperty("--b", q?.bg || "#1d0d4d"); f.style.setProperty("--g", q?.glow || "#6a35ea"); if (q?.src) { const im = new Image(); im.alt = ""; im.src = q.src; f.append(im); } else make("b", s.name, f); });
  let reel = 0;

  // ---------- Clips zu Aim: Die grüne Wand wird zerschossen, dahinter liegt der Schießstand ----------
  const wall = $("wall"), aim = { x: 0, y: 0, kick: 0, set: 0 };
  const shooting = surface(wall, 1.5, (W, H) => {
    const g = Math.max(40, W / 25), rows = Math.ceil(H / g) + 1, cols = Math.ceil(W / g) + 1, holes = [];
    for (let y = 1; y < rows; y++) for (let x = 0; x < cols; x++) {
      const n = y * 97 + x * 7 + 3, k = y / (rows - 1); if (rnd(n + 1) > .16 + k * 1.5) continue;
      holes.push({ x: (x + (y % 2) * .5 - .1 + (rnd(n + 2) - .5) * .5 * (1 - k)) * g, y: k * H + (rnd(n + 3) - .5) * g * .4 * (1 - k), r: g * (.13 + 1.05 * k ** 1.7) * (.8 + rnd(n + 4) * .4 * (1 - k) + k * .2), late: rnd(n + 5) * .42 * (1 - k) + .03, a: rnd(n + 6) * 6, k, s: 0, v: 0, age: 9 });
    }
    return holes;
  }, (c, holes, W, H, top, t, dt) => {
    c.fillStyle = "#0b4a1d"; c.fillRect(0, 0, W, H); let hit;
    for (const o of holes) {
      const open = top + o.y < vh() * (1 - o.late);
      if (calm) o.s = 1; else { if (open && o.s < .02) { o.age = 0; if (o.k < .75 && (!hit || rnd(o.a + t) > .5)) hit = o; } o.age += dt; o.v += (((open ? 1 : 0) - o.s) * 420 - o.v * 24) * dt; o.s = Math.max(0, o.s + o.v * dt); }
      if (o.s < .02 || o.k > .8) continue;
      c.strokeStyle = "#062b10"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 7; i++) { const a = o.a + i * .9 + rnd(i + o.a) * .5, l = o.r * o.s * (1.35 + rnd(i * 3 + o.a) * .9); c.moveTo(o.x, o.y); c.lineTo(o.x + Math.cos(a) * l, o.y + Math.sin(a) * l); } c.stroke();
    }
    c.fillStyle = "#157a33"; c.beginPath(); for (const o of holes) if (o.s > .02) { const r = o.r * o.s * 1.13; c.moveTo(o.x + r, o.y); c.arc(o.x, o.y, r, 0, 7); } c.fill();
    c.globalCompositeOperation = "destination-out"; c.beginPath(); for (const o of holes) if (o.s > .02) { const r = o.r * o.s; c.moveTo(o.x + r, o.y); c.arc(o.x, o.y, r, 0, 7); } c.fill(); c.globalCompositeOperation = "source-over";
    if (calm) return;
    for (const o of holes) if (o.age < .3 && o.s > .02) { const q = o.age / .3; c.strokeStyle = `rgb(200 255 194/${1 - q})`; c.lineWidth = 5 * (1 - q); c.beginPath(); c.arc(o.x, o.y, o.r * (1.2 + q * 1.3) + 8 * q, 0, 7); c.stroke(); }
    if (hit) { aim.tx = hit.x; aim.ty = hit.y; aim.kick = 1; if (!aim.set) { aim.x = W / 2; aim.y = 0; } aim.set = 1.1; }
    if (aim.set > 0) {
      aim.set = Math.max(0, aim.set - dt); aim.kick *= Math.exp(-dt * 9); const e = 1 - Math.exp(-dt * 20); aim.x += (aim.tx - aim.x) * e; aim.y += (aim.ty - aim.y) * e;
      const r = 26 + aim.kick * 16; c.strokeStyle = "#f3effc"; c.globalAlpha = Math.min(1, aim.set * 3); c.lineWidth = 4; c.lineCap = "butt"; c.beginPath(); c.arc(aim.x, aim.y, r, 0, 7); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(aim.x + x * (r - 9), aim.y + y * (r - 9)); c.lineTo(aim.x + x * (r + 13), aim.y + y * (r + 13)); } c.stroke(); c.globalAlpha = 1;
    }
  });

  // ---------- Aim zu Musik: Ein Equalizer wächst in den violetten Bereich ----------
  const levels = surface($("levels"), 1.5, W => { const n = Math.max(12, Math.min(44, Math.round(W / 44))); return Array.from({ length: n }, (_, i) => ({ i, h: 0, peak: 0, fall: 0 })); }, (c, bars, W, H, top, t, dt) => {
    const p = calm ? 1 : clamp((vh() - top) / (H * 1.05)), step = W / bars.length, gap = step * .2, tempo = playing() ? 1.7 : 1;
    for (const b of bars) {
      const x = b.i / bars.length, wave = .5 + .22 * Math.sin(t * 2.1 * tempo + b.i * .55) + .16 * Math.sin(t * 3.7 * tempo - b.i * .9) + .12 * Math.sin(t * 6.1 * tempo + b.i * 2.3), hill = .55 + .45 * Math.sin(x * Math.PI * 3 + 1) ** 2, want = H * .84 * p * wave * hill;
      b.h += (want - b.h) * (calm ? 1 : 1 - Math.exp(-dt * 14)); if (b.h >= b.peak) { b.peak = b.h; b.fall = 0; } else { b.fall += dt * 420; b.peak = Math.max(b.h, b.peak - b.fall * dt); }
      c.fillStyle = "#2b1178"; c.fillRect(b.i * step + gap / 2, H - b.h, step - gap, b.h + 1); c.fillStyle = "#6df266"; c.fillRect(b.i * step + gap / 2, H - b.peak - step * .3, step - gap, step * .18);
    }
  });

  // ---------- Musik zu Anime: Mangafelder rasten ein, dann teilt ein Schwerthieb die Seite ----------
  const cells = [
    { p: [[0, 0], [.62, 0], [.52, .46], [0, .53]], from: [-1.1, -.1], at: .04, f: [.27, .24] }, { p: [[.64, 0], [1, 0], [1, .42], [.54, .457]], from: [.7, -.9], at: .14, f: [.79, .22] },
    { p: [[0, .555], [.385, .5], [.46, 1], [0, 1]], from: [-.5, 1], at: .24, f: [.2, .77] }, { p: [[.405, .497], [1, .447], [1, 1], [.48, 1]], from: [1.1, .3], at: .34, f: [.73, .74] },
  ];
  const back3 = q => 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2;
  const pages = $("pages") && surface($("pages"), 1.5, (W, H) => { const m = Math.max(10, W * .02); return { m, w: Math.min(W - m * 2, H * 2.1), h: H * .74 }; }, (c, { m, w, h }, W, H, top, t) => {
    const p = calm ? .6 : clamp((vh() * .95 - top) / (H * .55 + vh() * .5)), beat = calm ? 0 : Math.floor(t * 9), x0 = (W - w) / 2, y0 = (H - h) * .42, cut = calm ? 0 : clamp((p - .74) / .2), S = Math.min(w, h);
    const burst = (x, y, r, n, color, seed) => { c.fillStyle = color; c.beginPath(); const R = w + h; for (let i = 0; i < n; i++) { const a = (i + rnd(i + seed)) / n * 6.2832, d = .004 + rnd(i * 3 + seed) * .02, s = r * (.8 + rnd(i * 7 + seed) * .7); c.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.lineTo(x + Math.cos(a - d) * R, y + Math.sin(a - d) * R); c.lineTo(x + Math.cos(a + d) * R, y + Math.sin(a + d) * R); } c.fill(); };
    // Das "ド" aus vier Strichen, wie es in Kampfszenen am Rand steht
    const DO = (x, y, s, r, color) => { c.save(); c.translate(x, y); c.rotate(r); c.lineCap = "square"; c.lineJoin = "miter"; for (const [q, l] of [["#08060d", s * .34], [color, s * .2]]) { c.strokeStyle = q; c.lineWidth = l; c.beginPath(); c.moveTo(-s * .2, -s * .5); c.lineTo(-s * .2, s * .5); c.moveTo(-s * .16, -s * .12); c.lineTo(s * .3, s * .16); c.moveTo(s * .14, -s * .56); c.lineTo(s * .22, -s * .4); c.moveTo(s * .42, -s * .66); c.lineTo(s * .5, -s * .5); c.stroke(); } c.restore(); };
    const paint = [
      (x, y) => { c.fillStyle = "#f3effc"; c.fill(); burst(x, y, S * .2, 110, "#08060d", beat % 4); for (let i = 0; i < 3; i++) DO(x + (i - 1) * S * .27, y + (1 - i) * S * .07, S * (.2 + i * .035), -.12 + (rnd(i + beat) - .5) * .09, ["#6a35ea", "#6df266", "#8a55ff"][i]); },
      (x, y) => { c.fillStyle = "#6df266"; c.fill(); burst(x, y, S * .34, 40, "#2fae3c", beat % 3); const e = S * .2, wide = calm ? 1 : clamp((p - .3) / .1); c.save(); c.translate(x, y); c.scale(1, .25 + wide * .75); c.fillStyle = "#f3effc"; c.beginPath(); c.moveTo(-e * 1.25, e * .1); c.quadraticCurveTo(-e * .2, -e * 1.15, e * 1.2, -e * .25); c.quadraticCurveTo(e * .8, e * .75, -e * .3, e * .7); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = "#6a35ea"; c.beginPath(); c.arc(0, 0, e * .62, 0, 7); c.fill(); c.fillStyle = "#08060d"; c.beginPath(); c.arc(0, 0, e * .3, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(-e * .24, -e * .24, e * .15, 0, 7); c.arc(e * .22, e * .26, e * .08, 0, 7); c.fill(); c.restore(); c.strokeStyle = "#08060d"; c.lineCap = "round"; c.lineWidth = e * .2; c.beginPath(); c.moveTo(-e * 1.35, e * .16); c.quadraticCurveTo(-e * .2, -e * 1.2, e * 1.3, -e * .3); c.stroke(); c.lineWidth = e * .08; c.beginPath(); c.moveTo(-e * .3, e * .72); c.quadraticCurveTo(e * .6, e * .72, e * 1, e * .2); c.stroke(); c.lineWidth = e * .24; c.beginPath(); c.moveTo(-e * 1.3, -e * .75); c.lineTo(e * 1.1, -e * 1.15); c.stroke(); c.restore(); },
      (x, y) => { c.fillStyle = "#6a35ea"; c.fill(); const s = S * .045; c.fillStyle = "#3b17a8"; c.beginPath(); for (let j = 0, Y = y0 + h * .5; Y < y0 + h; Y += s * .87, j++) for (let X = x0 + (j % 2) * s / 2; X < x0 + w * .48; X += s) { const r = s * .6 * clamp((Y - y0 - h * .5) / (h * .5)); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7); } c.fill(); c.save(); c.translate(x + (rnd(beat) - .5) * S * .014, y + (rnd(beat + 5) - .5) * S * .014); c.rotate(-.12); c.font = `900 ${S * .34}px Anybody, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = S * .05; c.strokeStyle = "#08060d"; c.strokeText("?!", 0, 0); c.fillStyle = "#6df266"; c.fillText("?!", 0, 0); c.restore(); },
      (x, y) => { c.fillStyle = "#08060d"; c.fill(); const k = calm ? 1 : clamp((p - .4) / .3), r = S * (.1 + k * .13) * (1 + rnd(beat) * .05); burst(x, y, r * 1.9, 60, "#3a1a8a", beat % 5); const f = c.createRadialGradient(x, y, 0, x, y, r * 2.1); f.addColorStop(0, "#fff"); f.addColorStop(.36, "#d9ffd4"); f.addColorStop(.5, "#6df266"); f.addColorStop(1, "rgb(109 242 102/0)"); c.fillStyle = f; c.beginPath(); c.arc(x, y, r * 2.1, 0, 7); c.fill(); c.strokeStyle = "#f3effc"; c.lineWidth = Math.max(2, S * .008); c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < 6; i++) { const a = rnd(i + beat * 7) * 6.283; let X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; c.moveTo(X, Y); for (let j = 1; j < 5; j++) { X = x + Math.cos(a + (rnd(i * 9 + j + beat) - .5) * .5) * r * (1 + j * .42); Y = y + Math.sin(a + (rnd(i * 5 + j + beat) - .5) * .5) * r * (1 + j * .42); c.lineTo(X, Y); } } c.stroke(); },
    ];
    const page = () => cells.forEach((o, i) => { const q = calm ? 1 : clamp((p - o.at) / .2); if (!q) return; const e = back3(q); c.save(); c.translate(x0 + o.from[0] * w * (1 - e), y0 + o.from[1] * h * (1 - e)); c.beginPath(); o.p.forEach(([x, y], j) => j ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)); c.closePath(); c.save(); c.clip(); c.translate(-x0, -y0); c.beginPath(); c.rect(x0, y0, w, h); paint[i](x0 + o.f[0] * w, y0 + o.f[1] * h); c.restore(); c.beginPath(); o.p.forEach(([x, y], j) => j ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)); c.closePath(); c.strokeStyle = "#08060d"; c.lineWidth = Math.max(5, m * .3); c.lineJoin = "miter"; c.stroke(); c.restore(); });
    if (!cut) return page();
    // Schnitt von links unten nach rechts oben
    const A = [-20, H * .8], B = [W + 20, H * .2], slip = (1 - (1 - cut) ** 3) * S * .2, len = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
    for (const s of [-1, 1]) { c.save(); c.translate(ux * slip * -s * .9 - uy * slip * -s * .35, uy * slip * -s * .9 + ux * slip * s * .35); c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.lineTo(W + 20, s < 0 ? -H : H * 2); c.lineTo(-20, s < 0 ? -H : H * 2); c.closePath(); c.clip(); page(); c.restore(); }
    const f = Math.max(0, 1 - cut * 1.6); if (f) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(...A); c.lineTo(W / 2 + uy * 26 * f, H / 2 - ux * 26 * f); c.lineTo(...B); c.lineTo(W / 2 - uy * 26 * f, H / 2 + ux * 26 * f); c.fill(); }
  });

  // ---------- Anime zum Schluss: Tastenreihen, die sich selbst tippen ----------
  const keys = $("keys"), caps = []; let typed = -1;
  ["GOOD GAME", "WELL PLAYED"].forEach((line, r) => { const row = make("div", "", keys); [...line].forEach((l, i) => { const k = make("span", "", row), b = make("b", l === " " ? "" : l, k); if (l === " ") b.className = "v"; else if ((i + r * 2) % 4 === 1) b.className = "g"; k.onpointerdown = () => { b.classList.add("down"); click(); setTimeout(() => b.classList.remove("down"), 160); }; caps.push({ k, b, row: r, x: i / line.length }); }); });

  return (t, dt, vel) => {
    circuit(t, dt); shooting(t, dt); levels(t, dt); pages?.(t, dt);
    if (!calm) {
      let b = film.getBoundingClientRect(); reel += dt * (55 + Math.min(6, Math.abs(vel)) * 620);
      if (b.top < vh() * 1.2 && b.bottom > -80) strip.style.transform = `translate3d(${(reel % (strip.scrollWidth / 4) - strip.scrollWidth / 4).toFixed(1)}px,0,0)`;
      b = keys.getBoundingClientRect();
      if (b.top < vh() && b.bottom > 0) {
        const p = (vh() - b.top) / b.height;
        for (const c of caps) { const q = clamp((p - .12 - c.row * .22 - Math.abs(c.x - .45) * .5) / .55), y = 1 - (1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2); if (c.y !== y) { c.y = y; c.k.style.transform = `translateY(${(y * 190).toFixed(1)}%) rotate(${(y * (c.x - .45) * 50).toFixed(1)}deg)`; } }
        const n = Math.floor(t * 7) % (caps.length + 9); if (n !== typed) { caps[typed]?.b.classList.remove("down"); typed = n; caps[n]?.b.classList.add("down"); }
      }
    }
  };
}
