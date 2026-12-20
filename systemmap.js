// Interactive system map: the PC with its services inside, the devices around it,
// and animated data flows. The chips and the detail panel work without WebGL too;
// the 3D scene is an extra loaded by lazy3d.js.
import { setup3d, themeColors } from "./lazy3d.js?v=8";
import { NODES, LINKS, ROWS, FLOW_NAMES } from "./systemmap-data.js?v=8";

const box = document.getElementById("map3d");
const chips = document.getElementById("map-chips");
const panel = document.getElementById("map-panel");
const legend = document.getElementById("map-legend");
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const lang = () => (ROWS[document.documentElement.lang] ? document.documentElement.lang : "en");
const FLOW_VARS = { audio: "--warn", text: "--accent", tokens: "--ok", video: "--video", data: "--muted" };

let selected = null;
const hooks = new Set(); // the 3D scene subscribes here

function select(id) {
  selected = id && byId[id] ? id : null;
  render();
  hooks.forEach(f => f(selected));
}

function render() {
  const L = lang(), R = ROWS[L];
  chips.innerHTML = "";
  NODES.forEach(n => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (n.kind === "svc" ? " svc" : "") + (n.id === selected ? " on" : "");
    b.textContent = n.name[L];
    b.addEventListener("click", () => select(n.id === selected ? null : n.id));
    chips.append(b);
  });
  legend.innerHTML = Object.keys(FLOW_VARS)
    .map(k => `<span><i style="background:var(${FLOW_VARS[k]})"></i>${FLOW_NAMES[L][k]}</span>`).join("");
  document.querySelectorAll(".touch[data-nodes]").forEach(el => {
    el.innerHTML = "";
    el.dataset.nodes.split(",").forEach(id => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip small"; b.textContent = byId[id].name[L];
      b.addEventListener("click", () => { select(id); document.getElementById("map").scrollIntoView({ behavior: "smooth" }); });
      el.append(b);
    });
  });
  if (!selected) { panel.innerHTML = `<p class="muted">${R.open}</p>`; return; }
  const n = byId[selected];
  const ms = document.querySelector(`#ms-${n.ms} .rm-title`);
  const rows = [[R.hw, n.hw], [R.vram, n.vram], [R.lat, n.lat]].filter(r => r[1]);
  panel.innerHTML = `<div class="panel-head"><h3>${n.name[L]}</h3><button type="button" class="chip" id="map-back">${R.back}</button></div>
    <p>${n.role[L]}</p>
    <div class="table-wrap"><table>${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join("")}
    <tr><th>${R.ms}</th><td><button type="button" class="chip small" id="map-ms">M${n.ms}: ${ms ? ms.textContent : ""}</button></td></tr></table></div>
    <p class="note">VRAM / ${R.lat}: ${R.est}</p>`;
  panel.querySelector("#map-back").addEventListener("click", () => select(n.kind === "svc" ? "pc" : null));
  panel.querySelector("#map-ms").addEventListener("click", () => {
    const li = document.getElementById("ms-" + n.ms);
    li.querySelector("details").open = true;
    li.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

if (box && chips && panel) {
  render();
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  setup3d({ box, btn: document.getElementById("map-toggle"), note: document.getElementById("map-status"), key: "map3d", start });
}

function start(THREE) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 6, 8); scene.add(sun);

  // Shared materials, recoloured by applyTheme().
  const body = new THREE.MeshStandardMaterial({ metalness: 0.35, roughness: 0.55, flatShading: true });
  const glow = { cpu: new THREE.MeshBasicMaterial(), gpu: new THREE.MeshBasicMaterial(), sat: new THREE.MeshBasicMaterial() };
  const caseMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  const edgeMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 });

  const B = (w, h, d, m = body) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const C = (r, h, m = body, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  function shape(n) {
    const g = new THREE.Group(), gl = n.kind === "sat" ? glow.sat : n.cpu || n.id === "cpu" ? glow.cpu : glow.gpu;
    switch (n.shape) {
      case "case": {
        const f = B(2.6, 3, 1.5, caseMat); f.userData.caseFace = true; g.add(f);
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(f.geometry), edgeMat));
        const fan = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 6, 24), glow.cpu);
        g.add(at(fan, 0.85, 1.05, 0.76)); g.userData.fan = fan;
        break;
      }
      case "gpu": g.add(B(1.3, 0.14, 0.5)); [-0.32, 0.32].forEach(x => { const c = C(0.17, 0.05, gl, 16); g.add(at(c, x, -0.09, 0)); }); g.add(at(B(1.2, 0.02, 0.04, gl), 0, 0.08, 0.24)); break;
      case "chip": g.add(B(0.45, 0.06, 0.45)); g.add(at(B(0.25, 0.05, 0.25, gl), 0, 0.05, 0)); break;
      case "module": g.add(B(0.5, 0.3, 0.3)); g.add(at(B(0.38, 0.06, 0.01, gl), 0, 0.05, 0.155)); break;
      case "disk": [0, 0.11, 0.22].forEach(y => g.add(at(C(0.22, 0.08, body, 16), 0, y - 0.11, 0))); g.add(at(C(0.23, 0.015, gl, 16), 0, 0.15, 0)); break;
      case "screen": g.add(B(0.6, 0.38, 0.04)); g.add(at(B(0.52, 0.3, 0.01, gl), 0, 0, 0.025)); break;
      case "headset": {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 20, Math.PI), body); g.add(band);
        [-0.45, 0.45].forEach(x => { const cup = C(0.16, 0.12, body, 14); cup.rotation.z = Math.PI / 2; g.add(at(cup, x, 0, 0)); g.add(at(C(0.1, 0.13, gl, 14), x, 0, 0).rotateZ(Math.PI / 2)); });
        break;
      }
      case "camera": g.add(B(0.6, 0.4, 0.35)); { const l = C(0.13, 0.18, gl, 16); l.rotation.x = Math.PI / 2; g.add(at(l, 0, 0, 0.25)); } g.add(at(B(0.2, 0.2, 0.2), 0, -0.3, 0)); break;
      case "glasses": [-0.3, 0.3].forEach(x => { g.add(at(B(0.5, 0.24, 0.07), x, 0, 0)); g.add(at(B(0.42, 0.17, 0.01, gl), x, 0, 0.04)); }); g.add(at(B(0.12, 0.04, 0.05), 0, 0.06, 0)); [-0.56, 0.56].forEach(x => g.add(at(B(0.04, 0.04, 0.8), x, 0.04, -0.4))); break;
      case "neckband": { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 28, Math.PI * 1.4), body); t.rotation.x = Math.PI / 2; t.rotation.z = Math.PI * 0.8; g.add(t); g.add(at(B(0.12, 0.05, 0.12, gl), 0, 0.08, 0.55)); break; }
      case "phone": g.add(B(0.42, 0.85, 0.05)); g.add(at(B(0.36, 0.76, 0.01, gl), 0, 0, 0.03)); break;
      case "laptop": g.add(B(0.95, 0.05, 0.62)); { const s = new THREE.Group(); s.add(at(B(0.95, 0.6, 0.04), 0, 0.3, 0)); s.add(at(B(0.86, 0.5, 0.01, gl), 0, 0.3, 0.025)); s.rotation.x = -0.25; g.add(at(s, 0, 0.02, -0.31)); } break;
    }
    g.userData.id = n.id;
    return g;
  }

  // Build nodes. Services sit inside the case (closed) or on a ring in front of it (open).
  const objs = {}, svcs = NODES.filter(n => n.kind === "svc");
  NODES.forEach(n => {
    const o = shape(n);
    o.userData.home = new THREE.Vector3(...n.pos);
    if (n.kind === "svc") {
      const a = (n.ring / svcs.length) * Math.PI * 2 + Math.PI / 2;
      o.userData.ring = new THREE.Vector3(Math.cos(a) * 3, Math.sin(a) * 2.1, 0.4);
      o.scale.setScalar(0.55);
    }
    o.position.copy(o.userData.home);
    scene.add(o); objs[n.id] = o;
  });

  // Links and flowing particles (one geometry each, updated every frame).
  const P = 7, linkPos = new Float32Array(LINKS.length * 6), linkCol = new Float32Array(LINKS.length * 6);
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPos, 3));
  linkGeo.setAttribute("color", new THREE.BufferAttribute(linkCol, 3));
  scene.add(new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35 })));
  const fPos = new Float32Array(LINKS.length * P * 3), fCol = new Float32Array(LINKS.length * P * 3);
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  flowGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3));
  scene.add(new THREE.Points(flowGeo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));

  const sp = new Float32Array(500 * 3);
  for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 50;
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.05, transparent: true, opacity: 0.5 });
  scene.add(new THREE.Points(starGeo, starMat));

  function applyTheme() {
    const c = themeColors(THREE);
    body.color = c("--box").lerp(c("--muted"), 0.35);
    caseMat.color = c("--accent"); edgeMat.color = c("--accent"); starMat.color = c("--text");
    glow.cpu.color = c("--accent"); glow.gpu.color = c("--warn"); glow.sat.color = c("--ok");
    LINKS.forEach(([, , type], i) => {
      const col = c(FLOW_VARS[type]);
      for (let k = 0; k < 2; k++) linkCol.set([col.r, col.g, col.b], i * 6 + k * 3);
      for (let p = 0; p < P; p++) fCol.set([col.r, col.g, col.b], (i * P + p) * 3);
    });
    linkGeo.attributes.color.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true;
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Labels.
  const labels = {};
  NODES.forEach(n => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "rm-label" + (n.kind === "svc" ? " svc" : "");
    b.addEventListener("click", e => { e.stopPropagation(); select(n.id); });
    box.append(b); labels[n.id] = b;
  });
  const setLabelText = () => { const L = lang(); NODES.forEach(n => { labels[n.id].textContent = n.name[L]; }); };
  setLabelText();
  new MutationObserver(setLabelText).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // Picking: tap a part to select it, tap empty space to go back.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; // a drag or scroll, not a tap
    const r = box.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(scene.children, true).find(h => h.object.isMesh && h.object.visible);
    let o = hit && hit.object;
    while (o && !o.userData.id) o = o.parent;
    if (o) select(o.userData.id);
    else select(selected && byId[selected].kind === "svc" ? "pc" : null);
  });

  const camPos = new THREE.Vector3(0, 3, 13), camTo = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantTo = new THREE.Vector3();
  let isOpen = false;
  hooks.add(id => { isOpen = !!id && (id === "pc" || byId[id].kind === "svc"); });
  hooks.forEach(f => f(selected));

  new ResizeObserver(() => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }).observe(box);

  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const caseObj = objs.pc;
  function tick(time) {
    // Open or close the PC.
    svcs.forEach(n => {
      const o = objs[n.id];
      o.position.lerp(isOpen ? o.userData.ring : o.userData.home, 0.08);
      const s = isOpen ? (n.id === selected ? 1.25 : 1) : 0.55;
      o.scale.lerp(v.setScalar(s), 0.1);
      o.rotation.y = isOpen ? Math.sin(time * 0.001 + n.ring) * 0.25 : 0;
    });
    caseObj.children.forEach(ch => { if (ch.userData.caseFace) ch.visible = !isOpen; });
    edgeMat.opacity += ((isOpen ? 0.2 : 0.9) - edgeMat.opacity) * 0.1;
    caseObj.userData.fan.rotation.z = time * 0.004;

    // Devices float and the selected one pulses.
    NODES.forEach(n => {
      if (n.kind !== "sat") return;
      const o = objs[n.id];
      o.position.y = n.pos[1] + Math.sin(time * 0.0012 + n.pos[0]) * 0.12;
      o.rotation.y = Math.sin(time * 0.0006 + n.pos[2]) * 0.5;
      o.scale.setScalar(n.id === selected ? 1.25 + Math.sin(time * 0.006) * 0.05 : 1);
    });

    // Camera: slow orbit in overview, fly to the selection otherwise.
    const sel = selected && byId[selected];
    if (!sel) {
      const ang = time * 0.00008;
      wantPos.set(Math.sin(ang) * 13, 3 + Math.sin(time * 0.0002), Math.cos(ang) * 13); wantTo.set(0, 0, 0);
    } else if (sel.id === "pc") {
      wantPos.set(0, 0.5, 8); wantTo.set(0, 0, 0);
    } else if (sel.kind === "svc") {
      objs[sel.id].getWorldPosition(wantTo); wantPos.copy(wantTo).add(v.set(0, 0.3, 3.2));
    } else {
      objs[sel.id].getWorldPosition(wantTo);
      wantPos.copy(wantTo).add(v.copy(wantTo).setY(0).normalize().multiplyScalar(3.2)).add(v.set(0, 1, 0));
    }
    camPos.lerp(wantPos, 0.05); camTo.lerp(wantTo, 0.07);
    camera.position.copy(camPos); camera.lookAt(camTo);

    // Links and particles.
    LINKS.forEach(([from, to], i) => {
      objs[from].getWorldPosition(a); objs[to].getWorldPosition(b);
      linkPos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
      for (let p = 0; p < P; p++) {
        const f = (time * 0.00035 + p / P + i * 0.13) % 1;
        v.copy(a).lerp(b, f);
        fPos.set([v.x, v.y, v.z], (i * P + p) * 3);
      }
    });
    linkGeo.attributes.position.needsUpdate = true; flowGeo.attributes.position.needsUpdate = true;

    // Labels: devices and the PC always, services only when the PC is open.
    NODES.forEach(n => {
      const lb = labels[n.id], show = n.kind !== "svc" ? !(isOpen && n.id === "pc") : isOpen;
      objs[n.id].getWorldPosition(v); v.project(camera);
      const visible = show && v.z < 1;
      lb.hidden = !visible;
      if (visible) {
        lb.style.left = ((v.x + 1) / 2) * box.clientWidth + "px";
        lb.style.top = ((1 - v.y) / 2) * box.clientHeight + "px";
        lb.classList.toggle("on", n.id === selected);
      }
    });
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? tick : null)).observe(box);
}
