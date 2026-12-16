import * as T from "three";
// A riveted two-car suburban set on a 1.44m gauge. Translating carriage, bogies,
// cover and walk collision share the same transform (no stationary ghost train).
export function carriage(city) {
  const f = city.fabric,
    train = new T.Group();
  city.scene.add(train);
  let wheels = [];
  const shell = (geo, k, x, y, z) => {
    let o = new T.Mesh(geo, f.materials[k]);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    train.add(o);
    return o;
  };
  const box = (k, x, y, z, w, h, d) =>
    shell(
      f.shaped("rolling" + [w, h, d], () => new T.BoxGeometry(w, h, d), k),
      k,
      x,
      y,
      z,
    );
  for (let i = 0; i < 2; i++) {
    let X = i * 8.52;
    box("iron", X, 0.84, 0, 7.93, 0.29, 1.94);
    box("enamel", X, 1.44, 0, 8.18, 0.92, 2.35);
    box("brass", X, 1.89, 0, 8.23, 0.06, 2.38);
    for (let s of [-1, 1]) {
      for (let j = 0; j <= 7; j++)
        box("enamel", X - 3.97 + j * 1.134, 2.34, s * 1.143, 0.18, 0.87, 0.08);
      for (let j = 0; j < 7; j++) {
        box("glass", X - 3.404 + j * 1.134, 2.33, s * 1.12, 0.96, 0.84, 0.04);
        box("brass", X - 3.404 + j * 1.134, 2.6, s * 1.155, 0.96, 0.027, 0.04);
      }
      box("enamel", X, 2.84, s * 1.12, 8.17, 0.23, 0.14);
      for (let x of [-3.1, 3.1])
        box("iron", X + x, 1.04, s * 1.21, 1, 0.1, 0.19);
    }
    for (let x of [-4.04, 4.04])
      box("enamel", X + x, 2.38, 0, 0.09, 0.99, 2.29);
    let s = new T.Shape();
    s.moveTo(-1.23, 0);
    s.quadraticCurveTo(-1.12, 0.42, 0, 0.43);
    s.quadraticCurveTo(1.12, 0.42, 1.23, 0);
    s.closePath();
    let roof = shell(
      new T.ExtrudeGeometry(s, {
        depth: 8.33,
        bevelEnabled: false,
        curveSegments: 8,
      }),
      "roof",
      X - 4.165,
      2.95,
      0,
    );
    roof.rotation.y = Math.PI / 2;
    for (let x of [-2.72, 2.72]) {
      box("iron", X + x, 0.73, 0, 1.51, 0.33, 1.67);
      for (let dx of [-0.49, 0.49])
        for (let z of [-0.72, 0.72]) {
          const w = shell(
            new T.CylinderGeometry(0.34, 0.34, 0.132, 18),
            "rail",
            X + x + dx,
            0.652,
            z,
          );
          w.rotation.x = Math.PI / 2;
          wheels.push(w);
        }
    }
  }
  train.position.set(-4, 0, 28);
  const hit = city.moving("railcar", 16.75, 3.09, 2.36);
  function place(x, on) {
    train.position.x = x;
    train.visible = on;
    hit.on(on);
    hit.move(x + 4.26, 1.855, 28);
    wheels.forEach((w) => (w.rotation.y = (x + 4) / 0.34));
  }
  return { train, place };
}
