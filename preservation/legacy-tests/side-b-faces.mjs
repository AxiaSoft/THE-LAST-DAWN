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
  const p = await b.newPage({ viewport: { width: 780, height: 495 } });
  await p.goto("http://localhost:5173");
  await p.getByRole("button", { name: "New Game" }).click();
  await p.locator("#filmskip").waitFor({ timeout: 60000 });
  await p.evaluate(async () => {
    const g = (window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame());
    g.mode = "paused";
    g.directed = false;
    document.querySelector("#film").hidden = true;
    document.querySelector("#hud").hidden = true;
    g.renderer.setPixelRatio(1);
    g.renderer.setSize(innerWidth, innerHeight);
    g.portraitLight.intensity = 1.1;
  });
  for (const n of ["Leila", "Nika", "Sami"]) {
    const mats = await p.evaluate((n) => {
      const a = g.cast.place(n, [3, 9.03, -6.5]);
      Object.entries(g.cast.people).forEach(
        ([k, b]) => (b.root.visible = k === n),
      );
      const eye = a.head.getWorldPosition(g.player.root.position.clone());
      eye.y += a.height * 0.065;
      eye.z += 0.022;
      g.cam.position.copy(eye).add({ x: 0.2, y: 0.005, z: 0.65 });
      g.cam.lookAt(eye);
      g.renderer.render(g.scene, g.cam);
      return a.model.children.flatMap(() => {
        let names = [];
        a.model.traverse((o) => {
          if (o.isMesh) names.push(o.material.name);
        });
        return names;
      });
    }, n);
    await p.screenshot({ path: ".cache/sideb-" + n + ".png", timeout: 45000 });
    console.log(n, mats.length);
  }
  await p.evaluate(() => {
    g.cam.lookAt(g.cam.position.clone().add({ x: -1, y: 1.2, z: 1 }));
    g.renderer.render(g.scene, g.cam);
  });
  await p.screenshot({ path: ".cache/sideb-sky.png" });
} finally {
  await b.close();
}
