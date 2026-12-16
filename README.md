# آخرین طلوع | THE LAST DAWN
**AxiaSoft GS · 5.0.0 — South Works**

نیمه‌شب به درِ پناهگاه می‌کوبند. پشت در نوید است، با دو بچه و یک جای خالی. آخرین قطارِ محلهٔ جنوبی هنوز حرکت نکرده است.

## اجرا و کنترل
فایل ZIP را کامل استخراج کنید. در پوشهٔ `The-Last-Dawn`، `py play.py` (ویندوز) یا `python3 play.py` (مک/لینوکس) را بزنید. مرورگر خودش باز می‌شود. فایل HTML را مستقیم باز نکنید. بازی بعد از استخراج به اینترنت نیاز ندارد. در پیش‌نمایشِ آنلاین، فقط **New Game** را بزنید.

WASD / کلیدهای جهت: حرکت؛ موس: دوربین؛ Shift: دویدن؛ Space: پرش؛ Ctrl: خم‌شدن؛ E: تعامل؛ Esc: مکث. با F در درگیری نزدیک مقابله کن. در فصل سوم باید سلاح را برداری؛ درگیری با گشت‌ها اول‌شخص است و با پایان آن دوربین به سوم‌شخص برمی‌گردد. روی صفحهٔ لمسی، فرمان‌های روی تصویر و کشیدن انگشت برای دوربین را استفاده کن. اگر WebGL در دسترس نیست، «اجرای سبک» همان کمپین را با مدل‌های سبک اجرا می‌کند.

## محلهٔ راه‌آهن جنوب
محیط از نو ساخته شده است. زیرزمین تلمبه‌خانه، مخابرات، بارانداز شمالی، ساعتِ گذر غربی، اتاق مرسولات و سکوی هفت یک محلهٔ قابل‌کاوش را تشکیل می‌دهند. راه‌پله و رمپ بارانداز هر دو به یک سکوی بلند می‌رسند. با E می‌توان تخته‌های لقِ درِ مرسولات را برداشت؛ وضعیت آن با بازی ذخیره می‌شود. از پنجره‌ها، تیرهای چراغ و ریل‌ها برای جهت‌یابی استفاده کن. مکان مأموریت‌ها و ذخیره‌های نسخهٔ ۴ حفظ شده‌اند.

## دفتر آرمان
لوزی طلایی مأموریت اصلی را نشان می‌دهد. حلقهٔ کهربایی یک شیء قابل بررسی است: نزدیک شو و E بزن. دفتر آرمان در منوی مکث، یادگاری‌ها، اسناد و نشانی تقریبی‌شان را نگه می‌دارد. پیش از پاسخ آخر به کیارش می‌توانی وسایل جا‌مانده را دوباره پیدا کنی. انتخاب نگه‌داشتن دارو برای مسیر یا دادن آن به سامی پیامد متفاوت دارد. اعتماد نوید و قولی که به سامی می‌دهی روی گزینه‌های ایستگاه اثر دارند؛ اسناد هم می‌توانند راهی را که در گفت‌وگو آماده نکرده‌ای باز کنند.

داستان چهار فصل اصلی، یک فصل تصمیم و یک فصل پیامد دارد. چهار پایان صرفاً چهار نوشته نیستند: درگیری فرمانده، تحویل پرونده، حرکت قطار و پخش عمومی شواهد، هرکدام کنش و صحنهٔ پایانی خودشان را دارند. پس از بازگشت به منو، «بازگشت به تصمیم آخر» نتیجهٔ دیگری را از همان ذخیره قابل امتحان می‌کند. ذخیره‌ها محلی و مخصوص همین مرورگر/نشانی‌اند؛ ذخیرهٔ کمپین پیشین استفاده یا پاک نمی‌شود. زبان صدا و زیرنویس در Settings قابل تنظیم است.

## Development
Three.js, Rapier, modular JS, Web Audio, Vite. Models and audio are local. `game/` is ready to serve. `source/` contains the editable code; to avoid duplicating the entire media library in the archive, first run `python3 restore-assets.py` **from source/** (Windows: `py restore-assets.py`). Then `npm ci`, `npm run dev -- --port 5173`, `npm run build`. On the original workspace checkout the public directory already exists. Node 20.19+ or 22.12+.

See `preservation/INVENTORY.md`, `ASSETS.md`, and `story/lines.tsv` for the character inventory, credits and complete parallel script. Recorded performances are synthetic. The printed photographs in the alternate epilogues are model renders. `tools/dawn/` contains the new character generation, score and voice recipes (the external voice models and soundfont are not distributed).

### Checks (Vite running on port 5173)
- `PORTABLE=1 node tests/dawn-run.mjs`: from a fresh game, move the controller through six chapters, gather four separate clues, defend the street, escort the family and see the secret coda.
- `node tests/dawn-branches.mjs`: exercise the actual choice UI, battle, submissions, departure, broadcast and four final scenes; reload through the replay menu. Uses target positioning to shorten travel in this branch-focused test.
- `node tests/boot-recovery.mjs`: blocked assets, compatibility start, movement, save and audio; `node tests/boot-audit.mjs`: development and built-release startup. Install test browser with `npx playwright install --with-deps chromium`.

Environment QA and location photographs: `source/quality/`. Surveyed site geometry, fixtures and materials: `src/district/`; CC0 scan source URLs: `public/assets/district/sources.json`.
