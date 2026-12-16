import { chromium } from "@playwright/test";
import fs from "node:fs";
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  const p = await b.newPage();
  p.on("console", (m) => {
    if (m.type() === "log") console.log(m.text());
  });
  await p.goto("http://localhost:5173");
  const d = await p.evaluate(async () =>
    (await import("/tools/bake-doubles.js")).bake(),
  );
  fs.writeFileSync("src/doubles.json", JSON.stringify(d));
} finally {
  await b.close();
}
