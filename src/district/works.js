// The South Works: an east–west rail alignment, a north service lane and a brick
// signal house. All aperture dimensions and sill heights are in metres.
export function glazing(f, x, y, z, w, h, side = 1) {
  f.box("glass", x, y, z, w, h, 0.055);
  for (let a of [-1, 1]) {
    f.box("iron", x + (a * w) / 2, y, z + side * 0.04, 0.065, h + 0.09, 0.09);
    f.box("iron", x, y + (a * h) / 2, z + side * 0.04, w + 0.09, 0.075, 0.09);
  }
  let n = Math.ceil(w / 1.1);
  for (let i = 1; i < n; i++)
    f.box("iron", x - w / 2 + (i * w) / n, y, z + side * 0.045, 0.035, h, 0.07);
  f.box("iron", x, y + 0.15 * h, z + side * 0.045, w, 0.04, 0.07);
  f.box("stone", x, y - h / 2 - 0.065, z, w + 0.24, 0.13, 0.52);
}
function mill(f, x, z, n, height = 6.4, colour = "brick", depth = 5.6) {
  const bay = 3.4,
    W = n * bay;
  f.stand(colour, x, 0, z - depth, W, height, 0.35);
  for (let sg of [-1, 1])
    f.stand(
      colour,
      x + sg * (W / 2 - 0.17),
      0,
      z - depth / 2,
      0.34,
      height,
      depth,
    );
  for (let i = 0; i < n; i++) {
    let X = x - W / 2 + (i + 0.5) * bay;
    f.stand(colour, X, 0, z, bay, 1.2, 0.38);
    f.stand(colour, X, 3.65, z, bay, height - 3.65, 0.38);
    for (let sg of [-1, 1])
      f.stand(colour, X + sg * (bay / 2 - 0.25), 1.2, z, 0.5, 2.45, 0.38);
    glazing(f, X, 2.425, z, bay - 1, 2.45);
    f.stand(
      "lime",
      X - bay / 2 + 0.075,
      0,
      z + 0.205,
      0.15,
      height + 0.18,
      0.19,
      false,
    );
    f.box("stone", X, height + 0.1, z, bay + 0.03, 0.19, 0.64);
    if (i % 2 === 0) {
      f.box("slate", X, height - 0.74, z + 0.207, 0.78, 0.31, 0.035);
      for (let j = 0; j < 5; j++)
        f.box(
          "iron",
          X - 0.3 + j * 0.15,
          height - 0.74,
          z + 0.232,
          0.04,
          0.26,
          0.025,
        );
    }
  }
  f.box(
    "roof",
    x,
    height + 0.1,
    z - depth / 2,
    W + 0.3,
    0.17,
    depth + 0.48,
    false,
    [0.035, 0, 0],
  );
  f.hull(x, height / 2, z - depth / 2, W, height, depth, "sealed mill");
}
function sawmill(f, x, z) {
  mill(f, x, z, 5, 6.3, "brick", 7);
  for (let j = 0; j < 5; j++) {
    let X = x - 6.8 + j * 3.4;
    f.box("roof", X, 7.08, z - 3.5, 3.64, 0.14, 7.35, false, [0, 0, -0.385]);
    f.box("glass", X - 1.65, 7.02, z - 3.5, 0.12, 1.32, 7.15);
    for (let sg of [-1, 1])
      f.beam(
        "iron",
        [X - 1.66, 7.75, z - 3.5 + sg * 3.51],
        [X + 1.66, 6.42, z - 3.5 + sg * 3.51],
        0.06,
      );
  }
}
function tower(f, x, z) {
  for (let a of [-1, 1])
    for (let b of [-1, 1]) {
      f.stand("stone", x + a * 1.6, 0, z + b * 1.6, 0.62, 0.45, 0.62);
      f.beam(
        "iron",
        [x + a * 1.6, 0.45, z + b * 1.6],
        [x + a * 1.18, 8.6, z + b * 1.18],
        0.14,
      );
    }
  for (let side of [-1, 1])
    for (let i = 0; i < 2; i++) {
      let k = 1.6 - i * 0.2,
        h = 0.48 + i * 4;
      f.beam(
        "iron",
        [x - k, h, z + side * k],
        [x + k - 0.2, h + 4, z + side * (k - 0.2)],
        0.065,
      );
      f.beam(
        "iron",
        [x + k, h, z + side * k],
        [x - k + 0.2, h + 4, z + side * (k - 0.2)],
        0.065,
      );
      f.beam(
        "iron",
        [x + side * k, h, z - k],
        [x + side * (k - 0.2), h + 4, z + k - 0.2],
        0.065,
      );
    }
  f.cylinder("rust", x, 9.05, z, 2.55, 1.2, 0.94, 32);
  f.cylinder("enamel", x, 10.82, z, 2.55, 2.55, 2.6, 40);
  for (let y of [9.55, 10.4, 11.25, 12.15])
    f.cylinder("iron", x, y, z, 2.59, 2.59, 0.07, 40);
  f.cylinder("roof", x, 12.58, z, 0.18, 2.73, 0.86, 40);
  f.sign(x, 10.86, z + 2.55, 1.75, 0.7, "آب جنوب", "WATER  /  07");
  f.hull(x, 1.2, z, 3.28, 2.4, 3.28, "tower base");
  for (let i = 0; i < 23; i++)
    f.beam(
      "iron",
      [x - 0.28, 0.44 + i * 0.36, z + 1.74],
      [x + 0.28, 0.44 + i * 0.36, z + 1.74],
      0.025,
    );
  for (let a of [-0.31, 0.31])
    f.beam("iron", [x + a, 0.24, z + 1.74], [x + a, 8.62, z + 1.74], 0.035);
}
function lamps(f, x, z) {
  f.cylinder("slate", x, 0.15, z, 0.28, 0.36, 0.3);
  f.cylinder("iron", x, 2.1, z, 0.07, 0.11, 3.6);
  f.beam("iron", [x, 3.88, z], [x + 0.64, 4.08, z], 0.05);
  f.lamp(x + 0.64, 4.08, z, 0.18);
  f.hull(x, 1.97, z, 0.24, 3.94, 0.24, "lamppost");
}
export function buildWorks(f) {
  f.group("common");
  f.stand("soil", 0, -0.46, 8, 154, 0.44, 94, true, "earth"); // base top -.02, paving/soil overlays finish flush at zero
  f.stand("road", 0, -0.02, 18, 150, 0.02, 10, true, "street");
  f.stand("tile", 0, -0.02, 10, 150, 0.02, 6, true, "north walk");
  f.stand("coal", 0, -0.02, 30, 150, 0.02, 14, true, "track bed");
  f.stand("stone", 0, -0.02, -16, 150, 0.02, 46, true, "service yard");
  for (let x = -68; x < 69; x += 4) {
    f.box("slate", x, 0.012, 13, 3.96, 0.024, 0.18);
    f.box("stone", x, 0.012, 23, 3.96, 0.024, 0.22);
  }
  // Actual perimeter construction, not invisible blockers. Portals between rooms stay open.
  for (let z of [-25, 36.8]) {
    f.stand("brick", 0, 0, z, 140, 2.75, 0.45);
    f.box("stone", 0, 2.8, z, 140, 0.1, 0.57);
  }
  for (let x of [-70, 70]) f.stand("brick", x, 0, 5.9, 0.45, 2.8, 62.2);
  sawmill(f, -25, 8);
  mill(f, -7, 7.4, 3, 4.95, "lime", 8.2);
  mill(f, 36, 7.8, 2, 5.65, "brick", 6.8);
  mill(f, 19, -10, 5, 7.2, "lime");
  tower(f, -34, 11.2);
  // Signal office on the load-bearing upper storey; opening shots actually have a floor at 9m.
  f.stand("brick", 3, 0, -6.1, 10.3, 8.75, 8.8);
  f.box("stone", 3, 8.875, -6.1, 10.64, 0.25, 9.12, true);
  f.stand("lime", 3, 9, -10.3, 10.32, 3.55, 0.32);
  for (let x of [-2, 8]) f.stand("brick", x, 9, -6.05, 0.34, 3.55, 8.8);
  for (let x of [-0.62, 6.62]) f.stand("brick", x, 9, -1.86, 2.7, 3.55, 0.34);
  glazing(f, 3, 11.48, -1.86, 4.58, 1.14);
  f.box("roof", 3, 12.68, -6.08, 10.9, 0.21, 9.35);
  f.table(3, -8.2, 2.28, 0.98, 9.87, "walnut", 9);
  f.sign(
    3,
    11.22,
    -10.11,
    2.8,
    0.62,
    "فرماندهی جنوب",
    "DISTRICT SIGNAL OFFICE  /  03",
  );
  f.lamp(4.1, 12.57, -7.6, 0.47);
  for (let i = 0; i < 4; i++)
    glazing(f, -0.43 + i * 2.27, 4.44, -1.65, 1.44, 2.6);
  // Wireless depot: three masonry wythes around a true opening, not a painted door.
  const lo = 15.5,
    hi = 30.5,
    zc = 9;
  f.stand("lime", 23, 0, -4.4, 15.3, 4.3, 0.38);
  for (let x of [lo, hi]) f.stand("lime", x, 0, 2.31, 0.34, 4.3, 13.8);
  for (let [x, w] of [
    [18.72, 6.44],
    [27.28, 6.44],
  ]) {
    f.stand("brick", x, 0, zc, w, 0.99, 0.51);
    f.stand("brick", x, 2.48, zc, w, 1.82, 0.51);
    for (let sg of [-1, 1])
      f.stand("brick", x + sg * (w / 2 - 0.64), 0.99, zc, 1.28, 1.49, 0.51);
    glazing(f, x, 1.735, zc, w - 2.56, 1.49);
    f.hull(x, 1.78, zc, w - 2.56, 1.52, 0.5, "fixed window");
  }
  f.stand("brick", 23, 2.38, zc, 2.12, 1.92, 0.51);
  f.box("stone", 23, 2.46, 9.1, 2.63, 0.16, 0.65);
  f.box("roof", 23, 4.42, 2.3, 15.8, 0.24, 14.33, true);
  f.sign(23, 3.23, 9.283, 2.36, 0.62, "اتاق مخابرات", "SIGNAL RELAY   /   02");
  f.table(18.48, 3, 2.78, 0.98, 0.94, "oak");
  f.box("enamel", 18, 1.13, 3, 0.98, 0.38, 0.46);
  for (let x of [17.68, 18.32])
    f.cylinder("brass", x, 1.12, 3.25, 0.06, 0.06, 0.055, 16, [
      Math.PI / 2,
      0,
      0,
    ]);
  f.box("light", 18, 1.22, 3.243, 0.42, 0.07, 0.018);
  f.beam("iron", [17.61, 1.33, 2.9], [17.54, 1.94, 2.92], 0.013);
  f.table(28, 2.95, 1.13, 1.17, 0.97, "walnut");
  for (let z of [-2.8, 1, 5.1]) {
    f.box("iron", 23, 4.24, z, 14.8, 0.16, 0.13);
    f.lamp(22.4, 4.16, z, 0.29);
  }
  // Sorting yard archive bench; note and photocase have measured bearing surfaces.
  f.table(-16.82, 12.48, 3.54, 1.26, 0.904, "oak");
  for (let i = 0; i < 2; i++) {
    let X = -16.5 + i * 1.56;
    f.stand("walnut", X, 0.904, 12.02, 1.41, 0.71, 0.26, false);
    for (let j = 0; j < 6; j++) {
      f.box("enamel", X - 0.53 + j * 0.21, 1.43, 12.163, 0.16, 0.28, 0.027);
      f.box("brass", X - 0.53 + j * 0.21, 1.44, 12.185, 0.095, 0.045, 0.018);
    }
  }
  f.sign(
    -16.8,
    1.98,
    11.85,
    2.16,
    0.39,
    "دفتر اعزام",
    "WAYBILLS   /   GOODS IN",
  );
  for (let x of [-17.8, -15.8]) f.stand("iron", x, 0, 11.83, 0.06, 2.2, 0.06);
  // Overhead station shed on real trussed bents; rails and sleepers share the gauge.
  for (let z of [27.28, 28.72]) {
    f.box("rail", 0, 0.247, z, 132, 0.13, 0.087, true);
    f.box("iron", 0, 0.159, z, 132, 0.05, 0.13, true);
  }
  for (let x = -65; x <= 65; x += 0.76)
    f.box("walnut", x, 0.069, 28, 0.23, 0.138, 2.45, true);
  for (let [z, h] of [
    [26.2, 0.11],
    [26.56, 0.2],
    [26.91, 0.29],
    [28, 0.31],
    [29.09, 0.29],
    [29.44, 0.2],
    [29.8, 0.11],
  ])
    f.stand(
      "oak",
      0,
      0,
      z,
      2.1,
      h,
      z === 28 ? 1.25 : 0.35,
      true,
      "crossing timber",
    );
  for (let x of [-29, -18, -7, 4, 15, 26, 37]) {
    for (let z of [24.9, 31.2]) {
      f.stand("stone", x, 0, z, 0.48, 0.28, 0.48);
      f.stand("enamel", x, 0.28, z, 0.21, 4.28, 0.21);
      f.box("brass", x, 3.86, z, 0.26, 0.09, 0.26);
    }
    f.beam("iron", [x, 4.48, 24.75], [x, 4.48, 31.4], 0.082);
    f.beam("enamel", [x, 4.56, 24.4], [x, 5.83, 28], 0.092);
    f.beam("enamel", [x, 5.83, 28], [x, 4.56, 31.69], 0.092);
    for (let j = 0; j < 6; j++)
      f.beam(
        "iron",
        [x, 4.48, 25 + j],
        [x, 4.76 + (1 - Math.abs(j - 2.5) / 3) * 0.84, 25.62 + j],
        0.039,
      );
  }
  for (let [z, rx] of [
    [26.15, -0.322],
    [29.85, 0.322],
  ])
    f.box("roof", 4, 5.18, z, 67, 0.15, 4.03, false, [rx, 0, 0]);
  for (let x of [-23, -1, 21]) f.lamp(x, 5.75, 28, 1.13);
  f.sign(4, 3.69, 24.74, 2.7, 0.61, "سکوی هفت", "SOUTH WORKS  /  PLATFORM 07");
  f.beam("iron", [2.93, 3.96, 24.75], [2.93, 4.54, 24.75], 0.023);
  f.beam("iron", [5.07, 3.96, 24.75], [5.07, 4.54, 24.75], 0.023);
  f.box("enamel", 4, 4.54, 24.75, 66, 0.13, 0.15);
  // Coupling signal and ticket booth. Counter top and front edge are interaction anchors.
  f.stand("brick", 2, 0, 24.65, 1.95, 1.04, 1.2);
  f.box("oak", 2, 1.075, 24.65, 2.06, 0.07, 1.26);
  for (let x of [1.06, 2.94]) f.stand("iron", x, 1.11, 25.1, 0.09, 1.28, 0.09);
  f.box("roof", 2, 2.46, 24.8, 2.23, 0.14, 1.61);
  f.sign(2, 2.25, 24.44, 1.45, 0.31, "گذرنامه", "TICKET OFFICE");
  f.beam("iron", [1.45, 2.4, 24.44], [1.45, 2.55, 24.44], 0.02);
  f.beam("iron", [2.55, 2.4, 24.44], [2.55, 2.55, 24.44], 0.02);
  f.stand("iron", 7, 0, 23.3, 0.37, 1.22, 0.45);
  f.beam("brass", [7, 1.22, 23.3], [7, 1.54, 23], 0.047);
  for (let x of [-31, -12, 12, 33]) lamps(f, x, 13.68);
  // Northern freight dock: adjacent stair and incline arrive at the same upper landing.
  f.stand("brick", -8, 0, -10.8, 6, 0.84, 3.6);
  for (let i = 0; i < 7; i++)
    f.stand(
      "stone",
      -9.35,
      0,
      -3.6175 - i * 0.83,
      2.25,
      (i + 1) * 0.12,
      0.83,
      true,
      "dock stair",
    );
  f.city.ramp(f, -6.9, -4.8, -9, 0.84, 2.05);
  f.sign(
    -8,
    1.18,
    -12.54,
    2.9,
    0.38,
    "بارانداز شمالی",
    "GOODS RAMP   /   BAY 04",
  );
  for (let x of [-9.16, -6.84])
    f.stand("iron", x, 0.84, -12.54, 0.05, 0.56, 0.05, false);
  // Beyond the outer retaining walls: silhouettes with pitched roofs and chimneys.
  f.group("skyline");
  for (let [x, z, w, h] of [
    [-47, -35, 15, 12],
    [-27, -43, 13, 16],
    [-4, -39, 19, 12],
    [21, -48, 16, 19],
    [43, -39, 18, 10],
    [61, -47, 13, 15],
    [-52, 53, 17, 8],
    [-27, 57, 18, 9],
    [1, 59, 23, 13],
    [30, 51, 15, 9],
    [54, 60, 13, 15],
  ]) {
    f.stand("brick", x, -0.04, z, w, h, 9, false);
    f.box("slate", x, h - 0.04, z, w + 0.55, 0.16, 9.4);
    for (let i = 0; i < Math.floor(w / 3.2); i++)
      for (let j = 0; j < Math.floor(h / 3.5); j++)
        f.box(
          "glass",
          x - w / 2 + 1.7 + i * 3.2,
          1.8 + j * 3.5,
          z + (z < 0 ? 4.54 : -4.54),
          1.55,
          1.72,
          0.09,
        );
  }
  for (let x of [-19, -16, 32]) {
    f.cylinder("brick", x, 11, -43, 0.63, 1.16, 22, 20);
    f.cylinder("iron", x, 21.82, -43, 0.75, 0.75, 0.4, 20);
  }
}
