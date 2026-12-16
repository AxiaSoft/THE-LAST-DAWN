import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const p = await browser.newPage();
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/");
  assert(
    await p.getByRole("button", { name: "Continue", exact: true }).isDisabled(),
  );
  await p.getByRole("button", { name: "Settings", exact: true }).click();
  await p.selectOption("#language", "en");
  await p.selectOption("#quality", "Performance");
  await p.locator("#fa").uncheck();
  await p.getByRole("button", { name: "Done", exact: true }).click();
  await p.getByRole("button", { name: "New Game" }).click();
  for (let i = 0; i < 4; i++) await p.locator("#filmskip").click();
  await p.getByRole("button", { name: "Step onto the rooftop" }).click();
  await p.waitForSelector("#hud:not([hidden])");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () =>
      document.querySelector("#prompt").textContent.includes("Talk to Leila"),
    {},
    { timeout: 12000 },
  );
  await p.keyboard.up("w");
  await p.keyboard.press("e");
  assert((await p.locator(".choice").count()) === 2);
  await p.locator(".choice").last().click();
  await p.locator("#panel .action").click();
  await p.locator("#panel .action").click();
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Save & return to menu" }).click();
  await p.reload();
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  await p.waitForSelector("#hud:not([hidden])");
  assert.match(
    await p.locator("#objective").textContent(),
    /cassette from the workbench/,
  );
  let s = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("lastletter.sideBSave")),
  );
  assert.equal(s.heard, false);
  assert.equal(s.step, 1);
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Settings", exact: true }).click();
  assert.equal(await p.locator("#quality").inputValue(), "Performance");
  assert(!(await p.locator("#fa").isChecked()));
  await p.getByRole("button", { name: "Done", exact: true }).click();
  await p.getByRole("button", { name: "Save & return to menu" }).click();
  await p.getByRole("button", { name: "New Game" }).click();
  assert(await p.getByRole("button", { name: "Keep checkpoint" }).isVisible());
  await p.getByRole("button", { name: "Keep checkpoint" }).click();
  assert.equal(errors.length, 0);
  console.log(
    "PASS: real WASD + E, alternate dialogue branch, pause, saved checkpoint, reload/continue, settings persistence, overwrite confirmation.",
  );
} finally {
  await browser.close();
}
