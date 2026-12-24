// Shared helpers, the search boxes and the info buttons. Loaded on every page.
export const BASE = document.documentElement.dataset.base;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const url = p => `${BASE}/${p}`;
export const pageData = () => JSON.parse($("#data").textContent);
export const fmt = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
export const gap = ms => ms ? `+${Math.floor(ms / 1000)}.${String(ms % 1000).padStart(3, "0")}` : "";
export const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
export const longDate = iso => new Date(iso + "T12:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
export const country = cc => { try { return countryNames.of(cc.toUpperCase()); } catch { return cc.toUpperCase(); } };
export const flag = cc => cc ? `<img class="flag" src="${url(`static/flags/${cc}.svg`)}" alt="${esc(country(cc))}" title="${esc(country(cc))}" width="32" height="24" loading="lazy">` : "";
export const player = ([name, slug]) => slug ? `<a href="${url(`player/${slug}/`)}">${esc(name)}</a>` : `<span class="deleted">${esc(name)}</span>`;

// Original trophy: the base is a tabletop jump and the stem is a crank.
const METAL = { 1: ["#f4b81c", "#a86f00", "Gold"], 2: ["#c6d0d9", "#74828f", "Silver"], 3: ["#d08a4e", "#86491c", "Bronze"] };
export const trophy = r => { const [a, b, name] = METAL[r]; return `<svg class="trophy" viewBox="0 0 48 52" role="img" aria-label="${ord(r)}, ${name.toLowerCase()} trophy"><path d="M12 9H4c0 9 3 14 11 15M36 9h8c0 9-3 14-11 15" fill="none" stroke="${b}" stroke-width="4" stroke-linecap="round"/><path d="M10 4h28v12c0 10-6 16-14 16S10 26 10 16z" fill="${a}"/><path d="M29 4h9v12c0 9-5 15-12 16 3-6 4-16 3-28z" fill="${b}" opacity=".5"/><rect x="21" y="31" width="6" height="8" fill="${b}"/><circle cx="24" cy="36" r="5" fill="${a}" stroke="${b}" stroke-width="2"/><path d="M4 50l9-9h22l9 9z" fill="${b}"/></svg>`; };
export const rank = r => r <= 3 ? trophy(r) : `<span class="ord">${ord(r)}</span>`;
export const info = (label, text) => `<button class="info" type="button" aria-expanded="false" aria-label="${esc(label)}" data-info="${esc(text)}">i</button>`;

let index;
export const searchIndex = () => index ||= fetch(url("data/search.json")).then(r => r.json());

/* A search box with a dropdown of matches in alphabetical order.
   kind: all (players, tracks, career, jams), filter (players and tracks) or player.
   choose(item) is called with {type, name, slug}; without it the item's page opens. */
export function combo(box, choose) {
  const input = $("input", box), kind = box.dataset.kind, id = box.id + "-list";
  const list = document.createElement("ul");
  Object.assign(list, { id, className: "options", hidden: true });
  list.setAttribute("role", "listbox"); list.setAttribute("aria-label", "Matches");
  for (const [k, v] of Object.entries({ role: "combobox", "aria-expanded": "false", "aria-controls": id, "aria-autocomplete": "list", autocomplete: "off", spellcheck: "false" })) input.setAttribute(k, v);
  box.append(list);
  let items = [], matches = [], shown = 0, active = -1;
  const load = async () => {
    if (items.length) return;
    const d = await searchIndex();
    items = d.players.map(([name, slug, cc]) => ({ type: "player", name, slug, cc }));
    if (kind !== "player") items.push(...d.tracks.map(([name, slug, n]) => ({ type: "track", name, slug, note: n > 1 ? `Jam track, raced ${n} times` : "Jam track" })));
    if (kind === "all") { items.push(...d.career.map(([name, slug, r]) => ({ type: "career", name, slug, note: r }))); box.jams = d.jams; }
    const order = new Intl.Collator("en", { sensitivity: "base", numeric: true });
    items.sort((a, b) => order.compare(a.name, b.name));
    items.forEach(i => i.key = i.name.toLowerCase());
  };
  const more = () => {
    const next = matches.slice(shown, shown + 40);
    list.insertAdjacentHTML("beforeend", next.map((m, i) => `<li role="option" id="${id}-${shown + i}" data-i="${shown + i}" aria-selected="false"><span>${esc(m.name)}</span><small>${m.type === "player" ? flag(m.cc) : esc(m.note)}</small></li>`).join(""));
    shown += next.length;
  };
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); active = -1; };
  const show = async () => {
    try { await load(); } catch { list.innerHTML = `<li class="none">The search list could not be loaded. Check your connection and try again.</li>`; list.hidden = false; return; }
    if (document.activeElement !== input) return;
    const q = input.value.trim().toLowerCase(), n = q.replace(/^jam\s*/, "");
    const first = q ? items.filter(i => i.key.startsWith(q)) : items, rest = q ? items.filter(i => !i.key.startsWith(q) && i.key.includes(q)) : [];
    matches = [...first, ...rest];
    if (kind === "all" && /^\d+$/.test(n) && +n >= 1 && +n <= box.jams) matches.unshift({ type: "jam", name: `Jam ${+n}`, slug: +n, note: "Weekly results" });
    list.innerHTML = ""; shown = 0; active = -1; more();
    if (!matches.length) list.innerHTML = `<li class="none">No match for "${esc(input.value.trim())}". Try part of the name.</li>`;
    list.scrollTop = 0; list.hidden = false; input.setAttribute("aria-expanded", "true"); input.removeAttribute("aria-activedescendant");
  };
  const pick = i => { const m = matches[i]; if (!m) return; input.value = m.name; close(); if (choose) choose(m); else location.href = url(`${m.type}/${m.slug}/`); };
  const move = to => { if (list.hidden || !matches.length) return; active = Math.max(0, Math.min(matches.length - 1, to)); while (active >= shown) more(); $$("[aria-selected=true]", list).forEach(e => e.setAttribute("aria-selected", "false")); const e = list.children[active]; e.setAttribute("aria-selected", "true"); e.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", e.id); };
  input.addEventListener("input", show); input.addEventListener("focus", show);
  input.addEventListener("blur", () => setTimeout(close, 150));
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); list.hidden ? show() : move(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(active - 1); }
    else if (e.key === "Enter") { e.preventDefault(); pick(active < 0 ? 0 : active); }
    else if (e.key === "Escape") close();
  });
  list.addEventListener("pointerdown", e => e.preventDefault());
  list.addEventListener("click", e => { const li = e.target.closest("[data-i]"); if (li) pick(+li.dataset.i); });
  list.addEventListener("scroll", () => { if (list.scrollTop + list.clientHeight > list.scrollHeight - 80 && shown < matches.length) more(); });
  return input;
}
if ($("#site-search")) combo($("#site-search"));

// Info buttons: one bubble, opened by click, tap or keyboard.
const bubble = document.createElement("div");
bubble.className = "bubble"; bubble.id = "bubble"; bubble.hidden = true; bubble.setAttribute("role", "status");
document.body.append(bubble);
let owner;
const shut = () => { bubble.hidden = true; owner?.setAttribute("aria-expanded", "false"); owner = null; };
document.addEventListener("click", e => {
  const b = e.target.closest(".info");
  if (!b || b === owner) return shut();
  shut(); owner = b; b.setAttribute("aria-expanded", "true"); bubble.textContent = b.dataset.info; bubble.hidden = false;
  const r = b.getBoundingClientRect(), w = bubble.offsetWidth;
  bubble.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + scrollX + "px";
  bubble.style.top = r.bottom + 10 + scrollY + "px";
});
document.addEventListener("keydown", e => e.key === "Escape" && shut());

// Tabs as buttons. Calls pick(index) and keeps arrow-key movement.
export function tabs(root, labels, start, pick, name) {
  root.setAttribute("role", "tablist"); if (name) root.setAttribute("aria-label", name);
  root.innerHTML = labels.map((l, i) => `<button type="button" role="tab" data-i="${i}">${esc(l)}</button>`).join("");
  const set = (i, focus) => { $$("button", root).forEach((b, k) => { b.setAttribute("aria-selected", k === i); b.tabIndex = k === i ? 0 : -1; if (k === i && focus) b.focus(); }); pick(i); };
  root.addEventListener("click", e => { const b = e.target.closest("button"); if (b) set(+b.dataset.i); });
  root.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set((+document.activeElement.dataset.i + d + labels.length) % labels.length, true); } });
  set(start);
  return set;
}
