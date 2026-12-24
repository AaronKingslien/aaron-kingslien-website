// Charts for one leaderboard or several. Each draws into a <figure class="chart"> and redraws on resize.
import { esc, fmt, gap, ord, $, $$ } from "./common.js";
import { clamp } from "./bmx.js";

export const COLORS = ["#d9474c", "#2f6fc4", "#b07800", "#8a5bb0", "#00876f"];
const nice = (span, n) => { const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m > 5 ? 10 : m > 2 ? 5 : m > 1 ? 2 : 1) * p; };
const range = (a, b, step) => { const out = []; for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; };
const sec = ms => { const s = ms / 1000; return s < 60 ? String(+s.toFixed(1)) : `${Math.floor(s / 60)}:${(s % 60).toFixed(s % 1 ? 1 : 0).padStart(s % 1 ? 4 : 2, "0")}`; };

function mount(fig, draw) {
  let w = 0;
  fig._stop?.();
  const ro = new ResizeObserver(() => { if (fig.clientWidth && fig.clientWidth !== w) { w = fig.clientWidth; draw(w); } });
  ro.observe(fig);
  fig._stop = () => ro.disconnect();
}
// Shows the tip for the nearest point. find(x, y) returns {x, y, html} in chart pixels or nothing.
function hover(fig, w, find) {
  const svg = $("svg", fig), tip = document.createElement("div"), ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  tip.className = "tip"; tip.hidden = true; fig.append(tip);
  ring.setAttribute("r", 7); ring.setAttribute("fill", "none"); ring.setAttribute("stroke", "#12343b"); ring.setAttribute("stroke-width", 2.5); ring.style.display = "none"; svg.append(ring);
  const off = () => { tip.hidden = true; ring.style.display = "none"; };
  svg.onpointermove = svg.onpointerdown = e => {
    const r = svg.getBoundingClientRect(), p = find(e.clientX - r.left, e.clientY - r.top);
    if (!p) return off();
    tip.innerHTML = p.html; tip.hidden = false;
    ring.style.display = p.bare ? "none" : ""; ring.setAttribute("cx", p.x); ring.setAttribute("cy", p.y);
    tip.style.left = clamp(p.x - tip.offsetWidth / 2, 0, w - tip.offsetWidth) + "px";
    tip.style.top = (p.y - tip.offsetHeight - 14 < -30 ? p.y + 16 : p.y - tip.offsetHeight - 14) + "px";
  };
  svg.onpointerleave = off;
}
const axes = (w, h, L, R, T, B, X, Y, xs, ys, xl, yl, xf = String, yf = String) =>
  ys.map(v => `<path class="grid" d="M${L} ${Y(v)}H${w - R}"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${yf(v)}</text>`).join("") +
  xs.map(v => `<text x="${X(v)}" y="${h - B + 21}" text-anchor="middle">${xf(v)}</text>`).join("") +
  `<text x="${(L + w - R) / 2}" y="${h - 4}" text-anchor="middle">${esc(xl)}</text><text x="${L}" y="15" text-anchor="start">${esc(yl)}</text>`;

// Time at every place: seconds behind 1st, or with times set, the times themselves for one or more series.
// The newest five series get their own color; older ones share a gray and are told apart by label and tip.
export function byPlace(fig, series, times = false) {
  const color = k => COLORS[series.length - 1 - k] || "#7d9a98";
  mount(fig, w => {
    const one = !times, h = 400, L = 52, R = one ? 14 : 84, T = 32, B = 50, n = Math.max(...series.map(s => s.rows.length));
    const val = (s, i) => s.rows[i][3] - (one ? s.rows[0][3] : 0);
    const lo = one ? 0 : Math.min(...series.map(s => s.rows[0][3])), hi = Math.max(...series.map(s => val(s, s.rows.length - 1)));
    const X = p => L + (p - 1) / (n - 1) * (w - L - R), Y = v => T + (v - lo) / (hi - lo || 1) * (h - T - B); // fast at the top
    const ys = range(lo, hi, nice((hi - lo) / 1000, 5) * 1000), xs = w < 460 ? [1, 25, 50, 75, 100] : [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const ends = series.map((s, k) => ({ k, y: Y(val(s, s.rows.length - 1)) })).sort((a, b) => a.y - b.y);
    for (let i = ends.length - 2; i >= 0; i--) ends[i].y = Math.min(ends[i].y, ends[i + 1].y - 18);
    fig.innerHTML = `<svg height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${one ? "Seconds behind 1st at each place" : "Time at each place"}">${axes(w, h, L, R, T, B, X, Y, xs, ys, "Place", one ? "Seconds behind 1st" : "Time (faster is higher)", String, sec)}
${series.map((s, k) => `<path d="M${s.rows.map((_, i) => `${X(i + 1).toFixed(1)} ${Y(val(s, i)).toFixed(1)}`).join("L")}" fill="none" stroke="${color(k)}" stroke-width="3" stroke-linejoin="round"/>`).join("")}
${one ? "" : ends.map(e => `<text x="${w - R + 8}" y="${e.y + 5}">${esc(series[e.k].name)}</text>`).join("")}</svg>${one ? "" : `<div class="legend">${series.map((s, k) => `<span><i style="background:${color(k)}"></i>${esc(s.name)}</span>`).join("")}</div>`}`;
    hover(fig, w, (x, y) => {
      const i = clamp(Math.round((x - L) / (w - L - R) * (n - 1)), 0, n - 1);
      const s = series.filter(q => q.rows[i]).sort((a, b) => Math.abs(Y(val(a, i)) - y) - Math.abs(Y(val(b, i)) - y))[0], r = s.rows[i];
      return { x: X(i + 1), y: Y(val(s, i)), html: `${one ? "" : `${esc(s.name)}<br>`}<b>${ord(i + 1)} ${esc(r[0])}</b><br>${fmt(r[3])}${i ? ` (${gap(r[3] - s.rows[0][3])})` : ""}` };
    });
  });
}

// How many players finished in each slice of time.
export function spread(fig, rows) {
  mount(fig, w => {
    const h = 400, L = 40, R = 10, T = 32, B = 50, lo = rows[0][3], hi = rows.at(-1)[3], step = Math.max(50, nice((hi - lo) / 1000, w < 460 ? 12 : 20) * 1000);
    const a = Math.floor(lo / step) * step, n = Math.floor((hi - a) / step) + 1, bins = Array(n).fill(0);
    rows.forEach(r => bins[Math.floor((r[3] - a) / step)]++);
    const top = Math.max(...bins), X = v => L + (v - a) / (n * step) * (w - L - R), Y = v => h - B - v / top * (h - T - B), bw = (w - L - R) / n;
    const xs = range(a, a + n * step, nice(n * step / 1000, w < 460 ? 4 : 7) * 1000), ys = range(0, top, Math.max(1, nice(top, 5)));
    fig.innerHTML = `<svg height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Number of players by time">${axes(w, h, L, R, T, B, X, Y, xs, ys, "Time", "Players", sec)}
${bins.map((c, i) => c ? `<path d="M${X(a + i * step) + 1} ${h - B}V${Y(c) + Math.min(4, h - B - Y(c))}q0 -4 4 -4h${Math.max(0, bw - 10)}q4 0 4 4V${h - B}z" fill="#1f6f78"/>` : "").join("")}</svg>`;
    hover(fig, w, x => { const i = Math.floor((x - L) / bw); return bins[i] ? { bare: true, x: X(a + (i + .5) * step), y: Y(bins[i]), html: `<b>${bins[i]} ${bins[i] === 1 ? "player" : "players"}</b><br>${fmt(a + i * step)} to ${fmt(a + (i + 1) * step - 1)}` } : null; });
  });
}

// Each player's time on both tracks of a jam.
export function twoTracks(fig, one, two, overall) {
  const other = new Map(two.rows.map(r => [r[1], r[3]])), place = new Map(overall.map((r, i) => [r[1], i + 1]));
  const pts = one.rows.filter(r => r[1] && other.has(r[1])).map(r => [r[0], r[3], other.get(r[1]), place.get(r[1])]);
  mount(fig, w => {
    const h = 430, L = 56, R = 14, T = 32, B = 50, ex = k => { const v = pts.map(p => p[k]), a = Math.min(...v), b = Math.max(...v), m = (b - a) * .04 || 100; return [a - m, b + m]; };
    const [x0, x1] = ex(1), [y0, y1] = ex(2), X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => h - B - (v - y0) / (y1 - y0) * (h - T - B);
    fig.innerHTML = `<svg height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Time on ${esc(one.label)} against time on ${esc(two.label)}">${axes(w, h, L, R, T, B, X, Y, range(x0, x1, nice((x1 - x0) / 1000, w < 460 ? 4 : 7) * 1000), range(y0, y1, nice((y1 - y0) / 1000, 5) * 1000), `Time on ${one.label}`, `Time on ${two.label}`, sec, sec)}
${pts.map(p => `<circle cx="${X(p[1])}" cy="${Y(p[2])}" r="${p[3] <= 3 ? 7 : 5}" fill="${p[3] <= 3 ? "#d9474c" : "#1f6f78"}" fill-opacity="${p[3] <= 3 ? 1 : .75}" stroke="#dff3ea" stroke-width="1.5"/>`).join("")}</svg><div class="legend"><span><i style="background:#d9474c"></i>Overall top 3</span><span><i style="background:#1f6f78"></i>Everyone else in both top 100s</span></div>`;
    hover(fig, w, (x, y) => { let b, d = 900; for (const p of pts) { const q = (X(p[1]) - x) ** 2 + (Y(p[2]) - y) ** 2; if (q < d) { d = q; b = p; } } return b && { x: X(b[1]), y: Y(b[2]), html: `<b>${esc(b[0])}</b>${b[3] ? `, ${ord(b[3])} overall` : ""}<br>${esc(one.label)} ${fmt(b[1])}<br>${esc(two.label)} ${fmt(b[2])}` }; });
  });
  return pts.length;
}

// A player's finishes over the whole history. hist rows: [jam, overall, track 1, track 2, ms].
export function finishes(fig, hist, last, open) {
  const pts = hist.filter(h => h[1]);
  mount(fig, w => {
    const h = 340, L = 44, R = 14, T = 32, B = 50, X = n => L + (n - 1) / (last - 1) * (w - L - R), Y = p => T + Math.log(p) / Math.log(100) * (h - T - B);
    const col = p => p === 1 ? "#d9474c" : "#1f6f78";
    fig.innerHTML = `<svg height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Overall place in each jam" style="cursor:pointer">${axes(w, h, L, R, T, B, X, Y, [1, ...range(100, last, 100)], [1, 3, 10, 30, 100], "Jam", "Overall place", String, ord)}
${pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${p[1] === 1 ? 7 : 5}" fill="${col(p[1])}" stroke="#dff3ea" stroke-width="1.5"/>`).join("")}</svg>`;
    let near;
    hover(fig, w, (x, y) => { let d = 1200; near = null; for (const p of pts) { const q = (X(p[0]) - x) ** 2 + (Y(p[1]) - y) ** 2; if (q < d) { d = q; near = p; } } return near && { x: X(near[0]), y: Y(near[1]), html: `<b>Jam ${near[0]}</b><br>${ord(near[1])} overall, ${fmt(near[4])}` }; });
    $("svg", fig).addEventListener("click", () => near && open(near[0]));
  });
}
