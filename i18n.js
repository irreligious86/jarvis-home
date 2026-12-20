// Language and theme switching for the landing page, plus the animated backgrounds.
// English text lives in index.html; this file only holds Ukrainian and Russian.
const I18N = {
  uk: {
    "meta.title": "jarvis-home — локальна домашня ІІ-екосистема",
    "ui.lang": "Мова", "ui.theme": "Тема",
    "theme.dark": "Темна", "theme.light": "Світла", "theme.neutral": "Нейтральна",
    "theme.contrast": "Висока контрастність", "theme.rain": "Кодовий дощ", "theme.hud": "HUD", "theme.space": "Глибокий космос",
    "hdr.lead": "Голосовий асистент у стилі Jarvis, який працює на одному Linux-ПК, чує через Bluetooth-гарнітуру, бачить через камеру й показує себе в XR-окулярах VITURE Pro. Лише локальні моделі.",
    "hdr.badge": "Статус: планування, коду ще немає",
    "p.h": "Принципи",
    "p1.t": "Спершу локально", "p1.d": "Мовлення, мовна модель, зір і пошук по документах працюють на домашньому ПК. Жодних хмарних API, доки їх явно не ввімкнуть.",
    "p2.t": "Усе на виду", "p2.d": "Живий транскрипт, відповіді в потоці, завантажені моделі та пам'ять GPU на моніторі й в окулярах.",
    "p3.t": "Дві швидкості", "p3.d": "Швидкий режим для розмови й важкий фоновий режим для довгих задач, поки ніхто не чекає.",
    "p4.t": "Один власник GPU", "p4.d": "Бюджет — 16 ГБ VRAM. Планувальник вирішує, які моделі тримати в пам'яті.",
    "how.h": "Як це працює",
    "d.mic": "Мікрофон", "d.stt": "Мова → текст", "d.llm": "LLM + інструменти", "d.tts": "Текст → мова",
    "d.spk": "Звук", "d.spk2": "гарнітура / окуляри", "d.cam": "Камера → зір", "d.cam2": "VLM на запит",
    "d.docs": "Свої документи", "d.docs2": "RAG-пошук", "d.act": "Дії", "d.act2": "таймери, нотатки, ПК",
    "d.ui": "Живий інтерфейс (вебсторінка): монітор · окуляри на ПК · браузер нашийника через домашню мережу",
    "how.alt": "Те саме словами:",
    "how.s1": "Мікрофон гарнітури чує тебе; слухання вмикає wake word або кнопка push-to-talk (CPU).",
    "how.s2": "faster-whisper перетворює мовлення на текст (GPU).",
    "how.s3": "Локальна LLM в Ollama відповідає й може викликати інструменти: зір камери, пошук у своїх документах, дії.",
    "how.s4": "Piper озвучує відповідь у гарнітуру або окуляри (CPU).",
    "how.s5": "Кожен крок видно наживо на вебсторінці: на моніторі, в окулярах або в браузері нашийника.",
    "hw.h": "Залізо", "th.dev": "Пристрій", "th.role": "Роль", "th.notes": "Примітки",
    "hw1.d": "Домашній ПК: RTX 5060 Ti 16 ГБ, Ryzen 9 9900X, 32 ГБ DDR5, NVMe", "hw1.r": "Мозок", "hw1.n": "Linux на базі Ubuntu. Усі моделі працюють тут.",
    "hw2.d": "XR-окуляри VITURE Pro", "hw2.r": "Дисплей", "hw2.n": "Власних обчислень немає. Підключаються до ПК (USB-C DisplayPort) або до нашийника.",
    "hw3.d": "Android-нашийник VITURE", "hw3.r": "Мобільний клієнт", "hw3.n": "Відкриває інтерфейс ПК через домашню мережу; моделі лишаються на ПК.",
    "hw4.d": "Bluetooth-гарнітура з мікрофоном", "hw4.r": "Вуха й рот", "hw4.n": "У Linux мікрофон перемикає Bluetooth у моно 16 кГц (HFP). Запасний варіант — USB-мікрофон.",
    "hw5.d": "Камера (ще обрати)", "hw5.r": "Очі", "hw5.n": "Спершу USB-вебкамера на ПК, згодом камера від першої особи.",
    "gpu.h": "Бюджет GPU", "gpu.note": "Оцінки за типовими опублікованими цифрами, на цьому ПК ще не виміряні. Їх виміряє етап M0.",
    "gpu.fast": "Швидкий профіль (розмова)", "gpu.f2": "LLM 7–8B, Q4_K_M, контекст 8k", "gpu.f3": "Ембединги (bge-m3)", "gpu.f4": "Робочий стіл / дисплей",
    "gpu.total": "Разом", "gpu.heavy": "Важкий профіль (фон, ексклюзивно)", "gpu.h2": "LLM 24–32B, Q4 (частково на CPU, повільно)", "gpu.h3": "FLUX.1-schnell fp8 (зображення)",
    "v.f1": "~1,5–2,5 ГБ", "v.f2": "~5,5–6,5 ГБ", "v.f3": "~1–1,5 ГБ", "v.f4": "~0,5–1 ГБ", "v.total": "~9–11,5 ГБ із 16",
    "v.h1": "~10–11 ГБ", "v.h2": "&gt; 16 ГБ", "v.h3": "~12 ГБ",
    "gpu.lat": "Ціль за затримкою: приблизно <strong>1–2 с</strong> від кінця фрази до першого слова відповіді.",
    "rm.h": "Дорожня карта", "st.next": "наступний", "st.planned": "у планах",
    "m0.t": "Голосовий цикл на ПК", "m0.d": "Push-to-talk → мова в текст → LLM → мовлення. Виміряти VRAM і затримку.",
    "m1.t": "Живий інтерфейс та інструменти", "m1.d": "Вебсторінка, де видно кожен крок; таймери, стан ПК, підтвердження для дій, що щось змінюють.",
    "m2.t": "Камера", "m2.d": "Відповідь на «Що ти бачиш?» за одним кадром з камери.",
    "m3.t": "Окуляри й нашийник", "m3.d": "Режим за столом на ПК, режим «на ходу» через нашийник.",
    "m4.t": "Свої документи (RAG)", "m4.d": "Відповіді зі своїх книжок і нотаток із посиланням на файл і сторінку.",
    "m5.t": "Галерея й фонові задачі", "m5.d": "Важкі задачі ставляться голосом у чергу; результати — у 3D-галереї в окулярах.",
    "od.h": "Відкриті рішення",
    "od1": "Мова за замовчуванням: російська, українська, англійська чи автовизначення.",
    "od2": "Push-to-talk чи wake word для першої версії.",
    "od3": "Звуковий вхід: мікрофон гарнітури через Bluetooth чи USB-мікрофон.",
    "od4": "Камера: USB-вебкамера на ПК чи від першої особи.",
    "od5": "Нашийник: клієнт у браузері чи нативний Android-застосунок.",
    "pr.h": "Приватність",
    "pr.p": "Сервіси за замовчуванням слухають лише localhost; доступ із домашньої мережі для нашийника вмикається окремо. Камера знімає лише на запит і з індикатором на екрані. Нічого особистого в цей публічний репозиторій не потрапляє.",
    "ft.details": "Подробиці:", "ft.src": "репозиторій", "ft.arch": "архітектура", "ft.road": "дорожня карта"
  },
  ru: {
    "meta.title": "jarvis-home — локальная домашняя ИИ-экосистема",
    "ui.lang": "Язык", "ui.theme": "Тема",
    "theme.dark": "Тёмная", "theme.light": "Светлая", "theme.neutral": "Нейтральная",
    "theme.contrast": "Высокий контраст", "theme.rain": "Кодовый дождь", "theme.hud": "HUD", "theme.space": "Глубокий космос",
    "hdr.lead": "Голосовой ассистент в стиле Jarvis, который работает на одном Linux-ПК, слышит через Bluetooth-гарнитуру, видит через камеру и показывает себя в XR-очках VITURE Pro. Только локальные модели.",
    "hdr.badge": "Статус: планирование, кода пока нет",
    "p.h": "Принципы",
    "p1.t": "Сначала локально", "p1.d": "Речь, языковая модель, зрение и поиск по документам работают на домашнем ПК. Никаких облачных API, пока их явно не включат.",
    "p2.t": "Всё на виду", "p2.d": "Живая расшифровка, ответы потоком, загруженные модели и память GPU на мониторе и в очках.",
    "p3.t": "Две скорости", "p3.d": "Быстрый режим для разговора и тяжёлый фоновый режим для долгих задач, пока никто не ждёт.",
    "p4.t": "У GPU один хозяин", "p4.d": "Бюджет — 16 ГБ VRAM. Планировщик решает, какие модели держать в памяти.",
    "how.h": "Как это работает",
    "d.mic": "Микрофон", "d.stt": "Речь → текст", "d.llm": "LLM + инструменты", "d.tts": "Текст → речь",
    "d.spk": "Звук", "d.spk2": "гарнитура / очки", "d.cam": "Камера → зрение", "d.cam2": "VLM по запросу",
    "d.docs": "Свои документы", "d.docs2": "RAG-поиск", "d.act": "Действия", "d.act2": "таймеры, заметки, ПК",
    "d.ui": "Живой интерфейс (веб-страница): монитор · очки на ПК · браузер ошейника по домашней сети",
    "how.alt": "То же словами:",
    "how.s1": "Микрофон гарнитуры слышит тебя; слушать начинает по wake word или кнопке push-to-talk (CPU).",
    "how.s2": "faster-whisper превращает речь в текст (GPU).",
    "how.s3": "Локальная LLM в Ollama отвечает и может вызывать инструменты: зрение камеры, поиск по своим документам, действия.",
    "how.s4": "Piper озвучивает ответ в гарнитуру или очки (CPU).",
    "how.s5": "Каждый шаг видно вживую на веб-странице: на мониторе, в очках или в браузере ошейника.",
    "hw.h": "Железо", "th.dev": "Устройство", "th.role": "Роль", "th.notes": "Заметки",
    "hw1.d": "Домашний ПК: RTX 5060 Ti 16 ГБ, Ryzen 9 9900X, 32 ГБ DDR5, NVMe", "hw1.r": "Мозг", "hw1.n": "Linux на базе Ubuntu. Все модели работают здесь.",
    "hw2.d": "XR-очки VITURE Pro", "hw2.r": "Дисплей", "hw2.n": "Своих вычислений нет. Подключаются к ПК (USB-C DisplayPort) или к ошейнику.",
    "hw3.d": "Android-ошейник VITURE", "hw3.r": "Мобильный клиент", "hw3.n": "Открывает интерфейс ПК по домашней сети; модели остаются на ПК.",
    "hw4.d": "Bluetooth-гарнитура с микрофоном", "hw4.r": "Уши и рот", "hw4.n": "В Linux микрофон переключает Bluetooth в моно 16 кГц (HFP). Запасной вариант — USB-микрофон.",
    "hw5.d": "Камера (ещё выбрать)", "hw5.r": "Глаза", "hw5.n": "Сначала USB-вебкамера на ПК, позже камера от первого лица.",
    "gpu.h": "Бюджет GPU", "gpu.note": "Оценки по типичным опубликованным цифрам, на этом ПК ещё не измерены. Их измерит этап M0.",
    "gpu.fast": "Быстрый профиль (разговор)", "gpu.f2": "LLM 7–8B, Q4_K_M, контекст 8k", "gpu.f3": "Эмбеддинги (bge-m3)", "gpu.f4": "Рабочий стол / дисплей",
    "gpu.total": "Итого", "gpu.heavy": "Тяжёлый профиль (фон, монопольно)", "gpu.h2": "LLM 24–32B, Q4 (частично на CPU, медленно)", "gpu.h3": "FLUX.1-schnell fp8 (картинки)",
    "v.f1": "~1,5–2,5 ГБ", "v.f2": "~5,5–6,5 ГБ", "v.f3": "~1–1,5 ГБ", "v.f4": "~0,5–1 ГБ", "v.total": "~9–11,5 ГБ из 16",
    "v.h1": "~10–11 ГБ", "v.h2": "&gt; 16 ГБ", "v.h3": "~12 ГБ",
    "gpu.lat": "Цель по задержке: примерно <strong>1–2 с</strong> от конца фразы до первого слова ответа.",
    "rm.h": "Дорожная карта", "st.next": "следующий", "st.planned": "в планах",
    "m0.t": "Голосовой цикл на ПК", "m0.d": "Push-to-talk → речь в текст → LLM → речь. Измерить VRAM и задержку.",
    "m1.t": "Живой интерфейс и инструменты", "m1.d": "Веб-страница, где виден каждый шаг; таймеры, состояние ПК, подтверждение для действий, которые что-то меняют.",
    "m2.t": "Камера", "m2.d": "Ответ на «Что ты видишь?» по одному кадру с камеры.",
    "m3.t": "Очки и ошейник", "m3.d": "Режим за столом на ПК, режим «на ходу» через ошейник.",
    "m4.t": "Свои документы (RAG)", "m4.d": "Ответы из своих книг и заметок со ссылкой на файл и страницу.",
    "m5.t": "Галерея и фоновые задачи", "m5.d": "Тяжёлые задачи ставятся голосом в очередь; результаты — в 3D-галерее в очках.",
    "od.h": "Открытые решения",
    "od1": "Язык по умолчанию: русский, украинский, английский или автоопределение.",
    "od2": "Push-to-talk или wake word для первой версии.",
    "od3": "Звуковой вход: микрофон гарнитуры по Bluetooth или USB-микрофон.",
    "od4": "Камера: USB-вебкамера на ПК или от первого лица.",
    "od5": "Ошейник: клиент в браузере или нативное Android-приложение.",
    "pr.h": "Приватность",
    "pr.p": "Сервисы по умолчанию слушают только localhost; доступ из домашней сети для ошейника включается отдельно. Камера снимает только по запросу и с индикатором на экране. Ничего личного в этот публичный репозиторий не попадает.",
    "ft.details": "Подробности:", "ft.src": "репозиторий", "ft.arch": "архитектура", "ft.road": "дорожная карта"
  }
};

const nodes = document.querySelectorAll("[data-i18n]");
const EN = {};
nodes.forEach(n => { EN[n.dataset.i18n] = n.innerHTML; });

function setLang(lang) {
  const dict = I18N[lang] || EN;
  nodes.forEach(n => { n.innerHTML = dict[n.dataset.i18n] ?? EN[n.dataset.i18n]; });
  document.documentElement.lang = lang;
  localStorage.setItem("lang", lang);
  document.getElementById("lang").value = lang;
}

function defaultLang() {
  for (const l of navigator.languages || [navigator.language]) {
    const code = (l || "").slice(0, 2).toLowerCase();
    if (code === "uk" || code === "ru" || code === "en") return code;
  }
  return "en";
}

setLang(localStorage.getItem("lang") || defaultLang());
document.getElementById("lang").addEventListener("change", e => setLang(e.target.value));

// Animated background for the "rain" and "space" themes.
const canvas = document.getElementById("bg");
const ctx = canvas.getContext("2d");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let frame = 0, drops = [], stars = [], running = false;

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  drops = Array.from({ length: Math.ceil(canvas.width / 16) }, () => Math.random() * -50);
  stars = Array.from({ length: Math.min(250, (canvas.width * canvas.height) / 6000) }, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    r: Math.random() * 1.3 + 0.2, p: Math.random() * 6.28
  }));
}

function drawRain() {
  ctx.fillStyle = "rgba(0, 3, 0, 0.12)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#00ff55";
  ctx.font = "15px monospace";
  const glyphs = "01ABCDEF<>/{}[]#$%&*+=";
  drops.forEach((y, i) => {
    ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], i * 16, y * 16);
    drops[i] = y * 16 > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
  });
}

function drawStars(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  stars.forEach(s => {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(s.p + t / 900);
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function loop(t) {
  const theme = document.documentElement.dataset.theme;
  if (theme === "rain" && !reduceMotion && innerWidth >= 700) { if (frame++ % 2 === 0) drawRain(); }
  else if (theme === "space") drawStars(reduceMotion ? 0 : t);
  else { ctx.clearRect(0, 0, canvas.width, canvas.height); running = false; return; }
  if (reduceMotion && theme === "space") { running = false; return; } // one static frame is enough
  requestAnimationFrame(loop);
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("theme", theme);
  document.getElementById("theme").value = theme;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!running) { running = true; requestAnimationFrame(loop); }
}

resize();
addEventListener("resize", () => { resize(); if (document.documentElement.dataset.theme === "space") setTheme("space"); });
setTheme(document.documentElement.dataset.theme);
document.getElementById("theme").addEventListener("change", e => setTheme(e.target.value));
