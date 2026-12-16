import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
const server = createServer(async (req, res) => {
  try {
    let f = new URL(req.url, "http://test").pathname;
    f = f === "/" ? "index.html" : f.slice(1);
    const bytes = await readFile(resolve("dist", f));
    res.writeHead(200, {
      "Content-Type":
        {
          ".js": "application/javascript",
          ".html": "text/html",
          ".css": "text/css",
          ".glb": "model/gltf-binary",
          ".ogg": "audio/ogg",
          ".mp3": "audio/mpeg",
        }[extname(f)] || "application/octet-stream",
    });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const b = await chromium.launch({ args: ["--no-sandbox", "--disable-webgl"] });
try {
  for (const u of [
    "http://localhost:5173/",
    `http://127.0.0.1:${server.address().port}/`,
  ]) {
    const p = await b.newPage();
    p.on("pageerror", (e) => console.log("page error", e.message));
    p.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("WebGL"))
        console.log("console error", m.text().slice(0, 500));
    });
    await p.goto(u);
    await p.getByRole("button", { name: "New Game" }).click();
    await p.waitForFunction(
      () =>
        !document.querySelector("#film").hidden ||
        document.querySelector("#panel").innerText.includes("Unable to start"),
      {},
      { timeout: 22000 },
    );
    console.log(
      u,
      "film",
      await p.locator("#film").isVisible(),
      "panel",
      await p.locator("#panel").textContent(),
    );
    await p.close();
  }
} finally {
  await b.close();
  server.close();
}
