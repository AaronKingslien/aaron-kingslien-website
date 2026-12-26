// One player's profile.
import { $, pageData, url, info, esc, fmt, ord, trophy } from "./common.js";
import { finishes } from "./charts.js";

const d = pageData(), root = $("#player"), hash = { jw: "jam-wins", jp: "jam-points", js: "jam-win-streaks", cw: "career-wins", cp: "career-points" };
const place = r => r ? (r[0] <= 3 ? trophy(r[0]) : "") + ord(r[0]) : "N/A";
const many = (n, one) => `${n} ${n === 1 ? one : one + "s"}`;
const overall = d.history.filter(h => h[1]);
root.innerHTML = `<div class="ranks">${d.ranks.map(([label, key, r]) => `<a class="${key}" href="${url(`hall-of-fame/#${hash[key]}`)}"><span>${label}</span><b>${place(r)}</b><span>${!r ? "Not ranked" : key === "js" ? `${r[1]} in a row, jams ${d.streak[0]} to ${d.streak[1]}` : many(r[1], key.endsWith("w") ? "win" : "point")}</span></a>`).join("")}</div>
<section class="block"><h2>Best jam performances ${info("How the best three are chosen", "Ordered by overall finish. Wins are then ordered by the largest margin over 2nd place, and other finishes by the smallest gap to 1st.")}</h2>${d.best.length ? `<ol class="best">${d.best.map(([p, jam, ms, g]) => `<li><a href="${url(`jam/${jam}/`)}">${p <= 3 ? trophy(p) : `<span class="d">${ord(p)}</span>`}<span><b class="d">Jam ${jam}</b><br>${ord(p)} in ${fmt(ms)}<br>${(g / 1000).toFixed(3)} s ${p === 1 ? "ahead of 2nd" : "behind 1st"}</span></a></li>`).join("")}</ol>` : `<p class="note">N/A. No overall top 100 in a jam yet.</p>`}</section>
${overall.length ? `<section class="block"><h2>Jam history</h2><p class="note">${many(overall.length, "overall top 100 finish").replace("finishs", "finishes")}. Choose a dot to open that jam, or <a href="${url("jam/")}?player=${location.pathname.split("/").filter(Boolean).pop()}&name=${encodeURIComponent($("h1").textContent)}">see them in the jam grid</a>.</p><figure class="chart" id="chart"></figure></section>` : ""}
<section class="block"><h2>Career</h2>${d.career.length ? `<p class="note">In the top 100 on ${many(d.career.length, "career leaderboard")}.</p><div class="two"><div><table class="board"><thead><tr><th>Rank</th><th>Track</th><th class="num">Time</th><th class="num">Region</th></tr></thead><tbody id="career"></tbody></table><button type="button" class="btn quiet" id="all" style="margin-top:12px" hidden>Show all ${d.career.length}</button></div>
<div><table class="board"><thead><tr><th>Region</th><th class="num">Wins rank</th><th class="num">Points rank</th></tr></thead><tbody>${d.regional.map(([r, w, p]) => `<tr><td style="width:auto"><a href="${url(`career/${r.toLowerCase()}/`)}">${r}</a></td><td class="num">${w ? `${ord(w[0])} (${w[1]})` : "N/A"}</td><td class="num">${p ? `${ord(p[0])} (${p[1]})` : "N/A"}</td></tr>`).join("")}</tbody></table></div></div>` : `<p class="note">N/A. Not in the top 100 of any career leaderboard right now.</p>`}</section>`;
if (overall.length) finishes($("#chart"), d.history, await fetch(url("data/latest.json")).then(r => r.json()).then(j => j.jam).catch(() => overall.at(-1)[0]), jam => location.href = url(`jam/${jam}/`));
if (d.career.length) {
  const rows = [...d.career].sort((a, b) => a[3] - b[3]).map(([region, name, slug, p, ms]) => `<tr><td>${p <= 3 ? trophy(p) : ord(p)}</td><td class="name"><a href="${url(`career/${slug}/`)}">${esc(name)}</a></td><td class="num">${fmt(ms)}</td><td class="num">${region}</td></tr>`);
  $("#career").innerHTML = rows.slice(0, 8).join("");
  if (rows.length > 8) { $("#all").hidden = false; $("#all").onclick = e => { $("#career").innerHTML = rows.join(""); e.target.remove(); }; }
}
