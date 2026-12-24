import { Rider, Track, HOME_LINE, KIT_CODES, REDUCED, clamp, whileVisible, wave } from "./bmx.js";

const home = document.getElementById("home"), land = document.getElementById("land"), stops = [...home.querySelectorAll(".stop")];
const track = new Track(HOME_LINE), SIZE = 1.5, LIFT = 1.3;
const POSTS = [.2, .5, .8];
let W, H, M, view, base, wide, layer;
const X = u => (u - view) * M, Y = h => base - h * LIFT * M;

function scenery() {
  W = home.clientWidth; H = home.clientHeight; wide = W > 800;
  M = wide ? Math.max(27, W / track.length) : 25;      // on phones only part of the track fits
  view = wide ? 0 : 23;
  const copyEnd = home.querySelector(".home-copy").getBoundingClientRect().bottom - home.getBoundingClientRect().top;
  base = wide ? H * .84 : Math.min(stops[0].offsetTop - 34, H * .62);
  const hills = wide ? H : base / .84, y = f => wide ? H * f : Math.max(copyEnd + 20, 0) + (base - copyEnd) * clamp((f - .38) / .5);
  const trees = Array.from({ length: wide ? 30 : 13 }, (_, i) => { const x = (i / (wide ? 30 : 13) + .012) * W, h = (wide ? 40 : 26) + (i * 37) % (wide ? 46 : 26), b = y(.66) + 12 * Math.sin(i); return `<path d="M${x - h * .36} ${b}L${x} ${b - h * 1.5}L${x + h * .36} ${b}Z"/>`; }).join("");
  const dirt = track.outline(view - 1, view + W / M + 1, X, Y, H + 80);
  land.setAttribute("viewBox", `0 0 ${W} ${H}`);
  land.innerHTML = `<circle cx="${W * .83}" cy="${wide ? H * .2 : copyEnd + 62}" r="${Math.min(W, H) * .11}" fill="#f3b62f"/>
<path d="${wave(W, H, y(.42), hills * .045, 6, 1)}" fill="#7cc4b3"/><path d="${wave(W, H, y(.5), hills * .04, 8, 2.6)}" fill="#4a9c98"/>
<g fill="#1f6f78">${trees}</g><path d="${wave(W, H, y(.63), hills * .02, 7, .4)}" fill="#1f6f78"/>
<path d="${dirt}" fill="#f3b62f"/><path d="${dirt}" fill="#d98d1d" transform="translate(0 ${wide ? 30 : 22})"/><path d="${dirt}" fill="#12343b" transform="translate(0 ${wide ? 64 : 44})"/>${wide ? POSTS.map(f => `<rect x="${f * W - 5}" y="${Y(track.ground(view + f * W / M)) - 140}" width="10" height="150" fill="#12343b"/>`).join("") : ""}<g id="pack"></g>`;
  layer = land.querySelector("#pack");
  stops.forEach((s, i) => { if (!wide) return s.removeAttribute("style"); const x = POSTS[i] * W; s.style.left = x + "px"; s.style.top = Y(track.ground(view + x / M)) - 132 + "px"; });
}

// The pack: riders at slightly different speeds, so they catch and pass each other.
const pack = [];
const fresh = (r, first) => { const span = W / M; r.line = track.line(); r.v = 5.2 + Math.random() * 1.9; r.u = first ? view - 2 + Math.random() * (span + 2) : view - 3 - Math.random() * 7; r.cc = KIT_CODES[Math.floor(Math.random() * KIT_CODES.length)]; };
function riders() {
  pack.length = 0;
  const n = wide ? 8 : 4;
  for (let lane = 0; lane < n; lane++) { const r = { lane: lane / (n - 1) }; fresh(r, true); if (REDUCED) r.u = view + (lane + .5) * W / M / n; r.body = new Rider(layer, r.cc); pack.push(r); }
}
function draw(dt) {
  for (const r of pack) {
    r.u += r.v * dt;
    if (r.u > view + W / M + 2) { fresh(r); r.body.dress(r.cc); }
    const s = track.state(r.u, r.line, SIZE, LIFT);
    r.body.draw({ ...s, x: X(r.u), y: base - s.height * M + 3 + r.lane * (wide ? 17 : 11), scale: M * SIZE / 51 * (.94 + r.lane * .12) });
  }
}
let paused = REDUCED;
const button = document.getElementById("pause");
const label = () => button.textContent = paused ? "Start riders" : "Pause riders";
button.addEventListener("click", () => { paused = !paused; label(); });
const start = () => { scenery(); riders(); draw(0); };
label(); start(); document.fonts.ready.then(start);
whileVisible(home, (_, dt) => paused || draw(dt));
let last = innerWidth;
addEventListener("resize", () => { if (innerWidth !== last || wide) { last = innerWidth; start(); } });
