import * as T from "three";
import { Actor } from "./animation.js";
export function storySets(g) {
  const group = new T.Group();
  g.scene.add(group);
  const mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.82 });
  function box(parent, x, y, z, w, h, d, c) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function sign(parent, text, x, y, z, w, h) {
    let c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    let a = c.getContext("2d");
    a.fillStyle = "#33454a";
    a.fillRect(0, 0, 512, 128);
    a.strokeStyle = "#b9a981";
    a.strokeRect(7, 7, 498, 114);
    a.font = "bold 53px Tahoma";
    a.textAlign = "center";
    a.fillStyle = "#e0cc9c";
    a.fillText(text, 256, 82);
    let tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    parent.add(m);
  }
  const yard = new T.Group();
  yard.position.set(-22, 0, 14.65);
  group.add(yard);
  for (const x of [-1.25, 1.25])
    box(yard, x, 1.18, 0, 0.16, 2.36, 0.7, 0x756958);
  box(yard, 0, 2.37, 0, 2.65, 0.22, 0.77, 0x676053);
  sign(yard, "رنگرزی", 0, 2.43, 0.4, 1.83, 0.36);
  const shutter = new T.Group();
  yard.add(shutter);
  for (let i = 0; i < 13; i++)
    box(
      shutter,
      0,
      -i * 0.154,
      0,
      2.39,
      0.151,
      0.12,
      i % 2 ? 0x536c77 : 0x4a626c,
    );
  shutter.position.y = 2.22;
  const booth = new T.Group();
  group.add(booth);
  booth.position.set(2, 0, 24.6);
  box(booth, 0, 0.51, 0, 1.7, 1.02, 1.14, 0x78554a);
  box(booth, 0, 1.98, 0.1, 1.84, 0.18, 1.35, 0x756756);
  for (let x of [-0.76, 0.76])
    box(booth, x, 1.5, 0, 0.07, 0.95, 1.01, 0x74695a);
  sign(booth, "گیشه", 0, 1.93, -0.6, 1.1, 0.29);
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.11, 10, 8),
    new T.MeshBasicMaterial({ color: 0xffbd66 }),
  );
  lamp.position.set(0, 1.85, -0.49);
  booth.add(lamp);
  const stop = new T.Group();
  stop.position.set(25.15, 0, 10.43);
  group.add(stop);
  box(stop, 0, 1, 0, 0.065, 2, 0.065, 0x54605b);
  sign(stop, "اسکله   •   ۰۷", 0, 1.73, 0.06, 1.15, 0.34);
  g.city.block(2, 0.52, 24.6, 1.7, 1.04, 1.14);
  g.city.block(-22, 1.16, 14.61, 2.5, 2.32, 0.12);
  const dad = new Actor("Navid");
  dad.name = "Farhad";
  dad.model.traverse((o) => {
    if (o.isMesh && /hair|Hair/.test(o.material.name))
      o.material.color.set(0xbab4a5);
  });
  const head = dad.model.getObjectByName("Head");
  const glasses = new T.Group();
  for (const x of [-0.038, 0.038]) {
    let ring = new T.Mesh(
      new T.TorusGeometry(0.031, 0.003, 6, 22),
      mat(0x545452),
    );
    ring.position.x = x;
    glasses.add(ring);
  }
  box(glasses, 0, 0, 0, 0.025, 0.004, 0.004, 0x676558);
  glasses.position.set(0, 0.105, 0.091);
  head.add(glasses);
  dad.root.visible = false;
  g.scene.add(dad.root);
  let cup = new T.Group();
  cup.position.set(-21.92, 0.93, 16.04);
  group.add(cup);
  const tea = new T.Mesh(
    new T.CylinderGeometry(0.042, 0.031, 0.09, 16),
    mat(0xb0855c),
  );
  cup.add(tea);
  const saucer = new T.Mesh(
    new T.CylinderGeometry(0.071, 0.047, 0.012, 20),
    mat(0xd7d1b8),
  );
  saucer.position.set(-21.92, 0.881, 16.04);
  group.add(saucer);
  const env = new T.Group();
  box(env, 0, 0, 0, 0.22, 0.135, 0.01, 0xd2b994);
  box(env, 0.064, 0.032, 0.007, 0.026, 0.031, 0.001, 0x997562);
  env.visible = false;
  group.add(env);
  const table = box(group, -22, 0.44, 16.04, 0.62, 0.86, 0.43, 0x73634d);
  return {
    group,
    dad,
    cup,
    env,
    shutter,
    table,
    lamp,
    carry(s) {
      let obj =
        s.decision === "yard"
          ? cup
          : s.decision === "cross"
            ? env
            : g.city.letter;
      if (!obj) return;
      let palm = g.player.model.getObjectByName("RightHand");
      palm.add(obj);
      obj.position.set(0, -0.04, 0.025);
      obj.rotation.set(0, 0, 0);
      obj.visible = true;
    },
    set(s, k) {
      g.scene.add(g.city.letter);
      g.city.letter.rotation.set(0, 0.2, 0);
      group.add(env, cup);
      cup.position.set(-21.92, 0.93, 16.04);
      cup.rotation.set(0, 0, 0);
      env.visible = false;
      lamp.visible = s.chapter === 5 && k === "dead-air";
      const dawn = s.chapter === 5 && k === "daybreak";
      dad.root.visible = dawn;
      cup.visible = false;
      table.visible = dawn;
      saucer.visible = dawn;
      shutter.scale.y = dawn ? 0.15 : 1;
      if (dawn) {
        dad.root.position.set(-22, 0.03, 16.65);
        dad.face(new T.Vector3(-20, 0, 17.6));
        dad.play("Idle");
      }
    },
    tick(dt) {
      if (dad.root.visible) dad.update(dt);
    },
  };
}
