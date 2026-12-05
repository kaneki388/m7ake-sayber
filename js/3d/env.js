/* السما والإضاءة حسب الساعة والجو، ومين من اللمض منوّر دلوقتي.
   كل الألوان هنا "خطية" وممكن تعدّي 1 (إضاءة حقيقية)، وبتتظبط للشاشة في آخر خطوة. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const mix = G.mix3;
  const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

  /* الجو: لون السما فوق وعند الأفق، قوة الشمس، الشبورة، والسحاب (منوّر وفي الضل) */
  const SKY = {
    clear: { zenith: [0.09, 0.27, 0.82], horizon: [0.6, 0.78, 1.02], sun: 1, amb: [0.46, 0.58, 0.86], fog: [45, 135], cloud: 0.2, lit: [1.35, 1.33, 1.32], shade: [0.55, 0.64, 0.86] },
    cloud: { zenith: [0.28, 0.36, 0.52], horizon: [0.62, 0.66, 0.74], sun: 0.45, amb: [0.62, 0.66, 0.76], fog: [34, 110], cloud: 0.78, lit: [0.95, 0.97, 1.02], shade: [0.34, 0.39, 0.5] },
    rain: { zenith: [0.11, 0.15, 0.23], horizon: [0.3, 0.35, 0.43], sun: 0.14, amb: [0.4, 0.45, 0.56], fog: [18, 78], cloud: 1, lit: [0.4, 0.44, 0.52], shade: [0.12, 0.15, 0.21] },
    dust: { zenith: [0.55, 0.38, 0.19], horizon: [0.84, 0.58, 0.3], sun: 0.42, amb: [0.72, 0.56, 0.38], fog: [7, 58], cloud: 0.35, lit: [0.86, 0.62, 0.36], shade: [0.46, 0.33, 0.2] }
  };

  G.environment = (seed, minute) => {
    const Cal = CS.Cal;
    const day = Cal.day(minute);
    const h = Cal.tod(minute) / 60;
    const month = Cal.info(day).m;
    const summer = month >= 5 && month <= 8;
    const rise = summer ? 5.2 : 6.4;
    const set = summer ? 19 : 17.1;
    const light = G.smooth(rise - 0.7, rise + 0.8, h) * (1 - G.smooth(set - 0.8, set + 0.7, h));
    const night = 1 - light;
    const dusk = Math.min(1, Math.max(0, 1 - Math.abs(h - rise) / 1.1) + Math.max(0, 1 - Math.abs(h - set) / 1.2));
    const kind = Cal.weather(seed, day).kind;
    const W = SKY[kind] || SKY.clear;
    const p = G.clamp((h - rise) / (set - rise), 0, 1);
    const elev = 0.14 + Math.sin(Math.PI * p) * 0.72;
    const sunDir = norm([Math.cos(Math.PI * p) * Math.cos(elev), Math.sin(elev), 0.2 + 0.6 * Math.cos(elev)]);
    const moonDir = norm([-0.35, 0.65, 0.55]);
    const isNight = light < 0.12;

    const glow = kind === 'clear' ? 1 : 0.4;
    let zenith = mix([0.0035, 0.0075, 0.026], W.zenith, light);
    let horizon = mix([0.022, 0.024, 0.048], W.horizon, light);
    horizon = mix(horizon, [1.25, 0.46, 0.17], dusk * glow * 0.85);
    zenith = mix(zenith, [0.13, 0.12, 0.34], dusk * glow * 0.5);
    const sunTint = mix([1, 0.9, 0.76], [1, 0.46, 0.18], dusk);
    const strength = 3.0 * light * W.sun;
    return {
      night, kind, light,
      zenith, horizon,
      fogColor: mix(horizon, zenith, 0.15),
      fog: [W.fog[0], W.fog[1]],
      cloud: W.cloud,
      cloudColor: mix([0.04, 0.048, 0.085], mix(W.lit, [1.5, 0.62, 0.34], dusk * 0.75), light),
      cloudShade: mix([0.01, 0.013, 0.028], mix(W.shade, [0.42, 0.2, 0.28], dusk * 0.6), light),
      sunDir: isNight ? moonDir : sunDir,
      sunColor: isNight ? [0.055, 0.08, 0.16] : scale(sunTint, strength),
      shadowSun: isNight ? (kind === 'clear' ? 0.1 : 0) : strength,
      skySun: isNight ? moonDir : sunDir,
      sunGlow: isNight ? scale([0.5, 0.6, 0.86], kind === 'clear' ? 0.55 : 0.12) : scale(sunTint, W.sun * 1.1),
      skyAmb: mix([0.052, 0.07, 0.14], mix(W.amb, [0.55, 0.4, 0.5], dusk * 0.5), light),
      groundAmb: mix([0.04, 0.034, 0.036], [0.3, 0.24, 0.17], light),
      indoorAmb: mix([0.2, 0.185, 0.185], [0.4, 0.38, 0.35], light)
    };
  };

  /* مين منوّر: المجموعة وساعات شغلها */
  const HOURS = { clinic: [10, 22], parts: [10, 23], food: [6, 25.5], grill: [13, 26], kiosk: [7, 26], pharmacy: [8, 26], ahwa: [7, 27] };
  const openAt = (g, h) => {
    const r = HOURS[g];
    if (!r) return true;
    return (h >= r[0] && h < r[1]) || h + 24 < r[1];
  };
  G.openAt = openAt;

  /* قوة كل نوع لمبة */
  const POWER = { shop: 2.5, neon: 1.4, sign: 3.2, street: 11, mosque: 2.6, tv: 1.3, grill: 3.2 };
  const linear = new WeakMap();
  const toLinear = (c) => {
    let l = linear.get(c);
    if (!l) { l = [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)]; linear.set(c, l); }
    return l;
  };

  G.activeLights = (lights, env, ctx) => {
    const h = CS.Cal.tod(ctx.minute) / 60;
    const out = [];
    for (const l of lights) {
      const g = l.group;
      let k;
      if (g === 'shop' || g === 'sign' || g === 'neon') {
        if (!ctx.shopPower) continue;
        if (g !== 'sign' && !ctx.shopLit) continue;
        k = g === 'sign' ? env.night : 1;
      } else {
        if (ctx.blackout) continue;
        if (!openAt(g, h)) continue;
        if (g === 'street' || g === 'mosque') k = env.night;
        else if (l.indoor) k = 0.45 + 0.55 * env.night;
        else k = env.night;
      }
      if (k < 0.04) continue;
      out.push({ x: l.x, y: l.y, z: l.z, r: l.r, indoor: l.indoor, spot: !!(l.indoor && l.y >= 2.5 && l.r > 4), color: scale(toLinear(l.color), k * (POWER[g] || 2.8)) });
    }
    return out;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
