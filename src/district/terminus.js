// The west elevation closes the long approach with a clock gable; its passage
// leads into the abandoned parcels office instead of terminating in a collision wall.
import * as T from "three";
export function terminus(f) {
  f.group("common");
  let G = f.rooms.common;
  const x = -39.3,
    Z = 18;
  let portal = new T.Group(); // arch originally lies in XY; rotate to span the avenue in Z.
  G.add(portal);
  let start = G.children.length;
  f.arch(0, 2.45, 0, 2.49, 0.52, 0.92, "lime", 24);
  let pieces = G.children.slice(start);
  for (const o of pieces) {
    const X = o.position.x;
    o.rotation.y = Math.PI / 2;
    o.position.set(x, 2.45, Z - X);
  }
  G.remove(portal);
  for (let s of [-1, 1]) {
    let z = Z + s * 3.68;
    f.stand("brick", x, 0, z, 2.63, 5.71, 2.4);
    f.box("stone", x, 2.43, z, 2.8, 0.23, 2.54);
    f.box("stone", x, 5.77, z, 2.88, 0.15, 2.55);
    f.hull(x, 3.54, Z + s * 2.44, 1.04, 2.18, 0.39, "arch haunch");
  }
  f.box("brick", x, 5.42, Z, 2.6, 0.78, 5.38, true);
  f.stand("lime", x, 5.81, Z, 2.17, 2.81, 2.63);
  for (let y of [5.91, 8.47]) f.box("stone", x, y, Z, 2.48, 0.16, 3.02);
  f.cylinder("roof", x, 9.06, Z, 0, 2.12, 0.94, 4, [0, Math.PI / 4, 0]);
  let c = document.createElement("canvas");
  c.width = c.height = 512;
  let a = c.getContext("2d");
  a.fillStyle = "#ded7bd";
  a.fillRect(0, 0, 512, 512);
  a.translate(256, 256);
  for (let i = 0; i < 60; i++) {
    a.rotate(Math.PI / 30);
    a.fillStyle = "#253532";
    a.fillRect(-2, -241, i % 5 ? 3 : 8, i % 5 ? 9 : 24);
  }
  a.lineWidth = 12;
  a.strokeStyle = "#263333";
  a.beginPath();
  a.moveTo(-90, 90);
  a.lineTo(0, 0);
  a.lineTo(70, -165);
  a.stroke();
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  let dial = new T.Mesh(
    new T.CircleGeometry(0.85, 48),
    new T.MeshStandardMaterial({
      map: tex,
      emissive: 0x383523,
      roughness: 0.72,
    }),
  );
  dial.position.set(x + 1.099, 7.16, Z);
  dial.rotation.y = Math.PI / 2;
  G.add(dial);
  f.box("brass", x + 1.102, 6.11, Z, 0.037, 0.041, 2.14);
  for (let z of [12.44, 23.56])
    f.cylinder("iron", x, 2.85, z, 0.079, 0.105, 5.7);
  f.beam("iron", [x, 5.67, 12.44], [x, 5.67, 23.56], 0.085);
  // Parcel office off the public route. Open south-facing counter, lockable stores,
  // continuous exterior shell with one traversable passage and an accessible loft.
  let X = -32,
    Z0 = -15.2;
  f.stand("lime", X, 0, Z0 - 3.8, 8.6, 3.8, 0.32);
  for (let d of [-4.2, 4.2]) f.stand("brick", X + d, 0, Z0 + 1, 0.32, 3.8, 9.7);
  for (let d of [-2.67, 2.67])
    f.stand("brick", X + d, 0, Z0 + 5.8, 3.05, 3.8, 0.33);
  f.box("stone", X, 3.52, Z0 + 5.8, 2.35, 0.57, 0.4, true);
  f.box("roof", X, 4.04, Z0 + 0.85, 8.9, 0.15, 10.27, false, [0.04, 0, 0]);
  f.table(X - 2.5, Z0 - 2.78, 2.25, 0.82, 0.87);
  f.sign(X, 2.95, Z0 + 5.982, 2.17, 0.43, "مرسولات", "PARCEL OFFICE   /   09");
  for (let i = 0; i < 5; i++)
    f.stand(
      "oak",
      X + 2.71,
      0,
      Z0 - 2.77 + i * 0.88,
      1,
      1.1 + (i % 2) * 0.53,
      0.84,
    );
  f.lamp(X, 3.96, Z0 + 0.44, 0.35);
  // The old boarded sorting-room bay is optional. Removing its nailed slats clears
  // only this doorway; the public counter remains accessible from the east aisle.
  f.group("boards");
  for (let i = 0; i < 6; i++)
    f.box("oak", -32, 0.24 + i * 0.34, -9.34, 2.62, 0.24, 0.09, false, [
      0,
      0,
      (i % 2 ? 1 : -1) * 0.022,
    ]);
  for (let x of [-32.94, -31.06])
    f.stand("walnut", x, 0, -9.39, 0.095, 2.17, 0.085, false);
  f.hull(-32, 1.07, -9.35, 2.51, 2.14, 0.14, "nailed slats");
  f.group("salvage");
  for (let j = 0; j < 6; j++)
    f.box("oak", -30.08, 0.038 + j * 0.076, -10.72, 2.52, 0.076, 0.25, false, [
      0,
      -0.06 * j,
      0,
    ]);
  f.hull(-30.08, 0.228, -10.72, 2.62, 0.456, 0.8, "stacked timber");
}
