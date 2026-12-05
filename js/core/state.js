/* حالة اللعبة: لعبة جديدة، الحفظ، وسجل الأحداث والرسايل والإنجازات. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const VERSION = 1;
  const State = {};
  State.VERSION = VERSION;

  State.create = (opts) => {
    opts = opts || {};
    const diff = DATA.difficulty[opts.difficulty] ? opts.difficulty : 'real';
    const D = DATA.difficulty[diff];
    const seed = opts.seed != null ? opts.seed : (Date.now() % 2147483647) | 0;

    const buffet = {};
    for (const [id, b] of Object.entries(DATA.buffet)) buffet[id] = { stock: 0, price: b.price, carried: false };
    for (const [id, n] of [['tea', 40], ['water', 8], ['chips', 12]]) buffet[id] = { stock: n, price: DATA.buffet[id].price, carried: true };

    const s = {
      v: VERSION,
      seed,
      rng: seed ^ 0x5f3759df,
      idSeq: 0,
      difficulty: diff,
      time: { minute: 9 * 60 },
      player: {
        name: (opts.name || '').trim() || 'المعلّم',
        energy: 90, food: 65, health: 92, mood: 75, family: 60, friends: 50,
        xp: 0, level: 1, activity: null, daily: {},
        /* مكانك في العالم: جوه المحل (أو قدامه) أو برّه */
        loc: 'shop', pos: null
      },
      shop: {
        name: (opts.shopName || '').trim() || 'سايبر النجوم',
        level: 1,
        open: false,
        cleanliness: 65,
        prices: Object.fromEntries(Object.entries(DATA.categories).map(([k, c]) => [k, c.def])),
        buffet,
        paper: 0,
        upgrades: { fridge: false, ac: 0, ups: false, generator: false, camera: false, sign: false, printer: false, topup: false, router: false, tv: false },
        tools: { blower: false, tester: false, spare: false, usb: false },
        internet: { plan: 'p30a', used: 0, extra: 0, active: true, warned: false },
        powerCut: false,
        policy: { autoSeat: false, credit: 'regulars', kidsSchool: 'allow', autoClose: true, empOpens: true, empRestock: true },
        marketing: [],
        kwhMonth: 0,
        acOn: false
      },
      devices: [],
      inventory: { parts: [], use: { cable: 1, battery: 1, paste: 2, controller_old: 1, controller_new: 0, stick: 0 } },
      library: {
        installed: { harb: { pirated: false }, asateer: { pirated: false }, maka3b: { pirated: true }, mamalek: { pirated: false }, kora: { pirated: true } },
        downloads: []
      },
      customers: { list: [], debts: [], served: 0, lost: 0, loyalty: {} },
      workshop: { jobs: [], orders: [], done: 0, builds: 0, comebacks: [] },
      money: { cash: D.cash, ledger: [], today: { in: {}, out: {} }, history: [], bills: [], loans: [], gam3eya: null, totalIn: 0 },
      staff: { employee: null, candidates: [], candidatesDay: -99 },
      world: { events: {}, market: { all: 1, ram: 1, gpu: 1 }, flags: {}, kidsDuringSchool: 0 },
      reputation: { score: 3.0, count: 0 },
      today: { served: 0, lost: 0, ratingSum: 0, ratings: 0 },
      inbox: [],
      decisions: [],
      log: [],
      goals: { dream: 0, achievements: {}, tutorial: {} },
      settings: { daySummary: true, pauseEvents: true },
      over: null,
      stats: { openDays: 0, openedToday: false, repairsOk: 0 }
    };

    const Dev = CS.Devices;
    const starter = [
      { cpu: 'cpu_old', mb: 'mb_old', ram: 'ram4_8', gpu: 'gpu_4', storage: 'hdd_1t', psu: 'psu_noname', case: 'case_mini', cooler: 'cool_stock', monitor: 'mon_19', periph: 'per_basic' },
      { cpu: 'cpu_old', mb: 'mb_old', ram: 'ram4_8', gpu: 'gpu_4', storage: 'ssd_256', psu: 'psu_noname', case: 'case_mini', cooler: 'cool_stock', monitor: 'mon_19', periph: 'per_basic' },
      { cpu: 'cpu_am4_apu', mb: 'mb_am4', ram: 'ram4_8', gpu: null, storage: 'ssd_256', psu: 'psu_500', case: 'case_mini', cooler: 'cool_stock', monitor: 'mon_19', periph: 'per_basic' }
    ];
    starter.forEach((parts, i) => {
      const d = Dev.makePC(s, parts, 'جهاز ' + (i + 1));
      d.condition = [68, 62, 82][i];
      d.dust = [45, 58, 22][i];
      s.devices.push(d);
    });
    const con = Dev.makeConsole(s, 'old', 'بلاي 1');
    con.condition = 74;
    s.devices.push(con);

    if (D.debt) {
      s.money.loans.push({ id: U.nextId(s, 'ln'), kind: 'uncle', name: 'سلفة خالك', total: D.debt, left: D.debt, due: 60, monthly: 0, late: 0 });
    }
    s.money.bills.push({ id: U.nextId(s, 'b'), key: 'rent-2026-12', kind: 'rent', name: 'إيجار المحل (ديسمبر)', amount: Math.round(DATA.shopLevels[1].rent * D.bills), due: Cal.dayFor(2026, 12, 5), paid: false });

    State.msg(s, {
      from: 'عم صابر', face: '👴',
      title: 'المحل بقى أمانة في رقبتك',
      body: 'مبروك يا ' + s.player.name + '! سبتلك المحل بتلات أجهزة وبلاي قديم. الأجهزة محتاجة تنضيف، وكورة وعالم المكعبات نسخ مضروبة، فخلّي بالك من المصنّفات. ادفع الإيجار قبل 5 ديسمبر، ومتخليش بطنك فاضية وإنت شغال. ربنا يوفقك.'
    });
    if (D.debt) {
      State.msg(s, { from: 'خالك مجدي', face: '🧔‍♂️', title: 'السلفة', body: 'الـ ' + U.money(D.debt) + ' اللي ساعدتك بيهم محتاجهم خلال شهرين يا حبيبي (قبل ' + Cal.info(60).short + '). سدّد على راحتك من المحفظة على الكمبيوتر.' });
    }
    State.log(s, 'استلمت مفتاح ' + s.shop.name + '. افتح المحل وابدأ!', 'info');
    return s;
  };

  /* ---------- السجل ---------- */
  State.log = (s, text, tone) => {
    s.log.unshift({ t: s.time.minute, text, tone: tone || 'info' });
    if (s.log.length > 80) s.log.length = 80;
    CS.bus.emit('log', { text, tone });
  };

  State.notify = (s, text, tone, sound) => {
    State.log(s, text, tone);
    CS.bus.emit('toast', { text, tone: tone || 'info', sound });
  };

  State.msg = (s, m) => {
    const msg = Object.assign({ id: U.nextId(s, 'm'), t: s.time.minute, read: false }, m);
    s.inbox.unshift(msg);
    if (s.inbox.length > 60) s.inbox.length = 60;
    CS.bus.emit('message', msg);
    return msg;
  };

  /* قرار محتاج اللاعب (بيوقف اللعبة لحد ما يختار) */
  State.decide = (s, d) => {
    if (s.decisions.some((x) => x.kind === d.kind && x.key === d.key)) return;
    s.decisions.push(Object.assign({ id: U.nextId(s, 'q'), t: s.time.minute }, d));
    CS.bus.emit('decision', d);
  };

  State.achieve = (s, id) => {
    if (s.goals.achievements[id] != null) return;
    const a = DATA.achievements[id];
    if (!a) return;
    s.goals.achievements[id] = s.time.minute;
    State.notify(s, a.icon + ' إنجاز: ' + a.name, 'good', 'win');
  };

  State.tut = (s, key) => {
    if (!s.goals.tutorial[key]) {
      s.goals.tutorial[key] = true;
      CS.bus.emit('tutorial', { key });
    }
  };

  State.repAdd = (s, delta) => {
    s.reputation.score = U.clamp(s.reputation.score + delta, 0.5, 5);
  };

  /* تقييم زبون يأثر على السمعة تدريجياً */
  State.rate = (s, stars, weight) => {
    const w = weight || 0.035;
    s.reputation.count++;
    s.reputation.score = U.clamp(s.reputation.score + (stars - s.reputation.score) * w, 0.5, 5);
    s.today.ratingSum += stars;
    s.today.ratings++;
    if (s.reputation.score >= 4.5 && s.reputation.count > 40) State.achieve(s, 'rep');
  };

  State.serialize = (s) => JSON.stringify(s);

  function fill(target, template) {
    for (const [k, v] of Object.entries(template)) {
      if (target[k] === undefined) target[k] = v;
      else if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') fill(target[k], v);
    }
    return target;
  }

  State.deserialize = (str) => {
    const data = JSON.parse(str);
    if (!data || typeof data !== 'object' || data.v !== VERSION || !data.time || !data.shop || !Array.isArray(data.devices)) {
      throw new Error('ملف الحفظ مش صالح');
    }
    const wasMuted = CS.bus.muted;
    CS.bus.muted = true;
    let base;
    try {
      base = State.create({ seed: data.seed, difficulty: data.difficulty });
    } finally {
      CS.bus.muted = wasMuted;
    }
    const lists = { devices: data.devices, inbox: data.inbox, log: data.log, decisions: data.decisions };
    const installed = data.library && data.library.installed;
    fill(data, base);
    Object.assign(data, lists);
    if (installed) data.library.installed = installed;
    return data;
  };

  CS.State = State;
})(typeof globalThis !== 'undefined' ? globalThis : window);
