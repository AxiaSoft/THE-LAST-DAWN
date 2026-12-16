import * as T from "three";
import { audio } from "./audio.js";
import { settings } from "./store.js";
// Short, telegraphed fictional melee encounters. Breaking contact is always an alternative.
export class Encounter {
  constructor(g) {
    this.g = g;
    this.hud = document.querySelector("#encounter");
    this.reset();
  }
  reset() {
    this.hp = 100;
    this.timer =
      this.cooldown =
      this.recovery =
      this.windup =
      this.stun =
      this.fall =
        0;
    this.hud.hidden = true;
    this.combo = 0;
    this.defeated = false;
  }
  clear(a, b) {
    const from = a.clone().add(new T.Vector3(0, 1, 0)),
      v = new T.Vector3(),
      ray = new T.Ray(from, b.clone().sub(a).normalize());
    return !this.g.city.boxes.some(
      (box) =>
        ray.intersectBox(box, v) && v.distanceTo(from) < a.distanceTo(b) - 0.15,
    );
  }
  evade() {
    const g = this.g,
      p = g.player,
      e = this.opponent || g.cast.people.Patrol;
    if (
      g.mode !== "play" ||
      !e.root.visible ||
      this.defeated ||
      this.cooldown > 0
    )
      return;
    this.cooldown = 0.58;
    this.combo++;
    p.swing = 0.5;
    p.side = this.combo % 2 ? 1 : -1;
    const d = p.root.position.distanceTo(e.root.position);
    if (d > 2.55 || !this.clear(p.root.position, e.root.position)) {
      audio.burst(0.11, 1200, 0.06);
      return;
    }
    p.face(e.root.position);
    this.hp = Math.max(0, this.hp - (this.windup > 0 ? 40 : 28));
    this.stun = 0.48;
    this.windup = 0;
    this.recovery = 1.1;
    e.recoil = 0.5;
    audio.burst(0.19, 690, 0.32);
    if (this.hp === 0) {
      this.defeated = true;
      e.play("Idle");
      this.fall = 0.8;
      g.s.cleared ??= {};
      g.s.cleared[g.s.chapter] = true;
      g.save();
      g.ui.toast(
        settings.language === "fa" ? "راه باز شد." : "The avenue is clear.",
        1300,
      );
    }
  }
  update(dt) {
    const g = this.g,
      p = g.player,
      e = this.opponent || g.cast.people.Patrol;
    if (!e.root.visible) {
      this.hud.hidden = true;
      return;
    }
    const a = e.root.position,
      b = p.root.position,
      d = a.distanceTo(b);
    this.timer += dt;
    this.cooldown -= dt;
    this.stun -= dt;
    this.recovery -= dt;
    this.hud.hidden = d > 10 || this.defeated;
    if (this.defeated) {
      this.fall = Math.max(0, this.fall - dt);
      e.model.rotation.z = -1.48 * (1 - this.fall / 0.8);
      return;
    }
    this.hud.querySelector("i").style.width = this.hp + "%";
    const clear = this.clear(a, b),
      chase = d < 10 && clear && (!p.crouch || d < 3.4);
    this.hud.querySelector("span").textContent =
      this.windup > 0
        ? settings.language === "fa"
          ? "حمله نزدیک است · C دفاع"
          : "INCOMING · C GUARD"
        : settings.language === "fa"
          ? "گشت · F ضربه"
          : "PATROL · F STRIKE";
    if (this.opponent)
      this.hud.querySelector("span").textContent =
        settings.language === "fa" ? "کیارش · F مقابله" : "KIARASH · F STRIKE";
    if (this.stun > 0) {
      e.play("Idle");
      return;
    }
    if (this.windup > 0) {
      this.windup -= dt;
      e.face(b, dt);
      if (this.windup <= 0) {
        e.swing = 0.5;
        if (d < 2.25 && clear) {
          p.health -= p.crouch ? 3 : 17;
          p.recoil = 0.45;
          g.ui.health(p.health);
          audio.burst(0.18, 680, 0.28);
          if (p.health <= 0) g.fail();
        }
        this.recovery = 1.5;
      }
      return;
    }
    if (d < 1.95 && chase && this.recovery <= 0) {
      e.play("Idle");
      e.gesture = 0.65;
      this.windup = 0.72;
      return;
    }
    const target = chase
        ? b
        : this.opponent
          ? this.opponent.root.position.clone()
          : new T.Vector3(5 + Math.sin(this.timer * 0.23) * 9, 0, 19.8),
      dir = target.clone().sub(a).setY(0);
    if (dir.length() > 1.48) {
      const next = a
        .clone()
        .addScaledVector(dir.normalize(), dt * (chase ? 2.55 : 1.4));
      if (
        !g.city.boxes.some((box) =>
          box.containsPoint(next.clone().add(new T.Vector3(0, 0.8, 0))),
        )
      )
        a.copy(next);
      e.face(target, dt);
      e.play(chase ? "Run" : "Walk");
    } else e.play("Idle");
  }
}
