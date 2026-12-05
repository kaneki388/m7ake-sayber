/* الفلوس: الدخل والمصاريف، الفواتير، الكهربا بالشرائح، السلف والجمعية. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const E = {};

  E.CATS = {
    play: 'وقت اللعب', buffet: 'البوفيه', repair: 'صيانة', build: 'تجميع', print: 'طباعة وشحن', side: 'شغل إضافي', sell: 'بيع', gam3eya: 'الجمعية', loan: 'سلف', debt: 'تحصيل شكك',
    rent: 'الإيجار', power: 'الكهربا', net: 'النت', salary: 'مرتبات', food: 'أكل وحياة', parts: 'قطع غيار', devices: 'أجهزة', upgrades: 'تجهيزات', supplies: 'بضاعة', fines: 'غرامات', ads: 'دعاية', other: 'متنوع'
  };

  const diff = (s) => DATA.difficulty[s.difficulty];

  function ledger(s, amount, cat, note) {
    s.money.ledger.unshift({ t: s.time.minute, amount, cat, note: note || E.CATS[cat] || cat });
    if (s.money.ledger.length > 300) s.money.ledger.length = 300;
  }

  E.earn = (s, amount, cat, note, quiet) => {
    amount = Math.round(amount);
    if (amount <= 0) return;
    s.money.cash += amount;
    s.money.today.in[cat] = (s.money.today.in[cat] || 0) + amount;
    if (cat !== 'loan' && cat !== 'gam3eya') s.money.totalIn += amount;
    ledger(s, amount, cat, note);
    if (!quiet) CS.bus.emit('money', { amount, cat });
    if (s.money.cash >= 100000) CS.State.achieve(s, 'rich');
  };

  E.canPay = (s, amount) => s.money.cash >= Math.round(amount);

  E.spend = (s, amount, cat, note) => {
    amount = Math.round(amount);
    if (amount < 0) return false;
    if (s.money.cash < amount) return false;
    s.money.cash -= amount;
    s.money.today.out[cat] = (s.money.today.out[cat] || 0) + amount;
    if (amount) ledger(s, -amount, cat, note);
    return true;
  };

  /* مصروف إجباري: لو مفيش فلوس بتستلف من أهلك */
  E.forcePay = (s, amount, cat, note) => {
    amount = Math.round(amount);
    if (s.money.cash < amount) {
      const short = amount - Math.max(0, s.money.cash);
      E.earn(s, short, 'loan', 'سلفة من العيلة', true);
      let l = s.money.loans.find((x) => x.kind === 'family');
      if (!l) {
        l = { id: U.nextId(s, 'ln'), kind: 'family', name: 'سلفة من العيلة', total: 0, left: 0, due: Cal.day(s.time.minute) + 30, monthly: 0, late: 0 };
        s.money.loans.push(l);
      }
      l.total += short;
      l.left += short;
      s.player.family = U.clamp(s.player.family - 4, 0, 100);
      CS.State.notify(s, 'اضطريت تستلف ' + U.money(short) + ' من البيت', 'warn');
    }
    E.spend(s, amount, cat, note);
  };

  /* ---------- أسعار السوق ---------- */
  E.market = (s, cat) => {
    const m = s.world.market;
    let k = m.all;
    if (cat === 'ram' || cat === 'storage') k *= m.ram;
    if (cat === 'gpu') k *= m.gpu;
    return k;
  };
  E.partPrice = (s, id) => {
    const p = DATA.partById[id];
    return U.round5(p.price * E.market(s, p.cat));
  };
  E.usePrice = (s, id) => U.round5(DATA.consumables[id].price * s.world.market.all);
  E.usedPartPrice = (s, id) => U.round5(E.partPrice(s, id) * 0.6);

  /* ---------- الكهربا ---------- */
  E.electricityCost = (kwh) => {
    let cost = 0;
    let prev = 0;
    for (const t of DATA.tariff) {
      if (kwh <= prev) break;
      cost += (Math.min(kwh, t.upTo) - prev) * t.price;
      prev = t.upTo;
    }
    return cost;
  };

  /* ---------- الفواتير ---------- */
  E.addBill = (s, bill) => {
    if (bill.key && s.money.bills.some((b) => b.key === bill.key)) return null;
    const b = Object.assign({ id: U.nextId(s, 'b'), paid: false }, bill);
    b.amount = Math.round(b.amount);
    s.money.bills.push(b);
    return b;
  };
  E.unpaid = (s) => s.money.bills.filter((b) => !b.paid);

  E.payBill = (s, id) => {
    const b = s.money.bills.find((x) => x.id === id);
    if (!b || b.paid) return { ok: false, msg: 'الفاتورة مدفوعة' };
    if (b.kind === 'loan') {
      const r = E.payLoanBill(s, id);
      if (r.ok) CS.bus.emit('sound', { name: 'coin' });
      return r;
    }
    if (!E.spend(s, b.amount, b.kind === 'electric' ? 'power' : b.kind === 'internet' ? 'net' : b.kind, b.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    b.paid = true;
    b.paidDay = Cal.day(s.time.minute);
    if (b.kind === 'electric' && !E.unpaid(s).some((x) => x.kind === 'electric' && Cal.day(s.time.minute) - x.due > 12)) {
      if (s.shop.powerCut) CS.State.notify(s, '⚡ العداد رجع اشتغل', 'good');
      s.shop.powerCut = false;
    }
    if (b.kind === 'internet') {
      if (!s.shop.internet.active) CS.State.notify(s, '📶 النت رجع', 'good');
      s.shop.internet.active = true;
    }
    if (b.kind === 'gam3eya' && s.money.gam3eya) E.gam3eyaPaid(s);
    CS.bus.emit('sound', { name: 'coin' });
    return { ok: true };
  };

  E.monthly = (s, day) => {
    const info = Cal.info(day);
    if (info.d !== 1) return;
    const ym = info.y + '-' + info.m;
    const D = diff(s);
    const prevMonth = Cal.MONTHS[(info.m + 10) % 12];

    /* إيجار + زيادة سنوية 10% */
    const years = Math.floor(day / 365);
    const rent = DATA.shopLevels[s.shop.level].rent * D.bills * Math.pow(1.1, years);
    E.addBill(s, { key: 'rent-' + info.y + '-' + info.m, kind: 'rent', name: 'إيجار المحل (' + Cal.MONTHS[info.m - 1] + ')', amount: U.round50(rent), due: day + 4 });

    if (s.shop.kwhMonth > 0.5) {
      const amount = (E.electricityCost(s.shop.kwhMonth) + DATA.electricityFee) * D.bills;
      E.addBill(s, { key: 'el-' + ym, kind: 'electric', name: 'كهربا ' + prevMonth + ' (' + Math.round(s.shop.kwhMonth) + ' ك.و.س)', amount, due: day + 9 });
      s.shop.kwhMonth = 0;
    }

    const plan = DATA.internet[s.shop.internet.plan];
    s.shop.internet.used = 0;
    s.shop.internet.extra = 0;
    s.shop.internet.warned = false;
    E.addBill(s, { key: 'net-' + ym, kind: 'internet', name: 'اشتراك النت (' + plan.name + ')', amount: plan.price * D.bills, due: day + 4 });

    const emp = s.staff.employee;
    if (emp && emp.type === 'full') {
      const days = Math.min(30, day - emp.paidUntil);
      if (days > 0) {
        E.addBill(s, { key: 'sal-' + ym, kind: 'salary', name: 'مرتب ' + emp.name + ' (' + prevMonth + ')', amount: (emp.wage * days) / 30, due: day + 3 });
        emp.paidUntil = day;
      }
    }

    const g = s.money.gam3eya;
    if (g) {
      const pending = E.unpaid(s).filter((b) => b.kind === 'gam3eya').length;
      if (g.month + pending < g.months) {
        E.addBill(s, { key: 'gm-' + ym, kind: 'gam3eya', name: 'قسط الجمعية (' + (g.month + pending + 1) + ' من ' + g.months + ')', amount: g.monthly, due: day + 5 });
      }
    }

    for (const l of s.money.loans) {
      if (l.kind === 'finance' && l.left > 0) {
        E.addBill(s, { key: 'fin-' + l.id + '-' + ym, kind: 'loan', loan: l.id, name: 'قسط القرض', amount: Math.min(l.monthly, l.left), due: day + 6 });
      }
    }
  };

  E.weekly = (s, day) => {
    const wd = Cal.info(day).wd;
    if (wd === 6) {
      const amount = U.round5(350 * diff(s).bills);
      if (E.spend(s, amount, 'food', 'مصاريفك الشخصية (موبايل ومواصلات)')) CS.State.log(s, 'دفعت مصاريف الأسبوع الشخصية ' + U.money(amount), 'info');
      else s.player.mood = U.clamp(s.player.mood - 5, 0, 100);
    }
    const emp = s.staff.employee;
    if (emp && emp.type === 'part' && wd === 4 && emp.hours > 0) {
      E.addBill(s, { key: 'sal-w' + day, kind: 'salary', name: 'أجرة ' + emp.name + ' (' + Math.round(emp.hours) + ' ساعة)', amount: emp.hours * emp.wage, due: day + 2 });
      emp.hours = 0;
    }
  };

  E.checkOverdue = (s, day) => {
    for (const b of E.unpaid(s)) {
      const late = day - b.due;
      if (late <= 0) continue;
      if (late === 1) CS.State.notify(s, '⏰ ' + b.name + ' متأخرة', 'warn', 'error');
      if (b.kind === 'rent') {
        if (late === 12) CS.State.msg(s, { from: 'الحاج صاحب العقار', face: '🧓', title: 'الإيجار يا بني', body: 'عدّى ميعاد الإيجار من بدري. قدامك أسبوعين ومحتاج المبلغ كامل، وإلا هضطر أقفل المحل.' });
        if (late >= 26) E.gameOver(s, 'صاحب العقار قفل المحل بعد ما الإيجار اتأخر شهر.');
      }
      if (b.kind === 'electric' && late > 12 && !s.shop.powerCut) {
        s.shop.powerCut = true;
        s.shop.open = false;
        CS.State.notify(s, '🔌 شركة الكهربا شالت العداد! ادفع الفاتورة المتأخرة', 'bad', 'error');
      }
      if (b.kind === 'internet' && late >= 2 && s.shop.internet.active) {
        s.shop.internet.active = false;
        CS.State.notify(s, '📵 النت اتفصل عشان الاشتراك متدفعش', 'bad', 'error');
      }
      if (b.kind === 'salary' && late >= 7 && s.staff.employee) {
        CS.State.notify(s, '🚶 ' + s.staff.employee.name + ' ساب الشغل عشان مرتبه اتأخر', 'bad', 'error');
        s.staff.employee = null;
        CS.State.repAdd(s, -0.15);
      }
      if (b.kind === 'gam3eya' && late >= 10 && s.money.gam3eya) E.gam3eyaFail(s);
    }
    for (const l of s.money.loans) {
      if (l.left > 0 && (l.kind === 'uncle' || l.kind === 'family') && day > l.due) {
        l.late++;
        if (l.late % 7 === 1) {
          s.player.family = U.clamp(s.player.family - 8, 0, 100);
          s.player.mood = U.clamp(s.player.mood - 6, 0, 100);
          CS.State.msg(s, { from: l.kind === 'uncle' ? 'خالك مجدي' : 'ماما', face: l.kind === 'uncle' ? '🧔‍♂️' : '👩', title: 'فين الفلوس؟', body: 'مستنيين منك ' + U.money(l.left) + '. كلمتك كلمة ولا إيه؟' });
        }
      }
    }
    /* نمسح الفواتير القديمة المدفوعة */
    s.money.bills = s.money.bills.filter((b) => !b.paid || day - b.paidDay < 40);
  };

  E.gameOver = (s, reason) => {
    if (s.over) return;
    s.over = { reason, day: Cal.day(s.time.minute) };
    s.shop.open = false;
    CS.bus.emit('gameover', s.over);
  };

  /* ---------- السلف والقروض ---------- */
  E.payLoan = (s, id, amount) => {
    const l = s.money.loans.find((x) => x.id === id);
    if (!l || l.left <= 0) return { ok: false, msg: 'مفيش حاجة تتدفع' };
    amount = Math.min(Math.round(amount), l.left);
    if (!E.spend(s, amount, 'loan', 'سداد ' + l.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    l.left -= amount;
    if (l.kind === 'finance') {
      for (const b of E.unpaid(s)) {
        if (b.loan === l.id) {
          if (l.left <= 0 || amount >= b.amount) { b.paid = true; b.paidDay = Cal.day(s.time.minute); }
          else b.amount -= amount;
        }
      }
    }
    if (l.left <= 0) {
      if (l.kind === 'uncle') {
        CS.State.achieve(s, 'debt');
        s.player.family = U.clamp(s.player.family + 15, 0, 100);
        s.player.mood = U.clamp(s.player.mood + 10, 0, 100);
        CS.State.msg(s, { from: 'خالك مجدي', face: '🧔‍♂️', title: 'عاش', body: 'وصلتني الفلوس. راجل ابن أصول، والله لو احتجت حاجة أنا موجود.' });
      }
      s.money.loans = s.money.loans.filter((x) => x !== l);
    }
    return { ok: true };
  };

  E.payLoanBill = (s, billId) => {
    const b = s.money.bills.find((x) => x.id === billId);
    if (!b || b.paid) return { ok: false, msg: 'الفاتورة مدفوعة' };
    return E.payLoan(s, b.loan, b.amount);
  };

  E.FINANCE = { amount: 20000, total: 24600, months: 6 };
  E.takeFinance = (s) => {
    if (s.money.loans.some((l) => l.kind === 'finance')) return { ok: false, msg: 'عندك قرض شغال بالفعل' };
    const f = E.FINANCE;
    s.money.loans.push({ id: U.nextId(s, 'ln'), kind: 'finance', name: 'قرض المشروعات الصغيرة', total: f.total, left: f.total, monthly: Math.ceil(f.total / f.months), due: Cal.day(s.time.minute) + 200, late: 0 });
    E.earn(s, f.amount, 'loan', 'قرض المشروعات الصغيرة');
    return { ok: true };
  };

  /* ---------- الجمعية ---------- */
  E.GAM3EYA = { monthly: 2000, months: 10 };
  E.joinGam3eya = (s, turn) => {
    if (s.money.gam3eya) return { ok: false, msg: 'إنت في جمعية بالفعل' };
    const g = E.GAM3EYA;
    if (!E.spend(s, g.monthly, 'gam3eya', 'أول قسط في الجمعية')) return { ok: false, msg: 'محتاج ' + U.money(g.monthly) + ' للقسط الأول' };
    s.money.gam3eya = { monthly: g.monthly, months: g.months, turn: U.clamp(turn, 2, 10), month: 1, got: false };
    CS.State.notify(s, 'دخلت الجمعية. دورك في الشهر رقم ' + s.money.gam3eya.turn, 'good');
    return { ok: true };
  };
  E.gam3eyaPaid = (s) => {
    const g = s.money.gam3eya;
    g.month++;
    if (!g.got && g.month >= g.turn) {
      g.got = true;
      const total = g.monthly * g.months;
      E.earn(s, total, 'gam3eya', 'قبض الجمعية');
      s.player.mood = U.clamp(s.player.mood + 12, 0, 100);
      CS.State.notify(s, '🎊 قبضت الجمعية: ' + U.money(total), 'good', 'win');
    }
    if (g.month >= g.months) {
      s.money.gam3eya = null;
      CS.State.notify(s, 'الجمعية خلصت وإنت دافع كل أقساطك', 'good');
    }
  };
  E.gam3eyaFail = (s) => {
    const g = s.money.gam3eya;
    if (!g) return;
    s.money.bills = s.money.bills.filter((b) => b.kind !== 'gam3eya' || b.paid);
    s.money.gam3eya = null;
    s.player.friends = U.clamp(s.player.friends - 25, 0, 100);
    CS.State.repAdd(s, -0.2);
    if (g.got) {
      const owed = (g.months - g.month) * g.monthly;
      s.money.loans.push({ id: U.nextId(s, 'ln'), kind: 'family', name: 'باقي الجمعية', total: owed, left: owed, due: Cal.day(s.time.minute) + 20, monthly: 0, late: 0 });
    } else {
      E.earn(s, Math.round(g.month * g.monthly * 0.8), 'gam3eya', 'رجّعولك اللي دفعته ناقص');
    }
    CS.State.notify(s, 'اتأخرت على الجمعية وخرجوك منها، والشلة زعلانة', 'bad', 'error');
  };

  /* ---------- نهاية اليوم ---------- */
  E.closeDay = (s, day) => {
    const inc = Object.values(s.money.today.in).reduce((a, b) => a + b, 0) - (s.money.today.in.loan || 0) - (s.money.today.in.gam3eya || 0);
    const out = Object.values(s.money.today.out).reduce((a, b) => a + b, 0) - (s.money.today.out.loan || 0) - (s.money.today.out.gam3eya || 0);
    const rec = {
      day,
      in: inc,
      out,
      cats: { in: s.money.today.in, out: s.money.today.out },
      served: s.today.served,
      lost: s.today.lost,
      rating: s.today.ratings ? s.today.ratingSum / s.today.ratings : null,
      cash: s.money.cash
    };
    s.money.history.push(rec);
    if (s.money.history.length > 60) s.money.history.shift();
    s.money.today = { in: {}, out: {} };
    s.today = { served: 0, lost: 0, ratingSum: 0, ratings: 0 };
    return rec;
  };

  CS.Econ = E;
})(typeof globalThis !== 'undefined' ? globalThis : window);
