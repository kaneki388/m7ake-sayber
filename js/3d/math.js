/* رياضيات التلاتي أبعاد: مصفوفات 4×4 (أعمدة زي WebGL) ومساعدات صغيرة.
   الاتجاه: yaw = 0 يعني باصص ناحية +z، والأمام = (sin yaw, 0, cos yaw). */
(function (root) {
  'use strict';
  const CS = root.CS || (root.CS = {});
  const G = CS.G3 || (CS.G3 = {});

  const M = {};
  M.create = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  M.identity = (m) => { m.fill(0); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  M.copy = (out, a) => { out.set(a); return out; };

  const tmp = new Float32Array(16);
  M.mul = (out, a, b) => {
    for (let c = 0; c < 16; c += 4) {
      const b0 = b[c], b1 = b[c + 1], b2 = b[c + 2], b3 = b[c + 3];
      tmp[c] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      tmp[c + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      tmp[c + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      tmp[c + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    out.set(tmp);
    return out;
  };

  /* مكان + دوران حوالين المحور الرأسي */
  M.place = (out, x, y, z, yaw) => {
    const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
    out[0] = c; out[1] = 0; out[2] = -s; out[3] = 0;
    out[4] = 0; out[5] = 1; out[6] = 0; out[7] = 0;
    out[8] = s; out[9] = 0; out[10] = c; out[11] = 0;
    out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
    return out;
  };
  /* التحويلات دي بتتضرب من اليمين: يعني في إحداثيات الحاجة نفسها */
  M.move = (m, x, y, z) => {
    m[12] += m[0] * x + m[4] * y + m[8] * z;
    m[13] += m[1] * x + m[5] * y + m[9] * z;
    m[14] += m[2] * x + m[6] * y + m[10] * z;
    return m;
  };
  M.size = (m, x, y, z) => {
    m[0] *= x; m[1] *= x; m[2] *= x;
    m[4] *= y; m[5] *= y; m[6] *= y;
    m[8] *= z; m[9] *= z; m[10] *= z;
    return m;
  };
  const rot = (m, i, j, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    for (let k = 0; k < 4; k++) {
      const u = m[i + k], v = m[j + k];
      m[i + k] = u * c + v * s;
      m[j + k] = v * c - u * s;
    }
    return m;
  };
  M.rotX = (m, a) => rot(m, 4, 8, a);
  M.rotY = (m, a) => rot(m, 8, 0, a);
  M.rotZ = (m, a) => rot(m, 0, 4, a);

  M.perspective = (out, fovy, aspect, near, far) => {
    const f = 1 / Math.tan(fovy / 2);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  };

  /* محاور الكاميرا من اتجاه البص */
  G.basis = (yaw, pitch) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const f = [sy * cp, sp, cy * cp];
    const r = [-cy, 0, sy];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { f, r, u };
  };
  M.view = (out, eye, b) => {
    const { f, r, u } = b;
    const d = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
    out[0] = r[0]; out[1] = u[0]; out[2] = -f[0]; out[3] = 0;
    out[4] = r[1]; out[5] = u[1]; out[6] = -f[1]; out[7] = 0;
    out[8] = r[2]; out[9] = u[2]; out[10] = -f[2]; out[11] = 0;
    out[12] = -d(r); out[13] = -d(u); out[14] = d(f); out[15] = 1;
    return out;
  };

  /* نقطة في العالم → مكانها على الشاشة (من 0 لـ 1)، أو null لو ورا الكاميرا */
  M.project = (vp, x, y, z) => {
    const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (w < 0.15) return null;
    const px = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w;
    const py = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w;
    return { x: px * 0.5 + 0.5, y: 0.5 - py * 0.5, w };
  };

  G.M = M;
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  G.smooth = (a, b, x) => {
    const t = G.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  /* أقصر لفة بين زاويتين */
  G.angleDiff = (a, b) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  const colors = new Map();
  G.rgb = (c) => {
    if (typeof c !== 'string') return c;
    let v = colors.get(c);
    if (!v) {
      const n = parseInt(c.slice(1), 16);
      v = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      colors.set(c, v);
    }
    return v;
  };

  /* شعاع وصندوق: المسافة لأول تقاطع أو Infinity */
  G.rayBox = (o, d, b) => {
    let t0 = 0, t1 = Infinity;
    const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-7) {
        if (o[i] < lo[i] || o[i] > hi[i]) return Infinity;
        continue;
      }
      let a = (lo[i] - o[i]) / d[i], c = (hi[i] - o[i]) / d[i];
      if (a > c) { const t = a; a = c; c = t; }
      if (a > t0) t0 = a;
      if (c < t1) t1 = c;
      if (t0 > t1) return Infinity;
    }
    return t0;
  };

  /* رقم عشوائي ثابت من رقمين، للديكور */
  G.noise = (a, b) => {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  G.hashStr = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
