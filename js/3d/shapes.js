/* أشكال جاهزة بمقاس 1×1×1 بتتكرر كتير: صناديق مدورة وكبسولات وأسطوانات وكرات،
   وأجزاء الناس (جذع ورأس ووش وشعر وحجاب ودقن وكاب) وأجزاء العربيات */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const PI = Math.PI;
  const RAD = PI / 180;

  function writer() {
    const out = [];
    const put = (v) => {
      const l = Math.hypot(v.n[0], v.n[1], v.n[2]) || 1;
      out.push(v.p[0], v.p[1], v.p[2], v.n[0] / l, v.n[1] / l, v.n[2] / l, 1, 1, 1, v.uv ? v.uv[0] : 0, v.uv ? v.uv[1] : 0, 0, 0, 0, -1);
    };
    const W = {
      raw(a, b, c) { put(a); put(b); put(c); },
      tri(a, b, c) {
        const n = [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]];
        if (G.facing(a.p, b.p, c.p, n)) W.raw(a, b, c);
        else W.raw(a, c, b);
      },
      quad(a, b, c, d) { W.tri(a, b, c); W.tri(a, c, d); },
      /* شبكة نقط (صفوف × أعمدة) بتتوصل ببعض */
      grid(rows) {
        for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < rows[r].length - 1; c++) W.quad(rows[r][c], rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c]);
      },
      done(round) { return { data: new Float32Array(out), count: out.length / G.STRIDE, round: !!round }; }
    };
    return W;
  }

  /* صندوق مدور/كبسولة: المكان الحقيقي بيتحسب في كارت الشاشة حسب المقاس */
  function rounded(k) {
    const W = writer();
    for (const t of G.roundGrid(k)) {
      const rep = t.map((v) => [0, 1, 2].map((i) => v.s[i] * 0.3 + v.n[i] * 0.2));
      const vs = t.map((v) => ({ p: [v.s[0] * 0.5, v.s[1] * 0.5, v.s[2] * 0.5], n: v.n }));
      const n = [0, 1, 2].map((i) => t[0].n[i] + t[1].n[i] + t[2].n[i]);
      if (G.facing(rep[0], rep[1], rep[2], n)) W.raw(vs[0], vs[1], vs[2]);
      else W.raw(vs[0], vs[2], vs[1]);
    }
    return W.done(true);
  }

  /* خرط حوالين المحور الرأسي: كل قطعة [نق0، ص0، نق1، ص1] ليها اتجاهها، يعني حواف حادة بينها */
  function lathe(pieces, seg) {
    const W = writer();
    for (const [r0, y0, r1, y1] of pieces) {
      const nr = y1 - y0, ny = r0 - r1;
      for (let i = 0; i < seg; i++) {
        const v = (j, r, y) => {
          const a = (j / seg) * PI * 2, s = Math.sin(a), c = Math.cos(a);
          return { p: [s * r, y, c * r], n: [s * nr, ny, c * nr] };
        };
        const a = v(i, r0, y0), b = v(i + 1, r0, y0), cc = v(i + 1, r1, y1), d = v(i, r1, y1);
        if (r0 > 1e-4) W.tri(a, b, cc);
        if (r1 > 1e-4) W.tri(a, cc, d);
      }
    }
    return W.done();
  }

  function sphere(seg, rings) {
    const W = writer();
    const rows = [];
    for (let j = 0; j <= rings; j++) {
      const e = -PI / 2 + (j / rings) * PI;
      const row = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2;
        const n = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
        row.push({ p: [n[0] * 0.5, n[1] * 0.5, n[2] * 0.5], n });
      }
      rows.push(row);
    }
    W.grid(rows);
    return W.done();
  }

  /* جسم من حلقات (من تحت لفوق): [ص، نص العرض، العمق قدّام، إزاحة z، العمق ورا]، ومقطعه بين الدايرة والمربع */
  function loft(rings, seg, power, W0) {
    const W = W0 || writer();
    const at = (i, j) => {
      const [y, hw, hd, oz, hb] = rings[Math.max(0, Math.min(rings.length - 1, i))];
      const a = (j / seg) * PI * 2, c = Math.cos(a), s = Math.sin(a);
      const e = 2 / power;
      const depth = c >= 0 || hb == null ? hd : hb;
      return [Math.sign(s) * Math.pow(Math.abs(s), e) * hw, y, (oz || 0) + Math.sign(c) * Math.pow(Math.abs(c), e) * depth];
    };
    const rows = rings.map((r, i) => {
      const row = [];
      for (let j = 0; j <= seg; j++) {
        const a = at(i, j + 0.5), b = at(i, j - 0.5), c = at(i + 1, j), d = at(i - 1, j);
        const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const p = at(i, j);
        if (Math.hypot(n[0], n[1], n[2]) < 1e-9) n = [0, i === 0 ? -1 : 1, 0];
        const out = n[0] * p[0] + n[2] * (p[2] - (r[3] || 0)) + n[1] * (i === 0 ? -0.01 : i === rings.length - 1 ? 0.01 : 0);
        if (out < 0) n = [-n[0], -n[1], -n[2]];
        row.push({ p, n });
      }
      return row;
    });
    W.grid(rows);
    /* الغطيان */
    for (const [i, ny] of [[0, -1], [rings.length - 1, 1]]) {
      const [y, hw, , oz] = rings[i];
      if (hw < 1e-3) continue;
      const c = { p: [0, y, oz || 0], n: [0, ny, 0] };
      for (let j = 0; j < seg; j++) W.tri(c, { p: at(i, j), n: [0, ny, 0] }, { p: at(i, j + 1), n: [0, ny, 0] });
    }
    return W0 ? W : W.done();
  }

  /* حتة من دراع أو رجل: المفصل اللي فوق عند ص=0 واللي تحت عند ص=-1، بنهايات مدورة بتغطي المفاصل.
     stations: [المسافة من فوق (0..1)، نص القطر] */
  function limb(stations, seg) {
    const r0 = stations[0][1], r1 = stations[stations.length - 1][1];
    const prof = [];
    for (let k = 4; k >= 1; k--) { const f = (k / 4) * (PI / 2); prof.push([r0 * 0.34 * Math.sin(f), r0 * Math.cos(f)]); }
    for (const [t, r] of stations) prof.push([-t, r]);
    for (let k = 1; k <= 4; k++) { const f = (k / 4) * (PI / 2); prof.push([-1 - r1 * 0.34 * Math.sin(f), r1 * Math.cos(f)]); }
    const W = writer();
    const rows = prof.map(([y, r], i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
      let nr = a[0] - b[0], ny = b[1] - a[1];
      if (r < 1e-4) { nr = 0; ny = i === 0 ? 1 : -1; }
      const row = [];
      for (let j = 0; j <= seg; j++) {
        const t = (j / seg) * PI * 2, s = Math.sin(t), c = Math.cos(t);
        row.push({ p: [s * r, y, c * r], n: [s * nr, ny, c * nr] });
      }
      return row;
    });
    W.grid(rows);
    return W.done();
  }

  /* كُم قصير: راس مدورة عند الكتف ونهاية مقطوعة مسطحة */
  function sleeve() {
    const W = writer();
    const prof = [];
    for (let k = 4; k >= 1; k--) { const f = (k / 4) * (PI / 2); prof.push([0.17 * Math.sin(f), 0.5 * Math.cos(f)]); }
    for (const [t, r] of [[0, 0.5], [0.4, 0.52], [1, 0.5]]) prof.push([-t, r]);
    const seg = 14;
    const rows = prof.map(([y, r], i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
      let nr = a[0] - b[0], ny = b[1] - a[1];
      if (r < 1e-4) { nr = 0; ny = 1; }
      if (i === prof.length - 1) { nr = 1; ny = 0; }
      const row = [];
      for (let j = 0; j <= seg; j++) {
        const t = (j / seg) * PI * 2, s = Math.sin(t), c = Math.cos(t);
        row.push({ p: [s * r, y, c * r], n: [s * nr, ny, c * nr] });
      }
      return row;
    });
    W.grid(rows);
    const c = { p: [0, -1, 0], n: [0, -1, 0] };
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * PI * 2, b = ((j + 1) / seg) * PI * 2;
      W.tri(c, { p: [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.5], n: [0, -1, 0] }, { p: [Math.sin(b) * 0.5, -1, Math.cos(b) * 0.5], n: [0, -1, 0] });
    }
    return W.done();
  }

  /* مجسم ناعم من دالة: fn(u, v) بترجّع نقطة، والاتجاهات بتتحسب من الجيران وبتبص بعيد عن center */
  function surface(W, cols, rows, fn, center, uvfn) {
    const g = [];
    const h = 1e-3;
    for (let r = 0; r <= rows; r++) {
      const row = [];
      for (let c = 0; c <= cols; c++) {
        const u = c / cols, v = r / rows;
        const p = fn(u, v);
        const a = fn(Math.min(1, u + h), v), b = fn(Math.max(0, u - h), v), cc = fn(u, Math.min(1, v + h)), d = fn(u, Math.max(0, v - h));
        const du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [cc[0] - d[0], cc[1] - d[1], cc[2] - d[2]];
        let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
        const o = center ? center(u, v) : [0, 0, 0];
        const out = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
        if (Math.hypot(n[0], n[1], n[2]) < 1e-12) n = out;
        else if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]];
        row.push({ p, n, uv: uvfn ? uvfn(p) : undefined });
      }
      g.push(row);
    }
    W.grid(g);
    return W;
  }

  /* كف إيد: التخانة في x والعرض في z، والإبهام قدّام. المعصم عند ص=0 */
  function hand() {
    const W = writer();
    loft([[-1.02, 0, 0], [-0.98, 0.2, 0.22], [-0.86, 0.33, 0.38], [-0.62, 0.43, 0.48], [-0.3, 0.5, 0.48], [-0.08, 0.46, 0.4], [0.06, 0.36, 0.34]], 12, 2.4, W);
    surface(W, 8, 8, (u, v) => {
      const a = u * PI * 2, e = (v - 0.5) * PI;
      const x = Math.cos(e) * Math.sin(a) * 0.3, y = Math.sin(e) * 0.3, z = Math.cos(e) * Math.cos(a) * 0.17;
      return [x, -0.42 + y * 0.97 - z * 0.45, 0.52 + z + y * 0.25];
    }, () => [0, -0.42, 0.52]);
    return W.done();
  }

  /* جزمة: النعل مسطح عند ص=0، الكعب ورا (z سالب) والبوز قدّام */
  function shoe() {
    const st = [[-0.36, 0.05, 0.3], [-0.33, 0.36, 0.7], [-0.22, 0.46, 0.94], [-0.04, 0.5, 1.05], [0.1, 0.48, 0.86], [0.26, 0.47, 0.66], [0.44, 0.48, 0.56], [0.57, 0.4, 0.46], [0.64, 0.2, 0.3], [0.655, 0.01, 0.06]];
    const at = (u, v) => {
      const k = v * (st.length - 1), i = Math.min(st.length - 2, Math.floor(k)), f = k - i;
      const mix = (j) => st[i][j] + (st[i + 1][j] - st[i][j]) * f;
      const z = mix(0), hw = mix(1), h = mix(2);
      if (u > 0.8) { const t = (u - 0.8) / 0.2; return [-hw + t * 2 * hw, 0, z]; }
      const a = (u / 0.8) * PI;
      return [Math.cos(a) * hw, Math.pow(Math.max(0, Math.sin(a)), 0.55) * h, z];
    };
    const W = writer();
    surface(W, 16, 12, at, (u, v) => { const p = at(u, v); return [0, u > 0.8 ? 0.5 : p[1] * 0.4, p[2]]; });
    return W.done();
  }

  function nose() {
    return loft([[-0.52, 0.06, 0.06, 0.06], [-0.44, 0.34, 0.3, 0.12, 0.2], [-0.26, 0.48, 0.5, 0.14, 0.3], [-0.04, 0.34, 0.42, 0.08, 0.3], [0.22, 0.22, 0.26, -0.03, 0.2], [0.52, 0.1, 0.1, -0.22, 0.1]], 12, 2.1);
  }

  /* ---------- الرأس: كرة متظبطة بدقن وفك. a = زاوية حوالين الرأس، e = الارتفاع ---------- */
  function headPoint(a, e) {
    const d = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
    let x = d[0] * 0.5, y = d[1] * 0.5, z = d[2] * 0.5;
    if (d[1] < 0) {
      const t = -d[1];
      x *= 1 - 0.3 * Math.pow(t, 1.7);
      z *= d[2] > 0 ? 1 - 0.07 * t * t : 1 - 0.4 * t * t;
    } else x *= 1 - 0.04 * d[1] * d[1];
    if (d[2] > 0) z *= 0.95;
    const bump = (a0, e0, wa, we, h) => h * Math.exp(-(((a - a0) / wa) ** 2 + ((e - e0) / we) ** 2));
    if (d[2] > 0.3) {
      z += bump(0, 0.17, 0.6, 0.1, 0.012) + bump(0, -0.9, 0.32, 0.17, 0.022) + bump(0, -0.55, 0.2, 0.09, 0.008)
        - bump(0.38, 0.02, 0.17, 0.12, 0.016) - bump(-0.38, 0.02, 0.17, 0.12, 0.016);
    }
    return [x, y, z];
  }
  function headNormal(a, e) {
    const h = 0.012;
    const e1 = Math.min(PI / 2 - h, Math.max(-PI / 2 + h, e));
    const pa = headPoint(a + h, e1), pb = headPoint(a - h, e1), pc = headPoint(a, e1 + h), pd = headPoint(a, e1 - h);
    const u = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]], v = [pc[0] - pd[0], pc[1] - pd[1], pc[2] - pd[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const p = headPoint(a, e);
    if (Math.abs(e) > PI / 2 - 0.05) n = [0, Math.sign(e), 0];
    else if (n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0) n = [-n[0], -n[1], -n[2]];
    return n;
  }
  /* قشرة على الرأس: cols × rows، والدالة بترجّع [الزاوية، الارتفاع، التكبير، uv] */
  function shell(W, cols, rows, fn) {
    const g = [];
    for (let r = 0; r <= rows; r++) {
      const row = [];
      for (let c = 0; c <= cols; c++) {
        const [a, e, k, uv] = fn(c / cols, r / rows);
        const p = headPoint(a, e);
        row.push({ p: [p[0] * k, p[1] * k, p[2] * k], n: headNormal(a, e), uv });
      }
      g.push(row);
    }
    W.grid(g);
  }

  function head() {
    const W = writer();
    shell(W, 32, 26, (u, v) => [(u * 2 - 1) * PI, (v - 0.5) * PI, 1]);
    return W.done();
  }
  /* الوش: رقعة قدام الرأس عليها صورة العينين والبق */
  const FACE = { a: 1.15, e0: -1.05, e1: 0.72 };
  function face() {
    const W = writer();
    shell(W, 26, 22, (u, v) => {
      const a = (u * 2 - 1) * FACE.a, e = FACE.e1 + (FACE.e0 - FACE.e1) * v;
      return [a, e, 1.006, [u, v]];
    });
    return W.done();
  }

  /* ---------- وش بالصورة ----------
     رقعة قدام الرأس الواقعي (مقاسه بالمتر في HP) فيها ملامح بارزة: أنف وشفايف وجبهة وخدود وذقن.
     الصورة المقننة بتتسقط عليها من قدام بالظبط: الملامح بتتزاح على z بس، فمكان كل نقطة من الصورة ثابت. */
  const HP = { w: 0.155, h: 0.235, d: 0.2 };
  const PXM = 0.063 / 97.3;                          /* متر لكل بكسل في الصورة المقننة (المسافة بين العينين 97.3 بكسل = 6.3 سم) */
  const FT = { eyeY: 0.004, u: 256 * PXM, v: 340 * PXM, eyeV: 136 / 340 };
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const gs = (x, w) => Math.exp(-((x / w) ** 2));
  function relief(X, Y) {
    const ax = Math.abs(X);
    let z = 0;
    const t = (0.012 - Y) / 0.046;                    /* الأنف: 0 عند الجسر و1 عند الطرف */
    if (t > -0.4) {
      const tc = Math.min(1, Math.max(0, t));
      const prof = 0.003 + 0.026 * Math.pow(tc, 1.7);
      const under = t > 1 ? 1 - sstep(1, 1.3, t) : 1;
      const hw = 0.0072 + 0.0105 * Math.pow(Math.min(Math.max(t, 0), 1.1), 1.5);
      z += prof * under * sstep(-0.4, 0.05, t) * gs(X, hw);
    }
    z += 0.004 * gs(ax - 0.0165, 0.006) * gs(Y + 0.0345, 0.0055);        /* جناحين الأنف */
    z += 0.0065 * gs(X, 0.0225) * gs(Y + 0.0615, 0.0085);                 /* الشفايف */
    z += 0.007 * gs(X, 0.022) * gs(Y + 0.094, 0.017) * sstep(-0.1146, -0.1, Y); /* الدقن */
    z += 0.004 * gs(ax - 0.028, 0.02) * gs(Y - 0.019, 0.007);             /* نتوء الحواجب */
    z += 0.003 * gs(ax - 0.042, 0.018) * gs(Y + 0.012, 0.02);             /* عظمة الخد */
    return z;
  }
  const PF = { a: 1.45, e1: 0.72, e0: -1.35 };
  function pface(cols, rows) {
    const W = writer();
    surface(W, cols, rows, (u, v) => {
      const a = (u * 2 - 1) * PF.a, e = PF.e1 + (PF.e0 - PF.e1) * v;
      const p = headPoint(a, e);
      const x = p[0] * 1.006, y = p[1] * 1.006;
      return [x, y, p[2] * 1.006 + relief(x * HP.w, y * HP.h) / HP.d];
    }, null, (p) => [0.5 + (p[0] * HP.w) / FT.u, FT.eyeV + (FT.eyeY - p[1] * HP.h) / FT.v]);
    return W.done();
  }
  /* ارتفاع سطح الوش (بالمتر، في إطار الرأس) عند نقطة قدامية: للنضارة وغيرها */
  function faceZ(X, Y) {
    const cl = (x, a, b) => Math.max(a, Math.min(b, x));
    let e = Math.asin(cl(Y / (0.5 * HP.h), -0.99, 0.99));
    let a = Math.asin(cl(X / (0.5 * HP.w * Math.cos(e)), -0.99, 0.99));
    for (let i = 0; i < 14; i++) {
      const p = headPoint(a, e);
      a += (X - p[0] * 1.006 * HP.w) / (0.5 * HP.w * Math.max(0.2, Math.cos(e)) * Math.max(0.2, Math.cos(a)));
      e += (Y - p[1] * 1.006 * HP.h) / (0.5 * HP.h * Math.max(0.2, Math.cos(e)));
    }
    return headPoint(a, e)[2] * 1.006 * HP.d + relief(X, Y);
  }

  /* ---------- الشعر وغطا الرأس ---------- */
  /* خط الشعر بالدرجات حسب الزاوية */
  function hairline(a) {
    const d = Math.abs(a) / RAD;
    if (d < 30) return 38;
    if (d < 65) return 38 - (d - 30) * 0.35;
    if (d < 95) return 25.75 - (d - 65) * 0.95;
    return -2.75 - (d - 95) * 0.36;
  }
  const gauss = (x, w) => Math.exp(-((x / w) ** 2));
  /* شعر: التخانة حسب المكان، وبتبدأ من صفر عند خط الشعر */
  function hairShell(W, thick, cols, rows) {
    surface(W, cols || 40, rows || 14, (u, t) => {
      const a = (u * 2 - 1) * PI;
      const low = hairline(a) * RAD;
      const e = low + t * (PI / 2 - low);
      const k = 1.004 + thick(a, e) * Math.min(1, t * 3.2 + 0.04);
      const p = headPoint(a, e);
      return [p[0] * k, p[1] * k, p[2] * k];
    });
  }
  const shortThick = (a, e) => 0.028 + 0.075 * G.smooth(0.45, 1.15, e) + 0.065 * gauss(a, 0.6) * gauss(e - 0.85, 0.32);
  const one = (fn) => () => { const W = writer(); fn(W); return W.done(); };
  const hair = one((W) => hairShell(W, shortThick));
  const hairside = one((W) => hairShell(W, (a, e) => 0.03 + 0.07 * G.smooth(0.5, 1.2, e) + 0.12 * gauss(a + 0.35, 0.55) * gauss(e - 0.8, 0.34) - 0.05 * gauss(a - 0.55, 0.12) * G.smooth(0.5, 0.9, e)));
  const curly = one((W) => hairShell(W, (a, e) => 0.075 + 0.055 * G.smooth(0.3, 1.1, e) + 0.045 * Math.abs(Math.sin(a * 9 + e * 3) * Math.sin(e * 11 - a * 2)), 56, 22));
  const buzz = one((W) => hairShell(W, () => 0.016, 32, 10));
  /* شعر على الجناب وورا بس */
  const sidehair = one((W) => surface(W, 32, 6, (u, t) => {
    const a = (62 + u * 236) * RAD, low = hairline(a) * RAD, top = 0.42;
    const k = 1.004 + 0.035 * Math.min(1, t * 3) * (1 - t * 0.6) * Math.min(1, Math.min(u, 1 - u) * 9);
    const p = headPoint(a, low + t * Math.max(0, top - low));
    return [p[0] * k, p[1] * k, p[2] * k];
  }));
  const longhair = one((W) => {
    hairShell(W, (a, e) => 0.075 + 0.03 * G.smooth(0.4, 1.1, e));
    for (const [k0, flip] of [[1, 1], [0.93, -1]]) {
      surface(W, 24, 9, (u, t) => {
        const a = (72 + u * 216) * RAD;
        const s = headPoint(a, -0.02);
        const k = (1.07 + 0.14 * t - 0.05 * t * t) * k0 * (1 + 0.025 * Math.sin(u * 40) * t);
        return [s[0] * k, 0.02 - t * 1.0, s[2] * (1.09 - 0.14 * t) * k0 - 0.04 * t];
      }, (u, t) => [0, 0.02 - t, flip > 0 ? -0.03 : -2]);
    }
  });
  const ponytail = one((W) => {
    hairShell(W, (a, e) => 0.045 + 0.03 * G.smooth(0.4, 1.1, e));
    const path = (t) => [0, 0.2 - t * 1.05, -0.54 - 0.2 * Math.sin(PI * Math.min(1, t * 1.15))];
    surface(W, 14, 12, (u, t) => {
      const a = u * PI * 2, c = path(t), r = 0.17 * Math.sin(PI * (0.12 + t * 0.86)) + 0.02;
      return [c[0] + Math.sin(a) * r, c[1], c[2] + Math.cos(a) * r * 0.8];
    }, (u, t) => path(t));
  });
  const hijab = one((W) => {
    const open = 60 * RAD, mid = -12 * RAD, span = 52 * RAD;
    const edge = (a) => (Math.abs(a) < open ? Math.sqrt(1 - (a / open) ** 2) * span : 0);
    const scale = (a, t) => 1.14 - 0.11 * G.smooth(open, open - 14 * RAD, Math.abs(a)) * (1 - Math.min(1, t * 3.2));
    shell(W, 44, 14, (u, t) => {
      const a = (u * 2 - 1) * PI, low = mid + edge(a);
      return [a, low + t * (PI / 2 - low), scale(a, t)];
    });
    shell(W, 44, 12, (u, t) => {
      const a = (u * 2 - 1) * PI, top = mid - edge(a);
      return [a, top - t * (top + PI / 2), scale(a, t)];
    });
    /* الطرحة النازلة على الكتاف */
    loft([[-1.02, 0.66, 0.5, 0.03], [-0.96, 0.86, 0.58, 0.02], [-0.82, 0.88, 0.6, 0.0], [-0.64, 0.68, 0.55, -0.02], [-0.46, 0.53, 0.5, -0.03], [-0.3, 0.46, 0.46, -0.04]], 28, 2.2, W);
  });
  const beard = one((W) => {
    shell(W, 28, 10, (u, t) => {
      const a = (u * 2 - 1) * 76 * RAD;
      const top = (-41 + Math.pow(Math.abs(a) / (76 * RAD), 2) * 34) * RAD, low = -86 * RAD;
      const k = 1.004 + 0.062 * Math.min(1, (1 - t) * 3) * Math.min(1, (76 * RAD - Math.abs(a)) * 4 + 0.1);
      return [a, low + t * (top - low), k];
    });
  });
  const cap = one((W) => {
    shell(W, 40, 10, (u, t) => {
      const a = (u * 2 - 1) * PI, low = (17 - 9 * G.smooth(0.7, 2.2, Math.abs(a))) * RAD;
      return [a, low + t * (PI / 2 - low), 1.13 - 0.012 * (1 - Math.min(1, t * 6))];
    });
    for (const [dy, ny] of [[0.012, 1], [-0.012, -1]]) {
      const rows = [];
      for (let r = 0; r <= 4; r++) {
        const t = r / 4;
        const row = [];
        for (let c = 0; c <= 12; c++) {
          const a = ((c / 12) * 2 - 1) * 52 * RAD;
          const s = headPoint(a, 17 * RAD);
          row.push({ p: [s[0] * 1.12 * (1 + t * 0.22), s[1] * 1.12 - t * 0.035 + dy, s[2] * 1.12 + t * 0.34 * Math.cos(a * 1.2)], n: [0, ny, 0.12 * ny] });
        }
        rows.push(row);
      }
      W.grid(rows);
    }
  });
  /* طاقية */
  const skullcap = one((W) => {
    shell(W, 36, 9, (u, t) => {
      const a = (u * 2 - 1) * PI, low = (34 - 22 * G.smooth(0.5, 2.6, Math.abs(a))) * RAD;
      return [a, low + t * (PI / 2 - low), 1.1 + 0.03 * Math.sin(t * PI)];
    });
  });

  /* الجذع (من الوسط لحد الرقبة) ومقاطعه، عشان الحزام والخطوط تلف عليه بالظبط */
  const TORSO = [[-0.5, 0.375, 0.4], [-0.42, 0.385, 0.43], [-0.25, 0.36, 0.4, 0.0], [-0.06, 0.39, 0.43, 0.008], [0.12, 0.455, 0.5, 0.015, 0.47], [0.27, 0.5, 0.48, 0.008, 0.46], [0.36, 0.49, 0.41, -0.002], [0.43, 0.4, 0.31, -0.012], [0.48, 0.26, 0.23, -0.018], [0.51, 0.12, 0.14, -0.02]];
  const TORSOF = [[-0.5, 0.43, 0.43], [-0.4, 0.4, 0.4], [-0.22, 0.33, 0.35], [-0.04, 0.36, 0.4, 0.01], [0.1, 0.43, 0.6, 0.02, 0.43], [0.18, 0.45, 0.55, 0.015, 0.43], [0.29, 0.49, 0.44, 0.002], [0.38, 0.46, 0.37, -0.008], [0.45, 0.32, 0.27, -0.015], [0.51, 0.13, 0.14, -0.02]];
  G.torsoAt = (female, y) => {
    const list = female ? TORSOF : TORSO;
    let i = 0;
    while (i < list.length - 2 && list[i + 1][0] < y) i++;
    const a = list[i], b = list[i + 1], f = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    const mix = (k, d) => (a[k] == null ? d : a[k]) + ((b[k] == null ? d : b[k]) - (a[k] == null ? d : a[k])) * f;
    return { hw: mix(1, 0), hd: mix(2, 0), oz: mix(3, 0) };
  };
  const HIPS = [[-0.5, 0.2, 0.32], [-0.36, 0.42, 0.45], [-0.08, 0.5, 0.5, 0, 0.55], [0.2, 0.42, 0.36, 0, 0.45], [0.5, 0.34, 0.28, 0, 0.36]];

  function torus(R, r, seg, sides) {
    const W = writer();
    const rows = [];
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * PI * 2;
      const row = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2;
        const n = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
        row.push({ p: [(R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.cos(a)], n });
      }
      rows.push(row);
    }
    W.grid(rows);
    return W.done();
  }

  /* كاوتش: محوره x */
  function tire() {
    const W = writer();
    const prof = [[-0.34, 0.0, -1, 0], [-0.34, 0.31, -1, 0], [-0.5, 0.32, -1, 0.1], [-0.48, 0.43, -0.8, 0.6], [-0.36, 0.5, -0.2, 1], [0.36, 0.5, 0.2, 1], [0.48, 0.43, 0.8, 0.6], [0.5, 0.32, 1, 0.1], [0.34, 0.31, 1, 0], [0.34, 0.0, 1, 0]];
    const seg = 22;
    const rows = prof.map(([x, r, nx, nr]) => {
      const row = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2, c = Math.cos(a), s = Math.sin(a);
        row.push({ p: [x, r * c, r * s], n: [nx, nr * c, nr * s] });
      }
      return row;
    });
    W.grid(rows);
    return W.done();
  }

  /* كابينة عربية: صندوق مدور بيضيق من فوق، وإزازه الأمامي مايل */
  function frustum() {
    const W = writer();
    const r = 0.12;
    for (const t of G.roundGrid(2)) {
      const vs = t.map((v) => {
        const p = [0, 1, 2].map((i) => v.s[i] * (0.5 - r) + v.n[i] * r);
        const k = p[1] + 0.5;
        const n = v.n.slice();
        n[1] += n[2] > 0 ? n[2] * 0.24 : -n[2] * 0.12;
        n[1] += Math.abs(n[0]) * 0.06;
        return { p: [p[0] * (1 - 0.1 * k), p[1], p[2] * (1 - 0.36 * k) - 0.05 * k], n };
      });
      W.tri(vs[0], vs[1], vs[2]);
    }
    return W.done();
  }

  let cache = null;
  G.makeShapes = () => {
    if (cache) return cache;
    const unit = (fn) => { const b = G.builder(); fn(b); return b.meshes()[0]; };
    cache = {
      cube: unit((b) => b.box(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, '#ffffff', { bevel: 0 })),
      rbox: rounded(2),
      capsule: rounded(4),
      cyl: lathe([[0, -0.5, 0.5, -0.5], [0.5, -0.5, 0.5, 0.5], [0.5, 0.5, 0, 0.5]], 20),
      cone: lathe([[0, -0.5, 0.5, -0.5], [0.5, -0.5, 0, 0.5]], 16),
      ball: sphere(20, 14),
      quad: unit((b) => b.quad([[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]], '#ffffff', { uv: [0, 0, 1, 1] })),
      flat: unit((b) => b.floor(-0.5, -0.5, 0.5, 0.5, 0, '#ffffff', { uv: [0, 0, 1, 1] })),
      torso: loft(TORSO, 22, 2.5),
      torsof: loft(TORSOF, 22, 2.4),
      hips: loft(HIPS, 20, 2.4),
      band: loft([[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5]], 22, 2.5),
      skirt: loft([[-0.5, 0.5, 0.5], [-0.44, 0.5, 0.5], [-0.05, 0.43, 0.44], [0.3, 0.39, 0.41], [0.5, 0.37, 0.39]], 24, 2.2),
      sleeve: sleeve(),
      uparm: limb([[0, 0.5], [0.18, 0.52], [0.45, 0.47], [0.75, 0.42], [1, 0.4]], 12),
      forearm: limb([[0, 0.46], [0.2, 0.5], [0.5, 0.43], [0.82, 0.32], [1, 0.3]], 12),
      thigh: limb([[0, 0.5], [0.25, 0.48], [0.55, 0.42], [0.85, 0.35], [1, 0.34]], 12),
      shin: limb([[0, 0.45], [0.22, 0.5], [0.45, 0.46], [0.75, 0.33], [1, 0.31]], 12),
      hand: hand(),
      shoe: shoe(),
      nose: nose(),
      head: head(),
      face: face(),
      pface: pface(52, 48),
      pfaceLo: pface(22, 24),
      hair: hair(),
      hairside: hairside(),
      curly: curly(),
      buzz: buzz(),
      sidehair: sidehair(),
      longhair: longhair(),
      ponytail: ponytail(),
      hijab: hijab(),
      beard: beard(),
      cap: cap(),
      skullcap: skullcap(),
      torus: torus(0.44, 0.06, 28, 8),
      tire: tire(),
      frustum: frustum()
    };
    return cache;
  };
  G.FACE = FACE;
  G.HEADP = HP;
  G.faceZ = faceZ;
})(typeof globalThis !== 'undefined' ? globalThis : window);
