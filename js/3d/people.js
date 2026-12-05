/* الناس: جسم ناعم بمفاصل. الدراعات بتمسك الحاجات بحساب الكوع، والرجلين بتمشي وتقعد،
   والوش مرسوم (عيون وحواجب وبق) وعليه أنف وودان وشعر وحجاب وكاب ونضارة، ولبس متنوع.
   شكل كل واحد ثابت من اسمه. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const M = G.M;
  const PI = Math.PI;

  const SKIN = ['#ebc29a', '#dca87c', '#cf9569', '#bd8458', '#ab7149', '#98603c'];
  const SHIRT = ['#2f6db5', '#b73a37', '#2c8757', '#dfa327', '#684ea0', '#e6e2d8', '#313845', '#d6672a', '#379ca4', '#77873a', '#9c3b5e', '#4a5f8f', '#c9c2b4'];
  const PANTS = ['#2a3347', '#3a3936', '#1e2938', '#535e6d', '#6b5843', '#222429', '#46505e'];
  const HAIR = ['#17100b', '#2b1c11', '#0e0b09', '#3a2617', '#1d1510'];
  const HIJAB = ['#2d6a61', '#7a334f', '#2a487b', '#c6a268', '#593a69', '#202126', '#b0553d', '#d9d2c4'];
  const SHOES = ['#26221f', '#f0eee8', '#3b3a3f', '#5b4332', '#1f2a44', '#8c8f96'];
  const CAPS = ['#2b3a55', '#1d1f24', '#8c2f2a', '#e6e2d8'];

  const People = {};

  /* شكل الشخص من اسمه ووشه (الإيموجي) وإضافات */
  People.look = (name, face, extra) => {
    const seed = G.hashStr(name || 'زبون');
    let n = 0;
    const rnd = () => G.noise(seed, n++);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const f = face || '';
    const female = /👩|👧|👵/.test(f);
    const child = /👦|🧒|👧/.test(f);
    const old = /👴|👵/.test(f);
    const L = {
      skin: pick(SKIN), shirt: pick(SHIRT), pants: pick(PANTS), hair: pick(HAIR), shoes: pick(SHOES), female, child, old,
      hijab: female && rnd() < (child ? 0.25 : old ? 0.9 : 0.72) ? pick(HIJAB) : null,
      height: child ? 0.8 + rnd() * 0.08 : female ? 0.93 + rnd() * 0.03 : 0.97 + rnd() * 0.07,
      build: female ? 0.95 + rnd() * 0.06 : 0.94 + rnd() * 0.14,
      beard: /🧔/.test(f), glasses: /😎/.test(f) || rnd() < 0.08,
      cap: /🤠/.test(f) ? '#8c2f2a' : !female && !child && !old && rnd() < 0.07 ? pick(CAPS) : null,
      tucked: rnd() < 0.55
    };
    const style = rnd();
    L.style = female ? (rnd() < 0.55 ? 'long' : 'pony') : child ? (style < 0.5 ? 'short' : 'side')
      : old ? (style < 0.5 ? 'bald' : 'buzz')
        : style < 0.34 ? 'short' : style < 0.58 ? 'side' : style < 0.78 ? 'curly' : style < 0.93 ? 'buzz' : 'bald';
    L.long = L.hijab ? rnd() < 0.85 : rnd() < 0.28;
    if (/👴/.test(f)) Object.assign(L, { hair: '#d8d5cd', beard: true, galabeya: '#c9c2b0', skullcap: rnd() < 0.5 ? '#ece8de' : null });
    Object.assign(L, extra);
    L.seed = seed;
    L.fixedSkin = !!(extra && extra.skin);
    L.fixedHair = !!(extra && extra.hair) || L.old;
    if (!L.faceKey) {
      L.faceKey = L.old ? (L.female ? 'oldf' : 'oldm') : L.child ? 'kid' : L.female ? (rnd() < 0.5 ? 'f1' : 'f2')
        : L.beard ? 'beard' : rnd() < 0.2 ? 'mustache' : ['m1', 'm2', 'm3'][Math.floor(rnd() * 3)];
    }
    return L;
  };

  /* وش بالصورة: بيتحدد أول مرة بيترسم فيها الشخص بعد ما أطلس الوشوش يتحمّل (ثابت من الاسم).
     لون الجلد بيتحول بين لون الصورة ولون قمحي، والشعر بيتظبط على شعر الصورة */
  const WHEAT = ['#ebc29a', '#dca87c', '#cf9569', '#bd8458'];
  const hex2 = (v) => ('0' + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2);
  /* بيربط وش معيّن (pick = {face, flip}) بالشخص ويظبط لون جلده وشعره عليه */
  People.attach = (L, pick) => {
    const f = pick.face;
    if (!L.fixedSkin) {
      const w = G.rgb(WHEAT[Math.floor(G.noise(L.seed, 93) * WHEAT.length)]);
      const k = 0.38 + 0.25 * G.noise(L.seed, 94);
      L.skin = '#' + f.skin.map((v, i) => hex2(v + (w[i] - v) * k)).join('');
    }
    if (!L.fixedHair) L.hair = f.hair;
    if (L.female && !L.hijab && !L.cap) L.style = f.style;
    if (f.beard) L.beard = false;
    if (f.glasses) L.glasses = false;
    L.pf = pick;
  };
  function attachPhoto(L) {
    const F = CS.Faces;
    if (L.pf !== undefined || !F || !F.ready || R.faceVersion !== F.version) return;
    L.pf = null;
    if (L.child || L.old || L.nophoto) return;
    const pick = F.pick(L.seed, { female: L.female, hijab: !!L.hijab, clean: !!L.beard });
    if (pick) People.attach(L, pick);
  }

  /* ثوابت الجسم (من الرجل للراس) بالوحدات قبل التكبير حسب الطول */
  const HIP = 0.9, PIV = 0.93, THIGH = 0.44, SHIN = 0.375, SHY = 1.385, UA = 0.29, FA = 0.27, NECK = 1.5, HEADC = 0.155, SEAT = 0.545;
  const HAIR_SHAPE = { short: 'hair', side: 'hairside', curly: 'curly', buzz: 'buzz', bald: 'sidehair', long: 'longhair', pony: 'ponytail' };

  const base = M.create(), upper = M.create(), pelvis = M.create(), limb = M.create(), hm = M.create(), hs = M.create(), mat = M.create(), L4 = M.create();
  const S = [0, 0, 0], E = [0, 0, 0], W = [0, 0, 0], B = [0, 0, 0], A2 = [0, 0, 0];
  let R = null, lean = 0, twist = 0;

  function put(shape, frame, color, o, x, y, z, w, h, d, rect) {
    M.copy(mat, frame);
    M.move(mat, x, y, z);
    M.size(mat, w, h, d);
    R.add(shape, mat, color, o, rect);
  }

  /* من إطار الجذع (بعد الميل واللفة) لمكانه في إطار الشخص */
  function up(out, x, y, z) {
    const ct = Math.cos(twist), st = Math.sin(twist), cl = Math.cos(lean), sl = Math.sin(lean);
    const x1 = x * ct + z * st, z1 = -x * st + z * ct, y1 = y - PIV;
    out[0] = x1;
    out[1] = PIV + y1 * cl - z1 * sl;
    out[2] = y1 * sl + z1 * cl;
    return out;
  }

  /* عظمتين: الكتف S والهدف T، والكوع بيتحط ناحية pole */
  function ik(a, b, T, pole) {
    const dx = T[0] - S[0], dy = T[1] - S[1], dz = T[2] - S[2];
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    const ux = dx / d, uy = dy / d, uz = dz / d;
    const dd = Math.min(a + b - 0.004, Math.max(Math.abs(a - b) + 0.02, d));
    const x = (dd * dd + a * a - b * b) / (2 * dd);
    const hh = Math.sqrt(Math.max(0, a * a - x * x));
    const k = pole[0] * ux + pole[1] * uy + pole[2] * uz;
    let px = pole[0] - k * ux, py = pole[1] - k * uy, pz = pole[2] - k * uz;
    const pl = Math.hypot(px, py, pz) || 1;
    px /= pl; py /= pl; pz /= pl;
    E[0] = S[0] + ux * x + px * hh; E[1] = S[1] + uy * x + py * hh; E[2] = S[2] + uz * x + pz * hh;
    W[0] = S[0] + ux * dd; W[1] = S[1] + uy * dd; W[2] = S[2] + uz * dd;
  }

  /* قطعة طويلة من نقطة A لنقطة B (محورها -y)، و hint بيحدد اتجاه "الوش" بتاعها */
  function seg(shape, color, o, A, Bp, hint, w, d, rect) {
    let dx = Bp[0] - A[0], dy = Bp[1] - A[1], dz = Bp[2] - A[2];
    const len = Math.hypot(dx, dy, dz) || 1e-5;
    dx /= len; dy /= len; dz /= len;
    const yx = -dx, yy = -dy, yz = -dz;
    const k = hint[0] * yx + hint[1] * yy + hint[2] * yz;
    let zx = hint[0] - k * yx, zy = hint[1] - k * yy, zz = hint[2] - k * yz;
    let zl = Math.hypot(zx, zy, zz);
    if (zl < 1e-4) {
      zx = 1 - yx * yx; zy = -yx * yy; zz = -yx * yz;
      zl = Math.hypot(zx, zy, zz) || 1;
    }
    zx /= zl; zy /= zl; zz /= zl;
    const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx;
    L4[0] = xx * w; L4[1] = xy * w; L4[2] = xz * w; L4[3] = 0;
    L4[4] = yx * len; L4[5] = yy * len; L4[6] = yz * len; L4[7] = 0;
    L4[8] = zx * d; L4[9] = zy * d; L4[10] = zz * d; L4[11] = 0;
    L4[12] = A[0]; L4[13] = A[1]; L4[14] = A[2]; L4[15] = 1;
    M.mul(mat, base, L4);
    R.add(shape, mat, color, o, rect);
  }

  const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  /* p: {x, y, z, yaw, pose, phase, look, indoor, pick, t, head, moving} */
  People.draw = (r, p) => {
    R = r;
    const L = p.look;
    const h = L.height || 1, b = L.build || 1;
    const pose = p.pose || 'stand';
    const sit = pose === 'sit' || pose === 'type' || pose === 'tea';
    const walk = pose === 'walk' || (pose === 'carry' && p.moving);
    const ph = p.phase || 0, t = p.t || 0;
    const sw = Math.sin(ph), cw = Math.cos(ph);
    const bob = walk ? Math.abs(sw) * 0.022 : 0;
    M.place(base, p.x, sit ? p.y + SEAT - HIP * h : p.y + bob * h, p.z, p.yaw);
    M.size(base, h, h, h);
    const pick = p.pick || 0, indoor = !!p.indoor;
    const skinO = { indoor, pick, rough: 0.6, skin: true }, cloth = { indoor, pick, rough: 0.92 }, hairO = { indoor, pick, rough: 0.5 }, shoeO = { indoor, pick, rough: 0.45 };
    const skin = L.skin, robe = L.galabeya, top = robe || L.shirt;
    const kid = L.child ? 1.14 : 1;

    lean = sit ? (pose === 'type' ? 0.12 : pose === 'tea' ? 0.05 : -0.02) : walk ? 0.05 : pose === 'cook' ? 0.1 : 0;
    lean += Math.sin(t * 1.9 + p.x) * 0.006;
    twist = walk ? sw * 0.09 : 0;
    const breath = Math.sin(t * 1.9 + p.x) * 0.004;

    /* ---------- الحوض والرجلين ---------- */
    M.copy(pelvis, base);
    M.move(pelvis, 0, PIV, 0);
    if (walk) M.rotY(pelvis, -sw * 0.07);
    M.move(pelvis, 0, -PIV, 0);
    const legCol = robe || L.pants;
    const tw = 0.17 * (0.5 + 0.5 * b);
    for (const s of [-1, 1]) {
      let hip = 0, knee = 0;
      if (sit) { hip = -PI / 2 + 0.03; knee = PI / 2 - 0.03; }
      else if (walk) { hip = -0.54 * sw * s; knee = 0.1 + 0.85 * Math.max(0, cw * s); }
      M.copy(limb, pelvis);
      M.move(limb, s * 0.092 * b, HIP, 0);
      M.rotX(limb, hip);
      put('thigh', limb, legCol, cloth, 0, 0, 0, tw, THIGH, tw);
      M.move(limb, 0, -THIGH, 0);
      M.rotX(limb, knee);
      put('shin', limb, legCol, cloth, 0, 0, 0, 0.13, SHIN, 0.13);
      M.move(limb, 0, -SHIN, 0);
      M.rotX(limb, Math.max(-0.7, Math.min(0.7, -(hip + knee) * 0.85)));
      if (!sit && !walk) M.rotY(limb, s * 0.12);
      put('shoe', limb, L.shoes, shoeO, 0, -0.085, 0.04, 0.1, 0.085, 0.26);
    }
    if (robe && !sit) put('skirt', base, robe, cloth, 0, 0.56, 0, 0.43 * b, 0.95, 0.3);
    put('hips', pelvis, legCol, cloth, 0, 0.94, 0, 0.34 * b, 0.28, 0.23);

    /* ---------- الجذع ---------- */
    M.copy(upper, base);
    M.move(upper, 0, PIV, 0);
    M.rotX(upper, lean);
    M.rotY(upper, twist);
    M.move(upper, 0, -PIV, 0);
    const fem = L.female;
    put(fem ? 'torsof' : 'torso', upper, top, cloth, 0, 1.22, 0, (fem ? 0.4 : 0.44) * b, 0.58 + breath, fem ? 0.235 : 0.25);
    if (!robe) {
      if (L.tucked && !fem) put('band', pelvis, '#2a2522', { indoor, pick, rough: 0.5 }, 0, 1.0, 0, 0.338 * b, 0.03, 0.238);
      else put('skirt', upper, L.shirt, cloth, 0, 0.93, 0, (fem ? 0.42 : 0.43) * b, 0.2, fem ? 0.29 : 0.3);
    }
    if (L.vest) put('torso', upper, L.vest, cloth, 0, 1.2, 0.004, 0.46 * b, 0.5, 0.27);
    if (L.apron) put('rbox', base, L.apron, cloth, 0, 0.98, 0.15, 0.32, 0.62, 0.03);
    put('cyl', upper, skin, skinO, 0, 1.53, 0.004, 0.105, 0.15, 0.1);
    if (!L.hijab) put('torus', upper, top, cloth, 0, 1.512, 0.004, 0.17, 0.17, 0.17);

    /* ---------- الدراعات ---------- */
    const longCol = L.sleeves || robe || (L.long ? L.shirt : null);
    const POLE = [0, -1, -0.3];
    for (const s of [-1, 1]) {
      up(S, s * (0.2 * b + 0.005), SHY, 0);
      let tx, ty, tz, hd = null, hint = [0, 0, 1], pole = [s * 0.55, -1, -0.25];
      if (pose === 'carry') {
        tx = s * 0.125; ty = 0.97; tz = 0.4;
        hd = [-s * 0.35, -0.15, 1]; hint = [0, 1, 0]; pole = [s * 0.8, -1, -0.6];
      } else if (pose === 'type') {
        const jit = Math.sin(t * 13 + s * 2.1 + p.x * 3) * 0.006 + Math.sin(t * 7.3 + s * 4 + p.z) * 0.004;
        if (s < 0) { tx = -0.26; ty = 1.172 + jit * 0.4; tz = 0.4 + Math.sin(t * 2.3 + p.z) * 0.01; } else { tx = 0.1; ty = 1.18 + jit; tz = 0.38; }
        hd = [-s * 0.15, -0.28, 1]; hint = [-s, 0.15, 0.05]; pole = [s * 0.5, -1, -0.4];
      } else if (pose === 'sit') {
        tx = s * 0.1; ty = 1.14 + Math.sin(t * 1.7 + s) * 0.01; tz = 0.34;
        hd = [-s * 0.2, 0.1, 1]; hint = [-s * 0.4, 1, 0]; pole = [s * 0.7, -1, -0.3];
      } else if (pose === 'tea') {
        if (s > 0) {
          const k = smooth(Math.sin(t * 0.7 + p.z * 3) * 1.6);
          tx = 0.1 - 0.06 * k; ty = 1.1 + 0.42 * k; tz = 0.28 - 0.11 * k;
          hd = [0, 0.1 + k * 0.5, 1]; hint = [-1, 0.3, 0]; pole = [0.9, -1, -0.5];
        } else { tx = -0.16; ty = 1.085; tz = 0.3; hd = [0.1, -0.1, 1]; hint = [1, 0.2, 0]; pole = [-0.6, -1, -0.3]; }
      } else if (pose === 'cook') {
        if (s > 0) { tx = 0.17 + Math.cos(t * 6) * 0.05; ty = 1.12 + Math.sin(t * 6) * 0.025; tz = 0.38 + Math.sin(t * 6) * 0.03; hd = [0, -0.5, 1]; hint = [-1, 0.2, 0]; pole = [0.8, -1, -0.5]; } else { tx = -0.17; ty = 1.02; tz = 0.3; hd = [0, -0.4, 1]; hint = [1, 0.2, 0]; pole = [-0.6, -1, -0.4]; }
      } else if (pose === 'wave' && s > 0) {
        tx = 0.26 + Math.sin(t * 9) * 0.07; ty = 1.85; tz = 0.08;
        hd = [Math.sin(t * 9) * 0.3, 1, 0.1]; hint = [0, 0, 1]; pole = [1, -0.3, -0.3];
      } else if (walk) {
        const lz = -sw * s * 0.3;
        tx = S[0] + s * 0.035; tz = S[2] + lz;
        ty = S[1] - Math.sqrt(Math.max(0.05, 0.53 * 0.53 - lz * lz)) + Math.max(0, lz) * 0.12;
        pole = [s * 0.4, -1, -0.5];
      } else {
        tx = S[0] + s * 0.03; ty = S[1] - 0.53; tz = S[2] + Math.sin(t * 1.3 + p.x * 3 + s) * 0.012;
      }
      B[0] = tx; B[1] = ty; B[2] = tz;
      ik(UA, FA, B, pole);
      const hdir = hd ? norm3(hd) : norm3([W[0] - E[0], W[1] - E[1], W[2] - E[2]]);
      const sleeve = longCol;
      seg('uparm', sleeve || skin, sleeve ? cloth : skinO, S, E, POLE, 0.105, 0.105);
      seg('forearm', sleeve || skin, sleeve ? cloth : skinO, E, W, POLE, 0.09, 0.09);
      B[0] = W[0] + hdir[0] * 0.095; B[1] = W[1] + hdir[1] * 0.095; B[2] = W[2] + hdir[2] * 0.095;
      seg('hand', skin, skinO, W, B, hint, 0.036, 0.09);
      if (!sleeve) {
        const dx = E[0] - S[0], dy = E[1] - S[1], dz = E[2] - S[2], l = Math.hypot(dx, dy, dz) || 1;
        const ux = dx / l, uy = dy / l, uz = dz / l;
        A2[0] = S[0] - ux * 0.035; A2[1] = S[1] - uy * 0.035; A2[2] = S[2] - uz * 0.035;
        B[0] = S[0] + ux * 0.15; B[1] = S[1] + uy * 0.15; B[2] = S[2] + uz * 0.15;
        seg('sleeve', top, cloth, A2, B, POLE, 0.118, 0.118);
      }
      if (pose === 'tea' && s > 0) {
        const gx = W[0] + hdir[0] * 0.05, gy = W[1] + hdir[1] * 0.05 + 0.005, gz = W[2] + hdir[2] * 0.05;
        M.copy(mat, base);
        M.move(mat, gx, gy, gz);
        M.size(mat, 0.052, 0.085, 0.052);
        R.add('cyl', mat, '#c8791f', { indoor, pick, rough: 0.12 });
        M.copy(mat, base);
        M.move(mat, gx, gy + 0.046, gz);
        M.size(mat, 0.057, 0.008, 0.057);
        R.add('cyl', mat, '#f2e6cf', { indoor, pick, rough: 0.12 });
      }
    }

    /* ---------- الرأس ---------- */
    const pitch = pose === 'type' ? 0.2 : pose === 'sit' ? 0.14 : pose === 'tea' ? 0.04 : pose === 'cook' ? 0.28 : pose === 'carry' ? 0.1 : 0.02;
    M.copy(hm, upper);
    M.move(hm, 0, NECK, 0);
    M.rotY(hm, (p.head || 0) + (sit || walk ? 0 : Math.sin(t * 0.6 + p.x * 2) * 0.05) - twist * 0.8);
    M.rotX(hm, pitch + Math.sin(t * 1.1 + p.z) * 0.008);
    M.move(hm, 0, HEADC, 0);
    M.copy(hs, hm);
    attachPhoto(L);
    const pf = L.pf, HPd = G.HEADP;
    if (pf) M.size(hs, HPd.w, HPd.h, HPd.d);
    else M.size(hs, 0.2 * kid, 0.255 * kid, 0.225 * kid);
    R.add('head', hs, skin, skinO);
    if (pf) {
      /* وش بالصورة: بعيد عن الكاميرا بنستخدم شبكة أخف */
      const cam = R.cam, dx = cam ? p.x - cam[0] : 0, dz = cam ? p.z - cam[2] : 0;
      R.add(dx * dx + dz * dz > 36 ? 'pfaceLo' : 'pface', hs, skin, { indoor, pick, rough: 0.55, skin: true, slot: pf.face.slot }, CS.Faces.rect(pf.face, pf.flip));
      for (const s of [-1, 1]) put('ball', hm, skin, skinO, s * 0.079, -0.004, -0.012, 0.016, 0.058, 0.032);
    } else {
      R.add('face', hs, skin, skinO, G.detail.rect('face_' + (L.faceKey || 'm1')));
      put('nose', hm, skin, skinO, 0, -0.016 * kid, 0.097 * kid, 0.04 * kid, 0.052 * kid, 0.042 * kid);
      for (const s of [-1, 1]) put('ball', hm, skin, skinO, s * 0.1 * kid, -0.004 * kid, -0.005 * kid, 0.022 * kid, 0.05 * kid, 0.04 * kid);
    }
    if (L.hijab) R.add('hijab', hs, L.hijab, cloth);
    else {
      const style = L.cap || L.skullcap ? (L.style === 'long' || L.style === 'pony' ? L.style : 'bald') : L.style;
      R.add(HAIR_SHAPE[style] || 'hair', hs, L.hair, hairO);
      if (L.cap) R.add('cap', hs, L.cap, cloth);
      else if (L.skullcap) R.add('skullcap', hs, L.skullcap, cloth);
    }
    if (L.beard) R.add('beard', hs, L.hair, hairO);
    if (L.glasses && pf) {
      const gz = G.faceZ(0.0315, 0.004) + 0.012, frame = { indoor, pick, rough: 0.2 };
      for (const s of [-1, 1]) {
        M.copy(mat, hm);
        M.move(mat, s * 0.0315, 0.004, gz);
        M.rotX(mat, PI / 2);
        M.size(mat, 0.056, 0.056, 0.056);
        R.add('torus', mat, '#15151a', frame);
        put('cube', hm, '#15151a', frame, s * 0.0745, 0.01, gz / 2 - 0.006, 0.003, 0.003, gz + 0.012);
      }
      put('cube', hm, '#15151a', frame, 0, 0.01, gz + 0.001, 0.016, 0.004, 0.004);
    } else if (L.glasses) {
      for (const s of [-1, 1]) {
        M.copy(mat, hm);
        M.move(mat, s * 0.042 * kid, 0.004 * kid, 0.107 * kid);
        M.rotX(mat, PI / 2);
        M.size(mat, 0.068 * kid, 0.068 * kid, 0.068 * kid);
        R.add('torus', mat, '#15151a', { indoor, pick, rough: 0.2 });
      }
      put('cube', hm, '#15151a', { indoor, pick, rough: 0.2 }, 0, 0.012 * kid, 0.108 * kid, 0.022 * kid, 0.005, 0.005);
    }
  };

  People.shadow = (r, x, y, z, size) => {
    M.place(mat, x, y + 0.012, z, 0);
    M.size(mat, size || 0.75, 1, size || 0.75);
    r.shadow(mat, 0.42);
  };

  G.People = People;
})(typeof globalThis !== 'undefined' ? globalThis : window);
