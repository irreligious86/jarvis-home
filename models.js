// Procedural device models for the system map. No model files: everything is built from
// three.js primitives, bevelled extrusions, lathes and tubes, in real millimetres,
// then merged into one mesh per material and scaled to scene units.
// Every model takes the caller's glow material (gl) for its screens, LEDs and RGB, so the map
// can recolour it; a vertex colour dims parts of the glow (a backlight under brighter UI blocks).
// `lo` builds the light level of detail: fewer segments and no small parts.
// build() returns a Group with userData: mats (its own materials, for dimming), spin (fan rotors),
// hide (parts to hide when the PC is opened), foot ([footprint radius, bottom y]),
// blink (the webcam's status LED: its emissive material and where it is, for the map to pulse).
export function makeModels(THREE, lo) {
  const S = lo ? 10 : 24, C = lo ? 2 : 5, PI = Math.PI;
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const std = p => new THREE.MeshStandardMaterial(p), phy = p => new THREE.MeshPhysicalMaterial(p);
  const DEFS = {
    black: () => phy({ color: 0x17181c, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 }),   // glossy plastic
    matte: () => std({ color: 0x202227, roughness: 0.78 }),
    rubber: () => std({ color: 0x0c0d0f, roughness: 0.95 }),
    hose: () => std({ color: 0x101114, roughness: 0.7 }),
    soft: () => std({ color: 0x26272c, roughness: 0.92 }),                                              // cushions
    silver: () => std({ color: 0xc6c9cf, roughness: 0.42, metalness: 0.8 }),                            // magnesium shell
    steel: () => std({ color: 0xdfe2e6, roughness: 0.22, metalness: 1 }),
    gun: () => std({ color: 0x4a4e57, roughness: 0.4, metalness: 0.85 }),                               // dark anodised metal
    paint: () => std({ color: 0x1b1d22, roughness: 0.5, metalness: 0.4 }),                              // painted case steel
    key: () => std({ color: 0x8d9198, roughness: 0.6, metalness: 0.3 }),
    pcb: () => std({ color: 0x0d1f18, roughness: 0.55, metalness: 0.2 }),
    gold: () => std({ color: 0xd9ae52, roughness: 0.3, metalness: 1 }),
    pearl: () => phy({ color: 0xbfbcb6, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.4 }),    // frosted back glass
    alu: () => std({ color: 0xcdc9c2, roughness: 0.3, metalness: 0.9 }),
    glass: () => phy({ color: 0x06070a, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),     // black cover glass
    lens: () => phy({ color: 0x0a0d14, roughness: 0.04, metalness: 0.55, clearcoat: 1, transparent: true, opacity: 0.86 }),
    optic: () => phy({ color: 0x0b1226, roughness: 0, metalness: 0.3, clearcoat: 1, iridescence: lo ? 0 : 1, iridescenceIOR: 1.7 }),
    pane: () => phy({ color: 0xa9bccd, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.16, depthWrite: false }),
    led: () => std({ color: 0xf4ecc4, roughness: 0.35 }),
    blue: () => std({ color: 0x05070c, roughness: 0.3, emissive: 0x2f7dff, emissiveIntensity: 2.5 })   // status LED; the map pulses it
  };

  // ---- Geometry helpers (all centred on the origin) ----------------------------
  function rr(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  const circle = (r, n = S) => Array.from({ length: n }, (_, i) => new THREE.Vector2(Math.cos(i / n * 2 * PI) * r, Math.sin(i / n * 2 * PI) * r));
  // Extruded shape, d deep along z, with edges bevelled by b inside the shape's outline.
  function extrude(shape, d, b) {
    return new THREE.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: lo ? 1 : 2, curveSegments: C })
      .translate(0, 0, b - d / 2);
  }
  const slab = (w, h, d, r, b = Math.min(w, h, d) * 0.12) => extrude(rr(w, h, r), d, b);
  const plate = (w, h, r = 0) => new THREE.ShapeGeometry(rr(w, h, r), C);           // flat, faces +z
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (r, h, n = S) => new THREE.CylinderGeometry(r, r, h, n);              // axis y
  const torus = (R, r, arc = 2 * PI, n = S) => new THREE.TorusGeometry(R, r, lo ? 5 : 8, n, arc); // in the xy plane
  const ball = (r, n = S) => new THREE.SphereGeometry(r, n, Math.max(6, n >> 1));
  const tube = (pts, r, n = lo ? 10 : 28) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, lo ? 5 : 8);
  const cable = (pts, r) => [tube(pts, r), ball(r, 8).translate(...pts[pts.length - 1])]; // a hanging cable and its closed end
  const lathe = (pts, n = S) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); // profile [radius, y], bottom to top
  const X90 = [PI / 2, 0, 0], FLAT = [-PI / 2, 0, 0], ALONG_X = [0, 0, PI / 2], BACK = [0, PI, 0];

  // ---- Part collector: merges everything per material ---------------------------
  function kit(s, gl) {
    const bins = new Map(), used = {}, extra = [];
    const k = {
      frame: new THREE.Matrix4(), spin: [], blink: null,
      mat: name => used[name] || (used[name] = DEFS[name]()),
      // geometry, material name (or gl), position, rotation [x, y, z, order]; lum dims a glow part.
      add(geo, mat, p = [0, 0, 0], r = [0, 0, 0], lum = 1) {
        if (Array.isArray(geo)) { geo.forEach(g => k.add(g, mat, p, r, lum)); return k; }
        const g = geo.index ? geo.toNonIndexed() : geo;
        g.applyMatrix4(M.compose(P.set(...p), Q.setFromEuler(E.set(r[0], r[1], r[2], r[3] || "XYZ")), ONE)).applyMatrix4(k.frame);
        g.userData.lum = lum;
        const m = typeof mat === "string" ? k.mat(mat) : mat;
        if (!bins.has(m)) bins.set(m, []);
        bins.get(m).push(g);
        return k;
      },
      // A fan rotor: its own object so it can turn. rot points its z axis; p and size are in millimetres.
      rotor(p, rot, size, mat) {
        const h = new THREE.Group(), m = new THREE.Mesh(rotorGeometry(), k.mat(mat));
        h.position.set(p[0] * s, p[1] * s, p[2] * s); h.rotation.set(...rot); h.scale.setScalar(size * s);
        h.add(m); extra.push(h); k.spin.push(m);
      },
      done() {
        const group = new THREE.Group(), bb = new THREE.Box3();
        bins.forEach((list, m) => {
          const n = list.reduce((a, g) => a + g.attributes.position.count, 0);
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = m === gl ? new Float32Array(n * 3) : null;
          let o = 0;
          list.forEach(g => {
            const a = g.attributes.position.array;
            for (let i = 0; i < a.length; i++) pos[o + i] = a[i] * s;
            nor.set(g.attributes.normal.array, o);
            if (col) col.fill(g.userData.lum, o, o + a.length);
            o += a.length;
          });
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
          if (col) geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
          geo.computeBoundingBox(); bb.union(geo.boundingBox);
          group.add(new THREE.Mesh(geo, m));
        });
        extra.forEach(o => group.add(o));
        const mats = Object.values(used);
        mats.forEach(m => { m.userData.base = m.color.clone(); });
        if (k.blink) group.userData.blink = { mat: used.blue, at: k.blink.map(c => c * s) };
        Object.assign(group.userData, { mats, spin: k.spin, foot: [Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, bb.min.y] });
        return group;
      }
    };
    return k;
  }

  // ---- Shared parts --------------------------------------------------------------
  // Fan rotor: unit radius, axis z. One geometry for every fan.
  let rotorGeo;
  function rotorGeometry() {
    if (rotorGeo) return rotorGeo;
    const k = kit(1), n = lo ? 7 : 9;
    k.add(cyl(0.32, 0.22), "matte", [0, 0, 0], X90);
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI;
      k.add(box(0.64, 0.34, 0.025), "matte", [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], [0.5, 0, a + 0.35, "ZYX"]);
    }
    return (rotorGeo = k.done().children[0].geometry);
  }
  // A case fan: square frame with a round opening, an RGB ring and a rotor. rot points its z axis.
  function fan(k, gl, p, rot, size, blades = true) {
    const sh = rr(size, size, size * 0.06);
    sh.holes.push(new THREE.Path(circle(size * 0.47)));
    k.add(extrude(sh, size * 0.2, 0), "matte", p, rot).add(torus(size * 0.47, size * 0.014), gl, p, rot, 0.9);
    if (blades) k.rotor(p, rot, size * 0.455, "black");
  }
  // Glowing UI on a screen that faces +z: a dim backlight under brighter blocks.
  // Blocks are [x, y, w, h, lum] in fractions of the screen; they must not overlap.
  function ui(k, gl, w, h, p, blocks, r = Math.min(w, h) * 0.02) {
    k.add(plate(w, h, r), gl, p, undefined, 0.14);
    blocks.forEach(b => k.add(plate(b[2] * w, b[3] * h, Math.min(b[2] * w, b[3] * h) * 0.3), gl, [p[0] + b[0] * w, p[1] + b[1] * h, p[2] + 0.3], undefined, b[4]));
  }
  const lines = (x, y, widths, lum, step = 0.085, h = 0.035) => widths.map((w, i) => [x + w / 2, y - i * step, w, h, lum]);
  // Keyboard with its top at height y: rows from the back (z0) to the front; the first row is a half-height function row.
  function keyboard(k, mat, y, z0, cols, rows, px, pz) {
    const w = cols * px;
    for (let r = 0, z = z0; r < rows; r++) {
      const d = r ? pz : pz * 0.6;
      if (lo) k.add(box(w - 2.4, 1.6, d - 2.4), mat, [0, y - 0.8, z + d / 2]);
      else for (let c = 0; c < cols; c++) {
        const space = r === rows - 1 && c >= 4 && c <= 8;
        if (space && c > 4) continue;
        k.add(box((space ? 5 : 1) * px - 2.4, 1.6, d - 2.4), mat, [-w / 2 + (c + (space ? 2.5 : 0.5)) * px, y - 0.8, z + d / 2]);
      }
      z += d;
    }
  }
  // Open laptop lid hinged at `pivot`: shell, bezel, screen with its UI, webcam. back(d) adds what is on the outside.
  function lid(k, gl, pivot, w, h, d, shell, bezel, sw, sh, sy, blocks, back) {
    k.frame.compose(P.set(...pivot), Q.setFromEuler(E.set(-0.32, 0, 0)), ONE);
    k.add(slab(w, h, d, 8, 1.4), shell, [0, h / 2 + 3, 0])
      .add(plate(w - 8, h - 8, 5), bezel, [0, h / 2 + 3, d / 2 + 0.3]);
    ui(k, gl, sw, sh, [0, sy, d / 2 + 0.6], blocks);
    k.add(cyl(1.6, 0.4, 10), "optic", [0, (sy + sh / 2 + h + 3) / 2, d / 2 + 0.6], X90);
    back(d);
    k.frame.identity();
  }

  // ---- Models --------------------------------------------------------------------
  const B = {
    // Mid-tower PC, 450 × 470 × 215 mm. Front at -x, tempered glass at +z, motherboard on the far wall.
    // The graphics card and the CPU block are separate models (gpu, chip) that sit in their real places.
    case(gl) {
      const k = kit(3 / 470, gl);
      k.add(box(450, 5, 215), "paint", [0, 232.5, 0]).add(box(450, 5, 215), "paint", [0, -232.5, 0])
        .add(box(450, 460, 3), "paint", [0, 0, -106]).add(box(3, 460, 212), "paint", [223.5, 0, 0])
        .add(slab(12, 470, 215, 4, 2), "paint", [-221, 0, 0])                          // front panel
        .add(box(2, 400, 5), gl, [-227.5, 0, 90])                                      // RGB strip
        .add(box(280, 1, 130), "rubber", [20, 235.4, 0])                               // top dust filter
        .add(box(444, 92, 208), "paint", [0, -184, 0])                                 // PSU shroud
        .add(box(70, 14, 1), "steel", [-120, -184, 104.5])                             // plain plate
        .add(box(436, 460, 4), "pane", [5, 0, 107.5]);                                 // tempered glass
      [[-170, -80], [-170, 80], [170, -80], [170, 80]].forEach(([x, z]) => k.add(box(50, 10, 24), "rubber", [x, -240, z]));
      [[-200, 215], [210, 215], [-200, -215], [210, -215]].forEach(([x, y]) => k.add(cyl(5, 3, 12), "steel", [x, y, 110.5], X90));
      k.add(cyl(6, 2, 16), "steel", [-190, 236, 70]).add(torus(7.5, 1, 2 * PI, 16), gl, [-190, 235.6, 70], X90); // power button
      // Motherboard and what is on it.
      k.add(box(244, 305, 3), "pcb", [98, 45, -102])
        .add(box(56, 56, 5), "matte", [125, 135, -98])                                 // CPU socket
        .add(slab(46, 150, 38, 5), "gun", [197, 125, -84])                             // rear I/O cover and VRM heatsink
        .add(box(96, 20, 24), "gun", [120, 188, -89])                                  // top VRM heatsink
        .add(box(100, 22, 6), "gun", [110, -65, -98])                                  // M.2 heatsink
        .add(box(58, 58, 9), "gun", [25, -55, -96])                                    // chipset heatsink
        .add(box(14, 54, 16), "rubber", [-18, 120, -93]);                              // 24-pin power
      [-45, -90].forEach(y => k.add(box(90, 8, 9), "matte", [85, y, -96]));          // free PCIe slots
      [62, 54, 46, 38].forEach((x, i) => {
        if (i % 2) k.add(box(6, 133, 36), "gun", [x, 135, -82]).add(box(4, 127, 4), gl, [x, 135, -62]); // RAM stick with a light bar
        else if (!lo) k.add(box(5, 133, 6), "matte", [x, 135, -98]);
      });
      // Rear panel from outside: I/O shield, slot covers, PSU grille.
      k.add(box(2, 150, 45), "steel", [226, 125, -78]).add(box(2, 80, 140), "rubber", [226, -184, 0]);
      if (!lo) for (let i = 0; i < 7; i++) k.add(box(2, 16, 100), "steel", [226, 30 - i * 20.3, -45]);
      // 240 mm AIO on top: radiator, two fans, hoses down to the CPU block.
      k.add(box(277, 27, 120), "matte", [25, 216, 0]);
      [-40, 90].forEach(x => fan(k, gl, [x, 190, 0], X90, 120));
      k.add(tube([[76, 148, -76], [30, 146, -50], [-60, 150, -5], [-107, 180, 15], [-107, 203, 15]], 6.5), "hose")
        .add(tube([[76, 122, -76], [25, 112, -45], [-70, 125, 0], [-112, 170, -15], [-107, 203, -15]], 6.5), "hose")
        .add(tube([[-22, 27, 40], [-40, 12, 78], [-70, -80, 82], [-75, -138, 70]], 5), "hose"); // GPU power cable
      fan(k, gl, [206, 140, 0], [0, PI / 2, 0], 120);                                  // rear exhaust
      [162, 42, -78].forEach(y => fan(k, gl, [-203, y, 0], [0, PI / 2, 0], 120, !lo)); // front intake
      const g = k.done();
      g.userData.hide = g.children.filter(c => c.material === k.mat("pane") || c.material === k.mat("hose"));
      return g;
    },

    // Triple-fan graphics card, 304 × 126 × 50 mm, as installed: bracket at +x, fans down, backplate up.
    gpu(gl) {
      const k = kit(3 / 470, gl);
      k.add(slab(304, 120, 38, 8, 2), "black", [0, -8, 0], X90)                       // shroud
        .add(slab(304, 120, 2.4, 4, 0.6), "gun", [0, 22, 0], X90)                      // backplate
        .add(box(290, 1.6, 110), "pcb", [0, 19.5, -3])
        .add(box(40, 1, 14), "steel", [70, 23.6, 30])                                  // plain plate on the backplate
        .add(box(120, 3, 1.5), gl, [-60, -8, 60.6])                                    // RGB edge
        .add(box(60, 10, 1), "steel", [70, -8, 60.4])                                  // plain plate on the edge
        .add(box(89, 1.6, 8), "gold", [65, 19.5, -62])                                 // PCIe fingers
        .add(box(20, 12, 10), "matte", [-90, 12, 57])                                  // 8-pin power
        .add(box(2, 42, 120), "steel", [153, 0, -4]);                                  // bracket
      if (lo) k.add(box(280, 7, 112), "steel", [0, 14.5, 0]);
      else {
        for (let i = 0; i < 28; i++) k.add(box(1.2, 7, 112), "steel", [-135 + i * 10, 14.5, 0]); // heatsink fins
        [-42, -24, -6, 14].forEach(z => k.add(box(1, 5, 15), "rubber", [154.2, 4, z])); // DisplayPort ×3, HDMI
      }
      [-100, 0, 100].forEach(x => {
        k.add(cyl(43, 1), "rubber", [x, -27.2, 0]).add(torus(44, 2), "gun", [x, -27.5, 0], X90);
        k.rotor([x, -31.5, 0], X90, 41, "matte");
      });
      return k.done();
    },

    // CPU under the AIO pump block, facing +z (away from the motherboard).
    chip(gl) {
      const k = kit(3 / 470, gl);
      k.add(slab(40, 40, 4, 3, 0.8), "steel", [0, 0, 2])                               // heat spreader
        .add(lathe([[0, 0], [34, 0], [36, 3], [36, 22], [33, 28], [0, 28]]), "black", [0, 0, 4], X90)
        .add(torus(27, 2), gl, [0, 0, 32.4])
        .add(cyl(21, 0.6), "glass", [0, 0, 32.2], X90);
      [-13, 13].forEach(y => k.add(cyl(6.5, 14, 12), "steel", [-41, y, 19.5], ALONG_X)); // hose fittings
      return k.done();
    },

    // A software service, drawn as a small compute module.
    module(gl) {
      const k = kit(0.01, gl);
      k.add(slab(50, 30, 12, 4, 1.2), "gun")
        .add(plate(40, 14, 2), "glass", [0, 4, 6.15])
        .add(plate(30, 2.4, 1), gl, [0, 4, 6.3])
        .add(box(44, 2, 6), "gold", [0, -15.5, 0]);
      if (!lo) for (let i = 0; i < 6; i++) k.add(box(1.5, 8, 2), "steel", [-18.75 + i * 7.5, -8, 6.5]);
      return k.done();
    },

    // M.2 2280 drive, 80 × 22 mm, lying on the motherboard and facing +z.
    ssd(gl) {
      const k = kit(3 / 470, gl);
      k.add(box(80, 22, 1), "pcb").add(box(4, 20, 1.2), "gold", [-38, 0, 0])
        .add(slab(66, 20, 3, 1.5, 0.5), "black", [3, 0, 2])
        .add(box(50, 2, 0.6), gl, [3, -5, 3.7]);
      if (!lo) k.add(cyl(2.5, 1.6, 12), "steel", [39, 0, 1], X90);
      return k.done();
    },

    // Document store: three platters.
    disk(gl) {
      const k = kit(0.01, gl);
      [-9, 0, 9].forEach((y, i) => k.add(lathe([[0, -3.5], [20, -3.5], [22, -1.5], [22, 1.5], [20, 3.5], [0, 3.5]]), i === 1 ? "steel" : "gun", [0, y, 0]));
      [-4.5, 4.5].forEach(y => k.add(torus(22.4, 0.9), gl, [0, y, 0], X90));
      return k.done();
    },

    // Live UI: a small monitor.
    screen(gl) {
      const k = kit(0.01, gl);
      k.add(slab(64, 40, 3.5, 2.5, 0.8), "matte").add(plate(61, 37, 1.5), "glass", [0, 0, 1.9]);
      ui(k, gl, 58, 34, [0, 0, 2.05], [[0, 0.4, 0.9, 0.08, 0.5], ...lines(-0.45, 0.2, [0.5, 0.7, 0.4], 1, 0.16, 0.07), [0.3, -0.3, 0.3, 0.2, 0.6]]);
      k.add(slab(6, 16, 3, 1), "gun", [0, -26, -2]).add(slab(28, 14, 2, 4, 0.6), "gun", [0, -34, 0], FLAT);
      return k.done();
    },

    // Over-ear Bluetooth headset with a boom mic, about 185 × 205 mm.
    headset(gl) {
      const k = kit(1.15 / 190, gl);
      k.add(torus(74, 4, PI, S + (S >> 1)).scale(1, 1, 3.2), "matte", [0, 20, 0])        // headband
        .add(torus(69.5, 4.5, PI * 0.7).scale(1, 1, 2.6), "soft", [0, 20, 0], [0, 0, PI * 0.15]); // its pad
      [-1, 1].forEach(sx => {
        const out = [0, 0, -sx * PI / 2];                                              // turns the y axis outwards along x
        k.add(slab(9, 24, 27, 3), "black", [sx * 74, 16, 0])                          // slider housing
          .add(box(2, 30, 9), "steel", [sx * 74, -1, 0])                               // slider
          .add(ball(5, 10), "black", [sx * 75, -15, 0]);
        [-1, 1].forEach(sz => k.add(tube([[sx * 75, -15, 0], [sx * 79, -20, sz * 30], [sx * 80, -62, sz * 38]], 3, lo ? 6 : 12), "black")
          .add(cyl(4, 3, 10), "steel", [sx * 80, -62, sz * 38], X90));                // yoke arm and its pivot
        k.add(lathe([[0, 0], [33, 0], [37, 3], [37, 10], [35, 17], [29, 22], [0, 24]]).scale(1.22, 1, 1), "black", [sx * 58, -62, 0], out) // cup
          .add(torus(27, 10).scale(1, 1.22, 1), "soft", [sx * 52, -62, 0], [0, PI / 2, 0]) // cushion
          .add(cyl(20, 1).scale(1.22, 1, 1), "rubber", [sx * 55, -62, 0], out)         // speaker cloth
          .add(torus(22, 1.1), gl, [sx * 81.3, -62, 0], [0, PI / 2, 0])                // light ring
          .add(cyl(12, 1), "steel", [sx * 81.7, -62, 0], out);                         // plain plate
      });
      // Boom mic on the left cup; keys, LED and charging port on the right one.
      k.add(cyl(7, 5, 14), "matte", [-84, -79, 14], ALONG_X)
        .add(tube([[-86, -79, 14], [-85, -103, 52], [-72, -115, 92], [-48, -117, 118]], 2.2), "matte")
        .add(ball(7, lo ? 8 : 14).scale(1.4, 1, 1), "soft", [-44, -117, 121], [0, -0.9, 0])
        .add(ball(1.6, 8), gl, [-58, -114.5, 108]);
      if (!lo) {
        [-18, -6, 6].forEach(z => k.add(slab(3, 8, 5, 1.2), "matte", [83, -91, z]));
        k.add(box(1, 3.4, 9), "rubber", [78, -106.5, 0]).add(ball(1.2, 8), gl, [82.6, -85, 22]);
      }
      return k.done();
    },

    // USB webcam on a monitor clip, body 96 × 30 × 22 mm: a slim dark rounded rectangle with a glass front,
    // a ringed lens, two mic holes, a privacy shutter parked beside the lens and a blue status LED.
    camera(gl) {
      const k = kit(1.1 / 96, gl);
      k.add(slab(96, 30, 22, 7, 2.2), "black")
        .add(plate(90, 24, 5), "glass", [0, 0, 11.1])
        .add(lathe([[0, 0], [12.5, 0], [12.5, 3.2], [11.3, 4], [10.2, 4], [10.2, 2.4], [0, 2.4]]), "gun", [0, 0, 11], X90)   // outer ring
        .add(lathe([[0, 0], [8.6, 0], [8.6, 1.2], [7.4, 1.2], [7.4, 0.5], [0, 0.5]]), "matte", [0, 0, 13.4], X90)           // inner ring
        .add(ball(6.4).scale(1, 1, 0.35), "optic", [0, 0, 13])                         // front element
        .add(slab(15, 19, 1, 3, 0.3), "matte", [-23, 0, 11.7])                         // privacy shutter, open
        .add(slab(12, 3, 5, 1.2, 0.5), "matte", [-23, 15.6, 7])                        // its slider on the top edge
        .add(new THREE.CircleGeometry(1.3, 12), "blue", [22, 0, 11.3]);                // status LED
      k.blink = [22, 0, 12.2];
      [-37, 37].forEach(x => k.add(new THREE.CircleGeometry(0.9, 10), "rubber", [x, 0, 11.3])); // mic holes
      if (!lo) {
        k.add(plate(13, 0.5, 0.2), "rubber", [-23, 0, 12.3]);                          // grip line on the shutter
        for (let i = 0; i < 4; i++) k.add(box(0.7, 0.7, 4), "rubber", [-26.6 + i * 2.4, 17, 7]); // slider knurls
        for (let i = 0; i < 6; i++) k.add(box(1.2, 0.5, 9), "rubber", [20 + i * 3, 15.1, -2]);   // top vents
        k.add(slab(40, 8, 0.6, 2, 0.2), "rubber", [0, -25.9, 0], FLAT);                // pad under the clip plate
      }
      // Clip: a hinged neck under the body, a plate with a front lip, and a folding back leg.
      k.add(slab(18, 8, 12, 2, 1), "matte", [0, -17, -2])
        .add(cyl(4, 30, 12), "matte", [0, -19, -3], ALONG_X)
        .add(cyl(1.6, 33, 8), "steel", [0, -19, -3], ALONG_X)                          // hinge pin
        .add(slab(44, 32, 3.4, 4, 0.8), "matte", [0, -24, -1], FLAT)
        .add(slab(44, 11, 3, 1.5, 0.6), "matte", [0, -29.5, 14])
        .add(cyl(3.4, 36, 12), "gun", [0, -25, -18], ALONG_X)
        .add(slab(40, 46, 3.6, 4, 0.8), "matte", [0, -46.5, -24.5], [0.28, 0, 0])
        .add(box(34, 8, 1), "rubber", [0, -62.5, -27.3], [0.28, 0, 0])
        .add(cyl(3.2, 8, 10), "rubber", [0, 2, -13], X90)                              // strain relief
        .add(cable([[0, 2, -15], [0, -2, -35], [10, -38, -49], [26, -80, -43]], 1.8), "rubber"); // USB cable
      return k.done();
    },

    // VITURE Pro XR glasses: thick black frame, dark reflective lenses, wide temples, magnetic cable.
    glasses(gl) {
      const k = kit(1.3 / 148, gl), wrap = x => x * x * 0.0012;                         // the front curves back at the sides
      const bend = g => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - wrap(a.getX(i))); return g; };
      const f = new THREE.Shape();
      f.moveTo(15, -22); f.lineTo(60, -22); f.quadraticCurveTo(73, -22, 73, -9); f.lineTo(73, 12); f.quadraticCurveTo(73, 22, 62, 22);
      f.lineTo(-62, 22); f.quadraticCurveTo(-73, 22, -73, 12); f.lineTo(-73, -9); f.quadraticCurveTo(-73, -22, -60, -22); f.lineTo(-15, -22);
      f.bezierCurveTo(-7, -22, -11, -6, 0, -6); f.bezierCurveTo(11, -6, 7, -22, 15, -22);                 // nose arch
      [-39, 39].forEach(x => f.holes.push(new THREE.Path(rr(56, 34, 11).getPoints(C).map(p => new THREE.Vector2(p.x + x, p.y)))));
      k.add(bend(extrude(f, 8, 1.3)), "black");
      [-39, 39].forEach(x => {
        k.add(bend(slab(58, 36, 1.6, 12, 0.5).translate(x, 0, 2.2)), "lens")
          .add(bend(plate(42, 23, 6).translate(x, 0, 0.6)), gl)                        // the display, seen through the lens
          .add(slab(48, 28, 14, 6, 2), "black", [x, 0, -10 - wrap(x)])                 // optical engine
          .add(plate(34, 18, 3), gl, [x, 0, -17.4 - wrap(x)], BACK, 0.8)               // eye side
          .add(cyl(4, 2.6, 12), "matte", [x, 23.5, -3 - wrap(x)]);                     // focus dial
      });
      [-1, 1].forEach(sx => {
        const x = sx * 71;
        k.add(ball(3.4, 10).scale(0.6, 1.5, 1), "soft", [sx * 8.5, -15, -9], [0, 0, sx * 0.35]) // nose pad
          .add(cyl(2.3, 11, 10), "steel", [x, 8, -10])                                 // hinge
          .add(slab(62, 14, 6.5, 5, 1.5), "black", [x, 8, -43], [0, PI / 2, 0])        // temple: the thick part with the speaker
          .add(tube([[x, 8, -70], [x, 8, -112], [x - sx * 3, 5, -136], [x - sx * 6, -5, -154]], 3.3, lo ? 8 : 16), "black");
        if (!lo) {
          k.add(slab(10, 2, 3, 0.8, 0.5), "matte", [x, 15.4, -36], [0, PI / 2, 0]);    // key on top
          for (let i = 0; i < 4; i++) k.add(box(3, 0.6, 1.2), "rubber", [x, 0.8, -52 - i * 3]); // speaker slots
        }
      });
      k.add(ball(1.2, 8), gl, [64, 15, 2.4])                                           // status LED
        .add(slab(8, 7, 12, 2.5, 1), "matte", [65, -8, -158])                          // magnetic connector
        .add(cable([[65, -10, -162], [66, -34, -170], [52, -84, -150], [30, -122, -116]], 1.7), "rubber");
      return k.done();
    },

    // VITURE Pro neckband: a soft collar with two pods in front.
    neckband(gl) {
      const k = kit(1.25 / 140, gl);
      k.add(tube([[62, 0, 6], [67, 0, -30], [51, 0, -76], [0, 0, -96], [-51, 0, -76], [-67, 0, -30], [-62, 0, 6]], 6.5, lo ? 16 : 44), "matte");
      [-1, 1].forEach(sx => {
        const x = sx * 62;
        k.add(slab(27, 88, 15, 12, 4), "black", [x, 0, 48], FLAT)                      // pod
          .add(cyl(8.6, 10, 14), "gun", [x, 0, 3], X90)                                // collar joint
          .add(plate(1.6, 16, 0.8), gl, [x - sx * 7, 7.7, 22], FLAT);                  // light strip
        if (!lo) for (let i = 0; i < 5; i++) k.add(box(0.6, 5, 1.4), "rubber", [x - sx * 13.4, 0, 30 + i * 4]); // vents
      });
      // Controls on the right pod, ports at the tips, the short cable to the glasses.
      k.add(torus(8.5, 1.3, 2 * PI, 16), "gun", [62, 7.6, 62], X90)
        .add(cyl(5, 1.2, 14), "matte", [62, 7.8, 62])
        .add(cyl(3, 1.2, 10), "matte", [57, 7.8, 42]).add(cyl(3, 1.2, 10), "matte", [67, 7.8, 42])
        .add(cyl(2.2, 1.2, 10), gl, [-62, 7.8, 62])                                    // power LED
        .add(slab(9, 3.4, 1.2, 1.6, 0.3), "rubber", [-62, 0, 92])                      // USB-C
        .add(slab(9, 6, 8, 2, 0.8), "matte", [62, 0, 94])                              // glasses connector
        .add(cable([[62, 0, 97], [63, 22, 108], [58, 62, 96], [46, 96, 70]], 1.7), "rubber");
      return k.done();
    },

    // Samsung Galaxy S24: 70.6 × 147.0 × 7.6 mm, flat frame, three separate rear cameras.
    phone(gl) {
      const k = kit(1 / 147, gl);
      k.add(slab(70.6, 147, 7.6, 11, 0.8), "alu")
        .add(plate(68.4, 144.8, 10.4), "pearl", [0, 0, -3.95], BACK)
        .add(plate(68.4, 144.8, 10.4), "glass", [0, 0, 3.95]);
      // Screen: the black front glass's corner radius minus the 1 mm bezel, so its corners sit inside the frame.
      ui(k, gl, 66.4, 142.8, [0, 0, 4.1], [
        [-0.34, 0.465, 0.14, 0.014, 0.6], [0.36, 0.465, 0.1, 0.016, 0.6],              // status bar
        ...[8, 14, 22, 30, 38, 30, 22, 14, 8].map((h, i) => [-0.24 + i * 0.06, -0.12, 0.034, h / 142.8, 0.95]), // voice waveform
        ...lines(-0.3, -0.34, [0.6, 0.42], 0.5, 0.05, 0.024),
        [0, -0.47, 0.32, 0.01, 0.7]                                                    // gesture bar
      ], 9.4);
      k.add(new THREE.RingGeometry(11.5, 13.5, lo ? 16 : 40), gl, [0, 26, 4.4])        // listening ring
        .add(new THREE.CircleGeometry(1.7, 12), "optic", [0, 65.6, 4.5]);              // front camera
      [53, 36, 19].forEach(y => {
        k.add(lathe([[0, 0], [6.7, 0], [6.7, 1.3], [6.1, 1.7], [5.2, 1.7], [5.2, 0.9], [0, 0.9]], lo ? 12 : 28), "steel", [21, y, -3.8], FLAT)
          .add(new THREE.CircleGeometry(5.2, lo ? 12 : 24), "rubber", [21, y, -4.8], BACK)
          .add(ball(3.4, lo ? 10 : 16).scale(1, 1, 0.25), "optic", [21, y, -4.85]);
      });
      k.add(new THREE.CircleGeometry(2.3, 14), "led", [8.5, 44.5, -4.1], BACK)         // flash
        .add(slab(1.6, 21, 2.6, 0.8, 0.4), "alu", [35.6, 29, 0])                       // volume
        .add(slab(1.6, 11, 2.6, 0.8, 0.4), "alu", [35.6, 5, 0])                        // power
        .add(slab(8.6, 1, 2.8, 1.3, 0.2), "rubber", [0, -73.3, 0]);                    // USB-C
      if (!lo) {
        for (let i = 0; i < 5; i++) k.add(box(1.4, 0.6, 1), "rubber", [13 + i * 2.6, -73.4, 0]); // speaker
        [[-22, 73.4], [22, 73.4], [-22, -73.4], [27, -73.4]].forEach(([x, y]) => k.add(box(1.2, 0.5, 7.7), "matte", [x, y, 0])); // antenna lines
      }
      return k.done();
    },

    // Panasonic Let's Note CF-SX3: 12.1", 295 × 197.5 × 25 mm, silver, round wheel pad, bonnet lid.
    letsnote(gl) {
      const k = kit(0.0042, gl);
      k.add(slab(295, 197.5, 17, 9, 1.5), "silver", [0, 8.5, 0], FLAT)
        .add(plate(272, 96, 3), "matte", [0, 17.3, -37], FLAT);                        // keyboard well
      keyboard(k, "key", 19, -84, 14, 6, 19, 16);
      k.add(cyl(22, 0.6), "matte", [0, 17.3, 52])                                      // wheel pad
        .add(lathe([[22, 0], [27, 0], [27, 0.8], [26, 1.2], [23, 1.2], [22, 0.8], [22, 0]], lo ? 14 : 32), "steel", [0, 17, 52])
        .add(slab(24, 8, 1.2, 2, 0.4), "key", [-13.5, 17.4, 86], FLAT).add(slab(24, 8, 1.2, 2, 0.4), "key", [13.5, 17.4, 86], FLAT)
        .add(cyl(8, 150, 12), "matte", [0, 11, -98], ALONG_X)                          // battery along the back
        .add(slab(16, 5, 2, 1.5, 0.5), "matte", [118, 8.5, 99.2]);                     // power slider
      [-104, 104].forEach(x => k.add(cyl(6, 38, 14), "gun", [x, 19, -96], ALONG_X)); // hinges
      for (let i = 0; i < 4; i++) k.add(plate(3, 1.4, 0.6), gl, [-118 + i * 8, 9, 99.1], undefined, 0.9); // status LEDs
      if (!lo) {
        [[-125, 80], [125, 80], [-125, -80], [125, -80]].forEach(([x, z]) => k.add(cyl(5, 1.6, 10), "rubber", [x, -0.6, z]));
        // Left: power, HDMI, two USB, vent. Right: optical drive, USB, LAN, VGA.
        [[-78, 7, 7], [-52, 15, 5.5], [-28, 13, 5.5], [-8, 13, 5.5]].forEach(([z, w, h]) => k.add(box(0.8, h, w), "rubber", [-147.4, 8.5, z]));
        for (let i = 0; i < 6; i++) k.add(box(0.8, 9, 1.6), "rubber", [-147.4, 8.5, 30 + i * 4]);
        k.add(box(0.8, 1, 128), "rubber", [147.4, 9.5, 28]).add(box(0.9, 2, 8), "matte", [147.4, 5.5, 28]);
        [[-52, 13, 5.5], [-72, 15, 11], [-88, 9, 9]].forEach(([z, w, h]) => k.add(box(0.8, h, w), "rubber", [147.4, 8.5, z]));
      }
      lid(k, gl, [0, 19, -96], 295, 190, 7.5, "silver", "matte", 267.9, 150.7, 103,
        [[0, 0.45, 0.94, 0.05, 0.4], ...lines(-0.46, 0.33, [0.5, 0.34, 0.62, 0.4, 0.55, 0.28, 0.46], 0.9), [-0.44, -0.27, 0.03, 0.05, 1],
          [0.3, 0.2, 0.26, 0.3, 0.45], [0.3, -0.2, 0.26, 0.3, 0.28]],
        d => k.add(slab(236, 150, 1.8, 8, 0.8), "silver", [0, 98, -d / 2 - 0.6])       // bonnet: two raised steps
          .add(slab(184, 104, 1.6, 6, 0.7), "silver", [0, 98, -d / 2 - 2])
          .add(lo ? [] : [-36, -12, 12, 36].map(y => slab(170, 5, 1, 2, 0.4).translate(0, 98 + y, -d / 2 - 3)), "silver") // ribs
          .add(plate(40, 8, 1), "steel", [0, 98, -d / 2 - 3.1], BACK));                // plain plate
      return k.done();
    },

    // A generic 15.6" Windows laptop: 358 × 236 × 18 mm, dark aluminium, thin bezels.
    laptop(gl) {
      const k = kit(0.0042, gl);
      k.add(slab(358, 236, 11, 11, 1.4), "gun", [0, 5.5, 0], FLAT)
        .add(plate(292, 106, 3), "matte", [0, 11.3, -45], FLAT);                       // keyboard well
      keyboard(k, "rubber", 12.8, -96, 15, 6, 19, 18);
      k.add(plate(124, 80, 4), "glass", [0, 11.3, 62], FLAT)                           // touchpad
        .add(cyl(5, 290, 12), "matte", [0, 10, -116], ALONG_X);                        // hinge bar
      if (!lo) {
        [-160, 160].forEach(x => k.add(plate(8, 100, 3), "rubber", [x, 11.3, -45], FLAT)); // speakers
        [[-150, 100], [150, 100], [-150, -100], [150, -100]].forEach(([x, z]) => k.add(cyl(6, 1.4, 10), "rubber", [x, -0.5, z]));
        [[-90, 9, 3.4], [-72, 9, 3.4], [-48, 15, 5], [-24, 13, 5]].forEach(([z, w, h]) => k.add(box(0.8, h, w), "rubber", [-178.9, 5.5, z]));
        [[-80, 13, 5], [-58, 4, 4], [-30, 7, 3]].forEach(([z, w, h]) => k.add(box(0.8, h, w), "rubber", [178.9, 5.5, z]));
      }
      lid(k, gl, [0, 10, -116], 358, 228, 5.5, "gun", "glass", 344.2, 193.6, 125,
        [[-0.2, 0.43, 0.56, 0.05, 0.6], ...lines(-0.46, 0.3, [0.4, 0.5, 0.3, 0.46, 0.36, 0.5], 0.8), [0.32, 0.2, 0.28, 0.4, 0.4],
          [0.32, -0.18, 0.28, 0.22, 0.25], ...[-2, -1, 0, 1, 2].map(i => [i * 0.045, -0.455, 0.028, 0.05, 0.95]),
          [-0.46, -0.455, 0.03, 0.05, 0.5], [0.44, -0.455, 0.08, 0.03, 0.5]],
        d => k.add(plate(46, 10, 1.5), "steel", [0, 117, -d / 2 - 0.3], BACK));        // plain plate
      return k.done();
    }
  };
  return { build: (shape, gl) => B[shape](gl) };
}
