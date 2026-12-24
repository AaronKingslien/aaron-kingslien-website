// The grid of every jam, filtered by player or track.
import { $, $$, combo, url } from "./common.js";
const cards = $$(".jam"), found = $("#found"), clear = $("#clear");
let byPlayer;
const show = (keep, text) => {
  let n = 0;
  cards.forEach(c => { const y = !keep || keep(c); c.hidden = !y; n += y; });
  $$(".year").forEach(y => { y.hidden = !$(".jam:not([hidden])", y); $(`.years a[href="#${y.id}"]`).hidden = y.hidden; });
  found.textContent = text ? `${n} ${n === 1 ? "jam" : "jams"} ${text}` : `${n} jams`;
  clear.hidden = !keep;
};
async function filter(m, push = true) {
  if (m.type === "track") show(c => c.dataset.t.split(" ").includes(m.slug), `with ${m.name}`);
  else {
    try { byPlayer ||= await fetch(url("data/player-jams.json")).then(r => r.json()); } catch { found.textContent = "The player list could not be loaded. Check your connection and try again."; return; }
    const set = new Set(byPlayer[m.slug] || []);
    show(c => set.has(+c.dataset.n), `with a top 100 time by ${m.name}`);
  }
  input.value = m.name;
  if (push) history.replaceState(null, "", `?${m.type}=${encodeURIComponent(m.slug)}&name=${encodeURIComponent(m.name)}`);
}
const input = combo($("#jam-filter"), m => filter(m));
clear.onclick = () => { show(); input.value = ""; history.replaceState(null, "", location.pathname); };
const q = new URLSearchParams(location.search), type = q.has("player") ? "player" : q.has("track") ? "track" : "";
if (type) filter({ type, slug: q.get(type), name: q.get("name") || q.get(type) }, false);
