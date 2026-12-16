import * as T from "three";
import { Actor } from "./animation.js";
import { audio } from "./audio.js";
import { settings } from "./store.js";
// Fictional game-only prop; hits use a camera ray against the level and hostile actors only.
const v = (x, y, z) => new T.Vector3(x, y, z);
import { prop, firstPersonRig } from "./field-prop.js";
import { surface, segment } from "./shot-cover.js";
const posts = [
  [7, 20.7],
  [-8, 18.2],
  [17, 22],
  [-21, 17],
  [0, 16.2],
];
function mount(o, bone, pos) {
  if (o.parent !== bone) bone.add(o);
  const size = bone.getWorldScale(new T.Vector3());
  o.scale.set(1 / size.x, 1 / size.y, 1 / size.z);
  o.position.copy(pos).multiply(o.scale);
}
function orient(o, dir) {
  const world = new T.Quaternion().setFromUnitVectors(v(0, 0, 1), dir);
  o.quaternion.copy(
    o.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world),
  );
}
export class Exchange {
  constructor(g) {
    this.g = g;
    const kit = new T.Group();
    this.kit = kit;
    const base = new T.Mesh(
      new T.BoxGeometry(0.94, 0.16, 0.53),
      new T.MeshStandardMaterial({ color: 0x4e6156 }),
    );
    kit.add(base);
    const lid = base.clone();
    lid.scale.set(1, 0.9, 1);
    lid.position.set(0, 0.28, -0.22);
    lid.rotation.x = -1.3;
    kit.add(lid);
    this.pickup = prop();
    this.pickup.position.set(0, 0.14, 0.02);
    this.pickup.rotation.set(0, 1.12, 1.48);
    kit.add(this.pickup);
    kit.position.set(19.1, 1.02, 3.26);
    g.scene.add(kit);
    this.handProp = prop();
    this.viewRig = firstPersonRig();
    this.viewRig.position.set(0.118, -0.111, -0.437);
    g.cam.add(this.viewRig);
    g.scene.add(g.cam);
    this.viewRig.visible = false;
    this.enemies = posts.map((_, i) =>
      i ? new Actor("Patrol") : g.cast.people.Patrol,
    );
    this.enemies.slice(1).forEach((e) => g.scene.add(e.root));
    this.patrolProps = this.enemies.map((e) => {
      const o = prop(),
        b = e.model.getObjectByName(
          e.substitute ? "RightHand" : "mixamorigRightHand",
        );
      mount(o, b, v(0, 0, 0));
      return o;
    });
    this.traces = [];
    this.hud = document.querySelector("#weaponhud");
    this.cross = document.querySelector("#crosshair");
    this.lastShot = -10;
    this.slow = 0;
  }
  get active() {
    let s = this.g.s;
    return s.chapter === 2 && s.step === 1;
  }
  setup() {
    const g = this.g,
      s = g.s;
    this.kit.visible = s.chapter === 2 && s.step === 0;
    this.pickup.visible = this.kit.visible;
    this.handProp.visible = false;
    this.hud.hidden = true;
    this.cross.hidden = true;
    this.slow = 0;
    this.elapsed = 0;
    this.lastShot = -10;
    this.reinforced = [0, 1, 2].every((i) => s.neutralized?.includes(i));
    this.enemies.forEach((e, i) => {
      e.root.visible =
        this.active &&
        !s.neutralized?.includes(i) &&
        (i < 3 || this.reinforced);
      e.root.position.set(posts[i][0], 0.035, posts[i][1]);
      e.root.rotation.set(0, 0, 0);
      e.model.rotation.z = 0;
      e.health = 100;
      e.next = 3 + i * 1.6;
      e.aimPose = null;
      e.fall = 0;
      e.play("Idle");
    });
    g.player.aimPose = null;
    this.sync();
  }
  sync() {
    let s = this.g.s,
      active = this.active && !!s.issued;
    if (this.g.camera.firstPerson !== active) {
      this.g.camera.firstPerson = active;
      if (!active)
        this.g.camera.pitch = T.MathUtils.clamp(
          this.g.camera.pitch,
          -0.35,
          0.95,
        );
      this.g.camera.update(this.g.player, 0.016, true);
    }
    this.viewRig.visible = active;
    this.g.player.model.visible = !active && !(s.chapter===5 && s.decision==="sacrifice");
    this.handProp.visible = s.chapter === 2 && !!s.issued;
    const hip = this.g.player.model.getObjectByName("Hips");
    mount(this.handProp, hip, v(-0.18, -0.095, 0.025));
    this.handProp.rotation.set(1.53, 0, 0);
    if (
      active &&
      !this.reinforced &&
      [0, 1, 2].every((i) => s.neutralized?.includes(i))
    ) {
      this.reinforced = true;
      this.enemies.forEach((e, i) => {
        if (i >= 3 && !s.neutralized.includes(i)) {
          e.root.visible = true;
          e.next = this.elapsed + 2 + i * 0.45;
        }
      });
      this.g.ui.toast(
        settings.language === "fa"
          ? "دو گشت دیگر وارد خیابان شدند."
          : "Two more patrols entered the street.",
      );
    }

    this.patrolProps.forEach(
      (v, i) =>
        (v.visible =
          s.chapter === 2 &&
          this.enemies[i].root.visible &&
          this.enemies[i].health > 0),
    );
    this.hud.hidden = this.cross.hidden = !active;
    this.hud.querySelector("b").textContent =
      String((s.neutralized || []).length) + " / " + posts.length;
    this.hud.querySelector("span").textContent =
      settings.language === "fa"
        ? "فرماندهی جنوب / گشت‌ها"
        : "SOUTH COMMAND / PATROLS";
    if (!active) this.g.player.aimPose = null;
  }
  issue() {
    this.g.s.issued = true;
    this.g.s.neutralized = [];
    this.pickup.visible = false;
    this.g.advance();
    this.setup();
  }
  targets() {
    return this.enemies.filter((e) => e.root.visible && e.health > 0);
  }
  shoot() {
    const g = this.g;
    if (!this.active || !g.s.issued || g.mode !== "play") return false;
    if (this.elapsed - this.lastShot < 0.27) return true;
    this.lastShot = this.elapsed;
    g.cam.updateMatrixWorld();
    const direction = g.cam.getWorldDirection(new T.Vector3()),
      ray = new T.Ray(g.cam.position.clone(), direction),
      tmp = new T.Vector3();
    let closest = surface(g.city, ray, 65),
      hit = null;
    for (const e of this.targets()) {
      const p = e.root.position,
        b = new T.Box3(
          v(p.x - 0.44, p.y + 0.03, p.z - 0.44),
          v(p.x + 0.44, p.y + 1.87, p.z + 0.44),
        );
      if (ray.intersectBox(b, tmp)) {
        const d = tmp.distanceTo(ray.origin);
        if (d < closest) {
          closest = d;
          hit = e;
        }
      }
    }
    const aimed = ray.at(closest, new T.Vector3()),
      tip = this.viewRig
        .getObjectByName("StageTip")
        .getWorldPosition(new T.Vector3()),
      near = segment(g.city, ray.origin, tip);
    const path = near.blocked ? near : segment(g.city, tip, aimed);
    if (path.blocked) hit = null;
    this.tracer(near.blocked ? ray.origin.clone() : tip, path.end, 0xffdb9d);
    audio.burst(0.21, 2650, 0.49);
    audio.tone(73, 0.18, 0.14);
    if (hit) {
      hit.health = Math.max(0, hit.health - 50);
      hit.recoil = 0.49;
      hit.next = Math.max(hit.next, this.elapsed + 0.75);
      this.cross.classList.add("hit");
      clearTimeout(this.hitTimer);
      this.hitTimer = setTimeout(() => this.cross.classList.remove("hit"), 160);
      if (!hit.health) {
        hit.fall = 0.65;
        g.s.neutralized ??= [];
        const i = this.enemies.indexOf(hit);
        if (!g.s.neutralized.includes(i)) g.s.neutralized.push(i);
        g.save();
        this.sync();
        if (g.s.neutralized.length === posts.length) {
          g.advance();
          this.sync();
          g.ui.toast(
            settings.language === "fa"
              ? "خیابان باز شد. سراغ بایگانی برو."
              : "Street clear. Search the archive.",
          );
        }
      }
    }
    return true;
  }
  tracer(a, b, color) {
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints([a, b]),
      new T.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    this.g.scene.add(line);
    this.traces.push({ line, life: 0.12, a, b });
  }
  update(dt) {
    const g = this.g,
      p = g.player;
    this.elapsed += dt;
    for (const t of this.traces) t.life -= dt;
    this.traces = this.traces.filter((t) => {
      t.line.material.opacity = Math.max(0, t.life / 0.12);
      if (t.life > 0) return true;
      t.line.removeFromParent();
      t.line.material.dispose();
      t.line.geometry.dispose();
      return false;
    });
    for (const e of this.enemies) {
      if (!e.root.visible) continue;
      const held = this.patrolProps[this.enemies.indexOf(e)];
      if (e.health === 0) {
        held.visible = false;
        e.aimPose = null;
        e.fall = Math.max(0, e.fall - dt);
        e.model.rotation.z = -(1 - e.fall / 0.65) * 1.48;
        e.update(dt);
        continue;
      }
      if (!this.active) continue;
      const a = e.root.position,
        b = p.root.position,
        d = a.distanceTo(b);
      const eye = a.clone().add(v(0, 1.4, 0)),
        dest = b.clone().add(v(0, p.crouch ? 0.78 : 1.12, 0));
      const visible = d < 22 && !segment(g.city, eye, dest).blocked;
      if (visible) {
        const forward = b.clone().sub(a).setY(0).normalize();
        e.aimPose = a
          .clone()
          .add(v(0, 1.36, 0))
          .addScaledVector(forward, 0.48);
        e.face(b, dt);
        e.play("Idle");
        if (this.elapsed > e.next) {
          const hand = held.getWorldPosition(new T.Vector3());
          orient(held, dest.clone().sub(hand).normalize());
          const muzzle = held
              .getObjectByName("StageTip")
              .getWorldPosition(new T.Vector3()),
            near = segment(g.city, eye, muzzle),
            path = near.blocked ? near : segment(g.city, muzzle, dest);
          this.tracer(near.blocked ? eye : muzzle, path.end, 0xf5aa72);
          audio.burst(0.15, 1400, 0.21, a.x > b.x ? 0.5 : -0.5);
          if (!path.blocked) p.health -= p.crouch ? 2 : 6;
          g.ui.health(p.health);
          e.next = this.elapsed + 3.1;
          if (p.health <= 0) {
            g.fail();
            return;
          }
        }
      } else {
        e.aimPose = null;
        const i = this.enemies.indexOf(e),
          goal = v(
            posts[i][0] + Math.sin(this.elapsed * 0.46 + i) * 2,
            0.035,
            posts[i][1],
          );
        if (a.distanceTo(goal) > 0.04) {
          e.face(goal, dt);
          a.addScaledVector(goal.sub(a).normalize(), dt * 0.93);
          e.play("Walk");
        } else e.play("Idle");
      }
      e.update(dt);
      const destDir = visible
        ? dest.clone().sub(held.getWorldPosition(new T.Vector3())).normalize()
        : v(0, -0.7, 0.45).applyQuaternion(e.root.quaternion).normalize();
      orient(held, destDir);
    }
    if (this.active) {
      let kick = Math.max(0, 1 - (this.elapsed - this.lastShot) / 0.18);
      this.viewRig.rotation.x = -0.035 + kick * 0.12;
      this.viewRig.position.z = -0.437 + kick * 0.027;
      this.viewRig.position.y = -0.111 + Math.sin(this.elapsed * 2) * 0.0018;
    }
  }
}
