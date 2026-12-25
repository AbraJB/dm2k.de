// Bereich "Musik": zeigt das Lied, das Discord gerade von Spotify meldet, dazu der Besucherzähler
export default ({ $, make, say, tr, num, calm, wake }) => {
  let song = null, covers = 0; const refresh = [], live = (el, f) => { say(el, f); refresh.push(() => { el.textContent = f(); }); };
  const part = () => song?.timestamps?.end ? Math.min(1, Math.max(0, (Date.now() - song.timestamps.start) / (song.timestamps.end - song.timestamps.start))) : 0;
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  live($("songnow"), () => song ? tr("Läuft gerade auf Spotify") : ""); live($("songname"), () => song ? song.song : tr("Gerade läuft nichts."));
  live($("songby"), () => song ? tr("von {x}").replace("{x}", song.artist.split("; ").join(", ")) : tr("Sobald ich Spotify anmache, siehst du hier live, was ich höre."));
  const bar = $("songbar"), [line, from, to] = bar.children, open = $("songgo"); live(open, () => tr(song ? "In Spotify anhören" : "Mein Spotify-Profil"));
  // Eigene Playlist oder Profil aus config.js
  const own = /open\.spotify\.com\/(?:intl-\w+\/)?(playlist|album|artist|track|user)\/([\w.%-]+)/.exec(CONFIG.spotify ?? ""), profile = own?.[1] === "user" ? `https://open.spotify.com/user/${own[2]}` : "";
  if (own && !profile) { const f = make("iframe", "", $("musik")); f.id = "playlist"; f.title = "Spotify"; f.loading = "lazy"; f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen"; f.src = `https://open.spotify.com/embed/${own[1]}/${own[2]}`; }
  const time = () => { if (!song || bar.hidden) return; const all = song.timestamps.end - song.timestamps.start, p = part(); line.style.setProperty("--p", p.toFixed(4)); from.textContent = clock(all * p); to.textContent = clock(all); };
  const player = { deck: null, on: () => !!song, part, cover() { const n = ++covers, d = player.deck; if (!d) return; if (!song?.album_art_url) return d.cover(); const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { if (n === covers) { d.cover(im); wake(); } }; im.onerror = () => { if (n === covers) d.cover(); }; im.src = song.album_art_url; } };
  const show = d => {
    const fresh = d?.track_id !== song?.track_id || d?.song !== song?.song; song = d; $("song").classList.toggle("on", !!song); refresh.forEach(f => f()); bar.hidden = !song?.timestamps?.end; open.hidden = !(song?.track_id || profile); open.href = song?.track_id ? `https://open.spotify.com/track/${song.track_id}` : profile || "#";
    time(); if (fresh) { player.cover(); if (!calm) $("songname").animate([{ transform: "translateX(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 600, easing: "cubic-bezier(.2,.9,.2,1)" }); } wake();
  };
  show(null); document.addEventListener("song", e => show(e.detail)); setInterval(time, 500);

  // Besucherzähler: zählt jeden Besuch einmal, Neuladen im selben Tab zählt nicht mit
  const box = $("visits");
  async function count() {
    let seen; try { seen = sessionStorage.getItem("gezaehlt"); } catch {}
    const r = await fetch(`https://abacus.jasoncameron.dev/${seen ? "get" : "hit"}/dm2k.de/besuche`), { value } = await r.json(); if (!r.ok || !Number.isFinite(value)) return;
    try { sessionStorage.setItem("gezaehlt", "1"); } catch {}
    box.hidden = false; say(make("span", "", box, "read"), () => `${num(value)} ${tr("Besuche auf dieser Seite")}`);
    const reels = [...String(value).padStart(5, "0")].map(d => { const w = make("div", "", box.firstElementChild), r = make("div", "", w); for (let i = 0; i < 20; i++) make("b", String(i % 10), r); return [r, 10 + +d]; });
    const roll = () => reels.forEach(([r, n], i) => { r.style.transitionDelay = i * 90 + "ms"; r.style.transform = `translateY(${-n * 5}%)`; });
    calm ? roll() : new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); roll(); } }, { threshold: .6 }).observe(box);
  }
  if (CONFIG.zaehler && /(^|\.)dm2k\.de$/.test(location.hostname)) count().catch(err => console.warn("Zähler nicht erreichbar:", err));
  return player;
};
