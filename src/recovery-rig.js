import * as T from "three";
import packed from "./doubles.json";
// A second skinned LOD of the actual cast, including their painted faces and clothing.
// Embedded independently of the external GLBs so blocked model downloads still work.
const cache = {};
const unpack = (C, s) =>
  new C(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
export function recoveryRig(name) {
  const data = packed[name],
    root = new T.Group(),
    nodes = {},
    bones = [];
  for (const [n, p, x, y, z] of data.bones) {
    const b = new T.Bone();
    b.name = n;
    b.position.set(x / 1000, y / 1000, z / 1000);
    if (p) b.position.sub(nodes[p].getWorldPosition(new T.Vector3()));
    (nodes[p] || root).add(b);
    nodes[n] = b;
    bones.push(b);
  }
  if (!cache[name]) {
    const g = new T.BufferGeometry(),
      pos = unpack(Int16Array, data.pos),
      ji = unpack(Uint8Array, data.ji),
      wt = unpack(Uint8Array, data.wt),
      inds = new Uint16Array(wt.length * 4),
      weights = new Float32Array(inds.length);
    for (let i = 0; i < wt.length; i++) {
      inds[4 * i] = ji[2 * i];
      inds[4 * i + 1] = ji[2 * i + 1];
      weights[4 * i] = wt[i] / 255;
      weights[4 * i + 1] = 1 - weights[4 * i];
    }
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        Float32Array.from(pos, (x) => x / 1000),
        3,
      ),
    );
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        Float32Array.from(unpack(Uint16Array, data.uv), (x) => x / 768),
        2,
      ),
    );
    g.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
    g.setAttribute("skinIndex", new T.BufferAttribute(inds, 4));
    g.setIndex(new T.BufferAttribute(unpack(Uint16Array, data.idx), 1));
    g.computeVertexNormals();
    const map = new T.TextureLoader().load(data.img);
    map.flipY = false;
    map.colorSpace = T.SRGBColorSpace;
    cache[name] = [
      g,
      new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.9 }),
    ];
  }
  const mesh = new T.SkinnedMesh(...cache[name]);
  root.add(mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled = false;
  return root;
}
