// Leaderboard tables.
import { $, fmt, gap, flag, player, rank, ord } from "./common.js";

// rows: [name, slug, country, ms]
export function timeBoard(root, rows) {
  if (!rows.length) { root.innerHTML = `<p class="note">The game no longer has this track's leaderboard for this jam. The overall results are complete.</p>`; return; }
  const small = matchMedia("(max-width:800px)").matches, first = rows[0][3];
  const line = (r, i) => `<tr><td>${rank(i + 1)}</td><td class="name">${player(r)}</td><td class="num">${fmt(r[3])}</td><td class="num gap">${gap(r[3] - first)}</td><td class="cc">${flag(r[2])}</td></tr>`;
  const cut = small ? 20 : rows.length;
  root.innerHTML = `<div class="scroll" tabindex="0" role="region" aria-label="Top ${rows.length}"><table class="board"><thead><tr><th>Rank</th><th>Player</th><th class="num">Time</th><th class="num gap">Behind 1st</th><th class="cc">Country</th></tr></thead><tbody>${rows.slice(0, cut).map(line).join("")}</tbody></table></div>`;
  if (cut < rows.length) {
    root.insertAdjacentHTML("beforeend", `<button type="button" class="btn quiet" style="margin-top:12px">Show all ${rows.length}</button>`);
    $("button.btn", root).onclick = e => { $("tbody", root).insertAdjacentHTML("beforeend", rows.slice(cut).map((r, i) => line(r, i + cut)).join("")); e.target.remove(); };
  }
}

// rows: [rank, name, slug, country, total], ten at a time with previous and next.
export function pagedBoard(root, unit, after) {
  let rows = [], page = 0, found = null;
  root.innerHTML = `<table class="board"><thead><tr><th>Rank</th><th>Player</th><th class="num">${unit}</th><th class="cc">Country</th></tr></thead><tbody></tbody></table>
<div class="pager"><button type="button" aria-label="Previous 10"><svg width="14" height="20" viewBox="0 0 14 20" aria-hidden="true"><path d="M11 3L4 10L11 17" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" aria-label="Next 10"><svg width="14" height="20" viewBox="0 0 14 20" aria-hidden="true"><path d="M3 3L10 10L3 17" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span role="status"></span></div>`;
  const [prev, next] = root.querySelectorAll(".pager button"), status = $(".pager span", root);
  const draw = () => {
    const from = page * 10, part = rows.slice(from, from + 10);
    $("tbody", root).innerHTML = part.map(([r, name, slug, cc, v]) => `<tr${slug && slug === found ? ' class="found"' : ""}><td>${rank(r)}</td><td class="name">${player([name, slug])}</td><td class="num big">${v}</td><td class="cc">${flag(cc)}</td></tr>`).join("");
    status.textContent = `${from + 1} to ${from + part.length} of ${rows.length}`;
    prev.disabled = !page; next.disabled = from + 10 >= rows.length;
  };
  prev.onclick = () => { page--; draw(); }; next.onclick = () => { page++; draw(); };
  return {
    pager: $(".pager", root),
    set(r, u = unit) { rows = r; page = 0; found = null; $("th.num", root).textContent = u; draw(); },
    find(slug, name, what) { const i = rows.findIndex(r => r[2] === slug); found = i < 0 ? null : slug; if (i >= 0) page = Math.floor(i / 10); draw(); status.textContent = i < 0 ? `${name} has no ${what} yet` : `${name} is ${ord(rows[i][0])}`; },
  };
}
