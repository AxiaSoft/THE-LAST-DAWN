const line = (id, role, en, fa) => ({ id, role, en, fa });
function scene(id, role, en, fa, rows) {
  return {
    ...line("sideb-" + id, role, en, fa),
    choices: rows.map(([en, fa, re, rf, effect], i) => ({
      ...line(`sideb-${id}-${i}`, "Arman", en, fa),
      answer: line(`sideb-${id}-${i}-r`, role, re, rf),
      effect,
    })),
  };
}
export const outcome = (s) =>
  s.decision === "yard"
    ? "daybreak"
    : s.decision === "front"
      ? "dead-air"
      : "other-bank";
export function dialogue(id, s) {
  switch (id) {
    case "rooftop":
      return scene(
        id,
        "Leila",
        "That's my father's voice. Play the end again. No, not the bit where he says my name. After it.",
        "صدای بابامه. تهشو یه بار دیگه بذار. نه، اونجا که اسممو می‌گه نه. بعدش.",
        [
          [
            "There's a clink. Like a spoon in a glass.",
            "یه تقی میاد. انگار قاشق خورد به استکان.",
            "Listen. Three taps, then two. He used to do that on the radiator when we lived upstairs. Meant the tea was ready.",
            "گوش کن. سه تا، بعد دوتا. خونهٔ قبلی به شوفاژ همین‌جوری می‌زد. یعنی چایی حاضره.",
            () => (s.heard = true),
          ],
          [
            "Let me hear what he says. I can't make out the address.",
            "بذار ببینم چی می‌گه. آدرسو نمی‌فهمم.",
            "He says the cinema. He always calls the whole block the cinema. Even the flat where I was born.",
            "می‌گه سینما. بابام به کل این کوچه می‌گه سینما. حتی به اون خونه‌ای که من توش به دنیا اومدم.",
            () => (s.heard = false),
          ],
        ],
      );
    case "avenue":
      return scene(
        id,
        "Navid",
        "I saw Farhad go back in. Asked him what he'd forgotten. He held up one finger. One minute, he meant. I didn't wait.",
        "خودم دیدم فرهاد برگشت تو. گفتم چی جا گذاشتی؟ یه انگشتشو برد بالا. یعنی یه دقیقه. منم نَموندم.",
        [
          [
            "Which door did he use? Think about where you were standing.",
            "از کدوم در رفت؟ خودت کجا وایساده بودی؟",
            "I was picking glass out of my seat. Only saw his hand in the mirror. Don't put me down as a witness.",
            "داشتم خرده‌شیشه‌ها رو از رو صندلیم برمی‌داشتم. تو آینه فقط دستشو دیدم. از قول من نگو از کدوم در رفت.",
            () => (s.memory = "mirror"),
          ],
          [
            "You had the kids with you. You couldn't just leave the engine running.",
            "بچه‌ها تو ماشینت بودن، نوید. که نمی‌شد ولشون کنی.",
            "Sami kept his hand on the lock the whole way. Like I might make him get out again.",
            "سامی تا برسیم دستش رو قفل در بود. خیال کرده بود بازم می‌خوام پیاده‌ش کنم.",
            () => (s.memory = "lock"),
          ],
        ],
      );
    case "radio":
      return scene(
        id,
        "Leila",
        "I found the children in the tailor's. Nika says the voice on that tape isn't from tonight.",
        "بچه‌ها رو پیدا کردم. تو خیاطی‌ان. نیکا می‌گه اون صدایی که رو نواره مال امشب نیست.",
        [
          [
            "Can she tell us when it was?",
            "می‌دونه مال کِیه؟",
            "Ask her when you get here. Every time I pick up the handset she stops talking.",
            "خودت که اومدی ازش بپرس. تا گوشی رو برمی‌دارم دیگه حرف نمی‌زنه.",
          ],
          [
            "Don't play it for Sami yet.",
            "فعلاً برای سامی نذارش.",
            "Too late. He heard his grandad say hello and went and washed his hands for dinner.",
            "شنید دیگه. بابابزرگش گفت سلام، اینم پاشد رفت دستاشو واسه شام شست.",
          ],
        ],
      );
    case "reunion":
      return scene(
        id,
        "Nika",
        "That's me coughing on the tape. I was sitting on his knee. I haven't even seen him today.",
        "اونی که رو نوار سرفه می‌کنه منم. رو پاش نشسته بودم. من امروز اصلاً ندیدمش.",
        [
          [
            "Then put the tape away. Where does he go when the front door sticks?",
            "پس نوارو بذاریم کنار. درِ جلو که گیر می‌کنه از کجا می‌ره تو؟",
            "The dye yard. Behind the blue shutter. You have to lift it a little. He lets me do the lifting.",
            "حیاط رنگرزی. پشتِ کرکرهٔ آبی. باید یه ذره بدیش بالا. بالا دادنش همیشه با منه.",
            () => (s.shutter = true),
          ],
          [
            "Sit with Sami. I'll ask the relay room if they can hear him now.",
            "تو پیش سامی بمون. من از مرکز می‌پرسم ببینم الان صداشو دارن یا نه.",
            "Here. His latch key. He gets cross if you turn it twice. Says once is enough.",
            "بیا. این کلیدشه. دوبار نچرخونیا. دعوات می‌کنه. می‌گه یه بار بسه.",
            () => (s.shutter = false),
          ],
        ],
      );
    case "decision": {
      let d = scene(
        "dispatch" + (s.shutter ? "blue" : "tap") + (s.heard ? "heard" : ""),
        "Navid",
        s.shutter
          ? "The crew's outside. Front of the cinema or the dye yard? They're asking me which entrance. I told them to ask you."
          : "Crew's at the front entrance. The yard line's knocking again. They won't split up in the dark. Which way do I send them?",
        s.shutter
          ? "گروه رسید. می‌پرسن جلوی سینما یا حیاط رنگرزی؟ گفتم از من نپرسین، گوشی رو بدم به آرمان."
          : "گروه جلوی سینماست. از خط حیاط هم بازم تق‌تق میاد. تو تاریکی دو دسته نمی‌شن. بگم کجا برن؟",
        [
          [
            s.shutter
              ? "Send them to the blue shutter. Nika knows the latch."
              : s.heard
                ? "Three taps, then two. That's him. Try the yard."
                : "Try the yard line. The voice at the front was recorded.",
            s.shutter
              ? "بفرستشون پشت کرکرهٔ آبی. نیکا چفتشو بلده."
              : s.heard
                ? "سه تا، بعد دوتا. خودشه. بگو برن حیاط."
                : "بگو برن حیاط. صدای جلوی سینما که ضبط‌شده بود.",
            "Yard it is. Give me your torch. Mine's been dead for an hour.",
            "باشه، حیاط. چراغتو بده من. مال من یه ساعته باتری نداره.",
            () => (s.decision = "yard"),
          ],
          [
            "Front entrance. Start where he said his name on the tape.",
            "جلوی سینما. اول همون‌جا رو بگردن که خودش رو نوار گفته.",
            "All right. I'll keep the front doors apart. Tell them the way in is clear.",
            "باشه. من دوتا لنگهٔ درو نگه می‌دارم. بهشون بگو جلو بازه.",
            () => (s.decision = "front"),
          ],
          [
            "Forget the search tonight. Get Leila and the children across the river.",
            "امشب دیگه نگردیم. لیلا و بچه‌ها رو برسون اون‌ور رودخونه.",
            "Then come say goodbye yourself. I'm not telling her why there's an empty seat.",
            "پس خودت بیا خداحافظی کن. من به لیلا نمی‌گم چرا یه صندلی خالی مونده.",
            () => (s.decision = "cross"),
          ],
        ],
      );
      return d;
    }
    case "letter": {
      switch (outcome(s)) {
        case "daybreak":
          return scene(
            "dawn",
            "Nika",
            "He keeps asking for his glasses. They're on his head. Should I tell him?",
            "هی می‌گه عینکم کو. رو سرشه. بهش بگم؟",
            [
              [
                "Give him a minute. I think he likes you looking after him.",
                "یه کم صبر کن. فکر کنم خوشش اومده تو هواشو داری.",
                "Can I have your cup? He won't drink the tea unless I blow on it.",
                "لیوانتو می‌دی؟ چاییشو تا فوت نکنم نمی‌خوره.",
              ],
            ],
          );
        case "dead-air":
          return scene(
            "silence",
            "Leila",
            "They searched the front till morning. By the time they lifted the blue shutter his hands were cold. Can you get his voice off this thing?",
            "تا صبح جلوی سینما رو گشتن. کرکرهٔ آبی رو که دادن بالا، دستاش سرد بود. می‌تونی صداشو از این دربیاری؟",
            [
              [
                "Onto another tape? Yes. I won't cut the cough out.",
                "بریزم رو یه نوار دیگه؟ آره. اون سرفه‌شم دست نمی‌زنم.",
                "That's Nika coughing. Dad's the one who says bless you. Very quietly. Listen.",
                "سرفه مال نیکاست. بابام اونیه که یواش می‌گه عافیت باشه. گوش کن.",
              ],
            ],
          );
        default:
          return scene(
            "river",
            "Leila",
            "I wrote from the other bank. Sami wouldn't let me seal the envelope. He wanted to put a biscuit in for his grandad.",
            "از اون‌ور رودخونه برات نوشتم. سامی نمی‌ذاشت در پاکتو ببندم. می‌خواست واسه بابابزرگش بیسکویت بذاره توش.",
            [
              [
                "I'll leave his name on the switchboard. What if he rings?",
                "اسمشو از کنار تلفن پاک نمی‌کنم. یه وقت زنگ زد چی؟",
                "If he does, don't ask where he's been. Give him this number first.",
                "اگه زد، اول نپرس کجا بوده. اول این شماره رو بده بهش.",
              ],
            ],
          );
      }
    }
  }
}
