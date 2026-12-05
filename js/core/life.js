/* حياتك: الطاقة والجوع والصحة والمزاج، الأنشطة، والموظفين. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const L = {};
  const clamp100 = (v) => U.clamp(v, 0, 100);
  const day = (s) => Cal.day(s.time.minute);

  L.playerAtShop = (s) => s.player.loc !== 'out' && !(s.player.activity && s.player.activity.away);
  L.asleep = (s) => !!(s.player.activity && s.player.activity.kind === 'sleep');

  L.apply = (s, fx) => {
    const p = s.player;
    for (const k of ['energy', 'food', 'health', 'mood', 'family', 'friends']) if (fx[k]) p[k] = clamp100(p[k] + fx[k]);
  };

  /* ---------- بدء وإنهاء الأنشطة ---------- */
  /* spec: {kind, label, min, data, away, closeShop, keepOpen} */
  L.begin = (s, spec) => {
    if (s.over) return { ok: false, msg: 'اللعبة خلصت' };
    if (s.player.activity) return { ok: false, msg: 'خلّص اللي في إيدك الأول' };
    if (spec.away && s.shop.open && !L.employeeOnDuty(s)) {
      /* ممكن تسيبه مفتوح وتتحمل المخاطرة، إلا لو هتنام */
      if (spec.closeShop) CS.Engine.close(s, 'owner');
      else if (!spec.keepOpen || spec.kind === 'sleep') return { ok: false, needsClose: true, msg: 'مفيش حد في المحل غيرك' };
    }
    const min = Math.max(1, Math.round(spec.min));
    s.player.activity = { kind: spec.kind, label: spec.label, min, left: min, data: spec.data || {}, away: !!spec.away };
    CS.bus.emit('activity', s.player.activity);
    return { ok: true };
  };

  /* مدة النوم لحد ساعة الصحيان */
  L.minutesUntil = (s, hour) => {
    const tod = Cal.tod(s.time.minute);
    let d = hour * 60 - tod;
    if (d <= 60) d += 1440;
    return d;
  };

  L.check = (s, id) => {
    const a = DATA.activities[id];
    const p = s.player;
    if (a.stock && !(s.shop.buffet[a.stock] && s.shop.buffet[a.stock].stock > 0)) {
      if (id !== 'indomie') return 'خلص من البوفيه. اشتري من المتجر';
      return 'مفيش إندومي في البوفيه';
    }
    if (a.cost && !CS.Econ.canPay(s, a.cost)) return 'محتاج ' + U.money(a.cost);
    if (a.daily && (p.daily[id] || 0) >= a.daily) return 'كفاية النهارده';
    if (id === 'doctor') {
      const t = Cal.tod(s.time.minute);
      if (t < 10 * 60 || t >= 22 * 60) return 'العيادة فاتحة من 10 الصبح لـ 10 بالليل';
    }
    if (id === 'nap' && p.energy > 80) return 'مش جايلك نوم';
    if (id === 'sleep' && p.energy > 72 && Cal.tod(s.time.minute) > 6 * 60 && Cal.tod(s.time.minute) < 20 * 60) return 'لسه بدري على النوم وإنت فايق';
    if (id === 'freelance' && !s.shop.internet.active) return 'محتاج نت';
    return null;
  };

  L.doActivity = (s, id, opts) => {
    opts = opts || {};
    const a = DATA.activities[id];
    if (!a) return { ok: false, msg: 'نشاط مش معروف' };
    if (s.player.activity) return { ok: false, msg: 'خلّص اللي في إيدك الأول' };
    const why = L.check(s, id);
    if (why) return { ok: false, msg: why };
    let min = a.min;
    let kind = 'act';
    let label = a.icon + ' ' + a.name;
    if (a.sleep) {
      kind = 'sleep';
      if (id === 'sleep') {
        min = opts.wake != null ? L.minutesUntil(s, opts.wake) : (opts.hours || 8) * 60;
        min = U.clamp(min, 60, 14 * 60);
      }
      label = id === 'sleep' ? '😴 نايم' : '🛋️ غفوة';
    }
    const r = L.begin(s, { kind, label, min, away: !!(a.away || a.sleep), closeShop: opts.closeShop, keepOpen: opts.keepOpen, data: { id, quality: a.sleep || 0 } });
    if (!r.ok) return r;
    if (a.cost) CS.Econ.spend(s, a.cost, 'food', a.name);
    if (a.stock) s.shop.buffet[a.stock].stock--;
    s.player.daily[id] = (s.player.daily[id] || 0) + 1;
    if (a.group === 'eat') CS.State.tut(s, 'eat');
    return { ok: true };
  };

  L.cancel = (s) => {
    const a = s.player.activity;
    if (!a) return { ok: false };
    const spec = a.data && DATA.activities[a.data.id];
    if (a.kind === 'sleep') {
      s.player.activity = null;
      CS.State.log(s, '⏰ صحيت بدري', 'info');
      return { ok: true };
    }
    if (a.kind === 'act' && spec && spec.away) {
      const ratio = 1 - a.left / a.min;
      const fx = {};
      for (const [k, v] of Object.entries(spec.fx)) fx[k] = v * ratio * 0.8;
      L.apply(s, fx);
      s.player.activity = null;
      CS.State.log(s, 'رجعت المحل بدري', 'info');
      return { ok: true };
    }
    return { ok: false, msg: 'مينفعش تسيبها في النص' };
  };
  L.cancellable = (a) => !!a && (a.kind === 'sleep' || (a.kind === 'act' && DATA.activities[a.data.id] && DATA.activities[a.data.id].away));

  L.finish = (s) => {
    const a = s.player.activity;
    if (!a) return;
    s.player.activity = null;
    const d = a.data || {};
    switch (a.kind) {
      case 'act': {
        const spec = DATA.activities[d.id];
        L.apply(s, spec.fx);
        if (spec.xp) CS.Workshop.addXp(s, spec.xp);
        if (spec.pay) {
          const money = U.round5(U.randRange(s, spec.pay[0], spec.pay[1]));
          CS.Econ.earn(s, money, 'side', spec.name);
          CS.State.notify(s, spec.icon + ' قبضت ' + U.money(money) + ' من شغل التصميم', 'good', 'coin');
        } else CS.State.log(s, spec.icon + ' خلصت: ' + spec.name, 'info');
        break;
      }
      case 'sleep':
        CS.State.notify(s, '☀️ صحيت. الساعة ' + Cal.timeLabel(Cal.tod(s.time.minute)), 'info', 'notify');
        CS.State.tut(s, 'sleep');
        CS.bus.emit('woke', {});
        break;
      case 'hospital':
        s.player.health = Math.max(s.player.health, 65);
        s.player.energy = Math.max(s.player.energy, 70);
        s.player.food = Math.max(s.player.food, 60);
        CS.State.notify(s, '🏥 خرجت من المستشفى. خلّي بالك من صحتك', 'warn');
        break;
      case 'clean_shop':
        s.shop.cleanliness = 100;
        CS.State.notify(s, '🧹 المحل بقى فلّة', 'good');
        CS.State.tut(s, 'clean');
        break;
      case 'clean_device': {
        const dev = s.devices.find((x) => x.id === d.deviceId);
        if (dev) {
          dev.dust = s.shop.tools.blower ? 0 : Math.min(dev.dust, 30);
          dev.condition = clamp100(dev.condition + 2);
          CS.State.notify(s, '🧽 نضّفت ' + dev.name, 'good');
        }
        CS.State.tut(s, 'clean');
        break;
      }
      case 'upgrade': {
        const dev = s.devices.find((x) => x.id === d.deviceId);
        if (dev) {
          CS.Devices.applyPart(s, dev, d.cat, d.partId);
          CS.State.notify(s, '⬆️ ' + dev.name + ' اتطوّر', 'good', 'win');
        } else CS.Workshop.stock(s, d.partId, !!d.used, 100);
        break;
      }
      case 'test': CS.Workshop.finishTest(s, d); break;
      case 'repair': CS.Workshop.finishRepair(s, d); break;
      case 'build': CS.Workshop.finishBuild(s, d); break;
      case 'shopbuild': CS.Workshop.finishShopBuild(s, d); break;
      default: break;
    }
    CS.bus.emit('activityDone', { kind: a.kind });
  };

  L.cleanShop = (s) => L.begin(s, { kind: 'clean_shop', label: '🧹 بتكنس وتمسح', min: 30 });
  L.cleanDevice = (s, id) => {
    const d = s.devices.find((x) => x.id === id);
    if (!d) return { ok: false, msg: 'الجهاز مش موجود' };
    if (d.seat) return { ok: false, msg: 'استنى الزبون يقوم' };
    return L.begin(s, { kind: 'clean_device', label: '🧽 تنضيف ' + d.name, min: s.shop.tools.blower ? 10 : 25, data: { deviceId: id } });
  };
  L.upgradeDevice = (s, id, cat, partId, uid) => {
    const d = s.devices.find((x) => x.id === id);
    if (!d || d.kind !== 'pc') return { ok: false, msg: 'الجهاز مش موجود' };
    if (d.seat) return { ok: false, msg: 'استنى الزبون يقوم' };
    if (d.fault) return { ok: false, msg: 'صلّح العطل الأول' };
    if (s.player.activity) return { ok: false, msg: 'خلّص اللي في إيدك الأول' };
    const probs = CS.Devices.upgradeProblems(d, cat, partId);
    if (probs.length) return { ok: false, msg: probs[0] };
    let used = false;
    if (uid) {
      const i = s.inventory.parts.findIndex((p) => p.uid === uid && p.id === partId);
      if (i < 0) return { ok: false, msg: 'القطعة مش في المخزن' };
      used = s.inventory.parts[i].used;
      s.inventory.parts.splice(i, 1);
    } else {
      const price = CS.Econ.partPrice(s, partId);
      if (!CS.Econ.spend(s, price, 'parts', DATA.partById[partId].name)) return { ok: false, msg: 'محتاج ' + U.money(price) };
    }
    return L.begin(s, { kind: 'upgrade', label: '⬆️ تطوير ' + d.name, min: Math.round(25 * CS.Workshop.speed(s)), data: { deviceId: id, cat, partId, used } });
  };

  /* ---------- الاحتياجات (كل دقيقة) ---------- */
  L.minute = (s) => {
    const p = s.player;
    const a = p.activity;
    const sleeping = a && a.kind === 'sleep';
    const hospital = a && a.kind === 'hospital';
    if (sleeping) {
      const q = a.data.quality || 1;
      p.energy = clamp100(p.energy + (13.5 * q) / 60);
      p.food = clamp100(p.food - 1.6 / 60);
      if (p.food > 15) p.health = clamp100(p.health + (0.55 * q) / 60);
      p.mood = clamp100(p.mood + (0.6 * q) / 60);
    } else if (!hospital) {
      p.energy = clamp100(p.energy - 4.3 / 60);
      p.food = clamp100(p.food - 4.1 / 60);
      if (s.shop.open && L.playerAtShop(s) && !L.employeeOnDuty(s)) p.mood = clamp100(p.mood - 0.45 / 60);
      else p.mood = clamp100(p.mood + ((55 - p.mood) * 0.012) / 60);
      if (p.food < 15) { p.health = clamp100(p.health - 1.1 / 60); p.mood = clamp100(p.mood - 1.4 / 60); }
      if (p.energy < 12) { p.health = clamp100(p.health - 0.7 / 60); p.mood = clamp100(p.mood - 0.9 / 60); }
      if (p.food > 50 && p.energy > 40) p.health = clamp100(p.health + 0.14 / 60);
    }

    if (a) {
      a.left--;
      if (a.left <= 0 || (sleeping && a.data.id === 'nap' && p.energy >= 100)) L.finish(s);
    }

    const now = p.activity;
    if (p.health <= 0 && (!now || now.kind !== 'hospital')) {
      L.collapse(s, 'hospital');
    } else if (p.energy <= 0 && (!now || (now.kind !== 'sleep' && now.kind !== 'hospital'))) {
      L.collapse(s, 'sleep');
    }

    const t = Cal.tod(s.time.minute);
    if (t % 120 === 0 && !sleeping) {
      if (p.energy < 18) CS.State.notify(s, '🥱 عينيك بتقفل. نام أو اشرب حاجة', 'warn');
      else if (p.food < 20) CS.State.notify(s, '🍽️ بطنك بتصوصو. كُل حاجة', 'warn');
      else if (p.health < 30) CS.State.notify(s, '🤒 صحتك في النازل. روح للدكتور', 'warn');
    }
  };

  function interrupt(s) {
    const a = s.player.activity;
    if (!a) return;
    const d = a.data || {};
    /* الشغل اللي اتقطع بيتلغي والقطع بترجع المخزن */
    if (a.kind === 'repair' && d.opt) {
      if (d.opt.key === 'new' || d.opt.key === 'used') CS.Workshop.stock(s, d.opt.item, !!d.opt.used, 100);
      if (d.opt.key === 'buyuse' || d.opt.key === 'stockuse') s.inventory.use[d.opt.item] = (s.inventory.use[d.opt.item] || 0) + 1;
      if (d.opt.key === 'inv' && d.stockItem) s.inventory.parts.push(d.stockItem);
    }
    if (a.kind === 'upgrade') CS.Workshop.stock(s, d.partId, !!d.used, 100);
    if (a.kind === 'build' || a.kind === 'shopbuild') {
      for (const id of Object.values(d.parts)) if (id && DATA.partById[id].price) CS.Workshop.stock(s, id, false, 100);
      const o = d.orderId && CS.Workshop.order(s, d.orderId);
      if (o) o.status = 'open';
    }
    s.player.activity = null;
  }

  L.collapse = (s, type) => {
    interrupt(s);
    if (s.shop.open && !L.employeeOnDuty(s)) CS.Engine.close(s, 'collapse');
    if (type === 'hospital') {
      const cost = 2500;
      CS.Econ.forcePay(s, cost, 'food', 'مصاريف المستشفى');
      s.player.activity = { kind: 'hospital', label: '🏥 في المستشفى', min: 20 * 60, left: 20 * 60, data: {}, away: true };
      s.player.health = 5;
      CS.State.notify(s, '🚑 وقعت من طولك ودخلت المستشفى', 'bad', 'error');
    } else {
      s.player.mood = clamp100(s.player.mood - 10);
      s.player.activity = { kind: 'sleep', label: '😵 نمت من التعب', min: 5 * 60, left: 5 * 60, data: { id: 'collapse', quality: 0.65 }, away: true };
      CS.State.notify(s, '😵 نمت على نفسك من التعب', 'bad', 'error');
      if (!s.shop.upgrades.camera && U.chance(s, 0.35)) CS.Events.theft(s, 'وإنت نايم');
    }
  };

  L.daily = (s, d) => {
    const p = s.player;
    p.daily = {};
    p.family = clamp100(p.family - 1.3);
    p.friends = clamp100(p.friends - 1.1);
    if (p.family < 25) {
      p.mood = clamp100(p.mood - 3);
      if (d % 4 === 0) CS.State.msg(s, { from: 'ماما', face: '👩', title: 'نسيتنا؟', body: 'بقالك كتير مش بنشوفك يا ' + p.name + '. تعالى كُل لقمة معانا.' });
    }
    if (p.friends < 20) p.mood = clamp100(p.mood - 2);
    if (d % 3 === 0 || s.staff.candidates.length === 0) L.refreshCandidates(s);
  };

  /* ---------- الموظفين ---------- */
  const EMP_NAMES = [['عم حسني', '👨‍🦳'], ['مصطفى', '🧑'], ['أحمد', '👦'], ['ماريو', '🧑‍🦱'], ['هاني', '👨'], ['وليد', '🧔'], ['دنيا', '👩'], ['عبد الله', '🧑‍🦲'], ['سامح', '👨‍🦰'], ['إيمان', '👩‍🦱']];

  L.wageNow = (s, type) => {
    const after = day(s) >= Cal.dayFor(2027, 1, 1);
    if (type === 'full') return after ? DATA.minWage.from2027 : DATA.minWage.now;
    return after ? DATA.minWage.hour2027 : DATA.minWage.hourNow;
  };

  L.refreshCandidates = (s) => {
    const pool = EMP_NAMES.slice();
    const out = [];
    for (let i = 0; i < 3; i++) {
      const [name, face] = pool.splice(Math.floor(U.rand(s) * pool.length), 1)[0];
      const type = i === 0 ? 'part' : U.chance(s, 0.5) ? 'part' : 'full';
      const skill = U.randInt(s, 1, 3);
      const honesty = U.weighted(s, [[1, 2], [2, 3], [3, 4]]);
      const premium = 1 + (skill - 1) * 0.1 + (honesty - 1) * 0.05;
      out.push({ id: U.nextId(s, 'emp'), name, face, type, skill, honesty, wage: Math.round(L.wageNow(s, type) * premium) });
    }
    s.staff.candidates = out;
    s.staff.candidatesDay = day(s);
  };

  L.REFERENCE = { 1: 'سمعته مش ولا بد', 2: 'عادي، مسمعناش عنه حاجة', 3: 'أمين وكل المنطقة تشهد له' };

  L.hire = (s, id) => {
    if (s.staff.employee) return { ok: false, msg: 'عندك موظف بالفعل' };
    const c = s.staff.candidates.find((x) => x.id === id);
    if (!c) return { ok: false, msg: 'اشتغل في مكان تاني' };
    const shift = c.type === 'full' ? [13 * 60, 22 * 60] : [16 * 60, 22 * 60];
    s.staff.employee = Object.assign({}, c, { start: shift[0], end: shift[1], paidUntil: day(s), hours: 0, mark: 0, caught: false });
    s.staff.candidates = s.staff.candidates.filter((x) => x !== c);
    CS.State.achieve(s, 'boss');
    CS.State.notify(s, '👔 ' + c.name + ' بدأ شغل معاك', 'good');
    return { ok: true };
  };
  L.fire = (s) => {
    const e = s.staff.employee;
    if (!e) return { ok: false };
    const d = day(s);
    let due = 0;
    if (e.type === 'full') due = (e.wage * Math.max(0, Math.min(30, d - e.paidUntil))) / 30;
    else due = e.hours * e.wage;
    if (due >= 1) CS.Econ.addBill(s, { kind: 'salary', name: 'حساب ' + e.name, amount: due, due: d + 3 });
    s.staff.employee = null;
    if (s.shop.open && !L.playerAtShop(s)) CS.Engine.close(s, 'noone');
    CS.State.notify(s, e.name + ' مشي من المحل', 'info');
    return { ok: true };
  };
  L.maxShift = (type) => (type === 'full' ? 10 * 60 : 7 * 60);
  L.setShift = (s, start, end) => {
    const e = s.staff.employee;
    if (!e) return { ok: false };
    start = ((start % 1440) + 1440) % 1440;
    let len = ((end - start) % 1440 + 1440) % 1440;
    len = U.clamp(len || 60, 60, L.maxShift(e.type));
    e.start = start;
    e.end = (start + len) % 1440;
    return { ok: true };
  };

  L.inShift = (e, tod) => (e.start < e.end ? tod >= e.start && tod < e.end : tod >= e.start || tod < e.end);
  L.employeeOnDuty = (s) => !!(s.staff.employee && L.inShift(s.staff.employee, Cal.tod(s.time.minute)));

  const income = (s) => (s.money.today.in.play || 0) + (s.money.today.in.buffet || 0);

  L.employeeMinute = (s) => {
    const e = s.staff.employee;
    if (!e) return;
    const tod = Cal.tod(s.time.minute);
    const on = L.inShift(e, tod);
    if (tod === e.start) {
      e.mark = income(s);
      if (s.shop.policy.empOpens && !s.shop.open && Cal.isLegalTime(s.time.minute)) {
        const r = CS.Engine.open(s, true);
        if (r.ok) CS.State.log(s, e.face + ' ' + e.name + ' فتح المحل', 'info');
      }
    }
    if (tod === e.end) {
      const collected = Math.max(0, income(s) - e.mark);
      if (e.honesty < 3 && collected > 100 && U.chance(s, e.honesty === 1 ? 0.45 : 0.12)) {
        const steal = Math.min(s.money.cash, U.round5(collected * (e.honesty === 1 ? 0.18 : 0.07)));
        if (steal > 0) {
          if (s.shop.upgrades.camera && !e.caught) {
            e.caught = true;
            CS.State.msg(s, { from: 'الكاميرا', face: '📹', title: 'شوفت التسجيل؟', body: e.name + ' ظاهر في الكاميرا وهو بيحاول ياخد ' + U.money(steal) + ' من الدرج. القرار قرارك: تمشّيه من تطبيق التوظيف، أو تديله فرصة.' });
            e.honesty = 2;
          } else if (!s.shop.upgrades.camera) {
            CS.Econ.spend(s, steal, 'other', 'فلوس ناقصة من الدرج');
            if (U.chance(s, 0.5)) CS.State.notify(s, '🤨 إيراد وردية ' + e.name + ' أقل من المفروض', 'warn');
          }
        }
      }
      if (s.shop.open && !L.playerAtShop(s)) {
        CS.Engine.close(s, 'shift');
        CS.State.log(s, e.face + ' ' + e.name + ' قفل المحل ومشي', 'info');
      }
    }
    if (!on) return;
    if (e.type === 'part') e.hours += 1 / 60;
    if (!s.shop.open) return;
    if (s.time.minute % 20 === 0) {
      for (const d of s.devices) {
        if (!d.fault || !d.fault.known || e.skill < 2) continue;
        const item = CS.Devices.fixItem(d, d.fault.id);
        if (item.type === 'use') {
          if (s.inventory.use[item.id] > 0) s.inventory.use[item.id]--;
          else if (!CS.Econ.spend(s, CS.Econ.usePrice(s, item.id), 'parts', DATA.consumables[item.id].name)) continue;
        } else if (item.type === 'part') {
          if (!CS.Econ.spend(s, CS.Econ.partPrice(s, item.id), 'parts', DATA.partById[item.id].name)) continue;
          d.parts[item.cat] = item.id;
        }
        if (d.fault.id === 'conheat') d.dust = 0;
        d.fault = null;
        s.workshop.jobs = s.workshop.jobs.filter((j) => j.deviceId !== d.id);
        CS.State.log(s, e.face + ' ' + e.name + ' صلّح ' + d.name, 'good');
        break;
      }
    }
    if (s.time.minute % 60 === 30) s.shop.cleanliness = clamp100(s.shop.cleanliness + e.skill * 2);
    if (s.shop.policy.empRestock && s.time.minute % 60 === 5) {
      for (const id of Object.keys(DATA.buffet)) {
        const b = s.shop.buffet[id];
        if (b.carried && b.stock <= 2) CS.Engine.restock(s, id, true);
      }
    }
  };

  CS.Life = L;
})(typeof globalThis !== 'undefined' ? globalThis : window);
