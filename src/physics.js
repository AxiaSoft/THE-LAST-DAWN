import { PortablePhysics } from "./portable-physics.js";
let RAPIER;
let init;
export async function readyPhysics() {
  await (init ??= (async () => {
    RAPIER = (await import("@dimforge/rapier3d-compat")).default;
    await RAPIER.init();
  })());
}
export class Physics {
  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -18, z: 0 });
    this.controller = this.world.createCharacterController(0.025);
    this.controller.enableSnapToGround(0.18);
    this.controller.enableAutostep(0.22, 0.09, false);
    this.shapes = [];
  }
  box(x, y, z, w, h, d) {
    const collider = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z),
    );
    this.shapes.push(collider);
    return collider;
  }
  terrain(field, p, i) {
    this.shapes.push(
      this.world.createCollider(
        RAPIER.ColliderDesc.trimesh(new Float32Array(p), new Uint32Array(i)),
      ),
    );
  }
  ramp({ x, w, lowZ, highZ, h }) {
    const v = [];
    for (const X of [x - w / 2, x + w / 2])
      v.push(X, 0, lowZ, X, 0, highZ, X, h, highZ);
    const col = this.world.createCollider(
      RAPIER.ColliderDesc.convexHull(new Float32Array(v)),
    );
    this.shapes.push(col);
    return col;
  }
  spawn(p) {
    if (this.body) this.world.removeRigidBody(this.body);
    this.body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        p.x,
        p.y + 0.9,
        p.z,
      ),
    );
    this.collider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(0.58, 0.3),
      this.body,
    );
    this.world.step();
  }
  move(v, dt) {
    this.world.timestep = dt;
    this.controller.computeColliderMovement(this.collider, v);
    const m = this.controller.computedMovement(),
      p = this.body.translation();
    this.body.setNextKinematicTranslation({
      x: p.x + m.x,
      y: p.y + m.y,
      z: p.z + m.z,
    });
    this.world.step();
    return this.body.translation();
  }
  dispose() {
    this.world.free();
  }
}

export async function createPhysics(safe = false) {
  if (safe) return new PortablePhysics();
  let timer;
  try {
    await Promise.race([
      readyPhysics(),
      new Promise(
        (_, reject) =>
          (timer = setTimeout(
            () => reject(Error("Native physics timed out")),
            6500,
          )),
      ),
    ]);
    return new Physics();
  } catch (e) {
    console.warn("Using portable physics:", e.message);
    return new PortablePhysics();
  } finally {
    clearTimeout(timer);
  }
}
