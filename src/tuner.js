import { settings } from "./store.js";
import { audio } from "./audio.js";
// Actual tuning, with visual and acoustic feedback; no time limit or hearing requirement.
export function tune(g, done) {
  const fa = settings.language === "fa",
    ui = g.ui;
  g.mode = "tune";
  g.input.release();
  document.querySelector("#hud").hidden = true;
  let freq = g.s.heard ? 891 : 882,
    center = 894;
  ui.show(
    "RELAY / RX–07",
    fa ? "کانال فرماندهی" : "Command frequency",
    `<section class="dial"><small>FIELD RECEIVER · VHF</small><output id="freq"></output><div class="meter"><i></i></div><label for="band">${fa ? "پیچ تنظیم را بچرخان تا چراغ ثابت شود." : "Turn the dial until the signal lamp holds steady."}</label><input id="band" type="range" min="872" max="906" step="1" value="${freq}"><p id="tonehint" aria-live="polite"></p></section>`,
    [
      [
        fa ? "اتصال خط" : "Patch line",
        () => {
          if (Math.abs(freq - center) <= 1) {
            g.s.tuned = true;
            ui.hide();
            done();
          }
        },
        "action",
      ],
    ],
    () => g.play(),
  );
  const range = document.querySelector("#band"),
    button = ui.panel.querySelector(".actions button");
  function update() {
    freq = Number(range.value);
    const offset = Math.abs(center - freq),
      near = offset <= 1;
    ui.panel.querySelector("output").textContent =
      (freq / 10).toFixed(1) + " MHz";
    ui.panel.querySelector(".meter i").style.width =
      Math.max(4, 100 - offset * 6) + "%";
    ui.panel.querySelector("#tonehint").textContent = near
      ? fa
        ? "خط ثابت • سه ضربه، مکث، دو ضربه"
        : "Signal locked • three knocks, pause, two knocks"
      : offset < 5
        ? fa
          ? "صدا نزدیک است…"
          : "Signal nearby…"
        : fa
          ? "خش‌خشِ خط"
          : "Line noise";
    button.disabled = !near;
    if (near) {
      [0, 140, 280, 650, 790].forEach((t) =>
        setTimeout(() => {
          if (g.mode === "tune") audio.tone(510, 0.065, 0.075);
        }, t),
      );
    } else audio.burst(0.055, 380 + freq, 0.07);
  }
  range.oninput = update;
  update();
  range.focus();
}
