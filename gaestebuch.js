// Gästebuch: Grüße schweben als 3D-Karten durch den Raum. Neue Einträge erscheinen erst nach der Freigabe (freigabe.html).
const LIMIT = 140, CW = 2.7, CH = 1.76, INK = "#08060d";
const LOOK = [{ bg: "#6df266", ink: INK, side: "#2fae3c" }, { bg: "#6a35ea", ink: "#f3effc", side: "#3b17a8" }, { bg: "#f3effc", ink: INK, side: "#b99cff" }];
const db = (name, body = {}) => fetch(`${CONFIG.gaestebuch.url}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: CONFIG.gaestebuch.key, "content-type": "application/json" }, body: JSON.stringify(body) }).then(async r => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); });

export default ({ $, make, say, tr, lang, calm, tone, click, wake }) => {
  const room = $("gbroom"), form = $("gbform"), name = $("gbname"), text = $("gbtext"), left = $("gbleft"), note = $("gbnote"), send = form.querySelector("[type=submit]"), read = $("gblist");
  let list = [], color = 0, scene3d = null, busy = false;

  // ---------- Kartenbild ----------
  const wrap = (c, s, w) => {
    const lines = []; let line = "";
    for (let word of s.split(" ")) {
      while (c.measureText(word).width > w) { let n = word.length; while (n > 1 && c.measureText(word.slice(0, n)).width > w) n--; if (line) { lines.push(line); line = ""; } lines.push(word.slice(0, n)); word = word.slice(n); }
      if (line && c.measureText(line + " " + word).width > w) { lines.push(line); line = word; } else line = line ? line + " " + word : word;
    }
    return line ? [...lines, line] : lines;
  };
  // e = null zeichnet eine leere Karte, auf der noch Platz ist
  const draw = (c, W, H, e, col) => {
    const L = LOOK[col], P = W * .075; c.fillStyle = L.bg; c.fillRect(0, 0, W, H); c.fillStyle = L.ink; c.textBaseline = "alphabetic";
    if (!e) { c.strokeStyle = L.ink; c.lineWidth = W * .022; c.lineCap = "round"; const x = W / 2, y = H * .42, r = W * .075; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke(); c.textAlign = "center"; c.font = `900 ${W * .075}px Anybody, sans-serif`; c.fillText(tr("Platz für deinen Gruß"), x, H * .8, W * .84); return; }
    c.textAlign = "left"; let size = W * .105, lines; const room = H * .6;
    for (; ; size -= 2) { c.font = `600 ${size}px Rubik, sans-serif`; lines = wrap(c, e.gruss || tr("Dein Gruß"), W - P * 2); if (lines.length * size * 1.16 <= room || size < W * .04) break; }
    c.globalAlpha = e.gruss ? 1 : .6; lines.forEach((l, i) => c.fillText(l, P, P + size * (.86 + i * 1.16))); c.globalAlpha = e.name ? 1 : .6;
    c.font = `900 ${W * .078}px Anybody, sans-serif`; const day = e.tag ? new Date(e.tag + "T12:00").toLocaleDateString(lang() === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; c.fillText(e.name || tr("Dein Name"), P, H - P, W * (day ? .58 : .85)); c.globalAlpha = 1;
    if (day) { c.textAlign = "right"; c.font = `500 ${W * .038}px Rubik, sans-serif`; c.fillText(day, W - P, H - P); }
  };

  // ---------- Formular ----------
  const typed = () => ({ name: name.value.trim(), gruss: text.value.replace(/\s+/g, " ").trim(), farbe: color });
  const count = () => { left.textContent = LIMIT - text.value.length; left.classList.toggle("low", LIMIT - text.value.length < 20); };
  const change = () => { count(); if (!busy) note.textContent = ""; scene3d?.write(typed()); wake(); };
  name.oninput = text.oninput = change; count();
  form.querySelectorAll("[name=farbe]").forEach(r => { r.onchange = () => { color = +r.value; click(); change(); }; });
  text.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  const tell = (s, bad) => { note.textContent = tr(s); note.classList.toggle("bad", !!bad); };
  form.onsubmit = async v => {
    v.preventDefault(); if (busy) return; const e = typed();
    if (!e.name || !e.gruss) { tell(e.name ? "Schreib noch einen Gruß dazu." : "Schreib noch deinen Namen dazu.", true); (e.name ? text : name).focus(); return; }
    busy = true; send.disabled = true; tell("Wird abgeschickt.");
    try {
      const r = await db("gaestebuch_schreiben", { p_name: e.name, p_gruss: e.gruss, p_farbe: e.farbe, p_falle: form.elements.webseite.value });
      if (r === "ok") { tell("Danke! AbraJB schaut kurz drüber, dann sehen ihn alle."); text.value = ""; count(); scene3d?.launch(e); tone(260, 880, .32, .35, "triangle"); text.blur(); }
      else tell({ link: "Links sind im Gästebuch nicht erlaubt.", viel: "Gerade sind viele Grüße unterwegs. Versuch es in einer Stunde noch mal.", lang: "Der Gruß ist zu lang." }[r] ?? "Das hat nicht geklappt. Dein Gruß steht noch da, versuch es gleich noch mal.", true);
    } catch (err) { console.warn("Gästebuch:", err); tell("Das hat nicht geklappt. Dein Gruß steht noch da, versuch es gleich noch mal.", true); }
    busy = false; send.disabled = false; wake();
  };

  // Die Einträge kommen erst, wenn der Bereich in die Nähe rückt
  const load = () => db("gaestebuch_liste").then(l => { list = l; read.replaceChildren(); for (const e of l) make("li", `${e.name}: ${e.gruss}`, read); scene3d?.fill(); wake(); }).catch(err => console.warn("Gästebuch nicht erreichbar:", err));
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: "150% 0px" }).observe(room);

  // ---------- 3D ----------
  return {
    redraw() { scene3d?.redraw(); },
    build({ T, mat, extrude, rnd }) {
      const g = new T.Group(), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = v => (v = clamp(v), v * v * (3 - 2 * v));
      // Kartenform wie die Sprechblasen im Anime-Bereich: eine Ecke spitz
      const s = new T.Shape(), x = CW / 2, y = CH / 2, r = .2, q = .04; s.moveTo(-x + q, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
      const body = extrude(s, .05, .02, 3), face = new T.ShapeGeometry(s, 12), uv = face.attributes.uv, pos = face.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / CW + .5, pos.getY(i) / CH + .5);
      const sides = LOOK.map(l => mat(l.side)), backs = LOOK.map((l, i) => { const [c, , t] = canvas(); const d = c.getContext("2d"); d.fillStyle = l.bg; d.fillRect(0, 0, c.width, c.height); d.fillStyle = l.ink; d.textAlign = "center"; d.textBaseline = "middle"; d.font = `900 ${c.width * .2}px Anybody, sans-serif`; d.fillText(CONFIG.name, c.width / 2, c.height / 2, c.width * .8); return new T.MeshBasicMaterial({ map: t, toneMapped: false }); });
      function canvas() { const c = document.createElement("canvas"); c.width = 864; c.height = Math.round(864 * CH / CW); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return [c, c.getContext("2d"), t]; }
      const card = () => {
        const o = new T.Group(), [c, d, t] = canvas(), front = new T.Mesh(face, new T.MeshBasicMaterial({ map: t, toneMapped: false })), back = new T.Mesh(face, backs[0]), b = new T.Mesh(body, sides[0]); front.position.z = .0465; back.position.z = -.0465; back.rotation.y = Math.PI; o.add(front, back, b); g.add(o);
        const me = { o, front, e: null, col: 0, set(e, col) { me.e = e; me.col = col; draw(d, c.width, c.height, e, col); t.needsUpdate = true; b.material = sides[col]; back.material = backs[col]; }, shade(k) { front.material.color.setScalar(k); } }; me.set(null, 0); return me;
      };
      // Drei Bahnen in verschiedener Tiefe, alle ziehen von rechts nach links. Wer links hinausfliegt, kommt rechts mit dem nächsten Gruß zurück.
      const LANES = [{ z: .7, y: -1.3, v: .5, gap: 3.5, tilt: .1 }, { z: -2.2, y: .62, v: .36, gap: 4.1, tilt: -.14 }, { z: -5.6, y: -.35, v: .24, gap: 5, tilt: .2 }];
      const cards = []; let vis = 10, next = 0, drift = 0, held = null, mine = null, draft = 0, want = 0, fly = 0, own = null;
      const half = l => vis / 2 * (11 - l.z) / 11 + CW * .8;
      // Kein Gruß ist zweimal gleichzeitig zu sehen. Sind es wenige, bleiben ein paar leere Karten dazwischen und der Rest ist aus.
      const give = c => {
        const shown = new Set(cards.filter(q => q !== c).map(q => q.e)); let e = own; own = null;
        for (let n = 0; !e && n < list.length; n++) { const q = list[next++ % list.length]; if (!shown.has(q)) e = q; }
        c.set(e, e ? e.farbe : (c.i + c.k * 2) % 3); c.o.visible = !!e || c.k < 2 && (c.i + c.k) % 2 === 0;
      };
      const plan = () => {
        let n = 0; next = 0;
        LANES.forEach((l, k) => { const width = half(l) * 2, m = Math.max(2, Math.ceil(width / l.gap)); for (let i = 0; i < m; i++, n++) { const c = cards[n] ??= card(); Object.assign(c, { l, k, i, m, seed: n, turn: null, hold: c.hold ?? 0, o: c.o }); } });
        cards.splice(n).forEach(c => { g.remove(c.o); c.front.material.map.dispose(); c.front.material.dispose(); if (held === c) held = null; }); cards.forEach(c => { c.e = null; }); cards.forEach(give);
      };
      const live = () => cards.filter(c => c.o.visible).map(c => c.o);
      const api = scene3d = {
        fill() { if (cards.length) { next = 0; cards.forEach(c => { if (c !== held) c.e = null; }); cards.forEach(c => { if (c !== held) give(c); }); } },
        redraw() { cards.forEach(c => c.set(c.e, c.col)); if (mine) mine.set(mine.e ?? typed(), color); },
        // Beim Schreiben kommt die eigene Karte nach vorn
        write(e) { mine ??= card(); held = null; if (fly) fly = 0; mine.set(e, e.farbe); want = e.name || e.gruss ? 1 : 0; },
        launch(e) { if (!mine) return; mine.set(e, e.farbe); fly = calm ? 0 : .001; want = 0; own = { ...e }; if (calm) draft = 0; },
        // Tippen holt eine Karte heran, noch mal tippen schickt sie zurück. Eine leere Karte führt zum Formular.
        tap(ray) { const hit = ray.intersectObjects(live(), true)[0], c = hit && cards.find(q => q.o === hit.object.parent); if (held || !c) { held = null; return !!c; } if (!c.e) { name.focus(); return true; } held = c; return true; },
        over(ray) { return ray.intersectObjects(live(), true).length > 0; },
        size(v) { const was = vis; vis = v; if (!cards.length || Math.abs(was - v) > .4) plan(); },
        update(t, dt, m) {
          if (calm) dt = 0; const big = Math.min(1.45, vis * .86 / CW), shut = Math.max(draft, ...cards.map(c => c.hold)); drift += dt * (1 - shut * .85);
          draft = calm ? want : draft + ((want || fly ? 1 : 0) - draft) * (1 - Math.exp(-dt * 7));
          for (const c of cards) {
            const span = c.m * Math.max(c.l.gap, half(c.l) * 2 / c.m), p = ((c.i + rnd(c.k + 3) + drift * c.l.v / (span / c.m)) / c.m), turn = Math.floor(p); if (c.turn !== null && turn !== c.turn && c !== held) give(c); c.turn = turn;
            const X = span / 2 - (p - turn) * span, on = c === held ? 1 : 0; c.hold = calm ? on : c.hold + (on - c.hold) * (1 - Math.exp(-dt * 7)); if (c.hold < .001) c.hold = 0;
            const h = soft(c.hold), bob = calm ? 0 : Math.sin(t * .7 + c.seed * 1.9), k = 1 - h;
            c.o.position.set(X * k, (c.l.y + bob * .12 + (rnd(c.seed) - .5) * .3) * k - h * .45, c.l.z * k - shut * k * 1.6 + h * 2.2);
            c.o.rotation.set((bob * .05 - m.y * .12) * k + m.y * .1 * h, (c.l.tilt + X * -.035 + (calm ? 0 : Math.sin(t * .5 + c.seed) * .16) + m.x * .14) * k + m.x * .25 * h + Math.sin(h * Math.PI) * .5, (rnd(c.seed + 7) - .5) * .22 * k); c.o.scale.setScalar(1 + (big * .8 - 1) * h);
            c.shade((1 - clamp((.7 - c.l.z) / 6.3) * .6) * k * (1 - shut * .55) + h);
          }
          if (mine) {
            const a = soft(draft); mine.o.visible = a > .01; mine.o.renderOrder = 2; mine.o.position.set(0, -.45 - (1 - a) * 4.2, 2.6); mine.o.rotation.set(m.y * .12 + (1 - a) * -.9, m.x * .28 + (calm ? 0 : Math.sin(t * .8) * .09), calm ? 0 : Math.sin(t * .6) * .025); mine.o.scale.setScalar(big * .8); mine.shade(1);
            // Abgeschickt: die Karte dreht sich und fliegt nach hinten in den Raum
            if (fly) { fly += dt / 1.5; const f = clamp(fly), e = f * f; mine.o.position.set(vis * .16 * e, -.45 + Math.sin(f * Math.PI) * 1.9 + e * .5, 2.6 - e * 15); mine.o.rotation.y += soft(f) * Math.PI * 4; mine.o.rotation.z += f * .3; mine.shade(1 - e * .8); if (fly >= 1) { fly = 0; draft = 0; mine.o.visible = false; } }
          }
        },
      };
      return { g, api };
    },
  };
};
