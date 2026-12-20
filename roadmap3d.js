// Animated 3D roadmap. The text list (ol.roadmap) always stays on the page;
// lazy3d.js handles the on/off button, the status line and loading three.js.
import { setup3d, themeColors, makeControls } from "./lazy3d.js?v=13";
import { makePulseMaterial } from "./pulses.js?v=13";

const box = document.getElementById("roadmap3d");
const items = [...document.querySelectorAll("ol.roadmap > li")];
if (box && items.length) {
  setup3d({ box, btn: document.getElementById("rm-toggle"), note: document.getElementById("rm-status"), key: "rm3d", start });
}

function start(THREE, OrbitControls) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const tip = box.querySelector(".rm-tip");
  camera.position.set(0, 1.2, 9.5);
  const controls = makeControls(OrbitControls, camera, renderer, box);
  let busyUntil = 0;
  controls.addEventListener("start", () => { busyUntil = Infinity; });
  controls.addEventListener("end", () => { busyUntil = performance.now() + 4000; });
  renderer.domElement.addEventListener("dblclick", () => { camera.position.set(0, 1.2, 9.5); controls.target.set(0, 0, 0); });

  // Milestones on a rising spiral.
  const pts = items.map((_, i) => {
    const a = i * 1.25;
    return new THREE.Vector3(Math.cos(a) * 2.6, i * 1.15 - 2.9, Math.sin(a) * 2.6); // 1.15 apart in height: no overlaps from any side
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
  const fade = new Float32Array(N), kind = new Float32Array(N);
  for (let i = 0; i < N; i++) fade[i] = 0.35 + Math.random() * 0.65;   // soft glowing sparks, not squares
  flow.setAttribute("aFade", new THREE.BufferAttribute(fade, 1));
  flow.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  const pulseMat = makePulseMaterial(THREE, 0.16);
  const flowPts = new THREE.Points(flow, pulseMat);
  flowPts.frustumCulled = false;
  scene.add(flowPts);

  // A few static stars for depth.
  const sp = new Float32Array(600 * 3);
  for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 40;
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.04, transparent: true, opacity: 0.6 });
  const starPts = new THREE.Points(starGeo, starMat);
  scene.add(starPts);

  // Labels M0..M5: buttons that open the milestone text (already in the current language).
  const labels = pts.map((_, i) => {
    const b = document.createElement("button");
    b.className = "rm-label"; b.type = "button"; b.textContent = "M" + i;
    b.addEventListener("click", () => showTip(i, b.offsetLeft, b.offsetTop));
    box.append(b);
    return b;
  });

  function showTip(i, x, y) {
    tip.innerHTML = items[i].querySelector(".rm-head").innerHTML;
    const d = items[i].querySelector("details");
    if (d) d.open = true;
    tip.style.left = Math.min(x, box.clientWidth - 260) + "px";
    tip.style.top = (y + 24) + "px";
    tip.hidden = false;
  }

  // Colours follow the active theme.
  let cFrom = new THREE.Color(), cTo = new THREE.Color();
  function applyTheme() {
    const c = themeColors(THREE);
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
    pulseMat.uniforms.uScale.value = renderer.domElement.height / 2;
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }).observe(box);

  const v = new THREE.Vector3(), p = new THREE.Vector3(), tmp = new THREE.Color();
  function tick(time) {
    const O = window.jarvisOpts || {};
    controls.autoRotate = O.rotate !== false && performance.now() > busyUntil;
    flowPts.visible = O.particles !== false; starPts.visible = O.stars !== false;
    labels.forEach(l => { l.hidden = O.labels === false; });
    controls.update();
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
