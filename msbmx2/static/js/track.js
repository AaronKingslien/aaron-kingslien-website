// One jam track through every jam it appeared in.
import { $, pageData, url, tabs, info, esc, fmt, gap, flag, player } from "./common.js";
import { byPlace } from "./charts.js";
import { timeBoard } from "./table.js";

const { runs } = pageData(), root = $("#board"), full = runs.filter(r => r.rows.length), laps = [...new Set(full.map(r => r.laps))];
root.className += " sheet";
const table = `<table class="board"><thead><tr><th>Jam</th><th>Closed</th><th>Winner</th><th class="num">Time</th><th class="num gap">Change</th><th class="cc">Country</th></tr></thead><tbody>${runs.map((r, i) => {
  const w = r.rows[0], before = runs.slice(0, i).reverse().find(q => q.rows.length), same = before && before.laps === r.laps, diff = w && same ? w[3] - before.rows[0][3] : null;
  return `<tr><td><a href="${url(`jam/${r.jam}/`)}">${r.jam}</a></td><td class="when">${r.date.replace(/^(\w{3})\w*/, "$1")}</td><td class="name">${w ? player(w) : "Not available"}</td><td class="num">${w ? fmt(w[3]) : ""}</td><td class="num gap">${diff === null ? w && before ? `${r.laps} ${r.laps === 1 ? "lap" : "laps"}` : "" : diff > 0 ? gap(diff) : diff ? "\u2212" + gap(-diff).slice(1) : "Same"}</td><td class="cc">${w ? flag(w[2]) : ""}</td></tr>`; }).join("")}</tbody></table>`;
root.innerHTML = `<div class="two"><section><h2>Every appearance</h2>${table}${laps.length > 1 ? `<p class="note">This track was raced with different numbers of laps. Times are compared only where the laps match.</p>` : ""}</section>
<section id="compare"><h2>Times at every place ${info("About this chart", "Each line is one jam's top 100, from 1st place on the left to 100th on the right. A higher line means faster times.")}</h2><div class="picker" ${laps.length > 1 ? "" : "hidden"}><label for="laps">Show</label><select id="laps">${laps.map(l => `<option value="${l}">${l} ${l === 1 ? "lap" : "laps"}</option>`).join("")}</select></div><figure class="chart" id="chart"></figure></section></div>
<section class="block"><h2>Leaderboards</h2><div id="tabs" style="margin:14px 0"></div><div id="list" style="max-width:860px"></div></section>`;
const count = l => full.filter(r => r.laps === l).length;
if (laps.length > 1) $("#laps").value = laps.reduce((a, b) => count(b) > count(a) ? b : a);
const draw = () => {
  const chart = $("#chart"), set = full.filter(r => r.laps === (laps.length > 1 ? +$("#laps").value : laps[0]));
  chart._stop?.(); chart.innerHTML = "";
  byPlace(chart, set.map(r => ({ name: `Jam ${r.jam}`, rows: r.rows })), true);
};
if (full.length) { $("#laps").onchange = draw; draw(); } else $("#compare").hidden = true;
tabs($("#tabs"), runs.map(r => `Jam ${r.jam}`), runs.length - 1, i => timeBoard($("#list"), runs[i].rows), "Jam");
