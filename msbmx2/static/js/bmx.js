// Riders and dirt. Everything drawn here is original.
//
// Track units are meters. A rider's own units are 51 per meter, measured from where the back wheel
// touches the ground, x forward and y down. Every pose is a pure function of the distance ridden, so the
// same rider works for free-running, scroll-driven and data-driven scenes.

export const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = t => t * t * (3 - 2 * t);
export const ramp = (v, a, b) => ease(clamp((v - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;

// Riding kit colors: jersey, sleeves and stripe, helmet, pants. General national colors, not team uniforms.
const KITS = {
  us: ["#24408e", "#d8343f", "#ffffff", "#1b2a55"], fr: ["#2456b8", "#ffffff", "#d8343f", "#1d2f63"], au: ["#f5c518", "#0b7a4b", "#0b7a4b", "#0a5a3a"],
  in: ["#f28c28", "#ffffff", "#1c8a4a", "#1c3f94"], ca: ["#d8343f", "#ffffff", "#ffffff", "#8c1c26"], id: ["#d8343f", "#ffffff", "#d8343f", "#c3d0cd"],
  nz: ["#1d1f24", "#ffffff", "#1d1f24", "#33363e"], de: ["#26282d", "#d8343f", "#f5c518", "#26282d"], gb: ["#1f3b8c", "#d8343f", "#ffffff", "#17295e"],
  nl: ["#f47b20", "#ffffff", "#2456b8", "#2456b8"], dz: ["#0b7a4b", "#ffffff", "#d8343f", "#c3d0cd"], no: ["#d8343f", "#ffffff", "#1f3b8c", "#1f3b8c"],
  jp: ["#ffffff", "#d8343f", "#d8343f", "#2a2f45"], br: ["#f5d127", "#1c9a4b", "#2456b8", "#2456b8"], se: ["#2a6fc0", "#f5c518", "#f5c518", "#1f4f8f"],
  es: ["#d8343f", "#f5c518", "#f5c518", "#7d1f2a"], cg: ["#1c8a4a", "#f5c518", "#d8343f", "#15653a"], co: ["#f5c518", "#2456b8", "#d8343f", "#2456b8"],
  ru: ["#ffffff", "#2456b8", "#d8343f", "#2456b8"], dk: ["#d8343f", "#ffffff", "#ffffff", "#c3d0cd"], ar: ["#7fbce6", "#ffffff", "#f5c518", "#24345c"],
  it: ["#2a63b8", "#ffffff", "#1c8a4a", "#c3d0cd"], hr: ["#d8343f", "#ffffff", "#2456b8", "#2456b8"], kr: ["#ffffff", "#d8343f", "#2456b8", "#26282d"],
  ie: ["#1c9a5b", "#ffffff", "#f28c28", "#136b40"], mx: ["#0b7a4b", "#ffffff", "#d8343f", "#0a5a3a"], at: ["#d8343f", "#ffffff", "#d8343f", "#c3d0cd"],
  si: ["#ffffff", "#2456b8", "#d8343f", "#2456b8"], cz: ["#ffffff", "#d8343f", "#2456b8", "#2456b8"], be: ["#26282d", "#f5c518", "#d8343f", "#26282d"],
  za: ["#1c8a4a", "#f5c518", "#f5c518", "#1b3a6b"], lv: ["#8e2435", "#ffffff", "#8e2435", "#c3d0cd"], ch: ["#d8343f", "#ffffff", "#d8343f", "#8c1c26"],
  pl: ["#ffffff", "#d8343f", "#d8343f", "#d8343f"], pt: ["#c2272d", "#1c8a4a", "#f5c518", "#145c33"], cl: ["#d8343f", "#ffffff", "#2456b8", "#2456b8"],
  ec: ["#f5c518", "#2456b8", "#d8343f", "#2456b8"], fi: ["#ffffff", "#2a63b8", "#2a63b8", "#24345c"], ph: ["#2456b8", "#d8343f", "#f5c518", "#1b2f66"],
  th: ["#2a3f8f", "#ffffff", "#d8343f", "#1f2d63"], tr: ["#d8343f", "#ffffff", "#ffffff", "#8c1c26"], ua: ["#f5d127", "#2a6fc0", "#2a6fc0", "#2a6fc0"],
  ae: ["#0b7a4b", "#ffffff", "#d8343f", "#26282d"], iq: ["#ffffff", "#26282d", "#d8343f", "#26282d"], lk: ["#2a3f8f", "#f5c518", "#f5c518", "#8e2435"],
  gt: ["#7fbce6", "#ffffff", "#7fbce6", "#24345c"], re: ["#2456b8", "#ffffff", "#d8343f", "#1d2f63"], aq: ["#ffffff", "#5bb5e0", "#5bb5e0", "#3b6f9c"],
};
const PLAIN = ["#8ea9a6", "#c9d8d4", "#dfe9e6", "#5d7674"]; // no country shown, or not in the list
export const kitOf = cc => KITS[cc] || PLAIN;
export const KIT_CODES = Object.keys(KITS).filter(c => c !== "aq");

const INK = "#12343b", NS = "http://www.w3.org/2000/svg";
const FRONT = 46, R = 13, BB = [17, -15.5], CRANK = 8.7, GRIP = [31, -52];
// Body positions: hip, shoulder.
const POSE = { ride: [[6, -48], [27, -66]], tall: [[4, -53], [23, -72]], low: [[1, -39], [25, -55]], back: [[-11, -39], [7, -59]], air: [[2, -44], [23, -61]] };

// Two-bone joint: where the knee or elbow goes. side picks which way it bends.
function joint([ax, ay], [bx, by], l1, l2, side) {
  const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .1, l1 + l2 - .1);
  const a = Math.atan2(dy, dx) + side * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return [ax + l1 * Math.cos(a), ay + l1 * Math.sin(a)];
}
const f1 = n => n.toFixed(1), P = (...pts) => "M" + pts.map(p => f1(p[0]) + " " + f1(p[1])).join("L");

export class Rider {
  constructor(parent, cc) {
    this.g = document.createElementNS(NS, "g");
    this.g.setAttribute("class", "rider");
    const wheel = x => `<g transform="translate(${x} ${-R})"><circle r="11.4" stroke="${INK}" stroke-width="3.4"/><path d="M-10 0H10M-5 -8.7L5 8.7M-5 8.7L5 -8.7" stroke="${INK}" stroke-width="1"/></g>`;
    this.g.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path class="fl p" stroke-width="7"/><path class="ff" stroke="${INK}" stroke-width="4.4"/><path class="fa s" stroke-width="5"/>
${wheel(0)}${wheel(FRONT)}
<path class="frame" d="M0 ${-R}L${BB[0]} ${BB[1]}L37 -30L13 -29ZM${BB[0]} ${BB[1]}L12 -33M8 -34H16M37 -30L36 -36L${FRONT} ${-R}M36 -36L35 -49L30 -52" stroke-width="3.2"/>
<path class="crank" stroke="${INK}" stroke-width="2.6"/><circle cx="${BB[0]}" cy="${BB[1]}" r="3.4" stroke="${INK}" stroke-width="2"/>
<path class="nl p" stroke-width="7.5"/><path class="nf" stroke="${INK}" stroke-width="4.8"/>
<path class="edge" stroke="${INK}" stroke-opacity=".35" stroke-width="14.5"/><path class="body j" stroke-width="12"/><path class="band s" stroke-width="3.4"/>
<path d="M34 -53L41 -51L40 -42L35 -43Z" fill="#fff" stroke="${INK}" stroke-width="1"/>
<g class="head"><path class="h" d="M-8 2A9 9 0 1 1 8.5 -3L10.5 5L4 8.5L-4 7Z" stroke-width="1"/><path d="M3 -2.5L9.5 -2L9.8 1.8L3.5 2Z" fill="${INK}" stroke="none"/><path class="h" d="M2 -8L13 -7" stroke-width="3"/></g>
<path class="na s" stroke-width="5.4"/></g>`;
    this.el = {};
    for (const c of ["fl", "ff", "fa", "crank", "nl", "nf", "body", "edge", "band", "head", "na"]) this.el[c] = this.g.querySelector("." + c);
    this.wheels = [...this.g.querySelectorAll("g > g[transform^='translate']")].slice(0, 2);
    this.dress(cc);
    parent.appendChild(this.g);
  }
  dress(cc) {
    const [jersey, trim, helmet, pants] = kitOf(cc);
    const set = (sel, attr, v) => this.g.querySelectorAll(sel).forEach(e => e.setAttribute(attr, v));
    set(".j", "stroke", jersey); set(".s", "stroke", trim); set(".p", "stroke", pants);
    set(".h", "fill", helmet); set(".h", "stroke", helmet === "#ffffff" ? "#7d9a98" : helmet); set(".frame", "stroke", [trim, helmet, jersey, INK].find(c => c !== "#ffffff"));
  }
  // x, y: back wheel on screen. angle: nose-up in radians. crank, roll: radians. mix: weights for each pose.
  draw({ x, y, scale, angle = 0, crank = 0, roll = 0, mix = { ride: 1 }, bob = 0 }) {
    let hx = 0, hy = 0, sx = 0, sy = 0, sum = 0;
    for (const k in mix) { const w = mix[k], [h, s] = POSE[k]; sum += w; hx += w * h[0]; hy += w * h[1]; sx += w * s[0]; sy += w * s[1]; }
    const hip = [hx / sum, hy / sum + bob], sh = [sx / sum + bob * .4, sy / sum + bob * .6];
    const c = Math.cos(crank) * CRANK, s = Math.sin(crank) * CRANK, near = [BB[0] + c, BB[1] + s], far = [BB[0] - c, BB[1] - s], e = this.el;
    const leg = (foot, l, f) => { const a = [foot[0] - 1.5, foot[1] - 2.5]; e[l].setAttribute("d", P(hip, joint(hip, a, 22.5, 23.5, -1), a)); e[f].setAttribute("d", P([foot[0] - 4, foot[1] - 1.5], [foot[0] + 4, foot[1] - 1])); };
    leg(near, "nl", "nf"); leg(far, "fl", "ff");
    e.crank.setAttribute("d", P(near, far));
    const chest = [lerp(hip[0], sh[0], .5) - 1.5, lerp(hip[1], sh[1], .5) - 2.5];
    const back = `M${f1(hip[0])} ${f1(hip[1])}Q${f1(chest[0])} ${f1(chest[1])} ${f1(sh[0])} ${f1(sh[1])}`;
    e.body.setAttribute("d", back); e.edge.setAttribute("d", back);
    const nx = sh[1] - hip[1], ny = hip[0] - sh[0], n = Math.hypot(nx, ny) / 5; // stripe across the back
    e.band.setAttribute("d", P([chest[0] + nx / n, chest[1] + ny / n], [chest[0] - nx / n, chest[1] - ny / n]));
    const arm = P(sh, joint(sh, GRIP, 15.5, 15, 1), GRIP);
    e.na.setAttribute("d", arm); e.fa.setAttribute("d", arm);
    e.head.setAttribute("transform", `translate(${f1(sh[0] + 6)} ${f1(sh[1] - 12)}) rotate(${f1(clamp(angle * 57.3 * .7, -30, 30))})`);
    const deg = f1(roll * 57.3 % 360);
    this.wheels[0].setAttribute("transform", `translate(0 ${-R}) rotate(${deg})`);
    this.wheels[1].setAttribute("transform", `translate(${FRONT} ${-R}) rotate(${deg})`);
    this.g.setAttribute("transform", `translate(${f1(x)} ${f1(y)}) rotate(${f1(-angle * 57.3)}) scale(${scale.toFixed(3)})`);
  }
}

// --- Track ---------------------------------------------------------------------------------------
// Obstacles as they are built for BMX racing: long, low and rounded. Points are [run, height] in meters.
// jump is [take-off, landing, extra height]; ways lists what riders do there.
const OBSTACLES = {
  flat: { shape: [[2.2, 0]] },
  rollers: { shape: [[1.35, .5], [1.35, .04], [1.35, .55], [1.35, .04], [1.35, .5], [1.35, 0]], ways: ["pump", "manual", "pump"] },
  table: { shape: [[2.3, 1.05], [2.7, 1.05], [2.5, 0]], jump: [1.95, 5.75, .55], ways: ["jump", "jump", "manual"] },
  double: { shape: [[2.2, 1], [.9, .22], [.7, .22], [.9, .95], [2.4, 0]], jump: [1.85, 5.2, .5], ways: ["jump", "jump", "pump"] },
  triple: { shape: [[2.2, 1.05], [.85, .3], [.4, .3], [.85, .85], [.85, .3], [.4, .3], [.85, 1], [2.5, 0]], jump: [1.85, 7, .75], ways: ["jump", "jump", "pump"] },
  stepup: { shape: [[1.8, .55], [.8, .22], [1.2, 1.15], [1.6, 1.15]], jump: [1.5, 4.1, .5], ways: ["jump"] },
  stepdown: { shape: [[1, 1.4], [.9, .5], [.6, .45], [.8, .65], [2, 0]], jump: [.75, 3.75, .3], ways: ["jump", "pump"] },
};
const DX = .05;

export class Track {
  constructor(order) {
    const pts = [[0, 0]];
    this.features = [];
    let x = 0, h = 0;
    for (const name of order) {
      const o = OBSTACLES[name], start = x;
      for (const [run, height] of o.shape) { x += run; h = height; pts.push([x, h]); }
      if (o.ways) this.features.push({ name, ...o, start, end: x });
    }
    this.length = x;
    const raw = [];
    for (let i = 0, k = 0; i * DX <= x; i++) {
      while (k < pts.length - 2 && pts[k + 1][0] < i * DX) k++;
      const [a, b] = [pts[k], pts[k + 1]];
      raw.push(lerp(a[1], b[1], ease(clamp((i * DX - a[0]) / (b[0] - a[0])))));
    }
    this.h = raw.map((_, i) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++) if (raw[i + k] !== undefined) { s += raw[i + k]; n++; } return s / n; });
  }
  // Height of the dirt. The track repeats, so any distance works.
  ground(u) { const i = (((u % this.length) + this.length) % this.length) / DX, a = Math.floor(i), n = this.h.length; return lerp(this.h[a % n], this.h[(a + 1) % n], i - a); }

  // One rider's way through one lap: which obstacles are jumped, manualed or pumped.
  line(pick = Math.random) {
    const plan = this.features.map(o => { const way = o.ways[Math.floor(pick() * o.ways.length)];
      return { way, start: o.start, end: o.end, from: o.jump && o.start + o.jump[0], to: o.jump && o.start + o.jump[1], air: o.jump && o.jump[2] * (.8 + pick() * .4) }; });
    const crank = [];
    let c = pick() * 6;
    for (let u = 0; u <= this.length + DX; u += DX) { // pedal on the flats, hold the pedals level on obstacles
      const busy = plan.some(o => u > o.start + .3 && u < o.end - .3);
      c = busy ? c + (Math.ceil(c / Math.PI - .02) * Math.PI - c) * .16 : c + DX * 2.5;
      crank.push(c);
    }
    return { plan, crank, lap: c - crank[0] };
  }
  path(u, line) { // height of a wheel, on the dirt or in the air
    const v = ((u % this.length) + this.length) % this.length;
    for (const o of line.plan) if (o.way === "jump" && v > o.from && v < o.to) {
      const t = (v - o.from) / (o.to - o.from), g = this.ground(v);
      return Math.max(g, lerp(this.ground(o.from), this.ground(o.to), t) + 4 * o.air * t * (1 - t));
    }
    return this.ground(v);
  }
  // Everything Rider.draw needs except screen position. size: rider scale against the track, lift: height exaggeration.
  state(u, line, size, lift) {
    const base = FRONT / 51 * size, back = this.path(u, line) * lift, front = this.path(u + base, line) * lift;
    const v = ((u % this.length) + this.length) % this.length;
    let angle = Math.atan2(front - back, base), air = 0, man = 0;
    for (const o of line.plan) {
      if (o.way === "jump") air = Math.max(air, ramp(v, o.from - .7, o.from + .2) * (1 - ramp(v, o.to - .1, o.to + .8)));
      if (o.way === "manual") man = Math.max(man, ramp(v, o.start + .2, o.start + 1) * (1 - ramp(v, o.end - 1.6, o.end - .5)));
    }
    angle = lerp(angle, Math.max(angle * .6, 0) + .42, man);
    const i = clamp(Math.floor(v / DX), 0, line.crank.length - 1), laps = Math.floor(u / this.length), crank = line.crank[i] + laps * line.lap;
    const high = clamp(this.ground(v + base / 2) / .55), busy = line.plan.some(o => v > o.start && v < o.end) ? 1 : 0;
    const rest = Math.max(.001, 1 - air - man), pump = busy * rest;
    return { height: back, angle, crank, roll: u / (.255 * size), bob: busy ? 0 : Math.sin(crank * 2) * 1.3,
      mix: { air: air + .0001, back: man, low: pump * high, tall: pump * (1 - high), ride: rest - pump } };
  }
  // SVG path of the dirt surface from u0 to u1, closed at the bottom.
  outline(u0, u1, X, Y, bottom) {
    let d = `M${f1(X(u0))} ${bottom}`;
    for (let u = u0; u <= u1; u += .15) d += `L${f1(X(u))} ${f1(Y(this.ground(u)))}`;
    return d + `L${f1(X(u1))} ${f1(Y(this.ground(u1)))}V${bottom}Z`;
  }
}
export const HOME_LINE = ["flat", "rollers", "flat", "stepup", "stepdown", "flat", "double", "flat", "table", "flat", "triple", "flat"];

// Runs fn(now, seconds) every frame while el is on screen and the page is visible.
export function whileVisible(el, fn) {
  let on = false, last = 0;
  const tick = now => { if (!on) return; fn(now, Math.min(.05, (now - last) / 1000)); last = now; requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(tick); } }).observe(el);
}
export const wave = (W, bottom, y, a, k, s) => { let p = `M-20 ${bottom}`; for (let x = -20; x <= W + 32; x += 12) p += `L${x} ${f1(y + a * Math.sin(x / W * k + s) + a * .4 * Math.sin(x / W * k * 2.3 + s * 2))}`; return p + `V${bottom}Z`; };
