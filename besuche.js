// Besucherzähler: zählt jeden Besuch einmal, Neuladen im selben Tab zählt nicht mit
export default ({ $, make, say, tr, num, calm }) => {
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
};
