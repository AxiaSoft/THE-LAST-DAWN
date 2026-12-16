import * as T from "three";
const loader = new T.TextureLoader();
function ink(f, x, y, z, w, h, draw, back = false) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = Math.round((768 * h) / w);
  draw(c.getContext("2d"), c.width, c.height);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  let o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map, roughness: 0.83 }),
  );
  o.position.set(x, y, z);
  o.rotation.y = back ? Math.PI : 0;
  f.rooms[f.name].add(o);
}
function mapboard(f, x, y, z, w, h) {
  f.box("walnut", x, y, z, w + 0.085, h + 0.085, 0.07);
  ink(f, x, y, z + 0.037, w, h, (a, W, H) => {
    a.fillStyle = "#c1b797";
    a.fillRect(0, 0, W, H);
    a.strokeStyle = "#827f68";
    a.lineWidth = 1;
    for (let i = 0; i < W; i += 21) {
      a.beginPath();
      a.moveTo(i, 0);
      a.lineTo(i, H);
      a.stroke();
    }
    for (let j = 0; j < H; j += 21) {
      a.beginPath();
      a.moveTo(0, j);
      a.lineTo(W, j);
      a.stroke();
    }
    for (let i = 0; i < 26; i++) {
      let xx = 35 + ((i * 193) % 660),
        yy = 75 + ((i * 137) % (H - 110));
      a.fillStyle = i % 3 ? "#999881" : "#a6a389";
      a.fillRect(xx, yy, 19 + (i % 5) * 8, 12 + (i % 4) * 9);
    }
    let pts = [
      [0.06, 0.8],
      [0.31, 0.62],
      [0.54, 0.66],
      [0.72, 0.4],
      [0.92, 0.27],
    ];
    a.strokeStyle = "#854738";
    a.lineWidth = 7;
    a.beginPath();
    pts.forEach(([X, Y], i) =>
      i ? a.lineTo(X * W, Y * H) : a.moveTo(X * W, Y * H),
    );
    a.stroke();
    for (let [i, [X, Y]] of pts.entries()) {
      a.beginPath();
      a.arc(X * W, Y * H, 7, 0, 7);
      a.fillStyle = "#efe4c4";
      a.fill();
      a.stroke();
      a.font = "16px monospace";
      a.fillStyle = "#484c43";
      a.fillText("S." + (i + 2), X * W + 9, Y * H + 17);
    }
    a.fillStyle = "#344a43";
    a.fillRect(0, 0, W, 50);
    a.fillStyle = "#ede6cf";
    a.font = "25px monospace";
    a.fillText("SOUTHERN RAILWAYS   /   SURVEY 17", 22, 33);
  });
}
function poster(f, x, y, z, w, h, side = false) {
  let m = loader.load("/assets/district/railway-print.jpg");
  m.colorSpace = T.SRGBColorSpace;
  let o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map: m, roughness: 0.87 }),
  );
  o.position.set(x, y, z);
  o.rotation.y = side ? Math.PI : 0;
  f.rooms[f.name].add(o);
  f.box("oak", x, y, z + (side ? 0.023 : -0.023), w + 0.055, h + 0.055, 0.041);
}
function dial(f, x, y, z, r) {
  f.cylinder("iron", x, y, z, r, r, 0.12, 32, [Math.PI / 2, 0, 0]);
  ink(f, x, y, z + 0.064, 1.8 * r, 1.8 * r, (a, W, H) => {
    a.fillStyle = "#253c3c";
    a.fillRect(0, 0, W, H);
    a.translate(W / 2, H / 2);
    a.fillStyle = "#d1c7af";
    a.beginPath();
    a.arc(0, 0, W * 0.46, 0, 7);
    a.fill();
    for (let i = 0; i < 60; i++) {
      a.rotate(Math.PI / 30);
      a.fillStyle = "#43473e";
      a.fillRect(-2, -W * 0.445, i % 5 ? 2 : 7, i % 5 ? W * 0.024 : W * 0.06);
    }
    a.lineWidth = 12;
    a.strokeStyle = "#383f39";
    a.beginPath();
    a.moveTo(-W * 0.23, W * 0.12);
    a.lineTo(0, 0);
    a.lineTo(W * 0.11, -W * 0.34);
    a.stroke();
  });
}
function locker(f, x, z, count) {
  for (let i = 0; i < count; i++) {
    let X = x + i * 0.64;
    f.stand("enamel", X, 0, z, 0.63, 1.83, 0.48);
    f.box("iron", X, 0.94, z + 0.254, 0.57, 1.7, 0.031);
    for (let j = 0; j < 4; j++)
      f.box("slate", X, 1.57 + j * 0.041, z + 0.275, 0.27, 0.017, 0.013);
    f.box("brass", X + 0.18, 1.03, z + 0.29, 0.036, 0.14, 0.042);
    f.sign(
      X,
      1.34,
      z + 0.28,
      0.23,
      0.109,
      String(10 + i),
      "DEPOT",
      0,
      "#546a68",
    );
  }
}
function crates(f, x, z) {
  for (let j = 0; j < 3; j++) {
    let X = x + j * 0.85,
      Y = 0;
    for (let k = 0; k < (j === 0 ? 2 : 1); k++) {
      f.stand("oak", X, Y, z, 0.81, 0.56, 0.69);
      for (let dx of [-0.29, 0.29])
        f.box("iron", X + dx, Y + 0.28, z - 0.35, 0.041, 0.56, 0.015);
      Y += 0.56;
    }
  }
}
function cable(f, a, b, sag, r = 0.019) {
  let last = a;
  for (let i = 1; i <= 12; i++) {
    let t = i / 12,
      pt = a.map(
        (x, j) => x + (b[j] - x) * t - (j === 1 ? sag * 4 * t * (1 - t) : 0),
      );
    f.beam("iron", last, pt, r);
    last = pt;
  }
}
export function fixtures(f) {
  f.group("common");
  mapboard(f, 26.9, 1.85, -4.176, 3.02, 1.38);
  locker(f, 16.44, -3.92, 5);
  f.table(23, -3.48, 2.69, 0.86, 0.91);
  let paper = f.box(
    "cloth",
    23,
    0.925,
    -3.46,
    0.78,
    0.026,
    0.49,
    false,
    [0, -0.19, 0],
  );
  for (let j = 0; j < 3; j++)
    f.box("walnut", 23.78, 0.943 + j * 0.058, -3.46, 0.31, 0.055, 0.22);
  for (let x of [17.6, 18.7]) {
    f.box("enamel", x, 2.11, -4.14, 0.76, 0.83, 0.14);
    dial(f, x, 2.26, -4.005, 0.19);
    f.beam("iron", [x, 2.52, -4.12], [x, 4.27, -4.12], 0.041);
  }
  f.stand("slate", 29.52, 0, 6.77, 0.72, 0.81, 1.5);
  f.box("cloth", 29.52, 0.865, 6.77, 0.64, 0.11, 1.4);
  poster(f, 21.15, 2.01, -4.176, 0.88, 1.28);
  mapboard(f, 6.19, 10.81, -10.1, 2.11, 1.43);
  f.box("cloth", 3, 9.889, -8.18, 1.26, 0.038, 0.65);
  dial(f, 1.09, 11.05, -10.066, 0.37);
  // Postal arcade with real half-round ribs on piers. Arch crown, spring and pier
  // contacts share exact endpoints; a backing spandrel is deliberately omitted.
  for (let x of [-28.7, -24.8, -20.9]) {
    f.arch(x, 2.01, 10.13, 1.77, 0.18, 0.39, "lime", 17);
    f.stand("brick", x - 1.865, 0, 10.13, 0.22, 2.01, 0.39);
    f.box("stone", x - 1.865, 1.97, 10.13, 0.39, 0.1, 0.49);
    f.beam("iron", [x, 3.88, 8.18], [x, 3.88, 10.15], 0.064);
  }
  f.stand("brick", -19.035, 0, 10.13, 0.22, 2.01, 0.39);
  f.box("roof", -24.8, 3.99, 9.12, 11.9, 0.15, 2.32, false, [0.09, 0, 0]);
  f.box("walnut", -24.8, 3.05, 8.123, 2.62, 0.48, 0.274);
  f.sign(
    -24.8,
    3.05,
    8.273,
    2.57,
    0.44,
    "کارگاه آجرپزی",
    "KILN WORKS  /  EST. 1311",
  );
  poster(f, -34.15, 1.88, -18.796, 0.77, 1.09);
  crates(f, -30.3, 9.65);
  crates(f, 32.1, 10.2);
  // Telegraf poles, ceramic insulators and sagging pairs; every end is mechanically fixed.
  for (let X of [-32, -10, 12, 34]) {
    f.cylinder("walnut", X, 3.24, 12.35, 0.085, 0.15, 6.48);
    f.hull(X, 3.24, 12.35, 0.27, 6.48, 0.27, "telegraph pole");
    f.box("oak", X, 6.13, 12.35, 0.14, 0.12, 1.71);
    for (let d of [-0.62, 0.62]) {
      f.cylinder("stone", X, 6.27, 12.35 + d, 0.085, 0.066, 0.19);
      if (X < 34)
        cable(f, [X, 6.36, 12.35 + d], [X + 22, 6.36, 12.35 + d], 0.81, 0.018);
    }
  }
  // End-of-line bonded warehouse with a real toothed breach along its parapet.
  for (let X of [-46, 46]) {
    let side = X > 0 ? -1 : 1;
    f.stand("brick", X, 0, 20.8, 5.4, 2.26, 1.1);
    for (let i = 0; i < 14; i++) {
      let hh = [
        1.36, 1.29, 1.37, 0.98, 0.62, 0.35, 0.16, 0.18, 0.27, 0.6, 0.9, 0.93,
        1.21, 1.33,
      ][i];
      f.stand("brick", X - 2.5 + i * 0.386, 2.26, 20.8, 0.386, hh, 1.1);
    }
    for (let i = 0; i < 13; i++) {
      let x = X + Math.sin(i * 2.4) * 1.6,
        z = 19.97 - (i % 4) * 0.21;
      f.box("brick", x, 0.075, z, 0.28, 0.15, 0.14, false, [0, 0.68 * i, 0]);
    }
    f.sign(X, 1.51, 20.215, 1.86, 0.54, "ایست", "GOODS INSPECTION", Math.PI);
  }
  // Platform timetables and numbered glazed passenger waiting bays.
  for (let x of [-23, 10]) {
    for (let X of [x - 1.29, x + 1.29])
      f.stand("enamel", X, 0, 31.9, 0.13, 2.78, 0.14);
    f.box("glass", x, 1.68, 31.9, 2.5, 1.64, 0.079);
    f.box("roof", x, 2.84, 31.45, 2.9, 0.13, 1.23, false, [0.055, 0, 0]);
    f.table(x, 31.2, 2.36, 0.46, 0.5, "walnut");
    f.sign(x, 2.14, 31.83, 1.13, 0.39, "انتظار", "WAITING ROOM", Math.PI);
  }
  f.group("refuge");
  f.box("slate", 52, 0.006, 4, 9.6, 0.012, 11.6, true);
  locker(f, 53.55, -1.55, 4);
  mapboard(f, 48.7, 1.87, -1.742, 1.62, 1.09);
  for (let X of [49.85, 50.21]) {
    f.beam("iron", [X, 0.05, -1.64], [X, 3.12, -1.64], 0.067);
    f.cylinder("slate", X, 0.03, -1.64, 0.112, 0.15, 0.06);
    for (let y of [0.72, 2.62])
      f.beam("iron", [X, y, -1.8], [X, y, -1.64], 0.032);
    dial(f, X, 1.78, -1.52, 0.128);
  }
  f.table(52.3, -1.32, 1.83, 0.6, 0.78);
  for (let i = 0; i < 4; i++)
    f.cylinder("brass", 51.7 + i * 0.29, 0.875, -1.29, 0.08, 0.08, 0.19);
  poster(f, 55.92, 1.77, -1.742, 0.59, 0.91);
  for (let z of [-0.6, 4.02, 8.5]) {
    for (let x of [47.64, 56.36])
      f.beam(
        "iron",
        [x, 2.42, z],
        [x + (x < 50 ? 0.57 : -0.57), 3.085, z],
        0.084,
      );
  }
  f.group("home");
  poster(f, 48.5, 1.74, 3.879, 0.81, 1.12);
  f.box("glass", 55.75, 1.82, 3.878, 1.34, 1.54, 0.052);
  for (let x of [55.06, 55.75, 56.44])
    f.box("oak", x, 1.82, 3.925, 0.055, 1.69, 0.085);
  for (let y of [1.01, 1.73, 2.63])
    f.box("oak", 55.75, y, 3.925, 1.43, 0.059, 0.085);
  f.stand("walnut", 55.9, 0, 4.52, 1.32, 0.77, 0.72);
  f.box("cloth", 55.9, 0.802, 4.52, 0.87, 0.064, 0.57);
  f.lamp(53, 3.44, 6.5, 0.63);
}
