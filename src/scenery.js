// Panoramic distant scenery, furnished roof, handwoven rug, and near-field ruin geometry.
import * as T from "three";
export function scenery(city) {
  const s = city.scene,
    load = new T.TextureLoader();
  const B = (...a) => city.box(...a);
  const line = (pts, color) => {
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    s.add(
      new T.Line(
        new T.BufferGeometry().setFromPoints(cv.getPoints(25)),
        new T.LineBasicMaterial({ color }),
      ),
    );
    return cv;
  };
  // Light string and billowing linen flags above the roof.
  const wire = line(
    [
      [-10, 13, -7],
      [-2, 12.25, -7],
      [9, 13, -7],
    ],
    0x393c36,
  );
  for (let i = 0; i < 15; i++) {
    let p = wire.getPoint(i / 14);
    B(p.x, p.y - 0.08, p.z, 0.04, 0.15, 0.04, "#484637");
    const bulb = new T.Mesh(
      new T.SphereGeometry(0.069, 6, 6),
      new T.MeshBasicMaterial({ color: 0xffd39c }),
    );
    bulb.position.copy(p);
    bulb.position.y -= 0.18;
    s.add(bulb);
  }
  line(
    [
      [-10, 12.35, -6.8],
      [-9.6, 11.85, -0.2],
      [-8.5, 12.5, 2],
    ],
    0x545041,
  );
  for (let i = 0; i < 3; i++) {
    let g = new T.PlaneGeometry(1.05, 1.3, 8, 5);
    let a = g.attributes.position;
    for (let j = 0; j < a.count; j++)
      a.setZ(
        j,
        Math.sin(a.getX(j) * 14) * 0.065 + Math.pow(0.66 - a.getY(j), 2) * 0.12,
      );
    g.computeVertexNormals();
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: [0xc0aa92, 0xa2a6a0, 0xb5b8a7][i],
        side: T.DoubleSide,
        roughness: 1,
      }),
    );
    m.rotation.y = 1.47;
    m.position.set(-9.88 + i * 0.05, 11.45, -4.45 + i * 1.25);
    s.add(m);
  }
  const mat = new T.MeshStandardMaterial({
    map: load.load("/assets/rug.jpg", (t) => (t.colorSpace = T.SRGBColorSpace)),
    roughness: 1,
  });
  const rug = new T.Mesh(new T.PlaneGeometry(3.35, 2.85), mat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(1.5, 9.047, -3.25);
  rug.receiveShadow = true;
  s.add(rug);
  // Clay cups, thermos, folded blankets and a lantern on the letter table.
  for (let i = 0; i < 2; i++) {
    city.tube(-3.6 + i, 10.01, -3.83, 0.14, 0.19, "#d2c4a6");
    city.tube(-3.6 + i, 10.111, -3.83, 0.114, 0.008, "#61432b");
  }
  city.tube(-2.3, 10.12, -3.65, 0.18, 0.42, "#717d70");
  city.tube(-2.3, 10.36, -3.65, 0.14, 0.07, "#4d5047");
  for (let i = 0; i < 3; i++)
    B(
      -3.9,
      9.94 + i * 0.04,
      -3.2,
      0.34,
      0.04,
      0.26,
      ["#8c795a", "#b4a588", "#6d7869"][i],
    );
  // Ruined upper storey: fractured wall panels, exposed rebar, broken floor slabs.
  city.ruins = new T.Group();
  s.add(city.ruins);
  const stone = new T.MeshStandardMaterial({
      color: 0x9f9482,
      map: city.mats.plaster.map,
      roughness: 1,
    }),
    iron = new T.MeshStandardMaterial({ color: 0x544f45, roughness: 0.9 });
  const add = (g, m, x, y, z, rx = 0, rz = 0) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, 0, rz);
    o.castShadow = true;
    o.receiveShadow = true;
    city.ruins.add(o);
  };
  for (let i = 0; i < 5; i++) {
    let pts = [
      [-1.25, 0],
      [1.25, 0],
      [1.25, 1.5 + Math.cos(i)],
      [0.67, 0.8],
      [0.15, 1.45],
      [-0.4, 1.26],
      [-1.25, 2.6],
    ];
    const sh = new T.Shape();
    pts.forEach(([x, y], j) => (j ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    add(
      new T.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false }),
      stone,
      -30 + i * 2.7,
      13.3,
      7.8,
    );
    for (let k = 0; k < 2; k++)
      add(
        new T.CylinderGeometry(0.025, 0.028, 1.55, 4),
        iron,
        -30 + i * 2.7 + k * 0.33,
        15.5,
        8,
        0.1 * i,
        0.11 * k,
      );
  }
  add(new T.BoxGeometry(4, 0.23, 2.3), stone, -26, 14.7, 8.2, 0.48, 0.22);
  for (let i = 0; i < 8; i++)
    add(
      new T.DodecahedronGeometry(0.3 + (i % 3) * 0.15, 0),
      stone,
      -28 + i * 0.95,
      0.25,
      11 + Math.sin(i),
    );
  city.ruins.visible = false;
  // Real camera-distance LOD for satellite dishes and roof antenna fixtures.
  for (const [x, y, z] of [
    [8, 10, -7],
    [-25, 13, 2],
    [28, 11, 31],
  ]) {
    const lod = new T.LOD();
    const material = new T.MeshStandardMaterial({
      color: 0xb4b4a8,
      side: T.DoubleSide,
      roughness: 0.8,
    });
    for (const [seg, dist] of [
      [20, 0],
      [6, 35],
    ]) {
      const f = new T.Group(),
        dish = new T.Mesh(
          new T.SphereGeometry(1.1, seg, seg / 2, 0, Math.PI * 2, 0, 0.92),
          material,
        );
      dish.rotation.x = -1.05;
      dish.scale.y = 0.43;
      f.add(dish);
      lod.addLevel(f, dist);
    }
    lod.addLevel(new T.Group(), 82);
    lod.position.set(x, y + 0.55, z);
    s.add(lod);
    city.tube(x, y, z, 0.09, 1.2, "#737970");
  }
}
