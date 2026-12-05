/* برامج كارت الشاشة: المشهد (إضاءة وضل وخامات)، خرايط الضل، السما، ومؤثرات التصوير */
(function (root) {
  'use strict';
  const CS = root.CS;
  const G = CS.G3;
  const S = {};
  const MAX_LIGHTS = 32;
  S.MAX_LIGHTS = MAX_LIGHTS;

  const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler2DShadow;\n';

  /* مكان الرأس واتجاهه: الأشكال المدورة بتحافظ على نص قطر الحافة مهما كان مقاسها */
  const SHAPE = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=5) in mat4 aModel;
layout(location=12) in vec4 aExtra;
void shapeVertex(out vec3 pos, out vec3 nrm) {
  vec3 s = max(vec3(length(aModel[0].xyz), length(aModel[1].xyz), length(aModel[2].xyz)), vec3(1e-5));
  if (aExtra.x != 0.0) {
    vec3 h = s * 0.5;
    vec3 rv;
    if (aExtra.x > 0.0) rv = vec3(min(aExtra.x, min(h.x, min(h.y, h.z))));
    else rv = vec3(h.x, min(min(h.x, h.z), h.y) * min(-aExtra.x, 1.0), h.z);
    pos = (aPos * 2.0 * (h - rv) + aNormal * rv) / s;
    vec3 mn = aExtra.x > 0.0 ? aNormal : normalize(aNormal / max(rv, vec3(1e-5)));
    nrm = mat3(aModel) * (mn / s);
  } else {
    pos = aPos;
    nrm = mat3(aModel) * (aNormal / (s * s));
  }
}`;

  const TONE = `
vec3 aces(vec3 v) {
  v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * (a / b), 0.0, 1.0);
}`;

  S.MAIN_VS = HEAD + SHAPE + `
layout(location=2) in vec3 aColor;
layout(location=3) in vec2 aUV;
layout(location=4) in vec4 aFlags;
layout(location=9) in vec4 aTint;
layout(location=10) in vec4 aInst;
layout(location=11) in vec4 aRect;
uniform mat4 uViewProj;
out vec3 vPos;
out vec3 vNormal;
out vec3 vColor;
out vec2 vUV;
flat out vec4 vFlags;
flat out vec3 vMode;
void main() {
  vec3 p, n;
  shapeVertex(p, n);
  vec4 wp = aModel * vec4(p, 1.0);
  vPos = wp.xyz;
  vNormal = n;
  vColor = aColor * aTint.rgb;
  vUV = aUV * aRect.zw + aRect.xy;
  float mat = aInst.w > -0.5 ? aInst.w : aFlags.w;
  vFlags = vec4(max(aFlags.x, aInst.x), max(aFlags.y, aInst.y), aFlags.z + aInst.z, mat);
  vMode = vec3(aExtra.y, aTint.a, aExtra.z);
  gl_Position = uViewProj * wp;
}`;

  S.MAIN_FS = HEAD + `
in vec3 vPos;
in vec3 vNormal;
in vec3 vColor;
in vec2 vUV;
flat in vec4 vFlags;
flat in vec3 vMode;
uniform sampler2D uTex;
uniform sampler2D uSurf;
uniform sampler2DShadow uSunMap;
uniform sampler2DShadow uRoomMap;
uniform sampler2D uNoise;
uniform mat4 uSunMat, uRoomMat;
uniform vec4 uReal;    /* وسخ وتراب وبروز دقيق ومستوى التفاصيل (للخامة اللي بتترسم) */
uniform vec3 uFaceSkin[16]; /* لون جلد كل صورة وش في الأطلس */
uniform vec4 uMat;     /* في خامة بارزة؟، قوة البروز، معدن، بلل المطر */
uniform vec4 uShadow;  /* ضل الشمس؟، بكسل خريطته، ضل جوه؟، نص قطر تنعيمه */
uniform vec3 uCam, uSunDir, uSunColor, uSkyAmb, uGroundAmb, uIndoorAmb, uFogColor, uZenith, uHorizon;
uniform vec2 uFog, uPanels;
uniform float uNight, uHighlight, uTime, uExposure;
uniform int uPass, uInline, uCount;
uniform vec4 uLightPos[${MAX_LIGHTS}];
uniform vec4 uLightColor[${MAX_LIGHTS}];
out vec4 outColor;
const float PI = 3.14159265;
` + TONE + `
const vec2 DISK[12] = vec2[12](vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457), vec2(-0.203, 0.621),
  vec2(0.962, -0.195), vec2(0.473, -0.480), vec2(0.519, 0.767), vec2(0.185, -0.893), vec2(0.507, 0.064),
  vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598));

/* ضوضاء الوسخ: بنقرأها من إحداثيات العالم على المحور الأقرب لاتجاه السطح */
vec4 nzp(vec3 p, vec3 a, float s) {
  vec2 uv = (a.y > a.x && a.y > a.z) ? p.xz : (a.x > a.z ? p.zy : p.xy);
  return texture(uNoise, uv * s);
}
float sunShadow(vec3 p, vec3 N) {
  float nol = max(dot(N, uSunDir), 0.0);
  vec3 c = (uSunMat * vec4(p + N * (0.03 + 0.08 * (1.0 - nol)), 1.0)).xyz * 0.5 + 0.5;
  if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z >= 1.0) return 1.0;
  float t = uShadow.y * 1.2, s = 0.0, z = c.z - 0.0005;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(uSunMap, vec3(c.xy + vec2(float(x), float(y)) * t, z));
  vec2 e = min(c.xy, 1.0 - c.xy);
  return mix(1.0, s / 9.0, clamp(min(e.x, e.y) * 10.0, 0.0, 1.0));
}
/* ظل ناعم نازل من لمض السقف: خريطة من فوق للي تحتها */
float roomShadow(vec3 p, vec3 N) {
  vec3 c = (uRoomMat * vec4(p + N * 0.09 + vec3(0.0, 0.025, 0.0), 1.0)).xyz * 0.5 + 0.5;
  if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z <= 0.0 || c.z >= 1.0) return 1.0;
  float s = 0.0, z = c.z - 0.0025;
  for (int i = 0; i < 12; i++) s += texture(uRoomMap, vec3(c.xy + DISK[i] * uShadow.w, z));
  return s / 12.0;
}
vec3 perturb(vec3 N, vec3 p, vec2 uv, vec2 xy) {
  vec3 dp1 = dFdx(p), dp2 = dFdy(p);
  vec2 d1 = dFdx(uv), d2 = dFdy(uv);
  vec3 a = cross(dp2, N), b = cross(N, dp1);
  vec3 T = a * d1.x + b * d2.x, B = a * d1.y + b * d2.y;
  float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  return normalize(mat3(T * k, B * k, N) * vec3(xy, sqrt(max(1.0 - dot(xy, xy), 0.05))));
}
vec3 brdf(vec3 diff, vec3 F0, float rough, vec3 N, vec3 V, vec3 L, float wrap) {
  float d = dot(N, L);
  vec3 c = diff * clamp((d + wrap) / (1.0 + wrap), 0.0, 1.0);
  if (d > 0.0) {
    vec3 H = normalize(V + L);
    float a = max(rough * rough, 0.015), a2 = a * a;
    float NoV = max(dot(N, V), 1e-4), NoH = max(dot(N, H), 0.0), VoH = max(dot(V, H), 0.0);
    float q = (NoH * a2 - NoH) * NoH + 1.0;
    float D = a2 / (PI * q * q);
    float vis = 0.5 / max(d * sqrt(NoV * NoV * (1.0 - a2) + a2) + NoV * sqrt(d * d * (1.0 - a2) + a2), 1e-5);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - VoH, 5.0);
    c += min(F * (D * vis * PI), vec3(14.0)) * d;
  }
  return c;
}
/* الجلد بيسرّب الضوء: وهج أحمر خفيف عند حدود الضل */
vec3 skinSss(vec3 diff, float d) {
  float w = smoothstep(-0.45, 0.0, d) * (1.0 - smoothstep(0.0, 0.6, d));
  return diff * vec3(0.62, 0.16, 0.07) * w * 0.6;
}
vec3 envBRDF(vec3 F0, float rough, float NoV) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * NoV)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a + r.zw;
  return F0 * ab.x + ab.y;
}
vec3 skyEnv(vec3 R, float rough) {
  vec3 sky = mix(uHorizon, uZenith, sqrt(clamp(R.y, 0.0, 1.0)));
  vec3 e = mix(uGroundAmb * 0.8, sky, smoothstep(-0.08 - rough * 0.4, 0.1 + rough * 0.4, R.y));
  return mix(e, (uSkyAmb + uGroundAmb) * 0.5, rough * rough);
}
vec3 roomEnv(vec3 R, float rough) {
  vec3 e = uIndoorAmb * mix(0.35, 1.35, smoothstep(0.2, 0.9, R.y * 0.5 + 0.5));
  return mix(e, uIndoorAmb * 0.75, rough);
}
/* انعكاس ألواح النور اللي في سقف المحل على الأرض اللامعة */
float panels(vec3 p, vec3 R, float rough) {
  if (uPanels.x <= 0.0 || R.y < 0.06 || p.z > -6.1 || abs(p.x) > 5.9) return 0.0;
  float t = (3.17 - p.y) / R.y;
  vec3 h = p + R * t;
  if (h.z > -7.2 || abs(h.x) > 5.9) return 0.0;
  float soft = 0.02 + rough * t * 0.55;
  float dx = min(abs(h.x + 2.9), abs(h.x - 2.4)) - 0.57;
  float k = clamp(floor((-8.2 - h.z) / 3.3 + 0.5), 0.0, uPanels.y);
  float dz = abs(h.z + 8.2 + 3.3 * k) - 0.12;
  return (1.0 - smoothstep(-soft, soft, dx)) * (1.0 - smoothstep(-soft, soft, dz)) * min(1.0, 0.1 / (soft + 0.02));
}

void main() {
  if (uPass == 2) {
    float d = length(vUV - 0.5) * 2.0;
    outColor = vec4(0.0, 0.0, 0.0, vMode.y * (1.0 - smoothstep(0.2, 1.0, d)));
    return;
  }
  vec4 t = texture(uTex, vUV);
  vec3 srgb;
  if (vMode.x > 1.5) {
    /* وش بصورة: لون الصورة بيتحول للون جلد الشخص، وأطراف الصورة بتدوب في الجلد */
    vec3 ps = uFaceSkin[int(vMode.z + 0.5)];
    vec3 g = pow(vColor / max(ps, vec3(0.03)), vec3(0.85));
    srgb = mix(vColor, min(t.rgb / max(t.a, 0.004) * g, vec3(1.0)), t.a);
  } else if (vMode.x > 0.5) srgb = vColor * (1.0 - t.a) + t.rgb;
  else {
    if (t.a < 0.5) discard;
    srgb = t.rgb / t.a * vColor;
  }
  vec3 albedo = pow(max(srgb, 0.0), vec3(2.2));
  float indoor = vFlags.x, emis = vFlags.y;
  vec3 Ng = normalize(vNormal);
  vec3 N = Ng;
  vec3 V = normalize(uCam - vPos);
  float metal = 0.0, rough = -1.0, skinK = 0.0;
  if (vFlags.w > -0.5) {
    float mw = vFlags.w;
    skinK = step(3.5, mw);
    mw -= 4.0 * skinK;
    metal = step(1.5, mw);
    rough = mw - 2.0 * metal;
  }
  if (uMat.x > 0.5) {
    vec4 s = texture(uSurf, vUV);
    N = perturb(Ng, vPos, vUV, (s.rg * 2.0 - 1.0) * uMat.y);
    if (rough < 0.0) { rough = s.b; metal = uMat.z; }
  }
  if (rough < 0.0) rough = 0.6;

  if (uPass == 1) {
    float NoV = clamp(abs(dot(N, V)), 0.0, 1.0);
    float F = 0.05 + 0.95 * pow(1.0 - NoV, 5.0);
    vec3 R = reflect(-V, N);
    vec3 refl = (indoor > 0.5 ? roomEnv(R, 0.04) : skyEnv(R, 0.04)) * (F * 1.8 + 0.05);
    vec3 col = refl + albedo * 0.025;
    float a = clamp(0.07 + F * 0.75, 0.0, 0.85);
    if (uInline == 1) col = pow(aces(col * uExposure), vec3(1.0 / 2.2));
    outColor = vec4(col, a);
    return;
  }

  /* طبقة الواقعية: تباين لوني على مستوى العالم بيكسر التكرار، ووسخ تحت الحيطان، وتراب فوق الأسطح */
  float real = (vMode.x < 0.5 && emis < 0.5) ? uReal.x : 0.0;
  if (real > 0.0) {
    vec3 an = abs(Ng);
    vec4 nb = nzp(vPos, an, 0.11);
    vec4 nm = nzp(vPos, an, 1.3);
    float blot = nb.r * 0.55 + nb.a * 0.45;
    albedo *= 1.0 + ((blot - 0.5) * 0.4 + (nm.g - 0.5) * 0.16) * real;
    albedo *= mix(vec3(1.0), vec3(1.06, 1.0, 0.92), clamp((nb.g - 0.5) * 2.2, -1.0, 1.0) * 0.55 * real);
    float vert = 1.0 - smoothstep(0.35, 0.8, an.y);
    float hh = max(vPos.y - 0.08, 0.0);
    float dirt = vert * exp(-hh * 2.0) * (0.35 + 0.65 * nm.r) * real;
    albedo = mix(albedo, albedo * vec3(0.52, 0.47, 0.41), dirt * 0.7);
    rough = mix(rough, 0.95, dirt * 0.5);
    float dust = smoothstep(0.72, 0.98, Ng.y) * (0.4 + 0.6 * nm.b) * uReal.y;
    albedo = mix(albedo, albedo * 0.72 + vec3(0.05, 0.043, 0.035), dust * 0.55);
    rough = mix(rough, 0.92, dust * 0.5);
    if (uReal.w > 0.35) {
      vec4 ns = nzp(vPos + 3.7, an, 8.0);
      albedo *= 1.0 + (ns.b - 0.5) * 0.14 * real;
      rough = clamp(rough + ((nm.r - 0.5) * 0.24 + (ns.r - 0.5) * 0.2) * real, 0.04, 1.0);
      if (indoor < 0.5) {
        float rs = texture(uNoise, vec2((vPos.x + vPos.z) * 1.7, vPos.y * 0.045) + nb.rg * 0.2).g;
        float rain = vert * smoothstep(0.52, 0.85, rs) * (0.4 + 0.6 * nb.b) * smoothstep(0.5, 3.5, vPos.y);
        albedo *= 1.0 - rain * 0.3 * real;
      }
      if (uReal.w > 0.75) N = normalize(N + (ns.gba - 0.5) * 0.16 * uReal.z * real);
    }
  }

  if (indoor < 0.5 && uMat.w > 0.0) {
    float w = uMat.w * smoothstep(0.55, 0.95, Ng.y);
    rough = mix(rough, 0.06, w);
    albedo *= 1.0 - 0.4 * w;
  }
  /* 1 شاشات ولمبات صغيرة، 2 شبابيك ولمبات الليل، 3 يافطة منورة بالليل، 4 لمبة قوية، 5 نيون، 6 نيون بالليل */
  float glow = 0.0;
  if (emis > 0.5) {
    if (emis < 1.5) glow = 1.2;
    else if (emis < 2.5) glow = mix(0.45, 2.0, uNight);
    else if (emis < 3.5) glow = 0.0;
    else if (emis < 4.5) glow = 5.0;
    else if (emis < 5.5) glow = 3.2;
    else glow = mix(0.45, 3.0, uNight);
  }
  vec3 col;
  float NoV = max(dot(N, V), 1e-4);
  if (glow > 0.0) col = albedo * glow;
  else {
    vec3 diff = albedo * (1.0 - metal);
    vec3 F0 = mix(vec3(0.04), albedo, metal);
    float up = smoothstep(-0.3, 0.8, Ng.y);
    float occ = 1.0, lampOcc = 1.0;
    if (indoor > 0.5 && uShadow.z > 0.5) {
      /* خريطة الضل نازلة من فوق، فالحيطان والسقف بتطلع عليها شرايط: بنستخدمها للأسطح الأفقية بس */
      float vis = roomShadow(vPos, Ng);
      float hz = smoothstep(0.35, 0.85, Ng.y);
      occ = mix(1.0, 0.38 + 0.62 * vis, hz * (0.3 + 0.7 * up));
      lampOcc = mix(1.0, 0.25 + 0.75 * vis, hz * (0.2 + 0.8 * up));
    }
    vec3 R = reflect(-V, N);
    vec3 amb = indoor > 0.5 ? uIndoorAmb * (0.7 + 0.3 * (N.y * 0.5 + 0.5)) : mix(uGroundAmb, uSkyAmb, N.y * 0.5 + 0.5);
    vec3 env;
    if (indoor > 0.5) env = roomEnv(R, rough) + vec3(uPanels.x * panels(vPos, R, rough));
    else env = skyEnv(R, rough);
    col = diff * amb * occ + env * envBRDF(F0, rough, NoV) * occ;
    if (indoor < 0.5) {
      float sh = uShadow.x > 0.5 ? sunShadow(vPos, Ng) : 1.0;
      col += brdf(diff, F0, rough, N, V, uSunDir, skinK * 0.2) * uSunColor * sh;
      if (skinK > 0.5) col += skinSss(diff, dot(N, uSunDir)) * uSunColor * sh;
    }
    for (int i = 0; i < uCount; i++) {
      vec4 lp = uLightPos[i];
      vec4 lc = uLightColor[i];
      float kind = lc.w, spot = 0.0;
      if (kind > 3.5) { spot = 1.0; kind -= 4.0; }
      if (kind < 1.5 && abs(kind - indoor) > 0.5) continue;
      vec3 Lv = lp.xyz - vPos;
      float d2 = dot(Lv, Lv), r2 = lp.w * lp.w;
      if (d2 >= r2) continue;
      vec3 L = Lv * inversesqrt(max(d2, 1e-4));
      float x = d2 / r2, win = 1.0 - x * x;
      float att = win * win / (1.0 + d2 * 0.4);
      if (spot > 0.5) att *= mix(0.16, 1.0, smoothstep(-0.2, 0.7, L.y)) * lampOcc;
      col += brdf(diff, F0, rough, N, V, L, 0.25 + skinK * 0.25) * lc.rgb * att;
      if (skinK > 0.5) col += skinSss(diff, dot(N, L)) * lc.rgb * att;
    }
    if (emis > 2.5) col = mix(col, albedo * 1.6, uNight);
  }
  if (uHighlight > 0.5 && abs(vFlags.z - uHighlight) < 0.5) {
    float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0);
    float pulse = 0.5 + 0.5 * sin(uTime * 5.0);
    col = col * 1.1 + vec3(1.0, 0.65, 0.1) * (0.045 + 0.05 * pulse + rim * (0.55 + 0.45 * pulse));
  }
  if (indoor < 0.5) {
    float f = clamp((length(vPos.xz - uCam.xz) - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
    col = mix(col, uFogColor, glow > 0.0 ? f * 0.55 : f);
  }
  if (uInline == 1) col = pow(aces(col * uExposure), vec3(1.0 / 2.2));
  outColor = vec4(col, 1.0);
}`;

  S.DEPTH_VS = HEAD + SHAPE + `
layout(location=3) in vec2 aUV;
layout(location=11) in vec4 aRect;
uniform mat4 uViewProj;
out vec2 vUV;
void main() {
  vec3 p, n;
  shapeVertex(p, n);
  vUV = aUV * aRect.zw + aRect.xy;
  gl_Position = uViewProj * aModel * vec4(p, 1.0);
}`;
  S.DEPTH_FS = HEAD + `
in vec2 vUV;
uniform sampler2D uTex;
uniform float uAlphaTest;
void main() {
  if (uAlphaTest > 0.5 && texture(uTex, vUV).a < 0.5) discard;
}`;

  /* مثلث واحد يغطي الشاشة كلها */
  S.FULL_VS = HEAD + `
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.9999, 1.0);
}`;

  S.SKY_FS = HEAD + `
in vec2 vUv;
uniform vec3 uFwd, uRight, uUp, uZenith, uHorizon, uSunDir, uSunGlow, uCloudColor, uCloudShade;
uniform float uNight, uCloud, uTime, uExposure;
uniform int uInline;
out vec4 outColor;
` + TONE + `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.13 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 d = normalize(uFwd + uRight * ndc.x + uUp * ndc.y);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(h, 0.45));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunGlow * (pow(s, 8.0) * 0.18 + pow(s, 80.0) * 0.55);
  float disk = smoothstep(0.99955, 0.9998, s);
  if (uNight > 0.5) {
    float crater = 0.75 + 0.25 * noise(d.xz * 260.0);
    col += uSunGlow * disk * 6.0 * crater;
  } else col += uSunGlow * disk * 22.0;
  if (uNight > 0.05 && d.y > 0.02) {
    vec2 g = d.xz / (d.y + 0.35) * 130.0;
    vec2 cell = floor(g);
    float st = step(0.993, hash(cell)) * smoothstep(0.45, 0.1, length(fract(g) - 0.5));
    float tw = 0.7 + 0.3 * sin(uTime * 2.5 + hash(cell + 3.1) * 40.0);
    col += vec3(0.75, 0.8, 1.0) * st * tw * uNight * (1.0 - uCloud) * smoothstep(0.02, 0.25, d.y) * 1.3;
  }
  if (uCloud > 0.01 && d.y > 0.0) {
    vec2 cp = d.xz / (d.y + 0.13) * 1.25 + vec2(uTime * 0.004, uTime * 0.0015);
    float n = fbm(cp);
    float cov = smoothstep(0.66 - uCloud * 0.36, 0.92 - uCloud * 0.2, n);
    float lit = clamp((n - fbm(cp + uSunDir.xz * 0.12)) * 3.0 + 0.5, 0.0, 1.0);
    vec3 cc = mix(uCloudShade, uCloudColor, lit) + uSunGlow * pow(s, 6.0) * 0.3;
    col = mix(col, cc, cov * smoothstep(0.0, 0.18, d.y));
  }
  if (d.y < 0.0) col = uHorizon * (1.0 + d.y * 0.6);
  if (uInline == 1) col = pow(aces(col * uExposure), vec3(1.0 / 2.2));
  outColor = vec4(col, 1.0);
}`;

  const LINZ = `
uniform sampler2D uDepth;
uniform vec2 uNearFar;
float linearZ(vec2 uv) {
  float d = texture(uDepth, uv).r, n = uNearFar.x, f = uNearFar.y;
  return 2.0 * n * f / (f + n - (d * 2.0 - 1.0) * (f - n));
}`;

  /* ظلال الأركان والتلامس (SSAO) من خريطة العمق */
  /* العمق بنقراه بإحداثيات صحيحة (texelFetch): القراءة العادية على حدود البكسلات كانت بتطلّع شرايط طولية على الحيطان */
  S.AO_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uDepth;
uniform vec2 uNearFar, uTan;
uniform float uRadius, uIntensity;
uniform int uSamples;
out vec4 o;
ivec2 SZ;
vec2 INV;
float lz(ivec2 p) {
  p = clamp(p, ivec2(0), SZ - 1);
  float d = texelFetch(uDepth, p, 0).r, n = uNearFar.x, f = uNearFar.y;
  return 2.0 * n * f / (f + n - (d * 2.0 - 1.0) * (f - n));
}
vec3 vp(ivec2 p) { float z = lz(p); return vec3(((vec2(p) + 0.5) * INV * 2.0 - 1.0) * uTan * z, -z); }
void main() {
  SZ = textureSize(uDepth, 0);
  INV = 1.0 / vec2(SZ);
  ivec2 pc = ivec2(gl_FragCoord.xy) * 2 + 1;
  vec3 P = vp(pc);
  float dist = -P.z;
  if (dist > 40.0) { o = vec4(1.0); return; }
  vec3 r = vp(pc + ivec2(1, 0)) - P, l = P - vp(pc - ivec2(1, 0));
  vec3 u = vp(pc + ivec2(0, 1)) - P, dn = P - vp(pc - ivec2(0, 1));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(dn.z) ? u : dn));
  vec2 rad = min(vec2(uRadius / dist) / (uTan * 2.0), vec2(0.13));
  vec2 uvc = (vec2(pc) + 0.5) * INV;
  float noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  float ao = 0.0;
  for (int i = 0; i < uSamples; i++) {
    float t = (float(i) + 0.5) / float(uSamples);
    float a = t * 6.28318 * 2.4 + noise * 6.28318;
    vec3 v = vp(ivec2((uvc + vec2(cos(a), sin(a)) * rad * (0.12 + 0.88 * t)) * vec2(SZ))) - P;
    float vv = dot(v, v);
    ao += max(dot(v, N) - 0.01 - dist * 0.0018, 0.0) / (vv + 0.015) * clamp(1.0 - vv / (uRadius * uRadius * 2.2), 0.0, 1.0);
  }
  o = vec4(clamp(1.0 - ao * uIntensity / float(uSamples), 0.0, 1.0));
}`;

  S.BLUR_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uDepth, uSrc;
uniform vec2 uNearFar;
out vec4 o;
ivec2 SZ;
float lz(ivec2 p) {
  p = clamp(p, ivec2(0), SZ - 1);
  float d = texelFetch(uDepth, p, 0).r, n = uNearFar.x, f = uNearFar.y;
  return 2.0 * n * f / (f + n - (d * 2.0 - 1.0) * (f - n));
}
void main() {
  SZ = textureSize(uDepth, 0);
  ivec2 hs = textureSize(uSrc, 0), hc = ivec2(gl_FragCoord.xy);
  float zc = lz(hc * 2 + 1), sum = 0.0, total = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 hp = clamp(hc + ivec2(x, y), ivec2(0), hs - 1);
    float k = max(0.001, 1.0 - abs(lz(hp * 2 + 1) - zc) / (0.04 + zc * 0.035));
    sum += texelFetch(uSrc, hp, 0).r * k;
    total += k;
  }
  o = vec4(sum / total);
}`;

  /* التوهج: بنصغّر الأجزاء المنورة على مراحل وبعدين بنجمعها */
  S.DOWN_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uThreshold;
out vec4 o;
vec3 s(float x, float y) { return texture(uSrc, vUv + vec2(x, y) * uTexel).rgb; }
void main() {
  vec3 a = s(-2.0, -2.0), b = s(0.0, -2.0), c = s(2.0, -2.0), d = s(-2.0, 0.0), e = s(0.0, 0.0), f = s(2.0, 0.0), g = s(-2.0, 2.0), h = s(0.0, 2.0), i = s(2.0, 2.0);
  vec3 j = s(-1.0, -1.0), k = s(1.0, -1.0), l = s(-1.0, 1.0), m = s(1.0, 1.0);
  vec3 col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  if (uThreshold > 0.0) {
    col = min(col, vec3(16.0));
    float br = max(col.r, max(col.g, col.b)), knee = uThreshold * 0.6;
    float soft = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
    col *= max(soft * soft / (4.0 * knee), br - uThreshold) / max(br, 1e-4);
  }
  o = vec4(col, 1.0);
}`;
  S.UP_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uTexel;
out vec4 o;
vec3 s(float x, float y) { return texture(uSrc, vUv + vec2(x, y) * uTexel).rgb; }
void main() {
  vec3 col = s(0.0, 0.0) * 4.0 + (s(-1.0, 0.0) + s(1.0, 0.0) + s(0.0, -1.0) + s(0.0, 1.0)) * 2.0 + s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0);
  o = vec4(col / 16.0, 1.0);
}`;

  S.FINAL_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc, uBloom, uAO;
uniform vec4 uPost;   /* التعريض، التوهج، ظلال الأركان، الوقت */
uniform vec3 uGrade;  /* التشبع، التباين، تعتيم الأطراف */
out vec4 o;
` + TONE + `
void main() {
  vec3 c = texture(uSrc, vUv).rgb;
  if (uPost.z > 0.0) {
    float ao = texture(uAO, vUv).r;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(1.0, ao, uPost.z * (1.0 - smoothstep(0.8, 2.5, lum)));
  }
  if (uPost.y > 0.0) c += texture(uBloom, vUv).rgb * uPost.y;
  c = pow(aces(c * uPost.x), vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uGrade.x);
  c = (c - 0.5) * uGrade.y + 0.5;
  vec2 q = vUv - 0.5;
  c *= 1.0 - smoothstep(0.1, 0.75, dot(q, q)) * uGrade.z;
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + uPost.w, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

  /* تنعيم الحواف لما مفيش MSAA */
  S.FXAA_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uTexel;
out vec4 o;
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 tx(vec2 uv) { return texture(uSrc, uv).rgb; }
void main() {
  vec3 m = tx(vUv);
  float nw = luma(tx(vUv + vec2(-1.0, -1.0) * uTexel)), ne = luma(tx(vUv + vec2(1.0, -1.0) * uTexel));
  float sw = luma(tx(vUv + vec2(-1.0, 1.0) * uTexel)), se = luma(tx(vUv + vec2(1.0, 1.0) * uTexel));
  float lm = luma(m);
  float lo = min(lm, min(min(nw, ne), min(sw, se))), hi = max(lm, max(max(nw, ne), max(sw, se)));
  if (hi - lo < max(0.0312, hi * 0.11)) { o = vec4(m, 1.0); return; }
  vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  float reduce = max((nw + ne + sw + se) * 0.03125, 0.0078125);
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), vec2(-8.0), vec2(8.0)) * uTexel;
  vec3 a = 0.5 * (tx(vUv - dir * 0.1667) + tx(vUv + dir * 0.1667));
  vec3 b = a * 0.5 + 0.25 * (tx(vUv - dir * 0.5) + tx(vUv + dir * 0.5));
  float lb = luma(b);
  o = vec4(lb < lo || lb > hi ? a : b, 1.0);
}`;

  G.Shaders = S;
})(typeof globalThis !== 'undefined' ? globalThis : window);
