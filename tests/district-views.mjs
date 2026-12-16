import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const b = await chromium.launch({
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  let p = await b.newPage({ viewport: { width: 820, height: 470 } });
  if (process.env.PBR)
    await p.addInitScript(() => {
      const base = WebGL2RenderingContext.prototype.getParameter;
      WebGL2RenderingContext.prototype.getParameter = function (n) {
        if (n === 37446) return "Automated PBR path check";
        return base.call(this, n);
      };
    });
  await p.goto("http://localhost:5173");
  await p.getByRole("button", { name: "New Game" }).click();
  await p.locator("#filmskip").waitFor({ timeout: 100000 });
  await p.evaluate(async () => {
    window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
    g.mode = "paused";
    g.renderer.setPixelRatio(1);
    g.renderer.setSize(820, 470);
    g.directed = false;
  });
  for (let [id, c, k, eye, look] of [
    ["refuge", 0, "", [54.5, 1.67, 8.3], [49.5, 1.2, 2.1]],
    ["district", 1, "", [10.4, 2.21, 18.7], [-27, 3.1, 13.4]],
    ["night", 3, "", [-22, 1.88, 18], [6, 2.3, 28]],
    ["depot", 2, "", [25, 1.65, 8], [18.2, 1.05, 3]],
    ["garden", 5, "truth", [-58, 1.8, 9], [-49, 1.5, 0]],
    ["home", 5, "fall", [55, 1.65, 8], [51.6, 1.45, 3.9]],
    ["signal", 0, "", [4.3, 10.6, -3.2], [2.7, 10.54, -8.1]],
  ]) {
    let data = await p.evaluate(
      ([c, k, eye, look]) => {
        g.s.chapter = c;
        g.s.step = 0;
        g.s.decision = k;
        if (k === "truth")
          g.s.memories = ["doll", "photo", "manifest", "carbon"];
        g.setChapter();
        g.mode = "paused";
        g.cam.position.fromArray(eye);
        g.cam.lookAt(...look);
        g.cam.updateMatrixWorld();
        g.city.prepare(g.cam);
        g.renderer.render(g.scene, g.cam);
        return [
          g.renderer.domElement.toDataURL("image/jpeg", 0.93),
          g.renderer.info.render.calls,
          g.renderer.info.render.triangles,
        ];
      },
      [c, k, eye, look],
    );
    await fs.writeFile(
      ".cache/works-" + id + ".jpg",
      Buffer.from(data[0].split(",")[1], "base64"),
    );
    console.log(id, data.slice(1));
  }
} finally {
  await b.close();
}
