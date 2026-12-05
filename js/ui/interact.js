/* التعامل مع العالم: الحاجة اللي باصص عليها بتعمل إيه، الزبون اللي ماشي وراك، والمطلوب منك دلوقتي. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, DATA, Cal, Devices: Dev, Customers: C, Engine: En, Life: L, Workshop: W, Sound: Snd } = CS;
  const UI = CS.UI;
  const A = UI.actions;
  const esc = U.esc;
  const G = () => CS.G3;
  const Game = () => CS.Game3D;

  const I = { followId: null, current: null };

  I.TUTORIAL = [
    { key: 'open', text: 'افتح المحل من الشتر' },
    { key: 'seat', text: 'خد زبون لجهاز يشغّل لعبته' },
    { key: 'eat', text: 'كُل حاجة (عربية الفول جنبك)' },
    { key: 'clean', text: 'نضّف: لمّ الزبالة أو امسك المقشة' },
    { key: 'buffet', text: 'هات بضاعة للبوفيه' },
    { key: 'test', text: 'افحص جهاز عطلان على ترابيزة الورشة' },
    { key: 'repair', text: 'صلّح الجهاز صح' },
    { key: 'sleep', text: 'روّح بيتك ونام' }
  ];

  const npc = (id) => G().NPCS.find((n) => n.id === id);
  const present = (s, id) => {
    const n = npc(id), h = Cal.tod(s.time.minute) / 60;
    return !!n && ((h >= n.hours[0] && h < n.hours[1]) || h + 24 < n.hours[1]);
  };
  const hours = (h) => ({ 0.5: 'نص ساعة', 1: 'ساعة', 1.5: 'ساعة ونص', 2: 'ساعتين' }[h] || h + ' ساعات');

  /* ليه الجهاز ده مينفعش للزبون ده (أو null لو ينفع) */
  function whyNot(s, d, c) {
    const g = DATA.gameById[c.game];
    if (d.fault) return 'الجهاز عطلان';
    if (d.seat) return 'الجهاز مشغول';
    if (C.isReserved(s, d)) return 'إنت شغال عليه';
    if (!g.platforms.includes(d.kind)) return g.name + (d.kind === 'console' ? ' مش بتشتغل على الكونسول' : ' للكونسول بس');
    if (!s.library.installed[g.id]) return g.name + ' مش متثبتة، نزّلها من الكمبيوتر';
    if (!Dev.games(s, d).includes(g.id)) return 'مفيش مساحة للعبة على الجهاز';
    if (Dev.quality(d, g.id) < 0.25) return 'الجهاز أضعف من ' + g.name;
    return null;
  }

  /* ---------- كل نوع حاجة بتعمل إيه ---------- */
  function activity(s, id, text, who, closed) {
    const a = DATA.activities[id];
    let off = who && !present(s, who) ? closed : L.check(s, id);
    if (!off && s.player.activity) off = 'خلّص اللي في إيدك الأول';
    return { icon: a.icon, text: text || a.name, hint: U.duration(a.min) + (a.cost ? ' · ' + U.money(a.cost) : ''), off, run: () => UI.attempt(id) };
  }

  function talk(s, id, closed) {
    const n = npc(id);
    return {
      icon: n.face, text: 'كلّم ' + n.name, off: present(s, id) ? null : closed || n.name + ' مش موجود',
      run: () => {
        I.line = ((I.line || 0) + 1) % n.lines.length;
        UI.toast(n.face + ' ' + n.name + ': «' + n.lines[I.line] + '»');
      }
    };
  }

  function device(s, id) {
    const d = s.devices.find((x) => x.id === id);
    if (!d) return null;
    const follow = I.followId && C.get(s, I.followId);
    if (follow && follow.state === 'wait' && !d.seat) {
      const why = whyNot(s, d, follow);
      if (why) return { icon: '🚫', text: d.name + ' مينفعش لـ ' + follow.name, off: why };
      const label = UI.quality(Dev.quality(d, follow.game))[0];
      return { icon: '🪑', text: 'قعّد ' + follow.name + ' على ' + d.name, hint: U.money(Dev.price(s, d)) + ' الساعة · ' + label, run: () => I.seat(s, follow.id, d.id) };
    }
    const c = d.seat && C.get(s, d.seat);
    const hint = d.fault ? '⚠️ عطلان' : c ? c.name + ' بيلعب' : d.dust > 60 ? 'متربة ومحتاجة تنضيف' : 'فاضي';
    return { icon: d.kind === 'console' ? '🎮' : '🖥️', text: d.name, hint, run: () => A.device(d.id) };
  }

  const app = (id, tab) => () => A.app(id, tab);

  const KINDS = {
    shutter: (s) => (s.shop.open
      ? { icon: '🔒', text: 'اقفل المحل', run: () => A['close-shop']() }
      : { icon: '🔓', text: 'افتح المحل', hint: Cal.isLegalTime(s.time.minute) ? '' : 'برّه المواعيد الرسمية', off: En.canOpen(s), run: () => A['open-shop']() }),
    device,
    empty_slot: (s, key) => ({ icon: '➕', text: 'حط جهاز هنا', hint: 'من المتجر', run: () => { UI.view.preferSlot = key; A.app('store', 'devices'); } }),
    customer(s, id) {
      const c = C.get(s, id);
      if (!c) return null;
      if (c.state === 'play') {
        const d = s.devices.find((x) => x.id === c.deviceId);
        return d ? { icon: c.face, text: c.name + ' بيلعب ' + DATA.gameById[c.game].name, hint: 'تفاصيل ' + d.name, run: () => A.device(d.id) } : null;
      }
      const g = DATA.gameById[c.game];
      if (I.followId === id) return { icon: '✋', text: 'سيب ' + c.name + ' يستنى', run: () => I.unfollow() };
      return { icon: c.face, text: 'خد ' + c.name + ' لجهاز', hint: 'عايز ' + g.name + ' ' + hours(c.hours), off: C.bestDevice(s, c) ? null : 'مفيش جهاز فاضي يشغّل ' + g.name, run: () => I.follow(s, id) };
    },
    client(s, data) {
      if (data.type === 'order') {
        const o = W.order(s, data.id);
        return o ? { icon: '🧩', text: o.client + ' عايز تجميعة', hint: 'ميزانيته ' + U.money(o.budget), run: () => UI.openPanel('workshop', { wtab: 'build', job: null, build: null }) } : null;
      }
      const j = W.get(s, data.id);
      if (!j) return null;
      const ready = j.status === 'ready';
      return { icon: ready ? '📦' : '🧰', text: ready ? 'سلّم ' + j.client + ' جهازه' : 'شوف جهاز ' + j.client, hint: j.rigName, run: () => UI.openPanel('workshop', { wtab: 'repair', job: j.id, build: null, diag: null }) };
    },
    employee(s) {
      const e = s.staff.employee;
      return e ? { icon: e.face, text: 'كلّم ' + e.name, hint: 'المواعيد والمرتب', run: () => UI.openPanel('phone', { phoneTab: 'hire' }) } : null;
    },
    parts: (s) => ({ icon: '🔧', text: 'اشتري من عم رضا', hint: 'قطع وأدوات وتجهيزات', off: present(s, 'rida') ? null : 'محل القطع قافل (بيفتح من 10 الصبح لـ 11 بالليل)', run: () => UI.openPanel('parts') }),
    clinic: (s) => activity(s, 'doctor', 'اكشف عند الدكتورة', 'doctor', 'العيادة فاتحة من 10 الصبح لـ 10 بالليل'),
    fool: (s) => activity(s, 'ful', 'ساندوتشين فول وطعمية', 'sobhi', 'عم صبحي مشي، تعالى الصبح'),
    koshary: (s) => activity(s, 'koshary', 'طبق كشري', 'koshary', 'الكشري بيفتح من 11 الصبح'),
    grill: (s) => activity(s, 'chicken', 'ربع فرخة ورز', 'ragab', 'الكبابجي بيفتح من 1 الضهر'),
    ahwa_table: (s) => (present(s, 'friend1') ? activity(s, 'friends', 'اقعد مع الأصحاب', 'ahwagy', 'القهوة قافلة دلوقتي') : activity(s, 'ahwa_tea', 'اقعد اشرب شاي', 'ahwagy', 'القهوة قافلة دلوقتي')),
    ahwa_counter: (s) => activity(s, 'ahwa_tea', 'اطلب شاي', 'ahwagy', 'القهوة قافلة دلوقتي'),
    family: (s) => activity(s, 'family', 'اقعد مع العيلة', 'mom', 'أمك نايمة دلوقتي'),
    home_sofa: (s) => activity(s, 'family', 'اقعد مع العيلة', 'mom', 'العيلة نايمة دلوقتي'),
    home_table: (s) => activity(s, 'home', 'اتغدى في البيت', 'mom', 'أمك نايمة، بلاش دوشة'),
    mosque: (s) => activity(s, 'pray', 'ادخل صلّي'),
    park: (s) => activity(s, 'walk', 'اتمشّى في الجنينة'),
    couch: (s) => activity(s, 'nap', 'خد غفوة على الكنبة'),
    home_bed: () => ({ icon: '🛏️', text: 'سريرك', hint: 'اختار تصحى إمتى', run: () => UI.openSheet({ type: 'sleep' }) }),
    home_desk: () => ({ icon: '💻', text: 'اقعد على اللابتوب', hint: 'كورس صيانة أو شغل تصميم', run: () => UI.openPanel('place') }),
    kiosk: (s) => talk(s, 'abuali', 'الكشك قافل'),
    talk: (s, id) => talk(s, id),
    pc: () => ({ icon: '💻', text: 'كمبيوتر المحل', hint: 'الإدارة والمتجر والفلوس', run: () => { UI.view.app = null; UI.openPanel('computer'); } }),
    buffet(s) {
      const low = Object.values(s.shop.buffet).some((b) => b.carried && b.stock <= 2);
      return { icon: '🥤', text: 'البوفيه', hint: low ? 'فيه حاجة بتخلص' : 'مشروبك والبضاعة والأسعار', run: () => A.buffet() };
    },
    bench(s) {
      const n = s.workshop.jobs.filter((j) => j.status !== 'new').length + s.devices.filter((d) => d.fault).length;
      return { icon: '🔧', text: 'ترابيزة الورشة', hint: n ? 'فيه شغل مستنيك' : 'صيانة وتجميع ومخزن', run: () => UI.openPanel('workshop') };
    },
    broom: (s) => ({ icon: '🧹', text: 'اكنس المحل', hint: 'النضافة ' + Math.round(s.shop.cleanliness) + '%', off: s.shop.cleanliness > 92 ? 'المحل نضيف دلوقتي' : s.player.activity ? 'خلّص اللي في إيدك الأول' : null, run: () => A['clean-shop']() }),
    prices: () => ({ icon: '💰', text: 'لوحة الأسعار', hint: 'غيّر سعر الساعة', run: app('manage', 'prices') }),
    meter: () => ({ icon: '⚡', text: 'عداد الكهربا', hint: 'الفواتير', run: () => { UI.view.appTab.wallet = 'bills'; UI.openPanel('phone', { phoneTab: 'wallet' }); } }),
    router: () => ({ icon: '📶', text: 'الراوتر', hint: 'باقة النت', run: app('manage', 'net') }),
    litter: () => ({ icon: '🗑️', text: 'لمّ الزبالة', run: () => { En.pickLitter(UI.s); UI.changed(); } })
  };

  I.describe = (s, target) => {
    const make = target && KINDS[target.kind];
    return make ? make(s, target.data) : null;
  };

  I.use = (s, target) => {
    if (!s || s.over) return;
    const d = I.describe(s, target);
    if (!d) return;
    if (d.off) { UI.toast(d.off, 'warn'); Snd.play('error'); return; }
    Snd.play('click');
    if (d.run) d.run();
    UI.render();
  };

  /* ---------- الزبون اللي ماشي وراك ---------- */
  I.follow = (s, id) => {
    const c = C.get(s, id);
    if (!c || c.state !== 'wait') return;
    I.followId = id;
    UI.toast(c.name + ' ماشي وراك. روح لجهاز عليه سهم أخضر', 'info');
    UI.render();
  };
  I.unfollow = () => { I.followId = null; UI.render(); };
  I.seat = (s, custId, deviceId) => {
    if (UI.result(C.seat(s, custId, deviceId))) { I.followId = null; UI.resume(); }
  };
  I.update = (s) => {
    if (!I.followId) return;
    const c = s && C.get(s, I.followId);
    if (!c || c.state !== 'wait') { I.followId = null; UI.render(); }
  };
  I.zone = (s, loc) => {
    if (loc !== 'out' || !I.followId) return;
    const c = C.get(s, I.followId);
    I.followId = null;
    if (c) UI.toast(c.name + ' فضل مستني في المحل', 'info');
  };
  A['seat-follow'] = () => {
    const s = UI.s;
    const c = I.followId && C.get(s, I.followId);
    if (!c) return;
    const d = C.bestDevice(s, c);
    if (d) I.seat(s, c.id, d.id);
    else UI.result({ ok: false, msg: 'مفيش جهاز فاضي يشغّل اللعبة دي' });
  };
  A.unfollow = () => I.unfollow();

  /* ---------- المطلوب منك ---------- */
  const SPOTS = {
    shutter: [0, -6], door: [0, -7.3], fool: [10, -5.4], koshary: [16.5, -6.2], grill: [24.8, -6.2], bed: [-7.4, 12.2],
    buffet: [-4, -6.6], broom: [5.55, -9.55], meter: [-5.7, -6], clinic: [-25, -9]
  };
  const at = (name, text) => ({ x: SPOTS[name][0], z: SPOTS[name][1], text });
  const bench = (s, text) => ({ x: 3.7, z: G().Shop.BACK[s.shop.level] + 0.6, text });
  function atDevice(s, d, text) {
    const slot = Game().ready && Game().world.stations.get(d.id);
    if (!slot) return at('door', text);
    const st = G().Shop.station(slot, d);
    return { x: st.x, z: st.z, text };
  }
  function atPerson(map, id, text) {
    const a = Game().ready && map && Array.from(map.values()).find((p) => p.ref === id || p.id === id);
    return a ? { x: a.x, z: a.z, text } : at('door', text);
  }
  const people = (kind) => (Game().ready ? Game().actors[kind] : null);

  function food(s) {
    if (present(s, 'sobhi')) return at('fool', 'كُل: عربية الفول');
    if (present(s, 'koshary')) return at('koshary', 'كُل: الكشري');
    return at('buffet', 'كُل حاجة من البوفيه');
  }

  function workshopGoal(s) {
    const open = s.workshop.jobs.find((j) => j.status === 'open');
    if (open) return bench(s, 'على الترابيزة: جهاز ' + open.client);
    const fresh = s.workshop.jobs.find((j) => j.status === 'new' && !j.deviceId);
    if (fresh) return atPerson(people('clients'), fresh.id, 'استلم جهاز ' + fresh.client);
    const broken = s.devices.find((d) => d.fault);
    if (broken) return atDevice(s, broken, 'افحص ' + broken.name);
    return null;
  }

  const TUT = {
    open(s) {
      if (s.shop.open) return null;
      const why = En.canOpen(s);
      /* واقف برّه (في الشارع مثلاً)؟ برضه وريه الشتر. المنع الحقيقي الوحيد: العداد أو اللعبة خلصت */
      if (why && why !== 'مفيش حد في المحل') return null;
      return at('shutter', 'افتح المحل من الشتر');
    },
    seat(s) {
      if (!s.shop.open) return null;
      const c = C.waiting(s).find((x) => C.bestDevice(s, x));
      return c ? atPerson(people('customers'), c.id, 'خد ' + c.name + ' لجهاز') : null;
    },
    eat: (s) => (s.player.food < 85 ? food(s) : null),
    clean(s) {
      const litter = Game().ready ? Game().ambient.interact(s)[0] : null;
      if (litter) return { x: (litter.x0 + litter.x1) / 2, z: (litter.z0 + litter.z1) / 2, text: 'لمّ الزبالة' };
      return s.shop.cleanliness <= 92 ? at('broom', 'امسك المقشة ونضّف') : null;
    },
    buffet: (s) => (s.money.cash > 400 ? at('buffet', 'هات بضاعة للبوفيه') : null),
    test: workshopGoal,
    repair: workshopGoal,
    sleep: (s) => (L.check(s, 'sleep') ? null : at('bed', 'روّح بيتك ونام'))
  };

  function urgent(s) {
    const p = s.player;
    if (p.energy < 18 && !L.check(s, 'sleep')) return at('bed', 'إنت تعبان جداً: روّح نام');
    if (p.food < 22) return Object.assign(food(s), { text: 'إنت جعان: كُل حاجة' });
    if (p.health < 32 && present(s, 'doctor')) return at('clinic', 'صحتك واقعة: روح للدكتورة');
    return null;
  }

  function chores(s) {
    if (s.shop.open) {
      const c = C.waiting(s).find((x) => C.bestDevice(s, x));
      if (c) return atPerson(people('customers'), c.id, c.name + ' مستني جهاز');
    }
    if (UI.urgentBills(s)) return at('meter', 'فيه فاتورة مستعجلة');
    const ready = s.workshop.jobs.find((j) => j.status === 'ready' && !j.deviceId);
    if (ready) return atPerson(people('clients'), ready.id, ready.client + ' جاي يستلم');
    const fresh = s.workshop.jobs.find((j) => j.status === 'new' && !j.deviceId) || s.workshop.orders.find((o) => o.status === 'new');
    if (fresh) return atPerson(people('clients'), fresh.id, fresh.client + ' مستنيك في المحل');
    const broken = s.devices.find((d) => d.fault && !C.isReserved(s, d));
    if (broken) return atDevice(s, broken, broken.name + ' عطلان');
    const tod = Cal.tod(s.time.minute);
    if (!s.shop.open && !En.canOpen(s) && tod >= 9 * 60 && Cal.isLegalTime(s.time.minute)) return at('shutter', 'افتح المحل');
    return null;
  }

  I.goal = (s) => {
    if (!s || s.player.activity || s.settings.guide === false) return null;
    const follow = I.followId && C.get(s, I.followId);
    if (follow) {
      const best = C.bestDevice(s, follow);
      return best ? atDevice(s, best, 'وصّل ' + follow.name + ' لـ ' + best.name) : null;
    }
    const now = urgent(s);
    if (now) return now;
    const done = s.goals.tutorial;
    for (const step of I.TUTORIAL) {
      if (done[step.key]) continue;
      const g = TUT[step.key](s);
      if (g) return g;
    }
    return chores(s);
  };
  I.goalPoint = () => I.current;

  /* ---------- العناصر اللي بتتغير كل لحظة ---------- */
  let els = null;
  let promptKey = null;
  let goalText = null;
  let goalAt = -1;
  I.init = (nodes) => { els = nodes; };
  I.reset = () => { I.followId = null; I.current = null; promptKey = null; goalText = null; goalAt = -1; };

  I.frame = (s, target, posed) => {
    I.update(s);
    const d = target && !posed ? I.describe(s, target) : null;
    const touch = Game().player.touch;
    const key = d ? [d.icon, d.text, d.hint, d.off, touch].join('|') : '';
    if (key !== promptKey) {
      promptKey = key;
      els.prompt.hidden = !d;
      els.button.hidden = !d || !touch;
      els.crosshair.classList.toggle('hot', !!d);
      if (d) {
        const small = d.off || d.hint;
        els.prompt.classList.toggle('off', !!d.off);
        els.prompt.innerHTML = (touch ? '' : '<kbd>E</kbd>') + '<span class="p-icon" aria-hidden="true">' + d.icon + '</span><span class="p-text"><b>' + esc(d.text) + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</span>';
        els.button.classList.toggle('off', !!d.off);
        els.button.innerHTML = '<span aria-hidden="true">' + d.icon + '</span><small>دوس</small>';
        els.button.setAttribute('aria-label', d.text);
      }
    }
    const now = Date.now();
    if (now - goalAt > 250) { goalAt = now; I.current = I.goal(s); }
    const g = I.current;
    const eye = Game().eye;
    let text = '';
    if (g) {
      const dist = Math.hypot(g.x - eye[0], g.z - eye[2]);
      const near = dist < 2.2;
      text = [g.text, near ? 'هنا' : Math.round(dist) + ' متر'].join('|');
      const deg = near ? 180 : ((Game().view.yaw - Math.atan2(g.x - eye[0], g.z - eye[2])) * 180) / Math.PI;
      els.arrow.style.transform = 'rotate(' + deg.toFixed(0) + 'deg)';
    }
    if (text !== goalText) {
      goalText = text;
      els.goal.hidden = !g;
      if (g) {
        const [a, b] = text.split('|');
        els.goalText.textContent = a;
        els.goalDist.textContent = b;
      }
    }
  };

  CS.Interact = I;
})(window);
