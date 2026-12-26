// Overview page: the roadmap's "touches" chips link to the part on the 3D page.
import { NODES } from "./systemmap-data.js?v=14";

const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
function render() {
  const L = byId.pc.name[document.documentElement.lang] ? document.documentElement.lang : "en";
  document.querySelectorAll(".touch[data-nodes]").forEach(el => {
    el.innerHTML = el.dataset.nodes.split(",")
      .map(id => `<a class="chip small" href="3d.html#node=${id}">${byId[id].name[L]}</a>`).join("");
  });
}
render();
new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
