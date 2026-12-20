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
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
        const { OrbitControls } = await import("./vendor/three/OrbitControls.js?v=10");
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
  return c;
}
