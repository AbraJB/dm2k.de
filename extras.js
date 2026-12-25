// Live-Status, Aim-Spiel, Clips im Fenster und Geheimcodes
export default ({ $, make, say, tr, num, go, tone, calm, clamp, drawer, frame, wake, arena }) => {
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  // merkt sich Texte, die sich auch ohne Sprachwechsel ändern
  const live = (el, f) => { say(el, f); return () => { el.textContent = f(); }; };
  const plain = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");

  // ---------- Discord und Twitch ----------
  const chip = $("now"), onair = $("onair"), dots = [...$("dots").children]; let status = null, byDiscord = false, byTwitch = false;
  const fill = (s, x) => tr(s).replace("{x}", x);
  const chipText = live(chip.lastChild, () => !status ? "" : status.game ? fill("Spielt gerade {x}", status.game) : status.song ? fill("Hört gerade {x}", status.song) : tr("Gerade online"));
  const air = () => { onair.hidden = !(byDiscord || byTwitch); };
  function presence(d) {
    const acts = d.activities ?? [], game = acts.find(a => a.type === 0 && CONFIG.spiele.some(s => plain(a.name).includes(plain(s.name)))) ?? acts.find(a => a.type === 0);
    const i = game ? CONFIG.spiele.findIndex(s => plain(game.name).includes(plain(s.name))) : -1;
    status = game ? { game: i < 0 ? game.name : CONFIG.spiele[i].name } : d.spotify ? { song: `${d.spotify.song} (${d.spotify.artist})` } : d.discord_status !== "offline" ? {} : null;
    document.dispatchEvent(new CustomEvent("song", { detail: d.spotify ?? null }));
    chip.hidden = !status; chip.disabled = i < 0 && !status?.song; chip.onclick = () => status?.song ? $("musik").scrollIntoView({ behavior: calm ? "instant" : "smooth" }) : go(i + 1); dots.forEach((b, n) => b.classList.toggle("live", i >= 0 && n === i + 1));
    chipText();
    byDiscord = acts.some(a => a.type === 1); air();
  }
  let tries = 0;
  function connect() {
    const ws = new WebSocket("wss://api.lanyard.rest/socket"); let beat;
    ws.onmessage = e => { const { op, d, t } = JSON.parse(e.data); if (op === 1) { ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: CONFIG.discordId } })); beat = setInterval(() => ws.send('{"op":3}'), d.heartbeat_interval); } else if (op === 0 && d?.discord_status) { tries = 0; presence(d); } };
    ws.onclose = () => { clearInterval(beat); if (tries++ < 6) setTimeout(connect, 2000 * 2 ** tries); };
  }
  if (/^\d{15,21}$/.test(CONFIG.discordId)) connect();
  if (CONFIG.twitch) {
    onair.href = `https://www.twitch.tv/${CONFIG.twitch}`;
    const look = async () => {
      if (document.hidden) return;
      try { const r = await fetch(`https://decapi.me/twitch/uptime/${CONFIG.twitch}`); if (!r.ok) throw 0; byTwitch = /^\d+ (second|minute|hour|day)/.test((await r.text()).trim()); }
      catch { try { const r = await fetch(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${CONFIG.twitch}-440x248.jpg`, { cache: "no-store" }); byTwitch = r.ok && !/404/.test(r.url); } catch { byTwitch = false; } }
      air();
    };
    look(); setInterval(look, 150000); document.addEventListener("visibilitychange", look);
  }

  // ---------- Aim-Spiel ----------
  const LEN = 20, sec = $("aim"), range = $("range"), hud = $("aimtop"); let run = false, left = 0, score = 0, hits = 0, shots = 0, row = 0, ax = 0, ay = 0, last = null, best = +store("aim") || 0;
  const boss = () => CONFIG.aimRekord > 0;
  const told = [live($("aimgo"), () => tr(last ? "Nochmal" : "Spiel starten")),
  live($("aimsay"), () => !last ? tr("20 Sekunden. Triff so viele Ziele, wie du kannst.") : `${num(last.score)} ${tr("Punkte")}. ${boss() && last.score > CONFIG.aimRekord ? tr("Du hast AbraJB geschlagen!") : last.fresh ? tr("Neuer eigener Rekord!") : ""}`),
  live($("aimsub"), () => [last ? `${last.hits} ${tr("Treffer")}, ${last.acc} % ${tr("Genauigkeit")}.` : tr("Violette Ziele sind kleiner und geben mehr Punkte."), best ? `${tr("Dein Rekord")}: ${num(best)}.` : "", boss() ? `${tr("Rekord von AbraJB")}: ${num(CONFIG.aimRekord)}.` : ""].filter(Boolean).join(" "))];
  const show = () => { $("aimtime").textContent = Math.ceil(left); $("aimscore").textContent = num(score); $("aimbar").style.transform = `scaleX(${clamp(left / LEN)})`; };
  const pop = (e, s, cls) => { const r = sec.getBoundingClientRect(), p = make("span", s, sec, "pop " + cls); p.style.left = e.clientX - r.x + "px"; p.style.top = e.clientY - r.y + "px"; setTimeout(() => p.remove(), 650); };
  const point = e => { const r = range.getBoundingClientRect(); ax = (e.clientX - r.x) / r.width * 2 - 1; ay = 1 - (e.clientY - r.y) / r.height * 2; };
  function stop(done) {
    run = false; sec.classList.remove("run"); hud.hidden = true; if (!done) return;
    const fresh = score > best; if (fresh) { best = score; store("aim", best); } last = { score, hits, acc: shots ? Math.round(hits / shots * 100) : 0, fresh }; told.forEach(f => f()); $("aimgo").focus({ preventScroll: true });
    if (score) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, .22, .25, "triangle"), i * 110));
  }
  $("aimgo").onclick = () => { if (!arena()) return; arena().begin(); run = true; left = LEN; score = hits = shots = row = 0; hud.hidden = false; show(); sec.classList.add("run"); sec.scrollIntoView({ behavior: calm ? "instant" : "smooth" }); wake(); };
  range.addEventListener("pointermove", point);
  range.addEventListener("pointerdown", e => {
    if (!run) return; e.preventDefault(); point(e); shots++; const got = arena().shoot(ax, ay, e.pointerType === "touch" ? 1.4 : 1); tone(260, 45, .13, .5, "sawtooth");
    if (got) { row++; hits++; const n = got * Math.min(4, 1 + Math.floor(row / 5)); score += n; tone(700 + row * 45, 1400 + row * 45, .09, .25, "square"); pop(e, "+" + n, ""); } else { row = 0; const n = Math.min(score, 25); score -= n; if (n) pop(e, "-" + n, "no"); } show();
  });

  // ---------- Clips im Fenster ----------
  const clip = (e, c) => {
    let u; try { u = new URL(c.url, location.href); } catch { return; } const h = u.hostname.replace(/^(www|m)\./, ""), slug = u.pathname.split("/").filter(Boolean).at(-1);
    const src = h === "clips.twitch.tv" || (h === "twitch.tv" && u.pathname.includes("/clip/")) ? `https://clips.twitch.tv/embed?clip=${slug}&parent=${location.hostname}&autoplay=true`
      : h === "youtu.be" || h === "youtube.com" ? `https://www.youtube-nocookie.com/embed/${u.searchParams.get("v") ?? slug}?autoplay=1` : u.origin === location.origin ? u.href : null;
    if (!src) return; e.preventDefault(); $("playname").textContent = c.titel; $("playtab").href = c.url; frame.src = src; drawer.showModal();
  };

  // ---------- Geheimcodes ----------
  const rain = (n, build) => {
    const sky = make("div", "", document.body); sky.id = "rain"; const W = innerWidth, H = innerHeight; let end = 0;
    for (let i = 0; i < n; i++) { const el = build(i, sky), x = Math.random() * (W + 60) - 60, delay = Math.random() * 1500, time = 1500 + Math.random() * 1300, spin = (Math.random() - .5) * 900, drift = (Math.random() - .5) * 220, floor = H - 70; end = Math.max(end, delay + time);
      el.animate([{ transform: `translate(${x}px,-140px) rotate(0)`, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translate(${x + drift * .6}px,${floor}px) rotate(${spin * .7}deg)`, offset: .55, easing: "cubic-bezier(.1,.6,.5,1)" }, { transform: `translate(${x + drift}px,${floor - 90 - Math.random() * 190}px) rotate(${spin * .9}deg)`, offset: .76, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translate(${x + drift * 1.4}px,${H + 150}px) rotate(${spin * 1.2}deg)` }], { duration: time, delay, fill: "both" }); }
    setTimeout(() => sky.remove(), end + 200); return sky;
  };
  const codes = {
    ABRA() { const L = [...(CONFIG.name.toUpperCase() + "WASDQERF12345")]; rain(innerWidth < 760 ? 45 : 90, (i, p) => make("div", L[i % L.length], p, "cap " + ["", "g", "", "v"][i % 4])); for (let i = 0; i < 26; i++) setTimeout(() => tone(700 + Math.random() * 700, 170, .05, .3, "square"), 700 + Math.random() * 2200); },
    RAID() { const sky = rain(innerWidth < 760 ? 40 : 80, (i, p) => make("div", "JB", p, "cash")); make("div", "", sky, "alarm").animate([{ boxShadow: "inset 0 0 160px 30px #6df266" }, { boxShadow: "inset 0 0 160px 30px transparent" }, { boxShadow: "inset 0 0 160px 30px #8a55ff" }, { boxShadow: "inset 0 0 160px 30px transparent" }], { duration: 1400, iterations: 3 }); for (let i = 0; i < 8; i++) setTimeout(() => tone(i % 2 ? 620 : 860, i % 2 ? 860 : 620, .3, .18, "triangle"), i * 340); },
    GG() { const sky = make("div", "", document.body); sky.id = "rain"; const s = make("div", "GG", sky, "slam"), c = "translate(-50%,-50%) "; s.animate([{ transform: c + "scale(5) rotate(-14deg)", opacity: 0, easing: "cubic-bezier(.6,0,.9,.4)" }, { transform: c + "scale(1) rotate(-6deg)", opacity: 1, offset: .16 }, { transform: c + "scale(1.07) rotate(-6deg)", offset: .22 }, { transform: c + "scale(1) rotate(-6deg)", offset: .3 }, { transform: c + "scale(1.03) rotate(-5deg)", offset: .82, opacity: 1, easing: "cubic-bezier(.6,0,.9,.4)" }, { transform: "translate(-50%,130%) scale(1) rotate(9deg)", opacity: 1 }], { duration: 2300, fill: "both" }); document.body.animate([{ translate: "0 0" }, { translate: "0 14px" }, { translate: "0 -9px" }, { translate: "0 5px" }, { translate: "0 0" }], { duration: 320, delay: 360 }); setTimeout(() => tone(140, 34, .6, 1, "sine"), 360); setTimeout(() => sky.remove(), 2400); },
  };
  const names = Object.keys(codes), found = new Set((store("codes") || "").split(",").filter(c => codes[c])); let typed = "", off;
  say($("hunt"), () => tr(matchMedia("(pointer: coarse)").matches ? "Auf dieser Seite sind {m} Geheimcodes versteckt. Tipp mal öfter auf den Namen unter der Tastatur." : "Auf dieser Seite sind {m} Geheimcodes versteckt. Tipp doch mal was.").replace("{m}", names.length));
  function secret(c) {
    if (document.getElementById("rain")) return; found.add(c); store("codes", [...found].join(",")); if (!calm) codes[c]();
    const b = $("toast"); b.textContent = `${fill("Geheimcode {x} gefunden", c)} (${tr("{n} von {m}").replace("{n}", found.size).replace("{m}", names.length)})`; b.classList.add("on"); clearTimeout(off); off = setTimeout(() => b.classList.remove("on"), 3600);
  }
  addEventListener("keydown", e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key)) return; typed = (typed + e.key.toUpperCase()).slice(-8); const c = names.find(n => typed.endsWith(n)); if (c) { typed = ""; secret(c); } });
  // Am Handy: fünfmal auf den Namen tippen
  let taps = 0, late; $("who").addEventListener("click", () => { clearTimeout(late); late = setTimeout(() => { taps = 0; }, 1200); if (++taps === 5) { taps = 0; secret(names.find(n => !found.has(n)) ?? names[0]); } });

  return { clip, busy: () => run, play(dt) {
    if (run) { left -= dt; const r = sec.getBoundingClientRect(); if (r.bottom < innerHeight * .4 || r.top > innerHeight * .6 && left < LEN - 2) stop(false); else if (left <= 0) stop(true); else show(); }
    return [run, ax, ay, left];
  } };
};
