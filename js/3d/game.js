/* حلقة العالم: الكاميرا والحركة، أوضاع الأنشطة، اللي باصص عليه، والرسم. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const PI = Math.PI;
  const RATE = { 0: 0, 1: 1, 3: 2, 10: 4 };
  const Game = { target: null, ready: false };

  let doc, canvas, R, atlas, detail, world, actors, ambient, player, hooks;
  let state = null, demo = null, env = null;
  let last = 0, time = 0, drawnAt = 0, slowFor = 0, exposure = null;
  /* الجودة: اختيار اللاعب، المستوى الشغال، وتصغير الدقة لو الجهاز تقل */
  let pref = 'auto', level = 'high', adaptive = 1;
  let pose = null, eye = [0.6, 1.73, -4.2], view = { yaw: PI, pitch: 0 };
  let colliders = [], interactList = [];

  Game.init = (opts) => {
    doc = root.document;
    canvas = opts.canvas;
    hooks = opts.hooks;
    R = G.createRenderer(canvas);
    if (!R) return false;
    R.setTiles(G.makeTiles());
    R.setNoise(G.makeNoiseTex());
    R.setNoise3(G.makeNoise3());
    if (CS.Faces) CS.Faces.init();
    atlas = G.makeAtlas();
    detail = G.detail = G.makeDetail();
    R.setDetail(detail.canvas);
    if (CS.DevArt) CS.DevArt.init();
    Game.setQuality(opts.quality || pref);
    world = G.createWorld(R, atlas);
    actors = G.createActors(world, atlas);
    ambient = G.createAmbient(atlas);
    player = G.createPlayer(canvas, opts.joystick);
    player.onTap = (pt) => tap(pt);
    ambient.onHonk = () => { if (state && CS.Sound) CS.Sound.play('horn'); };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); Game.ready = false; hooks.contextLost(); });
    canvas.addEventListener('webglcontextrestored', () => root.location.reload());
    Object.assign(Game, { player, world, actors, ambient, renderer: R, atlas, detail, ready: true });
    CS.Overlay.init(opts.labels, opts.minimap);
    /* الخطوط بتيجي متأخر: ارسم اليفط تاني لما توصل */
    if (doc.fonts && doc.fonts.load) {
      const redraw = () => { atlas.redrawAll(); detail.redrawAll(); R.setDetail(detail.canvas); if (CS.DevArt) CS.DevArt.redraw(); };
      Promise.all([doc.fonts.load('64px Lalezar', 'سايبر'), doc.fonts.load('700 32px Cairo', 'سايبر')])
        .then(redraw).catch(() => {});
      doc.fonts.ready.then(redraw).catch(() => {});
    }
    last = root.performance.now();
    root.requestAnimationFrame(loop);
    return true;
  };

  /* حالة للعرض ورا شاشة البداية */
  function makeDemo() {
    const muted = CS.bus.muted;
    CS.bus.muted = true;
    const s = CS.State.create({ seed: 12 });
    s.time.minute = 17 * 60 + 25;
    s.shop.open = true;
    s.shop.upgrades.sign = true;
    for (let i = 0; i < 12 && s.customers.list.length < 5; i++) CS.Customers.arrive(s, CS.Customers.make(s, ['uni', 'school', 'worker'][i % 3]));
    for (const c of s.customers.list.slice(0, 4)) {
      const d = CS.Customers.bestDevice(s, c);
      if (d) CS.Customers.seat(s, c.id, d.id);
    }
    CS.bus.muted = muted;
    return s;
  }

  Game.load = (s) => {
    state = s;
    pose = null;
    const p = s.player.pos;
    if (Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) && Math.abs(p[0]) < 33 && p[1] > -25 && p[1] < 16) player.set(p[0], p[1], p[2]);
    else player.set(0, -0.1, PI); /* نص الشارع قدام المحل: أول لقطة بتبان فيها الواجهة واليافطة كلها */
    CS.Overlay.clear();
    ambient.reset();
    actors.snap(s);
    view = { yaw: player.yaw, pitch: player.pitch };
    exposure = null;
  };
  Game.unload = () => {
    state = null;
    pose = null;
    if (player) { player.release(); player.enabled = false; }
    if (actors) actors.clear();
    demo = null;
    CS.Overlay.clear();
  };
  /* بعد تعدية وقت طويل: كل واحد في مكانه */
  Game.snap = () => { if (state && Game.ready) { actors.snap(state); CS.Overlay.clear(); } };
  Game.teleport = (x, z, yaw) => { if (player) player.set(x, z, yaw); exposure = null; };

  /* 'auto' بيختار حسب الجهاز وبينزل لوحده لو تقيل */
  const autoLevel = () => (root.matchMedia && root.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high');
  Game.setQuality = (name) => {
    pref = G.QUALITY[name] ? name : 'auto';
    level = pref === 'auto' ? autoLevel() : pref;
    adaptive = 1;
    slowFor = 0;
    if (R) R.setQuality(level);
  };

  /* ---------- وضعية الجسم أثناء النشاط ---------- */
  function poseFor(s) {
    const a = s.player.activity;
    if (!a || a.kind === 'clean_shop') return null;
    const id = (a.data && a.data.id) || '';
    const back = world.back;
    const sit = (x, z, yaw, pitch, held) => ({ x, z, yaw, pitch: pitch || -0.12, h: 1.18, held });
    const stand = (x, z, yaw, pitch, held) => ({ x, z, yaw, pitch: pitch || -0.1, h: 1.65, held });
    const here = (held) => ({ x: player.x, z: player.z, yaw: view.yaw, pitch: view.pitch, h: 1.65, held });
    if (a.kind === 'sleep') {
      if (id === 'sleep') return { x: -7.4, z: 12.8, yaw: PI, pitch: 0.45, h: 0.95, key: 'bed', out: { x: -8.8, z: 11.7, yaw: -PI / 2 } };
      return { x: 5.4, z: back + 1.55, yaw: PI, pitch: 0.4, h: 0.88, key: 'couch', out: { x: 4.4, z: back + 1.45, yaw: PI * 0.8 } };
    }
    if (a.kind === 'hospital') return { x: -23.45, z: -10.1, yaw: -0.5, pitch: 0.35, h: 1.1, key: 'hospital', out: { x: -25, z: -5, yaw: PI / 2 } };
    if (a.kind === 'act') {
      switch (id) {
        case 'ful': return stand(10, -4.1, PI, -0.2, 'food');
        case 'koshary': return stand(16.5, -5.2, PI, -0.2, 'food');
        case 'chicken': return stand(25.5, -4.7, PI, -0.2, 'food');
        case 'home': case 'family': return sit(-10.8, 9.45, 0, -0.22, id === 'home' ? 'food' : 'cup');
        case 'friends': case 'ahwa_tea': return sit(1, 6.9, 0, -0.18, 'cup');
        case 'walk': return sit(27, 9.0, PI, 0.02);
        case 'pray': return stand(-26, 4.7, 0, 0.08);
        case 'doctor': return sit(-25, -8.2, PI, -0.05);
        case 'course': case 'freelance': return sit(-7.3, 7.6, PI / 2, -0.15);
        case 'tea': case 'coffee': case 'indomie': return Object.assign(here(id === 'indomie' ? 'food' : 'cup'), { stay: true });
        case 'energy': return Object.assign(here('can'), { stay: true });
        default: return Object.assign(here(), { stay: true });
      }
    }
    const dev = a.data.deviceId && s.devices.find((d) => d.id === a.data.deviceId);
    const slot = dev && world.stations.get(dev.id);
    if (slot) {
      const st = G.Shop.station(slot, dev);
      const [x, z] = G.Shop.toWorld(st, 0.55, -0.55);
      const [tx, tz] = G.Shop.toWorld(st, 0.1, 0.7);
      return stand(x, z, Math.atan2(tx - x, tz - z), -0.55, 'tool');
    }
    return stand(3.6, back + 1.55, PI, -0.55, 'tool');
  }

  function applyPose(s) {
    const next = poseFor(s);
    const a = s.player.activity;
    const key = next ? a.kind + ':' + ((a.data && (a.data.id || a.data.deviceId || a.data.jobId)) || '') : '';
    if (next && (!pose || pose.act !== key)) {
      const back = pose ? pose.back : { x: player.x, z: player.z, yaw: player.yaw };
      pose = Object.assign(next, { act: key, back });
      if (!pose.stay) player.set(pose.x, pose.z, pose.yaw, pose.pitch);
    } else if (!next && pose) {
      if (!pose.stay) {
        const to = pose.out || pose.back;
        const [x, z] = G.collide(to.x, to.z, world.colliders, 0.3);
        player.set(x, z, to.yaw, 0);
      }
      pose = null;
    }
  }

  /* ---------- اللي باصص عليه ---------- */
  function occluded(dir, t) {
    for (const c of colliders) {
      if (!c.wall) continue;
      const ct = G.rayBox(eye, dir, { x0: c.x0, y0: 0, z0: c.z0, x1: c.x1, y1: c.h, z1: c.z1 });
      if (ct < t - 0.07) return true;
    }
    return false;
  }
  function raycast(dir, reach) {
    let best = null, bestT = reach;
    for (const b of interactList) {
      const t = G.rayBox(eye, dir, b);
      if (t < bestT && !occluded(dir, t)) { best = b; bestT = t; }
    }
    return best;
  }
  /* لو مش باصص بالظبط: أقرب حاجة قدامك */
  function nearby() {
    const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw);
    let best = null, score = 9;
    for (const b of interactList) {
      const nx = G.clamp(player.x, b.x0, b.x1), nz = G.clamp(player.z, b.z0, b.z1);
      const dist = Math.hypot(nx - player.x, nz - player.z);
      if (dist > 1.5) continue;
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
      const dx = cx - player.x, dz = cz - player.z, d = Math.hypot(dx, dz) || 1;
      const angle = Math.acos(G.clamp((dx * fx + dz * fz) / d, -1, 1));
      if (angle > 0.6) continue;
      const dy = cy - eye[1], l = Math.hypot(dx, dy, dz) || 1;
      if (occluded([dx / l, dy / l, dz / l], l - 0.35)) continue;
      const sc = dist + angle * 1.4;
      if (sc < score) { score = sc; best = b; }
    }
    return best;
  }
  const forward = () => G.basis(view.yaw, view.pitch).f;
  function screenDir(pt) {
    const b = G.basis(view.yaw, view.pitch);
    const t = Math.tan(R.fovy / 2), aspect = R.width / R.height;
    const sx = (pt.x * 2 - 1) * t * aspect, sy = (1 - pt.y * 2) * t;
    const d = [0, 1, 2].map((i) => b.f[i] + b.r[i] * sx + b.u[i] * sy);
    const l = Math.hypot(d[0], d[1], d[2]);
    return [d[0] / l, d[1] / l, d[2] / l];
  }
  function tap(pt) {
    if (!state || !hooks.inputAllowed() || (pose && !pose.stay)) return;
    const hit = pt ? raycast(screenDir(pt), 3.6) : Game.target;
    if (hit) hooks.interact(hit);
  }
  Game.interact = () => { if (state && Game.target) hooks.interact(Game.target); };

  /* ---------- الحلقة ---------- */
  function loop(now) {
    root.requestAnimationFrame(loop);
    if (!Game.ready) return;
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(0.05, Math.max(0, raw));
    try { frame(dt, raw); } catch (e) { if (!Game.error) { Game.error = e; root.console.error(e); } }
  }

  function frame(dt, raw) {
    time += dt;
    const s = state || demo || (demo = makeDemo());
    const speed = state ? hooks.speed() : 1;
    const rate = RATE[speed] || 0;
    const covered = !!(state && hooks.covered());
    world.update(s);

    if (state) {
      applyPose(s);
      const allowed = hooks.inputAllowed();
      player.enabled = allowed;
      colliders = world.colliders.concat(ambient.colliders());
      if (!pose) player.update(dt, colliders);
      const e = player.eye(dt);
      eye = pose && !pose.stay ? [pose.x, (Math.abs(pose.z) > 3.55 ? 0.08 : 0) + pose.h, pose.z] : e;
      view = { yaw: player.yaw, pitch: player.pitch };
      const inShop = Math.abs(player.x) <= 6.4 && player.z >= world.back - 0.3 && player.z <= -3.5;
      const loc = inShop ? 'shop' : 'out';
      if (s.player.loc !== loc) { s.player.loc = loc; hooks.zone(loc); }
      const keep = pose && !pose.stay ? pose.back : player;
      s.player.pos = [Math.round(keep.x * 100) / 100, Math.round(keep.z * 100) / 100, Math.round(keep.yaw * 100) / 100];
    } else {
      const t = time * 0.07;
      const x = Math.sin(t) * 8.5, z = 0.6 + Math.sin(t * 1.7) * 1.4;
      eye = [x, 2.0 + Math.sin(t * 0.9) * 0.35, z];
      const tx = x * 0.18, tz = -6.5;
      view = { yaw: Math.atan2(tx - x, tz - z), pitch: 0.07 };
      colliders = [];
    }

    const followId = state ? hooks.followId() : null;
    const camPlayer = { x: eye[0], z: eye[2] };
    actors.update(s, dt, { rate, followId, player: state ? camPlayer : null });
    ambient.update(dt, { rate, player: state && !(pose && !pose.stay) ? player : null, hour: CS.Cal.tod(s.time.minute) / 60 });

    if (covered && time - drawnAt < 0.12) return;
    drawnAt = time;
    adapt(raw);
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    R.resize(w, h, Math.min(root.devicePixelRatio || 1, R.quality.scale) * adaptive);

    interactList = state ? world.interact.concat(actors.interact(s), ambient.interact(s)) : [];
    let target = null;
    if (state && hooks.inputAllowed() && !(pose && !pose.stay)) target = raycast(forward(), 2.9) || nearby();
    Game.target = target;

    if (CS.Faces && CS.Faces.ready && R.faceVersion !== CS.Faces.version) R.setFaces(CS.Faces);
    if (CS.DevArt && CS.DevArt.ready && R.devVersion !== CS.DevArt.version) R.setDevArt(CS.DevArt);
    R.cam = eye;
    R.begin();
    actors.draw(R, s, { followId, workOn: s.player.activity && s.player.activity.data && s.player.activity.data.deviceId });
    env = G.environment(s.seed, s.time.minute);
    ambient.eyeX = eye[0]; ambient.eyeZ = eye[2];
    ambient.draw(R, s, env, world);
    let held = pose && pose.held;
    if (state && s.player.activity && s.player.activity.kind === 'clean_shop') held = 'broom';
    if (held) ambient.held(R, { eye, yaw: view.yaw, pitch: view.pitch }, held, Math.abs(eye[2]) > 6.1);
    const power = !CS.Events.powerDown(s);
    const lights = G.activeLights(world.lights, env, { minute: s.time.minute, shopPower: power, shopLit: world.shopLit, blackout: CS.Events.isActive(s, 'blackout') });
    for (const l of actors.lights) lights.push(l);
    /* العين بتتعوّد على النور: جوه أهدى من الشمس، والليل أفتح */
    const inside = Math.abs(eye[2]) > 6.1 && !(eye[0] > 22 && eye[2] > 6);
    const want = inside ? 1.1 : 0.92 + env.night * 0.58;
    exposure = exposure == null ? want : exposure + (want - exposure) * Math.min(1, Math.max(0, raw) * 2.5);
    const rows = G.Shop.lamps(s.shop.level).length / 2;
    R.draw({
      eye, yaw: view.yaw, pitch: view.pitch, env, lights, meshes: world.meshes, highlight: target && !Game.noHighlight ? target.pick : 0, time, exposure,
      panels: world.shopLit ? [3, rows - 1] : [0, 0], wet: env.kind === 'rain' ? 0.85 : 0
    });
    CS.Overlay.frame(s, state ? { eye, view, dt, time, followId, colliders, target } : null);
    if (state) hooks.frame(target, !!(pose && !pose.stay));
  }

  /* لو الجهاز ضعيف (والجودة تلقائي): قلّل الدقة، وبعدها المؤثرات */
  function adapt(raw) {
    if (pref !== 'auto' || raw > 0.5) return;
    slowFor = raw > 0.036 ? slowFor + raw : Math.max(0, slowFor - raw * 2);
    if (slowFor < 4) return;
    slowFor = 0;
    if (adaptive > 0.8) adaptive -= 0.15;
    else if (level !== 'low') { level = level === 'high' ? 'medium' : 'low'; adaptive = 1; R.setQuality(level); }
    else if (adaptive > 0.6) adaptive -= 0.15;
  }
  Object.defineProperty(Game, 'quality', { get: () => ({ pref, level, adaptive }) });
  Object.defineProperty(Game, 'eye', { get: () => eye });
  Object.defineProperty(Game, 'view', { get: () => view });
  Object.defineProperty(Game, 'posed', { get: () => !!(pose && !pose.stay) });

  CS.Game3D = Game;
})(typeof globalThis !== 'undefined' ? globalThis : window);
