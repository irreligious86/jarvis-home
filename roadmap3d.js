// Animated 3D roadmap. three.js is loaded only when the roadmap scrolls into view.
// It falls back to the text list (ol.roadmap, always on the page) when there is no
// WebGL 2 or the system asks for reduced motion; the 3D on/off button overrides that,
// and the status line says why 3D is off or what went wrong.
const box = document.getElementById("roadmap3d");
const bar = document.getElementById("rm-bar");
const btn = document.getElementById("rm-toggle");
const note = document.getElementById("rm-status");
const items = [...document.querySelectorAll("ol.roadmap > li")];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const TXT = {
  en: { on: "3D: on", off: "3D: off", load: "Loading 3D…", nogl: "3D off: this browser has no WebGL 2",
        motion: "3D off: the system asks for reduced motion", user: "3D off: switched off", err: "3D error: " },
  uk: { on: "3D: увімк.", off: "3D: вимк.", load: "Завантажую 3D…", nogl: "3D вимкнено: у браузері немає WebGL 2",
        motion: "3D вимкнено: система просить зменшити анімацію", user: "3D вимкнено вручну", err: "Помилка 3D: " },
  ru: { on: "3D: вкл.", off: "3D: выкл.", load: "Загружаю 3D…", nogl: "3D выключено: в браузере нет WebGL 2",
        motion: "3D выключено: система просит уменьшить анимацию", user: "3D выключено вручную", err: "Ошибка 3D: " }
};
const t = k => (TXT[document.documentElement.lang] || TXT.en)[k];
let state = "", detail = "", started = false;

function show(s, d = "") {
  state = s; detail = d;
  btn.textContent = t(s === "on" ? "on" : "off");
  btn.setAttribute("aria-pressed", s === "on" || s === "load");
  note.textContent = s === "on" ? "" : t(s) + detail;
  box.hidden = !(s === "on" || s === "load");
}
new MutationObserver(() => state && show(state, detail))
  .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

function hasWebGL2() {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}

function enable() {
  localStorage.setItem("rm3d", "on");
  if (!hasWebGL2()) return show("nogl");
  if (started) return show("on");
  show("load");
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    try {
      start(await import("./vendor/three/three.module.min.js?v=7"));
      started = true;
      if (state === "load") show("on");
    } catch (err) {
      show("err", String(err && err.message || err));
    }
  }, { rootMargin: "200px" });
  io.observe(box);
}

if (box && bar && items.length) {
  const pref = localStorage.getItem("rm3d");
  if (pref === "off") show("user");
  else if (pref !== "on" && reduce) show("motion");
  else enable();
  btn.addEventListener("click", () => {
    if (state === "on" || state === "load") { localStorage.setItem("rm3d", "off"); show("user"); }
    else enable();
  });
}

function start(THREE) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const tip = box.querySelector(".rm-tip");

  // Milestones on a rising spiral.
  const pts = items.map((_, i) => {
    const a = i * 1.1;
    return new THREE.Vector3(Math.cos(a) * 3, i * 0.9 - 2.2, Math.sin(a) * 3);
  });
  const curve = new THREE.CatmullRomCurve3(pts);
  const isNext = items.map(li => !!li.querySelector(".status.next"));

  const tubeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45 });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.03, 8), tubeMat));

  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
  const nodeGeo = new THREE.SphereGeometry(0.22, 24, 16);
  const haloGeo = new THREE.SphereGeometry(0.45, 24, 16);
  const nodes = [], halos = [];
  pts.forEach(p => {
    const n = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial());
    const h = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ ...additive, opacity: 0.25 }));
    n.position.copy(p); h.position.copy(p);
    scene.add(n, h); nodes.push(n); halos.push(h);
  });
  const ringMat = new THREE.MeshBasicMaterial({ ...additive, opacity: 0.8 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 8, 64), ringMat);
  ring.position.copy(pts[Math.max(0, isNext.indexOf(true))]);
  scene.add(ring);

  // Particles flowing along the path.
  const N = 500, ts = new Float32Array(N), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) ts[i] = Math.random();
  const flow = new THREE.BufferGeometry();
  flow.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  flow.setAttribute("color", new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(flow, new THREE.PointsMaterial({ ...additive, size: 0.07, vertexColors: true })));

  // A few static stars for depth.
  const sp = new Float32Array(600 * 3);
  for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 40;
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.04, transparent: true, opacity: 0.6 });
  scene.add(new THREE.Points(starGeo, starMat));

  // Labels M0..M5: buttons that open the milestone text (already in the current language).
  const labels = pts.map((_, i) => {
    const b = document.createElement("button");
    b.className = "rm-label"; b.type = "button"; b.textContent = "M" + i;
    b.addEventListener("click", () => showTip(i, b.offsetLeft, b.offsetTop));
    box.append(b);
    return b;
  });

  function showTip(i, x, y) {
    tip.innerHTML = items[i].innerHTML;
    tip.style.left = Math.min(x, box.clientWidth - 260) + "px";
    tip.style.top = (y + 24) + "px";
    tip.hidden = false;
  }

  // Colours follow the active theme.
  let cFrom = new THREE.Color(), cTo = new THREE.Color();
  function applyTheme() {
    const cs = getComputedStyle(document.documentElement);
    const c = k => new THREE.Color(cs.getPropertyValue(k).trim() || "#ffffff");
    cFrom = c("--ok"); cTo = c("--accent");
    tubeMat.color = c("--muted"); starMat.color = c("--text"); ringMat.color = c("--ok");
    nodes.forEach((n, i) => {
      n.material.color = isNext[i] ? c("--ok") : c("--accent");
      halos[i].material.color = isNext[i] ? c("--ok") : c("--warn");
    });
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Hover or tap on a node shows its text too.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  renderer.domElement.addEventListener("pointerdown", pick);
  renderer.domElement.addEventListener("pointermove", e => { if (e.pointerType === "mouse") pick(e); });
  function pick(e) {
    const r = box.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(nodes)[0];
    if (hit) showTip(nodes.indexOf(hit.object), e.clientX - r.left, e.clientY - r.top);
    else tip.hidden = true;
  }

  new ResizeObserver(() => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }).observe(box);

  const v = new THREE.Vector3(), p = new THREE.Vector3(), tmp = new THREE.Color();
  function tick(time) {
    const a = time * 0.00012;
    camera.position.set(Math.sin(a) * 9, 1.2 + Math.sin(time * 0.0003) * 0.8, Math.cos(a) * 9);
    camera.lookAt(0, 0, 0);
    halos.forEach((h, i) => h.scale.setScalar(1 + (isNext[i] ? 0.45 : 0.2) * Math.sin(time * 0.004 + i)));
    ring.rotation.x = time * 0.001; ring.rotation.y = time * 0.0007;
    for (let i = 0; i < N; i++) {
      ts[i] = (ts[i] + 0.0012 + 0.001 * (i % 3)) % 1;
      curve.getPointAt(ts[i], p);
      const j = i * 3, s = 0.12;
      pos[j] = p.x + Math.sin(i * 12.9 + time * 0.002) * s;
      pos[j + 1] = p.y + Math.cos(i * 7.3 + time * 0.002) * s;
      pos[j + 2] = p.z + Math.sin(i * 3.1 + time * 0.002) * s;
      tmp.copy(cFrom).lerp(cTo, ts[i]);
      col[j] = tmp.r; col[j + 1] = tmp.g; col[j + 2] = tmp.b;
    }
    flow.attributes.position.needsUpdate = true;
    flow.attributes.color.needsUpdate = true;
    pts.forEach((pt, i) => {
      v.copy(pt).project(camera);
      labels[i].style.left = ((v.x + 1) / 2) * box.clientWidth + "px";
      labels[i].style.top = ((1 - v.y) / 2) * box.clientHeight + "px";
    });
    renderer.render(scene, camera);
  }

  // Animate only while the roadmap is on screen.
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? tick : null)).observe(box);
}
