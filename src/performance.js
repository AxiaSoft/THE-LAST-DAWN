import * as T from "three";
import { audio } from "./audio.js";
const up = new T.Vector3(0, 1, 0),
  pi = Math.PI;
// The bespoke cast has a neutral arms-down rig. Locomotion clips are generated in its own
// joint space, rather than applying an incompatible T-pose animation to a different skeleton.
export function authoredClips(model, name) {
  const result = {},
    isChild = name === "Nika" || name === "Sami",
    hips = model.getObjectByName("Hips"),
    base = hips.position.clone();
  for (const action of ["Idle", "Walk", "Run", "Talk", "Crouch", "Jump"]) {
    const gait = action === "Walk" || action === "Run",
      run = action === "Run",
      dur = gait
        ? (run ? 0.65 : 1.12) * (isChild ? 0.86 : 1)
        : action === "Talk"
          ? 5.3
          : 4.6,
      tr = [],
      N = 64,
      ts = Array.from({ length: N + 1 }, (_, i) => (dur * i) / N);
    const data = {};
    function rot(n, x = 0, y = 0, z = 0) {
      const q = new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
      (data[n + ".quaternion"] ??= []).push(...q.toArray());
    }
    for (let i = 0; i <= N; i++) {
      let t = i / N,
        a = t * pi * 2;
      const bob = gait
          ? (run ? 0.025 : 0.013) * Math.cos(2 * a)
          : 0.002 * Math.sin(a),
        scale = base.y / 0.88;
      (data["Hips.position"] ??= []).push(
        base.x + (gait ? 0.012 * Math.cos(a) * scale : 0),
        base.y + (bob - (gait ? 0.043 : 0)) * scale,
        base.z,
      );
      rot(
        "Hips",
        0,
        gait ? 0.075 * Math.sin(a) : 0.014 * Math.sin(a),
        gait ? 0.032 * Math.cos(a) : 0.012 * Math.cos(a),
      );
      rot(
        "Spine",
        gait ? (run ? 0.13 : 0.035) : 0.015 * Math.cos(a),
        gait ? -0.048 * Math.sin(a) : 0,
        0,
      );
      rot(
        "Chest",
        0.012 * Math.sin(a),
        gait ? -0.07 * Math.sin(a) : 0.035 * Math.sin(a),
        0,
      );
      rot("Neck", -0.02, 0.025 * Math.sin(a), 0);
      rot(
        "Head",
        gait ? -0.022 * Math.cos(2 * a) : 0.024 * Math.sin(a),
        gait ? 0.011 * Math.sin(a) : 0.049 * Math.sin(a),
        0.014 * Math.cos(a),
      );
      rot("Braid", 0.06 * Math.sin(2 * a), 0, 0.038 * Math.sin(a + 0.5));
      rot(
        "ScarfTail",
        0.04 + 0.047 * Math.cos(2 * a - 0.4),
        0,
        0.022 * Math.sin(a),
      );
      for (const [side, sg] of [
        ["Left", 1],
        ["Right", -1],
      ]) {
        let u = (t + (sg < 0 ? 0.5 : 0)) % 1;
        let z = 0,
          y = 0;
        if (gait) {
          const span = run ? 0.34 : 0.235;
          z =
            span *
            (u < 0.58
              ? 1 - (2 * u) / 0.58
              : -Math.cos(((u - 0.58) / 0.42) * pi));
          y =
            u < 0.58
              ? 0
              : Math.sin(((u - 0.58) / 0.42) * pi) * (run ? 0.205 : 0.108);
        }
        const dy = 0.77 - 0.043 + bob - y,
          D = Math.min(0.76999, Math.hypot(dy, z)),
          thigh = gait
            ? -Math.atan2(z, dy) -
              Math.acos(
                T.MathUtils.clamp(
                  (D * D + 0.38 * 0.38 - 0.39 * 0.39) / (2 * D * 0.38),
                  -1,
                  1,
                ),
              )
            : -0.035,
          knee = gait
            ? pi -
              Math.acos(
                T.MathUtils.clamp(
                  (0.38 * 0.38 + 0.39 * 0.39 - D * D) / (2 * 0.38 * 0.39),
                  -1,
                  1,
                ),
              )
            : 0.055;
        rot(
          side + "Thigh",
          thigh,
          0,
          sg * (gait ? 0.014 * Math.cos(a) : 0.013),
        );
        rot(side + "Shin", knee);
        rot(
          side + "Foot",
          gait
            ? -(thigh + knee) +
                (u < 0.1
                  ? -0.1 * (1 - u / 0.1)
                  : u > 0.4 && u < 0.58
                    ? 0.15 * Math.sin(((u - 0.4) / 0.18) * pi)
                    : 0)
            : -0.02,
        );
        const talk = action === "Talk",
          phrase = Math.max(0, Math.sin(a + (sg > 0 ? 0.4 : 2)));
        rot(
          side + "Arm",
          gait
            ? 0.53 * Math.cos(2 * pi * u) * (run ? 1.42 : 1)
            : talk
              ? -0.18 - 0.23 * phrase
              : -0.055,
          sg * (talk ? 0.065 * phrase : 0.035),
          sg * (0.075 + (talk ? 0.14 * phrase : 0.015)),
        );
        rot(
          side + "ForeArm",
          gait
            ? -(run ? 0.83 : 0.28) - 0.15 * Math.sin(2 * pi * u)
            : talk
              ? -0.5 - 0.62 * phrase
              : -0.19,
          0,
          sg * (talk ? 0.065 * phrase : 0),
        );
        rot(side + "Hand", -0.04 + 0.07 * Math.sin(a + 0.4), 0, sg * 0.025);
      }
    }
    for (const [key, values] of Object.entries(data)) {
      tr.push(
        key.endsWith("position")
          ? new T.VectorKeyframeTrack(key, ts, values)
          : new T.QuaternionKeyframeTrack(key, ts, values),
      );
    }
    result[action] = new T.AnimationClip(action, dur, tr);
  }
  return result;
}
// Two-joint reaching overlay, resolved in world space after the base animation. The blend
// is eased in, held on the actual prop, then eased out; nothing teleports into a pocket.
const a = new T.Vector3(),
  b = new T.Vector3(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  qq = new T.Quaternion(),
  rot = new T.Quaternion();
export function reach(actor, target, strength, side = "Right") {
  const m = actor.model,
    prefix = actor.name === "Patrol" && !actor.substitute ? "mixamorig" : "",
    arm = m.getObjectByName(prefix + side + "Arm"),
    fore = m.getObjectByName(prefix + side + "ForeArm"),
    hand = m.getObjectByName(prefix + side + "Hand");
  if (!arm || !fore || !hand) return;
  for (let i = 0; i < 3; i++)
    for (const joint of [fore, arm]) {
      joint.updateWorldMatrix(true, true);
      joint.getWorldPosition(a);
      hand.getWorldPosition(b);
      v.subVectors(b, a).normalize();
      w.subVectors(target, a).normalize();
      rot.setFromUnitVectors(v, w);
      joint.getWorldQuaternion(q);
      rot.multiply(q);
      joint.parent.getWorldQuaternion(qq).invert();
      rot.premultiply(qq);
      joint.quaternion.slerp(rot, Math.min(0.72, strength * 0.6));
    }
}
export function expressivePose(actor) {
  if (actor.custom) {
    const jaw = actor.model.getObjectByName("Jaw");
    jaw.rotation.x = 0.145 * audio.mouth(actor.name);
    if (actor.name === "Sami" && actor.state === "Idle") {
      actor.head.rotation.z += 0.047 * Math.sin(actor.clock * 1.1);
    }
  }
  if (actor.state === "Talk" && !actor.interaction) {
    const phase = (actor.clock + (actor.name === "Navid" ? 1.3 : 0.2)) % 4.7,
      pulse = Math.pow(Math.sin(Math.PI * Math.min(1, phase / 3.55)), 2);
    if (pulse > 0.01) {
      const local =
        actor.name === "Nika"
          ? new T.Vector3(0.045, 0.84 * actor.height, 0.15)
          : new T.Vector3(
              -0.28,
              actor.height * (0.665 + 0.05 * pulse),
              0.22 + 0.13 * pulse,
            );
      const goal = actor.root.localToWorld(local);
      reach(actor, goal, pulse * 0.52);
      if (actor.head)
        actor.head.rotation.x += 0.026 * Math.sin(phase * 2.2) * pulse;
    }
  }
  if (actor.interaction) {
    const { kind, k, point } = actor.interaction;
    let weight = Math.min(1, k / 0.35, (1 - k) / 0.29);
    weight = Math.max(0, weight);
    weight = weight * weight * (3 - 2 * weight);
    const spine = actor.model.getObjectByName("Spine"),
      chest =
        actor.model.getObjectByName("Spine2") ||
        actor.model.getObjectByName("Chest");
    if (spine) spine.rotation.x += weight * (kind === "radio" ? 0.16 : 0.27);
    if (chest) chest.rotation.x += weight * 0.12;
    if (actor.head) actor.head.rotation.x += weight * 0.23;
    reach(actor, point, weight);
  }
  if (actor.aimPose) {
    const on = actor.aimPose;
    reach(actor, on, 0.9);
    reach(actor, on.clone().add(new T.Vector3(0, -0.06, 0)), 0.63, "Left");
  }
}
