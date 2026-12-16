// District construction kit. Real metres in geometry and texture space; shared assets,
// per-room draw batches and identical surveyed volumes for navigation and cover.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const palette = {
  brick: ["brick", 2.15, 0xffffff],
  lime: ["salt", 2.6, 0xe8e3cd],
  plaster: ["plaster", 2.25, 0xf5ebce],
  stone: ["slab", 2.4, 0xe8dfca],
  slate: ["slab", 1.7, 0x766e61],
  oak: ["timber", 1.7, 0xe4c399],
  walnut: ["timber", 1.7, 0x9a7859],
  iron: ["steel", 1.25, 0x888e82, 0.63],
  enamel: ["steel", 1.5, 0x7da7a2, 0.37],
  brass: ["steel", 0.8, 0xc5a26c, 0.64],
  roof: ["roof", 2.4, 0x9ca6a3, 0.49],
  rust: ["roof", 1.9, 0xa77755, 0.45],
  rail: ["steel", 1, 0xb4a998, 0.76],
  coal: ["ballast", 1.9, 0x8e8981],
  road: ["road", 3.4, 0xd8d5c9],
  tile: ["tile", 2.2, 0xe0c2a2],
  soil: ["mud", 2.8, 0xceba9e],
  grass: ["turf", 2.4, 0xc1c785],
  bark: ["bark", 1.7, 0xbda27d],
  leaf: ["turf", 1.4, 0xb8c777],
  leaf2: ["turf", 1.2, 0x97ac76],
  cloth: ["cloth", 0.93, 0x919a88],
  umber: ["cloth", 0.85, 0xc49572],
  glass: ["slab", 2.6, 0x9db6b9, 0.56],
  light: ["cloth", 0.6, 0xffe3aa],
};
const V = (x, y, z) => new T.Vector3(x, y, z),
  baseBox = new T.BoxGeometry(1, 1, 1);
export class Fabric {
  constructor(city) {
    this.city = city;
    this.rooms = {};
    this.materials = {};
    this.units = {};
    this.log = [];
    this.survey = [];
    this.geo = new Map();
    const load = new T.TextureLoader(),
      cache = {};
    for (let [k, [id, repeat, color, metal = 0]] of Object.entries(palette)) {
      let maps = (cache[id] ??= ["c", "n", "r"].map((s) => {
        if(city.software&&s!=='c')return null;
        let t = load.load('/assets/district/'+id+'-'+(city.software?'lite':s)+'.webp');
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.anisotropy = 4;
        if (s === "c") t.colorSpace = T.SRGBColorSpace;
        return t;
      }));
      let m = new T.MeshStandardMaterial({
        map: maps[0],
        normalMap: maps[1],
        roughnessMap: maps[2],
        roughness: k === "glass" ? 0.24 : 0.96,
        metalness: metal,
        color,
      });
      m.normalScale.setScalar(k === "glass" ? 0.07 : 0.66);
      m.name = "Works / " + k;
      if (k === "light") {
        m.emissive.set(0xffc17c);
        m.emissiveIntensity = 0.85;
      }
      this.materials[k] = m;
      this.units[k] = repeat;
    }
    const glass = load.load("/assets/district/glass-c.webp");
    glass.colorSpace = T.SRGBColorSpace;
    glass.wrapS = glass.wrapT = T.RepeatWrapping;
    this.materials.glass.map = glass;
    this.materials.glass.color.set(0xe8f2f1);
    this.materials.glass.emissive.set(0x26383c);
    this.materials.light.color.set(0xffedc7);
    const leaf = load.load("/assets/district/willow-spray.png");
    leaf.colorSpace = T.SRGBColorSpace;
    for (let [i, k] of ["leaf", "leaf2"].entries()) {
      this.materials[k] = new T.MeshStandardMaterial({
        map: leaf,
        alphaTest: 0.46,
        side: T.DoubleSide,
        roughness: 0.95,
        color: i ? 0xc9d2ba : 0xf6eed0,
      });
    }
    this.group("district");
  }
  group(name) {
    if (!this.rooms[name]) {
      let g = new T.Group();
      g.name = name;
      this.city.scene.add(g);
      this.rooms[name] = g;
    }
    this.name = name;
    return this.rooms[name];
  }
  piece(geo, k, x, y, z, rot = [0, 0, 0], name = k) {
    let o = new T.Mesh(geo, this.materials[k]);
    o.name = name;
    o.position.set(x, y, z);
    o.rotation.set(...rot);
    o.castShadow = o.receiveShadow = true;
    this.rooms[this.name].add(o);
    return o;
  }
  shaped(key, create, k) {
    key += ":" + k;
    if (this.geo.has(key)) return this.geo.get(key);
    let geom = create(),
      p = geom.attributes.position,
      n = geom.attributes.normal,
      u = geom.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let nx = Math.abs(n.getX(i)),
        ny = Math.abs(n.getY(i)),
        nz = Math.abs(n.getZ(i)),
        a = nx > nz && nx > ny ? p.getZ(i) : p.getX(i),
        b = ny > Math.max(nx, nz) ? p.getZ(i) : p.getY(i);
      u.setXY(i, a / this.units[k] + 0.27, b / this.units[k] + 0.53);
    }
    this.geo.set(key, geom);
    return geom;
  }
  box(k, x, y, z, w, h, d, solid = false, rot = [0, 0, 0], label = k) {
    let geo = this.shaped("b" + [w, h, d], () => new T.BoxGeometry(w, h, d), k),
      o = this.piece(geo, k, x, y, z, rot, label);
    if (solid) this.hull(x, y, z, w, h, d, label);
    return o;
  }
  // y is bottom for all planted furniture, supports, partitions and columns.
  stand(k, x, bottom, z, w, h, d, solid = true, label = k) {
    return this.box(k, x, bottom + h / 2, z, w, h, d, solid, undefined, label);
  }
  cylinder(k, x, y, z, top, base, h, seg = 16, rot = [0, 0, 0]) {
    let key = `c${[top, base, h, seg, k]}`;
    let geom = this.geo.get(key);
    if (!geom) {
      geom = new T.CylinderGeometry(top, base, h, seg);
      let uv = geom.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          (uv.getX(i) * Math.PI * (top + base)) / this.units[k],
          (uv.getY(i) * h) / this.units[k],
        );
      this.geo.set(key, geom);
    }
    return this.piece(geom, k, x, y, z, rot);
  }
  beam(k, a, b, r = 0.055) {
    let A = V(...a),
      B = V(...b),
      v = B.clone().sub(A),
      m = A.clone().lerp(B, 0.5),
      o = this.cylinder(k, ...m.toArray(), r, r, v.length(), 8);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
    return o;
  }
  hull(x, y, z, w, h, d, label = "solid") {
    let b = new T.Box3(
      V(x - w / 2, y - h / 2, z - d / 2),
      V(x + w / 2, y + h / 2, z + d / 2),
    );
    this.city.addVolume(this.name, b, label);
    return b;
  }
  sign(x, y, z, w, h, fa, en, side = 0, dark = "#1c484a") {
    let c = document.createElement("canvas");
    c.width = 768;
    c.height = 256;
    let a = c.getContext("2d");
    a.fillStyle = dark;
    a.fillRect(0, 0, 768, 256);
    a.strokeStyle = "#cdb687";
    a.lineWidth = 3;
    a.strokeRect(9, 9, 750, 238);
    a.textAlign = "center";
    a.fillStyle = "#efe2c5";
    a.font = "bold 75px Tahoma";
    a.fillText(fa, 384, 124, 704);
    a.fillStyle = "#dcc79d";
    a.font = "32px monospace";
    a.fillText(en, 384, 194, 700);
    for (let X of [24, 744])
      for (let Y of [24, 232]) {
        a.beginPath();
        a.arc(X, Y, 4, 0, 7);
        a.fill();
      }
    let tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    let o = new T.Mesh(
      new T.BoxGeometry(w, h, 0.028),
      new T.MeshStandardMaterial({
        map: tex,
        roughness: 0.48,
        metalness: 0.19,
      }),
    );
    o.position.set(x, y, z);
    o.rotation.y = side;
    this.rooms[this.name].add(o);
    return o;
  }
  lamp(x, y, z, drop = 0.42) {
    this.beam("iron", [x, y, z], [x, y - drop, z], 0.021);
    this.cylinder("enamel", x, y - drop - 0.075, z, 0.065, 0.255, 0.15);
    this.cylinder("light", x, y - drop - 0.158, z, 0.223, 0.192, 0.025, 16);
  }
  table(x, z, w, d, top, style = "oak", base = 0) {
    let thick = 0.09;
    this.box(style, x, top - thick / 2, z, w, thick, d);
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        this.stand(
          "iron",
          x + a * (w / 2 - 0.075),
          base,
          z + b * (d / 2 - 0.075),
          0.09,
          top - base - thick,
          0.09,
          false,
        );
    this.hull(x, (top + base) / 2, z, w, top - base, d, "table");
  }
  // Barrel vault bands and masonry springers are actual wedge prisms, not painted arches.
  arch(x, y, z, r, thick, depth, k = "brick", N = 18) {
    for (let i = 0; i < N; i++) {
      let s = new T.Shape(),
        a = (i * Math.PI) / N,
        b = ((i + 1) * Math.PI) / N;
      for (let [j, t] of [
        [r, a],
        [r + thick, a],
        [r + thick, b],
        [r, b],
      ].entries()) {
        let [R, A] = t;
        s[j ? "lineTo" : "moveTo"](Math.cos(A) * R, Math.sin(A) * R);
      }
      s.closePath();
      let g = this.shaped(
        `arch${[r, thick, depth, N, i]}`,
        () => new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }),
        k,
      );
      this.piece(g, k, x, y, z - depth / 2);
    }
  }
  finish() {
    // Share repeated geometry via instancing; merge unique trim in spatial cells.
    this.city.drawCells = [];
    for (let [zone, root] of Object.entries(this.rooms)) {
      let buckets = new Map();
      for (let o of [...root.children]) {
        if (!o.isMesh) continue;
        this.log.push([zone, o.name, ...o.position.toArray()]);
        this.survey.push({
          zone,
          tag: o.name || o.material.name || "trim",
          b: new T.Box3().setFromObject(o),
        });
        o.updateMatrix();
        let key = [
          Math.floor(o.position.x / (this.city.software?24:14)),
          Math.floor(o.position.z / (this.city.software?24:14)),
          o.material.uuid,
        ].join(":");
        let a = buckets.get(key) || [];
        a.push(o);
        buckets.set(key, a);
      }
      for (let a of buckets.values()) {
        let by = new Map(),
          remaining = [];
        for (let o of a) {
          let os = by.get(o.geometry) || [];
          os.push(o);
          by.set(o.geometry, os);
        }
        let cpu = [];
        for (let [geo, os] of by) {
          if (os.length >= 5) {
            let m = new T.InstancedMesh(geo, os[0].material, os.length);
            os.forEach((o, i) => m.setMatrixAt(i, o.matrix));
            m.castShadow = m.receiveShadow = true;
            m.computeBoundingSphere();
            root.add(m);
            os.forEach((o) => (o.userData.packet = m));
            cpu.push(...os);
          } else remaining.push(...os);
        }
        if (remaining.length) {
          let parts = remaining.map((o) => {
              let g = o.geometry.index
                ? o.geometry.toNonIndexed()
                : o.geometry.clone();
              return g.applyMatrix4(o.matrix);
            }),
            geom = mergeGeometries(parts);
          parts.forEach((p) => p.dispose());
          let m = new T.Mesh(geom, a[0].material);
          geom.computeBoundingSphere();
          m.castShadow = m.receiveShadow = true;
          root.add(m);
          cpu.push(m);
        }
        a.forEach((o) => root.remove(o));
        for (let m of cpu) {
          m.updateMatrixWorld();
          if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
          let sphere = m.geometry.boundingSphere
            .clone()
            .applyMatrix4(m.matrixWorld);
          this.city.drawCells.push({ m, sphere, root });
        }
      }
    }
  }
}
