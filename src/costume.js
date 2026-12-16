import * as T from "three";
export function costume(actor) {
  if (actor.name === "Patrol") return;
  const model = actor.model,
    spine = model.getObjectByName("Spine2"),
    hips = model.getObjectByName("Hips");
  if (!spine || !hips) return;
  const leather = new T.MeshStandardMaterial({
      color: 0x604938,
      roughness: 0.83,
    }),
    dark = new T.MeshStandardMaterial({ color: 0x3e3528, roughness: 0.76 });
  if (actor.name === "Leila") {
    const cloth = new T.MeshStandardMaterial({ color: 0x8b8068, roughness: 1 });
    const collar = new T.Mesh(new T.TorusGeometry(0.095, 0.036, 8, 20), cloth);
    collar.rotation.x = Math.PI * 0.49;
    collar.position.set(0, 0.12, 0.012);
    spine.add(collar);
    const wrap = new T.Mesh(
      new T.PlaneGeometry(0.12, 0.33, 4, 8),
      cloth.clone(),
    );
    wrap.material.side = T.DoubleSide;
    const a = wrap.geometry.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setZ(i, Math.sin(a.getX(i) * 95) * 0.007 - Math.abs(a.getY(i)) * 0.13);
    wrap.geometry.computeVertexNormals();
    wrap.position.set(0.064, -0.045, 0.134);
    wrap.rotation.z = -0.16;
    spine.add(wrap);
    for (const x of [-0.092, 0.092]) {
      const pocket = new T.Mesh(
        new T.BoxGeometry(0.082, 0.085, 0.016),
        new T.MeshStandardMaterial({ color: 0x586153, roughness: 0.97 }),
      );
      pocket.position.set(x, -0.035, 0.125);
      spine.add(pocket);
    }
  }
  if (actor.name === "Arman") {
    const bag = new T.Mesh(new T.BoxGeometry(0.15, 0.25, 0.28), leather);
    bag.position.set(-0.201, -0.13, -0.01);
    bag.rotation.z = -0.1;
    hips.add(bag);
    const flap = new T.Mesh(new T.BoxGeometry(0.025, 0.15, 0.28), dark);
    flap.position.set(-0.079, 0.04, 0);
    bag.add(flap);
    const stripe = new T.Mesh(new T.BoxGeometry(0.055, 0.61, 0.026), dark);
    stripe.position.set(0, -0.01, -0.13);
    stripe.rotation.z = -0.53;
    spine.add(stripe);
    const buckle = new T.Mesh(
      new T.BoxGeometry(0.065, 0.047, 0.032),
      new T.MeshStandardMaterial({
        color: 0xb7a381,
        metalness: 0.6,
        roughness: 0.4,
      }),
    );
    buckle.position.y = 0.07;
    stripe.add(buckle);
  }
  if (actor.name === "Navid") {
    const head = model.getObjectByName("Head");
    if (head) {
      const hat = new T.Mesh(
        new T.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, 1.75),
        new T.MeshStandardMaterial({ color: 0x656b54, roughness: 1 }),
      );
      hat.scale.set(0.134, 0.117, 0.135);
      hat.position.set(0, 0.175, -0.009);
      head.add(hat);
    }
  }
}
