// Gemeinsames für die Hauptseite und die Games-Seite: kleine Helfer, Sprache, Musik und Töne
export const $ = id => document.getElementById(id);
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const make = (tag, text, parent, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent?.append(e); return e; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));

// ---------- Sprache ----------
// Deutsch, wenn der Browser deutsch ist, sonst Englisch. Der Knopf oben schaltet um und merkt sich die Wahl.
export let lang = (navigator.languages?.[0] ?? navigator.language ?? "de").toLowerCase().startsWith("de") ? "de" : "en"; try { lang = localStorage.getItem("sprache") || lang; } catch {}
export const tr = globalThis.tr = s => lang === "en" ? CONFIG.englisch[s] ?? s : s;
export const spoken = [], say = (el, text, prop = "textContent") => { const set = () => { el[prop] = typeof text === "function" ? text() : tr(text); }; spoken.push(set); set(); return el; };
export const num = n => Math.round(n).toLocaleString(lang === "de" ? "de-DE" : "en-US");
document.querySelectorAll("[data-t]").forEach(e => say(e, e.textContent)); document.querySelectorAll("[data-l]").forEach(e => say(e, e.dataset.l, "ariaLabel"));
say($("lang").lastChild, () => lang === "de" ? "English" : "Deutsch"); say($("lang"), () => lang === "de" ? "Switch to English" : "Auf Deutsch umschalten", "ariaLabel"); say(document.documentElement, () => lang, "lang"); say($("lang"), () => lang === "de" ? "en" : "de", "lang");
$("lang").onclick = () => {
  const swap = () => { lang = lang === "de" ? "en" : "de"; spoken.forEach(f => f()); try { localStorage.setItem("sprache", lang); } catch {} };
  !calm && document.startViewTransition ? document.startViewTransition(swap) : swap();
};

// ---------- Musik ----------
// CONFIG.musik ist eine Liste von Audiodateien. Sie laufen nacheinander und dann wieder von vorn.
export const musicBox = $("music"), slider = $("volume");
let on = false, volume = 40, audio, ac, gain, kept = null;
// Beim Wechsel zwischen Hauptseite und Games-Seite läuft das Lied an derselben Stelle weiter
try { kept = JSON.parse(sessionStorage.getItem("musik")); } catch {}
let track = kept?.track < CONFIG.musik.length ? kept.track : 0;
export const wasPlaying = !!kept?.on;
addEventListener("pagehide", () => { try { sessionStorage.setItem("musik", JSON.stringify({ on, track, time: audio?.currentTime ?? kept?.time ?? 0 })); } catch {} });
try { const v = localStorage.getItem("lautstaerke"); if (v !== null) volume = clamp(+v || 0, 0, 100); } catch {}
function setVolume(v) {
  volume = v; slider.value = v; slider.style.setProperty("--v", v + "%");
  try { localStorage.setItem("lautstaerke", v); } catch {}
  if (audio) audio.volume = v / 100; if (gain) gain.gain.value = v / 100;
}
const name = () => { $("sound").ariaLabel = $("sound").title = tr(on ? "Musik ausschalten" : "Musik einschalten"); }; spoken.push(name); name();
export function music(want) {
  on = want; musicBox.classList.toggle("on", on); $("sound").ariaPressed = String(on); name();
  if (!audio) {
    audio = Object.assign(new Audio(CONFIG.musik[track]), { volume: volume / 100 }); if (kept?.time) audio.currentTime = kept.time;
    audio.onended = () => { track = (track + 1) % CONFIG.musik.length; audio.src = CONFIG.musik[track]; audio.play().catch(() => music(false)); };
  }
  return on ? audio.play().catch(() => { if (on) music(false); }) : audio.pause();
}
export const playing = () => on;
setVolume(volume); slider.oninput = () => setVolume(+slider.value); $("sound").onclick = () => music(!on);

// ---------- Kurze Effekte ----------
export function tone(freq, to, len, vol, type) { try { if (!ac) { ac = new AudioContext(); gain = ac.createGain(); gain.gain.value = volume / 100; gain.connect(ac.destination); } const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(gain); o.start(t); o.stop(t + len + .05); } catch {} }
// Rauschen durch einen wandernden Filter: Wurf, Einschlag, Explosion
let hiss;
export function noise(freq, to, len, vol, q = 1) { if (!ac) tone(60, 50, .02, .001, "sine"); try { if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hiss; s.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(gain); s.start(t); s.stop(t + len); } catch {} }
export function click() { if (ac) tone(900 + Math.random() * 500, 180, .05, .3, "square"); }
export function thump() { setTimeout(() => { tone(150, 38, .5, 1, "sine"); tone(1200, 300, .07, .25, "square"); }, 190); tone(60, 50, .05, .01, "sine"); }
