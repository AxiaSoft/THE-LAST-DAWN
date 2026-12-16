import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  const p = await b.newPage({ viewport: { width: 590, height: 390 } }),
    err = [];
  p.on("pageerror", (e) => err.push(e.message));
  await p.goto("http://localhost:5173/?mode=compat");
  await p.evaluate(() =>
    localStorage.setItem(
      "lastletter.dawnSave",
      JSON.stringify({
        chapter: 4,
        step: 0,
        memories: [],
        trust: 1,
        promise: "platform",
      }),
    ),
  );
  await p.reload();
  for (let [i, k] of ["fall", "deal", "sacrifice", "truth"].entries()) {
    await p.locator("[data-menu=resume]").click();
    await p.locator("#hud:not([hidden])").waitFor();
    await p.evaluate(async () => {
      window.g = (
        await import(document.querySelector('script[src*="main.js"]').src)
      ).activeGame();
    });
    const act = () =>
      p.evaluate(() => {
        const t = g.target();
        g.player.spawn(t.clone().add({ x: 0, y: 0.02, z: 0.55 }));
        g.interact();
      });
    const cuts = async (n) => {
      for (let j = 0; j < n; j++)
        await p.locator("#filmskip").click({ timeout: 20000 });
    };
    if (k === "truth") {
      for (let id of ["doll", "photo", "manifest", "carbon"]) {
        await p.evaluate((id) => {
          g.player.spawn(g.dawn.items[id].position.clone().setY(0.05));
          g.interact();
        }, id);
        await cuts(1);
      }
      assert.equal(await p.evaluate(() => g.s.memories.length), 4);
    }
    await act();
    assert.equal(await p.locator(".choice").count(), i === 3 ? 4 : 3);
    await p.locator(".choice").nth(i).click();
    await p.locator("#panel .action").click();
    await p.locator("#panel .action").click();
    if (k === "fall") {
      for (let j = 0; j < 6; j++) {
        await p.evaluate(() => {
          g.player.spawn(
            g.cast.people.Kiarash.root.position
              .clone()
              .add({ x: 0, y: 0.03, z: 0.9 }),
          );
        });
        await p.keyboard.press("f");
        await p.waitForTimeout(680);
        if (await p.evaluate(() => g.combat.defeated)) break;
      }
      assert(await p.evaluate(() => g.combat.defeated));
    }
    await act();
    await cuts([2, 1, 3, 6][i]);
    await p
      .getByRole("button", { name: "Begin chapter" })
      .click({ timeout: 20000 });
    await act();
    await cuts([3, 2, 1, 1][i]);
    await p.locator("[data-menu=resume]").waitFor({ timeout: 20000 });
    assert.equal(await p.evaluate(() => g.s.epilogue), k);
    console.log("FINISH", k);
  }
  assert.deepEqual(err, []);
  console.log(
    "PASS four enacted endings, secret unavailable until four interactions, replay three times",
  );
} finally {
  await b.close();
}
