// Scroll to ride through the eight regions. Riders cross a region while the camera waits, then the camera
// follows them over the next stretch of dirt while one backdrop sinks and the next one rises.
import { $, $$, esc, url, pageData, fmt } from "./common.js";
import { Rider, Track, HOME_LINE, REDUCED, clamp, ease, ramp, whileVisible } from "./bmx.js";
import { SCENES } from "./scenes.js";

const regions = pageData(), N = regions.length, ride = $("#ride"), stage = $("#stage"), art = $("#art"), rail = $("#rail");
const track = new Track(HOME_LINE), SIZE = 1.5, LIFT = 1.3, GAP = 1.2, UNITS = 2 * N - 1;
const slug = r => r.name.toLowerCase(), short = (r, [name, , type]) => type === "boss" ? name : name.replace(/^Track /, "").replace(/ Tutorial$/, "");
$("#regions").innerHTML = regions.map(r => { const tracks = r.tracks.filter(t => t[2] === "track").length;
  return `<section class="region" aria-label="${r.name}" style="--on:${SCENES[slug(r)].on || "var(--deep)"}"><div class="title"><h2>${r.name}</h2><a class="btn" href="${url(`career/${slug(r)}/`)}">${r.name} wins and points</a></div>
<div class="flags${tracks ? "" : " few"}">${r.tracks.map(t => `<a class="post${t[2] === "boss" ? " boss" : ""}" href="${url(`career/${t[1]}/`)}" aria-label="${esc(t[0])}, best time ${fmt(t[4])} by ${esc(t[3])}"><span>${fmt(t[4])} by ${esc(t[3])}</span><b>${esc(short(r, t))}</b></a>`).join("")}</div></section>`; }).join("");
rail.innerHTML = regions.map((r, i) => `<a href="#${slug(r)}" data-i="${i}">${r.name}</a>`).join("");
const pages = $$(".region"), links = $$("a", rail);
let W, H, M, base, wide, layers, dirt, riders, at = -1;

function build() {
  W = stage.clientWidth; H = stage.clientHeight; wide = W > 800;
  base = wide ? H * .82 : H - 62 - $(".flags", pages[2]).offsetHeight - 58;
  M = wide ? Math.max(24, W / 44) : 22;
  const u = Math.min(base, W * 1.15) / 640, end = ((N - 1) * (1 + GAP) + 1) * W / M + 2;
  art.setAttribute("viewBox", `0 0 ${W} ${H}`);
  art.innerHTML = `<rect id="sky" width="${W}" height="${H}"/>${regions.map(r => `<g>${SCENES[slug(r)].art(W, base, u).map(l => `<g>${l}</g>`).join("")}</g>`).join("")}
<defs><path id="d0" d="${track.outline(-2, end, v => v * M, h => base - h * LIFT * M, H + 90)}"/></defs><g id="dirt"><use href="#d0"/><use href="#d0" y="${wide ? 28 : 18}"/><use href="#d0" y="${wide ? 58 : 38}"/></g><g id="pack"></g>`;
  layers = [...art.children].slice(1, 1 + N).map(g => [...g.children]);
  dirt = [...$("#dirt", art).children];
  riders = [["us", 0, 0], ["br", 3.1, .5], ["fr", -2.7, 1]].slice(0, wide ? 3 : 2).map(([cc, off, lane], i) => ({ off, lane, line: track.line(() => [.1, .5, .8][i]), body: new Rider($("#pack", art), cc) }));
  pages.forEach((p, i) => $$(".post", p).forEach((f, k, all) => {
    if (!wide) return f.removeAttribute("style");
    const x = W * .045 + (W * .955 - Math.max(98, W * .085)) * k / (all.length - 1), world = (i * (1 + GAP) * W + x) / M;
    f.style.left = x + "px"; f.style.top = base - track.ground(world) * LIFT * M + 4 + "px"; f.style.paddingBottom = (k % 2 ? 138 : 98) + "px";
    f.classList.toggle("flip", x > W * .6);
  }));
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, t) => { const [x, y] = [hex(a), hex(b)]; return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
const target = () => clamp(-(ride.getBoundingClientRect().top - (parseFloat(getComputedStyle(stage).top) || 0)) / (ride.offsetHeight - stage.offsetHeight)) * UNITS;

function draw(pos) {
  let i = Math.min(N - 1, Math.floor(pos / 2)), f = pos - 2 * i, move = clamp(f - 1), cross = clamp(f);
  if (REDUCED) { if (move > .5) i++; move = 0; cross = .4; }
  const q = i + ease(move), cam = q * (1 + GAP) * W;
  const lead = move ? i * (1 + GAP) * W + W * (.8 + move * (1 + GAP - .7)) : i * (1 + GAP) * W + W * (.1 + .7 * cross);
  layers.forEach((set, k) => {
    const d = q - k, off = Math.abs(d) >= 1;
    set.forEach((g, l) => { g.style.display = off ? "none" : ""; if (!off) g.setAttribute("transform", `translate(${(-d * W * [.12, .3, .75][l]).toFixed(1)} ${(ramp(Math.abs(d), [.22, .1, 0][l], [.8, .66, .54][l]) * base * 1.12).toFixed(1)})`); });
  });
  const a = SCENES[slug(regions[i])], b = SCENES[slug(regions[Math.min(N - 1, i + 1)])], t = ease(move);
  $("#sky", art).setAttribute("fill", blend(a.sky, b.sky, t));
  dirt.forEach((e, k) => { e.setAttribute("fill", blend(a.dirt[k], b.dirt[k], t)); });
  $("#dirt", art).setAttribute("transform", `translate(${-cam.toFixed(1)} 0)`);
  pages.forEach((p, k) => { const x = k * (1 + GAP) * W - cam; p.style.visibility = Math.abs(x) > W * 1.1 ? "hidden" : ""; p.style.transform = `translateX(${x.toFixed(1)}px)`; p.style.setProperty("--up", ramp(1 - Math.abs(q - k), .55, .95).toFixed(3)); });
  const now = Math.round(q);
  if (now !== at) { at = now; links.forEach((l, k) => k === now ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current")); pages.forEach((p, k) => p.inert = k !== now); if (!wide) rail.scrollTo({ left: links[now].offsetLeft - W / 2 + 40, behavior: REDUCED ? "auto" : "smooth" }); }
  for (const r of riders) { const w = lead / M + r.off, s = track.state(w, r.line, SIZE, LIFT); r.body.draw({ ...s, x: w * M - cam, y: base - s.height * M + 3 + r.lane * 12, scale: M * SIZE / 51 }); }
}
const go = (i, smooth) => scrollTo({ top: ride.offsetTop - (parseFloat(getComputedStyle(stage).top) || 0) + (2 * i + .45) / UNITS * (ride.offsetHeight - stage.offsetHeight), behavior: smooth && !REDUCED ? "smooth" : "instant" });
rail.addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); const i = +a.dataset.i; history.replaceState(null, "", a.hash); go(i, Math.abs(i - at) < 2); });
let shown = 0, drawn = -1;
const redo = () => { build(); at = -1; drawn = -1; };
redo();
const wanted = regions.findIndex(r => "#" + slug(r) === location.hash);
if (wanted >= 0) go(wanted);
shown = target(); draw(shown);
document.fonts.ready.then(redo);
let lw = innerWidth;
addEventListener("resize", () => { if (innerWidth !== lw || wide) { lw = innerWidth; redo(); } });
whileVisible(stage, (_, dt) => { const t = target(); shown = REDUCED || Math.abs(t - shown) > 1.6 ? t : shown + (t - shown) * (1 - Math.exp(-dt * 9)); if (Math.abs(shown - drawn) > .0004) { drawn = shown; draw(shown); } });
