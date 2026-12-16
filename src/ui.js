import {
  heardEndings,
  chapterNamesFa,
  chapters,
  saved,
  settings,
  persist,
} from "./store.js";
import { audio } from "./audio.js";
export const $ = (s) => document.querySelector(s);
const lines = {
  play: '<path d="m7 4 13 8-13 8z"/>',
  resume: '<path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/><path d="M12 7v5l3 2"/>',
  settings:
    '<path d="m10 3-1 3-3 .5-2 3 2 2v2l-2 2 2 3 3 .5 1 3h4l1-3 3-.5 2-3-2-2v-2l2-2-2-3-3-.5-1-3Z"/><circle cx="12" cy="12" r="3"/>',
  credits:
    '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9h8M8 13h8M8 17h4"/>',
};
export class UI {
  constructor() {
    this.overlay = $("#overlay");
    this.panel = $("#panel");
    this.onClose = null;
    this.game = null;
    const dust = $("#dust");
    for (let i = 0; i < 23; i++) {
      const d = document.createElement("i");
      d.className = "mote";
      d.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${1 + Math.random() * 1.7}px;height:2px;animation-delay:-${Math.random() * 15}s`;
      dust.appendChild(d);
    }
    const unlock = () => {
      if (!document.body.classList.contains("playing") && settings.sound)
        audio.start();
    };
    document.addEventListener("pointerdown", unlock, {
      once: true,
      capture: true,
    });
    document.addEventListener("keydown", unlock, { once: true, capture: true });
    this.apply();
    $("#sound").onclick = () => {
      settings.sound = !settings.sound;
      this.apply();
      audio.start();
    };
    $("#campaign").onclick = () => this.journal();
    $("#pausebtn").onclick = () => this.game?.pause();
    $("#prompt").onclick = () => this.game?.interact();
    window.addEventListener("keydown", (e) => this.keys(e));
    this.home();
  }
  apply() {
    persist("settings", settings);
    audio.sync();
    $("#soundText").textContent = "AUDIO " + (settings.sound ? "ON" : "OFF");
    $("#sound").classList.toggle("off", !settings.sound);
    document.body.classList.toggle("no-fa", !settings.subtitles);
    document.body.classList.toggle("lowfx", settings.quality === "Performance");
    this.game?.quality();
  }
  home() {
    const s = saved(),
      c = s?.chapter || 0;
    $("#cn").textContent = String(c + 1).padStart(2, "0");
    $("#ct").textContent = (
      settings.language === "fa" ? chapterNamesFa : chapters
    )[c];
    document
      .querySelectorAll(".bars i")
      .forEach((e, i) => e.classList.toggle("on", i <= c));
    $("#menunav").innerHTML = [
      ["play", "New Game"],
      [
        "resume",
        s?.done
          ? settings.language === "fa"
            ? "بازگشت به تصمیم آخر"
            : "Replay the last decision"
          : "Continue",
      ],
      ["settings", "Settings"],
      ["credits", "Credits"],
    ]
      .map(
        ([i, n], k) =>
          `<button class="navbtn ${k === 0 ? "primary" : ""}" ${k === 1 && !s ? 'disabled title="No active checkpoint"' : ""} data-menu="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${lines[i]}</svg>${n}${k === 0 ? '<span class="arr">→</span>' : ""}</button>`,
      )
      .join("");
    document.querySelectorAll("[data-menu]").forEach(
      (b) =>
        (b.onclick = () => {
          audio.start();
          audio.click();
          ({
            play: () => {
              if (saved() && !saved().done)
                this.show(
                  "CAMPAIGN",
                  "A new beginning",
                  "<p>Start again on the rooftop? This will replace your current checkpoint.</p>",
                  [
                    ["Start new game", () => this.onStart(false)],
                    ["Keep checkpoint", () => this.hide()],
                  ],
                  () => this.hide(),
                );
              else this.onStart(false);
            },
            resume: () => {
              if (s?.done) {
                persist("save", {
                  ...s,
                  chapter: 4,
                  step: 0,
                  done: false,
                  decision: "",
                  epilogue: null,
                  cleared: { ...s.cleared, 4: false },
                });
              }
              this.onStart(true);
            },
            settings: () => this.settings(),
            credits: () => this.credits(),
          })[b.dataset.menu]();
        }),
    );
  }
  keys(e) {
    if (!this.overlay.hidden) {
      if (e.key === "Escape" && this.onClose) {
        e.preventDefault();
        this.onClose();
        e.stopImmediatePropagation();
      }
      if (e.key === "Tab") {
        const a = [
          ...this.panel.querySelectorAll("button,select,input"),
        ].filter((x) => !x.disabled);
        if (a.length && e.shiftKey && document.activeElement === a[0]) {
          e.preventDefault();
          a[a.length - 1].focus();
        } else if (
          a.length &&
          !e.shiftKey &&
          document.activeElement === a[a.length - 1]
        ) {
          e.preventDefault();
          a[0].focus();
        }
      }
      return;
    }
    if (document.body.classList.contains("playing")) return;
    const a = [...document.querySelectorAll(".navbtn:not(:disabled)")];
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      let i = a.indexOf(document.activeElement);
      a[(i + (e.key === "ArrowDown" ? 1 : -1) + a.length) % a.length].focus();
    } else if (e.key === "Enter" && document.activeElement === document.body) {
      e.preventDefault();
      a[0].click();
    }
  }
  hide() {
    this.overlay.hidden = true;
    this.overlay.className = "";
    this.onClose = null;
    audio.stopVoice();
  }
  show(label, title, body, actions = [], close = null, kind = "") {
    this.overlay.hidden = false;
    this.overlay.className = kind;
    this.onClose = close;
    this.panel.innerHTML = `${close ? '<button class="close" aria-label="Close">×</button>' : ""}<div class="smallcaps">${label}</div><h2>${title}</h2>${body}<div class="actions"></div>`;
    if (close) this.panel.querySelector(".close").onclick = close;
    actions.forEach(([name, fn, cls], i) => {
      const b = document.createElement("button");
      b.className = cls || (i === 0 ? "action" : "secondary");
      b.innerHTML = name;
      b.onclick = () => {
        audio.click();
        fn();
      };
      this.panel.querySelector(".actions").appendChild(b);
    });
    this.panel.setAttribute("aria-label", title);
    this.panel
      .querySelector(".action,.choice,.secondary,select")
      ?.focus({ preventScroll: true });
  }
  toast(text, ms = 2400) {
    clearTimeout(this._toast);
    $("#toast").textContent = text;
    this._toast = setTimeout(() => ($("#toast").textContent = ""), ms);
  }
  settings(back = () => this.hide()) {
    this.show(
      "SYSTEM / PREFERENCES",
      "Settings",
      `<div class="setting"><label for="language">Dialogue language · زبان صدا</label><select id="language"><option value="fa" ${settings.language === "fa" ? "selected" : ""}>فارسی</option><option value="en" ${settings.language === "en" ? "selected" : ""}>English</option></select></div><div class="setting"><label for="quality">Graphics quality</label><select id="quality">${["Performance", "Balanced", "Cinematic"].map((q) => `<option ${q === settings.quality ? "selected" : ""}>${q}</option>`).join("")}</select></div><div class="setting"><label for="audiooption">Enable audio</label><input id="audiooption" type="checkbox" ${settings.sound ? "checked" : ""}></div>${[
        ["Master volume", "volume", 0, 100],
        ["Music · موسیقی", "musicVolume", 0, 100],
        ["Mouse sensitivity", "sensitivity", 10, 100],
        ["Camera distance", "distance", 2, 7],
      ]
        .map(
          ([n, k, min, max]) =>
            `<div class="setting"><label for="${k}">${n}</label><div><small id="v${k}">${settings[k]}</small> <input type="range" id="${k}" min="${min}" max="${max}" step="${k === "distance" ? 0.1 : 1}" value="${settings[k]}"></div></div>`,
        )
        .join(
          "",
        )}<div class="setting"><label for="fa">Persian subtitles <small>فارسی</small></label><input id="fa" type="checkbox" ${settings.subtitles ? "checked" : ""}></div>`,
      [["Done", back]],
      back,
    );
    $("#language").onchange = (e) => {
      settings.language = e.target.value;
      this.apply();
    };
    $("#quality").onchange = (e) => {
      settings.quality = e.target.value;
      this.apply();
    };
    $("#audiooption").onchange = (e) => {
      settings.sound = e.target.checked;
      audio.start();
      this.apply();
    };
    $("#fa").onchange = (e) => {
      settings.subtitles = e.target.checked;
      this.apply();
    };
    for (const k of ["volume", "musicVolume", "sensitivity", "distance"])
      $("#" + k).oninput = (e) => {
        settings[k] = +e.target.value;
        $("#v" + k).textContent = settings[k];
        this.apply();
      };
  }
  journal() {
    let s = saved();
    const fa = settings.language === "fa",
      seen = heardEndings();
    const archive = `<div class="archive"><small>${fa ? "سرنوشت‌های دیده‌شده" : "Outcomes witnessed"} · ${seen.length} / 4</small><p>${["fall", "deal", "sacrifice", "truth"].map((k, i) => (seen.includes(k) ? (fa ? ["سقوط فرمانده", "معامله", "آخرین فداکاری", "حقیقت آخرین طلوع"] : ["Fall", "Deal", "Sacrifice", "Truth"])[i] : "—")).join(" / ")}</p></div>`;
    this.show(
      "FIELD ARCHIVE / 06 CHAPTERS",
      fa ? "آخرین طلوع" : "The Last Dawn",
      (fa
        ? '<p dir="rtl">سال سوم جنگ. دو کودک، یک نامه و قطاری که منتظر کسی نمی‌ماند.</p>'
        : "<p>Three years into the war. Two children, one letter, and a train that will not wait.</p>") +
        archive +
        chapters
          .map(
            (n, i) =>
              `<div class="entry"><span>0${i + 1}</span>${n}<small>${s?.done || i < (s?.chapter || 0) ? "COMPLETE" : i === (s?.chapter || 0) ? "CURRENT" : "UNEXPLORED"}</small></div>`,
          )
          .join(""),
      [["Return to menu", () => this.hide()]],
      () => this.hide(),
    );
  }
  credits() {
    this.show(
      "AXIASOFT GS / PRODUCTION NOTES",
      "Credits",
      '<div class="credits-logo"><img src="/assets/axiasoft-gs-logo.png" alt="AxiaSoft GS Game Studio"></div><div class="maker" dir="rtl">ساخته شده توسط <b dir="ltr">AxiaSoft GS</b></div><p><i>The Last Dawn</i> · آخرین طلوع</p><div class="control">Game engine <small>Three.js · WebGL 2</small></div><div class="control">Physics <small>Rapier</small></div><div class="control">Character assets <small>Ready Player Me · Mixamo</small></div><div class="control">Sunset environment <small>Qwantani Sunset · Poly Haven</small></div><div class="control">Soundtrack <small>Fourteen original cues · chamber ensemble</small></div><p>Persian and English performances are pre-rendered with separate character voices. Headphones recommended.</p>',
      [["Back to menu", () => this.hide()]],
      () => this.hide(),
    );
  }
  controls(next, title = "Field guide") {
    this.show(
      "FIELD MANUAL / CONTROLS",
      title,
      `<p>Follow the gold diamond. Amber rings are optional evidence. <br>لوزی طلایی هدف اصلی است. حلقه‌های کهربایی یادگاری و سند هستند.</p>${[
        ["WASD / ↑↓←→", "Move · هر دو چیدمان فارسی و انگلیسی"],
        [this.game?.input?.touch ? "Touch drag" : "Mouse", "Look around"],
        ["Shift / Alt", "Sprint / Walk"],
        ["Space / Ctrl", "Jump / Crouch"],
        ["E", "Interact or talk"],
        ["Click / Q", "Fire in The Exchange · شلیک در فصل سوم"],
        ["Esc", "Pause / Settings"],
      ]
        .map(([k, t]) => `<div class="control"><kbd>${k}</kbd>${t}</div>`)
        .join("")}`,
      [[title === "Field guide" ? "Enter the shelter" : "Return", next]],
      null,
    );
  }
  loading(p, label) {
    this.phase = label;
    this.show(
      "CAMPAIGN / LOADING",
      "The Last Dawn",
      `<div class="loading-brand"><img src="${import.meta.env.BASE_URL}assets/axiasoft-gs-logo.png" alt="AxiaSoft GS Game Studio"></div><p class="loading-status" role="status" aria-live="polite">${label}</p><div class="loadbar" role="progressbar" aria-label="Game loading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div><p class="smallcaps loading-percent">${p}%</p>${!this.bootSafe ? '<button type="button" class="safe-start" id="safestart">اجرای سبک · Compatibility mode</button>' : ""}`,
      [],
      null,
      "preloading",
    );
    const safe = document.querySelector("#safestart");
    if (safe) safe.onclick = () => this.relaunch?.(true);
  }
  objective(s, m) {
    $("#chapnum").textContent = "CHAPTER 0" + (s.chapter + 1) + " / 06";
    $("#chaptitle").textContent = (
      settings.language === "fa" ? chapterNamesFa : chapters
    )[s.chapter];
    $("#objective").textContent = settings.language === "fa" ? m.fa : m.goal;
  }
  health(n) {
    $(".hp i").style.width = Math.max(0, n) + "%";
    if (n < 100) {
      $("#damage").style.opacity = 1;
      setTimeout(() => ($("#damage").style.opacity = 0), 350);
    }
  }
  talk(d, done) {
    const fa = settings.language === "fa",
      names = {
        Kiarash: "کیارش",
        Roya: "رویا",
        Officer: "افسر",
        Nika: "نیکا",
        Sami: "سامی",
        Arman: "آرمان",
        Leila: "لیلا",
        Navid: "نوید",
      };
    const beat = (l, actions) => {
      this.show(
        "CONVERSATION / " + l.role.toUpperCase(),
        fa ? names[l.role] : l.role,
        fa
          ? `<p class="spoken" lang="fa">${l.fa}</p>`
          : `<p>“${l.en}”</p>${settings.subtitles ? `<div class="persian" lang="fa">${l.fa}</div>` : ""}`,
        actions,
        null,
        "dialog",
      );
      this.game.perform(l.role);
      if (fa)
        this.panel.querySelectorAll(".choice").forEach((b) => (b.dir = "rtl"));
    };
    beat(
      d,
      d.choices.map((c) => [
        fa ? c.fa : c.en,
        () => {
          c.effect?.();
          let advanced = false;
          const answer = () => {
            if (advanced) return;
            advanced = true;
            beat(c.answer, [[fa ? "ادامه ←" : "Continue →", done]]);
            audio.speak(c.answer, () =>
              this.game.perform(c.answer.role, false),
            );
          };
          beat(c, [
            [fa ? "بشنو…  /  رد کردن" : "Listen…  /  Skip line", answer],
          ]);
          audio.speak(c, answer);
        },
        "choice",
      ]),
    );
    if (d.id === "dawn-offer") {
      const more = document.createElement("button");
      more.className = "secondary";
      more.textContent = fa
        ? "هنوز جواب نمی‌دم؛ برمی‌گردم دنبال شواهد."
        : "Not yet. Let me check the evidence.";
      more.onclick = () => {
        audio.stopVoice();
        this.game.play();
      };
      this.panel.querySelector(".actions").append(more);
      let note = document.createElement("small");
      note.className = "dispatch-note";
      note.textContent = fa
        ? "دفتر اعزام زمان حرکت قطار را می‌دهد؛ کاربن اهرم چانه‌زنی برای جواز عبور است."
        : "The dispatch log gives the train time. The carbon copy is leverage for a pass.";
      this.panel.querySelector(".actions").before(note);
    }
    audio.speak(d, () => this.game.perform(d.role, false));
  }
}
