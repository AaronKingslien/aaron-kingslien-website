// One jam or one career track.
import { $, $$, pageData, url, tabs, info, esc } from "./common.js";
import { byPlace, spread, twoTracks } from "./charts.js";
import { timeBoard } from "./table.js";

const d = pageData(), root = $("#board"), jam = d.kind === "jam";
root.className += " sheet";
root.innerHTML = `${d.tabs.length > 1 ? `<div id="tabs"></div>` : ""}<div class="facts" id="facts"></div><div class="two"><div id="list"></div>
<div class="stick"><div class="views"><div class="graph"><div class="picker"><label for="view">Chart</label><select id="view"></select><span id="help"></span></div><figure class="chart" id="chart"></figure></div><div class="video" id="video" hidden></div></div><button class="btn" id="switch" type="button" hidden></button></div></div>`;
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
// Graph and video share one space, so the button below them never moves.
// The player is only added after a click, so nothing is loaded from YouTube before that.
const two = $(".two"), video = $("#video"), swap = $("#switch");
let playing = false;
function show(on) {
  const v = tab.video;
  playing = !!(on && v);
  two.classList.toggle("playing", playing);
  swap.hidden = video.hidden = !v;
  swap.textContent = playing ? "Switch to Graph" : "Switch to Video";
  $$(".play-tab").forEach(b => b.setAttribute("aria-expanded", playing && d.tabs[b.dataset.i] === tab));
  if (!v) return void (video.innerHTML = "");
  const link = `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ""}`;
  video.innerHTML = `<div class="screen">${playing ? `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0&start=${v.start}${v.end ? `&end=${v.end}` : ""}" title="Winners' video: ${esc(tab.label)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` : ""}</div>
<p><a href="${link}" target="_blank" rel="noopener">${v.by ? `${esc(v.by)} on YouTube` : "Watch on YouTube"}</a></p>`;
}
swap.onclick = () => show(!playing);
function open(i) {
  tab = d.tabs[i];
  two.classList.remove("lead");
  show(false);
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
if (d.tabs.length > 1) {
  const bar = $("#tabs"), set = tabs(bar, d.tabs.map(t => t.label), d.start, open, "Leaderboard");
  if (d.tabs.some(t => t.video)) {
    // A play button above each track with a video. It sits outside the tab list, so arrow keys still move between tabs.
    bar.insertAdjacentHTML("afterend", d.tabs.map((t, i) => t.video ? `<button class="play-tab" type="button" data-i="${i}" aria-expanded="false" aria-controls="video" aria-label="Play the ${esc(t.label)} video" title="Play the ${esc(t.label)} video"><span class="play-icon"></span></button>` : "").join(""));
    bar.parentNode.classList.add("has-video");
    const place = () => $$(".play-tab").forEach(b => { const t = $(`[role=tab][data-i="${b.dataset.i}"]`, bar); b.style.left = `${t.offsetLeft + t.offsetWidth / 2}px`; b.style.top = `${t.offsetTop}px`; });
    new ResizeObserver(place).observe(bar); document.fonts?.ready.then(place); place();
    bar.addEventListener("click", place); bar.addEventListener("keydown", place);
    $$(".play-tab").forEach(b => b.onclick = () => {
      const i = +b.dataset.i, on = b.getAttribute("aria-expanded") === "true";
      if (on) return show(false);
      set(i); place(); show(true);
      two.classList.add("lead");  // on a phone, brings the panel up from below the list
      video.scrollIntoView({ block: matchMedia("(max-width:800px)").matches ? "center" : "nearest" });
    });
  }
} else open(0);
