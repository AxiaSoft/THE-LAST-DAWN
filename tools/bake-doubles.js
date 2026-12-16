// Run in the Vite browser via bake-doubles.mjs. Sample the actual dressed cast in a
// neutral pose, collapse by geometric error, and retain two skin weights and atlas UVs.
import { Actor, loadActors } from "../src/animation.js";
import * as T from "three";
import { MeshoptSimplifier as S } from "three/addons/libs/meshopt_simplifier.module.js";
export async function bake() {
  await S.ready;
  await loadActors();
  let all = {};
  const V = () => new T.Vector3();
  for (let name of ["Arman", "Navid", "Patrol", "Leila", "Nika", "Sami"]) {
    const a = new Actor(name);
    a.update(0.38);
    a.root.updateMatrixWorld(true);
    let bones = [],
      bi = {},
      pos = [],
      uv = [],
      ji = [],
      wt = [],
      idx = [];
    const specs = [
      ["Hips", ""],
      ["Spine", "Hips"],
      ["Chest", "Spine"],
      ["Neck", "Chest"],
      ["Head", "Neck"],
      ["Jaw", "Head"],
      ["Braid", "Head"],
      ["ScarfTail", "Chest"],
    ];
    for (const s of ["Left", "Right"])
      for (const [k, p] of [
        ["Arm", "Chest"],
        ["ForeArm", s + "Arm"],
        ["Hand", s + "ForeArm"],
        ["Thigh", "Hips"],
        ["Shin", s + "Thigh"],
        ["Foot", s + "Shin"],
      ])
        specs.push([s + k, p]);
    let bj = new Map();
    for (const [k, p] of specs) {
      let n = a.model.getObjectByName(
        (name === "Patrol" ? "mixamorig" : "") +
          (a.custom
            ? k
            : k
                .replace("Chest", "Spine2")
                .replace("Thigh", "UpLeg")
                .replace("Shin", "Leg")),
      );
      let pt = n
        ? n.getWorldPosition(V()).toArray()
        : bones[bi[p]].slice(2).map((x) => x / 1000);
      bi[k] = bones.length;
      if (n) bj.set(n, bi[k]);
      bones.push([k, p, ...pt.map((x) => Math.round(1000 * x))]);
    }
    const meshes = [];
    a.model.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });
    const cn = document.createElement("canvas");
    cn.width = cn.height = 768;
    const ctx = cn.getContext("2d");
    let slots = Math.ceil(Math.sqrt(meshes.length)),
      size = Math.floor(768 / slots);
    function bone(n) {
      while (n && !bj.has(n)) n = n.parent;
      return bj.get(n) || 0;
    }
    for (let mi = 0; mi < meshes.length; mi++) {
      const o = meshes[mi],
        g = o.geometry,
        at = g.attributes,
        m = o.material;
      let x = (mi % slots) * size,
        y = Math.floor(mi / slots) * size;
      ctx.fillStyle = "#" + m.color.getHexString();
      ctx.fillRect(x, y, size, size);
      if (m.map?.image) {
        ctx.drawImage(m.map.image, x, y, size, size);
        ctx.globalCompositeOperation = "multiply";
        ctx.fillRect(x, y, size, size);
        ctx.globalCompositeOperation = "source-over";
      }
      let xyz = new Float32Array(at.position.count * 3);
      for (let i = 0; i < at.position.count; i++) {
        o.getVertexPosition(i, V())
          .applyMatrix4(o.matrixWorld)
          .toArray(xyz, i * 3);
      }
      let orig =
          g.index?.array ||
          Uint32Array.from({ length: at.position.count }, (_, i) => i),
        budget =
          name === "Patrol"
            ? 2100
            : /Head|Portrait/.test(o.name + " " + m.name)
              ? 780
              : 370;
      let ib = orig;
      if (orig.length > 3 * budget) {
        ib = S.simplify(orig, xyz, 3, 3 * budget, 0.095)[0];
        if (ib.length > budget * 5)
          ib = S.simplifySloppy(orig, xyz, 3, null, 3 * budget, 0.12)[0];
        if (!ib.length) ib = orig;
      }
      let lookup = new Map();
      for (const i of ib) {
        if (!lookup.has(i)) {
          lookup.set(i, pos.length / 3);
          pos.push(
            ...xyz.slice(i * 3, i * 3 + 3).map((x) => Math.round(x * 1000)),
          );
          const u = at.uv?.getX(i) || 0,
            v = at.uv?.getY(i) || 0;
          uv.push(
            Math.round(x + 0.5 + T.MathUtils.clamp(u, 0, 1) * (size - 1)),
            Math.round(
              y +
                0.5 +
                T.MathUtils.clamp(m.map?.flipY ? 1 - v : v, 0, 1) * (size - 1),
            ),
          );
          let weights = {};
          if (o.isSkinnedMesh) {
            for (let j = 0; j < 4; j++) {
              let w = at.skinWeight.getComponent(i, j);
              if (w) {
                let b = bone(o.skeleton.bones[at.skinIndex.getComponent(i, j)]);
                weights[b] = (weights[b] || 0) + w;
              }
            }
          } else weights[bone(o)] = 1;
          let best = Object.entries(weights).sort((a, b) => b[1] - a[1]);
          let [f, h] = best;
          ji.push(+f[0], +(h || f)[0]);
          wt.push(h ? Math.round((255 * f[1]) / (f[1] + h[1])) : 255);
        }
        idx.push(lookup.get(i));
      }
    }
    function pack(C, arr) {
      const raw = new Uint8Array(C.from(arr).buffer);
      return btoa(Array.from(raw, (c) => String.fromCharCode(c)).join(""));
    }
    all[name] = {
      bones,
      pos: pack(Int16Array, pos),
      uv: pack(Uint16Array, uv),
      ji: pack(Uint8Array, ji),
      wt: pack(Uint8Array, wt),
      idx: pack(Uint16Array, idx),
      img: cn.toDataURL("image/jpeg", 0.86),
    };
    console.log(name, pos.length / 3, idx.length / 3);
  }
  return all;
}
