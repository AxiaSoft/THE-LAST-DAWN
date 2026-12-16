import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { Fabric } from "./district/fabric.js";
import { buildWorks } from "./district/works.js";
import { earth } from "./district/earth.js";
import { terminus } from "./district/terminus.js";
import { fixtures } from "./district/fixtures.js";
import { buildRooms } from "./district/rooms.js";
import { skyWorld } from "./sky.js";
const V = (x, y, z) => new T.Vector3(x, y, z);
export class City {
  constructor(scene, physics, software = false) {
    Object.assign(this, {
      scene,
      physics,
      software,
      boxes: [],
      shotBoxes: [],
      volumes: [],
      movables: [],
      slopes: [],
      cpuBlocks: [],
      loading: [],
      war: false,
    });
    scene.fog = new T.FogExp2(0xafaa99, 0.0074);
    this.sky = skyWorld(this);
    this.hemi = new T.HemisphereLight(0xffe5c1, 0x827d70, 1.53);
    this.sun = new T.DirectionalLight(0xffddaf, 3.15);
    this.sun.position.set(-38, 42, 30);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -41,
      right: 41,
      top: 39,
      bottom: -39,
      near: 1,
      far: 135,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.025;
    this.sun.shadow.bias = -0.00018;
    scene.add(this.hemi, this.sun, this.sun.target);
    if (!software)
      new HDRLoader().load("/assets/sunset.hdr", (t) => {
        t.mapping = T.EquirectangularReflectionMapping;
        scene.environment = t;
        scene.environmentIntensity = 0.48;
      });
    this.letter = new T.Group();
    this.letter.visible = false;
    scene.add(this.letter);
    this.fabric = new Fabric(this);
    buildWorks(this.fabric);
    buildRooms(this.fabric);
    earth(this.fabric);
    terminus(this.fabric);
    fixtures(this.fabric);
    this.fabric.finish();
    this.packets = [];
    for (let root of Object.values(this.fabric.rooms))
      for (let m of root.children) {
        if (!m.isMesh) continue;
        if (m.isInstancedMesh) m.computeBoundingBox();
        else if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const b = (m.boundingBox || m.geometry.boundingBox).clone();
        this.packets.push({
          m,
          b,
          root,
          r: b.getSize(V()).length() * 0.5,
          center: b.getCenter(V()),
        });
      }
    this.mats = this.fabric.materials;
    this.doors = {};
    this.shelterDoor = this.makeDoor("relay", 21.97, 9.28, 2.06, 2.36);
    this.entry = this.makeDoor("pump", 51.04, 9.57, 1.92, 2.22);
    this.roofDoor = null;
    this.makeWeather();
    this.setZones({ chapter: 0, step: 0 });
    this.setDoor(true);
    this.weather(true, 2);
  }
  nearBoards(p) {
    return (
      this.fabric.rooms.boards.visible &&
      Math.abs(p.y) < 1 &&
      Math.hypot(p.x + 32, p.z + 9.35) < 2.1
    );
  }
  salvage(s) {
    s.salvaged = true;
    for (let name of ["salvage", "boards"]) {
      let on = name === "salvage";
      this.fabric.rooms[name].visible = on;
      for (let v of this.volumes)
        if (v.zone === name) {
          v.enabled = on;
          v.shape.setEnabled(on);
        }
    }
    this.reindex();
  }
  addVolume(zone, b, label) {
    let dims = b.getSize(V()),
      p = b.getCenter(V()),
      shape = this.physics.box(...p.toArray(), ...dims.toArray());
    this.volumes.push({ zone, b, label, shape, enabled: true });
  }
  reindex() {
    let refs = [...this.volumes, ...this.movables]
      .filter((v) => v.enabled)
      .map((v) => v.b);
    this.boxes = refs;
    this.shotBoxes = refs;
    this.shotGrid = null;
  }
  moving(label, w, h, d) {
    let v = {
      label,
      enabled: false,
      b: new T.Box3(),
      shape: this.physics.box(0, -50, 0, w, h, d),
    };
    let dim = V(w, h, d);
    v.shape.setEnabled(false);
    const move = (x, y, z) => {
      let p = V(x, y, z);
      v.shape.setTranslation(p);
      v.b.setFromCenterAndSize(p, dim);
      this.shotGrid = null;
    };
    this.movables.push(v);
    return {
      v,
      move,
      on: (on) => {
        if (on === v.enabled) return;
        v.enabled = on;
        v.shape.setEnabled(on);
        this.reindex();
      },
    };
  }
  setZones(s) {
    this.state = s;
    const active = new Set([
      "common",
      "skyline",
      s.salvaged ? "salvage" : "boards",
      ...(s.chapter === 0 ? ["refuge"] : []),
      ...(s.chapter === 5 && s.decision === "truth" ? ["orchard"] : []),
      ...(s.chapter === 5 && s.decision === "fall" ? ["home"] : []),
      ...([1, 4].includes(s.chapter) ? ["clinic"] : []),
    ]);
    for (const [name, r] of Object.entries(this.fabric.rooms))
      r.visible = active.has(name);
    for (let v of this.volumes) {
      v.enabled = active.has(v.zone);
      v.shape.setEnabled(v.enabled);
    }
    let xy =
      s.chapter === 0 || (s.chapter === 5 && s.decision === "fall")
        ? [52, 4]
        : s.chapter === 5 && s.decision === "truth"
          ? [-52, 4]
          : [0, 12];
    this.sun.target.position.set(xy[0], 0, xy[1]);
    this.sun.position.set(xy[0] - 31, 40, xy[1] + 28);
    this.entry.visible = s.chapter === 0;
    this.doorState("pump", s.step > 0 && s.chapter === 0);
    this.reindex();
  }
  makeDoor(id, x, z, w, h) {
    let g = new T.Group(),
      mat = this.fabric.materials,
      leaf = new T.Mesh(new T.BoxGeometry(w, h, 0.107), mat.enamel);
    leaf.position.set(w / 2, h / 2, 0);
    g.add(leaf);
    for (let y of [0.36, h - 0.36]) {
      let o = new T.Mesh(new T.BoxGeometry(w - 0.09, 0.094, 0.12), mat.iron);
      o.position.set(w / 2, y, 0);
      g.add(o);
    }
    for (let s of [-1, 1]) {
      let o = new T.Mesh(new T.BoxGeometry(0.23, 0.044, 0.102), mat.brass);
      o.position.set(w - 0.19, 1.06, s * 0.092);
      g.add(o);
    }
    g.position.set(x, 0, z);
    this.scene.add(g);
    let closed = this.moving(id + " closed", w, h, 0.125),
      opened = this.moving(id + " open", 0.125, h, w);
    closed.move(x + w / 2, h / 2, z);
    opened.move(x, h / 2, z + w / 2);
    this.doors[id] = { g, x, z, w, h, closed, opened };
    return g;
  }
  doorState(id, open) {
    let d = this.doors[id];
    d.g.rotation.y = open ? -Math.PI / 2 : 0;
    d.closed.on(d.g.visible && !open);
    d.opened.on(d.g.visible && open);
    if (id === "relay") this.doorOpen = open;
  }
  setDoor(open) {
    this.doorState("relay", open);
  }
  tryDoor(p, cast) {
    let d = this.doors.relay,
      next = this.doorOpen ? d.closed.v.b : d.opened.v.b;
    const hazard = next.clone().expandByScalar(0.32);
    if (
      [
        p,
        ...Object.values(cast.people)
          .filter((a) => a.root.visible)
          .map((a) => a.root.position),
      ].some((v) => hazard.containsPoint(v.clone().add(V(0, 0.8, 0))))
    )
      return false;
    this.setDoor(!this.doorOpen);
    return true;
  }
  ramp(f, x, lowZ, highZ, h, w) {
    let run = lowZ - highZ,
      shape = new T.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(run, 0);
    shape.lineTo(run, h);
    shape.closePath();
    let geo = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-w / 2, 0, 0);
    f.piece(geo, "stone", x, 0, lowZ);
    let rect = { x, w, lowZ, highZ, h };
    this.slopes.push(rect);
    this.physics.ramp(rect);
    for (let sg of [-1, 1]) {
      f.beam(
        "enamel",
        [x + sg * w * 0.53, 0.86, lowZ],
        [x + sg * w * 0.53, h + 0.86, highZ],
        0.036,
      );
      for (let t of [0, 0.5, 1])
        f.stand(
          "iron",
          x + sg * w * 0.53,
          t * h,
          lowZ - t * run,
          0.068,
          0.86,
          0.068,
        );
    }
  }
  surfaceY(x, z, y, delta = 0.24) {
    let top = -Infinity;
    for (let v of this.volumes) {
      let b = v.b;
      if (
        v.enabled &&
        b.max.y <= y + delta &&
        x >= b.min.x - 0.005 &&
        x <= b.max.x + 0.005 &&
        z >= b.min.z - 0.005 &&
        z <= b.max.z + 0.005
      )
        top = Math.max(top, b.max.y);
    }
    for (let { x: X, w, lowZ, highZ, h } of this.slopes)
      if (Math.abs(x - X) <= w / 2 && z <= lowZ && z >= highZ) {
        let v = (h * (lowZ - z)) / (lowZ - highZ);
        if (v <= y + delta) top = Math.max(top, v);
      }
    for (const field of this.fields) {
      let h = field.height(x, z);
      if (h <= y + delta) top = Math.max(top, h);
    }
    return Number.isFinite(top) ? top : y;
  }
  groundCast(cast) {
    for (let a of Object.values(cast.people)) {
      if (!a.root.visible) continue;
      let p = a.root.position;
      p.y = this.surfaceY(p.x, p.z, p.y) + 0.006;
    }
  }
  makeWeather() {
    let pos = new Float32Array(165 * 3);
    for (let i = 0; i < 165; i++) {
      pos[i * 3] = ((i * 487) % 800) / 10 - 40;
      pos[i * 3 + 1] = ((i * 67) % 107) / 10;
      pos[i * 3 + 2] = ((i * 379) % 360) / 10;
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    this.dust = new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xe6d4b6,
        transparent: true,
        opacity: 0.36,
        size: 0.029,
        depthWrite: false,
      }),
    );
    this.scene.add(this.dust);
    this.roomLight = new T.PointLight(0xffd39b, 26, 15, 2);
    this.roomLight.userData.fixture = true;
    this.scene.add(this.roomLight);
  }
  weather(war, c = 0) {
    this.war = war;
    let night = war && c >= 2;
    this.setSky(night);
    this.sun.color.set(night ? 0xc5d5e8 : 0xffd4a0);
    this.sun.intensity = night ? 1.18 : 3.27;
    this.hemi.intensity = night ? 1.27 : 1.67;
    this.scene.fog.color.set(night ? 0x687785 : 0xc6b9a2);
    this.scene.fog.density = night ? 0.0074 : 0.0068;
    this.dust.visible = war;
    let cellar = this.state?.chapter === 0;
    this.roomLight.position.set(
      cellar ? 52 : 22,
      cellar ? 2.91 : 3.85,
      cellar ? 2.1 : 3,
    );
    this.roomLight.intensity = war ? 18 : 12;
  }
  prepare(cam) {
    const eye = cam.position,
      now = performance.now();
    if (
      this.lastEye &&
      this.lastEye.distanceToSquared(eye) < 0.09 &&
      now - this.cullAt < 220
    )
      return;
    this.lastEye ??= V();
    this.lastEye.copy(eye);
    this.cullAt = now;
    const occ = this.volumes.filter((o) => {
      let b = o.b;
      return (
        o.enabled &&
        b.max.y - b.min.y > 2 &&
        (b.max.x - b.min.x > 3 || b.max.z - b.min.z > 3) &&
        b.distanceToPoint(eye) < 16 &&
        !b.containsPoint(eye)
      );
    });
    let hidden = 0;
    for (let cell of this.packets) {
      if (!cell.root.visible) continue;
      let far = cell.center.distanceTo(eye);
      let hide = far > 65 && cell.r / far < 0.008;
      if (!hide && far > 6) {
        for (let o of occ) {
          let b = o.b;
          if (b.intersectsBox(cell.b)) continue;
          let blocked = false;
          for (let [axis, A, B] of [
            ["x", "z", "y"],
            ["z", "x", "y"],
          ]) {
            let side =
              eye[axis] < b.min[axis] ? 1 : eye[axis] > b.max[axis] ? -1 : 0;
            if (!side) continue;
            let plane = side > 0 ? b.min[axis] : b.max[axis];
            if (
              side > 0
                ? cell.b.min[axis] <= b.max[axis]
                : cell.b.max[axis] >= b.min[axis]
            )
              continue;
            blocked = true;
            for (let end of [cell.b.min[axis], cell.b.max[axis]]) {
              let t = (plane - eye[axis]) / (end - eye[axis]);
              for (let d of [A, B]) {
                let lo = eye[d] + t * (cell.b.min[d] - eye[d]),
                  hi = eye[d] + t * (cell.b.max[d] - eye[d]);
                if (lo < b.min[d] + 0.025 || hi > b.max[d] - 0.025)
                  blocked = false;
              }
            }
            if (blocked) break;
          }
          if (blocked) {
            hide = true;
            break;
          }
        }
      }
      cell.m.visible = !hide;
      if (hide) hidden++;
    }
    this.rejected = hidden;
  }
  update(t) {
    this.dust.position.y = 0.27 * Math.sin(t * 0.26);
    this.dust.rotation.y = 0.023 * Math.sin(t * 0.12);
  }
}
