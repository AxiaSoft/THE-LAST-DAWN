import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  let p = await b.newPage({ viewport: { width: 500, height: 320 } }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(
    "http://localhost:5173/" + (process.env.PORTABLE ? "?mode=compat" : ""),
  );
  await p.getByRole("button", { name: "New Game" }).click();
  await p.locator("#filmskip").waitFor({ timeout: 65000 });
  await p.evaluate(async () => {
    window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
    g.directed = false;
    g.mode = "paused";
  });
  await p.waitForFunction(
    () =>
      Object.values(g.city.mats).every((m) =>
        [m.map, m.normalMap, m.roughnessMap]
          .filter(Boolean)
          .every((t) => t.image?.complete && t.image.naturalWidth > 0),
      ),
    null,
    { timeout: 30000 },
  );
  let result = await p.evaluate(() => {
    const w = g.city,
      r = {
        physics: g.physics.portable ? "portable" : "Rapier",
        parts: w.fabric.survey.length,
        hulls: w.volumes.length,
        rooms: [],
        invalid: [],
        unsupported: [],
        overlap: [],
        motion: {},
        issues: [],
      };
    const check = (cond, msg) => {
      if (!cond) r.issues.push(msg);
    };
    const xyz = (p) => p.toArray().map((n) => +n.toFixed(3));
    let all = w.fabric.survey;
    // CAD-style attachment review: every authored static part must have finite nonzero
    // extent and belong to a connected bearing assembly. Compare same-phase parts only.
    const zonesCompatible = (a, b) =>
      a === b || [a, b].includes("common") || [a, b].includes("skyline");
    let connected = Array(all.length).fill(false),
      Q = [];
    for (let [i, o] of all.entries()) {
      if (
        ![...o.b.min.toArray(), ...o.b.max.toArray()].every(Number.isFinite) ||
        o.b.isEmpty()
      )
        r.invalid.push(i);
      if (o.b.min.y <= 0.045) {
        connected[i] = true;
        Q.push(i);
      }
    }
    let ix = new Map(),
      cells = (b, fn) => {
        for (let x = Math.floor(b.min.x / 3); x <= Math.floor(b.max.x / 3); x++)
          for (
            let z = Math.floor(b.min.z / 3);
            z <= Math.floor(b.max.z / 3);
            z++
          )
            fn(`${x}:${z}`);
      };
    all.forEach((o, i) =>
      cells(o.b, (k) => {
        let a = ix.get(k) || [];
        a.push(i);
        ix.set(k, a);
      }),
    );
    for (let j = 0; j < Q.length; j++) {
      let o = all[Q[j]],
        b = o.b.clone().expandByScalar(0.066);
      cells(b, (k) => {
        for (let i of ix.get(k) || [])
          if (
            !connected[i] &&
            zonesCompatible(o.zone, all[i].zone) &&
            b.intersectsBox(all[i].b)
          ) {
            connected[i] = true;
            Q.push(i);
          }
      });
    }
    all.forEach((o, i) => {
      if (!connected[i])
        r.unsupported.push([o.zone, o.tag, xyz(o.b.min), xyz(o.b.max)]);
    });
    const phase = (c, step = 0, k = "truth") => {
      g.s.chapter = c;
      g.s.step = step;
      g.s.decision = k;
      g.s.memories = [];
      if (k === "truth" && c === 5)
        g.s.memories = ["doll", "photo", "manifest", "carbon"];
      g.setChapter();
      g.mode = "paused";
    };
    for (let [c, st, k] of [
      [0, 0, ""],
      [0, 1, ""],
      [1, 0, ""],
      [2, 0, ""],
      [2, 1, ""],
      [3, 0, ""],
      [4, 0, ""],
      ...["fall", "deal", "sacrifice", "truth"].map((k) => [5, 0, k]),
    ]) {
      phase(c, st, k);
      let list = [
        g.player,
        ...Object.values(g.cast.people),
        g.sets.dad,
        ...g.exchange.enemies.slice(1),
      ].filter((a) => a.root.visible);
      r.rooms.push([c, st, k, list.length]);
      for (let a of list) {
        let p = a.root.position;
        let hits = [...w.volumes, ...w.movables].filter(
          (v) =>
            v.enabled &&
            v.b.max.y > p.y + 0.16 &&
            v.b.min.y < p.y + 1.38 &&
            p.x > v.b.min.x - 0.18 &&
            p.x < v.b.max.x + 0.18 &&
            p.z > v.b.min.z - 0.18 &&
            p.z < v.b.max.z + 0.18,
        );
        if (hits.length)
          r.overlap.push([c, k, a.name, xyz(p), hits.map((v) => v.label)]);
        check(
          Math.abs(w.surfaceY(p.x, p.z, p.y) - p.y) < 0.16,
          `unsupported actor ${c}:${a.name}`,
        );
      }
    }
    phase(2);
    const h = g.player.phys,
      V = g.player.root.position.clone(),
      spawn = (x, y, z) => h.spawn(V.set(x, y, z)),
      run = (x, z, n) => {
        let v;
        for (let i = 0; i < n; i++) v = h.move({ x, y: -0.0095, z }, 1 / 60);
        return [v.x, v.y - 0.88, v.z].map((n) => +n.toFixed(3));
      };
    function probe(tag, x, y, z, dx, dz, n, test) {
      spawn(x, y, z);
      run(0, 0, 30);
      let pos = run(dx, dz, n);
      r.motion[tag] = pos;
      check(test(pos), "motion " + tag);
    }
    probe(
      "street",
      1,
      0.04,
      18,
      0.048,
      0,
      80,
      (p) => p[0] > 4.5 && Math.abs(p[1]) < 0.065,
    );
    w.setDoor(false);
    probe(
      "closed door",
      23,
      0.04,
      7.3,
      0,
      0.043,
      100,
      (p) => p[2] < 9.17 && p[2] > 8.6,
    );
    w.setDoor(true);
    probe("open door", 23, 0.04, 7.3, 0, 0.043, 100, (p) => p[2] > 11.2);
    probe("fixed wall", 20, 0.04, 7.13, 0, 0.042, 95, (p) => p[2] < 8.77);
    probe(
      "wireless desk",
      18,
      0.04,
      5.5,
      0,
      -0.04,
      100,
      (p) => p[2] > 3.66 && p[2] < 4.0,
    );
    probe(
      "dock stairs",
      -9.35,
      0.03,
      -2.79,
      0,
      -0.047,
      182,
      (p) => p[1] > 0.8 && p[2] < -9.1,
    );
    probe(
      "dock ramp",
      -6.9,
      0.03,
      -4.6,
      0,
      -0.043,
      152,
      (p) => p[1] > 0.8 && p[2] < -9.25,
    );
    probe(
      "down ramp",
      -6.9,
      0.86,
      -9.25,
      0,
      0.035,
      142,
      (p) => p[1] < 0.075 && p[2] > -4.6,
    );
    probe(
      "boarded parcels door",
      -32,
      0.03,
      -7,
      0,
      -0.04,
      130,
      (p) => p[2] > -9.15,
    );
    w.salvage(g.s);
    probe("parcels door", -32, 0.03, -7, 0, -0.04, 130, (p) => p[2] < -12);
    phase(3);
    probe(
      "quarry bank",
      -60,
      0.03,
      17.2,
      0.04,
      0,
      126,
      (p) => p[1] > 0.48 && p[1] < 0.95,
    );
    probe(
      "stationary carriage",
      0,
      0.04,
      24.6,
      0,
      0.04,
      125,
      (p) => p[2] < 26.8,
    );
    g.dawn.depart(1);
    probe("departed carriage", 0, 0.04, 24.6, 0, 0.04, 125, (p) => p[2] > 29);
    phase(0);
    probe("cellar door", 52, 0.03, 8.1, 0, 0.04, 90, (p) => p[2] < 9.39);
    w.doorState("pump", true);
    probe("cellar exit", 52, 0.03, 8.1, 0, 0.04, 120, (p) => p[2] > 12.18);
    phase(5, 0, "truth");
    probe(
      "garden path",
      -57,
      0.045,
      7.18,
      0.037,
      0,
      120,
      (p) => p[0] > -53 && p[1] < 0.12,
    );
    return r;
  });
  result.errors = errors;
  await writeFile(
    ".cache/survey-" + result.physics + ".json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 1).slice(0, 9500));
  assert.equal(
    result.invalid.length +
      result.issues.length +
      result.overlap.length +
      errors.length +
      result.unsupported.length,
    0,
  );
} finally {
  await b.close();
}
