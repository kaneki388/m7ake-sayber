/* بنّاء المجسمات الثابتة: حيطان وأرضيات وصناديق بحواف مدورة وأسطوانات، متجمّعة حسب الخامة.
   كل رأس: مكان(3) + اتجاه(3) + لون(3) + إحداثيات الخامة(2) + [جوه، منوّر، رقم التفاعل، الخامة](4) */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const STRIDE = 15;
  G.STRIDE = STRIDE;

  /* كود الخامة في رقم واحد: -1 الافتراضي، من 0 لـ 1 خشونة السطح، و+2 لو معدن */
  G.matCode = (rough, metal) => {
    if (rough == null && !metal) return -1;
    const r = rough == null ? 0.38 : Math.min(0.99, Math.max(0.03, rough));
    return metal ? r + 2 : r;
  };

  /* شبكة صندوق بحواف مدورة: كل رأس = (علامة الركن s، الاتجاه n).
     المكان = s × (نص المقاس − نص القطر) + n × نص القطر. k = عدد تقسيمات الحافة */
  const grids = new Map();
  G.roundGrid = (k) => {
    if (grids.has(k)) return grids.get(k);
    const quad = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const cols = [];
    for (let q = 0; q < 4; q++) for (let i = 0; i <= k; i++) {
      const a = (q + i / k) * Math.PI / 2;
      cols.push({ sx: quad[q][0], sz: quad[q][1], c: Math.cos(a), s: Math.sin(a) });
    }
    const rows = [];
    for (const half of [-1, 1]) for (let j = 0; j <= k; j++) {
      const b = (half < 0 ? j / k - 1 : j / k) * Math.PI / 2;
      rows.push({ sy: half, c: Math.cos(b), s: Math.sin(b) });
    }
    const v = (c, r) => ({ s: [cols[c].sx, rows[r].sy, cols[c].sz], n: [rows[r].c * cols[c].c, rows[r].s, rows[r].c * cols[c].s] });
    const same = (a, b) => [0, 1, 2].every((i) => a.s[i] === b.s[i] && Math.abs(a.n[i] - b.n[i]) < 1e-6);
    const tris = [];
    const add = (a, b, c) => { if (!same(a, b) && !same(b, c) && !same(a, c)) tris.push([a, b, c]); };
    for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < cols.length; c++) {
      const c2 = (c + 1) % cols.length;
      const a = v(c, r), b = v(c2, r), d = v(c2, r + 1), e = v(c, r + 1);
      add(a, b, d);
      add(a, d, e);
    }
    for (const r of [0, rows.length - 1]) {
      const p = [0, 1, 2, 3].map((q) => v(q * (k + 1), r));
      add(p[0], p[1], p[2]);
      add(p[0], p[2], p[3]);
    }
    grids.set(k, tris);
    return tris;
  };

  /* هل المثلث ده لافف ناحية اتجاهه؟ */
  G.facing = (a, b, c, n) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    return (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0;
  };

  G.builder = () => {
    const groups = new Map();
    const stack = [];
    let T = { x: 0, y: 0, z: 0, yaw: 0, c: 1, s: 0 };
    let base = {};

    const pt = (x, y, z) => [T.x + x * T.c + z * T.s, T.y + y, T.z - x * T.s + z * T.c];
    const dir = (x, y, z) => [x * T.c + z * T.s, y, -x * T.s + z * T.c];

    function bucket(tex) {
      let g = groups.get(tex);
      if (!g) { g = []; groups.set(tex, g); }
      return g;
    }

    /* مثلث أو مثلثين (أربع نقط) في إحداثيات العالم */
    function emit(P, N, C, UV, o) {
      const g = bucket(o.tex || 'plain');
      const indoor = o.indoor ? 1 : 0, emis = o.emis || 0, pick = o.pick || 0;
      const mat = G.matCode(o.rough, o.metal);
      const order = P.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
      for (const i of order) {
        const p = P[i], n = Array.isArray(N[0]) ? N[i] : N, c = C[i], uv = UV[i];
        g.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], uv[0], uv[1], indoor, emis, pick, mat);
      }
    }

    /* مثلث باتجاهات لكل رأس، ولفّته متظبطة لوحدها */
    function tri(P, N, C, UV, o) {
      const n = [N[0][0] + N[1][0] + N[2][0], N[0][1] + N[1][1] + N[2][1], N[0][2] + N[1][2] + N[2][2]];
      if (G.facing(P[0], P[1], P[2], n)) emit(P, N, C, UV, o);
      else emit([P[0], P[2], P[1]], [N[0], N[2], N[1]], [C[0], C[2], C[1]], [UV[0], UV[2], UV[1]], o);
    }

    /* إحداثيات خامة متكررة محسوبة من مكان النقطة، عشان البلاط يبقى متصل */
    function worldUV(p, n, scale) {
      const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      if (ay >= ax && ay >= az) return [p[0] / scale, p[2] / scale];
      if (ax >= az) return [(n[0] > 0 ? -p[2] : p[2]) / scale, -p[1] / scale];
      return [(n[2] > 0 ? p[0] : -p[0]) / scale, -p[1] / scale];
    }

    const B = {
      push(x, y, z, yaw) {
        stack.push(T);
        const o = pt(x, y, z);
        const a = T.yaw + (yaw || 0);
        T = { x: o[0], y: o[1], z: o[2], yaw: a, c: Math.cos(a), s: Math.sin(a) };
        return B;
      },
      pop() { T = stack.pop(); return B; },
      /* خصائص افتراضية (زي إننا جوه مبنى) لكل اللي هيتبني جوه الدالة */
      with(opts, fn) {
        const prev = base;
        base = Object.assign({}, base, opts);
        fn();
        base = prev;
        return B;
      },
      world: pt,

      /* pts: تحت-شمال، تحت-يمين، فوق-يمين، فوق-شمال من ناحية الوش */
      quad(pts, color, opts) {
        const o = Object.assign({}, base, opts);
        const P = pts.map((p) => pt(p[0], p[1], p[2]));
        const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]];
        const q = P[P.length - 1];
        const e2 = [q[0] - P[0][0], q[1] - P[0][1], q[2] - P[0][2]];
        let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        n = [n[0] / len, n[1] / len, n[2] / len];
        const col = G.rgb(color);
        const C = o.colors ? o.colors.map(G.rgb) : [col, col, col, col];
        let UV;
        if (o.uv) UV = [[o.uv[0], o.uv[3]], [o.uv[2], o.uv[3]], [o.uv[2], o.uv[1]], [o.uv[0], o.uv[1]]];
        else if (o.tex && o.tex !== 'plain') UV = P.map((p) => worldUV(p, n, o.scale || 1));
        else UV = [[0, 0], [0, 0], [0, 0], [0, 0]];
        emit(P, n, C, UV, o);
        return B;
      },

      /* أرضية (وشها لفوق) وسقف (وشه لتحت) */
      floor(x0, z0, x1, z1, y, color, opts) {
        return B.quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], color, opts);
      },
      ceil(x0, z0, x1, z1, y, color, opts) {
        return B.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], color, opts);
      },
      /* حيطة رأسية في مستوى z ووشها ناحية face (+1 أو -1) */
      wallZ(z, x0, x1, y0, y1, face, color, opts) {
        return face > 0
          ? B.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, opts)
          : B.quad([[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], color, opts);
      },
      wallX(x, z0, z1, y0, y1, face, color, opts) {
        return face > 0
          ? B.quad([[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]], color, opts)
          : B.quad([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], color, opts);
      },

      /* صندوق بحواف مدورة نص قطرها r */
      rbox(x0, y0, z0, x1, y1, z1, r, color, opts) {
        const o = Object.assign({}, base, opts);
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
        const hx = Math.abs(x1 - x0) / 2, hy = Math.abs(y1 - y0) / 2, hz = Math.abs(z1 - z0) / 2;
        const rr = Math.min(r, hx, hy, hz);
        const col = G.rgb(color);
        const C = [col, col, col];
        for (const t of G.roundGrid(o.seg || 1)) {
          const P = t.map((v) => pt(cx + v.s[0] * (hx - rr) + v.n[0] * rr, cy + v.s[1] * (hy - rr) + v.n[1] * rr, cz + v.s[2] * (hz - rr) + v.n[2] * rr));
          const N = t.map((v) => dir(v.n[0], v.n[1], v.n[2]));
          let UV = [[0, 0], [0, 0], [0, 0]];
          if (o.tex && o.tex !== 'plain') {
            const n = [N[0][0] + N[1][0] + N[2][0], N[0][1] + N[1][1] + N[2][1], N[0][2] + N[1][2] + N[2][2]];
            UV = P.map((p) => worldUV(p, n, o.scale || 1));
          }
          tri(P, N, C, UV, o);
        }
        return B;
      },

      /* صندوق. opts.skip = 'ny pz' لإلغاء وشوش، opts.face = {nz:{color,indoor}} لوشوش مختلفة.
         الصناديق الصغيرة (أثاث وديكور) حوافها بتتدور لوحدها، وopts.bevel = 0 يلغي ده */
      box(x0, y0, z0, x1, y1, z1, color, opts) {
        const o = Object.assign({}, opts);
        if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
        if (y0 > y1) { const t = y0; y0 = y1; y1 = t; }
        if (z0 > z1) { const t = z0; z0 = z1; z1 = t; }
        const skip = o.skip || '';
        const faces = o.face || {};
        if (!skip && !o.face) {
          let r = o.bevel != null ? o.bevel : base.bevel;
          if (r == null) {
            const mn = Math.min(x1 - x0, y1 - y0, z1 - z0), mx = Math.max(x1 - x0, y1 - y0, z1 - z0);
            r = !(o.tex || base.tex) && mn >= 0.03 && mx <= 3.2 ? Math.min(0.016, mn * 0.22) : 0;
          }
          if (r > 0) return B.rbox(x0, y0, z0, x1, y1, z1, r, color, o);
        }
        const draw = (name, fn) => {
          if (skip.indexOf(name) >= 0) return;
          const f = faces[name] ? Object.assign({}, o, faces[name]) : o;
          const col = (faces[name] && faces[name].color) || color;
          fn(col, f);
        };
        draw('px', (c, f) => B.wallX(x1, z0, z1, y0, y1, 1, c, f));
        draw('nx', (c, f) => B.wallX(x0, z0, z1, y0, y1, -1, c, f));
        draw('pz', (c, f) => B.wallZ(z1, x0, x1, y0, y1, 1, c, f));
        draw('nz', (c, f) => B.wallZ(z0, x0, x1, y0, y1, -1, c, f));
        draw('py', (c, f) => B.floor(x0, z0, x1, z1, y1, c, f));
        draw('ny', (c, f) => B.ceil(x0, z0, x1, z1, y0, c, f));
        return B;
      },

      /* أسطوانة أو مخروط: نصف قطر تحت r0 وفوق r1 */
      cyl(cx, y0, cz, r0, r1, h, seg, color, opts) {
        const o = Object.assign({}, base, opts);
        const col = G.rgb(color);
        const slope = (r0 - r1) / h;
        const n = Math.max(seg, r0 > 0.12 || r1 > 0.12 ? 18 : 10);
        const tex = o.tex && o.tex !== 'plain';
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
          const p = (ang, r, y) => pt(cx + Math.sin(ang) * r, y, cz + Math.cos(ang) * r);
          const nm = (ang) => { const v = dir(Math.sin(ang), slope, Math.cos(ang)); const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
          const P = [p(a, r0, y0), p(b, r0, y0), p(b, r1, y0 + h), p(a, r1, y0 + h)];
          const N = [nm(a), nm(b), nm(b), nm(a)];
          const UV = tex ? [[i / n, 1], [(i + 1) / n, 1], [(i + 1) / n, 0], [i / n, 0]] : [[0, 0], [0, 0], [0, 0], [0, 0]];
          emit(P, N, [col, col, col, col], UV, o);
          if (o.caps !== false) {
            const top = pt(cx, y0 + h, cz), bot = pt(cx, y0, cz);
            const uv0 = [[0, 0], [0, 0], [0, 0]];
            if (r1 > 0.001) emit([top, P[3], P[2]], dir(0, 1, 0), [col, col, col], uv0, o);
            if (r0 > 0.001 && o.caps !== 'top') emit([bot, P[1], P[0]], dir(0, -1, 0), [col, col, col], uv0, o);
          }
        }
        return B;
      },

      /* كرة مضغوطة أو قبة (half = نصها اللي فوق بس) */
      ball(cx, cy, cz, rx, ry, rz, color, opts) {
        const o = Object.assign({}, base, opts);
        const col = G.rgb(color);
        const seg = Math.max(o.seg || 10, Math.max(rx, ry, rz) > 0.2 ? 16 : 8);
        const rings = o.half ? Math.ceil(seg / 3) : Math.ceil(seg / 2);
        const from = o.half ? 0 : -Math.PI / 2;
        for (let j = 0; j < rings; j++) {
          const v0 = from + (j / rings) * (Math.PI / 2 - from), v1 = from + ((j + 1) / rings) * (Math.PI / 2 - from);
          for (let i = 0; i < seg; i++) {
            const u0 = (i / seg) * Math.PI * 2, u1 = ((i + 1) / seg) * Math.PI * 2;
            const at = (u, v) => [Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)];
            const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
            const P = q.map((m) => pt(cx + m[0] * rx, cy + m[1] * ry, cz + m[2] * rz));
            const N = q.map((m) => { const v = dir(m[0] / rx, m[1] / ry, m[2] / rz); const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
            emit(P, N, [col, col, col, col], [[0, 0], [0, 0], [0, 0], [0, 0]], o);
          }
        }
        return B;
      },

      /* ختم شكل جاهز (من الأشكال) في الحتة: مقاس w,h,d ودوران yaw */
      stamp(shape, x, y, z, yaw, w, h, d, color, opts) {
        const o = Object.assign({}, base, opts);
        B.push(x, y, z, yaw);
        const col = G.rgb(color);
        const D = shape.data;
        const size = [w, h, d];
        const bevel = o.round || 0;
        for (let v = 0; v < shape.count; v += 3) {
          const P = [], N = [], UV = [];
          for (let k = 0; k < 3; k++) {
            const i = (v + k) * STRIDE;
            let p, n;
            if (shape.round) {
              const hs = [w / 2, h / 2, d / 2];
              const rv = bevel > 0 ? [0, 1, 2].map(() => Math.min(bevel, ...hs)) : [hs[0], Math.min(...hs), hs[2]];
              p = [0, 1, 2].map((a) => D[i + a] * 2 * (hs[a] - rv[a]) + D[i + 3 + a] * rv[a]);
              n = bevel > 0 ? [D[i + 3], D[i + 4], D[i + 5]] : [0, 1, 2].map((a) => D[i + 3 + a] / Math.max(rv[a], 1e-4));
            } else {
              p = [0, 1, 2].map((a) => D[i + a] * size[a]);
              n = [0, 1, 2].map((a) => D[i + 3 + a] / size[a]);
            }
            const l = Math.hypot(n[0], n[1], n[2]) || 1;
            P.push(pt(p[0], p[1], p[2]));
            N.push(dir(n[0] / l, n[1] / l, n[2] / l));
            UV.push(o.uv ? [o.uv[0] + D[i + 9] * (o.uv[2] - o.uv[0]), o.uv[1] + D[i + 10] * (o.uv[3] - o.uv[1])] : [0, 0]);
          }
          tri(P, N, [col, col, col], UV, o);
        }
        B.pop();
        return B;
      },

      /* لوحة عليها صورة من الأطلس، وشها ناحية yaw */
      sign(x, y, z, yaw, w, h, uv, opts) {
        const rx = Math.cos(yaw) * (w / 2), rz = -Math.sin(yaw) * (w / 2);
        return B.quad(
          [[x - rx, y - h / 2, z - rz], [x + rx, y - h / 2, z + rz], [x + rx, y + h / 2, z + rz], [x - rx, y + h / 2, z - rz]],
          '#ffffff', Object.assign({ tex: 'atlas', uv }, opts));
      },

      meshes() {
        return Array.from(groups.entries()).map(([tex, data]) => ({ tex, data: new Float32Array(data), count: data.length / STRIDE }));
      }
    };
    return B;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
