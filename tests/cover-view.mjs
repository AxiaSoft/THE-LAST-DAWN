import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const gpu = !!process.env.GPU;
const b = await chromium.launch({
  args: [
    "--no-sandbox",
    ...(gpu
      ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
      : ["--disable-webgl"]),
  ],
});
try {
  const p = await b.newPage({
    viewport: { width: gpu ? 520 : 840, height: gpu ? 350 : 540 },
  });
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log("BROWSER", m.text().slice(0, 220));
  });
  p.on("pageerror", (e) => console.error("PAGE", e.message));
  await p.goto("http://localhost:5173");
  console.log("menu ready");
  await p.evaluate(() =>
    localStorage.setItem(
      "lastletter.dawnSave",
      JSON.stringify({ chapter: 2, step: 1, issued: true, neutralized: [] }),
    ),
  );
  await p.reload();
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  console.log("launching");
  await p
    .locator("#hud:not([hidden])")
    .waitFor({ timeout: 75000 })
    .catch(async (e) => {
      console.log(await p.locator("body").innerText());
      throw e;
    });
  await p.evaluate(async () => {
    window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
    g.ui.hide();
  });
  let result = await p.evaluate(() => {
    let e = g.exchange.enemies[0],
      P = g.player.root.position.clone();
    function pose(x, z, ex, ez) {
      g.player.spawn(P.clone().set(x, 0.035, z));
      g.camera.update(g.player, 0.03, true);
      e.root.position.set(ex, 0.035, ez);
      g.cam.lookAt(e.root.position.clone().add({ x: 0, y: 1.2, z: 0 }));
      g.cam.updateMatrixWorld();
      g.exchange.elapsed += 0.5;
    }
    function shoot() {
      g.exchange.shoot();
      return [e.health, g.exchange.traces.at(-1).b.toArray()];
    }
    pose(20, 7, 20, 12);
    let wall = shoot();
    e.next = -1;
    let hp = g.player.health;
    g.exchange.update(0.012);
    const safeBehindWall = hp === g.player.health;
    pose(20, 8.64, 20, 12);
    let nearWall = shoot();
    pose(23, 7, 23, 12);
    g.city.setDoor(false);
    let door = shoot();
    g.exchange.elapsed += 0.5;
    g.city.setDoor(true);
    let open = shoot();
    return {
      wall,
      nearWall,
      safeBehindWall,
      door,
      open,
      fp: g.camera.firstPerson,
      rig: g.exchange.viewRig.visible,
      playerHidden: !g.player.model.visible,
      count: g.exchange.enemies.length,
      held: g.exchange.patrolProps.every(
        (o, i) =>
          o.parent ===
          g.exchange.enemies[i].model.getObjectByName(
            g.exchange.enemies[i].substitute
              ? "RightHand"
              : "mixamorigRightHand",
          ),
      ),
    };
  });
  console.log(result);
  assert(
    result.fp &&
      result.rig &&
      result.playerHidden &&
      result.held &&
      result.count === 5,
  );
  assert(result.safeBehindWall);
  assert.equal(result.nearWall[0], 100);
  assert(result.nearWall[1][2] <= 8.751);
  assert.equal(result.wall[0], 100);
  assert.equal(result.door[0], 100);
  assert(result.wall[1][2] < 10 && result.door[1][2] < 10);
  assert.equal(result.open[0], 50);
  await p.evaluate(() => {
    g.camera.yaw = Math.PI;
    g.camera.pitch = 0.025;
    g.player.spawn(g.player.root.position.clone().set(15, 0.035, 18));
    g.camera.update(g.player, 0.016, true);
  });
  await p.waitForTimeout(350);
  await p.screenshot({
    path: `.cache/exchange-${gpu ? "gpu" : "cpu"}.png`,
    timeout: 60000,
  });
  await p.evaluate(() => {
    g.s.chapter = 0;
    g.s.step = 0;
    g.setChapter();
    g.play();
    g.cam.position.set(4.1, 10.5, -4.6);
    g.cam.lookAt(
      g.cast.people.Leila.root.position.clone().add({ x: 0, y: 1.24, z: 0 }),
    );
    g.mode = "paused";
    document.querySelector("#hud").hidden = true;
    g.renderer.render(g.scene, g.cam);
  });
  assert(
    await p.evaluate(
      () =>
        !g.camera.firstPerson &&
        g.player.model.visible &&
        !g.exchange.viewRig.visible,
    ),
  );
  await p.screenshot({
    path: `.cache/cast-${gpu ? "gpu" : "cpu"}.png`,
    timeout: 60000,
  });
  console.log(
    "PASS walls, moving door, open passage, first/third-person and attachment hierarchy",
  );
} finally {
  await b.close();
}
