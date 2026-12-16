import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// The bus is a story prop, not a backdrop: it has an interior, route board, folding door,
// separate axles, and a moving departure shot. Static geometry is batched per material.
export function schoolBus(g) {
  const bus = new T.Group(),
    parts = new Map(),
    cube = new T.BoxGeometry(1, 1, 1),
    o = new T.Object3D();
  function b(x, y, z, w, h, d, color, rz = 0) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(0, 0, rz);
    o.updateMatrix();
    const geo = cube.clone().applyMatrix4(o.matrix);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(geo);
  }
  const green = 0x68786b,
    cream = 0xb5ac90,
    ink = 0x42463f,
    rust = 0x806c51,
    glass = 0x4c5a55;
  const wheels = [];
  b(0, 0.61, 0, 6.55, 0.32, 2.05, ink);
  b(0, 1.21, 0, 6.45, 0.93, 2.12, green);
  b(0, 2.85, 0, 6.43, 0.17, 2.16, cream);
  b(0, 2.98, 0, 6.11, 0.1, 1.99, cream);
  b(0, 0.92, 0, 6.57, 0.11, 2.16, rust);
  for (const z of [-1.06, 1.06]) {
    b(0, 1.7, z, 6.4, 0.14, 0.065, cream);
    b(0, 2.68, z, 6.4, 0.17, 0.06, cream);
    b(0, 1.4, z, 6.4, 0.05, 0.055, 0xb69e70);
    for (let i = 0; i < 8; i++) {
      const x = -3.12 + i * 0.89;
      b(x, 2.19, z, 0.085, 0.91, 0.09, cream);
      if (i < 7) {
        b(x + 0.442, 2.19, z, 0.78, 0.76, 0.024, glass);
        b(x + 0.442, 2.38, z * 1.015, 0.79, 0.035, 0.026, ink);
        b(x + 0.442, 2.5, z * 1.015, 0.031, 0.23, 0.026, ink);
      }
    }
  }
  for (const x of [-3.18, 3.18]) {
    b(x, 2.18, 0, 0.079, 0.91, 1.98, glass);
    b(x, 2.17, 0, 0.095, 0.91, 0.06, cream);
    b(x, 1.03, 0, 0.18, 0.16, 2.17, ink);
    for (const z of [-0.78, 0.78])
      b(x * 1.016, 1.37, z, 0.08, 0.19, 0.27, x > 0 ? 0xd2bd87 : 0x87483e);
  }
  for (let i = 0; i < 6; i++)
    b(3.25, 1.22 + i * 0.052, 0, 0.065, 0.02, 0.78, ink);
  for (let i = 0; i < 5; i++)
    for (const z of [-0.64, 0.64]) {
      b(-2.53 + i * 0.93, 1.73, z, 0.14, 0.64, 0.57, 0x717a66);
      b(-2.34 + i * 0.93, 1.44, z, 0.53, 0.075, 0.57, 0x717a66);
    }
  for (const z of [-1.075, 1.075]) {
    for (let i = 0; i < 24; i++)
      b(
        -3.04 + i * 0.26,
        1.21 + Math.sin(i * 1.8) * 0.018,
        z,
        0.015,
        0.018,
        0.008,
        0xa49b7f,
      );
    for (const x of [1.99, 2.46]) {
      b(x, 1.67, z, 0.42, 1.78, 0.06, green);
      b(x, 2.12, z * 1.04, 0.31, 0.76, 0.025, glass);
      b(x, 1.34, z * 1.04, 0.29, 0.48, 0.025, glass);
    }
    b(2.23, 0.67, z, 0.99, 0.15, 0.32, ink);
  }
  for (const [color, geom] of parts) {
    const mesh = new T.Mesh(
      mergeGeometries(geom),
      new T.MeshStandardMaterial({
        color,
        roughness: 0.76,
        metalness: color === glass ? 0.45 : 0.2,
      }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bus.add(mesh);
  }
  for (const x of [-2.1, 2.08])
    for (const z of [-1.03, 1.03]) {
      const group = new T.Group();
      group.position.set(x, 0.495, z);
      bus.add(group);
      for (const [rad, h, d, col] of [
        [0.495, 0.27, 0, 0x31332f],
        [0.295, 0.286, 0, 0x868576],
        [0.17, 0.3, 0, 0x505951],
      ]) {
        const w = new T.Mesh(
          new T.CylinderGeometry(rad, rad, h, 20),
          new T.MeshStandardMaterial({ color: col, roughness: 0.85 }),
        );
        w.rotation.x = Math.PI / 2;
        group.add(w);
      }
      wheels.push(group);
    }
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#373c34";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#dfd1a9";
  ctx.textAlign = "center";
  ctx.font = "bold 54px Tahoma";
  ctx.fillText("اسکله  ·  ۰۷", 256, 89);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  for (const sign of [-1, 1]) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1.62, 0.4),
      new T.MeshStandardMaterial({ map, roughness: 1 }),
    );
    mesh.position.set(3.235 * sign, 2.64, 0);
    mesh.rotation.y = (sign * Math.PI) / 2;
    bus.add(mesh);
  }
  bus.position.set(-9, 0, 24.2);
  g.scene.add(bus);
  const collider = g.physics.box(-9, 1.5, 24.2, 6.5, 3, 2.17);
  collider.setEnabled(false);
  return {
    bus,
    wheels,
    set(ch) {
      bus.visible = ch === 1;
      bus.position.set(-9, 0, 24.2);
      collider.setEnabled(ch === 1);
    },
    depart(t) {
      bus.visible = true;
      bus.position.set(3 + t * t * 27, 0, 21);
      wheels.forEach((w) => (w.rotation.z = -t * t * 54));
    },
  };
}
