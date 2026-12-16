import * as T from "three";
import { Actor } from "./animation.js";
const slots = {
  Leila: [-1.15, 0.15],
  Navid: [1.15, 0.35],
  Nika: [-0.7, 1.5],
  Sami: [0.9, 1.7],
};
export class Cast {
  constructor(scene) {
    this.people = {};
    for (const n of [
      "Leila",
      "Navid",
      "Nika",
      "Sami",
      "Patrol",
      "Kiarash",
      "Officer",
    ]) {
      const a = new Actor(n === "Officer" ? "Patrol" : n);
      a.name = n;
      scene.add(a.root);
      this.people[n] = a;
    }
    this.follow = null;
    this.trail = [];
  }
  place(n, p) {
    const a = this.people[n];
    a.root.visible = true;
    a.root.position.fromArray(p);
    a.root.rotation.set(0, 0, 0);
    a.model.rotation.z = 0;
    a.speed = 0;
    a.following = false;
    a.play("Idle");
    return a;
  }
  chapter(s) {
    for (const a of Object.values(this.people)) a.root.visible = false;
    this.trail = [];
    this.follow = null;
    const sets = [
      { Leila: [51, 0.04, 4], Kiarash: [3, 9.03, -6.5] },
      { Leila: [-8, 0.04, 16], Navid: [21, 0.04, 5] },
      { Leila: [22, 0.04, 5], Navid: [-16, 0.04, 17] },
      {
        Leila: [-20.7, 0.04, 19.2],
        Navid: [-17.4, 0.04, 16.8],
        Nika: [-19.4, 0.04, 20.1],
        Sami: [-16.3, 0.04, 18.9],
        Kiarash: [-21, 0.04, 17.6],
      },
      {
        Leila: [25, 0.04, 5],
        Navid: [25.6, 0.04, 4],
        Nika: [24, 0.04, 3],
        Sami: [26, 0.04, 6],
        Kiarash: [22, 0.04, 4.5],
      },
      {},
    ];
    for (const [n, p] of Object.entries(sets[s.chapter])) this.place(n, p);
    if (s.chapter === 3) {
      const gathering = new T.Vector3(-18.8, 0, 18.5);
      for (const name of ["Leila", "Navid", "Nika", "Sami", "Kiarash"])
        this.people[name].face(gathering);
    }
    if (s.chapter === 0 && s.step > 0) this.arrive();
    if ((s.chapter === 1 && s.step === 2) || s.chapter === 2)
      this.follow = "Leila";
    if (s.chapter === 3 && s.step === 2) this.follow = "family";
  }
  arrive() {
    for (const [n, p] of Object.entries({
      Navid: [53, 0.04, 6.8],
      Nika: [50.8, 0.04, 5.6],
      Sami: [51.7, 0.04, 6.4],
    }))
      this.place(n, p);
  }
  update(dt, player, city) {
    const target = player.root.position;
    if (
      !this.trail.length ||
      this.trail[this.trail.length - 1].distanceTo(target) > 0.45
    ) {
      this.trail.push(target.clone());
      if (this.trail.length > 130) this.trail.shift();
    }
    for (const [name, a] of Object.entries(this.people)) {
      if (!a.root.visible || name === "Patrol") continue;
      const p = a.root.position,
        dist = p.distanceTo(target),
        follow =
          this.follow === name ||
          (this.follow === "family" &&
            ["Leila", "Nika", "Sami"].includes(name));
      let vel = 0;
      if (follow) {
        let desired = target.clone();
        const [sx, back] = slots[name];
        const yaw = player.root.rotation.y;
        const right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const forward = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
        desired.addScaledVector(right, sx);
        desired.addScaledVector(forward, -(1.3 + back));
        const gap = Math.hypot(sx, 1.3 + back);
        const d = p.distanceTo(desired);
        a.following = a.following ? d > gap : d > gap + 0.45;
        const speed = a.following
          ? Math.min(d > 4.7 ? 4.85 : 2.05, Math.max(0.52, (d - gap) * 2.8))
          : 0;
        a.speed = T.MathUtils.damp(a.speed || 0, speed, 7, dt);
        if (a.speed > 0.06) {
          const solid = (v) =>
            city.boxes.some(
              (b) =>
                v.y + 0.75 > b.min.y &&
                v.y + 0.75 < b.max.y &&
                v.x > b.min.x - 0.18 &&
                v.x < b.max.x + 0.18 &&
                v.z > b.min.z - 0.18 &&
                v.z < b.max.z + 0.18,
            );
          const ray = new T.Ray(
              p.clone().add(new T.Vector3(0, 0.8, 0)),
              desired.clone().sub(p).setY(0).normalize(),
            ),
            hit = new T.Vector3();
          if (
            city.boxes.some(
              (b) =>
                ray.intersectBox(b, hit) &&
                ray.origin.distanceTo(hit) < d - 0.25,
            )
          ) {
            const near = this.trail
              .filter((v) => v.distanceTo(p) < 4 && !solid(v))
              .reverse()
              .find((v) => {
                const r = new T.Ray(
                  ray.origin,
                  v.clone().sub(p).setY(0).normalize(),
                );
                return !city.boxes.some(
                  (b) =>
                    r.intersectBox(b, hit) &&
                    r.origin.distanceTo(hit) < p.distanceTo(v) - 0.1,
                );
              });
            if (near) desired = near;
          }
          const dir = desired.clone().sub(p).setY(0).normalize();
          const v = p.clone().addScaledVector(dir, dt * a.speed);
          if (solid(v)) {
            v.z = p.z;
            if (solid(v)) {
              v.x = p.x;
              v.z += dir.z * dt * a.speed;
            }
            if (solid(v)) v.copy(p);
          }
          vel = p.distanceTo(v) / Math.max(0.0001, dt);
          if (vel > 0.045) {
            a.face(desired, dt);
            p.copy(v);
          }
        }
      }
      const running = a.state === "Run" ? vel > 2.45 : vel > 2.85;
      const move = vel > 0.09 ? (running ? "Run" : "Walk") : "Idle";
      a.play(move);
      if (move !== "Idle")
        a.clips[move].timeScale = T.MathUtils.clamp(
          vel / (move === "Run" ? 3.9 : a.custom ? 0.96 : 1.45),
          0.65,
          1.9,
        );
      if (move === "Idle" && dist < 4.5) a.face(target, dt);
      a.update(dt);
    }
  }
}
