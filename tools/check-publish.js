/* فحص جاهزية النشر: node tools/check-publish.js
   - كل ملف محلي index.html بيحمّله موجود (ما عدا حزم الصور الاختيارية).
   - قايمة CORE في sw.js مطابقة تماماً لملفات index.html + الأيقونات.
   - الأيقونات المذكورة في manifest.webmanifest موجودة وبالأحجام الصح.
   - حزم الصور (فيها وشوش وصور أجهزة) في .gitignore ومش في قايمة الكاش الأساسية.
   بيرجّع كود خروج 1 لو فيه مشكلة. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const exists = (f) => fs.existsSync(path.join(root, f));
const OPTIONAL = ['assets/faces.js', 'assets/devart.js'];

const problems = [];
const bad = (m) => problems.push(m);

/* ---------- index.html ---------- */
const html = read('index.html');
const refs = [];
for (const m of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"[^>]*>/g)) {
  const u = m[1];
  if (/^(https?:)?\/\//.test(u)) continue;
  refs.push(u);
}
for (const u of refs) {
  if (OPTIONAL.includes(u)) continue;
  if (!exists(u)) bad('index.html بيحمّل ملف مش موجود: ' + u);
}
for (const o of OPTIONAL) {
  if (!refs.includes(o)) bad('حزمة اختيارية مش متحمّلة في index.html: ' + o);
  const tag = html.split('\n').find((l) => l.includes(o)) || '';
  if (!/onerror=/.test(tag)) bad('حزمة اختيارية من غير onerror (هتوقف اللعبة لو مش موجودة): ' + o);
}

/* ---------- sw.js ---------- */
const sw = read('sw.js');
const coreBlock = (sw.match(/const CORE = \[([\s\S]*?)\];/) || [])[1];
if (!coreBlock) bad('مش لاقي قايمة CORE في sw.js');
const core = coreBlock ? [...coreBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
const expected = new Set(['./', 'index.html', ...refs.filter((u) => !OPTIONAL.includes(u))]);
for (const f of ['assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png', 'assets/apple-touch-icon.png', 'assets/icon.svg']) expected.add(f);
for (const u of expected) if (!core.includes(u)) bad('sw.js CORE ناقصه: ' + u);
for (const u of core) {
  if (u !== './' && !exists(u)) bad('sw.js CORE فيها ملف مش موجود: ' + u);
  if (!expected.has(u)) bad('sw.js CORE فيها ملف زيادة مش في index.html: ' + u);
  if (OPTIONAL.includes(u)) bad('الحزم الاختيارية متحطّتش في CORE: ' + u);
}
if (new Set(core).size !== core.length) bad('sw.js CORE فيها تكرار');
const ver = (sw.match(/const VERSION = '([^']+)'/) || [])[1];
if (!ver) bad('مفيش VERSION في sw.js');
const optBlock = (sw.match(/const OPTIONAL = \[([^\]]*)\]/) || [])[1] || '';
for (const o of OPTIONAL) if (!optBlock.includes(o)) bad('sw.js OPTIONAL ناقصه: ' + o);

/* ---------- manifest ---------- */
let mf = null;
try { mf = JSON.parse(read('manifest.webmanifest')); } catch (e) { bad('manifest.webmanifest مش JSON صح: ' + e.message); }
if (mf) {
  for (const k of ['name', 'short_name', 'start_url', 'icons', 'theme_color', 'background_color']) if (!mf[k]) bad('manifest ناقصه: ' + k);
  for (const ic of mf.icons || []) {
    if (!exists(ic.src)) { bad('أيقونة manifest مش موجودة: ' + ic.src); continue; }
    if (/\.png$/.test(ic.src)) {
      const b = fs.readFileSync(path.join(root, ic.src));
      const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      if (ic.sizes !== w + 'x' + h) bad('حجم الأيقونة غلط ' + ic.src + ': مكتوب ' + ic.sizes + ' والفعلي ' + w + 'x' + h);
    }
  }
}

/* ---------- ملفات النشر ---------- */
if (!exists('.nojekyll')) bad('ناقص .nojekyll');
const ign = exists('.gitignore') ? read('.gitignore') : '';
for (const o of OPTIONAL) if (!ign.split('\n').map((l) => l.trim()).includes(o)) bad('.gitignore مفيهوش: ' + o);
for (const f of ['README.md']) if (!exists(f)) bad('ناقص ' + f);

/* ---------- ملفات كبيرة ---------- */
let total = 0;
const walk = (d) => {
  for (const n of fs.readdirSync(path.join(root, d))) {
    const rel = path.join(d, n);
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) { if (n !== 'node_modules' && n !== '.git') walk(rel); continue; }
    if (OPTIONAL.includes(rel.split(path.sep).join('/'))) continue;
    total += st.size;
    if (st.size > 5 * 1024 * 1024) bad('ملف كبير (>5MB): ' + rel);
  }
};
walk('.');

if (problems.length) {
  console.error('❌ فيه ' + problems.length + ' مشكلة:\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('✅ جاهز للنشر — ' + core.length + ' ملف في الكاش الأساسي، النسخة ' + ver + '، الحجم العام ≈ ' + (total / 1024).toFixed(0) + ' KB (من غير حزم الصور)');
