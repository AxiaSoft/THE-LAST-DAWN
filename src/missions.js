export const spawnPoints = [
  [52, 0.12, 3],
  [-8, 0.12, 15],
  [22, 0.14, 6.6],
  [23, 0.12, 11.5],
  [23, 0.14, 7.2],
  [],
];
const m = (at, goal, fa, verb, vfa, kind, id, npc) => ({
  at,
  goal,
  fa,
  verb,
  vfa,
  [kind]: id,
  npc,
});
export const missions = [
  [
    m(
      [52, 0, 8.1],
      "Answer the knock at the cellar door",
      "در زیرزمین را برای نوید باز کن",
      "Open the bolt",
      "کشیدن چفت",
      "event",
      "knock",
    ),
    m(
      [50.8, 0, 5.6],
      "Sit beside Nika",
      "کنار نیکا بمان",
      "Talk to Nika",
      "حرف زدن با نیکا",
      "dialog",
      "nika",
      "Nika",
    ),
    m(
      [55, 0, 7.5],
      "Check the cellar before leaving with Leila",
      "پیش از رفتن با لیلا زیرزمین را بگرد",
      "Leave the shelter",
      "خروج از پناهگاه",
      "event",
      "leave",
    ),
  ],
  [
    m(
      [-6, 0, 18],
      "Find the clinic box and ration bread",
      "صندوق دارو و جیرهٔ نان را پیدا کن",
      "Open the clinic box",
      "باز کردن صندوق",
      "event",
      "box",
    ),
    m(
      [-8, 0, 16],
      "Divide the medicine with Leila",
      "با لیلا دربارهٔ دارو تصمیم بگیر",
      "Talk to Leila",
      "گفت‌وگو با لیلا",
      "dialog",
      "supplies",
      "Leila",
    ),
    m(
      [18, 0, 4.2],
      "Tune the abandoned military receiver",
      "موج بی‌سیم نظامی را پیدا کن",
      "Tune receiver",
      "تنظیم موج",
      "event",
      "tune",
    ),
  ],
  [
    m(
      [19.1, 0, 4.12],
      "Collect the sidearm from the depot case",
      "سلاح را از جعبهٔ انبار بردار",
      "Collect",
      "برداشتن سلاح",
      "event",
      "armory",
    ),
    m(
      [7, 0, 20.7],
      "Hold the archive street against the commander’s patrols",
      "خیابان بایگانی را از گشت‌های کیارش پس بگیر",
      "Defend",
      "دفاع",
      "event",
      "defend",
    ),
    m(
      [-17.8, 0, 13.1],
      "Recover the signed platform order",
      "حکم امضاشدهٔ سکو را از بایگانی بردار",
      "Read order",
      "خواندن حکم",
      "event",
      "order",
    ),
    m(
      [-16, 0, 17],
      "Ask Navid about his stamp",
      "از نوید دربارهٔ مهرش بپرس",
      "Show the order",
      "نشان دادن حکم",
      "dialog",
      "archive",
      "Navid",
    ),
  ],
  [
    m(
      [-21, 0, 17.6],
      "Meet Kiarash at the command checkpoint",
      "با کیارش در ایست بازرسی روبه‌رو شو",
      "Face the commander",
      "رویارویی با کیارش",
      "event",
      "face",
      "Kiarash",
    ),
    m(
      [-19, 0, 19],
      "Find Sami by the platform",
      "سامی را کنار سکو پیدا کن",
      "Take his hand",
      "گرفتن دست سامی",
      "dialog",
      "station",
      "Sami",
    ),
    m(
      [23, 0, 10.4],
      "Lead Leila and the children to the waiting room",
      "لیلا و بچه‌ها را به اتاق انتظار برسان",
      "Count everyone",
      "شمردن همراهان",
      "event",
      "escort",
    ),
  ],
  [
    m(
      [22, 0, 4.5],
      "Hear Kiarash’s terms; check the evidence first",
      "پیش از پاسخ به کیارش شواهدت را بررسی کن",
      "Give your answer",
      "جواب دادن",
      "dialog",
      "decision",
      "Kiarash",
    ),
  ],
  [],
];
export const locations = {
  fall: [-21, 0, 17.6],
  deal: [2, 0, 22.8],
  sacrifice: [7, 0, 22.5],
  truth: [18, 0, 4.1],
};
export const routes = {
  fall: {
    action: [
      "Take command of the checkpoint",
      "کیارش را در ایست بازرسی شکست بده",
      "Confront",
      "رویارویی",
    ],
    end: [
      "Hang Navid’s picture beside Roya’s",
      "عکس نوید را کنار رویا بگذار",
      "Hang the photograph",
      "آویختن عکس",
    ],
    at: [52, 0, 4.5],
    spawn: [55, 0.1, 7],
    brief: [
      "Years later. A house with an extra nail on the wall.",
      "چند سال بعد. روی دیوار خانه یک میخ اضافه مانده.",
    ],
  },
  deal: {
    action: [
      "Hand the file through the border window",
      "پرونده را از دریچهٔ مرز تحویل بده",
      "Surrender the file",
      "تحویل پرونده",
    ],
    end: [
      "Pass the final checkpoint",
      "از خط مرزی بگذر",
      "Cross the line",
      "عبور از مرز",
    ],
    at: [-9, 0, 18.8],
    spawn: [0, 0.1, 18],
    brief: [
      "The others are through. Arman’s pass is the last one.",
      "چهار نفر رد شده‌اند. جواز آخر مال آرمان است.",
    ],
  },
  sacrifice: {
    action: [
      "Hold the platform release while the train leaves",
      "اهرم سکو را نگه دار تا قطار حرکت کند",
      "Hold the release",
      "نگه داشتن اهرم",
    ],
    end: [
      "Place Arman’s photograph beside Roya’s",
      "عکس آرمان را کنار رویا بگذار",
      "Lay down the photograph",
      "گذاشتن عکس",
    ],
    at: [2, 0, 22.8],
    spawn: [-5, 0.1, 18],
    brief: [
      "Years later. Sami has brought a photograph back to the platform.",
      "چند سال بعد. سامی عکسی را به همان سکو برگردانده.",
    ],
  },
  truth: {
    action: [
      "Put the evidence on the public channel",
      "اسناد را از کانال عمومی پخش کن",
      "Open the microphone",
      "باز کردن میکروفن",
    ],
    end: [
      "Join the children in the garden",
      "به بچه‌ها در باغ بپیوند",
      "Get up and join them",
      "رفتن پیش بچه‌ها",
    ],
    at: [-52, 0, 4],
    spawn: [-56, 0.1, 8],
    brief: [
      "Months later the war ended. Years later, a house with a garden.",
      "چند ماه بعد جنگ تمام شد. چند سال بعد، خانه‌ای با یک باغ.",
    ],
  },
};
export const briefings = [
  [],
  [
    "The bread has gone hard. The medicine bottle is almost empty.",
    "نان سفت شده. بطری دارو دارد تمام می‌شود.",
  ],
  [
    "Roya kept the station records. Her brother knows the way into the depot.",
    "دفتر ایستگاه دست رویا بود. برادرش راه انبار را بلد است.",
  ],
  [
    "A commander is waiting at platform seven. He has asked for Arman by name.",
    "فرمانده کنار سکوی هفت منتظر است. مشخصاً سراغ آرمان را گرفته.",
  ],
  [
    "Before the last train, there is time to retrace the four pieces of evidence.",
    "پیش از قطار آخر هنوز فرصت هست چهار یادگاری و سند را پیدا کنی.",
  ],
];
export function mission(s, k) {
  if (s.chapter === 4 && s.step === 1) {
    let [goal, fa, verb, vfa] = routes[k].action;
    return { goal, fa, verb, vfa, at: locations[k], event: "resolve" };
  }
  if (s.chapter === 5) {
    let [goal, fa, verb, vfa] = routes[k].end;
    return { goal, fa, verb, vfa, at: routes[k].at, event: "ending" };
  }
  return missions[s.chapter][s.step];
}
