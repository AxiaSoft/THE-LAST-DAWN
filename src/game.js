import { storySets } from "./sets.js";
import { routes, mission, locations, briefings } from "./missions.js";
import { dawnSets, clues } from "./dawn-sets.js";
import { line, complete } from "./dialogue.js";
import { tune } from "./tuner.js";
import { chapterCue, dialogueCue, endingCue } from "./music.js";
import { schoolBus } from "./schoolbus.js";
import { Exchange } from "./exchange.js";
import { shots, sequence } from "./direction.js";
import { schoolObjects } from "./objects.js";
import * as T from "three";
import { createPhysics } from "./physics.js";
import { loadActors } from "./animation.js";
import { City } from "./world.js";
import { Player } from "./player.js";
import { FollowCamera } from "./camera.js";
import { Cast } from "./npc.js";
import { Input } from "./input.js";
import { outcome } from "./dialogue.js";
import { Encounter } from "./combat.js";
import { audio } from "./audio.js";
import { missions, spawnPoints } from "./missions.js";
import { dialogue } from "./dialogue.js";
import {
  settings,
  chapters,
  chapterNamesFa,
  logEnding,
  persist,
} from "./store.js";
import { $ } from "./ui.js";
import { CanvasFallback } from "./fallback.js";
const vec = (a) => new T.Vector3(...a);
export class Game {
  constructor(ui) {
    this.ui = ui;
    this.time = 0;
    this.mode = "loading";
    this.last = 0;
    this.worldReady = false;
    this.lastShadow = 0;
    this.lastPaint = 0;
    this.drag = null;
  }
  async init(safe = false) {
    this.safe = safe;
    this.ui.loading(18, "Preparing the city and collision world…");
    this.physics = await createPhysics(safe);
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(53, innerWidth / innerHeight, 0.1, 350);
    try {
      if (safe) throw Error("Compatibility requested");
      this.renderer = new T.WebGLRenderer({
        antialias: false,
        powerPreference: "high-performance",
      });
      this.renderer.outputColorSpace = T.SRGBColorSpace;
      this.renderer.toneMapping = T.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      const gl = this.renderer.getContext(),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      this.software =
        ext &&
        /swiftshader|llvmpipe|software/i.test(
          gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        );
      this.renderer.shadowMap.type = T.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
    } catch {
      this.renderer = new CanvasFallback(this);
      this.lite = true;
    }
    $("#stage").append(this.renderer.domElement);
    this.ui.loading(42, "Surveying the South Works and laying the tracks…");
    await new Promise((r) => setTimeout(r, 30));
    this.city = new City(
      this.scene,
      this.physics,
      !!(this.software || this.lite),
    );
    this.portraitLight = new T.DirectionalLight(0xffe2c6, 0.72);
    this.scene.add(this.portraitLight, this.portraitLight.target);
    this.ui.loading(69, "Loading Arman, Leila, and character animations…");
    await loadActors(safe || this.lite, (n, total) =>
      this.ui.loading(
        49 + Math.round((n / total) * 36),
        `Preparing cast and motion · ${n} / ${total}`,
      ),
    );
    this.player = new Player(this.physics);
    this.scene.add(this.player.root);
    this.cast = new Cast(this.scene);
    this.camera = new FollowCamera(this.cam, this.city);
    this.combat = new Encounter(this);
    this.exchange = new Exchange(this);
    schoolObjects(this);
    // Farhad's original factory and outfit are frozen. Only transplant his actor,
    // not the superseded dye-yard geometry or its invisible collision volumes.
    this.sets = storySets({ scene: new T.Scene(), city: { block() {} } });
    this.scene.add(this.sets.dad.root);
    this.dawn = dawnSets(this);
    this.sets.group.visible = false;
    this.ui.loading(94, "Opening the district signal office…");
    if (this.software) {
      const shared=new WeakMap();this.scene.traverse((o) => {
        if (o.isPointLight && !o.userData.fixture) o.visible = false;
        if (o.isMesh && o.material?.isMeshStandardMaterial) {
          let m = o.material;
          if(shared.has(m)){o.material=shared.get(m);return}o.material = new T.MeshLambertMaterial({
            color: m.color,
            emissive: m.emissive,
            emissiveIntensity: m.emissiveIntensity,
            map: m.map,
            side: m.side,
            transparent: m.transparent,
            opacity: m.opacity,
            vertexColors: m.vertexColors,
            alphaTest: m.alphaTest,
          });shared.set(m,o.material);
        }
      });
    }
    this.quality();
    this.bind();
    this.worldReady = true;
    requestAnimationFrame((t) => this.frame(t));
  }
  quality() {
    if (!this.renderer) return;
    const q = settings.quality;
    this.renderer.setPixelRatio(
      Math.min(
        this.software ? 0.51 : devicePixelRatio,
        q === "Performance" ? 0.75 : q === "Balanced" ? 1.25 : 1.8,
      ),
    );
    this.renderer.shadowMap.enabled = q !== "Performance" && !this.lite && (!this.software || q === "Cinematic");
    if (this.software) this.city.sun.shadow.mapSize.set(768, 768);
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setSize(innerWidth, innerHeight);
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
  }
  bind() {
    const canvas = this.renderer.domElement;
    addEventListener("resize", () => this.quality());
    this.input = new Input(this, canvas);
    const skip = () => {
      if (this.mode === "cinema" && this.directed) {
        this.nextShot?.();
      }
    };
    $("#filmskip").onclick = skip;
    window.addEventListener("keydown", (e) => {
      if (
        this.directed &&
        this.mode === "cinema" &&
        ["Space", "Enter", "Escape"].includes(e.code) &&
        !e.repeat
      ) {
        e.preventDefault();
        skip();
      }
    });
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (this.mode === "play") {
          settings.distance = T.MathUtils.clamp(
            settings.distance + e.deltaY * 0.002,
            2,
            7,
          );
          persist("settings", settings);
        }
      },
      { passive: true },
    );
  }
  start(s, resume) {
    this.s = s;
    this.mode = "opening";
    document.body.classList.add("playing");
    this.ui.hide();
    this.setChapter();
    this.save();
    if (!resume && s.chapter === 0) {
      this.film(["report", "count", "war", "knock"], () => {
        this.mode = "tutorial";
        this.ui.controls(() => this.play());
      });
    } else this.play();
    if (this.safe || this.lite || this.physics.portable)
      this.ui.toast(
        settings.language === "fa"
          ? "حالت سازگاری فعال است"
          : "Compatibility mode enabled",
        2400,
      );
  }
  get mission() {
    return mission(this.s, outcome(this.s));
  }
  film(keys, done) {
    this.input.release();
    sequence(this, shots(this, keys), done);
  }
  directionBeat(s) {
    const f = document.querySelector("#film");
    f.classList.toggle("remember", s.role === "Roya");
    if (s.role === "Kiarash") audio.musicCue("commander");
    else if (s.role === "Roya") audio.musicCue("roya");
    if (s.id === "dawn-naviddies") {
      this.cast.people.Navid.model.rotation.z = -1.15;
    }
    if (s.id === "dawn-found") {
      this.cast.people.Kiarash.face(this.player.root.position);
    }
    if (s.id === "dawn-report") {
      this.cast
        .place("Officer", [1.65, 9.04, -6.2])
        .face(this.cast.people.Kiarash.root.position);
    }
    if (s.id === "dawn-patrol") {
      this.cast
        .place("Officer", [1.8, 9.04, -6.3])
        .face(this.cast.people.Kiarash.root.position);
    }
    if (s.id === "dawn-arrest") {
      this.cast
        .place("Officer", [22.9, 0.04, 4.9])
        .face(this.cast.people.Kiarash.root.position);
      this.cast.people.Kiarash.play("Crouch");
      this.cast.people.Kiarash.head.rotation.x = 0.21;
    }
  }

  save() {
    persist("save", this.s);
  }
  setChapter() {
    const s = this.s,
      k = outcome(s),
      c = s.chapter;
    this.combat.opponent = null;
    this.player.model.visible = true;
    this.s.memories ??= [];
    audio.stopEmitter();
    audio.musicCue(chapterCue(s));
    this.nextBoom = this.time + 24;
    this.sets.group.visible = false;
    this.sets.dad.root.visible = false;
    this.city.letter.visible = false;

    this.dawn.setup(s);
    this.cast.chapter(s);
    this.combat.reset();
    this.exchange.setup();
    const spawn = vec(c === 5 ? routes[k].spawn : spawnPoints[c]);
    spawn.y = this.city.surfaceY(spawn.x, spawn.z, spawn.y) + 0.009;
    this.player.spawn(spawn);
    this.player.root.rotation.y = Math.PI;
    this.city.setDoor(true);
    this.city.weather(c < 5, c === 0 ? 2 : c);
    audio.weather(c < 5);
    if (c === 4 && s.step === 1) this.stageChoice();
    if (c === 5) this.stageCoda();
    this.city.groundCast(this.cast);
    if (c === 1) {
      this.sets.dad.root.visible = true;
      this.sets.dad.root.position.set(-10.8, 0.03, 19);
      this.sets.dad.play("Idle");
    }
    this.camera.yaw = c === 0 ? Math.PI : 0;
    if (c === 5) audio.musicCue(endingCue(k));
    this.camera.pitch = 0.16;
    this.camera.update(this.player, 0.016, true);
    this.ui.health(100);
    this.ui.objective(s, this.mission);
    this.renderer.shadowMap.needsUpdate = true;
  }
  stageChoice() {
    for (let o of Object.values(this.dawn.items)) o.visible = false;
    const k = outcome(this.s);
    if (k === "deal") {
      this.dawn.file.visible = true;
      let h = this.player.model.getObjectByName("RightHand");
      h.add(this.dawn.file);
      this.dawn.file.position.set(0, -0.07, 0.04);
    }
    if (k === "fall") {
      this.cast.place("Kiarash", locations.fall);
      this.cast.place("Navid", [-19, 0.04, 17.2]);
      this.combat.opponent = this.cast.people.Kiarash;
      if (this.s.cleared?.[4]) {
        this.combat.defeated = true;
        this.cast.people.Kiarash.model.rotation.z = -1.4;
      }
    }
    if (k === "sacrifice") {
      const gathering = {
        Nika: [3.6, 0.03, 22.3],
        Sami: [4.8, 0.03, 21.5],
        Leila: [5.8, 0.03, 22.8],
        Navid: [6.8, 0.03, 21.7],
      };
      for (const [n, p] of Object.entries(gathering)) this.cast.place(n, p);
      const focus = new T.Vector3(5.15, 0, 22.1);
      for (const n of Object.keys(gathering)) this.cast.people[n].face(focus);
    }
  }
  stageCoda() {
    let k = outcome(this.s);
    const sets = {
      fall: {
        Sami: [52, 0.04, 5.3],
        Nika: [50, 0.04, 5],
        Leila: [54, 0.04, 4.58],
      },
      deal: {
        Kiarash: [3, 9.03, -6.5],
        Leila: [-10.7, 0.04, 18.2],
        Navid: [-9.1, 0.04, 19.7],
        Nika: [-11.4, 0.04, 20.1],
        Sami: [-8.4, 0.04, 17.9],
      },
      sacrifice: {
        Sami: [2, 0.04, 22.7],
        Leila: [3, 0.04, 22],
        Nika: [1, 0.04, 21.6],
      },
      truth: {
        Sami: [-52, 0.04, 4],
        Nika: [-51, 0.04, 4.5],
        Leila: [-49, 0.04, 1],
        Navid: [-48, 0.04, 1],
      },
    };
    for (const [n, p] of Object.entries(sets[k])) this.cast.place(n, p);
    if (k === "sacrifice") {
      this.player.model.visible = false;
      this.echo = true;
    } else this.echo = false;
  }
  nearbyClue() {
    let p = this.player.root.position;
    return Object.entries(this.dawn.items)
      .filter(([id, o]) => o.visible && p.distanceTo(o.position) < 1.95)
      .sort(
        (a, b) => p.distanceTo(a[1].position) - p.distanceTo(b[1].position),
      )[0]?.[0];
  }
  collect(id) {
    const d = clues[id];
    if (!d || this.s.memories.includes(id)) return;
    this.s.memories.push(id);
    this.dawn.items[id].visible = false;
    this.save();
    this.film([d.line], () => {
      this.ui.toast(
        (settings.language === "fa" ? "یادداشت شد: " : "Filed: ") +
          d.name[settings.language === "fa" ? 1 : 0] +
          " · " +
          this.s.memories.length +
          "/4",
      );
      this.play();
    });
  }
  notes(back) {
    let s = this.s,
      fa = settings.language === "fa";
    this.ui.show(
      "FIELD BOOK / " + s.memories.length + " OF 4",
      fa ? "دفتر آرمان" : "Arman’s notebook",
      Object.entries(clues)
        .map(
          ([id, d]) =>
            `<div class="entry"><span>${s.memories.includes(id) ? "✓" : "◇"}</span>${d.name[fa ? 1 : 0]}<small>${d.hint[fa ? 1 : 0]}</small></div>`,
        )
        .join("") +
        `<p>${fa ? "با نزدیک شدن به درخشش کهربایی، E را بزن. وسایل جامانده تا پیش از دادن پاسخ نهایی قابل بازیابی‌اند." : "Press E near amber glints. All missing evidence can be recovered before answering Kiarash."}</p>`,
      [[fa ? "بازگشت" : "Back", back]],
      back,
    );
  }
  fallIntro() {
    const kiarash = this.cast.people.Kiarash;
    const navid = this.cast.people.Navid;
    if (!kiarash.root.visible || !navid.root.visible) return;
    this.s.fallIntroSeen = true;
    this.save();
    this.input.release();
    const towardNavid = navid.root.position.clone().sub(kiarash.root.position).setY(0).normalize();
    kiarash.face(navid.root.position);
    navid.face(kiarash.root.position);
    kiarash.swing = 0.42;
    kiarash.side = 1;
    navid.recoil = 0.5;
    navid.root.position.addScaledVector(towardNavid, 0.22);
    navid.model.rotation.z = -0.46;
    const focus = kiarash.root.position.clone().lerp(navid.root.position, 0.5);
    focus.y = 1.05;
    const cameraEnd = focus.clone().add(new T.Vector3(3.4, 2.1, 4.4));
    audio.burst(0.18, 620, 0.28);
    const fa = settings.language === "fa";
    this.movie(
      fa
        ? "کیارش به نوید ضربه می‌زند. نوید نقش زمین می‌شود و کیارش به‌سمت آرمان برمی‌گردد."
        : "Kiarash strikes Navid. Navid falls, and Kiarash turns to attack Arman.",
      3.1,
      () => {
        navid.model.rotation.z = -1.15;
        kiarash.face(this.player.root.position);
        this.combat.recovery = 0;
        this.play();
      },
      cameraEnd,
      focus,
    );
  }
  play() {
    document.querySelector("#film").classList.remove("remember");
    this.mode = "play";
    audio.musicCue(chapterCue(this.s));
    this.ui.hide();
    this.player.keys.clear();
    this.input.capture();
    this.exchange.sync();
    $("#hud").hidden = false;
    $("#film").hidden = true;
    this.drag = null;
  }
  pause() {
    if (this.mode !== "play") return;
    this.mode = "paused";
    audio.suspendScore(true);
    this.input.release();
    this.player.keys.clear();
    this.drag = null;
    const menu = () =>
      this.ui.show(
        "CHAPTER 0" + (this.s.chapter + 1) + " / CHECKPOINT SAVED",
        "Paused",
        `<p>${chapters[this.s.chapter]}<br><small>${this.mission.goal}</small></p>`,
        [
          ["Resume game", () => this.play()],
          ["Settings", () => this.ui.settings(menu)],
          [
            settings.language === "fa"
              ? "دفتر آرمان · سرنخ‌ها"
              : "Evidence notebook",
            () => this.notes(menu),
          ],
          ["Field manual", () => this.ui.controls(menu, "Controls")],
          ["Save & return to menu", () => this.home()],
        ],
        () => this.play(),
      );
    menu();
  }
  home() {
    this.save();
    this.mode = "home";
    audio.musicCue("menu");
    this.input.release();
    this.ui.hide();
    $("#hud").hidden = true;
    $("#film").hidden = true;
    $("#toast").textContent = "";
    document.body.classList.remove("playing");
    this.ui.home();
    audio.stopEmitter();
    this.player.keys.clear();
    audio.weather(false);
  }
  perform(role, on = true) {
    const lead =
        role === "Arman"
          ? this.player
          : this.cast.people[role]?.root.visible
            ? this.cast.people[role]
            : this.partner,
      listener = role === "Arman" ? this.partner : this.player;
    for (const a of [this.player, this.partner])
      if (a) a.play(a === lead && on ? "Talk" : "Idle");
    if (!on || !lead) return;
    lead.gesture = 1;
    if (listener) {
      lead.face(listener.root.position);
      listener.face(lead.root.position);
      listener.listenUntil = listener.clock + 4;
      const dir = listener.root.position
          .clone()
          .sub(lead.root.position)
          .setY(0)
          .normalize(),
        side = new T.Vector3(dir.z, 0, -dir.x);
      this.talkFocus = lead.root.position
        .clone()
        .add(new T.Vector3(0, lead.height * 0.874, 0));
      this.talkPos = this.talkFocus
        .clone()
        .addScaledVector(dir, 2.05)
        .addScaledVector(side, 0.79)
        .add(new T.Vector3(0, 0.13, 0));
    }
  }
  target() {
    if (this.mission.event === "resolve" && this.s.decision === "fall")
      return this.cast.people.Kiarash.root.position.clone();
    if (this.mission.event === "defend")
      return (
        this.exchange.targets()[0]?.root.position.clone() ||
        vec(this.mission.at)
      );
    return this.mission.npc
      ? this.cast.people[this.mission.npc].root.position.clone()
      : vec(this.mission.at);
  }
  objectAction(kind, point, done) {
    const p = this.player;
    this.mode = "action";
    this.input.release();
    $("#hud").hidden = true;
    this.act = { kind, point: vec(point), done, t: 0, approach: 0 };
    p.play("Idle");
    p.aimPose = null;
  }
  actionFrame(dt) {
    const a = this.act,
      p = this.player,
      delta = a.point.clone().sub(p.root.position).setY(0),
      dist = delta.length();
    if (dist > 0.62 && a.approach < 2.4) {
      a.approach += dt;
      const d = delta
        .normalize()
        .multiplyScalar(Math.min(1.55 * dt, dist - 0.59));
      const old = p.root.position.clone(),
        pos = p.phys.move({ x: d.x, y: -0.06, z: d.z }, dt);
      p.root.position.set(pos.x, pos.y - 0.88, pos.z);
      p.face(a.point, dt);
      p.play(old.distanceTo(p.root.position) > 0.001 ? "Walk" : "Idle");
      p.update(dt);
      this.camera.update(p, dt);
      return;
    }
    p.play("Idle");
    p.face(a.point, dt);
    a.t += dt;
    const k = Math.min(1, a.t / 1.55);
    p.interaction = { kind: a.kind, k, point: a.point };
    p.update(dt);
    if (a.kind === "shutter") {
      this.sets.shutter.scale.y = 1 - 0.85 * k;
      this.sets.dad.root.visible = k > 0.65;
      this.sets.dad.root.position.set(-22, 0.03, 14.0);
    }
    if (a.kind === "lamp" && k > 0.55) this.sets.lamp.visible = true;
    if (k > 0.6 && !a.contact) {
      a.contact = true;
      audio.burst(0.12, 600, 0.14);
      if (a.kind === "shutter") audio.burst(0.6, 260, 0.2);
      if (this.mission.event === "resolve" && this.s.decision === "deal") {
        this.dawn.root.add(this.dawn.file);
        this.dawn.file.position.set(2, 1.123, 24.15);
        this.dawn.file.rotation.set(0, 0, 0);
      }
      if (this.mission.event === "ending" && this.s.decision === "fall")
        this.dawn.second.visible = true;
      if (this.mission.event === "ending" && this.s.decision === "sacrifice")
        this.dawn.memorial.visible = true;
      if (a.kind === "case") this.exchange.pickup.visible = false;
      if (a.kind === "register") this.city.letter.visible = false;
    }
    const right = new T.Vector3(
      Math.cos(p.root.rotation.y),
      0,
      -Math.sin(p.root.rotation.y),
    );
    const focus = p.root.position
      .clone()
      .add(new T.Vector3(0, 1.14, 0))
      .lerp(a.point, 0.33);
    const pos = p.root.position
      .clone()
      .addScaledVector(right, 1.85)
      .add(new T.Vector3(0, 1.64, 0));
    this.cam.position.lerp(pos, 1 - Math.exp(-dt * 2));
    this.cam.lookAt(focus);
    if (k >= 1) {
      p.interaction = null;
      a.done();
    }
  }
  interact(afterAction = false) {
    if (this.mode !== "play") return;
    if (!afterAction && this.city.nearBoards(this.player.root.position)) {
      this.objectAction("door", [-32, 1.18, -9.34], () => {
        this.city.salvage(this.s);
        this.save();
        audio.burst(0.28, 430, 0.13);
        this.play();
      });
      return;
    }
    const found = !afterAction && this.nearbyClue();
    if (found) {
      this.collect(found);
      return;
    }
    const p = this.player.root.position,
      t = this.target();
    if (!afterAction && p.distanceTo(t) > 2.8) {
      if (this.s.chapter > 0 && Math.hypot(p.x - 23, p.z - 9.3) < 2) {
        this.city.tryDoor(p, this.cast);
        audio.burst(0.3, 340, 0.15);
      }
      return;
    }
    const m = this.mission;
    if (m.event === "defend") return;
    if (!afterAction) {
      const contacts = {
        armory: ["case", [19.1, 1.19, 3.26]],
        knock: ["door", [52, 1.17, 9.53]],
        box: ["case", [-6, 1, 18.8]],
        tune: ["radio", [18, 1.25, 3.27]],
        order: ["register", [-17.8, 0.93, 12.78]],
      };
      if (m.event === "resolve" && this.s.decision !== "fall") {
        contacts.resolve = {
          deal: ["envelope", [2, 1.11, 24.02]],
          truth: ["radio", [18, 1.28, 3.29]],
          sacrifice: ["lever", [7, 1.48, 23]],
        }[this.s.decision];
      }
      if (
        m.event === "ending" &&
        ["fall", "sacrifice"].includes(this.s.decision)
      )
        contacts.ending =
          this.s.decision === "fall"
            ? ["envelope", [52.64, 1.52, 3.91]]
            : ["envelope", [2, 1.22, 24.04]];
      const c = m.contact || contacts[m.event || m.dialog];
      if (c) {
        this.objectAction(...c, () => {
          this.mode = "play";
          this.interact(true);
        });
        return;
      }
    }
    this.player.keys.clear();
    this.player.play("Idle");
    audio.click();
    if (m.dialog) {
      this.mode = "dialog";
      audio.musicCue(dialogueCue(m.dialog));
      this.input.release();
      $("#hud").hidden = true;
      const d = dialogue(m.dialog, this.s),
        a = m.npc ? this.cast.people[d.role] : null;
      this.partner = a;
      if (m.dialog === "reunion") {
        this.cast.people.Leila.face(this.cast.people.Nika.root.position);
        this.cast.people.Sami.face(this.cast.people.Nika.root.position);
      }
      if (a?.root.visible) {
        a.face(p);
        a.gesture = 1;
        a.play("Talk");
        this.talkFocus = a.root.position.clone().add(new T.Vector3(0, 1.35, 0));
        const dir = p.clone().sub(a.root.position).normalize();
        this.talkPos = this.talkFocus
          .clone()
          .addScaledVector(dir, 2.9)
          .add(new T.Vector3(0.7, 0.33, 0.2));
      } else {
        this.talkFocus = p.clone().add(new T.Vector3(0, 1.2, 0));
        this.talkPos = this.cam.position.clone();
      }
      this.ui.talk(d, () => {
        audio.stopVoice();
        this.ui.hide();
        this.advance();
      });
      return;
    }
    const step = () => this.advance(),
      fa = settings.language === "fa";
    switch (m.event) {
      case "knock":
        this.cast.arrive();
        this.city.doorState("pump", true);
        audio.burst(0.28, 350, 0.13);
        this.film(["uncle", "wait", "socks", "blanket"], step);
        break;
      case "leave":
      case "box":
        if (m.event === "box") {
          this.s.rations = true;
        }
        step();
        break;
      case "tune":
        tune(this, () => this.film(["order", "who", "chief", "threat"], step));
        break;
      case "armory":
        this.exchange.issue();
        break;
      case "order":
        this.s.order = true;
        this.ui.toast(
          fa ? "حکم سکو · امضای کیارش" : "Platform order · signed Kiarash",
        );
        step();
        break;
      case "face":
        this.film(["found", "grave", "game", "children"], step);
        break;
      case "escort":
        if (
          ["Leila", "Nika", "Sami"].some(
            (n) => this.cast.people[n].root.position.distanceTo(p) > 8,
          )
        ) {
          this.ui.toast(
            fa
              ? "صبر کن تا لیلا و بچه‌ها برسند."
              : "Wait for Leila and both children.",
          );
          return;
        }
        step();
        break;
      case "resolve": {
        let k = outcome(this.s);
        if (k === "fall" && !this.combat.defeated) {
          this.ui.toast(
            fa
              ? "F: مقابله با فرمانده · Ctrl: دفاع"
              : "F: confront the commander · Ctrl: guard",
          );
          return;
        }
        if (k === "truth") {
          this.film(["why", "arrest"], () => {
            this.cast.people.Kiarash.root.visible = false;
            this.cast.people.Officer.root.visible = false;
            this.city.weather(false, 5);
            audio.weather(false);
            this.player.spawn(vec([3, 0.08, 20]));
            for (const [n, p] of Object.entries({
              Navid: [2, 0.04, 19],
              Nika: [4, 0.04, 18.8],
              Sami: [3.5, 0.04, 19.3],
              Leila: [4.7, 0.04, 19],
            }))
              this.cast.place(n, p);
            this.ui.toast(
              fa
                ? "چند ماه بعد · اولین قطار آزاد"
                : "Months later · the first free train",
              2600,
            );
            this.film(["letter", "letter2", "finished", "yes"], step);
          });
        } else if (k === "fall") {
          this.film(["naviddies", "hold"], step);
        } else if (k === "deal") {
          const family = {
            Leila: [0.8, 0.04, 20.1],
            Navid: [2.2, 0.04, 21.5],
            Nika: [3.1, 0.04, 19.9],
            Sami: [0.9, 0.04, 22.1],
          };
          for (const [n, p] of Object.entries(family)) this.cast.place(n, p);
          const focus = new T.Vector3(1.8, 0, 20.8);
          for (const n of Object.keys(family)) this.cast.people[n].face(focus);
          this.film(["pass"], step);
        } else {
          this.film(["goodbye", "scream", "hero"], () => {
            for (let n of ["Leila", "Navid", "Nika", "Sami"])
              this.cast.people[n].root.visible = false;
            this.movie(
              fa
                ? "قطار راه افتاد. دست آرمان هنوز روی اهرم بود."
                : "The train moved. Arman kept his hand on the release.",
              5,
              step,
              vec([12, 2.45, 17]),
              vec([4, 1.52, 25]),
            );
            this.cut.train = true;
          });
        }
        break;
      }
      case "ending":
        this.ending();
        break;
    }
  }
  advance() {
    const s = this.s;
    s.step++;
    if (s.step >= [3, 3, 4, 3, 2, 1][s.chapter]) {
      s.chapter++;
      s.step = 0;
      this.save();
      this.chapterIntro();
      return;
    }
    if (s.chapter === 1 && s.step === 2) this.cast.follow = "Leila";
    if (s.chapter === 3 && s.step === 2) {
      this.cast.follow = "family";
      this.cast.people.Kiarash.root.visible = false;
      if (s.trust)
        this.ui.toast(
          settings.language === "fa"
            ? "نوید: قبل از رفتن، دریچهٔ بلیت رو نگاه کن."
            : "Navid: Check the ticket window before we go.",
        );
    }
    if (s.chapter === 0 && s.step === 2 && s.bond === "promise")
      this.ui.toast(
        settings.language === "fa"
          ? "نیکا زیر تخت را نشان می‌دهد."
          : "Nika points under the bunk.",
      );
    if (s.chapter === 4 && s.step === 1) this.stageChoice();
    this.save();
    this.ui.objective(s, this.mission);
    this.play();
  }
  chapterIntro() {
    this.mode = "chapter";
    this.input.release();
    $("#hud").hidden = true;
    $("#film").hidden = true;
    this.setChapter();
    let n = this.s.chapter,
      fa = settings.language === "fa",
      text = (n === 5 ? routes[outcome(this.s)].brief : briefings[n])[
        fa ? 1 : 0
      ];
    let seq = {
      2: ["base"],
      3: this.s.medicine === "sami" ? ["thanks"] : [],
      4: ["oppose", "oppose2"],
    }[n];
    this.ui.show(
      "CHAPTER 0" + (n + 1) + " / 06",
      fa ? chapterNamesFa[n] : chapters[n],
      `<p dir="auto">${text}</p><div class="smallcaps">CHECKPOINT SAVED</div>`,
      [
        [
          "Begin chapter →",
          () => {
            this.ui.hide();
            if (seq?.length) this.film(seq, () => this.play());
            else this.play();
          },
        ],
      ],
    );
  }
  movie(text, length, done, end, focus) {
    this.mode = "cinema";
    this.ui.hide();
    $("#hud").hidden = true;
    $("#film").hidden = false;
    $("#film span").textContent = text;
    $("#film").style.setProperty("--fade", 0);
    this.cut = {
      t: 0,
      length,
      done,
      from: this.cam.position.clone(),
      end,
      focus,
      oldLook: this.camera.look.clone(),
    };
    this.player.keys.clear();
  }
  ending() {
    let s = this.s,
      k = outcome(s),
      fa = settings.language === "fa";
    audio.musicCue(endingCue(k));
    let keys = {
      fall: ["fallafter", "fallanswer", "fallback"],
      deal: ["patrol", "fornow"],
      sacrifice: ["photo"],
      truth: ["come"],
    }[k];
    this.film(keys, () => {
      s.done = true;
      s.epilogue = k;
      logEnding(k);
      this.save();
      let shots = {
        fall: [
          [53.4, 1.72, 6.2],
          [52.32, 1.53, 3.9],
        ],
        deal: [
          [3.6, 10.69, -4.6],
          [3, 10.58, -6.5],
        ],
        sacrifice: [
          [3.7, 1.68, 20.5],
          [2, 1.12, 24],
        ],
        truth: [
          [-55, 2.4, 10],
          [-51, 1.24, 3],
        ],
      };
      let titles = {
        fall: ["The Fall of the Commander", "سقوط فرمانده"],
        deal: ["The Enemy’s Deal", "معامله با دشمن"],
        sacrifice: ["The Last Sacrifice", "آخرین فداکاری"],
        truth: [
          "Sometimes, to reach the dawn, you must survive the darkest night.  ·  THE LAST DAWN — TRUE ENDING",
          "گاهی برای رسیدن به طلوع، باید از تاریک‌ترین شب عبور کرد.  ·  THE LAST DAWN — TRUE ENDING",
        ],
      };
      this.movie(
        titles[k][fa ? 1 : 0],
        6.7,
        () => this.home(),
        vec(shots[k][0]),
        vec(shots[k][1]),
      );
    });
  }
  fail() {
    this.mode = "failed";
    audio.musicCue("loss");
    this.input.release();
    this.ui.show(
      "ENCOUNTER / RESTART",
      "Hold on, Arman",
      this.s.chapter === 2
        ? settings.language === "fa"
          ? "<p dir=rtl>پیشرفت این نبرد ذخیره شده است. با تلاش دوباره، گشت‌هایی که پشت سر گذاشتی برنمی‌گردند.</p>"
          : "<p>Your progress in this encounter is saved. Cleared patrols stay cleared when you retry.</p>"
        : "<p>Return to the latest checkpoint.</p>",
      [
        [
          "Retry checkpoint",
          () => {
            this.setChapter();
            this.play();
          },
        ],
        ["Main menu", () => this.home()],
      ],
    );
  }
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    this.realDt = (now - (this.last || now)) / 1000;
    const dt = Math.min(this.realDt, 0.08);
    this.last = now;
    if (!this.s || this.mode === "home" || document.hidden) return;
    this.time += dt;
    if (
      this.mode === "play" &&
      this.s.chapter === 4 &&
      this.s.decision === "fall" &&
      !this.s.fallIntroSeen &&
      !this.combat.defeated &&
      this.combat.opponent?.root.visible &&
      this.player.root.position.distanceTo(this.combat.opponent.root.position) < 8.5
    )
      this.fallIntro();
    const active = !["paused", "failed", "chapter", "ending"].includes(
      this.mode,
    );
    if (active) {
      this.city.update(this.time, dt);
      this.sets.tick(dt);
      this.dawn.tick(this.time);
      const chief = this.cast.people.Kiarash;
      if (chief.root.visible) {
        chief.faceParts ??= (() => {
          const a = [];
          chief.model.traverse((o) => {
            if (o.morphTargetInfluences) a.push(o);
          });
          return a;
        })();
        for (const m of chief.faceParts) {
          m.morphTargetInfluences[0] = Math.pow(
            Math.max(0, Math.cos(chief.clock * 1.57)),
            90,
          );
          m.morphTargetInfluences[1] =
            chief.state === "Talk"
              ? 0.65 + 0.35 * Math.sin(chief.clock * 1.7)
              : 0.28;
        }
      }
      if (
        this.s.chapter === 5 &&
        this.s.decision === "sacrifice" &&
        ["play", "action"].includes(this.mode)
      ) {
        const a = this.cast.people.Sami;
        a.interaction = this.player.interaction;
        a.root.position.copy(this.player.root.position);
        a.root.rotation.y = this.player.root.rotation.y;
        a.play(this.player.state);
        this.player.model.visible = false;
      }
      if (
        this.s.chapter === 5 &&
        this.s.decision === "truth" &&
        this.mode === "play"
      ) {
        for (let [i, n] of ["Sami", "Nika"].entries()) {
          let a = this.cast.people[n],
            t = this.time * 0.68 + i * 2.3;
          a.root.position.set(
            -52 + Math.sin(t) * 1.2,
            0.04,
            4 + Math.cos(t) * 0.77,
          );
          a.root.rotation.y = Math.atan2(
            Math.cos(t) * 1.2,
            -Math.sin(t) * 0.77,
          );
          a.play("Run");
        }
      }
      if (
        this.s.medicine === "pack" &&
        !this.s.usedMedicine &&
        this.player.health < 55 &&
        this.player.health > 0
      ) {
        this.s.usedMedicine = true;
        this.player.health = Math.min(100, this.player.health + 35);
        this.ui.health(this.player.health);
        this.save();
        this.ui.toast(
          settings.language === "fa"
            ? "داروی ذخیره استفاده شد"
            : "Reserve medicine used",
        );
      }
      if (this.mode === "action") {
        this.actionFrame(Math.min(this.realDt, 0.12));
      } else if (this.mode === "play") {
        const delta = Math.min(0.36, this.realDt),
          n = Math.max(1, Math.ceil(delta / 0.033));
        for (let i = 0; i < n; i++) {
          this.player.updateMove(delta / n, this.camera.yaw);
          this.cast.update(delta / n, this.player, this.city);
          this.city.groundCast(this.cast);
          if (this.s.chapter === 2) this.exchange.update(delta / n);
          else this.combat.update(delta / n);
          if (this.mode !== "play") break;
        }
        audio.listen(this.player.root.position, this.camera.yaw);
        if (this.city.war && this.time > this.nextBoom) {
          audio.burst(2, 330, 0.16, -0.65);
          this.nextBoom = this.time + 18 + Math.random() * 14;
        }
        if (this.player.root.position.y < -2) this.setChapter();
        this.camera.update(this.player, dt);
        if (this.s.chapter === 5 && this.s.decision === "sacrifice") {
          const a = this.cast.people.Sami;
          a.root.position.copy(this.player.root.position);
          a.root.rotation.y = this.player.root.rotation.y;
          a.play(this.player.state);
          a.update(dt);
        }
        this.marker();
      } else if (this.mode === "cinema") {
        this.player.update(Math.min(0.24, this.realDt));
        for (const a of Object.values(this.cast.people))
          if (a.root.visible) a.update(Math.min(0.24, this.realDt));
        const c = this.cut;
        c.t += Math.min(0.5, this.realDt);
        const k = Math.min(1, c.t / c.length);
        if (c.train) this.dawn.depart(k);

        this.camera.cinema(
          c.from,
          c.end,
          c.oldLook.clone().lerp(c.focus, Math.min(1, k * 2)),
          k,
        );
        if (this.s.done)
          $("#film").style.setProperty(
            "--fade",
            Math.min(1, Math.max(0, (k - 0.72) / 0.26)),
          );
        if (k >= 1) {
          $("#film").hidden = true;
          c.done();
        }
      } else if (this.mode === "dialog") {
        this.player.update(Math.min(0.24, this.realDt));
        for (const a of Object.values(this.cast.people))
          if (a.root.visible) a.update(Math.min(0.24, this.realDt));
        if (this.talkFocus) {
          this.cam.position.lerp(this.talkPos, 1 - Math.exp(-dt * 3));
          this.camera.look.lerp(this.talkFocus, 1 - Math.exp(-dt * 4));
          this.cam.lookAt(this.camera.look);
        }
      }
    }
    this.portraitLight.intensity =
      this.mode === "dialog" || this.directed ? 0.97 : 0.35;
    this.portraitLight.position
      .copy(this.cam.position)
      .add(new T.Vector3(-1, 1.65, 0.65));
    const forward = this.cam.getWorldDirection(new T.Vector3());
    this.portraitLight.target.position
      .copy(this.cam.position)
      .addScaledVector(forward, 3);
    if (now - this.lastShadow > (this.software ? 1200 : 320)) {
      this.lastShadow = now;
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (active || now - this.lastPausedRender > 500 || !this.lastPausedRender) {
      if (!this.software || now - this.lastPaint > 75) {
        this.city.prepare(this.cam);
        this.renderer.render(this.scene, this.cam);
        if(this.software)this.renderer.getContext().finish(); // Backpressure on CPU WebGL drivers; never queue unbounded frame work.
        this.lastPaint = now;
      }
      if (!active) this.lastPausedRender = now;
    }
  }
  marker() {
    const pos = this.target(),
      d = pos.distanceTo(this.player.root.position);
    pos.y += this.mission.npc ? 2.15 : 1.5;
    this.cam.updateMatrixWorld();
    const v = pos.project(this.cam);
    let x = v.x,
      y = v.y;
    if (v.z > 1) {
      x = x > 0 ? -0.92 : 0.92;
      y = 0.05;
    }
    $("#marker").style.left = T.MathUtils.clamp((x + 1) * 50, 5, 95) + "%";
    $("#marker").style.top = T.MathUtils.clamp((1 - y) * 50, 16, 84) + "%";
    $("#marker span").textContent = Math.ceil(d) + " M";
    const close = d < 2.8 && this.mission.event !== "defend";
    $("#prompt").innerHTML = close
      ? `<kbd>E</kbd>${settings.language === "fa" ? this.mission.vfa : this.mission.verb}`
      : this.s.chapter > 0 &&
          Math.hypot(
            this.player.root.position.x - 23,
            this.player.root.position.z - 9.3,
          ) < 2
        ? "<kbd>E</kbd>Use door"
        : "";
    if (this.city.nearBoards(this.player.root.position))
      $("#prompt").innerHTML =
        "<kbd>E</kbd>" +
        (settings.language === "fa"
          ? "باز کردن تخته‌های اتاق مرسولات"
          : "Remove the loose boards");
    const f = this.nearbyClue();
    if (f)
      $("#prompt").innerHTML =
        "<kbd>E</kbd>◇ " + clues[f].name[settings.language === "fa" ? 1 : 0];
  }
}
