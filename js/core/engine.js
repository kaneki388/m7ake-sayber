/* المحرك: الوقت دقيقة بدقيقة، وفتح وقفل المحل، والنت والحرارة والكهربا. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const En = {};

  En.outdoor = (s) => Cal.outdoorTemp(s, s.time.minute);

  En.insideTemp = (s) => {
    const out = En.outdoor(s);
    const busy = s.devices.reduce((a, d) => a + (d.seat ? 1 : 0), 0);
    let t = out + busy * 0.35;
    const power = !CS.Events.powerDown(s);
    if (s.shop.open && power && s.shop.upgrades.ac && out > 25) t = Math.max(23.5, t - 7.5 * s.shop.upgrades.ac);
    else if (power && s.shop.open && out > 26) t -= 1.2;
    if (out < 18) t = Math.max(t, 19);
    return Math.round(t * 10) / 10;
  };

  /* سرعة التنزيل بالجيجا في الدقيقة */
  En.netUp = (s) => s.shop.internet.active && !CS.Events.isActive(s, 'netdown') && !s.shop.powerCut;
  En.quotaLeft = (s) => DATA.internet[s.shop.internet.plan].quota + s.shop.internet.extra - s.shop.internet.used;
  En.onlinePlayers = (s) => s.customers.list.filter((c) => c.state === 'play' && DATA.gameById[c.game] && DATA.gameById[c.game].online).length;

  En.netQuality = (s) => {
    if (!En.netUp(s)) return 0;
    if (En.quotaLeft(s) <= 0) return 0.18;
    const plan = DATA.internet[s.shop.internet.plan];
    const n = En.onlinePlayers(s) + (s.library.downloads.length ? 4 : 0);
    const per = (plan.mbps * (s.shop.upgrades.router ? 1.4 : 1)) / Math.max(1, n);
    return U.clamp(per / 4.6, 0.15, 1);
  };

  function useQuota(s, gb) {
    const net = s.shop.internet;
    net.used += gb;
    const left = En.quotaLeft(s);
    const plan = DATA.internet[net.plan];
    if (!net.warned && left < plan.quota * 0.1 && left > 0) {
      net.warned = true;
      CS.State.notify(s, '📶 باقة النت قربت تخلص (' + Math.round(left) + ' جيجا)', 'warn', 'notify');
    }
    if (left <= 0 && left + gb > 0) CS.State.notify(s, '📵 الباقة خلصت! اشتري جيجات إضافية من «إدارة المحل»', 'bad', 'error');
  }

  function downloads(s) {
    const q = s.library.downloads;
    if (!q.length || !En.netUp(s) || En.quotaLeft(s) <= 0 || CS.Events.powerDown(s)) return;
    const d = q[0];
    const plan = DATA.internet[s.shop.internet.plan];
    const busy = s.shop.open ? 0.6 : 1;
    const rate = Math.min(d.left, plan.mbps * 0.0066 * busy);
    d.left -= rate;
    useQuota(s, rate);
    if (d.left <= 0.001) {
      q.shift();
      if (!d.update) s.library.installed[d.id] = { pirated: d.pirated };
      CS.State.notify(s, '✅ ' + (d.update ? 'تحديث ' : '') + DATA.gameById[d.id].name + (d.update ? ' نزل' : ' اتثبتت على الأجهزة'), 'good', 'notify');
    }
  }

  function electricity(s) {
    if (CS.Events.powerDown(s) || (CS.Events.isActive(s, 'blackout'))) return;
    let w = 0;
    if (s.shop.upgrades.fridge) w += 120;
    if (s.shop.open) {
      for (const d of s.devices) if (!d.fault) w += CS.Devices.watts(d, !!d.seat);
      w += 180 + 12;
      const out = En.outdoor(s);
      if (s.shop.upgrades.ac && out > 25) w += 1500 * s.shop.upgrades.ac;
      else if (out > 24) w += 160;
      if (s.shop.upgrades.sign && (Cal.tod(s.time.minute) >= 17 * 60 || Cal.tod(s.time.minute) < 6 * 60)) w += 90;
      if (s.shop.upgrades.tv) w += 110;
    }
    s.shop.kwhMonth += w / 60000;
  }

  /* ---------- فتح وقفل ---------- */
  En.canOpen = (s) => {
    if (s.over) return 'اللعبة خلصت';
    if (s.shop.powerCut) return 'العداد متشال. ادفع فاتورة الكهربا الأول';
    if (!CS.Life.playerAtShop(s) && !CS.Life.employeeOnDuty(s)) return 'مفيش حد في المحل';
    return null;
  };
  En.open = (s, byStaff) => {
    if (s.shop.open) return { ok: true };
    const why = En.canOpen(s);
    if (why && !(byStaff && why === 'مفيش حد في المحل')) return { ok: false, msg: why };
    s.shop.open = true;
    s.world.flags.openSince = s.time.minute;
    if (!s.stats.openedToday) { s.stats.openedToday = true; s.stats.openDays++; }
    CS.State.tut(s, 'open');
    CS.bus.emit('shop', { open: true });
    if (!Cal.isLegalTime(s.time.minute)) CS.State.notify(s, '🚨 دلوقتي خارج مواعيد الفتح الرسمية', 'warn');
    return { ok: true };
  };
  En.close = (s, reason) => {
    if (!s.shop.open) return { ok: true };
    CS.Customers.clearAll(s, 'closing');
    s.shop.open = false;
    CS.bus.emit('shop', { open: false, reason });
    return { ok: true };
  };

  /* ---------- مشتريات المحل ---------- */
  En.restockPrice = (s, id) => U.round5(DATA.buffet[id].cost * s.world.market.all);
  En.restock = (s, id, quiet) => {
    const b = DATA.buffet[id];
    if (!CS.Econ.spend(s, En.restockPrice(s, id), 'supplies', b.name + ' ×' + b.pack)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.buffet[id].stock += b.pack;
    s.shop.buffet[id].carried = true;
    CS.State.tut(s, 'buffet');
    if (quiet) CS.State.log(s, b.icon + ' الموظف جاب ' + b.name, 'info');
    return { ok: true };
  };
  En.PAPER = { sheets: 500, price: 190 };
  En.buyPaper = (s) => {
    if (!CS.Econ.spend(s, En.PAPER.price, 'supplies', 'رزمة ورق')) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.paper += En.PAPER.sheets;
    return { ok: true };
  };
  En.upgradePrice = (s, id) => U.round50(DATA.upgrades[id].price * s.world.market.all);
  En.buyUpgrade = (s, id) => {
    const u = DATA.upgrades[id];
    const have = Number(s.shop.upgrades[id]) || 0;
    if (have >= (u.max || 1)) return { ok: false, msg: 'عندك منه خلاص' };
    if (!CS.Econ.spend(s, En.upgradePrice(s, id), 'upgrades', u.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.upgrades[id] = id === 'ac' ? have + 1 : true;
    if (id === 'printer' && s.shop.paper === 0) s.shop.paper = 100;
    CS.State.notify(s, u.icon + ' ركّبت ' + u.name, 'good', 'win');
    return { ok: true };
  };
  En.buyTool = (s, id) => {
    const t = DATA.tools[id];
    if (s.shop.tools[id]) return { ok: false, msg: 'عندك منه خلاص' };
    if (!CS.Econ.spend(s, t.price, 'upgrades', t.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.tools[id] = true;
    return { ok: true, msg: 'اشتريت ' + t.name };
  };
  En.expand = (s) => {
    const next = DATA.shopLevels[s.shop.level + 1];
    if (!next) return { ok: false, msg: 'ده أكبر حجم' };
    if (!CS.Econ.spend(s, next.cost, 'upgrades', 'توسيع المحل')) return { ok: false, msg: 'محتاج ' + U.money(next.cost) };
    s.shop.level++;
    CS.State.notify(s, '🏗️ المحل بقى «' + next.name + '» بـ ' + next.slots + ' مكان', 'good', 'win');
    if (s.shop.level === DATA.shopLevels.length - 1) CS.State.achieve(s, 'big');
    return { ok: true };
  };
  En.setPlan = (s, planId) => {
    const plan = DATA.internet[planId];
    const cur = DATA.internet[s.shop.internet.plan];
    if (planId === s.shop.internet.plan) return { ok: false, msg: 'دي باقتك الحالية' };
    const day = Cal.day(s.time.minute);
    const info = Cal.info(day);
    const daysInMonth = new Date(Date.UTC(info.y, info.m, 0)).getUTCDate();
    const rest = (daysInMonth - info.d + 1) / daysInMonth;
    const diffPrice = Math.max(0, Math.round((plan.price - cur.price) * rest));
    if (diffPrice && !CS.Econ.spend(s, diffPrice, 'net', 'ترقية الباقة')) return { ok: false, msg: 'محتاج ' + U.money(diffPrice) + ' فرق الترقية' };
    s.shop.internet.plan = planId;
    s.shop.internet.warned = false;
    return { ok: true, msg: 'الباقة اتغيرت' + (diffPrice ? ' ودفعت الفرق ' + U.money(diffPrice) : '') };
  };
  En.topup = (s) => {
    const t = DATA.quotaTopup;
    if (!s.shop.internet.active) return { ok: false, msg: 'النت مفصول. ادفع الاشتراك الأول' };
    if (!CS.Econ.spend(s, t.price, 'net', t.gb + ' جيجا إضافية')) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.internet.extra += t.gb;
    s.shop.internet.warned = false;
    return { ok: true, msg: 'اتضاف ' + t.gb + ' جيجا' };
  };

  /* ---------- مكتبة الألعاب ---------- */
  En.install = (s, gameId, pirated) => {
    const g = DATA.gameById[gameId];
    const day = Cal.day(s.time.minute);
    if (g.releaseDay && day < g.releaseDay) return { ok: false, msg: 'اللعبة لسه منزلتش' };
    if (s.library.installed[gameId]) return { ok: false, msg: 'متثبتة بالفعل' };
    if (s.library.downloads.some((x) => x.id === gameId)) return { ok: false, msg: 'بتنزل دلوقتي' };
    s.library.owned = s.library.owned || {};
    const license = g.license && !pirated && !s.library.owned[gameId] ? U.round5(g.license * s.world.market.all) : 0;
    if (license && !CS.Econ.spend(s, license, 'upgrades', 'نسخة أصلية: ' + g.name)) return { ok: false, msg: 'محتاج ' + U.money(license) };
    if (license) s.library.owned[gameId] = true;
    s.library.downloads.push({ id: gameId, left: g.size, size: g.size, pirated: !!pirated && !!g.license, update: false });
    return { ok: true, msg: 'بدأ التنزيل (' + g.size + ' جيجا)' };
  };
  En.licenseGame = (s, gameId) => {
    const g = DATA.gameById[gameId];
    const inst = s.library.installed[gameId];
    if (!inst || !inst.pirated) return { ok: false, msg: 'النسخة أصلية بالفعل' };
    const price = U.round5(g.license * s.world.market.all);
    if (!CS.Econ.spend(s, price, 'upgrades', 'نسخة أصلية: ' + g.name)) return { ok: false, msg: 'محتاج ' + U.money(price) };
    inst.pirated = false;
    s.library.owned = s.library.owned || {};
    s.library.owned[gameId] = true;
    if (!CS.Devices.pirated(s) && Object.keys(s.library.installed).length >= 5) CS.State.achieve(s, 'clean');
    return { ok: true, msg: g.name + ' بقت أصلية' };
  };
  En.uninstall = (s, gameId) => {
    if (s.customers.list.some((c) => c.state === 'play' && c.game === gameId)) return { ok: false, msg: 'فيه حد بيلعبها دلوقتي' };
    delete s.library.installed[gameId];
    s.library.downloads = s.library.downloads.filter((x) => x.id !== gameId);
    return { ok: true, msg: 'اتمسحت' };
  };

  /* ---------- اليوم الجديد ---------- */
  function newDay(s, day) {
    const rec = CS.Econ.closeDay(s, day - 1);
    s.stats.openedToday = false;
    if (s.shop.open) { s.stats.openedToday = true; s.stats.openDays++; }
    CS.Econ.monthly(s, day);
    CS.Econ.weekly(s, day);
    CS.Econ.checkOverdue(s, day);
    CS.Customers.dailyDebts(s, day);
    CS.Workshop.daily(s, day);
    CS.Life.daily(s, day);
    CS.Events.daily(s, day);
    CS.bus.emit('newday', rec);
  }

  /* المحل مفتوح ومفيش حد فيه: ممكن حاجة تتسرق */
  function unattended(s) {
    const f = s.world.flags;
    if (!s.shop.open || CS.Life.playerAtShop(s) || CS.Life.employeeOnDuty(s)) {
      f.alone = 0;
      return;
    }
    f.alone = (f.alone || 0) + 1;
    if (f.alone % 10 !== 0) return;
    const risk = (s.shop.upgrades.camera ? 0.006 : 0.045) * DATA.difficulty[s.difficulty].events * (f.alone > 60 ? 1.6 : 1);
    if (U.chance(s, risk)) {
      CS.Events.theft(s, 'والمحل مفتوح من غير حد،');
      CS.State.notify(s, '🕵️ حاجة اتسرقت من المحل وإنت مش فيه', 'bad', 'error');
      f.alone = 0;
    }
  }

  /* لمّ زبالة من على الأرض */
  En.pickLitter = (s) => {
    s.shop.cleanliness = U.clamp(s.shop.cleanliness + 6, 0, 100);
    if (s.shop.cleanliness >= 90) CS.State.tut(s, 'clean');
    return { ok: true };
  };

  /* ---------- دقيقة واحدة ---------- */
  En.tick = (s) => {
    if (s.over) return;
    s.time.minute++;
    const m = s.time.minute;
    const tod = Cal.tod(m);
    if (tod === 0) newDay(s, Cal.day(m));

    if (s.shop.open && s.shop.policy.autoClose && !Cal.isLegalTime(m) && Cal.isLegalTime(m - 1)) {
      En.close(s, 'law');
      CS.State.notify(s, '🔒 المحل اتقفل في الميعاد الرسمي', 'info', 'notify');
    }

    CS.Events.minute(s);
    CS.Life.employeeMinute(s);
    CS.Life.minute(s);
    unattended(s);
    CS.Customers.minute(s);
    CS.Customers.maybeSpawn(s);

    for (const c of s.customers.list) {
      if (c.state === 'play' && DATA.gameById[c.game].online && En.netUp(s)) useQuota(s, 0.0022);
    }
    downloads(s);
    electricity(s);

    if (tod % 60 === 0) {
      if (s.shop.open) {
        for (const d of s.devices) CS.Devices.hourly(s, d);
        s.shop.cleanliness = U.clamp(s.shop.cleanliness - 0.45, 0, 100);
      }
      CS.Events.hourly(s);
      CS.Workshop.hourly(s);
    }
    if (s.money.cash >= 100000) CS.State.achieve(s, 'rich');
  };

  En.advance = (s, n) => {
    for (let i = 0; i < n && !s.over; i++) En.tick(s);
  };

  /* تعدية النشاط الحالي لحد ما يخلص أو يحصل حاجة محتاجة قرار */
  En.skipActivity = (s) => {
    const a = s.player.activity;
    if (!a) return 0;
    let n = 0;
    while (s.player.activity === a && !s.decisions.length && !s.over && n < 2000) {
      En.tick(s);
      n++;
    }
    return n;
  };

  CS.Engine = En;
})(typeof globalThis !== 'undefined' ? globalThis : window);
