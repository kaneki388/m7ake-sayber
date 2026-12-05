/* كل اللي بيتكتب فوق العالم: الشريط العلوي، الموبايل واللوحات، النوافذ، وشاشة البداية. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, D, DATA, Cal, Engine: En, Life: L, Customers: C, Events: Ev } = CS;
  const UI = CS.UI;
  const esc = U.esc;
  const view = UI.view;

  const SPEEDS = [[0, '⏸', 'وقّف الوقت'], [1, '×1', 'سرعة عادية'], [3, '×3', 'أسرع'], [10, '×10', 'أسرع جداً']];

  UI.PLACES = [
    { id: 'shop', icon: '🕹️', name: 'محلك', x: 0, z: -4.6, yaw: Math.PI },
    { id: 'home', icon: '🏠', name: 'البيت', x: -12, z: 5.2, yaw: 0 },
    { id: 'ahwa', icon: '☕', name: 'القهوة', x: 1.2, z: 4.6, yaw: 0 },
    { id: 'fool', icon: '🥙', name: 'عربية الفول', x: 10, z: -4.3, yaw: Math.PI },
    { id: 'koshary', icon: '🍲', name: 'الكشري', x: 16.5, z: -4.5, yaw: Math.PI },
    { id: 'grill', icon: '🍗', name: 'الكبابجي', x: 24.8, z: -4.4, yaw: Math.PI },
    { id: 'parts', icon: '🔧', name: 'محل القطع', x: -15, z: -4.8, yaw: Math.PI },
    { id: 'clinic', icon: '🩺', name: 'العيادة', x: -25, z: -4.8, yaw: Math.PI },
    { id: 'mosque', icon: '🕌', name: 'الجامع', x: -26, z: 4.6, yaw: 0 },
    { id: 'park', icon: '🌳', name: 'الجنينة', x: 27, z: 5, yaw: 0 }
  ];

  /* ---------- الشريط العلوي ---------- */
  function activityBar(s) {
    const a = s.player.activity;
    if (!a) return '';
    const cancel = L.cancellable(a) ? D.btn(a.kind === 'sleep' ? 'اصحى' : 'قوم', 'cancel-activity', { cls: 'small ghost' }) : '';
    return '<div class="activity" data-key="activity"><div class="activity-info"><b>' + a.label + '</b><small>فاضل ' + U.duration(a.left) + (view.speed === 0 ? ' · الوقت واقف' : '') + '</small>' + D.bar(((a.min - a.left) / a.min) * 100, 'info', 'تقدم النشاط') + '</div>' +
      D.btn('عدّي الوقت', 'skip', { cls: 'small primary' }) + cancel + '</div>';
  }
  UI.activityBar = activityBar;

  function statusChips(s) {
    const chips = [];
    if (s.shop.powerCut) chips.push(D.chip('🔌 العداد متشال، ادفع الكهربا', 'bad', 'phone', 'wallet'));
    for (const id of Ev.active(s)) chips.push(D.chip(Ev.NAMES[id], id === 'tournament' || id === 'gpudeal' ? 'good' : 'warn'));
    if (!s.shop.internet.active) chips.push(D.chip('📵 النت مفصول', 'bad', 'phone', 'wallet'));
    else if (En.quotaLeft(s) <= 0) chips.push(D.chip('📵 باقة النت خلصت', 'bad', 'app', 'manage', 'net'));
    const due = UI.urgentBills(s);
    if (due) chips.push(D.chip('🧾 ' + (due === 1 ? 'فاتورة مستعجلة' : due === 2 ? 'فاتورتين مستعجلين' : U.count(due, 'bill') + ' مستعجلة'), 'bad', 'phone', 'wallet'));
    if (s.shop.open && !Cal.isLegalTime(s.time.minute)) chips.push(D.chip('🚨 فاتح بعد الميعاد الرسمي', 'bad'));
    if (s.shop.open && !L.playerAtShop(s)) {
      const waiting = C.waiting(s).length;
      if (L.employeeOnDuty(s)) chips.push(D.chip('👤 ' + esc(s.staff.employee.name) + ' ماسك المحل', 'good'));
      else chips.push(D.chip('🚪 سايب المحل لوحده' + (waiting ? ' و' + waiting + ' مستنيين' : ''), 'warn', 'phone', 'map'));
    }
    return chips.length ? '<div class="status" data-key="status">' + chips.slice(0, 4).join('') + '</div>' : '';
  }

  UI.hud = (s) => {
    const m = s.time.minute;
    const day = Cal.day(m);
    const w = Cal.weather(s.seed, day);
    const special = Cal.holidayName(day) || (Cal.isRamadan(day) ? 'رمضان' : '');
    const unread = UI.unread(s) + UI.urgentBills(s);
    return '<div class="hud-me" data-key="me">' +
      '<div class="hud-line"><span class="hud-sign">' + esc(s.shop.name) + '</span></div>' +
      '<div class="hud-line"><button type="button" class="pill cash" data-act="phone" data-arg="wallet" aria-label="المحفظة، معاك ' + U.money(s.money.cash) + '">' + U.money(s.money.cash) + '</button>' +
      '<span class="pill rep" title="تقييم المحل من ' + U.count(s.reputation.count, 'review') + '"><span aria-hidden="true">★</span> ' + s.reputation.score.toFixed(1) + '</span></div>' +
      '<button type="button" class="pill needs" data-act="phone" data-arg="me" aria-label="حالتك: ' + UI.NEEDS.map(([k, , n]) => n + ' ' + Math.round(s.player[k])).join('، ') + '">' +
      UI.NEEDS.map(([k, icon, name]) => '<span class="need" data-key="h-' + k + '"><span aria-hidden="true">' + icon + '</span>' + D.bar(s.player[k], null, name) + '</span>').join('') + '</button></div>' +
      '<div class="hud-time" data-key="time"><div class="pill clock"><b>' + Cal.timeLabel(Cal.tod(m)) + '</b><small>' + Cal.info(day).label + (special ? ' · ' + special : '') + ' · <span aria-hidden="true">' + Cal.WEATHER_ICON[w.kind] + '</span> ' + Math.round(En.outdoor(s)) + '°</small></div>' +
      '<div class="pill speed" role="group" aria-label="سرعة الوقت">' + SPEEDS.map(([v, label, name]) => '<button type="button" class="' + (view.speed === v ? 'on' : '') + '" data-act="speed" data-arg="' + v + '" aria-pressed="' + (view.speed === v) + '" aria-label="' + name + '" title="' + name + '"><bdi dir="ltr">' + label + '</bdi></button>').join('') + '</div></div>' +
      statusChips(s) +
      '<button type="button" class="phone-btn" data-key="phone" data-act="phone" aria-label="الموبايل' + (unread ? '، فيه ' + unread + ' تنبيه' : '') + '" title="الموبايل (M)"><span aria-hidden="true">📱</span>' + (unread ? '<em class="badge">' + unread + '</em>' : '') + '</button>';
  };

  /* الشغل اللي في إيدك والزبون اللي وراك */
  UI.dock = (s) => {
    const c = CS.Interact.followId && C.get(s, CS.Interact.followId);
    let follow = '';
    if (c) {
      const g = DATA.gameById[c.game];
      follow = '<div class="follow" data-key="follow"><span class="follow-who"><span aria-hidden="true">' + c.face + '</span> <b>' + esc(c.name) + '</b> ماشي وراك<small>' + g.icon + ' ' + g.name + '</small></span>' +
        D.btn('على الأنسب', 'seat-follow', { cls: 'small primary' }) + D.btn('سيبه', 'unfollow', { cls: 'small ghost' }) + '</div>';
    }
    return follow + activityBar(s);
  };

  /* ---------- الموبايل واللوحات ---------- */
  const PHONE = [['me', '🧍', 'حالتي'], ['map', '🗺️', 'الخريطة'], ['mail', '✉️', 'الرسايل'], ['wallet', '👛', 'المحفظة'], ['goals', '💍', 'الأهداف'], ['reports', '📊', 'التقارير'], ['hire', '👥', 'التوظيف'], ['settings', '⚙️', 'الإعدادات']];

  function mapView(s) {
    const P = CS.Game3D.player;
    const busy = !!s.player.activity;
    return '<p class="note">بتمشي لحد هناك على طول، والمشوار بياخد وقته. أو اتمشى بنفسك وإنت بتتفرج.</p><ul class="rows">' + UI.PLACES.map((p) => {
      const dist = P ? Math.hypot(p.x - P.x, p.z - P.z) : 0;
      return '<li class="row" data-key="go-' + p.id + '"><div><b>' + p.icon + ' ' + p.name + '</b><small>' + (dist < 3 ? 'إنت هنا' : Math.round(dist) + ' متر') + '</small></div><div class="row-actions">' + D.btn('روح', 'travel', { arg: p.id, cls: 'small', disabled: busy || dist < 3 }) + '</div></li>';
    }).join('') + '</ul>';
  }

  function phoneBody(s) {
    const tab = view.phoneTab;
    if (tab === 'me') return UI.meView(s);
    if (tab === 'map') return mapView(s);
    return UI.appBody(s, view, tab);
  }

  function partsBody(s) {
    const tabs = [['parts', 'قطع'], ['upgrades', 'تجهيزات'], ['tools', 'أدوات'], ['supplies', 'مستلزمات']];
    if (!tabs.some(([id]) => id === view.appTab.store)) view.appTab.store = 'parts';
    return '<p class="speech">عم رضا: «اتفضل يا معلّم، أحسن قطع في الحتة»</p>' +
      '<div class="tabs sub" role="tablist">' + tabs.map(([id, label]) => '<button type="button" role="tab" aria-selected="' + (view.appTab.store === id) + '" class="tab' + (view.appTab.store === id ? ' on' : '') + '" data-act="subtab" data-arg="store" data-arg2="' + id + '">' + label + '</button>').join('') + '</div>' +
      '<div class="os-body" data-key="parts-' + view.appTab.store + '">' + UI.APPS.store.render(s, view) + '</div>';
  }

  const cashLine = (s) => 'معاك ' + U.money(s.money.cash);
  const PANELS = {
    computer: { title: '💻 كمبيوتر المحل', sub: cashLine, body: (s) => UI.screens.computer(s, view) },
    workshop: { title: '🔧 الورشة', sub: cashLine, body: (s) => UI.screens.workshop(s, view) },
    parts: { title: '🔩 محل عم رضا', sub: cashLine, body: partsBody },
    place: { title: '💻 اللابتوب في البيت', sub: () => 'تتعلّم أو تشتغل من البيت', body: (s) => '<div class="activities">' + ['course', 'freelance'].map((id) => UI.activityCard(s, id)).join('') + '</div>' },
    phone: { title: '📱 الموبايل', sub: (s) => Cal.timeLabel(Cal.tod(s.time.minute)) + ' · ' + cashLine(s), body: phoneBody }
  };
  UI.PANELS = PANELS;

  UI.panelHtml = (s) => {
    const id = view.panel;
    const P = PANELS[id];
    if (!P) return '';
    const phone = id === 'phone';
    const badge = { mail: UI.unread(s), wallet: UI.urgentBills(s) };
    const bar = phone ? '<nav class="phone-tabs" aria-label="تطبيقات الموبايل" data-key="ptabs">' + PHONE.map(([t, icon, name]) => '<button type="button" class="phone-tab' + (view.phoneTab === t ? ' on' : '') + '" data-act="phone" data-arg="' + t + '" aria-current="' + (view.phoneTab === t) + '"><span aria-hidden="true">' + icon + (badge[t] ? '<em class="badge">' + badge[t] + '</em>' : '') + '</span><small>' + name + '</small></button>').join('') + '</nav>' : '';
    return '<div class="win-back" data-act="close-panel" data-key="wback"></div>' +
      '<section class="win win-' + id + '" role="dialog" aria-label="' + esc(P.title.slice(P.title.indexOf(' ') + 1)) + '" data-key="win-' + id + '">' +
      '<header data-key="whead"><div><h2>' + P.title + '</h2><small>' + P.sub(s) + '</small></div>' + D.btn('✕', 'close-panel', { cls: 'close', aria: 'اقفل' }) + '</header>' + bar +
      '<div class="win-body" data-key="wbody-' + id + (phone ? view.phoneTab : '') + '">' + activityBar(s) + P.body(s) + '</div></section>';
  };

  /* ---------- النوافذ ---------- */
  const plain = (t) => String(t).replace(/<[^>]*>/g, '');
  UI.sheetHtml = (c) => {
    const sh = view.sheet;
    return '<div class="backdrop" data-act="close-sheet" data-key="backdrop"></div>' +
      '<section class="sheet" role="dialog" aria-label="' + esc(plain(c.title)) + '" data-key="sheet-' + sh.type + '-' + (sh.id || '') + '"><header><div><h2>' + c.title + '</h2>' + (c.sub ? '<small>' + c.sub + '</small>' : '') + '</div>' + D.btn('✕', 'close-sheet', { cls: 'close', aria: 'اقفل' }) + '</header><div class="sheet-body">' + (sh.type !== 'sleep' && UI.s ? activityBar(UI.s) : '') + c.body + '</div></section>';
  };
  const modal = (key, title, body, foot, cls) =>
    '<div class="overlay" data-key="ov-' + key + '"><section class="modal ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(plain(title)) + '"><h2>' + title + '</h2>' + body + '<div class="modal-foot">' + foot + '</div></section></div>';

  UI.controlsHelp = () => (CS.Game3D.player && CS.Game3D.player.touch
    ? '<ul class="help"><li><span aria-hidden="true">🕹️</span><p>الدراع اللي على الشمال للمشي.</p></li><li><span aria-hidden="true">👀</span><p>اسحب بصباعك على الشاشة عشان تبص حواليك.</p></li><li><span aria-hidden="true">👆</span><p>بص على الحاجة ودوس الزرار، أو دوس عليها على طول.</p></li></ul>'
    : '<ul class="help"><li><span aria-hidden="true">⌨️</span><p><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> للمشي، و<kbd>Shift</kbd> للجري، والأسهم تلف بيك.</p></li><li><span aria-hidden="true">🖱️</span><p>اسحب بالماوس تبص حواليك، أو كليك على الشاشة والماوس يتحكم في النظر (Esc يسيبه).</p></li><li><span aria-hidden="true">👆</span><p><kbd>E</kbd> أو كليك على الحاجة اللي باصص عليها. <kbd>M</kbd> للموبايل، والمسافة توقف الوقت.</p></li></ul>');

  function helpModal() {
    const items = [
      ['🏪', 'افتح المحل من الشتر. الزبون يستنى جوه: روحله، خده لجهاز عليه سهم أخضر. خلّي المكان نضيف والبوفيه مليان.'],
      ['🔧', 'ترابيزة الورشة ورا في المحل: افحص الأول، شخّص صح، وبعدين اشتري القطعة وسلّم بسعر معقول.'],
      ['💻', 'كمبيوتر المحل على الكاونتر: أجهزة وأسعار وفواتير وألعاب. وقطع الغيار كمان عند عم رضا.'],
      ['🧍', 'إنت بني آدم: كُل ونام وشوف أهلك وأصحابك، كله في مكانه في الحتة. وظّف حد عشان المحل يفضل فاتح من غيرك.'],
      ['⏱️', 'الوقت ماشي لوحده. وقّفه أو سرّعه من فوق، ولو بتعمل حاجة طويلة دوس «عدّي الوقت».'],
      ['🚓', 'مواعيد القفل: 10 بالليل شتاءً (11 الخميس والجمعة)، و11 صيفاً (12)، وفي رمضان والعيد لحد 2.'],
      ['💍', 'الهدف: تكبّر المحل وتجمع فلوس الشبكة والشقة والعفش والفرح.']
    ];
    return modal('help', 'إزاي تلعب', UI.controlsHelp() + '<ul class="help">' + items.map(([i, t]) => '<li><span aria-hidden="true">' + i + '</span><p>' + t + '</p></li>').join('') + '</ul>', D.btn('تمام', 'close-help', { cls: 'primary' }));
  }

  function saveModal() {
    const b = view.saveBox;
    if (b.mode === 'export') {
      return modal('export', 'نسخة من الحفظ', '<p>انسخ النص ده واحفظه في أي مكان. لما تحب ترجع للعبة الصقه في «استرجع حفظ».</p><textarea readonly id="save-text" rows="6" dir="ltr">' + esc(b.text) + '</textarea>',
        D.btn('انسخ', 'copy-save', { cls: 'primary' }) + (root.__ARTIFACT__ ? '' : D.btn('نزّل ملف', 'download-save')) + D.btn('اقفل', 'close-save', { cls: 'ghost' }));
    }
    return modal('import', 'استرجاع حفظ', '<p>الصق نص الحفظ هنا، أو اختار الملف اللي نزّلته.</p><textarea data-input="import" rows="6" dir="ltr" aria-label="نص الحفظ">' + esc(b.text) + '</textarea><label class="file">ملف الحفظ<input type="file" data-change="import-file" accept=".json,.txt,application/json,text/plain"></label>' + (UI.s && view.screen === 'game' ? '<p class="note warn">اللعبة الحالية هتتبدل بالحفظ ده.</p>' : ''),
      D.btn('استرجع', 'import-go', { cls: 'primary' }) + D.btn('اقفل', 'close-save', { cls: 'ghost' }));
  }

  function summaryModal(s, r) {
    const cats = (dir) => Object.entries(r.cats[dir] || {}).filter(([k, v]) => k !== 'loan' && k !== 'gam3eya' && v > 0).sort((a, b) => b[1] - a[1])
      .map(([k, v]) => '<li><span>' + (CS.Econ.CATS[k] || k) + '</span><b class="' + (dir === 'in' ? 'good' : 'bad') + '">' + (dir === 'in' ? '+' : '−') + U.num(v) + '</b></li>').join('');
    const day = Cal.day(s.time.minute);
    const notes = [];
    for (const b of CS.Econ.unpaid(s)) if (b.due - day <= 3) notes.push((b.due < day ? 'متأخرة: ' : 'مستحقة قريب: ') + b.name + ' (' + U.money(b.amount) + ')');
    const broken = s.devices.filter((d) => d.fault).length;
    if (broken) notes.push(broken === 1 ? 'فيه جهاز عطلان' : 'فيه ' + broken + ' أجهزة عطلانة');
    const out = Object.entries(s.shop.buffet).filter(([, b]) => b.carried && !b.stock).map(([id]) => DATA.buffet[id].name);
    if (out.length) notes.push('خلص من البوفيه: ' + out.join('، '));
    const net = r.in - r.out;
    return modal('sum' + r.day, 'حساب ' + Cal.info(r.day).label,
      '<div class="stats"><div class="stat"><span>دخل</span><b>' + U.money(r.in) + '</b></div><div class="stat"><span>مصاريف</span><b>' + U.money(r.out) + '</b></div><div class="stat"><span>الصافي</span><b class="' + (net >= 0 ? 'good' : 'bad') + '">' + U.signed(net) + ' ج</b></div><div class="stat"><span>زباين</span><b>' + r.served + (r.lost ? ' <small>ومشي ' + r.lost + '</small>' : '') + '</b></div></div>' +
      (r.rating ? '<p>متوسط تقييم النهارده: ' + D.stars(r.rating) + ' ' + r.rating.toFixed(1) + '</p>' : '') +
      '<ul class="mini">' + cats('in') + cats('out') + '</ul>' +
      (notes.length ? '<div class="alert warn"><b>خلّي بالك</b><ul class="bullets">' + notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul></div>' : ''),
      D.btn('يوم جديد، يلا', 'close-summary', { cls: 'primary' }));
  }

  UI.topModal = (s) => {
    if (view.confirm) {
      const c = view.confirm;
      return modal('confirm', c.title, '<p>' + esc(c.text) + '</p>', D.btn(c.yes || 'تمام', 'confirm-yes', { cls: 'primary' + (c.tone === 'danger' ? ' danger' : '') }) + D.btn(c.no || 'لأ', 'confirm-no', { cls: 'ghost' }));
    }
    if (view.saveBox) return saveModal();
    if (view.help) return helpModal();
    if (!s || view.screen !== 'game') return '';
    if (s.decisions.length) {
      const q = s.decisions[0];
      return modal(q.id, q.face + ' ' + q.title, '<p class="speech">' + esc(q.text) + '</p>', q.options.map((o, i) => D.btn(o.label, 'decide', { arg: q.id, arg2: i, cls: i === 0 ? 'primary' : '' })).join(''));
    }
    if (view.victory) {
      return modal('victory', '💍 مبروك يا عريس!', '<div class="party" aria-hidden="true">🎉 🥁 🎊 💐 🎉</div><p>حققت الحلم في ' + U.count(Cal.day(s.time.minute) + 1, 'day') + '. خدمت ' + U.count(s.customers.served, 'customer') + ' وصلّحت ' + U.count(s.stats.repairsOk, 'device') + '.</p><p>المحل لسه بتاعك، وتقدر تكمّل تكبّره.</p>', D.btn('كمّل المشوار', 'close-victory', { cls: 'primary' }), 'victory');
    }
    if (view.summary) return summaryModal(s, view.summary);
    if (view.welcome) {
      const msg = s.inbox.find((m) => m.from === 'عم صابر') || s.inbox[0];
      return modal('welcome', msg ? msg.face + ' ' + esc(msg.title) : 'أهلاً',
        (msg ? '<p class="speech">' + esc(msg.body) + '</p><p class="note">— ' + esc(msg.from) + '</p>' : '') + UI.controlsHelp() + '<p><b>أول خطوة:</b> امشي ناحية محلك وافتح الشتر.</p>',
        D.btn('يلا بينا', 'close-welcome', { cls: 'primary' }) + D.btn('إزاي تلعب', 'help'));
    }
    return '';
  };

  /* ---------- البداية والنهاية ---------- */
  UI.startScreen = (save, canStore) => {
    const f = view.form;
    const diffs = Object.entries(DATA.difficulty).map(([id, d]) => '<button type="button" class="diff' + (f.difficulty === id ? ' on' : '') + '" role="radio" aria-checked="' + (f.difficulty === id) + '" data-act="difficulty" data-arg="' + id + '"><b>' + d.label + '</b><small>' + d.desc + '</small></button>').join('');
    return '<div class="start" data-key="start"><div class="start-inner">' +
      '<div class="storefront"><div class="start-sign"><h1>محاكي السايبر</h1><p>عيش يومك صاحب سايبر في الحتة</p></div><div class="slats" aria-hidden="true"></div></div>' +
      (CS.UI.three === false ? '<div class="alert bad"><b>المتصفح ده مش بيشغّل الرسومات</b><p>اللعبة محتاجة WebGL2. حدّث المتصفح أو جرّب Chrome أو Firefox.</p></div>' : '') +
      (save ? D.btn('<span>كمّل اللعب</span><small>' + esc(save.shop) + ' · اليوم ' + (save.day + 1) + ' · ' + U.money(save.cash) + '</small>', 'continue', { cls: 'sign-btn big two-line', key: 'continue', disabled: CS.UI.three === false }) : '') +
      '<section class="start-card" data-key="newcard"><h2>' + (save ? 'أو ابدأ من الأول' : 'لعبة جديدة') + '</h2>' +
      '<label class="field">اسمك<input type="text" data-input="name" maxlength="18" placeholder="المعلّم" value="' + esc(f.name) + '" autocomplete="off"></label>' +
      '<label class="field">اسم المحل<input type="text" data-input="shop" maxlength="22" placeholder="سايبر النجوم" value="' + esc(f.shop) + '" autocomplete="off"></label>' +
      '<div class="difficulty" role="radiogroup" aria-label="الصعوبة">' + diffs + '</div>' +
      D.btn('ابدأ لعبة جديدة', 'new-game', { cls: 'primary big wide', disabled: CS.UI.three === false }) + '</section>' +
      '<div class="start-links">' + D.btn('إزاي تلعب', 'help', { cls: 'ghost' }) + D.btn('استرجع حفظ', 'import-open', { cls: 'ghost' }) + '</div>' +
      (canStore ? '' : '<p class="note warn">المتصفح مانع الحفظ التلقائي. انسخ الحفظ من الإعدادات قبل ما تقفل.</p>') +
      '</div></div>';
  };

  UI.overScreen = (s, week) =>
    '<div class="start over" data-key="over"><div class="start-inner">' +
    '<div class="storefront"><div class="start-sign"><h1>المحل اتقفل</h1><p>' + esc(s.shop.name) + '</p></div><div class="slats closed" aria-hidden="true"></div></div>' +
    '<section class="start-card"><p class="lead">' + esc(s.over.reason) + '</p><div class="stats">' +
    '<div class="stat"><span>صمدت</span><b>' + U.count(s.over.day + 1, 'day') + '</b></div><div class="stat"><span>زباين</span><b>' + U.num(s.customers.served) + '</b></div>' +
    '<div class="stat"><span>تصليحات</span><b>' + U.num(s.stats.repairsOk) + '</b></div><div class="stat"><span>تجميعات</span><b>' + U.num(s.workshop.builds) + '</b></div></div>' +
    (week && week.day < s.over.day ? D.btn('ارجع لأول الأسبوع (اليوم ' + (week.day + 1) + ')', 'rewind', { cls: 'primary wide' }) : '') +
    D.btn('ابدأ لعبة جديدة', 'to-menu', { cls: 'wide' }) + '</section></div></div>';
})(window);
