import { chromium } from "@playwright/test";
const b = await chromium.launch({
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.type(), m.text().slice(0, 170));
  });
  await p.goto("http://localhost:5173/");
  await p.getByRole("button", { name: "New Game" }).click();
  for (let i = 0; i < 4; i++) await p.locator("#filmskip").click();
  await p
    .getByRole("button", { name: "Step onto the rooftop" })
    .click({ timeout: 60000 });
  await p.waitForSelector("#hud:not([hidden])", { timeout: 60000 });
  console.log("ready");
  await p.waitForTimeout(1200);
  console.log(
    await p.evaluate(async () => {
      const g = (
        await import(document.querySelector('script[src*="main.js"]').src)
      ).activeGame();
      return {
        sw: g.software,
        mode: g.mode,
        dt: g.realDt,
        pos: g.player.root.position.toArray(),
        scene: g.renderer.info.render,
      };
    }),
  );
  await p.screenshot({ path: "/home/user/.cache/roof.png", timeout: 60000 });
  await p.keyboard.down("w");
  await p.waitForTimeout(2500);
  await p.keyboard.up("w");
  console.log(
    "walk",
    await p.locator("#marker span").innerText(),
    await p.locator("#prompt").textContent(),
  );
} finally {
  await b.close();
}
