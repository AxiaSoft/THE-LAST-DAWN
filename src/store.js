export const chapters = [
  "A City No Longer Called Home",
  "The Man Controlling the City",
  "The Empty Platform",
  "The First Encounter",
  "The Last Train",
  "After the War",
];
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem("lastletter." + k)) ?? d;
  } catch {
    return d;
  }
};
export const settings = Object.assign(
  {
    sound: true,
    language: "fa",
    musicVolume: 48,
    volume: 55,
    quality: "Balanced",
    sensitivity: 50,
    distance: 4.2,
    subtitles: true,
  },
  read("settings", {}),
);
for (const [key, min, max, fallback] of [
  ["volume", 0, 100, 55],
  ["musicVolume", 0, 100, 48],
  ["distance", 2, 7, 4.2],
  ["sensitivity", 0, 100, 50],
]) {
  const n = Number(settings[key]);
  settings[key] = Number.isFinite(n)
    ? Math.max(min, Math.min(max, n))
    : fallback;
}
if (!["fa", "en"].includes(settings.language)) settings.language = "fa";
export const fresh = () => ({
  edition: 4,
  memories: [],
  issued: false,
  neutralized: [],
  copied: false,
  told: false,
  chapter: 0,
  step: 0,
  trust: 0,
  promise: "",
  decision: "",
  done: false,
});
export function saved() {
  const s = read("dawnSave", null);
  return s && Number.isInteger(s.chapter) && s.chapter >= 0 && s.chapter < 6
    ? Object.assign(fresh(), s, {
        memories: [
          ...new Set(
            (Array.isArray(s.memories) ? s.memories : []).filter((k) =>
              ["doll", "photo", "manifest", "carbon"].includes(k),
            ),
          ),
        ],
        step:
          Number.isInteger(s.step) &&
          s.step >= 0 &&
          s.step < [3, 3, 4, 3, 2, 1][s.chapter]
            ? s.step
            : 0,
        neutralized: Array.isArray(s.neutralized)
          ? [
              ...new Set(
                s.neutralized.filter(
                  (n) => Number.isInteger(n) && n >= 0 && n < 5,
                ),
              ),
            ]
          : [],
      })
    : null;
}
export function persist(k, v) {
  try {
    localStorage.setItem(
      "lastletter." + (k === "save" ? "dawnSave" : k),
      JSON.stringify(v),
    );
  } catch {}
}

export const chapterNamesFa = [
  "شهری که دیگر خانه نبود",
  "مردی که شهر را کنترل می‌کرد",
  "سکوی خالی",
  "اولین رویارویی",
  "آخرین قطار",
  "پس از جنگ",
];
const titles = ["fall", "deal", "sacrifice", "truth"];
export function heardEndings() {
  const a = read("dawnOutcomes", []);
  return Array.isArray(a) ? titles.filter((k) => a.includes(k)) : [];
}
export function logEnding(k) {
  if (titles.includes(k))
    persist("dawnOutcomes", [...new Set([...heardEndings(), k])]);
}
