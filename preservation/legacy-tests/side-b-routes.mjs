import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  const p = await b.newPage({ viewport: { width: 650, height: 440 } }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/?mode=compat");
  await p.evaluate(() =>
    localStorage.setItem(
      "lastletter.sideBSave",
      JSON.stringify({
        edition: 3,
        chapter: 4,
        step: 0,
        heard: true,
        shutter: true,
      }),
    ),
  );
  await p.reload();
  const finish = [];
  for (const [n, k] of ["daybreak", "dead-air", "other-bank"].entries()) {
    await p
      .getByRole("button", {
        name: n ? "بازگشت به تصمیم آخر" : "Continue",
        exact: true,
      })
      .click();
    await p.locator("#hud:not([hidden])").waitFor();
    await p.evaluate(
      async () =>
        (window.g = !!(window.gameInstance = (
          await import(document.querySelector('script[src*="main.js"]').src)
        ).activeGame())),
    );
    const interact = async () => {
      await p.waitForFunction(() => gameInstance.mode === "play");
      await p.evaluate(() => {
        const g = gameInstance,
          t = g.target();
        g.player.spawn(t.clone().add({ x: 0, y: 0.03, z: 0.5 }));
        g.interact();
      });
    };
    const talk = async (i) => {
      await interact();
      await p.locator(".choice").nth(i).click();
      await p.locator("#panel .action").click();
      await p.locator("#panel .action").click();
    };
    await talk(n);
    await interact();
    await p.waitForFunction(
      () => gameInstance.mode === "play" && gameInstance.s.step === 2,
    );
    let clue = await p.evaluate(() => gameInstance.mission.fa);
    await interact();
    await p
      .getByRole("button", { name: "Begin chapter" })
      .click({ timeout: 22000 });
    let cast = await p.evaluate(() =>
      Object.entries(gameInstance.cast.people)
        .filter(([k, a]) => a.root.visible)
        .map(([k]) => k),
    );
    await talk(0);
    await interact();
    await p
      .getByRole("button", { name: "بازگشت به تصمیم آخر" })
      .waitFor({ timeout: 22000 });
    let end = await p.evaluate(() => gameInstance.s.epilogue);
    assert.equal(end, k);
    finish.push({ k, clue, cast });
    console.log(finish.at(-1));
  }
  assert.equal(new Set(finish.map((x) => x.clue)).size, 3);
  assert.deepEqual(errors, []);
  console.log(
    "PASS three different enacted decisions on one checkpoint, three codas, replay twice.",
  );
} finally {
  await b.close();
}
