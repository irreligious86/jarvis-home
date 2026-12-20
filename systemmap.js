// Interactive system map and setup configurator.
// Tap: details of a part or a link. Hold: add or remove a device from the setup.
// The Linux PC is the fixed core of every setup. Chips, panel and configurator work
// without WebGL; the 3D scene is an extra loaded by lazy3d.js.
import { setup3d, themeColors, makeControls } from "./lazy3d.js?v=10";
import { NODES, LINKS, ROWS, FLOW_NAMES, CONNECT, REQUIRES, PRESETS, CONF } from "./systemmap-data.js?v=10";

const box = document.getElementById("map3d");
const chips = document.getElementById("map-chips");
const panel = document.getElementById("map-panel");
const legend = document.getElementById("map-legend");
const conf = document.getElementById("map-conf");
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const lang = () => (ROWS[document.documentElement.lang] ? document.documentElement.lang : "en");
const FLOW_VARS = { audio: "--warn", text: "--accent", tokens: "--ok", video: "--video", data: "--muted" };
const ST_COL = { on: "#3ddc84", can: "#ffd23f", no: "#5b616e" };

// ---- State -------------------------------------------------------------------
// Animation switches, shared with roadmap3d.js through window.jarvisOpts.
const opts = Object.assign({ flows: true, particles: true, rotate: true, stars: true, labels: true, detail: innerWidth >= 700 },
  JSON.parse(localStorage.getItem("map-opts") || "{}"));
window.jarvisOpts = opts;
let sel = null;            // { node: id } | { link: index } | null
const active = new Set();  // devices in the setup (the PC is implicit)
const hooks = new Set();   // the 3D scene subscribes here

const isOn = id => id === "pc" || active.has(id);
const configuring = () => active.size > 0;
function svcOn(id) {
  if (["wake", "stt", "tts"].includes(id)) return active.has("headset");
  if (id === "vision") return active.has("camera");
  return true;
}
function canJoin(id) {
  return (REQUIRES[id] || []).every(r => active.has(r)) &&
    CONNECT.some(([a, b]) => (a === id && isOn(b)) || (b === id && isOn(a)));
}
export function devState(id) {
  if (!configuring()) return "idle";
  const n = byId[id];
  if (n.kind === "core") return "on";
  if (n.kind === "svc") return svcOn(id) ? "on" : "no";
  return active.has(id) ? "on" : canJoin(id) ? "can" : "no";
}
function linkUsed(f, t) { return !(f === "ui" && t === "glasses" && active.has("neckband")); }
function linkState(i) {
  if (!configuring()) return "idle";
  const [f, t] = LINKS[i], sf = devState(f), st = devState(t);
  if (sf === "on" && st === "on") return linkUsed(f, t) ? "on" : "no";
  if ((sf === "on" && st === "can") || (st === "on" && sf === "can")) return "can";
  return "no";
}

function changed() { render(); hooks.forEach(f => f()); }
function select(s) { sel = s; changed(); }
function toggle(id) {
  const n = byId[id];
  if (!n || n.kind !== "sat") return;
  if (active.has(id)) {
    active.delete(id);
    Object.entries(REQUIRES).forEach(([dep, req]) => { if (req.includes(id)) active.delete(dep); });
  } else if (canJoin(id)) active.add(id);
  else return;
  if (navigator.vibrate) navigator.vibrate(25);
  changed();
}
function preset(set) { active.clear(); set.forEach(id => active.add(id)); changed(); }

// Hold-to-toggle, tap-to-select, without text selection or the context menu.
function longPress(el, onLong, onTap) {
  let timer = null, fired = false, x = 0, y = 0;
  el.addEventListener("pointerdown", e => {
    fired = false; x = e.clientX; y = e.clientY;
    timer = setTimeout(() => { timer = null; fired = true; onLong(); }, 500);
  });
  el.addEventListener("pointermove", e => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) { clearTimeout(timer); timer = null; } });
  el.addEventListener("pointerup", () => { if (timer) { clearTimeout(timer); timer = null; onTap(); } });
  el.addEventListener("pointercancel", () => { clearTimeout(timer); timer = null; });
  el.addEventListener("click", e => { if (e.detail === 0) onTap(); }); // keyboard
  el.addEventListener("contextmenu", e => e.preventDefault());
  return () => fired;
}

// ---- HTML part ---------------------------------------------------------------
function render() {
  const L = lang(), R = ROWS[L], K = CONF[L];
  chips.innerHTML = "";
  NODES.forEach(n => {
    const b = document.createElement("button");
    const on = sel && sel.node === n.id;
    b.type = "button"; b.className = `chip st-${devState(n.id)}` + (n.kind === "svc" ? " svc" : "") + (on ? " on" : "");
    b.textContent = n.name[L];
    longPress(b, () => toggle(n.id), () => select(on ? null : { node: n.id }));
    chips.append(b);
  });
  legend.innerHTML = Object.keys(FLOW_VARS)
    .map(k => `<span><i style="background:var(${FLOW_VARS[k]})"></i>${FLOW_NAMES[L][k]}</span>`).join("");

  // Animation switches.
  const tools = document.getElementById("map-tools");
  if (tools) {
    tools.innerHTML = Object.keys(opts).map(k =>
      `<button type="button" class="chip${opts[k] ? " on" : ""}" aria-pressed="${opts[k]}" data-opt="${k}">${K.opt[k]}</button>`).join("");
    tools.querySelectorAll("[data-opt]").forEach(b => b.addEventListener("click", () => {
      opts[b.dataset.opt] = !opts[b.dataset.opt];
      localStorage.setItem("map-opts", JSON.stringify(opts));
      changed();
    }));
  }

  // Configurator summary.
  const lines = [];
  if (!configuring()) lines.push(K.empty);
  else {
    lines.push(active.has("headset") ? K.voiceOn : K.voiceOff);
    lines.push(active.has("glasses") ? (active.has("neckband") ? K.dispWalk : K.dispDesk) : K.dispMon);
    lines.push(active.has("camera") ? K.visOn : K.visOff);
    const cl = ["neckband", "phone", "lt1", "lt2"].filter(id => active.has(id)).map(id => byId[id].name[L]);
    if (cl.length) lines.push(K.clients + cl.join(", "));
    lines.push(K.always);
  }
  const devs = ["pc", ...active].map(id => `<span class="chip small st-on">${byId[id].name[L]}</span>`).join(" ");
  conf.innerHTML = `<div class="panel-head"><h3>${K.title}</h3><button type="button" class="chip" id="conf-reset">${K.reset}</button></div>
    <p class="muted">${K.hint}</p><p>${devs}</p><ul class="conf-lines">${lines.map(l => `<li>${l}</li>`).join("")}</ul>
    <p class="muted">${K.presets}</p><div class="chips">${PRESETS.map(p => `<button type="button" class="chip" data-preset="${p.id}">${p.name[L]}</button>`).join("")}</div>`;
  conf.querySelector("#conf-reset").addEventListener("click", () => preset([]));
  conf.querySelectorAll("[data-preset]").forEach(b =>
    b.addEventListener("click", () => preset(PRESETS.find(p => p.id === b.dataset.preset).set)));

  // Roadmap "touches" chips.
  document.querySelectorAll(".touch[data-nodes]").forEach(el => {
    el.innerHTML = "";
    el.dataset.nodes.split(",").forEach(id => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip small"; b.textContent = byId[id].name[L];
      b.addEventListener("click", () => { select({ node: id }); document.getElementById("map").scrollIntoView({ behavior: "smooth" }); });
      el.append(b);
    });
  });

  // Detail panel.
  if (!sel) { panel.innerHTML = `<p class="muted">${R.open}</p>`; return; }
  const back = `<button type="button" class="chip" id="map-back">${R.back}</button>`;
  if (sel.link !== undefined) {
    const [f, t, type, proto, rate] = LINKS[sel.link];
    panel.innerHTML = `<div class="panel-head"><h3>${byId[f].name[L]} → ${byId[t].name[L]}</h3>${back}</div>
      <div class="table-wrap"><table><tr><th>${R.flow}</th><td><i class="dot" style="background:var(${FLOW_VARS[type]})"></i>${FLOW_NAMES[L][type]}</td></tr>
      <tr><th>${R.proto}</th><td>${proto}</td></tr><tr><th>${R.rate}</th><td>${rate}</td></tr></table></div>
      <p class="note">${R.rate}: ${R.est}</p>`;
    panel.querySelector("#map-back").addEventListener("click", () => select(null));
    return;
  }
  const n = byId[sel.node];
  const ms = document.querySelector(`#ms-${n.ms} .rm-title`);
  const via = CONNECT.filter(([a, b]) => a === n.id || b === n.id).map(([a, b, how]) => `${byId[a === n.id ? b : a].name[L]}: ${how}`);
  const rows = [[R.hw, n.hw], [R.vram, n.vram], [R.lat, n.lat], [K.via, via.join("<br>")]].filter(r => r[1]);
  let action = "";
  if (n.kind === "core") action = `<p class="muted">${K.core}</p>`;
  else if (n.kind === "sat") {
    const missing = (REQUIRES[n.id] || []).filter(r => !active.has(r)).map(r => byId[r].name[L]);
    action = active.has(n.id) ? `<button type="button" class="chip st-on" id="map-toggle-dev">${K.remove}</button>`
      : missing.length ? `<p class="muted">${K.needs}${missing.join(", ")}</p>`
      : `<button type="button" class="chip st-can" id="map-toggle-dev">${K.add}</button>`;
  }
  panel.innerHTML = `<div class="panel-head"><h3>${n.name[L]}</h3>${back}</div>
    <p>${n.role[L]}</p>${action}
    <div class="table-wrap"><table>${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join("")}
    <tr><th>${R.ms}</th><td><button type="button" class="chip small" id="map-ms">M${n.ms}: ${ms ? ms.textContent : ""}</button></td></tr></table></div>
    <p class="note">VRAM / ${R.lat}: ${R.est}</p>`;
  panel.querySelector("#map-back").addEventListener("click", () => select(n.kind === "svc" ? { node: "pc" } : null));
  const tg = panel.querySelector("#map-toggle-dev");
  if (tg) tg.addEventListener("click", () => toggle(n.id));
  panel.querySelector("#map-ms").addEventListener("click", () => {
    const li = document.getElementById("ms-" + n.ms);
    li.querySelector("details").open = true;
    li.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

if (box && chips && panel && conf) {
  const h = location.hash.match(/^#node=(\w+)/);
  if (h && byId[h[1]]) sel = { node: h[1] };
  render();
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  setup3d({ box, btn: document.getElementById("map-toggle"), note: document.getElementById("map-status"), key: "map3d", start });
}

// ---- 3D part -----------------------------------------------------------------
async function start(THREE, OrbitControls) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 3, 13);
  const controls = makeControls(OrbitControls, camera, renderer, box);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(4, 6, 8); scene.add(sun);

  const caseMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  const edgeMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 });

  // Detailed procedural models (models.js); each node has its own body and glow material.
  const { RoomEnvironment } = await import("./vendor/three/RoomEnvironment.js?v=10");
  const { makeModels } = await import("./models.js?v=10");
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const kits = {};
  function shape(n) {
    const bm = new THREE.MeshStandardMaterial({ metalness: 0.45, roughness: 0.4 });
    const gl = new THREE.MeshBasicMaterial();
    const lo = !opts.detail;
    const g = (kits[lo] || (kits[lo] = makeModels(THREE, lo))).build(n.shape, bm, gl, { caseMat, edgeMat });
    Object.assign(g.userData, { id: n.id, bm, gl });
    return g;
  }

  const objs = {}, svcs = NODES.filter(n => n.kind === "svc");
  function buildNodes() {
  NODES.forEach(n => {
    if (objs[n.id]) scene.remove(objs[n.id]);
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
  }
  buildNodes();

  // Links (tappable) and flowing particles.
  const P = 7, linkPos = new Float32Array(LINKS.length * 6), linkCol = new Float32Array(LINKS.length * 6);
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPos, 3));
  linkGeo.setAttribute("color", new THREE.BufferAttribute(linkCol, 3));
  const linkMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 });
  const linkObj = new THREE.LineSegments(linkGeo, linkMat);
  linkObj.userData.links = true;
  scene.add(linkObj);
  const fPos = new Float32Array(LINKS.length * P * 3), fCol = new Float32Array(LINKS.length * P * 3);
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  flowGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3));
  const flowObj = new THREE.Points(flowGeo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(flowObj);

  const sp = new Float32Array(500 * 3);
  for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 50;
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.05, transparent: true, opacity: 0.5 });
  const starObj = new THREE.Points(starGeo, starMat);
  scene.add(starObj);

  // Colours: theme colours when idle (dimmed), green / yellow / grey while building a setup.
  function applyColors() {
    const c = themeColors(THREE), bodyBase = c("--box").lerp(c("--muted"), 0.35), bg = c("--bg");
    const S = k => new THREE.Color(ST_COL[k]);
    caseMat.color = c("--accent"); starMat.color = c("--text");
    edgeMat.color = configuring() ? S("on") : c("--accent");
    NODES.forEach(n => {
      const { bm, gl } = objs[n.id].userData, st = devState(n.id);
      const base = n.kind === "sat" ? c("--ok") : n.cpu || n.id === "cpu" ? c("--accent") : c("--warn");
      gl.color = st === "idle" ? base.lerp(c("--box"), 0.45) : S(st);
      bm.color = st === "no" ? bodyBase.clone().lerp(bg, 0.6) : bodyBase.clone();
    });
    LINKS.forEach(([, , type], i) => {
      const st = linkState(i), tc = c(FLOW_VARS[type]);
      const line = st === "idle" ? tc.clone().multiplyScalar(0.45) : S(st).multiplyScalar(st === "no" ? 0.5 : 1);
      const dot = st === "idle" ? tc.clone().multiplyScalar(0.6) : st === "on" ? tc : st === "can" ? S("can").multiplyScalar(0.35) : new THREE.Color(0);
      for (let k = 0; k < 2; k++) linkCol.set([line.r, line.g, line.b], i * 6 + k * 3);
      for (let p = 0; p < P; p++) fCol.set([dot.r, dot.g, dot.b], (i * P + p) * 3);
    });
    linkGeo.attributes.color.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true;
  }
  new MutationObserver(applyColors).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Labels: tap = details, hold = add/remove the device.
  const labels = {};
  NODES.forEach(n => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "rm-label" + (n.kind === "svc" ? " svc" : "");
    longPress(b, () => toggle(n.id), () => select({ node: n.id }));
    box.append(b); labels[n.id] = b;
  });
  const setLabelText = () => { const L = lang(); NODES.forEach(n => { labels[n.id].textContent = n.name[L]; }); };
  setLabelText();
  new MutationObserver(setLabelText).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // Picking on the canvas: tap, double tap (reset view), hold (configurator).
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  ray.params.Line.threshold = 0.12;
  function pick(x, y) {
    const r = box.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(scene.children, true).find(h => (h.object.isMesh && h.object.visible) || h.object.userData.links);
    if (!hit) return null;
    if (hit.object.userData.links) return { link: Math.floor(hit.index / 2) };
    let o = hit.object;
    while (o && !o.userData.id) o = o.parent;
    return o ? { node: o.userData.id } : null;
  }
  const el = renderer.domElement;
  let down = null, holdTimer = null, held = false, lastTap = 0;
  el.addEventListener("contextmenu", e => e.preventDefault());
  el.addEventListener("pointerdown", e => {
    down = [e.clientX, e.clientY]; held = false;
    holdTimer = setTimeout(() => {
      holdTimer = null; held = true;
      const p = pick(down[0], down[1]);
      if (p && p.node) toggle(p.node);
    }, 500);
  });
  el.addEventListener("pointermove", e => {
    if (holdTimer && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) { clearTimeout(holdTimer); holdTimer = null; }
  });
  el.addEventListener("pointerup", e => {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (held || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; // hold or drag
    const now = performance.now();
    if (now - lastTap < 300) { lastTap = 0; select(null); return; } // double tap: reset the view
    lastTap = now;
    const p = pick(e.clientX, e.clientY);
    if (p) select(p);
    else select(sel && sel.node && byId[sel.node].kind === "svc" ? { node: "pc" } : null);
  });

  // Camera: OrbitControls for the user, smooth flights to the selection.
  const wantPos = new THREE.Vector3(), wantTo = new THREE.Vector3(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let isOpen = false, flying = false, busyUntil = 0;
  controls.addEventListener("start", () => { flying = false; busyUntil = Infinity; });
  controls.addEventListener("end", () => { busyUntil = performance.now() + 4000; });
  let builtDetail = opts.detail;
  hooks.add(() => {
    if (builtDetail !== opts.detail) { builtDetail = opts.detail; buildNodes(); }
    const s = sel && sel.node && byId[sel.node];
    isOpen = !!s && (s.id === "pc" || s.kind === "svc");
    flying = true; applyColors();
  });
  applyColors();

  function want() {
    const s = sel && sel.node && byId[sel.node];
    if (sel && sel.link !== undefined) {
      const [f, t] = LINKS[sel.link];
      objs[f].getWorldPosition(a); objs[t].getWorldPosition(b);
      wantTo.copy(a).lerp(b, 0.5); wantPos.copy(wantTo).add(v.set(0, 1.2, 4.5));
    } else if (!s) { wantPos.set(0, 3, 13); wantTo.set(0, 0, 0); }
    else if (s.id === "pc") { wantPos.set(0, 0.5, 8); wantTo.set(0, 0, 0); }
    else if (s.kind === "svc") { objs[s.id].getWorldPosition(wantTo); wantPos.copy(wantTo).add(v.set(0, 0.3, 3.2)); }
    else {
      objs[s.id].getWorldPosition(wantTo);
      wantPos.copy(wantTo).add(v.copy(wantTo).setY(0).normalize().multiplyScalar(3.2)).add(v.set(0, 1, 0));
    }
  }

  new ResizeObserver(() => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }).observe(box);

  function tick(time) {
    const caseObj = objs.pc;
    linkObj.visible = opts.flows; flowObj.visible = opts.particles; starObj.visible = opts.stars;
    svcs.forEach(n => {
      const o = objs[n.id];
      o.position.lerp(isOpen ? o.userData.ring : o.userData.home, 0.08);
      o.scale.lerp(v.setScalar(isOpen ? (sel && sel.node === n.id ? 1.25 : 1) : 0.55), 0.1);
      o.rotation.y = isOpen ? Math.sin(time * 0.001 + n.ring) * 0.25 : 0;
    });
    caseObj.children.forEach(ch => { if (ch.userData.caseFace) ch.visible = !isOpen; });
    edgeMat.opacity += ((isOpen ? 0.2 : 0.9) - edgeMat.opacity) * 0.1;
    caseObj.userData.fan.rotation.z = time * 0.004;

    NODES.forEach(n => {
      if (n.kind !== "sat") return;
      const o = objs[n.id], st = devState(n.id);
      o.position.y = n.pos[1] + Math.sin(time * 0.0012 + n.pos[0]) * 0.12;
      o.rotation.y = Math.sin(time * 0.0006 + n.pos[2]) * 0.5;
      const base = st === "no" ? 0.85 : st === "on" ? 1.1 : 1;
      o.scale.setScalar(sel && sel.node === n.id ? base * 1.2 + Math.sin(time * 0.006) * 0.05 : base);
    });

    if (flying) {
      want();
      camera.position.lerp(wantPos, 0.06); controls.target.lerp(wantTo, 0.08);
      if (camera.position.distanceTo(wantPos) < 0.05 && controls.target.distanceTo(wantTo) < 0.05) flying = false;
    }
    controls.autoRotate = opts.rotate && !sel && !flying && performance.now() > busyUntil;
    controls.update();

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
    linkGeo.computeBoundingSphere();

    NODES.forEach(n => {
      const lb = labels[n.id], show = opts.labels && (n.kind !== "svc" ? !(isOpen && n.id === "pc") : isOpen);
      objs[n.id].getWorldPosition(v); v.project(camera);
      const vis = show && v.z < 1;
      lb.hidden = !vis;
      if (vis) {
        lb.style.left = ((v.x + 1) / 2) * box.clientWidth + "px";
        lb.style.top = ((1 - v.y) / 2) * box.clientHeight + "px";
        lb.classList.toggle("on", !!sel && sel.node === n.id);
        lb.dataset.st = devState(n.id);
      }
    });
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? tick : null)).observe(box);
}
