// Skill Checks: Der Zeiger läuft einmal im Kreis und muss im markierten Feld gestoppt werden. Ein Fehler beendet das Spiel.
import { splitter } from "./teile.js?v=28";
const JE = 6, R = 1.02, rad = a => a * Math.PI / 180;
// Winkel laufen im Uhrzeigersinn ab oben. Three.js zählt gegen den Uhrzeigersinn ab rechts.
const bogen = (T, r0, r1, from, len) => new T.RingGeometry(r0, r1, Math.max(6, Math.ceil(len / 2)), 1, rad(90 - from - len), rad(len));
export default {
  id: "skill", titel: "Skill Checks", kurz: "Drück im richtigen Moment. Ein Fehler, und der Generator explodiert.", so: "Drück, wenn der Zeiger im markierten Feld ist. Ein Fehler, und der Generator explodiert.", tipp: "Leertaste oder Mausklick. Der schmale grüne Teil am Anfang zählt dreifach.", finger: "Tipp irgendwo hin. Der schmale grüne Teil am Anfang zählt dreifach.", farbe: ["#0b0716", "#4a22b8"], pfeil: false,
  held(W) {
    const { T } = W, g = new T.Group(); W.mesh(new T.TorusGeometry(1.2, .07, 18, 90), W.mat(W.WHITE), 0, 0, 0, g);
    const arc = (a, len, r, m) => { const o = W.mesh(new T.TorusGeometry(1.2, r, 18, 40, rad(len)), m, 0, 0, 0, g); o.rotation.z = rad(90 - a - len); }; arc(62, 46, .15, W.mat(W.VIOLET)); arc(50, 14, .19, W.glow(W.GREEN, 1.4));
    const n = new T.Group(); g.add(n); W.mesh(W.box(.09, 1.5, .09, .03), W.glow("#f3effc", 1), 0, .62, .1, n); W.mesh(new T.CylinderGeometry(.24, .24, .2, 32).rotateX(1.571), W.mat(W.BLACK), 0, 0, .08, n);
    let a = 0, v = 0; return { g, size: 2.9, update(t, dt, hot) { if (hot > .5) { v += ((57 + 360 * Math.round((a - 57) / 360) - a) * 160 - v * 14) * dt; a += v * dt; } else { v = 170; a += v * dt; } n.rotation.z = -rad(a); g.rotation.set(.1, -.45 + Math.sin(t * .6) * .2, 0); } };
  },
  bau(api) {
    const { T, W, tone, noise, tr, num, clamp } = api, scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60); cam.position.z = 11; scene.environment = null; api.lights(scene);
    const gen = W.generator(true), hub = new T.Group(); hub.add(gen.g); scene.add(hub); const bits = splitter(api, scene, 160, .12), flash = new T.PointLight("#c9ffc0", 0, 20); flash.position.set(0, 0, 3); scene.add(flash);
    // Der Kreis liegt vor allem anderen
    const dial = new T.Group(), flat = (color, o = 1) => new T.MeshBasicMaterial({ color, transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide }), put = (geo, m, z) => { const q = W.mesh(geo, m, 0, 0, 0, dial); q.renderOrder = 10 + z; return q; };
    dial.position.z = 3; scene.add(dial); put(new T.CircleGeometry(R + .16, 90), flat("#08060d", .78), 0); put(new T.RingGeometry(R - .02, R + .02, 120), flat("#f3effc"), 1);
    const good = put(new T.BufferGeometry(), flat("#8a55ff"), 2), great = put(new T.BufferGeometry(), flat("#6df266"), 3), needle = new T.Group(); dial.add(needle); const nm = flat("#ffffff"); { const q = W.mesh(new T.PlaneGeometry(.05, R * .55 + .1), nm, 0, R * .725 + .05, 0, needle); q.renderOrder = 15; }
    const smoke = Array.from({ length: 14 }, (_, i) => { const s = W.puff(i % 3 ? "#6a35ea" : "#c9ffc0", 0, scene); s.userData.a = i * 2.4; return s; });
    const press = api.make("div", "", api.layer); press.id = "press"; press.hidden = true; api.say(press, () => tr(matchMedia("(pointer:coarse)").matches ? "Tipp" : "Leertaste"));
    // zustand: "warten" bis zum nächsten Kreis, "ruf" = Signalton, "kreis" = Zeiger läuft, "aus" = explodiert
    let state = "ruhe", wait = 0, c = null, done = 0, gens = 0, checks = 0, row = 0, greats = 0, at = 0, shake = 0, jump = 0, vj = 0, spin = 0, boom = 9, lit = 0, hitAt = 9;
    const next = () => { state = "warten"; wait = Math.max(.35, 1.1 - checks * .02) + Math.random() * Math.max(.3, .9 - checks * .02); };
    const call = () => { state = "ruf"; wait = Math.max(.2, .55 - gens * .08); tone(1180, 1160, .16, .35, "sine"); setTimeout(() => tone(1560, 1540, .2, .3, "sine"), 70); };
    const open = () => {
      const w = Math.max(26, 54 - checks * .9), g = Math.max(8, 14 - checks * .2), from = 105 + Math.random() * (345 - w - 105); c = { a: 0, from, w, g, v: 360 / Math.max(.6, 1.45 * .972 ** checks) }; state = "kreis";
      good.geometry.dispose(); good.geometry = bogen(T, R - .085, R + .085, from + g, w - g); great.geometry.dispose(); great.geometry = bogen(T, R - .115, R + .115, from, g);
      // Ab dem vierten Generator springt der Kreis über den Bildschirm
      const vis = 6.31 * cam.aspect * 8 / 11, free = gens > 2 ? 1 : 0; dial.position.x = free * (Math.random() - .5) * Math.max(0, vis - 2.8); dial.position.y = free * (Math.random() - .5) * 1.4; nm.color.set("#ffffff"); hitAt = 9; const [x, y] = api.screen(dial.position, cam); press.style.transform = `translate(${x}px,${y}px)`; api.dial = { x, y };
    };
    const fail = () => { state = "aus"; wait = 1.5; boom = 0; shake = .5; vj = 5; spin = (Math.random() - .5) * 2; nm.color.set("#8a55ff"); noise(900, 60, 1.1, 1.6, .6); tone(120, 28, .9, 1, "sine"); tone(300, 40, .4, .5, "sawtooth"); bits.los(new T.Vector3(0, -.2, 1), 110, 6, ["#6a35ea", "#171022", "#6df266", "#f3effc"]); };
    return { scene, cam, get state() { return state; }, get c() { return c; },
      size(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); hub.scale.setScalar(Math.min(1.05, 6.31 * cam.aspect / 5)); dial.scale.setScalar(w < 760 ? .8 : 1); },
      begin() { done = gens = checks = row = greats = 0; jump = vj = spin = 0; boom = 9; next(); wait = 1; },
      stop() { press.hidden = true; if (state !== "aus") state = "ruhe"; }, leave() { press.hidden = true; state = "ruhe"; boom = 9; },
      down() {
        if (state !== "kreis") return; const a = c.a + c.v * clamp((performance.now() - at) / 1000, 0, .06) - c.from;
        if (a < -1.5 || a > c.w + 1.5) return fail();
        const top = a <= c.g + .5; row = top ? row + 1 : 0; if (top) greats++; const n = top ? 300 * Math.min(4, 1 + Math.floor(row / 3)) : 100; c.a = c.from + a; api.add(n); api.pop(`${top ? tr("Perfekt") + " " : ""}+${n}`, api.dial.x, api.dial.y - api.h * .2, "");
        nm.color.set(top ? "#6df266" : "#b99cff"); hitAt = 0; if (top) { tone(880 + row * 40, 1760 + row * 40, .16, .35, "triangle"); tone(1320, 1320, .3, .2, "sine"); shake = .05; } else tone(520, 700, .12, .3, "triangle");
        checks++; if (++done === JE) { done = 0; gens++; lit = 1.6; const extra = 500 * gens; api.add(extra); setTimeout(() => { api.pop(`Generator ${gens} +${num(extra)}`, api.w / 2, api.h * .3, "big"); [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, f, .5, .28, "triangle"), i * 70)); }, 250); bits.los(new T.Vector3(0, .6, .5), 40, 4, ["#6df266", "#f3effc"]); next(); wait += 1; } else next();
      },
      update(t, dt, run) {
        at = performance.now(); boom += dt; hitAt += dt; lit = Math.max(0, lit - dt * .7);
        if (run) {
          if (state === "warten" && (wait -= dt) <= 0) call(); else if (state === "ruf" && (wait -= dt) <= 0) open();
          else if (state === "kreis") { c.a += c.v * dt; if (c.a > c.from + c.w + 2) fail(); }
          else if (state === "aus" && (wait -= dt) <= 0) { const n = checks, p = greats, g = gens; api.end(() => `${num(n)} Skill Checks, ${num(p)} ${tr("perfekt")}, ${num(g)} ${tr(g === 1 ? "Generator repariert" : "Generatoren repariert")}.`); }
          api.time("GEN " + (gens + 1), done / JE);
        }
        const show = run && (state === "kreis" || state === "aus" && boom < .35 || hitAt < .3); dial.visible = show; press.hidden = !(show && state === "kreis" && checks < 4); if (c) needle.rotation.z = -rad(c.a);
        gen.update(run || !api.calm ? t : 2, 0); const dead = state === "aus" || boom < 3; gen.bulb.emissiveIntensity = dead ? .05 : gen.bulb.emissiveIntensity * (.35 + (run ? done / JE * .65 : .5)) + lit * 4; gen.halos.forEach(s => { s.material.opacity = dead ? 0 : s.material.opacity * (.3 + (run ? done / JE * .7 : .4)) + lit * .3; });
        vj -= 15 * dt; jump += vj * dt; if (jump < 0) { jump = 0; vj = vj < -2 ? -vj * .3 : 0; spin *= .3; } gen.core.position.y += jump; gen.core.rotation.z += spin * jump * .25; hub.position.set(0, .15, 0); shake *= Math.exp(-dt * 5); flash.intensity = Math.max(0, 500 * (1 - boom / .35)) + lit * 60; cam.position.set(shake * Math.sin(t * 71), shake * Math.cos(t * 83), 11); bits.update(t, dt);
        smoke.forEach((s, i) => { const p = clamp(boom / (.9 + i % 4 * .25)), q = 1 - (1 - p) ** 3; s.visible = p < 1; s.position.set(Math.cos(s.userData.a) * q * 2.4, -.2 + Math.sin(s.userData.a) * q * 1.3 + q * .8, 1.2); s.scale.setScalar(.8 + q * 3.4); s.material.opacity = .75 * (1 - p); });
      } };
  },
};
