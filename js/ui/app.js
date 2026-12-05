/* تشغيل اللعبة: العالم، الساعة، النوافذ، الإدخال، والحفظ. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const { U, D, Cal, State, Engine: En, Life: L, Events: Ev, Sound: Snd } = CS;
  const UI = CS.UI;
  const I = CS.Interact;
  const Game = CS.Game3D;
  const doc = root.document;
  const A = UI.actions;

  const SAVE_KEY = 'cyberSim.save.v1';
  const WEEK_KEY = 'cyberSim.week.v1';
  const SPEED_MS = { 1: 600, 3: 200, 10: 60 };

  const view = UI.view;
  const fresh = () => ({
    speed: 1, panel: null, phoneTab: 'me', sheet: null, confirm: null, summary: null, pendingSummary: null, welcome: false, victory: false,
    help: false, saveBox: null, wtab: 'repair', job: null, diag: null, build: null, pcBuild: null, app: null, appTab: {},
    mail: null, hover: null, chartTable: false, upCat: null, gamTurn: 5, skipping: false, preferSlot: null
  });
  Object.assign(view, fresh(), { screen: 'start', form: { name: '', shop: '', difficulty: 'real' } });
  UI.s = null;

  const el = (id) => doc.getElementById(id);

  /* ---------- الحفظ ---------- */
  const store = {
    get(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { root.localStorage.removeItem(k); } catch (e) { /* التخزين مقفول */ } }
  };
  const canStore = store.set('cyberSim.test', '1');
  /* ملف الحفظ ممكن ييجي من برّه، فبنشيل أي رموز ممكن تتحول لكود في الصفحة */
  const clean = (raw) => JSON.stringify(JSON.parse(raw, (k, v) => (typeof v === 'string' ? v.replace(/[<>]/g, '').replace(/["'`]/g, '’') : v)));

  let saveTimer = null;
  UI.save = () => {
    clearTimeout(saveTimer);
    saveTimer = null;
    const s = UI.s;
    if (!s || s.over || view.screen !== 'game') return false;
    return store.set(SAVE_KEY, State.serialize(s));
  };
  const saveSoon = () => { if (!saveTimer) saveTimer = setTimeout(UI.save, 400); };

  const peekCache = {};
  function peek(key) {
    const raw = store.get(key);
    if (!raw) return null;
    if (peekCache[key] && peekCache[key].raw === raw) return peekCache[key];
    try {
      const d = JSON.parse(clean(raw));
      return (peekCache[key] = { raw, shop: d.shop.name, day: Cal.day(d.time.minute), cash: d.money.cash });
    } catch (e) { return null; }
  }

  /* ---------- بداية ونهاية ---------- */
  let lastHour = 0;
  let lastDay = 0;
  let lastSpeed = 1;
  function begin(state, isNew) {
    UI.s = state;
    Object.assign(view, fresh(), { screen: 'game', welcome: !!isNew });
    Snd.enabled = state.settings.sound !== false;
    lastHour = Math.floor(state.time.minute / 60);
    lastDay = Cal.day(state.time.minute);
    lastSpeed = 1;
    clearToasts();
    I.reset();
    if (state.over) view.screen = 'over';
    else if (UI.three) Game.load(state);
    UI.save();
    UI.render();
  }
  function newGame() {
    const f = view.form;
    const strip = (v) => v.replace(/[<>"'`]/g, '').trim();
    const s = State.create({ name: strip(f.name), shopName: strip(f.shop), difficulty: f.difficulty });
    store.del(WEEK_KEY);
    begin(s, true);
    store.set(WEEK_KEY, State.serialize(s));
  }
  function load(raw) {
    try {
      begin(State.deserialize(clean(raw)), false);
      return true;
    } catch (e) {
      UI.toast('الحفظ ده مش صالح أو ناقص', 'bad');
      return false;
    }
  }
  function endGame() {
    store.del(SAVE_KEY);
    Object.assign(view, { screen: 'over', panel: null, sheet: null, confirm: null, summary: null, saveBox: null, help: false });
    if (UI.three) Game.unload();
    I.reset();
    Snd.play('error');
  }

  /* ---------- النوافذ ---------- */
  const modalOpen = () => !!(view.confirm || view.saveBox || view.help || (view.screen === 'game' && UI.s && (view.summary || view.welcome || view.victory || UI.s.decisions.length)));
  const busy = () => view.screen !== 'game' || !!(view.panel || view.sheet) || modalOpen();
  const releaseMouse = () => { if (UI.three) Game.player.release(); };

  UI.scrollTop = () => { const b = doc.querySelector('.win-body'); if (b) b.scrollTop = 0; };
  UI.changed = (noSave) => { if (!noSave) saveSoon(); UI.render(); };
  UI.resume = () => { if (view.speed === 0) view.speed = lastSpeed || 1; };
  UI.openPanel = (name, extra) => {
    view.panel = name;
    view.sheet = null;
    Object.assign(view, extra);
    releaseMouse();
    UI.render();
  };
  UI.closePanel = () => { view.panel = null; view.sheet = null; view.preferSlot = null; UI.render(); };
  UI.closeAll = () => { view.panel = null; view.sheet = null; view.preferSlot = null; };
  UI.openSheet = (sheet) => { view.sheet = sheet; releaseMouse(); UI.render(); };
  UI.closeSheet = () => { view.sheet = null; UI.render(); };
  UI.confirm = (c) => { view.confirm = c; releaseMouse(); UI.render(); };
  UI.result = (r, okText) => {
    if (!r) return false;
    if (!r.ok) {
      if (r.msg) { UI.toast(r.msg, 'bad'); Snd.play('error'); }
      return false;
    }
    const text = okText || r.msg;
    if (text) UI.toast(text, 'good');
    UI.changed();
    return true;
  };

  /* ---------- التنبيهات ---------- */
  function clearToasts() { el('toasts').textContent = ''; }
  /* link: اسم تطبيق الموبايل اللي يتفتح لو دوست */
  UI.toast = (text, tone, link) => {
    const box = el('toasts');
    if (Array.from(box.children).some((c) => c.textContent === text)) return;
    const t = doc.createElement(link ? 'button' : 'div');
    t.className = 'toast ' + (tone || 'info');
    t.textContent = text;
    if (link) { t.type = 'button'; t.dataset.act = 'phone'; t.dataset.arg = link; }
    if (link) t.addEventListener('click', () => setTimeout(() => t.remove(), 0));
    box.appendChild(t);
    while (box.children.length > 3) box.firstElementChild.remove();
    setTimeout(() => t.remove(), tone === 'bad' ? 5200 : 3600);
  };

  /* ---------- الرسم ---------- */
  let queued = false;
  let heldAt = 0;
  UI.render = () => {
    if (queued) return;
    queued = true;
    root.requestAnimationFrame(paint);
  };
  function fadeFor(s) {
    const a = s.player.activity;
    if (!a) return '';
    if (a.kind === 'sleep') return a.data.id === 'nap' ? 'nap' : 'sleep';
    return a.kind === 'hospital' ? 'nap' : '';
  }
  function paint() {
    queued = false;
    /* وإنت ضاغط بصباعك على زرار منغيرش الشاشة من تحته */
    if (heldAt && Date.now() - heldAt < 700) { setTimeout(UI.render, 90); return; }
    const app = el('app');
    const s = UI.s;
    const inGame = view.screen === 'game' && s;
    app.dataset.screen = view.screen;
    app.dataset.fade = inGame ? fadeFor(s) : '';
    D.morph(el('hud'), inGame ? UI.hud(s) : '');
    D.morph(el('dock'), inGame ? UI.dock(s) : '');
    let layer = '';
    if (view.screen === 'start') layer = UI.startScreen(peek(SAVE_KEY), canStore);
    else if (view.screen === 'over' && s) layer = UI.overScreen(s, peek(WEEK_KEY));
    else if (inGame) {
      if (view.panel) layer = UI.panelHtml(s);
      if (view.sheet) {
        const make = UI.sheets[view.sheet.type];
        const content = make && make(s, view, view.sheet);
        if (content) layer += UI.sheetHtml(content);
        else view.sheet = null;
      }
    }
    layer += UI.topModal(s);
    D.morph(el('layer'), layer);
    const covered = !!layer;
    app.classList.toggle('covered', covered);
    /* التنبيهات متغطيش على أي نافذة مفتوحة */
    doc.body.classList.toggle('windowed', covered);
    if (covered && doc.pointerLockElement) releaseMouse();
    focusModal();
  }
  let focused = null;
  function focusModal() {
    const m = doc.querySelector('.modal');
    const key = m ? m.parentNode.getAttribute('data-key') : null;
    if (key && key !== focused) {
      const b = m.querySelector('.modal-foot .btn');
      if (b) b.focus({ preventScroll: true });
    }
    focused = key;
  }

  /* ---------- حلقة الوقت ---------- */
  const running = () => !!(UI.s && view.screen === 'game' && view.speed > 0 && !UI.s.over && !modalOpen() && !doc.hidden);
  let last = Date.now();
  let acc = 0;
  function loop() {
    const now = Date.now();
    const dt = Math.min(1000, now - last);
    last = now;
    if (!running()) { acc = 0; return; }
    acc += dt;
    let n = 0;
    while (running() && acc >= SPEED_MS[view.speed] && n < 40) {
      En.tick(UI.s);
      acc -= SPEED_MS[view.speed];
      n++;
    }
    if (n >= 40) acc = 0;
    if (n) afterTime();
  }
  function afterTime() {
    const s = UI.s;
    if (!s) return;
    const h = Math.floor(s.time.minute / 60);
    if (h !== lastHour) { lastHour = h; UI.save(); }
    const d = Cal.day(s.time.minute);
    if (d !== lastDay) {
      lastDay = d;
      if (d % 7 === 0 && !s.over) store.set(WEEK_KEY, State.serialize(s));
    }
    UI.render();
  }

  /* ---------- أحداث اللعبة ---------- */
  function showSummary() {
    if (!view.pendingSummary || !UI.s) return;
    if (UI.s.settings.daySummary) { view.summary = view.pendingSummary; releaseMouse(); }
    view.pendingSummary = null;
  }
  let quiet = [];
  CS.bus.on((type, d) => {
    const s = UI.s;
    if (!s || view.screen !== 'game') return;
    if (view.skipping) {
      if (type === 'toast' && (d.tone === 'bad' || d.sound === 'win')) quiet.push(d);
      if (type !== 'newday' && type !== 'gameover' && type !== 'victory') return;
    }
    switch (type) {
      case 'toast':
        UI.toast(d.text, d.tone);
        if (d.sound) Snd.play(d.sound);
        if (d.tone === 'bad' && s.settings.pauseEvents && view.speed > 1) { view.speed = 1; lastSpeed = 1; }
        break;
      case 'message': UI.toast('📩 رسالة من ' + d.from + ': ' + d.title, 'info', 'mail'); Snd.play('notify'); break;
      case 'decision': Snd.play('notify'); view.sheet = null; releaseMouse(); break;
      case 'sound': Snd.play(d.name); break;
      case 'money': Snd.play('coin'); break;
      case 'shop':
        Snd.play('shutter');
        if (!d.open && !L.asleep(s)) showSummary();
        break;
      case 'newday':
        view.pendingSummary = d;
        if (!view.skipping && !s.shop.open && !L.asleep(s)) showSummary();
        break;
      case 'woke': showSummary(); break;
      case 'gameover': endGame(); break;
      case 'victory': view.victory = true; releaseMouse(); Snd.play('win'); break;
      default: break;
    }
    UI.render();
  });

  /* ---------- الأوامر العامة ---------- */
  A.interact = () => Game.interact();
  A.phone = (tab) => {
    if (view.screen !== 'game') return;
    if (view.panel === 'phone' && !tab) return UI.closePanel();
    if (tab === 'wallet' && !view.appTab.wallet) view.appTab.wallet = 'bills';
    UI.openPanel('phone', { phoneTab: tab || view.phoneTab });
    UI.scrollTop();
  };
  A['close-panel'] = () => UI.closePanel();
  A.travel = (id) => {
    const s = UI.s;
    const p = UI.PLACES.find((x) => x.id === id);
    if (!p || !s) return;
    if (s.player.activity) return UI.result({ ok: false, msg: 'خلّص اللي في إيدك الأول' });
    const min = Math.max(1, Math.ceil(Math.hypot(p.x - Game.player.x, p.z - Game.player.z) / 50));
    UI.closePanel();
    En.advance(s, min);
    if (view.screen !== 'game') return;
    Game.teleport(p.x, p.z, p.yaw);
    Game.snap();
    UI.resume();
    afterTime();
  };

  /* اللي تشتريه من مكان فاضي بيتركّب فيه */
  for (const act of ['buy-preset', 'buy-console']) {
    const base = A[act];
    A[act] = (id) => {
      const n = UI.s.devices.length;
      base(id);
      if (view.preferSlot && UI.s.devices.length > n) {
        UI.s.devices[UI.s.devices.length - 1].slot = view.preferSlot;
        view.preferSlot = null;
        UI.toast('اتركّب في المكان اللي اخترته', 'good');
      }
    };
  }

  A.speed = (v) => { view.speed = Number(v); if (view.speed) lastSpeed = view.speed; };
  A.skip = () => {
    const s = UI.s;
    if (!s || !s.player.activity) return;
    quiet = [];
    view.skipping = true;
    En.skipActivity(s);
    view.skipping = false;
    for (const t of quiet.slice(-3)) UI.toast(t.text, t.tone);
    if (!s.over && view.screen === 'game') {
      Game.snap();
      if (!L.asleep(s) && !s.shop.open) showSummary();
      UI.resume();
      UI.save();
    }
    afterTime();
  };
  A['cancel-activity'] = () => {
    const a = UI.s.player.activity;
    const slept = a && a.kind === 'sleep';
    if (UI.result(L.cancel(UI.s)) && slept) showSummary();
  };
  A['close-sheet'] = () => UI.closeSheet();
  A['confirm-yes'] = () => { const c = view.confirm; view.confirm = null; if (c && c.onYes) c.onYes(); };
  A['confirm-no'] = () => { view.confirm = null; };
  A.decide = (id, i) => { if (UI.result(Ev.resolve(UI.s, id, Number(i)))) UI.resume(); };
  A['close-summary'] = () => { view.summary = null; UI.resume(); };
  A['close-welcome'] = () => {
    view.welcome = false;
    const m = UI.s.inbox.find((x) => x.from === 'عم صابر');
    if (m) m.read = true;
    UI.changed();
  };
  A['close-victory'] = () => { view.victory = false; UI.changed(); };
  A.help = () => { view.help = true; releaseMouse(); };
  A['close-help'] = () => { view.help = false; };

  /* الإعدادات والحفظ */
  A.setting = (key) => {
    const st = UI.s.settings;
    st[key] = st[key] === false;
    if (key === 'sound') { Snd.enabled = st.sound; Snd.play('coin'); }
    UI.changed();
  };
  A['save-now'] = () => UI.result(UI.save() ? { ok: true, msg: 'اتحفظت' } : { ok: false, msg: 'المتصفح مانع الحفظ. انسخ الحفظ واحتفظ بيه' });
  A.export = () => { view.saveBox = { mode: 'export', text: State.serialize(UI.s) }; };
  A['import-open'] = () => { view.saveBox = { mode: 'import', text: '' }; };
  A['close-save'] = () => { view.saveBox = null; };
  A['copy-save'] = () => {
    const box = el('save-text');
    const fallback = () => {
      if (box) { box.focus(); box.select(); }
      let ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      UI.toast(ok ? 'اتنسخ' : 'النص متحدد، انسخه بإيدك', ok ? 'good' : 'warn');
    };
    const text = view.saveBox && view.saveBox.text;
    if (root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(text).then(() => UI.toast('اتنسخ', 'good'), fallback);
    else fallback();
  };
  A['download-save'] = () => {
    const blob = new Blob([view.saveBox.text], { type: 'application/json' });
    const link = doc.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'cyber-sim-save.json';
    doc.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };
  A['import-go'] = () => {
    const text = ((view.saveBox && view.saveBox.text) || '').trim();
    if (!text) return UI.toast('الصق نص الحفظ الأول', 'warn');
    if (load(text)) UI.toast('رجّعنا الحفظ', 'good');
  };
  UI.changes['import-file'] = (value, arg, input) => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new root.FileReader();
    reader.onload = () => { if (load(String(reader.result))) UI.toast('رجّعنا الحفظ', 'good'); };
    reader.readAsText(file);
  };

  /* شاشة البداية */
  A.difficulty = (id) => { view.form.difficulty = id; };
  A['new-game'] = () => {
    if (!peek(SAVE_KEY)) return newGame();
    UI.confirm({ title: 'تبدأ من الأول؟', text: 'اللعبة المحفوظة هتتمسح.', yes: 'ابدأ جديد', tone: 'danger', onYes: newGame });
  };
  A.continue = () => { const save = peek(SAVE_KEY); if (save) load(save.raw); };
  A.rewind = () => { const week = peek(WEEK_KEY); if (week) load(week.raw); };
  A['to-menu'] = () => {
    if (view.screen === 'game') UI.save();
    Object.assign(view, fresh(), { screen: 'start' });
    UI.s = null;
    if (UI.three) Game.unload();
    I.reset();
    clearToasts();
  };

  /* ---------- الإدخال ---------- */
  doc.addEventListener('click', (ev) => {
    const hover = ev.target.closest('[data-hover]');
    if (hover) { view.hover = Number(hover.getAttribute('data-hover')); UI.render(); return; }
    const node = ev.target.closest('[data-act]');
    if (!node || node.disabled) return;
    const fn = UI.actions[node.dataset.act];
    if (!fn) return;
    ev.preventDefault();
    Snd.unlock();
    /* الزرار اللي فوق العالم ميفضلش متحدد، عشان المسافة تفضل للوقت */
    if (node.closest('#hud, #dock, #controls')) node.blur();
    fn(node.dataset.arg, node.dataset.arg2, node.dataset.arg3, node);
    UI.render();
  });
  doc.addEventListener('change', (ev) => {
    const node = ev.target.closest('[data-change]');
    if (!node) return;
    const fn = UI.changes[node.dataset.change];
    if (!fn) return;
    node._fresh = true;
    fn(node.value, node.dataset.arg, node);
    UI.render();
  });
  doc.addEventListener('input', (ev) => {
    const key = ev.target.dataset && ev.target.dataset.input;
    if (!key) return;
    if (key === 'import') { if (view.saveBox) view.saveBox.text = ev.target.value; }
    else view.form[key] = ev.target.value;
  });
  doc.addEventListener('pointerover', (ev) => {
    const t = ev.target.closest && ev.target.closest('[data-hover]');
    const v = t ? Number(t.getAttribute('data-hover')) : null;
    if (ev.pointerType === 'mouse' && v !== view.hover && (t || view.hover != null)) { view.hover = v; UI.render(); }
  });
  doc.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('#layer, #hud, #dock')) heldAt = Date.now(); }, true);
  const release = () => { if (heldAt) { heldAt = 0; UI.render(); } };
  doc.addEventListener('pointerup', release, true);
  doc.addEventListener('pointercancel', release, true);
  doc.addEventListener('pointerlockchange', () => { if (doc.pointerLockElement && busy()) releaseMouse(); });

  /* Esc يقفل اللي فوق الأول */
  function back() {
    if (view.confirm) view.confirm = null;
    else if (view.saveBox) view.saveBox = null;
    else if (view.help) view.help = false;
    else if (view.summary) { view.summary = null; UI.resume(); }
    else if (view.sheet) view.sheet = null;
    else if (view.panel === 'computer' && view.app) view.app = null;
    else if (view.panel === 'workshop' && (view.job || view.build)) { view.job = null; view.build = null; }
    else if (view.panel) UI.closePanel();
    else return false;
    return true;
  }
  const SPEED_KEYS = { Digit1: 1, Digit2: 3, Digit3: 10, Numpad1: 1, Numpad2: 3, Numpad3: 10 };
  doc.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if (back()) UI.render(); return; }
    if (view.screen !== 'game' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
    const tag = (ev.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (modalOpen()) return;
    if (ev.code === 'KeyM' || (ev.code === 'Tab' && !busy())) {
      ev.preventDefault();
      if (view.panel === 'phone') UI.closePanel();
      else if (!view.panel && !view.sheet) A.phone();
    } else if (ev.code === 'KeyE' && !busy()) {
      ev.preventDefault();
      Snd.unlock();
      Game.interact();
    } else if (tag === 'button' && (ev.code === 'Space' || ev.code === 'Enter')) return;
    else if (ev.code === 'Space') { ev.preventDefault(); view.speed = view.speed ? 0 : lastSpeed; }
    else if (SPEED_KEYS[ev.code]) A.speed(SPEED_KEYS[ev.code]);
    else return;
    UI.render();
  });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) UI.save(); last = Date.now(); });
  root.addEventListener('pagehide', () => UI.save());

  /* ---------- تشغيل العالم ---------- */
  const hooks = {
    speed: () => (running() ? view.speed : 0),
    covered: () => !!(view.panel || view.sheet || modalOpen()),
    inputAllowed: () => !busy(),
    interact: (t) => { Snd.unlock(); I.use(UI.s, t); },
    followId: () => I.followId,
    zone: (loc) => { I.zone(UI.s, loc); UI.render(); },
    frame: (target, posed) => I.frame(UI.s, target, posed),
    contextLost: () => UI.toast('الرسومات وقفت. حدّث الصفحة', 'bad')
  };
  try {
    UI.three = Game.init({ canvas: el('view3d'), hooks, joystick: el('joystick'), labels: el('labels'), minimap: el('minimap') });
  } catch (e) {
    root.console.error(e);
    UI.three = false;
  }
  if (UI.three) {
    const touch = (t) => el('app').classList.toggle('touch', t);
    Game.player.onTouch = (t) => { touch(t); UI.render(); };
    touch(Game.player.touch);
  }
  const goal = el('goal');
  I.init({ prompt: el('prompt'), button: el('act-btn'), crosshair: el('crosshair'), goal, arrow: goal.querySelector('.arrow'), goalText: goal.querySelector('b'), goalDist: goal.querySelector('small') });

  setInterval(loop, 100);
  UI.render();
  if ('serviceWorker' in root.navigator && !root.__ARTIFACT__ && /^https?:$/.test(root.location.protocol)) {
    root.addEventListener('load', () => root.navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})(window);
