// Holt die Anime-Liste über die offizielle Schnittstelle von MyAnimeList und schreibt sie nach anime.json.
// Läuft in .github/workflows/anime.yml, der Zugang liegt im Secret MAL_CLIENT_ID.
import { readFileSync, writeFileSync } from "node:fs";
const user = process.env.MAL_USER, id = process.env.MAL_CLIENT_ID, base = process.env.MAL_API ?? "https://api.myanimelist.net/v2", file = process.env.OUT ?? "anime.json";
if (!id) { console.log("::notice::MAL_CLIENT_ID fehlt noch, es wird nichts abgeglichen."); process.exit(0); }
const STATUS = { watching: "schaue", completed: "fertig", on_hold: "pause", dropped: "abgebrochen", plan_to_watch: "geplant" }, list = [];
let url = `${base}/users/${encodeURIComponent(user)}/animelist?fields=list_status,alternative_titles&limit=1000`;
for (let n = 0; url && n < 10; n++) {
  const r = await fetch(url, { headers: { "X-MAL-CLIENT-ID": id } });
  if (!r.ok) { console.error(`::error::MyAnimeList antwortet mit ${r.status}. ${r.status === 401 || r.status === 403 ? "Stimmt die Client ID, und ist die Liste öffentlich?" : ""}`); process.exit(1); }
  const d = await r.json(); if (!Array.isArray(d.data)) { console.error("::error::Unerwartete Antwort von MyAnimeList."); process.exit(1); }
  for (const { node, list_status: s } of d.data) { const status = STATUS[s?.status]; if (node?.id && status) list.push({ id: node.id, name: node.alternative_titles?.en || node.title, status, folge: s.num_episodes_watched || 0, wertung: s.score || 0 }); }
  url = d.paging?.next?.startsWith(base) ? d.paging.next : null;
}
// Eine plötzlich leere Liste ist eher ein Fehler, dann bleibt die alte stehen
if (!list.length) { console.error("::error::Die Liste ist leer, anime.json bleibt unverändert."); process.exit(1); }
const text = "[\n" + list.sort((a, b) => a.id - b.id).map(a => "  " + JSON.stringify(a)).join(",\n") + "\n]\n"; let old = ""; try { old = readFileSync(file, "utf8"); } catch {}
if (text === old) console.log("Keine Änderungen."); else { writeFileSync(file, text); console.log(`${list.length} Anime geschrieben.`); }
