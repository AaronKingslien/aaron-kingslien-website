// Hall of Fame: four boards, a live podium, and a replay of the jam rankings since the first jam.
import { $, $$, esc, url, combo, tabs, info, flag, player, ord, longDate, trophy } from "./common.js";
import { Rider, REDUCED, clamp, ease, whileVisible } from "./bmx.js";
import { pagedBoard } from "./table.js";

const BOARDS = [["jw", "Jam Wins", "jam-wins", "wins", "Counts 1st places in the overall results of each jam. Single-track results are not counted."],
  ["jp", "Jam Points", "jam-points", "points", "3 points for 1st overall in a jam, 2 for 2nd and 1 for 3rd."],
  ["cw", "Career Wins", "career-wins", "wins", "Counts the career leaderboards where the player is 1st right now."],
  ["cp", "Career Points", "career-points", "points", "3 points for each career leaderboard where the player is 1st right now, 2 for 2nd and 1 for 3rd."]];
const root = $("#fame"), NS = "http://www.w3.org/2000/svg";
const open = m => location.href = url(`player/${m.slug}/`);
combo($("#profile-search"), open);
root.innerHTML = `<div id="tabs"></div><p class="note" id="about"></p><div class="fame-top"><div id="board"></div><div class="stick"><svg id="podium" viewBox="0 0 560 400" role="img"></svg></div></div>
<section class="race" id="race"><h2 id="race-title"></h2>
<div class="race-head" style="margin-top:14px"><span class="d" id="when"></span><span id="what"></span></div><svg id="lanes" role="img" aria-label="Top 10 after each jam"></svg>
<div class="ctl" id="race-ctl"><button type="button" class="play">Play</button><button type="button" data-j="-1000">Start</button><button type="button" data-j="-20">Back 20</button><button type="button" data-j="20">Forward 20</button><button type="button" data-j="1000">Today</button>
<label>Speed <select><option value=".5">Half</option><option value="1" selected>Normal</option><option value="2">Double</option><option value="5">5×</option></select></label><input type="range" min="1" step="1" aria-label="Jam"></div><p class="note" id="race-note" hidden></p></section>`;

const d = await fetch(url("data/fame.json")).then(r => r.ok ? r.json() : Promise.reject()).catch(() => null);
if (!d) root.innerHTML = `<p class="note">The rankings could not be loaded. Check your connection and reload the page.</p>`;
else {
  const table = pagedBoard($("#board"), "Wins"), P = d.players;
  const box = document.createElement("div");
  box.className = "combo"; box.id = "row-search"; box.dataset.kind = "player"; box.innerHTML = `<input type="search" placeholder="Find in this ranking" aria-label="Find a player in this ranking">`;
  $(".pager", root).append(box);
  let kind = "jw", what = "wins", word;
  combo(box, m => table.find(m.slug, m.name, word));

  // --- Podium: the top three ride in, then 1st place shows off now and then.
  const podium = $("#podium"), SPOTS = [[280, 172], [112, 238], [448, 276]];
  let stars = [], t0 = 0;
  const top = () => {
    const three = d.boards[kind].slice(0, 3);
    podium.setAttribute("aria-label", three.map(([r, i, v]) => `${ord(r)} ${P[i][0]}, ${v} ${what}`).join("; "));
    podium.innerHTML = `<path d="M0 400V332H14C34 332 30 238 58 238H166C190 238 184 172 208 172H352C376 172 370 276 396 276H500C526 276 526 332 546 332H560V400Z" fill="#f3b62f"/><path d="M0 400V352H26C44 352 42 262 66 262H176C198 262 194 196 216 196H344C364 196 360 300 386 300H492C514 300 514 352 534 352H560V400Z" fill="#d98d1d"/><g id="stars"></g>` +
      three.map(([r, i, v], k) => { const [x, y] = SPOTS[k], name = P[i][0], size = Math.min(23, 232 / name.length); return `<g text-anchor="middle" fill="#12343b" font-family="Sansita,Cabin,sans-serif" font-weight="700"><text x="${x}" y="${y + 52}" font-size="${size}">${esc(name)}</text><text x="${x}" y="${y + 80}" font-size="21">${v} ${what}</text></g>`; }).join("");
    stars = three.map(([r, i], k) => ({ x: SPOTS[k][0], y: SPOTS[k][1], k, body: new Rider($("#stars", podium), P[i][2]) }));
    t0 = performance.now(); show(REDUCED ? 1e9 : 0);
  };
  const show = ms => stars.forEach(({ x, y, k, body }) => {
    const e = clamp((ms - [900, 450, 0][k]) / 1100), into = REDUCED ? 1 : 1 - (1 - e) ** 3, far = (1 - into) * 90;
    let up = 0, angle = 0, mix = { ride: 1 };
    if (!k && !REDUCED && ms > 3200) { const c = (ms - 3200) % 9000;
      if (c < 1000) { const s = Math.sin(c / 1000 * Math.PI); up = 46 * s; angle = .2 * Math.sin(c / 1000 * 2 * Math.PI); mix = { air: s + .001, ride: 1 - s }; }
      else if (c > 4300 && c < 6500) { const s = ease(clamp((c - 4300) / 450)) * (1 - ease(clamp((c - 6050) / 450))); angle = .5 * s; mix = { back: s + .001, ride: 1 - s }; } }
    body.g.style.opacity = into;
    body.draw({ x: x - 29 - far, y: y + 2 - up, scale: 1.24, angle, mix, crank: k + 3 - far / 12, roll: -far / 15, bob: REDUCED ? 0 : Math.sin(ms / 420 + k * 2) * 1.1 });
  });
  whileVisible(podium, now => REDUCED || show(now - t0));

  // --- Race. Totals after every jam, worked out once for wins and once for points.
  let last = d.jams.length;
  const lanes = $("#lanes"), cache = {};
  const history = key => cache[key] ||= (() => {
    if (key[0] === "c") { // career totals as saved each week; they can also go down
      const since = new Map(), now = new Map();
      return [[], ...d.career.map(([, rows], w) => rows.map(([p, wins, points]) => [p, key === "cw" ? wins : points]).filter(r => r[1]).map(r => { if (now.get(r[0]) !== r[1]) { now.set(...r); since.set(r[0], w); } return r; })
        .sort((a, b) => b[1] - a[1] || since.get(a[0]) - since.get(b[0])).slice(0, 14))];
    }
    const give = key === "jw" ? [1, 0, 0] : [3, 2, 1], total = new Map(), since = new Map(), out = [[]];
    d.jams.forEach(([, , who], j) => {
      who.forEach((p, k) => { if (p != null && give[k]) { total.set(p, (total.get(p) || 0) + give[k]); since.set(p, j); } });
      out.push([...total].sort((a, b) => b[1] - a[1] || since.get(a[0]) - since.get(b[0])).slice(0, 14));
    });
    return out;
  })();
  let rate = 4, rows = 10, W, small, LH = 58, at = last, on = false, speed = 1, bars = new Map(), max = 5, ticks;
  const slider = $("#race input"), play = $("#race .play");
  function size() {
    W = lanes.clientWidth; small = W < 640; LH = small ? 70 : 58; bars.clear();
    const h = LH * rows + 40; lanes.setAttribute("viewBox", `0 0 ${W} ${h}`); lanes.setAttribute("height", h);
    lanes.innerHTML = `<g id="ticks"></g><g id="bars"></g>`; ticks = $("#ticks", lanes);
  }
  const X0 = () => small ? 44 : 62, X1 = () => W - (small ? 66 : 250);
  function frame(dt, jump) {
    const hist = history(kind), j = Math.floor(at), f = at - j, a = new Map(hist[j]), b = new Map(hist[Math.min(last, j + 1)]);
    const value = p => { const v = a.get(p) ?? 0, w = b.get(p) ?? v; return v + (w - v) * f; };
    const order = hist[j].map(([p]) => p), pos = new Map(order.map((p, i) => [p, i]));
    const live = [...order].sort((p, q) => value(q) - value(p) || pos.get(p) - pos.get(q)).slice(0, 10);
    const near = (from, to, rate) => jump ? to : from + (to - from) * (1 - Math.exp(-dt * rate));
    max = near(max, Math.max(5, (value(live[0]) || 0) * 1.08), 5);
    const x = v => X0() + v / max * (X1() - X0()), step = [1, 2, 5, 10, 20, 25, 50, 100].find(s => max / s <= (small ? 5 : 9)) || 200;
    let g = ""; for (let v = 0; v <= max; v += step) g += `<path d="M${x(v).toFixed(1)} 0V${LH * rows + 10}" stroke="#b5d9cb" stroke-width="1.5"/><text x="${x(v).toFixed(1)}" y="${LH * rows + 32}" text-anchor="middle">${v}</text>`;
    ticks.innerHTML = g;
    live.forEach((p, i) => { if (bars.has(p)) return;
      const el = document.createElementNS(NS, "g"), [name, slug] = P[p], label = `<text class="nm" y="-${small ? 47 : 27}">${esc(name)}</text>`;
      el.innerHTML = `<path class="dirt" fill="none" stroke="#f3b62f" stroke-width="${small ? 9 : 12}" stroke-linecap="round"/><text class="d rk" x="0" y="-12"></text>${slug ? `<a href="${url(`player/${slug}/`)}">${label}</a>` : label}<text class="d v" y="${small ? -10 : -4}"></text>`;
      $("#bars", lanes).append(el);
      bars.set(p, { el, y: jump ? i : rows + .4, v: jump ? value(p) : (a.get(p) || 0), roll: 0, body: new Rider(el, P[p][2]), dirt: $(".dirt", el), rk: $(".rk", el), nm: $(".nm", el), num: $(".v", el) });
    });
    for (const [p, r] of bars) {
      const i = live.indexOf(p), goal = i < 0 ? rows + .6 : i;
      r.y = near(r.y, goal, 7);
      if (i < 0 && r.y > rows + .3 || i < 0 && jump) { r.el.remove(); bars.delete(p); continue; }
      const total = a.get(p) || 0, rank = 1 + order.filter(o => a.get(o) > total).length, bx = x(value(p) || total), moving = on ? dt : 0;
      r.roll += moving * 14;
      r.el.setAttribute("transform", `translate(0 ${(LH * (r.y + 1) + 4).toFixed(1)})`);
      r.dirt.setAttribute("d", `M${X0()} -2H${Math.max(X0() + 1, bx).toFixed(1)}`);
      r.rk.textContent = ord(rank); r.num.textContent = total;
      const nx = small ? X0() : bx + 36, nameX = small ? clamp(bx - 60, X0(), W) : nx;
      r.nm.setAttribute("x", small ? X0() + 2 : nameX); r.num.setAttribute("x", (bx + (small ? 24 : 36)).toFixed(1));
      r.body.draw({ x: bx - 18, y: -7, scale: small ? .46 : .55, roll: r.roll, crank: p + r.roll * .55, bob: on ? Math.sin(r.roll * 1.1) * 1.3 : 0 });
    }
    // Draw from the bottom up so a player passing another rides in front.
    const week = Math.max(0, j - 1); $("#when").textContent = kind[0] === "c" ? longDate(d.career[week][0]) : `Jam ${d.jams[week][0]}, ${longDate(d.jams[week][1])}`;
    if (document.activeElement !== slider || on) slider.value = j;
  }
  const seek = v => { at = clamp(v, 1, last); frame(0, true); };
  const run = v => { on = v; play.textContent = on ? "Pause" : "Play"; };
  play.onclick = () => { if (!on && at >= last) seek(1); run(!on); };
  slider.oninput = () => { run(false); seek(+slider.value); };
  $("#race select").onchange = e => speed = +e.target.value;
  $$("#race [data-j]").forEach(b => b.onclick = () => seek(Math.floor(at) + +b.dataset.j));
  const race = $("#race");
  whileVisible(race, (_, dt) => { if (!on) return; at = Math.min(last, at + dt * rate * speed); frame(dt * Math.max(1, speed)); if (at >= last) { run(false); frame(0, true); } });

  let wasCareer = null;
  const pick = i => {
    let name, about; [kind, name, , what, about] = BOARDS[i];
    word = name.toLowerCase();
    $("#about").textContent = about; const career = kind[0] === "c", weeks = d.career.length;
    $("#what").textContent = career ? `Career ${what} at the time` : what === "wins" ? "Overall jam wins so far" : "Jam points so far";
    $("#race-title").innerHTML = career ? `Race through every week ${info("About this race", "Shows the top 10 of the career leaderboards as they stood each week. Career leaderboards only show today's records, so this history starts with the first week this site saved them.")}`
      : `Race through every jam ${info("About this race", "Shows the top 10 as it stood after each jam. Players on equal totals share a rank, and the one who got there first is listed higher. Very early on, fewer than 10 players had won a jam.")}`;
    table.set(d.boards[kind].map(([r, p, v]) => [r, ...P[p], v]), what === "wins" ? "Wins" : "Points");
    $("input", box).value = ""; history_(BOARDS[i][2]); top();
    if (career !== wasCareer) { last = career ? weeks : d.jams.length; at = last; wasCareer = career; slider.max = last; slider.setAttribute("aria-label", career ? "Week" : "Jam"); }
    rate = career ? clamp(last / 20, .5, 4) : 4; // a short history plays slower
    $("#race-ctl").hidden = last < 2; $("#race-note").hidden = last > 1;
    if (last < 2) $("#race-note").textContent = `The first week was saved on ${longDate(d.career[0][0])}. A new week is added every Thursday, and the race can be played from the second one.`;
    rows = Math.min(10, Math.max(...history(kind).map(h => h.length))); // few players hold a career win
    race.hidden = !last;
    if (last) { size(); run(false); seek(at); }
  };
  const history_ = h => globalThis.history.replaceState(null, "", "#" + h);
  const from = () => Math.max(0, BOARDS.findIndex(b => "#" + b[2] === location.hash));
  const set = tabs($("#tabs"), BOARDS.map(b => b[1]), from(), pick, "Ranking");
  addEventListener("hashchange", () => set(from()));
  let lw = 0;
  new ResizeObserver(() => { if (!race.hidden && lanes.clientWidth !== lw) { lw = lanes.clientWidth; size(); seek(at); } }).observe(lanes);
}
