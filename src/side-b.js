import { outcome } from "./dialogue.js";
// Three different playable codas (walk, interact, cast, props, final shot).
export const routes = {
  daybreak: {
    spawn: [-14, 0.09, 17],
    cast: {
      Nika: [-20, 0.04, 17.6],
      Sami: [-22, 0.04, 18.2],
      Leila: [-23, 0.04, 17.9],
      Navid: [-21.8, 0.04, 16.4],
    },
    first: [
      "Find Nika by the dye yard",
      "کنار حیاط رنگرزی نیکا را پیدا کن",
      "Nika",
    ],
    last: [
      [-22, 0.03, 16.15],
      "Bring Farhad his tea",
      "چای فرهاد را کنار کرکره ببر",
      "Set down the cup",
      "گذاشتن استکان",
    ],
    brief: [
      "Dawn. The blue shutter is up. Someone inside asks for his glasses.",
      "سپیده زده. کرکرهٔ آبی بالاست. از توی حیاط یکی سراغ عینکش را می‌گیرد.",
    ],
    shot: [
      "Farhad blows on the empty saucer. Nika pours his tea into it, the way he likes.",
      "فرهاد به نعلبکیِ خالی فوت می‌کند. نیکا چای را برایش می‌ریزد توی نعلبکی، همان‌طور که دوست دارد.",
      [-19.8, 1.85, 19.6],
      [-22, 1.05, 16.4],
    ],
  },
  "dead-air": {
    spawn: [-4, 0.08, 17],
    cast: { Leila: [5, 0.04, 21] },
    first: [
      "Find Leila outside the closed cinema",
      "لیلا را جلوی سینمای بسته پیدا کن",
      "Leila",
    ],
    last: [
      [2, 0.03, 23.5],
      "Leave the cassette at the ticket window",
      "نوار را کنار گیشهٔ خاموش بگذار",
      "Leave the cassette",
      "گذاشتن نوار",
    ],
    brief: [
      "Morning. The front lobby was empty. Leila is waiting by the ticket window.",
      "صبح شده. توی سرسرا کسی نبود. لیلا کنار گیشه منتظر است.",
    ],
    shot: [
      "The tape runs out. The reels still turn. This time Leila switches it off herself.",
      "صدا تمام می‌شود. قرقره هنوز می‌چرخد. این بار لیلا خودش دستگاه را خاموش می‌کند.",
      [4, 1.75, 20.8],
      [2, 1.04, 23.5],
    ],
  },
  "other-bank": {
    spawn: [23, 0.09, 6.2],
    cast: {},
    first: [
      "Pick up the call from the other bank",
      "گوشی را بردار؛ لیلا از آن سوی رود زنگ زده",
      null,
    ],
    last: [
      [25, 0.03, 10.5],
      "Leave your number at the ferry stop",
      "شماره‌ات را کنار ایستگاه اسکله بگذار",
      "Pin the envelope",
      "نصب پاکت",
    ],
    brief: [
      "Three weeks later. A call comes in from across the river. The return ferry still isn’t running.",
      "سه هفته گذشته. از آن سوی رود تماسی می‌رسد. هنوز قایقی برنگشته.",
    ],
    shot: [
      "Arman pins the number under the timetable. In the envelope: one biscuit, in pieces.",
      "آرمان شماره را زیر جدول حرکت می‌چسباند. توی پاکت یک بیسکویت است؛ خرد شده.",
      [23, 1.6, 12.9],
      [25, 1.2, 10.5],
    ],
  },
};
export function codaMission(k, step) {
  let r = routes[k];
  return step
    ? {
        at: r.last[0],
        goal: r.last[1],
        fa: r.last[2],
        verb: r.last[3],
        vfa: r.last[4],
        event: "ending",
        contact: [
          k === "daybreak" ? "cup" : k === "dead-air" ? "tape" : "envelope",
          k === "daybreak"
            ? [-21.92, 0.94, 16.04]
            : k === "dead-air"
              ? [2, 1.05, 24.03]
              : [25.16, 1.57, 10.55],
        ],
      }
    : {
        at: r.first[2] ? r.cast[r.first[2]] : [18, 0, 4.1],
        goal: r.first[0],
        fa: r.first[1],
        npc: r.first[2],
        verb: "Listen",
        vfa: "گوش دادن",
        dialog: "letter",
      };
}
export const briefings = [
  [],
  [
    "Navid was the last one to see Farhad. His shuttle is still at the stop.",
    "آخرین کسی که فرهاد را دیده نوید است. ماشینش هنوز کنار ایستگاه است.",
  ],
  [
    "The crew cannot enter the block. Restore the relay before the night shift leaves.",
    "امدادگرها نمی‌توانند وارد کوچه شوند. تا شیفت شب نرفته خط را وصل کن.",
  ],
  [
    "The tape carries a second voice. Find the child who remembers making it.",
    "روی نوار یک صدای دیگر هم هست. بچه‌ای را پیدا کن که روز ضبط آنجا بوده.",
  ],
  [
    "One crew, two entrances. The last ferry is boarding. Navid needs your answer.",
    "یک گروه امداد و دو ورودی. آخرین قایق هم دارد مسافر می‌گیرد. نوید منتظر جواب توست.",
  ],
];
export function lastCall(s) {
  const k = outcome(s);
  const r =
    k === "daybreak"
      ? [
          [-22, 0, 15.48],
          "Lift the blue shutter for the crew",
          "کرکرهٔ آبی را برای امدادگرها بالا بزن",
          "Lift the shutter",
          "بالا زدن کرکره",
          "shutter",
          [-22, 1.04, 14.73],
        ]
      : k === "dead-air"
        ? [
            [2, 0, 22.9],
            "Turn on the ticket-window lamp",
            "چراغ گیشه را برای امدادگرها روشن کن",
            "Light the lobby",
            "روشن کردن چراغ",
            "lamp",
            [2, 1.06, 24.02],
          ]
        : [
            [25, 0, 11.5],
            "Signal the last ferry shuttle",
            "به آخرین ماشینِ اسکله علامت بده",
            "Ring the bell",
            "زدن زنگ",
            "bell",
            [25.15, 1.35, 10.48],
          ];
  return {
    at: r[0],
    goal: r[1],
    fa: r[2],
    verb: r[3],
    vfa: r[4],
    event: "arrival",
    contact: [r[5], r[6]],
  };
}
