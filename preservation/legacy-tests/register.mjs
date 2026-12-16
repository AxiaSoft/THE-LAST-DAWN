import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { outcome, dialogue } from "../src/dialogue.js";
import { reel } from "../src/direction.js";
import { existsSync } from "node:fs";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  const p = await b.newPage({ viewport: { width: 860, height: 540 } }),
    errs = [];
  p.on("pageerror", (e) => {
    errs.push(e.message);
    console.log("ERROR", e.message);
  });
  await p.goto(
    "http://localhost:5173/" + (process.env.PORTABLE ? "?mode=compat" : ""),
  );
  await p.getByRole("button", { name: "New Game" }).click();
  async function cut(n) {
    for (let i = 0; i < n; i++)
      await p.locator("#filmskip").click({ timeout: 15000 });
  }
  await cut(4);
  await p.getByRole("button", { name: "Step onto the rooftop" }).click();
  await p.waitForSelector("#hud:not([hidden])");
  await p.evaluate(async () => {
    window.g = (
      await import(document.querySelector('script[src*="main.js"]').src)
    ).activeGame();
  });
  async function play() {
    await p.waitForFunction(() => g.mode === "play", null, { timeout: 13000 });
  }
  async function walk(x, z, r = 1.5) {
    await play();
    const result = await p.evaluate(
      ([x, z, r]) => {
        const h = g.player;
        for (let i = 0; i < 2000; i++) {
          const a = h.root.position,
            dx = x - a.x,
            dz = z - a.z;
          if (Math.hypot(dx, dz) < r) {
            h.keys.clear();
            return true;
          }
          g.camera.yaw = Math.atan2(-dx, -dz);
          h.keys.add("w");
          h.keys.add("shift");
          h.updateMove(1 / 60, g.camera.yaw);
          g.cast.update(1 / 60, h, g.city);
          if (g.s.chapter === 2) g.exchange.update(1 / 60);
        }
        h.keys.clear();
        return [h.root.position.toArray(), g.mode];
      },
      [x, z, r],
    );
    assert.equal(
      result,
      true,
      "walk to " + [x, z] + " " + JSON.stringify(result),
    );
  }
  async function interact() {
    await play();
    await p.keyboard.press("e");
  }
  async function talk(i = 0) {
    await interact();
    await p.locator(".choice").nth(i).click();
    await p.locator("#panel .action").click();
    await p.locator("#panel .action").click();
  }
  async function next(shots = 0) {
    await p
      .getByRole("button", { name: "Begin chapter" })
      .click({ timeout: 18000 });
    if (shots) await cut(shots);
    await play();
    console.log("CHAPTER", await p.locator("#chaptitle").textContent());
  }
  await walk(3, -6.5);
  await talk();
  assert(await p.evaluate(() => g.s.heard));
  await walk(-3.3, -2.6);
  await interact();
  await play();
  await walk(-8, 4.9);
  await interact();
  await next(1);
  await walk(-7, 17);
  await talk();
  await walk(23, 17);
  await walk(23, 10.3);
  await interact();
  await next(1);
  assert(!(await p.evaluate(() => g.s.issued)));
  await walk(19.1, 4.12, 0.8);
  await interact();
  await play();
  assert(await p.evaluate(() => g.s.issued && g.s.step === 1));
  await walk(23, 6, 0.4);
  await walk(23, 11.9, 0.45);
  await walk(21, 18, 0.4);
  // Use actual camera ray/collision and input. Aim the camera at a hostile between frames.
  const fire = async (i) =>
    p.evaluate((i) => {
      const e = g.exchange.enemies[i];
      g.cam.lookAt(e.root.position.clone().add({ x: 0, y: 1.1, z: 0 }));
      g.cam.updateMatrixWorld();
      window.dispatchEvent(
        new KeyboardEvent("keydown", { code: "KeyQ", key: "q", bubbles: true }),
      );
      return [e.health, g.s.step, g.exchange.elapsed];
    }, i);
  for (const i of [0, 1, 2, 3, 4]) {
    const pos = await p.evaluate(
      (i) => g.exchange.enemies[i].root.position.toArray(),
      i,
    );
    await walk(pos[0] + 3.1, pos[2], 0.65);
    await p.waitForTimeout(450);
    for (let n = 0; n < 4; n++) {
      const [hp] = await fire(i);
      if (!hp) break;
      await p.waitForTimeout(330);
    }
  }
  assert.equal(await p.evaluate(() => g.s.neutralized.length), 5);
  console.log(
    "Picked up sidearm, fired, all five patrols cleared; third-person restored.",
  );
  assert(
    await p.evaluate(() => !g.camera.firstPerson && g.player.model.visible),
  );
  await walk(-17.8, 17, 0.8);
  await walk(-17.8, 13.1);
  await interact();
  await p.locator("#band").fill("894");
  await p.locator("#panel .action").click();
  await play();
  await walk(-17.8, 17, 0.8);
  await walk(23, 17, 0.8);
  await walk(23, 6, 0.35);
  await walk(18, 4.1);
  await talk();
  await next(2);
  await walk(23, 18, 0.4);
  await walk(-21, 17.6);
  await talk();
  await walk(23, 18, 0.6);
  await walk(23, 10.4, 0.7);
  await p.waitForTimeout(2300);
  console.log(
    "escort distances",
    await p.evaluate(() =>
      ["Leila", "Nika", "Sami"].map((n) =>
        g.cast.people[n].root.position.distanceTo(g.player.root.position),
      ),
    ),
  );
  await interact();
  await next();
  await walk(22, 4.5);
  await talk();
  await walk(18, 4.1);
  await interact();
  await play();
  await walk(23, 6, 0.35);
  await walk(23, 17, 0.6);
  await walk(-22, 15.55);
  await interact();
  await next();
  await walk(-20, 17.6);
  await talk();
  await walk(-22, 16.15);
  await interact();
  await p.getByRole("button", { name: "New Game" }).waitFor({ timeout: 13000 });
  assert.equal(await p.evaluate(() => g.s.epilogue), "daybreak");
  assert.equal(errs.length, 0);
  console.log("End-to-end campaign / reunion / silent return to menu passed.");
  for (const s of [
    { copied: true, told: true, decision: "yard" },
    { heard: false, shutter: true, decision: "front" },
    { copied: true, told: false, decision: "yard" },
    { decision: "cross" },
  ]) {
    for (const id of [
      "rooftop",
      "avenue",
      "radio",
      "reunion",
      "decision",
      "letter",
    ]) {
      const d = dialogue(id, s);
      for (const l of [
        d,
        ...d.choices,
        ...d.choices.map((c) => c.answer),
        ...Object.values(reel).flat(),
      ])
        for (const lng of ["en", "fa"])
          assert(existsSync("public/audio/" + lng + "/" + l.id + ".mp3"));
    }
    console.log("Branch verified:", outcome(s));
  }
} finally {
  await b.close();
}
