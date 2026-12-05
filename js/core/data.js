/* بيانات اللعبة. الأسعار تقريبية من السوق المصري في 2026، وأسماء الألعاب والمنتجات خيالية. */
(function (root) {
  'use strict';
  const CS = root.CS || (root.CS = {});

  const DATA = {};

  /* ---------------- مستوى الصعوبة ---------------- */
  DATA.difficulty = {
    easy: { label: 'سهلة', desc: 'فلوس بداية أكتر ومن غير سلف عليك', cash: 25000, debt: 0, demand: 1.15, bills: 0.85, events: 0.7 },
    real: { label: 'واقعية', desc: 'بداية على قدّك وسلفة من خالك لازم ترجع', cash: 11000, debt: 15000, demand: 1.0, bills: 1.0, events: 1.0 },
    hard: { label: 'مطحنة', desc: 'فلوس قليلة وسلفة كبيرة ومشاكل أكتر', cash: 5000, debt: 25000, demand: 0.9, bills: 1.1, events: 1.35 }
  };

  /* ---------------- قطع الكمبيوتر ---------------- */
  const part = (id, cat, name, price, extra) => Object.assign({ id, cat, name, price }, extra);
  DATA.parts = [
    part('cpu_old', 'cpu', 'معالج 4 أنوية مستعمل (1151)', 1500, { socket: '1151', score: 2.0, igpu: 0.8, watts: 65, used: true }),
    part('cpu_am4_apu', 'cpu', 'معالج 6 أنوية بكارت مدمج (AM4)', 6200, { socket: 'AM4', score: 3.0, igpu: 1.8, watts: 65 }),
    part('cpu_am4_6', 'cpu', 'معالج 6 أنوية (AM4)', 4900, { socket: 'AM4', score: 3.5, igpu: 0, watts: 65 }),
    part('cpu_1700_6', 'cpu', 'معالج 6 أنوية (LGA1700)', 6600, { socket: '1700', score: 3.6, igpu: 0.9, watts: 65 }),
    part('cpu_am5_6', 'cpu', 'معالج 6 أنوية (AM5)', 9600, { socket: 'AM5', score: 4.0, igpu: 0.9, watts: 65 }),
    part('cpu_am5_8', 'cpu', 'معالج 8 أنوية للألعاب (AM5)', 19500, { socket: 'AM5', score: 5.2, igpu: 0.9, watts: 120 }),

    part('mb_old', 'mb', 'لوحة أم مستعملة (1151 · DDR4)', 1300, { socket: '1151', ram: 'DDR4', form: 'mATX', used: true }),
    part('mb_am4', 'mb', 'لوحة أم mATX (AM4 · DDR4)', 3800, { socket: 'AM4', ram: 'DDR4', form: 'mATX' }),
    part('mb_1700', 'mb', 'لوحة أم mATX (LGA1700 · DDR4)', 4600, { socket: '1700', ram: 'DDR4', form: 'mATX' }),
    part('mb_am5', 'mb', 'لوحة أم mATX (AM5 · DDR5)', 7400, { socket: 'AM5', ram: 'DDR5', form: 'mATX' }),
    part('mb_am5_atx', 'mb', 'لوحة أم ATX قوية (AM5 · DDR5)', 11800, { socket: 'AM5', ram: 'DDR5', form: 'ATX' }),

    part('ram4_8', 'ram', 'رام 8 جيجا DDR4', 2300, { type: 'DDR4', gb: 8, score: 2.0 }),
    part('ram4_16', 'ram', 'رام 16 جيجا DDR4 (2×8)', 4600, { type: 'DDR4', gb: 16, score: 3.5 }),
    part('ram5_16', 'ram', 'رام 16 جيجا DDR5', 8600, { type: 'DDR5', gb: 16, score: 4.0 }),
    part('ram5_32', 'ram', 'رام 32 جيجا DDR5', 16000, { type: 'DDR5', gb: 32, score: 5.0 }),

    part('gpu_4', 'gpu', 'كارت شاشة 4 جيجا مستعمل', 3300, { score: 2.0, watts: 75, used: true }),
    part('gpu_6', 'gpu', 'كارت شاشة 6 جيجا', 6800, { score: 2.9, watts: 125 }),
    part('gpu_8', 'gpu', 'كارت شاشة 8 جيجا', 14500, { score: 3.7, watts: 160 }),
    part('gpu_12', 'gpu', 'كارت شاشة 12 جيجا', 24500, { score: 4.5, watts: 220 }),
    part('gpu_16', 'gpu', 'كارت شاشة 16 جيجا وحش', 48000, { score: 5.6, watts: 320 }),

    part('hdd_1t', 'storage', 'هارد 1 تيرا مستعمل', 1300, { gb: 1000, speed: 1, used: true }),
    part('ssd_256', 'storage', 'SSD 256 جيجا', 1900, { gb: 256, speed: 3 }),
    part('ssd_512', 'storage', 'SSD 512 جيجا', 3200, { gb: 512, speed: 3 }),
    part('nvme_1t', 'storage', 'SSD NVMe 1 تيرا', 5800, { gb: 1000, speed: 5 }),
    part('nvme_2t', 'storage', 'SSD NVMe 2 تيرا', 10500, { gb: 2000, speed: 5 }),

    part('psu_noname', 'psu', 'باور 450 وات من غير ماركة', 750, { watts: 450, quality: 0.4 }),
    part('psu_500', 'psu', 'باور 500 وات معتمد 80+', 2400, { watts: 500, quality: 0.9 }),
    part('psu_650', 'psu', 'باور 650 وات معتمد 80+', 3600, { watts: 650, quality: 0.95 }),
    part('psu_850', 'psu', 'باور 850 وات معتمد 80+', 6300, { watts: 850, quality: 0.98 }),

    part('case_mini', 'case', 'كيسة mATX اقتصادية', 950, { forms: ['mATX'], airflow: 0.8 }),
    part('case_atx', 'case', 'كيسة ATX بمراوح', 2300, { forms: ['mATX', 'ATX'], airflow: 1.3 }),

    part('cool_stock', 'cooler', 'مروحة المعالج الأصلية', 0, { tdp: 75, cooling: 0 }),
    part('cool_air', 'cooler', 'مبرد هوائي كبير', 1100, { tdp: 150, cooling: 9 }),
    part('cool_water', 'cooler', 'تبريد مائي', 4300, { tdp: 280, cooling: 15 }),

    part('mon_19', 'monitor', 'شاشة 19 بوصة مستعملة', 1600, { score: 1.5, watts: 22, used: true }),
    part('mon_24', 'monitor', 'شاشة 24 بوصة 75Hz', 4600, { score: 3.0, watts: 25 }),
    part('mon_165', 'monitor', 'شاشة 24 بوصة 165Hz', 7900, { score: 4.6, watts: 30 }),

    part('per_basic', 'periph', 'كيبورد وماوس وسماعة عادية', 550, { score: 1 }),
    part('per_game', 'periph', 'كيبورد وماوس وسماعة جيمنج', 2300, { score: 2 })
  ];
  DATA.partById = Object.fromEntries(DATA.parts.map((p) => [p.id, p]));

  DATA.cats = {
    cpu: 'المعالج', mb: 'اللوحة الأم', ram: 'الرامات', gpu: 'كارت الشاشة', storage: 'التخزين',
    psu: 'الباور', case: 'الكيسة', cooler: 'التبريد', monitor: 'الشاشة', periph: 'الكيبورد والماوس'
  };
  DATA.catOrder = ['cpu', 'mb', 'ram', 'gpu', 'storage', 'psu', 'case', 'cooler', 'monitor', 'periph'];

  DATA.consumables = {
    cable: { name: 'كابل شاشة', price: 150 },
    battery: { name: 'بطارية بوردة', price: 45 },
    paste: { name: 'معجون حراري', price: 160 },
    controller_old: { name: 'دراع كونسول (جيل قديم)', price: 1400 },
    controller_new: { name: 'دراع كونسول (جيل جديد)', price: 3600 },
    stick: { name: 'أنالوج دراع', price: 180 }
  };

  /* ---------------- أجهزة جاهزة ---------------- */
  DATA.presets = [
    { id: 'pre_office', name: 'جهاز مكتبي مستعمل', note: 'للألعاب الخفيفة بس', used: true, price: 7800,
      parts: { cpu: 'cpu_old', mb: 'mb_old', ram: 'ram4_8', gpu: null, storage: 'ssd_256', psu: 'psu_noname', case: 'case_mini', cooler: 'cool_stock', monitor: 'mon_19', periph: 'per_basic' } },
    { id: 'pre_usedgame', name: 'جهاز جيمنج مستعمل', note: 'يشغّل أغلب الألعاب', used: true, price: 15500,
      parts: { cpu: 'cpu_am4_6', mb: 'mb_am4', ram: 'ram4_16', gpu: 'gpu_6', storage: 'ssd_512', psu: 'psu_500', case: 'case_mini', cooler: 'cool_stock', monitor: 'mon_24', periph: 'per_basic' } },
    { id: 'pre_mid', name: 'جهاز جيمنج متوسط جديد', note: 'مريح وبيشد الزبون', price: 40500,
      parts: { cpu: 'cpu_1700_6', mb: 'mb_1700', ram: 'ram4_16', gpu: 'gpu_8', storage: 'nvme_1t', psu: 'psu_650', case: 'case_atx', cooler: 'cool_air', monitor: 'mon_24', periph: 'per_game' } },
    { id: 'pre_beast', name: 'جهاز الوحش', note: 'للمحترفين وأتقل الألعاب', price: 83000,
      parts: { cpu: 'cpu_am5_6', mb: 'mb_am5', ram: 'ram5_32', gpu: 'gpu_12', storage: 'nvme_1t', psu: 'psu_650', case: 'case_atx', cooler: 'cool_air', monitor: 'mon_165', periph: 'per_game' } }
  ];

  DATA.consoles = {
    old: { id: 'old', name: 'كونسول جيل قديم + تليفزيون', price: 14500, perf: 2.6, storage: 450, watts: 190, used: true },
    new: { id: 'new', name: 'كونسول الجيل الجديد + شاشة 43', price: 47500, perf: 4.4, storage: 780, watts: 290 }
  };

  DATA.chairs = {
    plastic: { name: 'كرسي بلاستيك', price: 250, comfort: 0.35 },
    office: { name: 'كرسي مكتب', price: 1700, comfort: 0.75 },
    gaming: { name: 'كرسي جيمنج', price: 4900, comfort: 1.0 }
  };

  /* فئات سعر الساعة */
  DATA.categories = {
    basic: { name: 'جهاز عادي', fair: 25, def: 25 },
    gaming: { name: 'جهاز جيمنج', fair: 40, def: 40 },
    ultra: { name: 'جهاز وحش', fair: 60, def: 60 },
    console: { name: 'كونسول قديم', fair: 45, def: 45 },
    console_new: { name: 'كونسول جديد', fair: 75, def: 75 }
  };

  /* ---------------- الألعاب (خيالية) ---------------- */
  DATA.games = [
    { id: 'harb', name: 'حرب الشوارع', icon: '🔫', platforms: ['pc'], tier: 1.1, online: true, size: 30, license: 0, pop: 9 },
    { id: 'asateer', name: 'أساطير الساحة', icon: '🗡️', platforms: ['pc'], tier: 1.1, online: true, size: 20, license: 0, pop: 7 },
    { id: 'maka3b', name: 'عالم المكعبات', icon: '🧱', platforms: ['pc'], tier: 1.0, online: false, size: 4, license: 450, pop: 5 },
    { id: 'mamalek', name: 'ممالك النيل', icon: '🏺', platforms: ['pc'], tier: 1.0, online: false, size: 8, license: 350, pop: 3 },
    { id: 'kora', name: 'كورة 27', icon: '⚽', platforms: ['pc', 'console'], tier: 1.9, online: false, size: 55, license: 950, pop: 11 },
    { id: 'qabda', name: 'قبضة الحديد', icon: '🥊', platforms: ['pc', 'console'], tier: 2.0, online: false, size: 45, license: 800, pop: 5 },
    { id: 'jazira', name: 'الجزيرة', icon: '🪂', platforms: ['pc'], tier: 2.2, online: true, size: 70, license: 0, pop: 9 },
    { id: 'sibaq', name: 'سباق الكورنيش', icon: '🏎️', platforms: ['pc', 'console'], tier: 2.6, online: false, size: 60, license: 750, pop: 4 },
    { id: 'madina', name: 'مدينة بلا قانون', icon: '🌆', platforms: ['pc', 'console'], tier: 3.0, online: false, size: 105, license: 1500, pop: 6 },
    { id: 'zilal', name: 'ظلال المملكة', icon: '🐉', platforms: ['pc', 'console'], tier: 3.9, online: true, size: 130, license: 2400, pop: 10, releaseDay: 48 }
  ];
  DATA.gameById = Object.fromEntries(DATA.games.map((g) => [g.id, g]));

  /* ---------------- أنواع الزباين ---------------- */
  DATA.customerTypes = {
    school: { label: 'تلميذ', faces: ['👦', '🧒', '👧'], games: { kora: 4, harb: 3, jazira: 2, qabda: 2, maka3b: 3 }, hours: [0.5, 1, 1.5, 2], sens: 1.35, patience: 40, snack: 0.35, credit: 0.12, honesty: 0.6, trouble: 0.06 },
    uni: { label: 'طالب جامعة', faces: ['🧑‍🎓', '👨‍🎓', '👩‍🎓'], games: { jazira: 4, harb: 3, asateer: 3, kora: 2, madina: 1, zilal: 2 }, hours: [1, 2, 2, 3], sens: 1.0, patience: 45, snack: 0.5, credit: 0.07, honesty: 0.75, trouble: 0.03 },
    worker: { label: 'موظف', faces: ['👨‍💼', '👨', '👩‍💼'], games: { kora: 5, mamalek: 2, sibaq: 2, qabda: 1, harb: 1 }, hours: [1, 1.5, 2, 2], sens: 0.75, patience: 30, snack: 0.6, credit: 0.03, honesty: 0.92, trouble: 0.01 },
    pro: { label: 'لاعب محترف', faces: ['🧔', '👨‍💻', '👩‍💻'], games: { asateer: 3, harb: 3, jazira: 2, zilal: 3, madina: 1 }, hours: [2, 3, 3, 4], sens: 0.55, patience: 55, snack: 0.65, credit: 0.02, honesty: 0.9, trouble: 0.02, picky: 0.6 },
    trouble: { label: 'مشاغب', faces: ['😎', '🤠'], games: { qabda: 4, harb: 3, kora: 2 }, hours: [0.5, 1], sens: 1.2, patience: 22, snack: 0.25, credit: 0.35, honesty: 0.3, trouble: 0.45 }
  };

  DATA.names = {
    m: ['حمادة', 'ميدو', 'كريم', 'زياد', 'مروان', 'يوسف', 'عبدو', 'بيشوي', 'مينا', 'إسلام', 'شادي', 'تيتو', 'سيف', 'أدهم', 'بلال', 'رامي', 'هيثم', 'عمرو', 'ماجد', 'فارس', 'مصطفى', 'جرجس', 'طارق', 'وليد', 'حسام'],
    f: ['نور', 'سلمى', 'ملك', 'ميرنا', 'حبيبة', 'مريم', 'جنى', 'رنا']
  };

  /* زباين دايمين */
  DATA.regulars = [
    { name: 'حمادة المعلّق', type: 'school', face: '👦', fav: 'kora', line: 'جوووون! ولا في الأحلام!' },
    { name: 'ميدو سنايبر', type: 'pro', face: '👨‍💻', fav: 'harb', line: 'البنج لو علّي هقوم يا معلّم.' },
    { name: 'أستاذ فتحي', type: 'worker', face: '👨‍💼', fav: 'mamalek', line: 'شاي مظبوط وماتش على الهادي.' },
    { name: 'سلمى', type: 'uni', face: '👩‍🎓', fav: 'asateer', line: 'عندي ساعتين قبل المحاضرة.' },
    { name: 'بيشوي', type: 'uni', face: '🧑‍🎓', fav: 'jazira', line: 'الشلة جاية ورايا.' },
    { name: 'شادي الشقي', type: 'trouble', face: '😎', fav: 'qabda', line: 'الدراع ده مهنّج من الأول والله.' }
  ];

  DATA.lines = {
    happy: ['تسلم إيدك يا معلّم، الجهاز طلقة', 'أحسن سايبر في المنطقة', 'هجيب صحابي المرة الجاية', 'التكييف ده عظمة', 'النت صاروخ النهارده'],
    ok: ['تمام يعني', 'ماشي الحال', 'كويس بس لو الكرسي أريح', 'هبقى آجي تاني'],
    lag: ['الجهاز بيقطّع أوي!', 'اللعبة بتهنّج يا معلّم', 'ده مش جهاز ده عربية كارّو'],
    net: ['النت واقع!', 'البنج 900، حرام والله', 'النت ده بيحبي'],
    hot: ['الجو نار هنا', 'ينفع مروحة طيب؟', 'أنا سايح'],
    dirty: ['الكيبورد ملزّق!', 'المكان محتاج مقشة'],
    price: ['السعر غالي أوي', 'عند محل تاني أرخص'],
    wait: ['مش هستنى أكتر من كده', 'همشي وأرجع وقت تاني'],
    nogame: ['معندكوش اللعبة اللي عايزها', 'طب هروح لحد عنده اللعبة']
  };

  /* ---------------- البوفيه ---------------- */
  DATA.buffet = {
    tea: { name: 'شاي', icon: '🍵', pack: 100, cost: 220, price: 10, want: 5 },
    water: { name: 'مية', icon: '💧', pack: 20, cost: 100, price: 8, want: 4, cold: true },
    soda: { name: 'حاجة ساقعة', icon: '🥤', pack: 24, cost: 330, price: 20, want: 6, cold: true },
    chips: { name: 'شيبسي', icon: '🍟', pack: 24, cost: 210, price: 12, want: 5 },
    indomie: { name: 'إندومي', icon: '🍜', pack: 24, cost: 260, price: 22, want: 3 },
    coffee: { name: 'قهوة', icon: '☕', pack: 50, cost: 450, price: 25, want: 2 },
    energy: { name: 'مشروب طاقة', icon: '⚡', pack: 12, cost: 420, price: 50, want: 2, cold: true }
  };

  /* ---------------- تجهيزات المحل ---------------- */
  DATA.upgrades = {
    fridge: { name: 'تلاجة عرض', icon: '🧊', price: 9500, desc: 'المشروبات الساقعة تتباع ضعف' },
    ac: { name: 'تكييف', icon: '❄️', price: 24000, desc: 'زباين مبسوطة وأجهزة أبرد، بس الكهربا بتزيد', max: 2 },
    ups: { name: 'UPS للمحل', icon: '🔋', price: 11000, desc: 'يحمي الأجهزة نص ساعة لو النور قطع' },
    generator: { name: 'مولّد بنزين', icon: '⛽', price: 28000, desc: 'المحل يفضل شغال وقت القطع (بنزين 60 ج في الساعة)' },
    camera: { name: 'كاميرات مراقبة', icon: '📹', price: 4200, desc: 'تمنع السرقة وتكشف الموظف اللي إيده طويلة' },
    sign: { name: 'يافطة منوّرة', icon: '💡', price: 6500, desc: 'زباين أكتر وشغل صيانة أكتر' },
    printer: { name: 'ماكينة طباعة', icon: '🖨️', price: 8800, desc: 'زباين طباعة وتصوير طول اليوم' },
    topup: { name: 'خدمة شحن كروت وألعاب', icon: '💳', price: 1500, desc: 'عمولة صغيرة ثابتة طول ما المحل فاتح' },
    router: { name: 'راوتر قوي وشبكة سلك', icon: '📶', price: 4800, desc: 'البنج أحسن والزحمة أقل' },
    tv: { name: 'شاشة ماتشات', icon: '📺', price: 12500, desc: 'ليالي الماتشات تبيع بوفيه بدل ما المحل يفضى' }
  };

  DATA.tools = {
    blower: { name: 'بلاور هوا', price: 950, desc: 'التنضيف أسرع وأحسن' },
    tester: { name: 'جهاز اختبار باور', price: 650, desc: 'لازم لاختبار الباور' },
    spare: { name: 'قطع تجربة (كارت وباور احتياطي)', price: 4200, desc: 'لازم لتجربة كارت الشاشة' },
    usb: { name: 'فلاشة صيانة وأدوات فحص', price: 400, desc: 'فحص الهارد والرام أسرع للنص' }
  };

  DATA.shopLevels = [
    null,
    { name: 'محل صغير', slots: 6, cost: 0, rent: 4500 },
    { name: 'محل متوسط', slots: 10, cost: 30000, rent: 7000 },
    { name: 'محل كبير', slots: 14, cost: 75000, rent: 11000 },
    { name: 'صالة ألعاب', slots: 18, cost: 150000, rent: 16000 }
  ];

  DATA.internet = {
    p30a: { name: '30 ميجا · 150 جيجا', mbps: 30, quota: 150, price: 296 },
    p30b: { name: '30 ميجا · 500 جيجا', mbps: 30, quota: 500, price: 752 },
    p70a: { name: '70 ميجا · 500 جيجا', mbps: 70, quota: 500, price: 1026 },
    p70b: { name: '70 ميجا · 1.5 تيرا', mbps: 70, quota: 1500, price: 2280 },
    p200: { name: '200 ميجا · 3 تيرا', mbps: 200, quota: 3000, price: 4900 }
  };
  DATA.quotaTopup = { gb: 100, price: 190 };

  /* شرائح تجاري تقريبية (أبريل 2026) */
  DATA.tariff = [
    { upTo: 100, price: 1.62 },
    { upTo: 250, price: 2.16 },
    { upTo: 1000, price: 2.74 },
    { upTo: Infinity, price: 2.79 }
  ];
  DATA.electricityFee = 40;

  DATA.minWage = { now: 7000, from2027: 8500, hourNow: 30, hour2027: 34 };

  /* ---------------- أعطال وفحوصات الورشة ---------------- */
  DATA.tests = {
    look: { name: 'فحص بالعين والمناخير', icon: '👀', min: 5 },
    boot: { name: 'تشغّله وتتابع', icon: '⏻', min: 10 },
    temp: { name: 'قياس الحرارة تحت ضغط', icon: '🌡️', min: 20 },
    cable: { name: 'تغيير الكابل والشاشة', icon: '🔌', min: 5 },
    mem: { name: 'اختبار الرامات', icon: '🧠', min: 45, fast: 'usb' },
    disk: { name: 'فحص صحة الهارد', icon: '💽', min: 20, fast: 'usb' },
    scan: { name: 'فحص فيروسات', icon: '🛡️', min: 30 },
    psu: { name: 'اختبار الباور', icon: '⚡', min: 10, tool: 'tester' },
    gpu: { name: 'تجربة كارت شاشة تاني', icon: '🎴', min: 20, tool: 'spare' }
  };

  const normal = {
    look: 'مفيش حاجة باينة من برّه',
    boot: 'اشتغل ودخل على سطح المكتب عادي',
    temp: 'الحرارة في المعدّل (62°)',
    cable: 'نفس المشكلة بعد تغيير الكابل والشاشة',
    mem: 'الرامات عدّت الاختبار من غير أخطاء',
    disk: 'الهارد سليم (صحة 97%)',
    scan: 'مفيش فيروسات',
    psu: 'الفولتات مظبوطة على كل الخطوط',
    gpu: 'نفس المشكلة بالكارت التاني'
  };
  DATA.normalResults = normal;

  /* fix: part = قطعة من فئة | use = مستهلك | none = خدمة بس */
  DATA.faults = {
    dust: { name: 'سخونية من التراب ومعجون ناشف', fix: { use: 'paste', min: 35 }, fee: [200, 390], w: 10,
      symptoms: ['بيفصل لوحده بعد ربع ساعة لعب', 'المروحة بتزعق كأنها طيارة', 'بقى تقيل وسخن جداً'],
      ev: { look: 'تراب مكتّم على المراوح والمشتّت', temp: 'المعالج 97° تحت الضغط وبيهبّط سرعته', boot: 'بيشتغل عادي في الأول والمروحة عالية' } },
    psu: { name: 'الباور بايظ', fix: { part: 'psu', min: 25 }, fee: [200, 320], w: 8,
      symptoms: ['مبيفتحش خالص', 'النور قطع ورجع، والجهاز مرجعش', 'سمعنا فرقعة وبعدها مات'],
      ev: { look: 'ريحة شياط طالعة من الباور', boot: 'مفيش أي حركة، ولا مروحة', psu: 'خط الـ12 فولت واقع. الباور هو المشكلة' } },
    ram: { name: 'رامة تالفة', fix: { part: 'ram', min: 20 }, fee: [200, 320], w: 6,
      symptoms: ['شاشة زرقا كل شوية', 'بيرستر لوحده من غير سبب', 'البرامج بتقفل فجأة'],
      ev: { boot: 'اشتغل وبعد دقيقتين شاشة زرقا', mem: 'ظهر 1,243 خطأ في اختبار الرام' } },
    seat: { name: 'الرامة محتاجة تنضيف وتركيب', fix: { min: 15 }, fee: [100, 200], w: 6,
      symptoms: ['بيصفّر ومفيش صورة', 'اتنقل من أوضة لأوضة ومبقاش يجيب صورة'],
      ev: { boot: 'تلات صفارات متكررة ومفيش صورة', look: 'الرامة مش داخلة للآخر وعليها تراب' } },
    disk: { name: 'الهارد بيموت', fix: { part: 'storage', min: 60 }, fee: [260, 460], w: 7,
      symptoms: ['بطيء جداً وملفات بتختفي', 'بيعلّق وإحنا بنفتح أي حاجة', 'ساعات يقول مفيش نظام تشغيل'],
      ev: { disk: 'قطاعات تالفة كتير. صحة الهارد 11%', look: 'صوت تكتكة خفيف من الهارد', boot: 'بيحمّل ربع ساعة وبيعلّق' } },
    virus: { name: 'فيروسات وبرامج إعلانات', fix: { min: 45 }, fee: [130, 260], w: 10,
      symptoms: ['إعلانات بتفتح لوحدها', 'المروحة شغالة والجهاز مش بيعمل حاجة', 'المتصفح بيودّيني مواقع غريبة'],
      ev: { scan: 'اتلقى 214 ملف مصاب منهم برنامج تعدين', boot: 'اشتغل وفتح نوافذ إعلانات لوحده', temp: 'المعالج 100% وهو فاضي' } },
    windows: { name: 'نظام التشغيل واقع', fix: { min: 75 }, fee: [200, 320], w: 9,
      symptoms: ['بيقف على شاشة التحميل', 'رسالة خطأ ومبيدخلش', 'اتقفل وقت تحديث وبعدها مدخلش'],
      ev: { boot: 'بيدخل على إصلاح بدء التشغيل ومبيكمّلش', disk: 'الهارد سليم، بس ملفات النظام متلخبطة' } },
    gpu: { name: 'كارت الشاشة بايظ', fix: { part: 'gpu', min: 20 }, fee: [260, 460], w: 5,
      symptoms: ['خطوط ملونة على الشاشة', 'الشاشة بتسوّد أول ما ألعب', 'مربعات غريبة بتظهر في الصورة'],
      ev: { boot: 'خطوط ملونة من أول ما يفتح', gpu: 'بالكارت التاني الصورة نضيفة تماماً', temp: 'الشاشة سوّدت أول ما الكارت اشتغل تحت ضغط' } },
    cable: { name: 'كابل الشاشة تالف', fix: { use: 'cable', min: 5 }, fee: [60, 130], w: 5,
      symptoms: ['الشاشة بتقول مفيش إشارة', 'الصورة بتروح وتيجي'],
      ev: { boot: 'المراوح واللمبة شغالين بس مفيش صورة', cable: 'اشتغل أول ما الكابل اتغيّر', look: 'سن مكسور في طرف الكابل' } },
    battery: { name: 'بطارية اللوحة خلصت', fix: { use: 'battery', min: 10 }, fee: [80, 160], w: 5,
      symptoms: ['التاريخ بيرجع لسنين فاتت', 'كل مرة يطلب أدوس F1'],
      ev: { boot: 'رسالة: CMOS checksum error', look: 'بطارية البوردة قديمة ومصدّية' } },
    mb: { name: 'اللوحة الأم تالفة', fix: { part: 'mb', min: 90 }, fee: [460, 720], w: 3,
      symptoms: ['المراوح بتلف ثانية وتقف', 'مبيفتحش، وغيّرنا الباور ومفيش فايدة'],
      ev: { look: 'مكثفات منفوخة على البوردة', boot: 'بيلف ثانية ويفصل', psu: 'الباور سليم، والعيب في اللي بعده' } },
    /* أعطال أجهزة المحل اللي باينة من غير فحص */
    periph: { name: 'الماوس أو السماعة اتكسرت', fix: { part: 'periph', min: 5 }, fee: [0, 0], w: 0, obvious: true, symptoms: ['الزبون كسر الماوس'], ev: {} },
    drift: { name: 'دراع الكونسول بايظ', fix: { use: 'controller', min: 5 }, fee: [0, 0], w: 0, obvious: true, symptoms: ['الدراع بيتحرك لوحده'], ev: {} },
    conheat: { name: 'الكونسول بيسخن ويفصل', fix: { use: 'paste', min: 40 }, fee: [0, 0], w: 0, obvious: true, symptoms: ['صوت مروحة عالي وبيفصل'], ev: {} }
  };

  /* ---------------- طلبات التجميع ---------------- */
  /* ref: تجميعة مرجعية بتتحسب منها ميزانية الزبون بأسعار السوق وقتها */
  DATA.buildTypes = {
    office: { name: 'جهاز مذاكرة وشغل', minPerf: 1.8, minGB: 250, minRam: 8, ssd: true, monitor: true, w: 5,
      ref: ['cpu_am4_apu', 'mb_am4', 'ram4_8', 'ssd_256', 'psu_500', 'case_mini', 'mon_24', 'per_basic'],
      asks: ['عايز جهاز للولاد يذاكروا عليه، بس يكون سريع', 'جهاز للمكتب: إكسل وإنترنت ومقابلات أونلاين'] },
    gaming: { name: 'جهاز ألعاب', minPerf: 2.9, minGB: 500, minRam: 16, ssd: true, monitor: false, w: 4,
      ref: ['cpu_am4_6', 'mb_am4', 'ram4_16', 'gpu_6', 'ssd_512', 'psu_500', 'case_mini'],
      asks: ['عايز أشغّل الجزيرة وكورة على أعلى حاجة بميزانية معقولة', 'جهاز ألعاب محترم، والشاشة عندي'] },
    montage: { name: 'جهاز مونتاج وتصميم', minPerf: 4.1, minGB: 1000, minRam: 32, ssd: true, monitor: false, w: 2,
      ref: ['cpu_am5_6', 'mb_am5', 'ram5_32', 'gpu_12', 'nvme_1t', 'psu_650', 'case_atx'],
      asks: ['بشتغل مونتاج فيديو ومش عايز تهنيج خالص', 'استوديو صغير محتاج جهاز رندر قوي'] }
  };

  /* مواصفات أجهزة الزباين اللي بتيجي الورشة */
  DATA.clientRigs = [
    { id: 'old', name: 'كيسة قديمة', w: 5, parts: { cpu: 'cpu_old', mb: 'mb_old', ram: 'ram4_8', gpu: 'gpu_4', storage: 'hdd_1t', psu: 'psu_noname', case: 'case_mini', cooler: 'cool_stock' } },
    { id: 'office', name: 'جهاز مكتبي', w: 3, parts: { cpu: 'cpu_am4_apu', mb: 'mb_am4', ram: 'ram4_8', gpu: null, storage: 'ssd_256', psu: 'psu_500', case: 'case_mini', cooler: 'cool_stock' } },
    { id: 'game', name: 'كيسة ألعاب', w: 3, parts: { cpu: 'cpu_am4_6', mb: 'mb_am4', ram: 'ram4_16', gpu: 'gpu_6', storage: 'ssd_512', psu: 'psu_500', case: 'case_atx', cooler: 'cool_stock' } },
    { id: 'beast', name: 'جهاز غالي', w: 1, parts: { cpu: 'cpu_am5_6', mb: 'mb_am5', ram: 'ram5_16', gpu: 'gpu_12', storage: 'nvme_1t', psu: 'psu_650', case: 'case_atx', cooler: 'cool_air' } }
  ];

  DATA.clients = ['الحاج عبد السميع', 'مدام هبة', 'الأستاذ ناجي', 'المهندس رامز', 'أم يوسف', 'الدكتورة إيمان', 'عم سمير البقال', 'كابتن شريف', 'الأسطى جمعة', 'مكتب المحامي', 'سنتر الدروس', 'أبو مازن', 'تانت ماجدة', 'أستاذ ميلاد', 'صيدلية الشفا'];

  /* ---------------- الأكل والأنشطة ---------------- */
  DATA.activities = {
    ful: { group: 'eat', name: 'ساندوتشين فول وطعمية', icon: '🥙', cost: 25, min: 15, fx: { food: 34, mood: 2 } },
    koshary: { group: 'eat', name: 'طبق كشري', icon: '🍲', cost: 55, min: 20, fx: { food: 55, mood: 5 } },
    chicken: { group: 'eat', name: 'ربع فرخة ورز', icon: '🍗', cost: 190, min: 30, fx: { food: 75, health: 5, mood: 8 } },
    indomie: { group: 'eat', name: 'إندومي من البوفيه', icon: '🍜', cost: 0, stock: 'indomie', min: 12, fx: { food: 22, health: -2, mood: 1 } },
    home: { group: 'eat', name: 'غدا في البيت مع أمك', icon: '🏠', cost: 60, min: 100, away: true, fx: { food: 72, health: 6, mood: 12, family: 9 } },
    tea: { group: 'drink', name: 'كوباية شاي', icon: '🍵', cost: 0, stock: 'tea', min: 5, fx: { energy: 7, mood: 3 } },
    ahwa_tea: { group: 'drink', name: 'شاي على القهوة', icon: '🍵', cost: 10, min: 25, away: true, fx: { energy: 8, mood: 8, friends: 3 } },
    coffee: { group: 'drink', name: 'قهوة دبل', icon: '☕', cost: 0, stock: 'coffee', min: 5, fx: { energy: 13, health: -1, mood: 2 } },
    energy: { group: 'drink', name: 'مشروب طاقة', icon: '⚡', cost: 0, stock: 'energy', min: 3, fx: { energy: 24, health: -5 } },
    nap: { group: 'rest', name: 'غفوة ساعتين على الكنبة', icon: '🛋️', cost: 0, min: 120, sleep: 0.75, fx: {} },
    sleep: { group: 'rest', name: 'روّح نام', icon: '🛏️', cost: 0, min: 480, away: true, sleep: 1, fx: {} },
    family: { group: 'life', name: 'قعدة مع العيلة', icon: '👨‍👩‍👦', cost: 0, min: 120, away: true, fx: { mood: 14, family: 15, food: 15 } },
    friends: { group: 'life', name: 'قهوة مع الأصحاب', icon: '🎲', cost: 70, min: 120, away: true, fx: { mood: 22, friends: 14, energy: -4 } },
    walk: { group: 'life', name: 'تمشية ورياضة', icon: '🏃', cost: 0, min: 60, away: true, fx: { health: 8, mood: 9, energy: -8 } },
    pray: { group: 'life', name: 'صلاة ووقت هادي', icon: '🕊️', cost: 0, min: 20, away: false, fx: { mood: 6 }, daily: 2 },
    doctor: { group: 'health', name: 'كشف عند الدكتور وعلاج', icon: '🩺', cost: 450, min: 90, away: true, fx: { health: 40 } },
    course: { group: 'skill', name: 'كورس صيانة أونلاين', icon: '📚', cost: 450, min: 180, fx: { energy: -6 }, xp: 70, daily: 1 },
    freelance: { group: 'skill', name: 'شغل تصميم أونلاين', icon: '🎨', cost: 0, min: 150, fx: { energy: -10, mood: -4 }, pay: [180, 420], daily: 1 }
  };

  DATA.activityGroups = { eat: 'الأكل', drink: 'مشروبات', rest: 'النوم والراحة', life: 'حياتك', health: 'الصحة', skill: 'تطوير وشغل إضافي' };

  /* ---------------- أهداف العمر ---------------- */
  DATA.dream = [
    { name: 'الشبكة وقراية الفاتحة', icon: '💍', cost: 40000, text: 'أمك هتزغرط للصبح.' },
    { name: 'مقدم الشقة', icon: '🔑', cost: 100000, text: 'بقى ليك مفتاح باسمك.' },
    { name: 'العفش والأجهزة', icon: '🛋️', cost: 60000, text: 'النيش وصل بالسلامة.' },
    { name: 'الفرح', icon: '🎉', cost: 35000, text: 'ليلة العمر! المنطقة كلها جت.' }
  ];

  DATA.achievements = {
    first: { name: 'أول رزق', desc: 'أول زبون يدفع', icon: '🪙' },
    fix: { name: 'إيدك تتلف في حرير', desc: 'أول جهاز تصلّحه صح', icon: '🔧' },
    fix25: { name: 'أسطى معتمد', desc: '25 تصليحة صح', icon: '🧰' },
    build: { name: 'مجمّعاتي', desc: 'سلّم أول طلب تجميع', icon: '🖥️' },
    c100: { name: 'المحل عمر', desc: '100 زبون', icon: '👥' },
    c1000: { name: 'مزار سياحي', desc: '1000 زبون', icon: '🏟️' },
    ten: { name: 'عشرة على الأرض', desc: '10 أجهزة في المحل', icon: '🔟' },
    rep: { name: 'سمعة دهب', desc: 'تقييم 4.5 نجوم', icon: '🌟' },
    rich: { name: 'أول مية ألف', desc: '100 ألف جنيه في إيدك', icon: '💰' },
    debt: { name: 'راجل قدّ كلمته', desc: 'سدّدت سلفة خالك', icon: '🤝' },
    boss: { name: 'بقيت معلّم', desc: 'وظّفت أول عامل', icon: '👔' },
    clean: { name: 'على نضافة', desc: 'كل الألعاب أصلية', icon: '✅' },
    big: { name: 'صالة ألعاب', desc: 'وصلت لأكبر مساحة', icon: '🏬' },
    month: { name: 'شهر عدّى', desc: '30 يوم والمحل فاتح', icon: '📅' },
    wed: { name: 'مبروك يا عريس', desc: 'حققت حلم الجواز', icon: '🤵' }
  };

  CS.DATA = DATA;
})(typeof globalThis !== 'undefined' ? globalThis : window);
