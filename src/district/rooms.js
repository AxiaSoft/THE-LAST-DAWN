import * as T from "three";
import { glazing } from "./works.js";
export function buildRooms(f) {
  f.group("refuge"); // An earth-covered brick pump chamber, cut into the eastern retaining embankment.
  for (let x of [46.9, 57.1]) f.stand("lime", x, 0, 4, 0.5, 3.12, 12.46);
  f.stand("brick", 52, 0, -2.03, 10.5, 3.12, 0.46);
  for (let x of [48.94, 55.06]) f.stand("brick", x, 0, 9.82, 4.2, 3.12, 0.52);
  f.stand("brick", 52, 2.24, 9.82, 1.92, 0.88, 0.52);
  f.box("slate", 52, 3.29, 3.9, 10.7, 0.34, 12.85, true);
  f.stand("soil", 52, 3.46, 3.9, 11.3, 0.35, 13.32, false);
  f.stand("grass", 52, 3.81, 3.9, 11.5, 0.08, 13.44, false);
  f.hull(52, 3.675, 3.9, 11.4, 0.43, 13.4, "earth cap");
  for (let x of [45.81, 58.19]) {
    f.stand("stone", x, 0, 3.92, 1.7, 3.42, 12.64);
    f.stand("soil", x, 3.42, 3.92, 1.7, 0.34, 12.66, false);
  }
  for (let z of [-1.1, 2.25, 5.6, 9.18]) {
    f.box("iron", 52, 3.08, z, 9.95, 0.13, 0.18);
    for (let x of [47.38, 56.62]) {
      f.stand("brick", x, 0, z, 0.53, 2.37, 0.54);
      f.box("stone", x, 2.41, z, 0.65, 0.13, 0.68);
      f.beam(
        "enamel",
        [x, 2.45, z],
        [x + (x < 50 ? 0.55 : -0.55), 3.02, z],
        0.09,
      );
    }
  }
  for (let x of [47.65, 47.94])
    f.cylinder("iron", x, 2.71, 3.89, 0.095, 0.095, 11.55, 16, [
      Math.PI / 2,
      0,
      0,
    ]);
  for (let z of [1.22, 6.75]) f.lamp(52, 3.12, z, 0.27);
  f.sign(
    52,
    2.72,
    9.54,
    2.12,
    0.42,
    "خانهٔ تلمبه",
    "PUMP ROOM    /    SHELTER 06",
    Math.PI,
  );
  // Sleeping berth with open lower cubby and a shelf supporting the doll.
  for (let z of [1.24, 6.82]) {
    f.table(48.45, z, 1.36, 2.49, 0.61, "oak");
    f.box("cloth", 48.45, 0.728, z, 1.29, 0.236, 2.42);
    f.box("cloth", 48.45, 0.896, z - 0.86, 1.04, 0.1, 0.48);
    f.box("umber", 48.45, 0.877, z + 0.56, 1.31, 0.062, 0.83);
    for (let x of [47.84, 49.06])
      f.stand("iron", x, 0, z - 1.21, 0.056, 0.94, 0.056, false);
  }
  f.stand("oak", 48.94, 0, 4.16, 0.68, 0.3, 0.63);
  f.box("walnut", 48.94, 0.31, 4.16, 0.74, 0.02, 0.7);
  f.table(55.9, 0.5, 1.27, 0.78, 0.79);
  for (let i = 0; i < 3; i++)
    f.cylinder("brass", 55.52 + i * 0.29, 0.89, 0.53, 0.077, 0.077, 0.2);
  f.sign(
    52,
    1.68,
    -1.775,
    2.54,
    0.67,
    "آب آشامیدنی",
    "POTABLE WATER   /   RATION DESK",
  );
  // Lower stair court: opens through the shelter door into the district rather than into a wall.
  for (let x of [50.55, 53.45]) f.stand("brick", x, 0, 11.23, 0.32, 1.73, 2.52);
  f.stand("stone", 52, 0, 12.38, 2.61, 0.12, 0.32);
  f.stand("stone", 52, 0, 12.7, 2.61, 0.06, 0.32);
  f.group("clinic");
  f.stand("oak", -6, 0, 18.84, 1.19, 0.78, 0.69);
  for (let z of [18.485, 19.195])
    for (let x of [-6.44, -5.56]) f.box("iron", x, 0.4, z, 0.061, 0.77, 0.02);
  f.box("umber", -6, 0.832, 18.84, 0.97, 0.104, 0.54);
  for (let j = 0; j < 4; j++) {
    let X = -6.37 + j * 0.23;
    f.cylinder("brass", X, 0.97, 18.84, 0.056, 0.06, 0.17);
    f.cylinder("iron", X, 1.076, 18.84, 0.036, 0.046, 0.042);
  }
  f.table(-10, 19, 1.02, 0.72, 0.75, "walnut");
  f.stand("walnut", -10.8, 0, 20.35, 0.085, 2.66, 0.085);
  f.stand("walnut", -5.3, 0, 20.35, 0.085, 2.66, 0.085);
  f.box("enamel", -8.05, 2.66, 20.35, 5.66, 0.09, 0.11);
  f.sign(
    -8.05,
    2.45,
    20.3,
    2.17,
    0.39,
    "درمانگاه سیار",
    "DISTRICT DISPENSARY",
    Math.PI,
  );
  f.box("cloth", -8.05, 2.83, 19.48, 5.77, 0.064, 1.9, false, [-0.15, 0, 0]);
  for (let x of [-10.8, -5.3])
    f.beam("oak", [x, 2.33, 20.35], [x, 2.94, 18.62], 0.044);
  // Distinct domestic aftermath set on a former stage anchor, not old cellar geometry.
  f.group("home");
  f.stand("plaster", 52, 0, 3.72, 10.35, 3.44, 0.26);
  for (let x of [46.96, 57.04]) f.stand("lime", x, 0, 7.14, 0.28, 3.44, 7.11);
  f.box("walnut", 52, 3.52, 7.14, 10.62, 0.16, 7.16);
  f.box("oak", 52, 0.007, 7.14, 9.79, 0.014, 6.57, true);
  f.box("walnut", 52, 0.1, 3.873, 10.18, 0.2, 0.05);
  f.box("umber", 52, 0.025, 6.34, 3.65, 0.036, 2.37, true);
  f.table(48.1, 6.32, 0.93, 1.31, 0.78);
  f.cylinder("brass", 48.1, 0.95, 6.35, 0.085, 0.16, 0.34);
  f.sign(50.18, 1.87, 3.871, 1.22, 0.44, "خانه", "BAHAR LANE   /   NO. 12");
  f.group("orchard");
  f.stand("grass", -52, -0.005, 4, 22, 0.022, 19, true);
  for (let z of [-5.6, 13.6]) {
    f.stand("lime", -52, 0, z, 22.6, 2.3, 0.41);
    f.box("tile", -52, 2.36, z, 22.73, 0.12, 0.54);
  }
  f.stand("lime", -63.1, 0, 4, 0.4, 2.3, 19.35);
  for (let z of [-2.19, 9.59]) f.stand("brick", -40.9, 0, z, 0.4, 2.1, 6.9);
  for (let i = 0; i < 10; i++)
    f.box("stone", -57 + i * 0.93, 0.035, 7.2, 0.86, 0.045, 0.79, true);
  f.table(-56, 8.72, 1.59, 0.55, 0.5, "oak");
  f.box("walnut", -56, 0.81, 8.98, 1.59, 0.39, 0.07);
  for (let x of [-56.63, -55.37])
    f.stand("iron", x, 0.48, 8.95, 0.07, 0.54, 0.07, false);
  const branch = (a, b, r, tip) => {
    let A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      v = B.clone().sub(A),
      mid = A.clone().lerp(B, 0.5);
    let o = f.cylinder("bark", ...mid.toArray(), tip, r, v.length(), 9);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  };
  for (let [idx, [X, Z]] of [
    [-59.4, 1],
    [-60.3, 7.8],
    [-44.8, 9.2],
    [-46, -2.1],
    [-55, -2.6],
    [-59.3, 11],
  ].entries()) {
    let H = 2.04 + 0.18 * (idx % 3);
    branch([X, 0.01, Z], [X + 0.21, H, Z + 0.1], 0.18, 0.117);
    f.hull(X, 0.9, Z, 0.36, 1.8, 0.36, "tree trunk");
    for (let i = 0; i < 6; i++) {
      let a = i * 2.399 + idx,
        dx = Math.cos(a),
        dz = Math.sin(a),
        B = [X + dx * 1.12, H + 0.46 + i * 0.13, Z + dz];
      branch([X + 0.21, 1.19 + i * 0.12, Z + 0.1], B, 0.095, 0.048);
      for (let j = 0; j < 3; j++) {
        let t = a - 0.75 + j * 0.7,
          C = [
            B[0] + Math.cos(t) * 0.82,
            B[1] + 0.43 + j * 0.12,
            B[2] + Math.sin(t) * 0.86,
          ];
        branch(B, C, 0.051, 0.014);
        for (let k = 0; k < 5; k++) {
          let q = t + k * 2.4;
          const geom =
            f.geo.get("leaves") ??
            (() => {
              let v = new T.PlaneGeometry(1.87, 1.41);
              f.geo.set("leaves", v);
              return v;
            })();
          let o = f.piece(
            geom,
            k % 2 ? "leaf" : "leaf2",
            C[0] + Math.cos(q) * 0.28,
            C[1] + k * 0.094,
            C[2] + Math.sin(q) * 0.3,
            [0.24 * Math.sin(q), q, 0.5 * Math.cos(q)],
          );
          o.scale.setScalar(0.87 + 0.09 * k);
        }
      }
    }
  }
  // Covered garden veranda, living-room window, climbing trellis and store cupboard.
  f.stand("plaster", -50, 0, -4.1, 6, 3.27, 0.3);
  glazing(f, -49.7, 1.82, -3.91, 2.08, 1.22);
  for (let x of [-52.83, -47.17]) f.stand("oak", x, 0, -1.15, 0.22, 2.82, 0.22);
  f.box("roof", -50, 3.08, -2.63, 6.45, 0.16, 3.72, false, [0.14, 0, 0]);
  f.sign(-52.1, 1.68, -3.926, 0.9, 0.37, "بهار", "BĀHĀR   /   12");
}
