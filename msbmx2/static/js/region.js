import { $, pageData, info } from "./common.js";
import { pagedBoard } from "./table.js";
const d = pageData(), root = $("#region-boards");
root.innerHTML = `<section><h2>Wins ${info("About region wins", "One win for each leaderboard in this region where the player is currently 1st.")}</h2><div id="w"></div></section><section><h2>Points ${info("About region points", "3 points for each 1st place in this region, 2 for each 2nd and 1 for each 3rd.")}</h2><div id="p"></div></section>`;
pagedBoard($("#w"), "Wins").set(d.w); pagedBoard($("#p"), "Points").set(d.p);
