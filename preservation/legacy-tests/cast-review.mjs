import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 900, height: 580 } });
  p.on("pageerror", (e) => console.error("ERROR", e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 180));
  });
  await p.goto("http://localhost:5173");
  await p.getByRole("button", { name: "New Game" }).click();
  await p.locator("#filmskip").waitFor({ timeout: 25000 });
  await p.locator("#filmskip").click();
  await p.locator("#filmskip").click();
  await p.waitForTimeout(850);
  await p.screenshot({ path: ".cache/leila-film.png", timeout: 50000 });
  await p.evaluate(async () => {
    window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
  });
  console.log(
    await p.evaluate(() => {
      const result = {};
      for (const n of ["Leila", "Navid", "Nika", "Sami"]) {
        const a = g.cast.people[n],
          joint = a.model.getObjectByName(a.custom ? "LeftThigh" : "LeftUpLeg");
        a.play("Walk");
        a.update(0.28);
        const q = joint.quaternion.clone();
        a.update(0.28);
        const b = q.angleTo(joint.quaternion);
        result[n] = { strideAngle: b, meshes: a.model.children.length };
        if (b < 0.02) throw Error(n + " has stationary walking rig");
      }
      return result;
    }),
  );
  console.log(
    await p.evaluate(() => ({
      vis: g.cast.people.Leila.root.visible,
      phase: g.mode,
      dt: g.realDt,
      draw: g.renderer.info.render,
    })),
  );
} finally {
  await b.close();
}
