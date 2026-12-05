/* الأحداث: قطع النور والنت، الأسعار، الرقابة، المواسم، القرارات، والأهداف. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;
  const DATA = CS.DATA;
  const Cal = CS.Cal;

  const Ev = {};
  const day = (s) => Cal.day(s.time.minute);
  const diff = (s) => DATA.difficulty[s.difficulty];
  const msg = (s, from, face, title, body) => CS.State.msg(s, { from, face, title, body });

  Ev.NAMES = {
    blackout: '🔌 النور قاطع', netdown: '📵 النت واقع', heatwave: '🥵 موجة حر', match: '📺 ماتش مهم', competitor: '🏪 منافس في الشارع',
    ramcrisis: '📈 الرامات غالية', gpudeal: '📉 عروض كروت شاشة', tournament: '🏆 بطولة في المحل'
  };

  Ev.isActive = (s, id) => !!(s.world.events[id] && s.world.events[id].until > s.time.minute);
  Ev.active = (s) => Object.keys(s.world.events).filter((id) => Ev.isActive(s, id));

  Ev.start = (s, id, minutes, data) => {
    s.world.events[id] = { until: s.time.minute + minutes, data: data || {} };
    CS.bus.emit('event', { id });
  };

  Ev.powerDown = (s) => {
    if (s.shop.powerCut) return true;
    if (!Ev.isActive(s, 'blackout')) return false;
    const d = s.world.events.blackout.data;
    if (d.gen) return false;
    if (d.upsUntil && s.time.minute < d.upsUntil) return false;
    return true;
  };

  function schedule(s, at, id, data) {
    s.world.flags.sched = s.world.flags.sched || [];
    s.world.flags.sched.push({ at, id, data: data || {} });
  }

  /* ---------- تنفيذ الأحداث المجدولة ---------- */
  Ev.fire = (s, id, data) => {
    switch (id) {
      case 'blackout': {
        const dur = data.min || U.randInt(s, 30, 110);
        const gen = !!s.shop.upgrades.generator && s.shop.open;
        const ups = !!s.shop.upgrades.ups;
        Ev.start(s, 'blackout', dur, { gen, upsUntil: ups && !gen ? s.time.minute + 30 : 0, cleared: false });
        if (gen) CS.State.notify(s, '⛽ النور قطع والمولّد اشتغل', 'warn', 'notify');
        else if (ups) CS.State.notify(s, '🔋 النور قطع! الـ UPS مديك نص ساعة', 'warn', 'error');
        else {
          CS.State.notify(s, '🔌 النور قطع!', 'bad', 'error');
          if (s.shop.open) {
            CS.Customers.clearAll(s, 'power');
            for (const d of s.devices) {
              if (d.kind !== 'pc' || d.fault) continue;
              const psu = DATA.partById[d.parts.psu];
              if (psu && psu.quality < 0.6 && U.chance(s, 0.1)) CS.Devices.breakDevice(s, d, 'psu');
              else if (U.chance(s, 0.025)) CS.Devices.breakDevice(s, d, 'windows');
            }
          }
        }
        break;
      }
      case 'netdown':
        Ev.start(s, 'netdown', data.min || U.randInt(s, 45, 170), {});
        CS.State.notify(s, '📵 النت وقع في المنطقة كلها', 'bad', 'error');
        break;
      case 'match':
        Ev.start(s, 'match', 125, {});
        CS.State.notify(s, s.shop.upgrades.tv ? '⚽ الماتش بدأ والناس متجمعة على الشاشة' : '⚽ الماتش بدأ والناس كلها على القهوة', 'info', 'notify');
        break;
      case 'raid': {
        const pirated = Object.entries(s.library.installed).filter(([, v]) => v.pirated);
        if (!pirated.length) break;
        if (!s.shop.open) { CS.State.log(s, '👮 عربية المصنّفات عدّت والمحل مقفول', 'info'); break; }
        const fine = U.round50((1800 + 600 * pirated.length) * diff(s).bills);
        for (const [gid] of pirated) delete s.library.installed[gid];
        CS.Econ.forcePay(s, fine, 'fines', 'غرامة المصنّفات');
        CS.State.repAdd(s, -0.12);
        msg(s, 'المصنّفات', '👮', 'محضر نسخ مقلّدة', 'اتعمل محضر بالنسخ المضروبة واتمسحت من الأجهزة. الغرامة ' + U.money(fine) + '. اشتري النسخ الأصلية من تطبيق الألعاب.');
        CS.State.notify(s, '👮 حملة مصنّفات! غرامة ' + U.money(fine), 'bad', 'error');
        break;
      }
      case 'decision': {
        /* القرارات بتيجي بالنهار وإنت فاضي */
        if (s.decisions.length) break;
        if (s.player.activity) {
          if (Cal.tod(s.time.minute) < 21 * 60) schedule(s, s.time.minute + 60, 'decision');
          break;
        }
        Ev.randomDecision(s, day(s));
        break;
      }
      default: break;
    }
  };

  function onEnd(s, id, ev) {
    if (id === 'blackout') CS.State.notify(s, '💡 النور رجع', 'good', 'notify');
    if (id === 'netdown') CS.State.notify(s, '📶 النت رجع', 'good', 'notify');
    if (id === 'ramcrisis') { s.world.market.ram = 1; msg(s, 'أخبار السوق', '📰', 'أزمة الرامات هديت', 'أسعار الرامات والـ SSD رجعت لطبيعتها.'); }
    if (id === 'gpudeal') s.world.market.gpu = 1;
    if (id === 'tournament') {
      const fees = ev.data.fees || 0;
      CS.Econ.earn(s, fees, 'play', 'اشتراكات البطولة');
      CS.State.repAdd(s, 0.08);
      CS.State.notify(s, '🏆 البطولة خلصت. الاشتراكات ' + U.money(fees), 'good', 'win');
    }
  }

  Ev.minute = (s) => {
    const m = s.time.minute;
    const sched = s.world.flags.sched;
    if (sched && sched.length) {
      const due = sched.filter((e) => e.at <= m);
      if (due.length) {
        s.world.flags.sched = sched.filter((e) => e.at > m);
        for (const e of due) if (m - e.at < 5) Ev.fire(s, e.id, e.data);
      }
    }
    for (const [id, ev] of Object.entries(s.world.events)) {
      if (ev.until <= m) {
        delete s.world.events[id];
        onEnd(s, id, ev);
      }
    }
    const bo = s.world.events.blackout;
    if (bo) {
      if (bo.data.upsUntil && m >= bo.data.upsUntil && !bo.data.cleared) {
        bo.data.cleared = true;
        CS.State.notify(s, '🪫 الـ UPS فصل', 'bad', 'error');
        CS.Customers.clearAll(s, 'power');
      }
      if (bo.data.gen && s.shop.open) {
        if (!CS.Econ.spend(s, 1, 'power', 'بنزين المولّد')) {
          bo.data.gen = false;
          CS.Customers.clearAll(s, 'power');
        }
      }
    }
    if (Ev.isActive(s, 'match') && s.shop.upgrades.tv && s.shop.open && U.chance(s, 0.14)) {
      const items = ['tea', 'soda', 'chips', 'water'].filter((k) => s.shop.buffet[k].stock > 0);
      if (items.length) {
        const k = U.pick(s, items);
        s.shop.buffet[k].stock--;
        CS.Econ.earn(s, s.shop.buffet[k].price, 'buffet', 'مشاهدين الماتش', true);
      }
    }
  };

  Ev.theft = (s, when) => {
    const pcs = s.devices.filter((d) => !d.fault && !d.seat);
    if (pcs.length && U.chance(s, 0.65)) {
      const d = U.pick(s, pcs);
      CS.Devices.breakDevice(s, d, d.kind === 'pc' ? 'periph' : 'drift', true);
      d.fault.symptom = d.kind === 'pc' ? 'السماعة والماوس اتسرقوا' : 'الدراع اتسرق';
      msg(s, 'الجيران', '🕵️', 'حاجة ناقصة', when + ' حد خد ملحقات ' + d.name + '. كاميرات المراقبة كانت هتمنع ده.');
    } else {
      const cash = Math.min(s.money.cash, U.randInt(s, 2, 8) * 50);
      if (cash > 0) {
        CS.Econ.spend(s, cash, 'other', 'فلوس اتسرقت');
        msg(s, 'الجيران', '🕵️', 'الدرج اتفتح', when + ' اتسرق من الدرج ' + U.money(cash) + '.');
      }
    }
  };

  Ev.hourly = (s) => {
    const m = s.time.minute;
    const tod = Cal.tod(m);
    const h = Math.floor(tod / 60);
    const f = s.world.flags;
    if (s.shop.open && !Cal.isLegalTime(m)) {
      const bd = Cal.businessDay(m);
      if (f.lateWarned !== bd) {
        f.lateWarned = bd;
        CS.State.notify(s, '🚨 عدّيت ميعاد القفل الرسمي. أي حملة هتعملك محضر', 'warn', 'notify');
      } else if (U.chance(s, 0.14 * diff(s).events)) {
        f.lateFines = (f.lateFines || 0) + 1;
        const fine = U.round50(900 * (1 + 0.4 * Math.min(5, f.lateFines - 1)));
        CS.Econ.forcePay(s, fine, 'fines', 'غرامة تأخير القفل');
        CS.State.repAdd(s, -0.03);
        CS.State.notify(s, '🚓 حملة الحي! غرامة ' + U.money(fine) + ' عشان فاتح بعد الميعاد', 'bad', 'error');
        CS.Engine.close(s, 'police');
      }
    }
    if (s.shop.open && h >= 1 && h < 6 && !Cal.isRamadan(day(s)) && U.chance(s, 0.1)) {
      CS.State.repAdd(s, -0.05);
      s.player.mood = U.clamp(s.player.mood - 3, 0, 100);
      CS.State.notify(s, '😤 الجيران بيشتكوا من الدوشة', 'warn');
    }
    if (!s.shop.open && h >= 2 && h < 6 && !s.shop.upgrades.camera && U.chance(s, 0.0022 * diff(s).events)) Ev.theft(s, 'بالليل');
  };

  /* ---------- كل يوم ---------- */
  Ev.daily = (s, d) => {
    const f = s.world.flags;
    const info = Cal.info(d);
    const E = diff(s).events;
    const base = d * 1440;
    f.sched = (f.sched || []).filter((e) => e.at >= base);

    if (Cal.isRamadan(d) && !Cal.isRamadan(d - 1)) msg(s, 'الحاج صابر', '🌙', 'رمضان كريم', 'كل سنة وإنت طيب. الزحمة هتبقى بعد الفطار لحد السحور، والنهار هادي. ظبّط ورديتك.');
    const eid = Cal.eid(d);
    if (eid && !Cal.eid(d - 1)) msg(s, 'ماما', '👩', eid === 'fitr' ? 'عيد فطر سعيد' : 'عيد أضحى مبارك', 'كل سنة وإنت طيب يا حبيبي. العيال معاها العيدية، المحل هيبقى زحمة. متنساش تعدّي علينا.');
    const sch = Cal.school(d);
    if (sch !== Cal.school(d - 1)) {
      if (sch === 'exams') CS.State.notify(s, '📚 الامتحانات بدأت. العيال أقل في المحل', 'info');
      if (sch === 'midyear') CS.State.notify(s, '🎒 إجازة نص السنة! استعد للزحمة', 'good', 'notify');
      if (sch === 'summer') CS.State.notify(s, '🏖️ الإجازة الصيفي بدأت', 'good', 'notify');
      if (sch === 'term' && Cal.school(d - 1) === 'summer') CS.State.notify(s, '🏫 المدارس بدأت', 'info');
    }
    if (Cal.isSummerTime(d) !== Cal.isSummerTime(d - 1)) msg(s, 'الحي', '🏛️', 'مواعيد القفل اتغيرت', Cal.isSummerTime(d) ? 'مع التوقيت الصيفي: المحلات تقفل 11 بالليل، والخميس والجمعة 12.' : 'مع التوقيت الشتوي: المحلات تقفل 10 بالليل، والخميس والجمعة 11.');
    if (info.y === 2027 && info.m === 1 && info.d === 1) {
      msg(s, 'أخبار', '📰', 'الحد الأدنى للأجور', 'من النهارده الحد الأدنى للقطاع الخاص 8,500 ج، والساعة للعمل الجزئي 34 ج.');
      const e = s.staff.employee;
      if (e) {
        const w = CS.Life.wageNow(s, e.type);
        if (e.wage < w) e.wage = w;
      }
      CS.Life.refreshCandidates(s);
    }
    for (const g of DATA.games) {
      if (g.releaseDay === d) msg(s, 'أخبار الألعاب', '🎮', g.name + ' نزلت!', 'اللعبة اللي الناس كلها مستنياها بقت في الأسواق. محتاجة جهاز تقيل (فئة وحش أو كونسول جديد) ومساحة ' + g.size + ' جيجا.');
    }
    if (d > 0 && d % 365 === 0) msg(s, 'صاحب العقار', '🧓', 'العقد السنوي', 'الإيجار هيزيد 10% من الشهر الجاي زي ما في العقد.');

    /* السوق */
    if (f.nextPrices == null) f.nextPrices = 26;
    if (d >= f.nextPrices) {
      const k = U.randRange(s, 0.95, 1.08);
      s.world.market.all = U.clamp(Math.round(s.world.market.all * k * 100) / 100, 0.85, 1.4);
      f.nextPrices = d + U.randInt(s, 22, 38);
      msg(s, 'أخبار السوق', '💵', k > 1 ? 'الأسعار زادت' : 'الأسعار نزلت شوية', 'سعر الدولار اتحرك، وقطع الكمبيوتر ' + (k > 1 ? 'غليت ' : 'رخصت ') + Math.abs(Math.round((k - 1) * 100)) + '% تقريباً.');
    }
    if (d >= 12 && !Ev.isActive(s, 'ramcrisis') && U.chance(s, 0.012)) {
      s.world.market.ram = 1.35;
      Ev.start(s, 'ramcrisis', 1440 * U.randInt(s, 22, 40), {});
      msg(s, 'أخبار السوق', '📈', 'أزمة رامات عالمية', 'مصانع الرامات حوّلت إنتاجها لسيرفرات الذكاء الاصطناعي، وأسعار الرامات والـ SSD زادت 35%.');
    }
    if (!Ev.isActive(s, 'gpudeal') && U.chance(s, 0.015)) {
      s.world.market.gpu = 0.85;
      Ev.start(s, 'gpudeal', 1440 * 8, {});
      msg(s, 'عم رمضان بتاع القطع', '🧑‍🔧', 'عروض على الكروت', 'نزلت دفعة كروت شاشة بخصم 15% لمدة أسبوع. الحق.');
    }

    /* أحداث اليوم */
    if (Cal.season(d) === 'summer' && !Ev.isActive(s, 'heatwave') && U.chance(s, 0.07)) {
      Ev.start(s, 'heatwave', 1440 * U.randInt(s, 2, 4), {});
      CS.State.notify(s, '🥵 الأرصاد: موجة حر. خلّي بالك من حرارة الأجهزة', 'warn', 'notify');
    }
    if (d >= 18 && !f.competitor && U.chance(s, 0.03 * E)) {
      f.competitor = true;
      Ev.start(s, 'competitor', 1440 * U.randInt(s, 28, 42), {});
      msg(s, 'عم صابر', '👴', 'سايبر جديد فتح', 'واحد فتح سايبر على أول الشارع بأسعار قليلة. لو سمعتك فوق 4.2 نجوم مش هتحس بيه، وإلا ظبّط أسعارك وخدمتك.');
    }
    if (U.chance(s, (Cal.season(d) === 'summer' ? 0.085 : 0.03) * E)) schedule(s, base + U.randInt(s, 11 * 60, 22 * 60), 'blackout');
    if (U.chance(s, 0.028 * E)) schedule(s, base + U.randInt(s, 11 * 60, 22 * 60), 'netdown');
    if (d > 1 && U.chance(s, 0.08)) {
      const at = U.pick(s, [19 * 60, 20 * 60, 21 * 60]);
      schedule(s, base + at, 'match');
      CS.State.log(s, '⚽ فيه ماتش مهم النهارده الساعة ' + Cal.timeLabel(at), 'info');
    }
    const pirated = CS.Devices.pirated(s);
    if (d >= 3 && pirated && U.chance(s, 0.014 * Math.sqrt(pirated) * E)) schedule(s, base + U.randInt(s, 14 * 60, 21 * 60), 'raid');

    /* تحديثات الألعاب بتاكل من الباقة */
    const online = Object.keys(s.library.installed).filter((id) => DATA.gameById[id].online);
    if (d > 1 && online.length && U.chance(s, 0.13)) {
      const gid = U.pick(s, online);
      if (!s.library.downloads.some((x) => x.id === gid)) {
        const size = U.randInt(s, 3, 18);
        s.library.downloads.push({ id: gid, left: size, size, update: true, pirated: false });
        CS.State.log(s, '⬇️ تحديث ' + DATA.gameById[gid].name + ' (' + size + ' جيجا) بينزل', 'info');
      }
    }

    if (s.world.kidsDuringSchool >= 6 && U.chance(s, 0.3)) {
      s.world.kidsDuringSchool = 0;
      CS.State.repAdd(s, -0.2);
      msg(s, 'أم أحمد', '🧕', 'ابني في السايبر وقت المدرسة!', 'الأولاد بيزوّغوا من المدرسة وييجوا عندك. الأهالي بدأوا يتكلموا. تقدر تمنع ده من إدارة المحل.');
    }

    /* الفيروس بينتشر على الشبكة */
    if (s.devices.some((x) => x.fault && x.fault.id === 'virus') && !CS.Devices.hasAntivirus(s)) {
      for (const dv of s.devices) {
        if (dv.kind === 'pc' && !dv.fault && !dv.seat && U.chance(s, 0.12)) {
          CS.Devices.breakDevice(s, dv, 'virus', true);
          CS.State.notify(s, '🦠 الفيروس اتنقل لـ ' + dv.name + ' من الشبكة', 'bad');
          break;
        }
      }
    }

    /* فلوس الأصحاب */
    for (const fd of (f.friendDebts || []).slice()) {
      if (fd.due > d) continue;
      f.friendDebts.splice(f.friendDebts.indexOf(fd), 1);
      if (fd.pays) {
        CS.Econ.earn(s, fd.amount, 'debt', 'كريم رجّع السلفة');
        s.player.friends = U.clamp(s.player.friends + 4, 0, 100);
        msg(s, 'كريم', '🧑', 'فلوسك وصلت', 'متشكر يا صاحبي، دي ' + U.money(fd.amount) + ' بتاعتك.');
      } else msg(s, 'كريم', '😅', 'استحملني', 'الدنيا مزنقة معايا قوي، هحاول أرجّعهملك بعدين.');
    }

    if (d >= 2 && U.chance(s, 0.2)) schedule(s, base + U.randInt(s, 11 * 60, 18 * 60), 'decision');

    /* نصايح عم صابر */
    const tips = {
      1: ['الباقة', 'خلّي عينك على باقة النت في «إدارة المحل». اللعب أونلاين والتحديثات بياكلوها، ولو خلصت الزباين هتزهق.'],
      2: ['الورشة', 'الصيانة بتكسّب حلو. افحص قبل ما تشتري قطعة، واشتري «جهاز اختبار الباور» من المتجر.'],
      4: ['التكبير', 'لما يتبقى معاك فلوس زيادة، جهاز مستعمل زيادة أحسن من يافطة. والكرسي المريح بيفرق في التقييم.'],
      8: ['الراحة', 'متعملش كل حاجة لوحدك. الموظف يخليك تنام وتشوف أهلك والمحل شغال.']
    };
    if (tips[d]) msg(s, 'عم صابر', '👴', tips[d][0], tips[d][1]);

    if (d >= 30) CS.State.achieve(s, 'month');
    if (!pirated && Object.keys(s.library.installed).length >= 5) CS.State.achieve(s, 'clean');
  };

  /* ---------- القرارات ---------- */
  Ev.randomDecision = (s, d) => {
    const options = [['friendLoan', 3], ['usedDeal', 3], ['momLunch', 2]];
    if (s.devices.length >= 5) options.push(['buyOffer', 1.5]);
    const kind = U.weighted(s, options);
    if (kind === 'friendLoan') {
      if ((s.world.flags.friendDebts || []).length) return;
      const amount = U.pick(s, [500, 800, 1000, 1500]);
      CS.State.decide(s, { kind, key: 'f' + d, face: '🧑', title: 'كريم صاحبك مزنوق', text: '"ينفع تسلّفني ' + U.money(amount) + '؟ هرجّعهملك أول ما أقبض."', data: { amount }, options: [{ label: 'سلّفه ' + U.money(amount) }, { label: 'اعتذرله' }] });
    }
    if (kind === 'momLunch') {
      CS.State.decide(s, { kind, key: 'm' + d, face: '👩', title: 'ماما بتتصل', text: '"عاملة محشي النهارده، هتيجي؟" (ساعة ونص، ولو مفيش موظف المحل هيتقفل)', data: {}, options: [{ label: 'جاي حالاً' }, { label: 'مش هعرف النهارده' }] });
    }
    if (kind === 'usedDeal') {
      const id = U.pick(s, ['gpu_6', 'gpu_8', 'gpu_8', 'ram4_16', 'psu_650', 'nvme_1t', 'mon_24']);
      const price = U.round50(CS.Econ.partPrice(s, id) * U.randRange(s, 0.45, 0.58));
      CS.State.decide(s, { kind, key: 'u' + d, face: '🧑‍🔧', title: 'لقطة من عم رمضان', text: '"عندي ' + DATA.partById[id].name + ' استعمال خفيف بـ ' + U.money(price) + ' بس. من غير ضمان."', data: { id, price }, options: [{ label: 'اشتريه' }, { label: 'لأ شكراً' }] });
    }
    if (kind === 'buyOffer') {
      const idle = s.devices.filter((x) => !x.fault);
      if (!idle.length) return;
      const dv = idle.sort((a, b) => CS.Devices.perf(a) - CS.Devices.perf(b))[0];
      const price = U.round50(CS.Devices.value(s, dv) * U.randRange(s, 1.15, 1.35));
      CS.State.decide(s, { kind, key: 'b' + d, face: '🧔', title: 'عرض شرا', text: 'زبون عايز يشتري ' + dv.name + ' بـ ' + U.money(price) + ' كاش.', data: { deviceId: dv.id, price }, options: [{ label: 'بيع' }, { label: 'مش للبيع' }] });
    }
  };

  Ev.resolve = (s, id, idx) => {
    const i = s.decisions.findIndex((x) => x.id === id);
    if (i < 0) return { ok: false };
    const q = s.decisions[i];
    const d = day(s);
    let res = { ok: true };
    if (q.kind === 'friendLoan') {
      if (idx === 0) {
        if (!CS.Econ.spend(s, q.data.amount, 'other', 'سلفة لكريم')) return { ok: false, msg: 'مفيش معاك المبلغ' };
        s.player.friends = U.clamp(s.player.friends + 12, 0, 100);
        s.world.flags.friendDebts = s.world.flags.friendDebts || [];
        s.world.flags.friendDebts.push({ amount: q.data.amount, due: d + U.randInt(s, 8, 20), pays: U.chance(s, 0.75) });
      } else s.player.friends = U.clamp(s.player.friends - 8, 0, 100);
    }
    if (q.kind === 'momLunch') {
      if (idx === 0) {
        const r = CS.Life.doActivity(s, 'home', { closeShop: true });
        if (!r.ok) return r;
        CS.Econ.earn(s, 60, 'other', 'ماما مرضيتش تاخد منك فلوس', true);
      } else s.player.family = U.clamp(s.player.family - 6, 0, 100);
    }
    if (q.kind === 'usedDeal' && idx === 0) {
      if (!CS.Econ.spend(s, q.data.price, 'parts', 'لقطة: ' + DATA.partById[q.data.id].name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
      if (U.chance(s, 0.72)) {
        CS.Workshop.stock(s, q.data.id, true, 72);
        res.msg = 'القطعة شغالة واتحطت في المخزن';
      } else res.msg = 'ركّبتها للتجربة وطلعت ميتة. اتعلمت درس';
    }
    if (q.kind === 'buyOffer' && idx === 0) {
      const dv = s.devices.find((x) => x.id === q.data.deviceId);
      if (!dv) { s.decisions.splice(i, 1); return { ok: false, msg: 'الجهاز مبقاش موجود' }; }
      if (dv.seat) CS.Customers.endSession(s, dv.seat, 'closing');
      if (s.player.activity && s.player.activity.data.deviceId === dv.id) return { ok: false, msg: 'خلّص شغلك على الجهاز الأول' };
      s.devices.splice(s.devices.indexOf(dv), 1);
      s.workshop.jobs = s.workshop.jobs.filter((j) => j.deviceId !== dv.id);
      CS.Econ.earn(s, q.data.price, 'sell', 'بيع ' + dv.name);
    }
    s.decisions.splice(i, 1);
    if (res.msg) CS.State.notify(s, res.msg, 'info');
    return res;
  };

  /* ---------- حاجات اللاعب بيشغّلها ---------- */
  Ev.MARKETING = {
    flyers: { name: 'ورق دعاية في المنطقة', cost: 250, boost: 0.12, days: 3 },
    social: { name: 'إعلان ممول على السوشيال', cost: 800, boost: 0.22, days: 5 },
    creator: { name: 'يوتيوبر المنطقة يصوّر عندك', cost: 2800, boost: 0.38, days: 6 }
  };
  Ev.market = (s, type) => {
    const k = Ev.MARKETING[type];
    if (s.shop.marketing.some((x) => x.type === type && x.until > s.time.minute)) return { ok: false, msg: 'الحملة دي شغالة' };
    if (!CS.Econ.spend(s, k.cost, 'ads', k.name)) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.marketing = s.shop.marketing.filter((x) => x.until > s.time.minute);
    s.shop.marketing.push({ type, boost: k.boost, until: s.time.minute + k.days * 1440 });
    return { ok: true, msg: 'الحملة بدأت' };
  };

  Ev.ANTIVIRUS = 650;
  Ev.antivirus = (s) => {
    const price = Ev.ANTIVIRUS;
    if (!CS.Econ.spend(s, price, 'upgrades', 'اشتراك مضاد الفيروسات')) return { ok: false, msg: 'مفيش فلوس كفاية' };
    s.shop.antivirusUntil = Math.max(day(s), s.shop.antivirusUntil || 0) + 30;
    return { ok: true, msg: 'الأجهزة محمية 30 يوم' };
  };

  Ev.TOURNAMENT = { prize: 600, fee: 40 };
  Ev.canTournament = (s) => {
    if (!s.shop.open) return 'افتح المحل الأول';
    if (s.devices.length < 4) return 'محتاج 4 أجهزة على الأقل';
    if (Ev.isActive(s, 'tournament')) return 'البطولة شغالة';
    if (s.world.flags.lastTournament != null && day(s) - s.world.flags.lastTournament < 6) return 'استنى كام يوم بين البطولة والتانية';
    const h = Cal.tod(s.time.minute) / 60;
    if (h < 12 || h > 19) return 'البطولة بتبدأ بين الضهر و7 بالليل';
    if (!CS.Customers.canServe(s)) return 'لازم يبقى فيه حد في المحل';
    return null;
  };
  Ev.tournament = (s) => {
    const why = Ev.canTournament(s);
    if (why) return { ok: false, msg: why };
    if (!CS.Econ.spend(s, Ev.TOURNAMENT.prize, 'ads', 'جايزة البطولة')) return { ok: false, msg: 'محتاج ' + U.money(Ev.TOURNAMENT.prize) + ' للجايزة' };
    const players = U.randInt(s, 8, Math.round(8 + s.devices.length * 0.6 + s.reputation.score * 2));
    s.world.flags.lastTournament = day(s);
    Ev.start(s, 'tournament', 200, { fees: players * Ev.TOURNAMENT.fee, players });
    CS.State.notify(s, '🏆 البطولة بدأت بـ ' + players + ' لاعب', 'good', 'win');
    return { ok: true };
  };

  Ev.payDream = (s) => {
    const stage = DATA.dream[s.goals.dream];
    if (!stage) return { ok: false, msg: 'حققت الحلم كله' };
    if (!CS.Econ.spend(s, stage.cost, 'other', stage.name)) return { ok: false, msg: 'محتاج ' + U.money(stage.cost) };
    s.goals.dream++;
    s.player.mood = U.clamp(s.player.mood + 25, 0, 100);
    s.player.family = U.clamp(s.player.family + 20, 0, 100);
    msg(s, 'ماما', '👩', stage.icon + ' ' + stage.name, stage.text);
    if (s.goals.dream >= DATA.dream.length) {
      CS.State.achieve(s, 'wed');
      CS.bus.emit('victory', {});
    } else CS.State.notify(s, stage.icon + ' خطوة جديدة في حلمك', 'good', 'win');
    return { ok: true };
  };

  CS.Events = Ev;
})(typeof globalThis !== 'undefined' ? globalThis : window);
