import * as T from "three";
import { Actor } from "./animation.js";
import { audio } from "./audio.js";
export class Player extends Actor {
  constructor(physics) {
    super("Arman");
    this.phys = physics;
    this.keys = new Set();
    this.velocity = new T.Vector3();
    this.vy = 0;
    this.grounded = true;
    this.foot = 0;
    this.health = 100;
  }
  spawn(p) {
    this.root.position.copy(p);
    this.phys.spawn(p);
    this.vy = 0;
    this.velocity.set(0, 0, 0);
    this.keys.clear();
    this.health = 100;
  }
  updateMove(dt, yaw) {
    const k = this.keys;
    this.crouch = k.has("control") || k.has("c");
    let x = +k.has("d") - +k.has("a"),
      z = +k.has("s") - +k.has("w");
    const dir = new T.Vector3(x, 0, z)
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
      .normalize();
    const speed = this.crouch
      ? 1.25
      : k.has("shift")
        ? 6
        : k.has("alt")
          ? 1.55
          : 3.2;
    this.velocity.lerp(dir.multiplyScalar(speed), 1 - Math.exp(-dt * 14));
    if (k.has(" ") && this.grounded) {
      this.vy = 6.4;
      this.grounded = false;
      k.delete(" ");
    }
    this.vy = Math.max(-20, this.vy - 18 * dt);
    const p = this.phys.move(
      { x: this.velocity.x * dt, y: this.vy * dt, z: this.velocity.z * dt },
      dt,
    );
    this.grounded = this.phys.controller.computedGrounded();
    if (this.grounded) this.vy = -0.3;
    this.root.position.set(p.x, p.y - 0.88, p.z);
    const moving = this.velocity.length() > 0.25;
    if (moving) {
      this.face(this.root.position.clone().add(this.velocity), dt);
      this.foot += dt * this.velocity.length();
      if (this.foot > 1.65) {
        audio.step();
        this.foot = 0;
      }
    }
    this.play(
      !this.grounded && Math.abs(this.vy) > 1
        ? "Jump"
        : this.crouch
          ? "Crouch"
          : moving
            ? speed >= 3
              ? "Run"
              : "Walk"
            : "Idle",
    );
    this.clips.Run.timeScale =
      0.84 + Math.min(6, this.velocity.length()) * 0.065;
    this.clips.Walk.timeScale = Math.max(
      0.65,
      Math.min(1.3, this.velocity.length() / 1.55),
    );
    this.clips.Crouch.timeScale = moving ? 1 : 0;
    this.update(dt);
  }
}
