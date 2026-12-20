// Interactive system map and setup configurator.
// Tap: details of a part or a link. Hold: add or remove a device from the setup.
// The Linux PC is the fixed core of every setup. Chips, panel and configurator work
// without WebGL; the 3D scene is an extra loaded by lazy3d.js.
import { setup3d, themeColors, makeControls, makeFullscreen, reduce } from "./lazy3d.js?v=13";
import { makePulseMaterial } from "./pulses.js?v=13";
// Reduced motion only stills the scene when the user hasn't switched 3D on themselves with the button:
// the button is how 3D starts at all under "reduce", so pressing it means they want it animated.
const still = () => reduce && localStorage.getItem("map3d") !== "on";
import { NODES, LINKS, ROWS, FLOW_NAMES, CONNECT, REQUIRES, PRESETS, CONF } from "./systemmap-data.js?v=13";

const box = document.getElementById("map3d");
const chips = document.getElementById("map-chips");
const panel = document.getElementById("map-panel");
const legend = document.getElementById("map-legend");
const conf = document.getElementById("map-conf");
const stage = document.getElementById("map-stage");
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const lang = () => (ROWS[document.documentElement.lang] ? document.documentElement.lang : "en");
const FLOW_VARS = { audio: "--warn", text: "--accent", tokens: "--ok", video: "--video", data: "--muted" };
const ST_COL = { on: "#3ddc84", can: "#ffd23f", no: "#5b616e" };

// ---- State -------------------------------------------------------------------
// Animation switches, shared with roadmap3d.js through window.jarvisOpts.
const opts = Object.assign({ flows: true, particles: true, rotate: true, fans: true, stars: true, labels: true, detail: innerWidth >= 700 },
  JSON.parse(localStorage.getItem("map-opts") || "{}"));
window.jarvisOpts = opts;
let sel = null;            // { node: id } | { link: index } | null
const active = new Set();  // devices in the setup (the PC is implicit)
const hooks = new Set();   // the 3D scene subscribes here
let leaveFs = () => {};    // set by the 3D scene: leaves full screen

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
function select(s) {
  sel = s; changed();
  if (s && stage && stage.classList.contains("fs")) panel.scrollIntoView({ block: "nearest" }); // details are in the full-screen sheet
}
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
    leaveFs();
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // the output is sRGB by default
  renderer.toneMappingExposure = 1.15;
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0, 12, 46); // depth: far parts sink into the background colour
  const camera = new THREE.PerspectiveCamera(50, 1, 0.25, 100);
  camera.position.set(0, 3, 13);
  const controls = makeControls(OrbitControls, camera, renderer, box);
  // Light: the room environment for reflections, a key light, and a rim light in the theme's accent colour.
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(4, 6, 8); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffffff, 1.6); rim.position.set(-5, 3, -7); scene.add(rim);
  const { RoomEnvironment } = await import("./vendor/three/RoomEnvironment.js?v=13");
  const { makeModels } = await import("./models.js?v=13");
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // Soft blob under each device: a contact shadow on light themes, a faint pool of light on dark ones.
  const blob = document.createElement("canvas");
  blob.width = blob.height = 64;
  const bctx = blob.getContext("2d"), grad = bctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.5, "rgba(255,255,255,.4)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  bctx.fillStyle = grad; bctx.fillRect(0, 0, 64, 64);
  const blobTex = new THREE.CanvasTexture(blob);
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false });
  // The same blob as a sprite: a halo behind a device in the setup, and the glow of the webcam's LED.
  function glowSprite(size, color = 0xffffff) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: blobTex, color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    sp.scale.setScalar(size);
    sp.raycast = () => {}; // never picked
    return sp;
  }
  const blobGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

  // Procedural models (models.js) in two levels of detail; each node has its own glow material.
  // Both sets are built once and swapped by the "detailed models" switch.
  const svcs = NODES.filter(n => n.kind === "svc"), sats = NODES.filter(n => n.kind === "sat"), sets = {};
  let objs, blinks;
  function buildNodes() {
    const lo = !opts.detail;
    if (objs) NODES.forEach(n => scene.remove(objs[n.id]));
    if (!sets[lo]) {
      const kit = makeModels(THREE, lo);
      sets[lo] = {};
      NODES.forEach(n => {
        const gl = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
        const o = kit.build(n.shape, gl);
        Object.assign(o.userData, { id: n.id, gl, home: new THREE.Vector3(...n.pos), glTo: new THREE.Color(), dim: -1, dimTo: 0, haloTo: 0 });
        if (n.kind !== "svc") o.add(o.userData.halo = glowSprite(o.userData.foot[0] * 3.4));
        if (o.userData.blink) {
          o.userData.blink.glow = glowSprite(0.2, 0x2f7dff);
          o.userData.blink.glow.material.blending = THREE.AdditiveBlending;
          o.userData.blink.glow.position.set(...o.userData.blink.at);
          o.add(o.userData.blink.glow);
        }
        if (n.kind === "svc") {
          const a = (n.ring / svcs.length) * Math.PI * 2 + Math.PI / 2;
          o.userData.ring = new THREE.Vector3(Math.cos(a) * 3, Math.sin(a) * 2.1, 0.4);
          o.scale.setScalar(n.hs || 0.55);
        } else if (n.kind === "sat") {
          const sh = new THREE.Mesh(blobGeo, blobMat), [r, y] = o.userData.foot;
          sh.position.y = y - 0.12; sh.scale.setScalar(r * 1.3);
          sh.raycast = () => {}; // never picked
          o.add(sh);
        }
        o.position.copy(o.userData.home);
        sets[lo][n.id] = o;
      });
    }
    objs = sets[lo];
    blinks = NODES.filter(n => objs[n.id].userData.blink);
    NODES.forEach(n => scene.add(objs[n.id]));
  }
  buildNodes();

  // Links (tappable) and flowing particles.
  // Each link carries PULSES glowing pulses, each drawn as a head and a fading tail of TRAIL points.
  const PULSES = 4, TRAIL = 6, P = PULSES * TRAIL, linkPos = new Float32Array(LINKS.length * 6), linkCol = new Float32Array(LINKS.length * 6);
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPos, 3));
  linkGeo.setAttribute("color", new THREE.BufferAttribute(linkCol, 3));
  const linkMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, toneMapped: false });
  const linkObj = new THREE.LineSegments(linkGeo, linkMat);
  linkObj.userData.links = true;
  scene.add(linkObj);
  const fPos = new Float32Array(LINKS.length * P * 3), fCol = new Float32Array(LINKS.length * P * 3);
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  flowGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3));
  const fFade = new Float32Array(LINKS.length * P), fKind = new Float32Array(LINKS.length * P);
  const wireless = LINKS.map(l => /Bluetooth|Wi-Fi/.test(l[3]) ? 1 : 0);
  for (let i = 0; i < LINKS.length; i++) for (let p = 0; p < P; p++) {
    fFade[i * P + p] = Math.pow(1 - (p % TRAIL) / TRAIL, 1.6);
    fKind[i * P + p] = wireless[i];
  }
  flowGeo.setAttribute("aFade", new THREE.BufferAttribute(fFade, 1));
  flowGeo.setAttribute("aKind", new THREE.BufferAttribute(fKind, 1));
  const pulseMat = makePulseMaterial(THREE, 0.28);
  const flowObj = new THREE.Points(flowGeo, pulseMat);
  flowObj.frustumCulled = false; // positions move every frame; the initial bounding sphere is stale
  scene.add(flowObj);

  const sp = new Float32Array(500 * 3);
  for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 50;
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.05, transparent: true, opacity: 0.5, toneMapped: false });
  const starObj = new THREE.Points(starGeo, starMat);
  scene.add(starObj);

  // Colours: the glow follows the theme when idle (dimmed) and turns green / yellow / grey while
  // building a setup; the bodies keep their real colours and fade into the background when greyed out.
  // Everything set here is a target: tick() eases the scene towards it, so a change of state is a short fade.
  const stOf = {}; // device states, refreshed on every change so the render loop only reads them
  const linkTo = new Float32Array(linkCol.length), fTo = new Float32Array(fCol.length), bgCol = new THREE.Color();
  let tween = 0;   // frames of colour easing left
  // With something selected, only it and what belongs to it stay in full colour.
  function focused(id) {
    if (!sel) return true;
    if (sel.link !== undefined) return id === LINKS[sel.link][0] || id === LINKS[sel.link][1];
    return id === sel.node || (byId[sel.node].kind !== "sat" && byId[id].kind !== "sat");
  }
  function applyColors() {
    const c = themeColors(THREE), bg = c("--bg"), dark = bg.r + bg.g + bg.b < 1.5;
    const S = k => new THREE.Color(ST_COL[k]);
    bgCol.copy(bg); scene.fog.color.copy(bg);
    starMat.color = c("--text"); rim.color = c("--accent");
    blobMat.color = dark ? c("--accent") : new THREE.Color(0);
    blobMat.opacity = dark ? 0.14 : 0.3;
    NODES.forEach(n => {
      const u = objs[n.id].userData, st = stOf[n.id] = devState(n.id), foc = focused(n.id), picked = !!sel && sel.node === n.id;
      labels[n.id].dataset.st = st;
      labels[n.id].classList.toggle("dim", !foc);
      const base = n.kind === "sat" ? c("--ok") : n.cpu || n.id === "cpu" ? c("--accent") : c("--warn");
      u.glTo.copy(st === "idle" ? base.lerp(c("--box"), 0.45) : S(st));
      if (!foc) u.glTo.lerp(bg, 0.5);
      u.dimTo = Math.max(st === "no" ? 0.6 : 0, foc ? 0 : 0.45);
      if (u.halo) {
        u.halo.material.color.copy(picked ? c("--accent") : S(st === "can" ? "can" : "on"));
        u.halo.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
        u.haloTo = (picked ? 0.5 : st === "on" ? 0.3 : st === "can" ? 0.1 : 0) * (n.kind === "core" ? 0.6 : 1);
      }
      if (u.dim < 0) { u.dim = u.dimTo; u.gl.color.copy(u.glTo); } // a model that was just built starts at its target
    });
    LINKS.forEach(([f, t, type], i) => {
      const st = linkState(i), tc = c(FLOW_VARS[type]);
      const dimK = !sel || sel.link === i || f === sel.node || t === sel.node || (focused(f) && focused(t)) ? 1 : 0.3;
      const line = st === "idle" ? tc.clone().multiplyScalar(0.45) : S(st).multiplyScalar(st === "no" ? 0.5 : 1);
      const dot = st === "idle" ? tc.clone().multiplyScalar(0.6) : st === "on" ? tc : st === "can" ? S("can").multiplyScalar(0.35) : new THREE.Color(0);
      line.lerp(bg, 1 - dimK); dot.multiplyScalar(dimK); // out of focus: the line sinks into the background
      for (let k = 0; k < 2; k++) linkTo.set([line.r, line.g, line.b], i * 6 + k * 3);
      for (let p = 0; p < P; p++) fTo.set([dot.r, dot.g, dot.b], (i * P + p) * 3);
    });
    tween = still() ? 1 : 45;
  }
  // One step of the fade towards the targets; the last step lands on them exactly.
  function easeColors() {
    const k = --tween ? 0.14 : 1;
    for (let i = 0; i < NODES.length; i++) {
      const u = objs[NODES[i].id].userData;
      u.gl.color.lerp(u.glTo, k);
      u.dim += (u.dimTo - u.dim) * k;
      for (let j = 0; j < u.mats.length; j++) u.mats[j].color.copy(u.mats[j].userData.base).lerp(bgCol, u.dim);
      if (u.halo) u.halo.material.opacity += (u.haloTo - u.halo.material.opacity) * k;
    }
    for (let i = 0; i < linkCol.length; i++) linkCol[i] += (linkTo[i] - linkCol[i]) * k;
    for (let i = 0; i < fCol.length; i++) fCol[i] += (fTo[i] - fCol[i]) * k;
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

  // Camera: OrbitControls for the user, eased flights (0.9 s, ease in and out) to the selection.
  const wantPos = new THREE.Vector3(), wantTo = new THREE.Vector3(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const fromPos = new THREE.Vector3(), fromTo = new THREE.Vector3();
  let isOpen = false, flying = false, flyT0 = -1, busyUntil = 0;
  controls.addEventListener("start", () => { flying = false; busyUntil = Infinity; });
  controls.addEventListener("end", () => { busyUntil = performance.now() + 4000; });
  let builtDetail = opts.detail;
  hooks.add(() => {
    if (builtDetail !== opts.detail) { builtDetail = opts.detail; buildNodes(); resize(); }
    const s = sel && sel.node && byId[sel.node];
    isOpen = !!s && (s.id === "pc" || s.kind === "svc");
    flying = true; flyT0 = -1; applyColors();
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

  // Fires for every size change: window resize, rotation, entering and leaving full screen.
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, opts.detail ? 2 : 1.5));
    renderer.setSize(w, h);
    pulseMat.uniforms.uScale.value = renderer.domElement.height / 2;
    camera.aspect = w / h;
    camera.fov = w < h ? Math.min(90, Math.atan(Math.tan(Math.PI * 25 / 180) * h / w) * 360 / Math.PI) : 50; // keep the width in view on tall screens
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box);

  // Full screen: gestures go to the scene there, so explore mode is on until you leave.
  let explored = false;
  leaveFs = makeFullscreen(stage || box, box, on => {
    if (on) explored = controls.enabled;
    controls.setMode(on || explored);
  });

  function tick(time) {
    const pc = objs.pc.userData;
    linkObj.visible = opts.flows; flowObj.visible = opts.particles; starObj.visible = opts.stars;
    for (let i = 0; i < pc.hide.length; i++) pc.hide[i].visible = !isOpen; // glass and hoses
    for (let i = 0; i < svcs.length; i++) {
      const n = svcs[i], o = objs[n.id];
      o.position.lerp(isOpen ? o.userData.ring : o.userData.home, 0.08);
      o.scale.lerp(v.setScalar(isOpen ? (n.rs || 1) * (sel && sel.node === n.id ? 1.25 : 1) : n.hs || 0.55), 0.1);
      o.rotation.y = isOpen ? Math.sin(time * 0.001 + n.ring) * 0.25 : 0;
      o.rotation.x += ((isOpen ? n.rx || 0 : 0) - o.rotation.x) * 0.1;
    }
    if (opts.fans) for (let i = 0; i < NODES.length; i++) {
      const spin = objs[NODES[i].id].userData.spin;
      for (let j = 0; j < spin.length; j++) spin[j].rotation.z = time * 0.006;
    }

    for (let i = 0; i < sats.length; i++) {
      const n = sats[i], o = objs[n.id], st = stOf[n.id];
      o.position.y = n.pos[1] + Math.sin(time * 0.0012 + n.pos[0]) * 0.12;
      o.rotation.y = Math.sin(time * 0.0006 + n.pos[2]) * 0.5;
      const base = st === "no" ? 0.85 : st === "on" ? 1.1 : 1;
      o.scale.setScalar(o.scale.x + ((sel && sel.node === n.id ? base * 1.2 + Math.sin(time * 0.006) * 0.05 : base) - o.scale.x) * 0.15);
    }

    if (flying) {
      if (flyT0 < 0) { flyT0 = time; fromPos.copy(camera.position); fromTo.copy(controls.target); }
      want();
      const t = still() ? 1 : Math.min(1, (time - flyT0) / 900), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
      camera.position.lerpVectors(fromPos, wantPos, e); controls.target.lerpVectors(fromTo, wantTo, e);
      if (t === 1) flying = false;
    }
    if (tween > 0) easeColors();
    // The webcam's status LED: a smooth blue pulse about once a second, steady with reduced motion, off when greyed out.
    for (let i = 0; i < blinks.length; i++) {
      const bl = objs[blinks[i].id].userData.blink, lit = stOf[blinks[i].id] === "no" ? 0 : still() ? 1 : 0.5 - 0.5 * Math.cos(time * 0.00628);
      bl.mat.emissiveIntensity = lit * 2.8; bl.glow.material.opacity = lit * 0.9;
    }
    controls.autoRotate = opts.rotate && !sel && !flying && performance.now() > busyUntil;
    controls.update();

    for (let i = 0; i < LINKS.length; i++) {
      objs[LINKS[i][0]].getWorldPosition(a); objs[LINKS[i][1]].getWorldPosition(b);
      a.toArray(linkPos, i * 6); b.toArray(linkPos, i * 6 + 3);
      const t0 = still() ? 0 : time * (wireless[i] ? 0.00032 : 0.00045);
      for (let p = 0; p < P; p++) {
        const head = (t0 + Math.floor(p / TRAIL) / PULSES + i * 0.13) % 1;
        v.copy(a).lerp(b, Math.max(0, head - (p % TRAIL) * 0.014)).toArray(fPos, (i * P + p) * 3);
      }
    }
    linkGeo.attributes.position.needsUpdate = true; flowGeo.attributes.position.needsUpdate = true;
    linkGeo.computeBoundingSphere();

    for (let i = 0; i < NODES.length; i++) {
      const n = NODES[i], lb = labels[n.id], show = opts.labels && (n.kind !== "svc" ? !(isOpen && n.id === "pc") : isOpen);
      objs[n.id].getWorldPosition(v); v.project(camera);
      const vis = show && v.z < 1;
      lb.hidden = !vis;
      if (vis) {
        lb.style.left = ((v.x + 1) / 2) * box.clientWidth + "px";
        lb.style.top = ((1 - v.y) / 2) * box.clientHeight + "px";
        lb.classList.toggle("on", !!sel && sel.node === n.id);
      }
    }
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? tick : null)).observe(box);
}
