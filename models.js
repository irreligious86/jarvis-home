// Procedural low-poly-but-detailed device models for the system map.
// Every model gets its own body (bm) and glow (gl) material so the map can recolour it;
// the rest uses shared materials. `lo` lowers the segment counts on small screens.
export function makeModels(THREE, lo) {
  const seg = lo ? 12 : 24;
  const shared = {
    dark: new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.7, metalness: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb8bcc6, roughness: 0.28, metalness: 0.95 }),
    soft: new THREE.MeshStandardMaterial({ color: 0x202228, roughness: 1, metalness: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x223344, roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.35, depthWrite: false }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x0a0f18, roughness: 0.02, metalness: 0.1, clearcoat: 1 })
  };

  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  function rrect(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  // Rounded slab centred on the origin; depth along z.
  function slab(w, h, d, r, m, bevel = 0.01) {
    const g = new THREE.ExtrudeGeometry(rrect(w, h, r), { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: lo ? 3 : 6 });
    g.translate(0, 0, -d / 2);
    return new THREE.Mesh(g, m);
  }
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const cyl = (r, h, m, s = seg) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m);
  const tube = (pts, r, m) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), lo ? 16 : 40, r, 6), m);
  function fan(r, m, hub) {
    const g = new THREE.Group();
    g.add(cyl(r * 0.32, 0.03, hub).rotateX(Math.PI / 2));
    const blade = new THREE.BoxGeometry(r * 0.7, r * 0.22, 0.01);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(blade, m); b.position.set(Math.cos(i * 0.9) * r * 0.55, Math.sin(i * 0.9) * r * 0.55, 0);
      b.rotation.set(0.35, 0, i * 0.9); g.add(b);
    }
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.06, 6, seg), m));
    return g;
  }

  const B = {
    case(bm, gl, caseMat, edgeMat) {
      const g = new THREE.Group();
      const glassPanel = box(2.6, 3, 1.5, caseMat); glassPanel.userData.caseFace = true; g.add(glassPanel);
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(glassPanel.geometry), edgeMat));
      g.add(at(box(2.5, 2.9, 0.04, shared.dark), 0, 0, -0.73));                     // back wall / motherboard tray
      g.add(at(box(0.08, 2.9, 1.45, bm), -1.27, 0, 0));                              // front panel
      g.add(at(box(0.02, 2.4, 0.04, gl), -1.22, 0, 0.6));                            // RGB strip
      const top = fan(0.32, shared.dark, bm); top.rotation.x = Math.PI / 2;
      [-0.45, 0.35].forEach(x => { const f = top.clone(); f.position.set(x, 1.42, 0); g.add(f); });
      g.userData.fan = at(fan(0.35, gl, bm), 1.27, 1.0, 0.1); g.userData.fan.rotation.y = Math.PI / 2;
      g.add(g.userData.fan);
      [0.2, 0.32, 0.44, 0.56].forEach(x => { g.add(at(box(0.04, 0.55, 0.12, shared.dark), x, 0.75, -0.62)); g.add(at(box(0.04, 0.03, 0.12, gl), x, 1.04, -0.62)); }); // RAM
      [-0.9, -0.6].forEach(y => g.add(at(box(2.4, 0.03, 1.4, shared.dark), 0, y - 0.4, 0))); // PSU shroud
      return g;
    },
    gpu(bm, gl) {
      const g = new THREE.Group();
      g.add(slab(1.4, 0.5, 0.16, 0.04, bm));
      [-0.36, 0.36].forEach(x => { const f = fan(0.2, shared.dark, shared.metal); f.position.set(x, 0, 0.09); g.add(f); });
      g.add(at(box(1.38, 0.48, 0.02, shared.metal), 0, 0, -0.09));                  // backplate
      g.add(at(box(1.3, 0.02, 0.17, gl), 0, 0.25, 0));                                // RGB edge
      g.add(at(box(0.6, 0.06, 0.06, shared.metal), -0.2, -0.26, 0));                 // PCIe fingers
      g.rotation.x = Math.PI / 2;
      return g;
    },
    chip(bm, gl) {
      const g = new THREE.Group();
      g.add(box(0.5, 0.05, 0.5, shared.dark));
      g.add(at(box(0.36, 0.04, 0.36, shared.metal), 0, 0.045, 0));                   // heat spreader
      g.add(at(cyl(0.16, 0.12, bm), 0, 0.12, 0));                                    // AIO pump block
      g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 6, seg), gl).rotateX(Math.PI / 2), 0, 0.185, 0));
      return g;
    },
    module(bm, gl) {
      const g = new THREE.Group();
      g.add(slab(0.5, 0.3, 0.24, 0.04, bm));
      g.add(at(box(0.38, 0.05, 0.01, gl), 0, 0.06, 0.135));
      for (let i = 0; i < 5; i++) g.add(at(box(0.015, 0.16, 0.06, shared.metal), -0.18 + i * 0.09, -0.04, 0.14)); // fins
      return g;
    },
    disk(bm, gl) {
      const g = new THREE.Group();
      [0, 1, 2].forEach(i => g.add(at(cyl(0.22, 0.07, i === 1 ? shared.metal : bm), 0, i * 0.09 - 0.09, 0)));
      g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.01, 6, seg), gl).rotateX(Math.PI / 2), 0, 0.13, 0));
      return g;
    },
    screen(bm, gl) {
      const g = new THREE.Group();
      g.add(slab(0.64, 0.4, 0.03, 0.03, bm));
      g.add(at(box(0.56, 0.32, 0.005, gl), 0, 0.01, 0.022));
      g.add(at(box(0.06, 0.16, 0.03, bm), 0, -0.27, -0.02)); g.add(at(box(0.28, 0.02, 0.14, bm), 0, -0.35, 0));
      return g;
    },
    headset(bm, gl) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.045, 8, seg, Math.PI), bm));             // band
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 6, seg, Math.PI * 0.8), shared.soft).rotateZ(Math.PI * 0.1)); // padding
      [-1, 1].forEach(s => {
        g.add(at(box(0.03, 0.2, 0.05, shared.metal), s * 0.48, -0.05, 0));                         // slider
        const cup = at(cyl(0.19, 0.12, bm), s * 0.5, -0.24, 0); cup.rotation.z = Math.PI / 2; g.add(cup);
        const cush = at(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 8, seg), shared.soft), s * 0.43, -0.24, 0); cush.rotation.y = Math.PI / 2; g.add(cush);
        const ring = at(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, seg), gl), s * 0.565, -0.24, 0); ring.rotation.y = Math.PI / 2; g.add(ring);
      });
      g.add(tube([[-0.55, -0.3, 0.05], [-0.5, -0.42, 0.25], [-0.32, -0.46, 0.42]], 0.015, shared.dark)); // boom mic
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), gl), -0.3, -0.46, 0.44));
      return g;
    },
    camera(bm, gl) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.5, 6, seg), bm).rotateZ(Math.PI / 2));
      const fr = 0.18;
      g.add(at(cyl(0.15, 0.04, shared.metal), 0, 0, fr).rotateX(Math.PI / 2));
      g.add(at(cyl(0.12, 0.05, shared.dark), 0, 0, fr + 0.01).rotateX(Math.PI / 2));
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, seg, 10, 0, Math.PI * 2, 0, Math.PI / 2), shared.lens).rotateX(Math.PI / 2), 0, 0, fr + 0.03));
      g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), gl), 0.24, 0.06, 0.15)); // status LED
      g.add(at(cyl(0.035, 0.1, shared.metal), 0, -0.2, 0));                              // hinge
      g.add(at(box(0.3, 0.04, 0.22, bm), 0, -0.27, -0.02));                              // clip
      g.add(at(box(0.3, 0.2, 0.03, bm), 0, -0.36, -0.12));
      return g;
    },
    glasses(bm, gl) {
      const g = new THREE.Group();
      const front = rrect(1.18, 0.36, 0.12);
      [-0.29, 0.29].forEach(x => front.holes.push(new THREE.Path(rrect(0.48, 0.26, 0.1).getPoints().map(p => new THREE.Vector2(p.x + x, p.y)))));
      const fg = new THREE.ExtrudeGeometry(front, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: lo ? 4 : 8 });
      fg.translate(0, 0, -0.025); g.add(new THREE.Mesh(fg, bm));
      [-0.29, 0.29].forEach(x => {
        g.add(at(slab(0.47, 0.25, 0.012, 0.09, shared.glass, 0.004), x, 0, 0.02));   // outer lens
        g.add(at(slab(0.36, 0.18, 0.004, 0.06, gl, 0.002), x, 0, -0.02));          // the display behind it
      });
      [-0.05, 0.05].forEach(x => g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), shared.soft), x, -0.12, -0.04))); // nose pads
      [-1, 1].forEach(s => {
        g.add(at(cyl(0.02, 0.06, shared.metal), s * 0.6, 0.06, -0.04));               // hinge
        g.add(at(box(0.03, 0.06, 0.9, bm), s * 0.61, 0.06, -0.5));                     // temple
        g.add(at(box(0.012, 0.03, 0.25, shared.dark), s * 0.627, 0.06, -0.28));        // speaker grille
      });
      g.add(tube([[0.61, 0.03, -0.95], [0.62, -0.25, -1.05], [0.5, -0.7, -0.9], [0.3, -1.0, -0.6]], 0.014, shared.dark)); // USB-C cable
      return g;
    },
    neckband(bm, gl) {
      const g = new THREE.Group();
      const pts = [[-0.55, 0, 0.35], [-0.62, 0, 0], [-0.45, 0, -0.4], [0, 0, -0.55], [0.45, 0, -0.4], [0.62, 0, 0], [0.55, 0, 0.35]];
      g.add(tube(pts, 0.08, bm));
      g.add(tube(pts.slice(1, 6).map(p => [p[0] * 1.0, 0.075, p[2] * 1.0]), 0.012, gl));  // light strip
      [-1, 1].forEach(s => {
        g.add(at(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, seg), bm).rotateX(Math.PI / 2), s * 0.55, 0, 0.45)); // end pods
        g.add(at(box(0.06, 0.02, 0.03, shared.dark), s * 0.55, 0, 0.66));               // USB-C port
      });
      g.add(at(cyl(0.03, 0.02, gl), 0.62, 0.08, 0.05));                                // button
      return g;
    },
    phone(bm, gl) {
      const g = new THREE.Group();
      g.add(slab(0.42, 0.86, 0.05, 0.07, bm, 0.012));
      g.add(at(slab(0.39, 0.82, 0.004, 0.06, shared.dark, 0.002), 0, 0, 0.033));     // bezel
      g.add(at(slab(0.37, 0.79, 0.004, 0.055, gl, 0.002), 0, 0, 0.037));             // screen
      g.add(at(cyl(0.012, 0.01, shared.dark), 0, 0.37, 0.04).rotateX(Math.PI / 2));   // punch-hole camera
      [0.3, 0.2, 0.1].forEach(y => g.add(at(cyl(0.04, 0.03, shared.lens), -0.12, y, -0.045).rotateX(Math.PI / 2))); // camera rings
      [0.3, 0.2, 0.1].forEach(y => g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 6, seg), shared.metal), -0.12, y, -0.06)));
      return g;
    },
    laptop(bm, gl) {
      const g = new THREE.Group();
      const base = slab(1, 0.66, 0.05, 0.04, bm); base.rotation.x = -Math.PI / 2; g.add(base);
      const rows = 5, cols = 12, keyGeo = new THREE.BoxGeometry(0.06, 0.012, 0.055);
      const keys = new THREE.InstancedMesh(keyGeo, shared.dark, rows * cols), m = new THREE.Matrix4();
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { m.makeTranslation(-0.38 + c * 0.069, 0.035, -0.2 + r * 0.064); keys.setMatrixAt(r * cols + c, m); }
      g.add(keys);
      g.add(at(box(0.3, 0.004, 0.16, shared.dark), 0, 0.03, 0.22));                  // touchpad
      g.add(at(cyl(0.025, 0.9, shared.metal), 0, 0.03, -0.33).rotateZ(Math.PI / 2));  // hinge
      const lid = new THREE.Group();
      lid.add(at(slab(1, 0.64, 0.03, 0.04, bm), 0, 0.32, 0));
      lid.add(at(box(0.9, 0.54, 0.004, gl), 0, 0.33, 0.02));
      lid.rotation.x = -0.28; g.add(at(lid, 0, 0.03, -0.34));
      return g;
    }
  };
  return { build: (shape, bm, gl, extra = {}) => B[shape](bm, gl, extra.caseMat, extra.edgeMat) };
}
