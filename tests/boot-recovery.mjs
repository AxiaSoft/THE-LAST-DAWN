import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  for (const mode of ["blocked-native-and-models", "manual-compat"]) {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*.glb", (r) => r.abort("failed"));
    await p.route("**/*rapier*", (r) => r.abort("failed"));
    await p.goto(
      "http://localhost:5173/" +
        (mode === "manual-compat" ? "?mode=compat" : ""),
    );
    await p.getByRole("button", { name: "Credits", exact: true }).click();
    assert(await p.getByText("ساخته شده توسط AxiaSoft GS").isVisible());
    const menu = await p.evaluate(async () => {
      const { audio } = await import(
        performance
          .getEntriesByType("resource")
          .find((x) => x.name.includes("/src/audio.js")).name
      );
      return { cue: audio.cue, mp3: audio.scores?.get("menu")?.el?.src };
    });
    assert.equal(menu.cue, "menu");
    assert(menu.mp3.endsWith("sealed-envelope.mp3"));
    await p.getByRole("button", { name: "Back to menu" }).click();
    await p.getByRole("button", { name: "New Game" }).click();
    for (let i = 0; i < 4; i++)
      await p.locator("#filmskip").click({ timeout: 25000 });
    await p.getByRole("button", { name: "Enter the shelter" }).click();
    await p.evaluate(async () => {
      window.g = (
        await import(document.querySelector('script[src*="main.js"]').src)
      ).activeGame();
      window.music = (
        await import(
          performance
            .getEntriesByType("resource")
            .find((x) => x.name.includes("/src/audio.js")).name
        )
      ).audio;
    });
    assert(
      await p.evaluate(
        () => g.physics.portable && g.player.substitute && g.worldReady,
      ),
    );
    const z = await p.evaluate(() => g.player.root.position.z);
    await p.keyboard.down("w");
    await p.waitForTimeout(650);
    await p.keyboard.up("w");
    assert(await p.evaluate((z) => Math.abs(g.player.root.position.z - z) > 0.45, z));
    assert.equal(await p.evaluate(() => music.cue), "roof");
    await p.keyboard.press("Escape");
    await p.getByRole("button", { name: "Save & return to menu" }).click();
    assert.equal(await p.evaluate(() => music.cue), "menu");
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      mode,
      "-> credits, prologue, tutorial, movement, menu/game cues and save",
    );
    await p.close();
  }
} finally {
  await b.close();
}
