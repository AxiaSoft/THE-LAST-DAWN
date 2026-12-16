import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  const p = await b.newPage();
  await p.goto("http://localhost:5173");
  await p.evaluate(() =>
    localStorage.setItem(
      "lastletter.sideBSave",
      JSON.stringify({
        edition: 2,
        chapter: 2,
        step: 1,
        issued: true,
        neutralized: [0],
        copied: true,
        told: false,
        done: false,
      }),
    ),
  );
  await p.reload();
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  await p.waitForSelector("#hud:not([hidden])");
  await p.evaluate(async () => {
    window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
  });
  assert(
    await p.evaluate(
      () =>
        g.exchange.targets().length === 2 &&
        g.exchange.kit.visible === false &&
        g.exchange.handProp.visible,
    ),
  );
  await p.evaluate(() => {
    g.player.health = 0;
    g.fail();
  });
  await p.getByRole("button", { name: "Retry checkpoint" }).click();
  assert(
    await p.evaluate(
      () => g.exchange.targets().length === 2 && g.player.health === 100,
    ),
  );
  console.log(
    "Mid-battle Continue and Retry preserved pickup and cleared opponent.",
  );
  for (const choice of [
    { copied: false, told: true, decision: "front", k: "dead-air" },
    { copied: true, told: false, decision: "yard", k: "daybreak" },
    { copied: true, told: true, decision: "cross", k: "other-bank" },
  ]) {
    await p.evaluate((s) => {
      Object.assign(g.s, s, { chapter: 5, step: 1, done: false });
      g.setChapter();
      g.play();
      g.ending();
    }, choice);
    await p
      .getByRole("button", { name: "New Game" })
      .waitFor({ timeout: 12000 });
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("lastletter.sideBSave")).epilogue,
      ),
      choice.k,
    );
    console.log("Automatic menu ending:", choice.k);
  }
} finally {
  await b.close();
}
