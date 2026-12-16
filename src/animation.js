import * as T from "three";
import { authoredClips, expressivePose } from "./performance.js";
import { recoveryRig } from "./recovery-rig.js";
import { audio } from "./audio.js";
import { costume } from "./costume.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
const loader = new GLTFLoader(),
  assets = {};
let shadow;
let bare = false;
export async function loadActors(minimal = false, progress = () => {}) {
  bare = minimal;
  if (!assets["kiarash-original"]) {
    const { default: bytes } = await import("./commander-packed.js");
    assets["kiarash-original"] = await loader.parseAsync(
      Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)).buffer,
      "",
    );
  }
  const names = [
    "arman",
    "leila-original",
    "nika-original",
    "sami-original",
    "jump",
    "patrol",
    "idle",
    "walk",
    "run",
    "talk",
    "crouch",
  ];
  let index = 0,
    completed = 0;
  if (!minimal) {
    async function worker() {
      while (index < names.length) {
        const n = names[index++];
        if (!assets[n]) {
          for (let attempt = 0; attempt < 2; attempt++) {
            const ctrl = new AbortController();
            let timer;
            const guard = (ms) => {
              clearTimeout(timer);
              timer = setTimeout(() => ctrl.abort(), ms);
            };
            guard(13000);
            try {
              const res = await fetch("/assets/" + n + ".glb", {
                signal: ctrl.signal,
                cache: attempt ? "reload" : "default",
              });
              if (!res.ok) throw Error(`${res.status} ${n}`);
              let buf;
              if (res.body?.getReader) {
                const reader = res.body.getReader(),
                  chunks = [];
                let length = 0;
                while (true) {
                  guard(11000);
                  const { done, value } = await reader.read();
                  if (done) break;
                  chunks.push(value);
                  length += value.length;
                }
                let bytes = new Uint8Array(length),
                  offset = 0;
                for (const chunk of chunks) {
                  bytes.set(chunk, offset);
                  offset += chunk.length;
                }
                buf = bytes.buffer;
              } else {
                guard(35000);
                buf = await res.arrayBuffer();
              }
              guard(20000);
              if (new DataView(buf).getUint32(0, true) !== 0x46546c67)
                throw Error("Not a GLB: " + n);
              assets[n] = await Promise.race([
                loader.parseAsync(buf, "/assets/"),
                new Promise((_, rej) =>
                  ctrl.signal.addEventListener(
                    "abort",
                    () => rej(Error("Asset decode timeout")),
                    { once: true },
                  ),
                ),
              ]);
              break;
            } catch (e) {
              console.warn("Asset loading:", n, e.message);
            } finally {
              clearTimeout(timer);
            }
          }
        }
        progress(++completed, names.length);
      }
    }
    await Promise.all(Array.from({ length: 3 }, worker));
  }
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(21,23,18,.48)");
  g.addColorStop(0.4, "rgba(22,24,19,.3)");
  g.addColorStop(1, "rgba(22,24,19,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  shadow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
}
export class Actor {
  constructor(name) {
    this.name = name;
    const enemy = name === "Patrol",
      female = name === "Leila",
      source =
        assets[
          ["Leila", "Nika", "Sami", "Kiarash"].includes(name)
            ? name.toLowerCase() + "-original"
            : enemy
              ? "patrol"
              : "arman"
        ];
    this.custom = ["Leila", "Nika", "Sami", "Kiarash"].includes(name);
    this.height =
      { Kiarash: 1.88, Leila: 1.72, Nika: 1.31, Sami: 1.05 }[name] || 1.83;
    this.substitute =
      (bare && name !== "Kiarash") ||
      !source ||
      (!this.custom &&
        !enemy &&
        ["idle", "walk", "run", "talk", "jump", "crouch"].some(
          (n) => !assets[n]?.animations?.length,
        ));
    if (this.substitute) this.custom = true;
    this.model = this.substitute ? recoveryRig(name) : clone(source.scene);
    this.root = new T.Group();
    this.root.add(this.model);
    this.model.scale.multiplyScalar(name === "Navid" ? 0.97 : 1);
    this.model.position.y = 0.003;
    this.model.rotation.y = enemy && !this.substitute ? Math.PI : 0;
    this.model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        o.material = o.material.clone();
        if (o.material.name.includes("Outfit_Top"))
          o.material.color.multiply(
            new T.Color(
              female ? 0xabb6a8 : name === "Navid" ? 0x9c715c : 0x99a48c,
            ),
          );
        if (o.material.name.includes("Hair"))
          o.material.color.multiplyScalar(female ? 0.88 : 0.57);
        if (o.material.name.includes("Outfit_Bottom"))
          o.material.color.multiplyScalar(0.56);
      }
    });
    if (!this.custom) costume(this);
    const contact = new T.Mesh(new T.PlaneGeometry(1.33, 1.02), shadow);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.035;
    this.root.add(contact);
    this.mixer = new T.AnimationMixer(this.model);
    this.clips = {};
    const native = this.custom ? authoredClips(this.model, name) : null;
    for (const n of ["Idle", "Walk", "Run", "Crouch", "Talk", "Jump"]) {
      let clip;
      if (this.custom) {
        clip = native[n];
      } else if (enemy) {
        clip =
          source.animations.find((a) => a.name === n) || source.animations[0];
      } else {
        clip = (
          assets[female ? "leila-" + n.toLowerCase() : n.toLowerCase()] ||
          assets[n.toLowerCase()]
        ).animations[0].clone();
        for (const t of clip.tracks) {
          if (t.name === "Hips.position") {
            for (let i = 0; i < t.values.length; i += 3) {
              t.values[i] = 0;
              t.values[i + 2] = 0;
              if (n === "Jump")
                t.values[i + 1] = Math.min(1.01, t.values[i + 1]);
            }
          }
        }
        clip.name = n;
      }
      this.clips[n] = this.mixer.clipAction(clip);
    }
    this.play("Idle");
    this.head = this.model.getObjectByName(
      enemy && !this.substitute ? "mixamorigHead" : "Head",
    );
    this.arm = this.model.getObjectByName(
      enemy && !this.substitute ? "mixamorigRightArm" : "RightArm",
    );
    this.faceMesh = this.model.getObjectByName("Wolf3D_Head");
    this.mixer.update(0.016);
    this.gesture = 0;
    this.clock = Math.random() * 4;
  }
  play(s) {
    if (s === this.state) return;
    const a = this.clips[s];
    const phase =
      this.state &&
      ["Walk", "Run"].includes(s) &&
      ["Walk", "Run"].includes(this.state)
        ? this.clips[this.state].time /
          this.clips[this.state].getClip().duration
        : 0;
    a.reset();
    a.time = (phase % 1) * a.getClip().duration;
    a.fadeIn(0.24).play();
    if (this.state) this.clips[this.state].fadeOut(0.2);
    this.state = s;
  }
  update(dt) {
    this.clock += dt;
    this.mixer.update(dt);
    const f = this.faceMesh;
    if (f?.morphTargetDictionary) {
      const d = f.morphTargetDictionary,
        m = f.morphTargetInfluences;
      for (const key of ["eyeBlinkLeft", "eyeBlinkRight"])
        if (d[key] !== undefined)
          m[d[key]] = Math.pow(Math.max(0, Math.cos(this.clock * 1.64)), 90);
      for (const k of ["jawOpen", "viseme_aa"])
        if (d[k] !== undefined)
          m[d[k]] = this.state === "Talk" ? audio.mouth(this.name) * 0.48 : 0;
    }
    if (this.listenUntil > this.clock && this.head) {
      this.head.rotation.x += 0.045 * Math.sin(this.clock * 3.1);
      this.head.rotation.y += 0.035 * Math.sin(this.clock * 1.6);
    }
    if (this.swing > 0) {
      this.swing = Math.max(0, this.swing - dt);
      const f = Math.sin(Math.PI * (1 - this.swing / 0.5));
      if (this.arm) {
        this.arm.rotation.x -= f * 1.18;
        this.arm.rotation.z += f * 0.64 * (this.side || 1);
      }
      if (this.head) this.head.rotation.y += f * 0.16;
    }
    if (this.recoil > 0) {
      this.recoil = Math.max(0, this.recoil - dt);
      if (this.head) this.head.rotation.x -= this.recoil * 0.53;
    }
    if (this.gesture > 0) this.gesture = Math.max(0, this.gesture - dt);
    expressivePose(this);
  }

  face(p, dt = 1) {
    const d = p.clone().sub(this.root.position);
    if (d.lengthSq() < 0.001) return;
    const a = Math.atan2(d.x, d.z),
      diff = Math.atan2(
        Math.sin(a - this.root.rotation.y),
        Math.cos(a - this.root.rotation.y),
      );
    this.root.rotation.y += diff * Math.min(1, dt * 9);
  }
}
