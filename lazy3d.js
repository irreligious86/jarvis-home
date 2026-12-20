// Shared helper for the 3D scenes: on/off button, status line in the page language,
// and lazy loading of three.js when the scene scrolls into view.
// Falls back (text stays on the page) without WebGL 2 or with reduced motion;
// the button overrides reduced motion and the choice is kept in localStorage.
const TXT = {
  en: { on: "3D: on", off: "3D: off", load: "Loading 3D…", nogl: "3D off: this browser has no WebGL 2",
        motion: "3D off: the system asks for reduced motion", user: "3D off: switched off", err: "3D error: " },
  uk: { on: "3D: увімк.", off: "3D: вимк.", load: "Завантажую 3D…", nogl: "3D вимкнено: у браузері немає WebGL 2",
        motion: "3D вимкнено: система просить зменшити анімацію", user: "3D вимкнено вручну", err: "Помилка 3D: " },
  ru: { on: "3D: вкл.", off: "3D: выкл.", load: "Загружаю 3D…", nogl: "3D выключено: в браузере нет WebGL 2",
        motion: "3D выключено: система просит уменьшить анимацию", user: "3D выключено вручную", err: "Ошибка 3D: " }
};
const t = k => (TXT[document.documentElement.lang] || TXT.en)[k];
export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

function hasWebGL2() {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}

export function setup3d({ box, btn, note, key, start }) {
  if (!box || !btn || !note) return;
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

  function enable() {
    localStorage.setItem(key, "on");
    if (!hasWebGL2()) return show("nogl");
    if (started) return show("on");
    show("load");
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      try {
        const THREE = await import("three"); // mapped by the importmap in the page
        const { OrbitControls } = await import("./vendor/three/OrbitControls.js?v=13");
        await start(THREE, OrbitControls);
        started = true;
        if (state === "load") show("on");
      } catch (err) {
        show("err", String((err && err.message) || err));
      }
    }, { rootMargin: "200px" });
    io.observe(box);
  }

  const pref = localStorage.getItem(key);
  if (pref === "off") show("user");
  else if (pref !== "on" && reduce) show("motion");
  else enable();
  btn.addEventListener("click", () => {
    if (state === "on" || state === "load") { localStorage.setItem(key, "off"); show("user"); }
    else enable();
  });
}

// Theme colours as three.js colours.
export function themeColors(THREE) {
  const cs = getComputedStyle(document.documentElement);
  return k => new THREE.Color(cs.getPropertyValue(k).trim() || "#ffffff");
}

// Orbit/pinch/pan controls that only take over touch gestures in "explore" mode,
// so a normal vertical swipe still scrolls the page.
const EXP = { en: ["Explore", "Done"], uk: ["Дослідити", "Готово"], ru: ["Исследовать", "Готово"] };
export function makeControls(OrbitControls, camera, renderer, box) {
  const el = renderer.domElement;
  const c = new OrbitControls(camera, el);
  c.enableDamping = true; c.dampingFactor = 0.08;
  c.minDistance = 1.5; c.maxDistance = 30; c.autoRotateSpeed = 0.5;
  const b = document.createElement("button");
  b.type = "button"; b.className = "explore";
  const label = () => { b.textContent = (EXP[document.documentElement.lang] || EXP.en)[c.enabled ? 1 : 0]; };
  function setMode(on) {
    c.enabled = on; el.style.touchAction = on ? "none" : "pan-y";
    box.classList.toggle("exploring", on); label();
  }
  b.addEventListener("click", () => setMode(!c.enabled));
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  box.append(b); setMode(false);
  c.setMode = setMode;
  return c;
}

// Full-screen button for a 3D stage (the scene box plus its controls). Uses the Fullscreen API and,
// where that is refused (iPhone Safari, in-app browsers), the same layout as a fixed overlay.
// Leave with the same button, Esc or the Android back button. Returns a function that leaves.
const FS = {
  en: ["Full screen", "Exit full screen", "Show controls", "Hide controls"],
  uk: ["На весь екран", "Вийти з повного екрана", "Показати керування", "Сховати керування"],
  ru: ["На весь экран", "Выйти из полного экрана", "Показать управление", "Скрыть управление"]
};
const FS_ICON = ["M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4", "M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4"];
export function makeFullscreen(stage, box, onChange) {
  const btn = document.createElement("button"), ui = document.createElement("button");
  btn.type = ui.type = "button"; btn.className = "fs-btn"; ui.className = "fs-ui";
  let on = false, native = false, skipPop = false;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function label() {
    const T = FS[document.documentElement.lang] || FS.en;
    btn.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="${FS_ICON[+on]}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
    btn.title = T[+on]; btn.setAttribute("aria-label", T[+on]);
    ui.textContent = T[stage.classList.contains("fs-bare") ? 2 : 3];
  }
  function set(v) {
    if (on === v) return;
    on = v;
    stage.classList.toggle("fs", on);
    document.documentElement.classList.toggle("fs-lock", on);
    if (on) history.pushState({ fs: true }, ""); // so the back button leaves full screen
    else {
      stage.classList.remove("fs-bare");
      if (history.state && history.state.fs) { skipPop = true; history.back(); }
    }
    label(); onChange(on);
  }
  function leave() {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    set(false);
  }
  btn.addEventListener("click", () => {
    if (on) return leave();
    set(true); // the overlay first; the API takes over where it is allowed
    const req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    try { const p = req && req.call(stage); if (p && p.catch) p.catch(() => {}); } catch { /* overlay only */ }
  });
  ui.addEventListener("click", () => { stage.classList.toggle("fs-bare"); label(); });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => {
    if (fsEl() === stage) native = true;
    else if (native) { native = false; set(false); } // Esc or a system gesture
  }));
  addEventListener("popstate", () => { if (skipPop) skipPop = false; else if (on) leave(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && on) leave(); });
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  box.append(btn, ui); label();
  return leave;
}
