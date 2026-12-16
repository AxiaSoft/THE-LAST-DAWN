import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  let p = await b.newPage({ viewport: { width: 450, height: 290 } });
  await p.goto("http://localhost:5173/?mode=compat");
  await p.getByRole("button", { name: "New Game" }).click();
  await p.locator("#filmskip").waitFor({ timeout: 60000 });
  let out = await p.evaluate(async () => {
    let g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
    g.mode = "paused";
    g.directed = false;
    const w = g.city,
      D = 0.5,
      W = 281,
      H = 125,
      X = -70,
      Z = -25;
    let rows = [];
    function reach(s, k) {
      const closed = new Uint8Array(W * H);
      for (let b of w.boxes) {
        if (b.max.y <= 0.22 || b.min.y > 1.69) continue;
        for (
          let i = Math.max(0, Math.ceil((b.min.x - 0.3 - X) / D));
          i <= Math.min(W - 1, Math.floor((b.max.x + 0.3 - X) / D));
          i++
        )
          for (
            let j = Math.max(0, Math.ceil((b.min.z - 0.3 - Z) / D));
            j <= Math.min(H - 1, Math.floor((b.max.z + 0.3 - Z) / D));
            j++
          )
            closed[j * W + i] = 1;
      }
      let p = g.player.root.position,
        seed = Math.round((p.z - Z) / D) * W + Math.round((p.x - X) / D),
        seen = new Uint8Array(W * H),
        Q = [seed];
      seen[seed] = 1;
      for (let a = 0; a < Q.length; a++)
        for (let n of [Q[a] - 1, Q[a] + 1, Q[a] - W, Q[a] + W]) {
          if (
            n >= 0 &&
            n < W * H &&
            !closed[n] &&
            !seen[n] &&
            Math.abs((Q[a] % W) - (n % W)) <= 1
          ) {
            seen[n] = 1;
            Q.push(n);
          }
        }
      function dist(x, z) {
        let m = Infinity;
        for (let i of Q)
          m = Math.min(
            m,
            Math.hypot(X + (i % W) * D - x, Z + Math.floor(i / W) * D - z),
          );
        return +m.toFixed(2);
      }
      let dst = g.target(),
        Ds = [dist(dst.x, dst.z)],
        labels = [g.mission.goal];
      for (let [id, o] of Object.entries(g.dawn.items)) {
        if (o.visible) {
          Ds.push(dist(o.position.x, o.position.z));
          labels.push(id);
        }
      }
      rows.push({
        chapter: s.chapter + 1,
        step: s.step + 1,
        route: k,
        distances: Ds,
        targets: labels,
        reachable: Ds.every((d, i) => d < (i ? 1.85 : 2.58)),
      });
    }
    for (let c = 0; c <= 5; c++) {
      for (let k of c >= 4 ? ["fall", "deal", "sacrifice", "truth"] : [""])
        for (let t = 0; t < [3, 3, 4, 3, 2, 1][c]; t++) {
          Object.assign(g.s, {
            chapter: c,
            step: t,
            decision: k,
            issued: c === 2 && t > 0,
            memories:
              k === "truth" ? ["photo", "carbon", "manifest", "doll"] : [],
          });
          g.setChapter();
          reach(g.s, k);
        }
    }
    return rows;
  });
  await writeFile(".cache/district-nav.json", JSON.stringify(out, null, 2));
  console.log(
    "grid 0.5 m / 0.30 m capsule clearance:",
    out.length,
    "phase/objective states; failures:",
    out.filter((o) => !o.reachable),
  );
  assert(out.every((o) => o.reachable));
} finally {
  await b.close();
}
