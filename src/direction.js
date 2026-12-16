import { settings } from "./store.js";
import { audio } from "./audio.js";
import * as T from "three";
import { line } from "./dialogue.js";
export function shots(g, keys) {
  const names = {
    Arman: "آرمان",
    Navid: "نوید",
    Nika: "نیکا",
    Sami: "سامی",
    Leila: "لیلا",
    Kiarash: "کیارش",
    Roya: "رویا · خاطره",
    Officer: "افسر نگهبان",
  };
  return keys.map((k, i) => {
    const l = line(k);
    let actor = l.role === "Arman" ? g.player : g.cast.people[l.role];
    let at = actor?.root.visible
      ? actor.root.position
          .clone()
          .add(new T.Vector3(0, actor.height * 0.88, 0))
      : g.player.root.position.clone().add(new T.Vector3(0, 1.22, 0));
    let side = i % 2 ? -0.68 : 0.69;
    if (["report", "count"].includes(k)) at.set(3, 10.57, -6.5);
    if (k === "patrol" || k === "fornow")
      at.copy(g.cast.people.Kiarash.root.position).y += 1.57;
    if (k === "war") at.set(-4, 11, 0);
    if (k === "naviddies") at.set(-18.1, 0.82, 17.2);
    if (k === "arrest") at.set(22.6, 1.45, 4.7);
    if (k === "photo") at.set(2, 1.02, 24);
    const dir = actor?.root.rotation.y || 0;
    let to = at
      .clone()
      .add(new T.Vector3(Math.sin(dir) * 2 + side, 0.19, Math.cos(dir) * 2.2));
    if (k === "war") to.set(-9, 16, 19);
    if (l.role === "Roya")
      at = g.player.root.position.clone().add(new T.Vector3(0, 1.42, 0));
    return {
      ...l,
      ft: names[l.role],
      title: l.role,
      from: to
        .clone()
        .add(new T.Vector3(0.39, 0.12, 0.65))
        .toArray(),
      to: to.toArray(),
      at: at.toArray(),
    };
  });
}
export function sequence(g, shots, done) {
  let index = 0;
  const next = () => {
    audio.stopVoice();
    if (index === shots.length) {
      g.directed = false;
      for (const actor of [g.player, ...Object.values(g.cast.people)])
        if (actor.root.visible) actor.play("Idle");
      document.querySelector("#film").classList.remove("directed");
      done();
      return;
    }
    const s = shots[index++];
    g.directionBeat?.(s);
    for (const actor of [g.player, ...Object.values(g.cast.people)])
      if (actor.root.visible)
        actor.play(actor.name === s.role ? "Talk" : "Idle");
    const fa = settings.language === "fa";
    g.directed = true;
    g.cam.position.fromArray(s.from);
    g.camera.look.fromArray(s.at);
    g.cam.lookAt(g.camera.look);
    g.movie(
      fa ? s.fa : s.en,
      Math.max(5, (fa ? s.fa : s.en).length * 0.077 + 1),
      next,
      new T.Vector3(...s.to),
      new T.Vector3(...s.at),
    );
    g.cut.oldLook.copy(g.camera.look);
    const film = document.querySelector("#film");
    film.classList.add("directed");
    film.querySelector("small").textContent =
      `FIELD NOTES   /   ${String(index).padStart(2, "0")} — ${String(shots.length).padStart(2, "0")}`;
    film.querySelector("strong").textContent = fa ? s.ft : s.title;
    g.cut.voiceLine = s;
    audio.speak(s, () => {
      if (g.cut?.voiceLine === s && g.mode === "cinema")
        g.cut.length = Math.min(g.cut.length, g.cut.t + 0.7);
    });
    g.cut.length = settings.sound
      ? Math.max(g.cut.length, 16)
      : Math.max(3, (fa ? s.fa : s.en).length * 0.055);
    g.nextShot = next;
  };
  next();
}
