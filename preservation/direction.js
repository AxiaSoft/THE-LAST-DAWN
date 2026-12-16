import { settings } from "./store.js";
import { audio } from "./audio.js";
import * as T from "three";
const q = (id, role, en, fa, title, ft, from, to, at) => ({
  id: "film-" + id,
  role,
  en,
  fa,
  title,
  ft,
  from,
  to,
  at,
});
export const reel = {
  opening: [
    q(
      "sideb-city",
      "Arman",
      "The bridge closed at six. Half our street was on one bank, half on the other. People started leaving messages at my repair shop.",
      "پل رو ساعت شش بستن. نصف کوچه‌مون این‌ور موند، نصفش اون‌ور. مردم کم‌کم اومدن مغازهٔ من واسه هم پیغام گذاشتن.",
      "Six o’clock · The river district",
      "ساعت شش · محلهٔ لب رود",
      [-14, 20, 21],
      [5, 15, 13],
      [0, 10, -5],
    ),
    q(
      "sideb-tape",
      "Farhad",
      "Leila? It's Dad. I'm at the cinema. Can you hear me? Bless you, love.",
      "لیلا؟ بابام. من سینمام. صدامو داری؟ ... عافیت باشه بابا.",
      "Incoming tape · Time unknown",
      "صدای ضبط‌شده · زمان نامعلوم",
      [-3.8, 10.43, -2.3],
      [-3.57, 10.2, -2.74],
      [-3.3, 9.94, -3.4],
    ),
    q(
      "sideb-leila",
      "Leila",
      "My dad ran the old cinema. Last night someone left his voice on Arman’s machine. I knew it was him. He always clears his throat before saying my name.",
      "بابام آپاراتچیِ سینمای قدیمی بود. دیشب یکی صداشو گذاشت رو دستگاه آرمان. خودشه. همیشه قبل اینکه اسممو بگه یه سرفهٔ ریز می‌کنه.",
      "Leila · Farhad’s daughter",
      "لیلا · دختر فرهاد",
      [4.1, 10.67, -4.4],
      [3.62, 10.61, -4.92],
      [3, 10.45, -6.5],
    ),
    q(
      "sideb-shop",
      "Arman",
      "I took the machine up to the roof. Only place I could get the yard line. Leila came up in slippers. Didn’t even notice till I pointed it out.",
      "دستگاهو بردم پشت‌بوم. فقط اونجا خط حیاطو می‌گرفت. لیلا با دمپایی اومده بود بالا. خودشم نفهمیده بود تا من گفتم.",
      "Arman · Neighbour and repairman",
      "آرمان · همسایه و تعمیرکار",
      [5.6, 10.8, 2.1],
      [4.2, 10.55, 2.75],
      [3, 10.4, 5.2],
    ),
  ],
  navid: [
    q(
      "sideb-navid",
      "Navid",
      "I run the ferry shuttle. I know which passengers need a hand getting up. Farhad never took mine. Said I'd make him look old.",
      "من مسافرا رو تا اسکله می‌برم. می‌دونم کی دست می‌خواد واسه سوار شدن. فرهاد هیچ‌وقت دستمو نمی‌گرفت. می‌گفت جلو مردم پیرم نکن.",
      "Navid · Ferry shuttle driver",
      "نوید · رانندهٔ خط اسکله",
      [-10, 2.5, 20],
      [-8.2, 1.7, 19.4],
      [-7, 1.35, 17],
    ),
  ],
  crossing: [
    q(
      "sideb-relay",
      "Navid",
      "The yard phone goes through here. No power. The crew won't cross the street with that patrol out there. The guard left his case by the desk.",
      "تلفن حیاط از اینجا رد می‌شه. برقش قطعه. تا این گشتا تو خیابونن گروه امداد رد نمی‌شه. جعبهٔ نگهبان کنار میزه.",
      "Relay room · After dark",
      "اتاق مخابرات · بعد از تاریکی",
      [24, 3.3, 7],
      [20, 2.3, 6.8],
      [18.8, 1.08, 4.6],
    ),
  ],
  children: [
    q(
      "sideb-nika",
      "Nika",
      "Mum told me to keep Sami talking. I've run out of things to ask. I've asked him what colour his socks are three times.",
      "مامان گفت نذار سامی ساکت بمونه. دیگه چی بپرسم؟ سه دفعه ازش پرسیدم جورابت چه رنگیه.",
      "Nika · Leila’s daughter, nine",
      "نیکا · دختر نه‌سالهٔ لیلا",
      [-18.4, 1.6, 19.8],
      [-19.2, 1.46, 19.2],
      [-21, 1.08, 17.6],
    ),
    q(
      "sideb-sami",
      "Leila",
      "Sami's five. See that little paper boat? He made it from the ferry ticket. Navid said he'd let him on without it.",
      "سامی پنج سالشه. اون قایق کاغذیه رو می‌بینی؟ با بلیتِ قایق تا زده. نوید بهش قول داده بی‌بلیت سوارش کنه.",
      "Sami · Nika’s brother, five",
      "سامی · برادر پنج‌سالهٔ نیکا",
      [-20, 1.6, 21.2],
      [-20.5, 1.25, 20.6],
      [-22, 0.89, 18.6],
    ),
  ],
};
export function sequence(g, shots, done) {
  let index = 0;
  const next = () => {
    audio.stopVoice();
    if (index === shots.length) {
      g.directed = false;
      for (const actor of [g.player, ...Object.values(g.cast.people)])
        if (actor.root.visible) actor.play("Idle");
      document.querySelector("#film").classList.remove("directed");
      done();
      return;
    }
    const s = shots[index++];
    for (const actor of [g.player, ...Object.values(g.cast.people)])
      if (actor.root.visible)
        actor.play(actor.name === s.role ? "Talk" : "Idle");
    const fa = settings.language === "fa";
    g.directed = true;
    g.cam.position.fromArray(s.from);
    g.camera.look.fromArray(s.at);
    g.cam.lookAt(g.camera.look);
    g.movie(
      fa ? s.fa : s.en,
      Math.max(5, (fa ? s.fa : s.en).length * 0.077 + 1),
      next,
      new T.Vector3(...s.to),
      new T.Vector3(...s.at),
    );
    g.cut.oldLook.copy(g.camera.look);
    const film = document.querySelector("#film");
    film.classList.add("directed");
    film.querySelector("small").textContent =
      `FIELD NOTES   /   ${String(index).padStart(2, "0")} — ${String(shots.length).padStart(2, "0")}`;
    film.querySelector("strong").textContent = fa ? s.ft : s.title;
    g.cut.voiceLine = s;
    audio.speak(s, () => {
      if (g.cut?.voiceLine === s && g.mode === "cinema")
        g.cut.length = Math.min(g.cut.length, g.cut.t + 0.7);
    });
    g.cut.length = settings.sound
      ? Math.max(g.cut.length, 16)
      : Math.max(3, (fa ? s.fa : s.en).length * 0.055);
    g.nextShot = next;
  };
  next();
}
