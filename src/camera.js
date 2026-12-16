import * as T from "three";
import { settings } from "./store.js";
export class FollowCamera {
  constructor(cam, world) {
    this.cam = cam;
    this.world = world;
    this.yaw = 0;
    this.pitch = 0.19;
    this.look = new T.Vector3();
  }
  rotate(x, y) {
    this.yaw -= x * 0.000055 * (settings.sensitivity + 15);
    this.pitch = T.MathUtils.clamp(
      this.pitch + y * 0.00004 * (settings.sensitivity + 15),
      this.firstPerson ? -1.24 : -0.35,
      this.firstPerson ? 1.24 : 0.95,
    );
  }
  update(player, dt, instant = false) {
    if (this.firstPerson) {
      const eye = player.root.position.clone();
      eye.y += player.crouch ? 1.1 : 1.62;
      this.cam.position.copy(eye);
      const c = Math.cos(this.pitch);
      this.look
        .copy(eye)
        .add(
          new T.Vector3(
            -Math.sin(this.yaw) * c,
            -Math.sin(this.pitch),
            -Math.cos(this.yaw) * c,
          ),
        );
      this.cam.lookAt(this.look);
      this.cam.updateMatrixWorld();
      return;
    }
    const p = player.root.position,
      anchor = p
        .clone()
        .add(
          new T.Vector3(
            Math.cos(this.yaw) * 0.5,
            player.crouch ? 1.05 : 1.48,
            -Math.sin(this.yaw) * 0.5,
          ),
        );
    const d = settings.distance,
      offset = new T.Vector3(
        Math.sin(this.yaw) * Math.cos(this.pitch) * d,
        Math.sin(this.pitch) * d,
        Math.cos(this.yaw) * Math.cos(this.pitch) * d,
      );
    const ray = new T.Ray(anchor, offset.clone().normalize()),
      hit = new T.Vector3();
    let length = d;
    for (const b of this.world.boxes)
      if (ray.intersectBox(b, hit)) {
        let l = anchor.distanceTo(hit);
        if (l > 0.05) length = Math.min(length, Math.max(0.45, l - 0.18));
      }
    const pos = anchor.clone().add(offset.setLength(length));
    const t = instant ? 1 : 1 - Math.exp(-dt * 12);
    this.cam.position.lerp(pos, t);
    this.look.lerp(anchor, t);
    this.cam.lookAt(this.look);
  }
  cinema(from, to, focus, t) {
    const k = t * t * (3 - 2 * t);
    this.cam.position.lerpVectors(from, to, k);
    this.cam.lookAt(focus);
  }
}
