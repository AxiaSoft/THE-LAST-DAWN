import { carriage } from "./district/rolling-stock.js";
import * as T from "three";
export const clues = {
  doll: {
    c: 0,
    p: [49, 0.52, 4.1],
    late: [28, 1.174, 3.1],
    name: ["Mended doll", "عروسک رفو‌شده"],
    hint: [
      "Under the bunk; later with the luggage",
      "زیر تخت؛ بعداً کنار بار مسافران",
    ],
    line: "memory1",
  },
  photo: {
    c: 1,
    p: [-10, 0.75, 19],
    name: ["Garden photograph", "عکس باغ"],
    hint: ["Beside the clinic crate", "کنار صندوق درمانگاه"],
    line: "memory2",
  },
  manifest: {
    c: 2,
    p: [-16, 0.91, 13],
    name: ["Dispatch log", "دفتر اعزام"],
    hint: ["Under the archive shelves", "زیر قفسهٔ بایگانی"],
    line: "log",
  },
  carbon: {
    c: 3,
    p: [2, 1.116, 24.1],
    name: ["Unburned carbon copy", "کاربن نسوخته"],
    hint: ["Platform ticket window", "دریچهٔ بلیت سکو"],
    line: "carbon",
  },
};
export function dawnSets(g) {
  const root = new T.Group();
  g.scene.add(root);
  const groups = {};
  function section(k) {
    let o = new T.Group();
    groups[k] = o;
    root.add(o);
    return o;
  }
  const storyMaterial = new Map();
  const mat = (c) => {
    if (!storyMaterial.has(c)) {
      const m = new T.MeshStandardMaterial({
        color: c,
        roughness: 0.85,
        map: g.city.mats.cloth.map,
        roughnessMap: g.city.mats.cloth.roughnessMap,
      });
      storyMaterial.set(c, m);
    }
    return storyMaterial.get(c);
  };
  function mesh(p, geo, c, x, y, z) {
    let m = new T.Mesh(geo, typeof c === "number" ? mat(c) : c);
    m.position.set(x, y, z);
    p.add(m);
    return m;
  }
  const box = (p, x, y, z, w, h, d, c) =>
    mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z);
  const orb = (p, x, y, z, rx, ry, rz, c) => {
    const o = mesh(p, new T.SphereGeometry(1, 12, 9), c, x, y, z);
    o.scale.set(rx, ry, rz);
    return o;
  };
  const { train, place } = carriage(g.city);
  const entry = g.city.entry;
  const lever = new T.Group();
  const portrait = new T.TextureLoader().load("/assets/roya.jpg");
  portrait.colorSpace = T.SRGBColorSpace;
  function photo(p, x, y, z, w = 0.38, h = 0.4) {
    box(p, x, y, z, w + 0.05, h + 0.05, 0.035, 0xc7b69a);
    mesh(
      p,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: portrait, side: T.DoubleSide }),
      x,
      y,
      z + 0.022,
    );
  }
  const gallery = section("gallery");
  photo(gallery, 52, 1.53, 3.87, 0.49, 0.51);
  const second = new T.Group();
  gallery.add(second);
  const memorial = section("memorial");
  const photoPair = (p, n, x, y, z) => {
    let t = new T.TextureLoader().load("/assets/" + n + "-photo.jpg");
    t.colorSpace = T.SRGBColorSpace;
    box(p, x, y, z, 0.48, 0.52, 0.044, 0x9e8664);
    mesh(
      p,
      new T.PlaneGeometry(0.42, 0.46),
      new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }),
      x,
      y,
      z + 0.025,
    );
  };
  photoPair(second, "navid", 52.64, 1.53, 3.87);
  photo(memorial, 1.68, 1.34, 24.04);
  photoPair(memorial, "arman", 2.24, 1.34, 24.04);
  memorial.rotation.y = Math.PI;
  memorial.position.set(4, 0, 48.08);
  const file = new T.Group();
  box(file, 0, 0, 0, 0.28, 0.026, 0.19, 0xb5936b);
  box(file, -0.02, 0.02, 0, 0.18, 0.007, 0.15, 0xdbcfb1);
  root.add(file);

  let doll = new T.Group();
  orb(doll, 0, 0.15, 0, 0.087, 0.084, 0.074, 0xd0a484);
  orb(doll, 0, 0.207, -0.006, 0.089, 0.05, 0.077, 0x5d4840);
  orb(doll, 0, 0, 0, 0.1, 0.125, 0.066, 0xb37966);
  for (let n of [-1, 1]) {
    orb(doll, n * 0.027, 0.156, 0.068, 0.009, 0.009, 0.007, 0x382e2a);
    orb(doll, n * 0.105, 0.03, 0, 0.036, 0.083, 0.033, 0xb78f74);
    orb(doll, n * 0.047, -0.136, 0, 0.039, 0.068, 0.037, 0x796756);
  }
  let items = {};
  for (let [id, d] of Object.entries(clues)) {
    let o = section(id);
    items[id] = o;
    o.position.fromArray(d.p);
    if (id === "doll") o.add(doll);
    else if (id === "photo") photo(o, 0, 0.225, 0);
    else {
      for (let i = 0; i < 4; i++)
        box(o, 0, i * 0.015, 0, 0.39, 0.012, 0.28, 0xc6b593);
      for (let j = 0; j < 5; j++)
        box(o, 0, 0.055, -0.09 + j * 0.042, 0.29, 0.005, 0.008, 0x585c56);
    }
    const ring = mesh(
      o,
      new T.TorusGeometry(0.21, 0.01, 6, 24),
      new T.MeshBasicMaterial({ color: 0xf6c278 }),
      0,
      0.34,
      0,
    );
    ring.name = "glint";
  }
  return {
    root,
    train,
    lever,
    entry,
    items,
    groups,
    second,
    memorial,
    file,
    setup(s) {
      root.add(file);
      file.visible = false;
      file.rotation.set(0, 0, 0);
      second.visible = false;
      let c = s.chapter,
        k = s.decision;
      for (let o of Object.values(groups)) o.visible = false;
      g.city.setZones(s);
      gallery.visible = c === 5 && k === "fall";
      place(-4, c >= 3 && !(c === 5 && k !== "deal"));
      for (let [id, d] of Object.entries(clues)) {
        let o = items[id];
        o.visible = (c === d.c || c === 4) && !s.memories.includes(id);
        o.position.fromArray(c === 4 && d.late ? d.late : d.p);
      }
    },
    tick(t) {
      for (let o of Object.values(items))
        if (o.visible) {
          let r = o.getObjectByName("glint");
          r.rotation.y = t * 1.3;
          r.position.y = 0.35 + Math.sin(t * 2) * 0.04;
        }
    },
    depart(k) {
      place(-4 + k * k * 31, true);
      lever.rotation.z = 0.5;
    },
  };
}
