// One jam or one career track.
import { $, pageData, url, tabs, info, esc } from "./common.js";
import { byPlace, spread, twoTracks } from "./charts.js";
import { timeBoard } from "./table.js";

const d = pageData(), root = $("#board"), jam = d.kind === "jam";
root.className += " sheet";
root.innerHTML = `${d.tabs.length > 1 ? `<div id="tabs"></div>` : ""}<div class="facts" id="facts"></div><div class="two"><div id="list"></div>
<div class="stick"><div class="picker"><label for="view">Chart</label><select id="view"></select><span id="help"></span></div><figure class="chart" id="chart"></figure></div></div>`;
const VIEWS = {
  place: ["Seconds behind 1st", "Shows how quickly times fall away from 1st place. A flat line means a close field."],
  spread: ["How times are spread", "Counts how many of the top 100 finished in each slice of time."],
  both: ["Track 1 against track 2", "Each dot is a player in the top 100 of both tracks. Closer to the bottom left is faster on both."],
};
let tab, view = "place";
const select = $("#view"), chart = $("#chart");
function draw() {
  const rows = tab.rows;
  chart._stop?.(); chart.innerHTML = "";
  $("#help").innerHTML = info("About this chart", VIEWS[view][1]);
  if (view === "place") byPlace(chart, [{ name: tab.label, rows }]);
  else if (view === "spread") spread(chart, rows);
  else twoTracks(chart, d.tabs[0], d.tabs[1], rows);
}
function open(i) {
  tab = d.tabs[i];
  const facts = [];
  if (tab.laps) facts.push(`${tab.laps} ${tab.laps === 1 ? "lap" : "laps"}`);
  if (tab.place && jam) facts.push(`${tab.place} track`);
  if (tab.designer) facts.push(`Designed by ${esc(tab.designer)}`);
  const links = [];
  if (tab.track) links.push(`<a class="btn" href="${url(`track/${tab.track}/`)}">${tab.runs > 1 ? `Compare all ${tab.runs} times ${esc(tab.label)} was raced` : `${esc(tab.label)} track page`}</a>`);
  links.push(`<a class="btn quiet" href="${url(`hall-of-fame/#${d.fame}`)}">${jam ? "Jam" : "Career"} Hall of Fame</a>`);
  $("#facts").innerHTML = (tab.overall ? `<span>Both track times added together ${info("About overall results", "The overall time is shown as the game gives it. In a few jams it is not the exact sum of the two track times.")}</span>` : `<span>${facts.join(", ")}</span>`) + links.join("");
  timeBoard($("#list"), tab.rows);
  const has = tab.rows.length, both = tab.overall && d.tabs[0].rows.length && d.tabs[1].rows.length;
  const keys = Object.keys(VIEWS).filter(k => k !== "both" || both);
  if (!keys.includes(view)) view = "place";
  select.innerHTML = keys.map(k => `<option value="${k}"${k === view ? " selected" : ""}>${VIEWS[k][0]}</option>`).join("");
  $(".stick").hidden = !has;
  if (has) draw(); else chart._stop?.();
}
select.onchange = () => { view = select.value; draw(); };
if (d.tabs.length > 1) tabs($("#tabs"), d.tabs.map(t => t.label), d.start, open, "Leaderboard");
else open(0);
