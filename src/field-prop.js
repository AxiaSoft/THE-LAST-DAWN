import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// Exterior-only invented stage prop. All pieces share a grip-space origin.
let library;
function build() {
  let seed = 339;
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  function finish(type) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d"),
      im = x.createImageData(256, 256);
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        let n = (rnd() - 0.5) * 17;
        const w =
          type === "wood"
            ? Math.sin(
                i * 0.19 +
                  4 * Math.sin(j * 0.021) +
                  0.9 * Math.sin(i * 0.059 + j * 0.01),
              ) * 15
            : Math.sin(j * 1.62) * 3;
        let base =
          type === "wood"
            ? [123, 82, 53]
            : type === "cloth"
              ? [84, 86, 70]
              : [85, 96, 99];
        for (let k = 0; k < 3; k++)
          im.data[(256 * j + i) * 4 + k] = base[k] + n + w;
        im.data[(256 * j + i) * 4 + 3] = 255;
      }
    x.putImageData(im, 0, 0);
    x.lineWidth = 0.75;
    for (let i = 0; i < 310; i++) {
      let a = rnd() * 256,
        b = rnd() * 256;
      x.strokeStyle = type === "wood" ? "#41291f60" : "#d7c7a341";
      x.beginPath();
      x.moveTo(a, b);
      x.lineTo(a + rnd() * 19, b + rnd() * 3);
      x.stroke();
    }
    if (type === "wood") {
      x.strokeStyle = "#372d26a0";
      for (let i = -256; i < 512; i += 9)
        for (let k of [-1, 1]) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i + k * 212, 256);
          x.stroke();
        }
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      map,
      metalness: type === "steel" ? 0.52 : 0.03,
      roughness: type === "steel" ? 0.48 : 0.82,
    });
  }
  const steel = finish("steel"),
    wood = finish("wood"),
    dark = new T.MeshStandardMaterial({
      color: 0x393e3d,
      roughness: 0.48,
      metalness: 0.4,
    }),
    brass = new T.MeshStandardMaterial({
      color: 0xae9568,
      metalness: 0.45,
      roughness: 0.58,
    });
  let base = new T.Group();
  function part(geo, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    base.add(m);
    return m;
  }
  // Outline drawn in longitudinal/elevation space, chamfered around the silhouette.
  function profile(points, width, mat, x = 0) {
    const shape = new T.Shape();
    points.forEach(([z, y], i) =>
      i ? shape.lineTo(-z, y) : shape.moveTo(-z, y),
    );
    shape.closePath();
    let geo = new T.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.002,
      bevelThickness: 0.002,
      curveSegments: 7,
    });
    geo.translate(0, 0, -width / 2);
    geo.rotateY(Math.PI / 2);
    let uv = geo.attributes.uv,
      pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        0.05 + (pos.getZ(i) + 0.095) * 2.8,
        0.05 + (pos.getY(i) + 0.095) * 4.2,
      );
    return part(geo, mat, x);
  }
  profile(
    [
      [-0.069, 0.052],
      [-0.064, 0.065],
      [-0.045, 0.072],
      [0.145, 0.072],
      [0.167, 0.065],
      [0.171, 0.051],
      [0.161, 0.041],
      [-0.045, 0.038],
      [-0.071, 0.042],
    ],
    0.034,
    steel,
  );
  profile(
    [
      [-0.066, 0.044],
      [0.149, 0.044],
      [0.159, 0.034],
      [0.14, 0.026],
      [0.052, 0.026],
      [0.032, 0.032],
      [-0.005, 0.024],
      [-0.019, -0.069],
      [-0.034, -0.081],
      [-0.067, -0.073],
      [-0.064, -0.056],
      [-0.044, 0.011],
      [-0.071, 0.026],
    ],
    0.031,
    dark,
  );
  const panel = [
    [-0.044, 0.018],
    [-0.016, 0.016],
    [-0.016, -0.005],
    [-0.033, -0.066],
    [-0.052, -0.07],
    [-0.062, -0.06],
  ];
  for (const side of [-1, 1]) {
    profile(panel, 0.006, wood, 0.018 * side);
    for (const [y, z] of [
      [0.002, -0.032],
      [-0.053, -0.045],
    ]) {
      let pin = part(
        new T.CylinderGeometry(0.0036, 0.0036, 0.003, 12),
        brass,
        0.024 * side,
        y,
        z,
      );
      pin.rotation.z = Math.PI / 2;
    }
    for (let i = 0; i < 7; i++)
      profile(
        [
          [-0.058 + i * 0.005, 0.049],
          [-0.056 + i * 0.005, 0.049],
          [-0.05 + i * 0.005, 0.066],
          [-0.052 + i * 0.005, 0.066],
        ],
        0.001,
        dark,
        0.018 * side,
      );
  }
  const curve = new T.CatmullRomCurve3(
    [
      [0, 0.031, 0.058],
      [0, 0.003, 0.055],
      [0, -0.012, 0.039],
      [0, -0.014, 0.001],
      [0, -0.006, -0.015],
    ].map((p) => new T.Vector3(...p)),
  );
  part(new T.TubeGeometry(curve, 20, 0.0046, 8, false), steel);
  let lip = part(
    new T.TorusGeometry(0.009, 0.0035, 10, 24),
    steel,
    0,
    0.055,
    0.173,
  );
  part(new T.CircleGeometry(0.009, 20), dark, 0, 0.055, 0.173);
  profile(
    [
      [0.125, 0.071],
      [0.135, 0.071],
      [0.138, 0.078],
      [0.129, 0.079],
    ],
    0.004,
    dark,
  );
  profile(
    [
      [-0.057, 0.07],
      [-0.043, 0.07],
      [-0.045, 0.077],
      [-0.056, 0.078],
    ],
    0.021,
    dark,
  );
  const sets = new Map();
  for (const m of base.children.slice()) {
    m.updateMatrix();
    let ge = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    ge.applyMatrix4(m.matrix);
    if (!sets.has(m.material)) sets.set(m.material, []);
    sets.get(m.material).push(ge);
    base.remove(m);
  }
  for (const [material, geos] of sets) {
    base.add(new T.Mesh(mergeGeometries(geos), material));
    geos.forEach((g) => g.dispose());
  }
  return {
    base,
    cloth: finish("cloth"),
    glove: new T.MeshStandardMaterial({ color: 0x58483b, roughness: 0.85 }),
  };
}
export function prop() {
  library ??= build();
  let g = library.base.clone();
  const tip = new T.Object3D();
  tip.name = "StageTip";
  tip.position.set(0, 0.055, 0.175);
  g.add(tip);
  return g;
}
export function firstPersonRig() {
  let group = new T.Group(),
    gun = prop();
  group.add(gun);
  function limb(points, r, m) {
    let c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    group.add(new T.Mesh(new T.TubeGeometry(c, 9, r, 10, false), m));
  }
  const { glove, cloth } = library;
  limb(
    [
      [-0.13, -0.19, -0.28],
      [-0.045, -0.105, -0.18],
      [-0.012, -0.039, -0.077],
    ],
    0.04,
    cloth,
  );
  limb(
    [
      [-0.014, -0.045, -0.08],
      [0.005, -0.042, -0.057],
      [0.018, -0.028, -0.034],
    ],
    0.029,
    glove,
  );
  for (let i = 0; i < 3; i++)
    limb(
      [
        [0.015, -0.023 - i * 0.012, -0.056],
        [0.026, -0.016 - i * 0.012, -0.027],
        [0.017, -0.015 - i * 0.012, -0.012],
        [-0.003, -0.02 - i * 0.012, -0.014],
      ],
      0.0085,
      glove,
    );
  group.rotation.set(-0.035, Math.PI + 0.25, -0.075);
  group.userData.gun = gun;
  return group;
}
