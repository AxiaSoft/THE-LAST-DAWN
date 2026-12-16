import { UI } from "./ui.js";
import { fresh, saved, settings } from "./store.js";
import { audio } from "./audio.js";
const ui = new UI();
let game,
  busy = false,
  resuming = false;
const params = new URLSearchParams(location.search);
const safe = params.get("mode") === "compat";
ui.bootSafe = safe;
ui.relaunch = (lite) => {
  const u = new URL(location.href);
  u.searchParams.set("launch", resuming ? "continue" : "new");
  if (lite) u.searchParams.set("mode", "compat");
  else u.searchParams.delete("mode");
  location.replace(u.href);
};
const lockLandscape = async () => {
  try {
    if (document.fullscreenElement && screen.orientation?.lock)
      await screen.orientation.lock("landscape");
  } catch {
    // Orientation locking is unavailable or denied on some mobile browsers.
  }
};
const requestFullscreen = () => {
  if (!matchMedia("(pointer: coarse)").matches || document.fullscreenElement) return;
  const root = document.documentElement;
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  try {
    const result = enter?.call(root, { navigationUI: "hide" });
    Promise.resolve(result).then(lockLandscape).catch(() => {});
  } catch {
    try {
      Promise.resolve(enter?.call(root)).then(lockLandscape).catch(() => {});
    } catch {}
  }
};
ui.onStart = async (resume) => {
  if (busy) return;
  requestFullscreen();
  busy = true;
  resuming = resume;
  let partial;
  try {
    audio.start();
    audio.musicCue("roof");
    ui.loading(5, "Opening the field archive…");
    if (!game) {
      const { Game } = await import("./game.js");
      partial = new Game(ui);
      await partial.init(safe);
      game = partial;
      ui.game = game;
    }
    game.start(resume ? saved() || fresh() : fresh(), resume);
  } catch (err) {
    console.error("Startup failed at", ui.phase, err);
    audio.musicCue("menu");
    document.body.classList.remove("playing");
    document.querySelector("#hud").hidden = true;
    document.querySelector("#film").hidden = true;
    const escape = (t) =>
      String(t).replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
    ui.show(
      "SYSTEM / STARTUP",
      settings.language === "fa" ? "بارگذاری کامل نشد" : "Loading interrupted",
      `<p dir="auto">${settings.language === "fa" ? "حالت سبک بدون WebGL، مدل‌های دانلودی یا موتور فیزیک WebAssembly اجرا می‌شود. ذخیرهٔ شما پاک نمی‌شود." : "Compatibility mode does not need WebGL, downloaded models or WebAssembly. Your checkpoint is kept."}</p><small>${escape(ui.phase || "Loading")}<br>${escape(err?.message || err)}</small>`,
      [
        ["اجرای سبک · Compatibility mode", () => ui.relaunch(true)],
        ["تلاش دوباره · Retry", () => ui.relaunch(false)],
        [
          "Back to menu",
          () => {
            const u = new URL(location.href);
            u.searchParams.delete("launch");
            location.replace(u.href);
          },
        ],
      ],
    );
  } finally {
    busy = false;
  }
};
const launch = params.get("launch");
if (launch === "new" || launch === "continue") {
  const u = new URL(location.href);
  u.searchParams.delete("launch");
  try {
    history.replaceState({}, "", u.href);
  } catch {}
  ui.onStart(launch === "continue");
}
export const activeGame = () => game;
