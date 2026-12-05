/* بيجمّع اللعبة (النسخة العامة، من غير حزم الصور) في ملف HTML واحد للمعاينة السريعة.
   التشغيل: node tools/build-single.js [ملف-الخرج]
   - الملف الناتج "جزء صفحة": من غير doctype/html/head/body، ومعمول عشان يتنشر كـ Artifact
     (المنصة بتلفّه بالهيكل). لو عايز تفتحه محلياً استخدم --wrap عشان يتلفّ بهيكل كامل.
   - بيحط window.__ARTIFACT__ = true عشان خدمة الـ offline (sw.js) متتسجّلش هناك.
   - الخطوط بتفضل من Google Fonts (مسموحة)، وكل حاجة تانية بتتحط جوه الملف. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const wrap = args.includes('--wrap');
const out = args.find((a) => !a.startsWith('--')) || path.join(root, 'dist', 'cyber-sim-single.html');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const OPTIONAL = ['assets/faces.js', 'assets/devart.js'];

const html = read('index.html');
const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || 'محاكي السايبر';

const css = [...html.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)"/g)].map((m) => m[1]);
const fonts = (html.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com[^"]+)"/) || [])[1];
const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]).filter((u) => !OPTIONAL.includes(u));

/* جسم الصفحة: من أول <div id="app"> لحد أول <script> */
const bodyStart = html.indexOf('<div id="app"');
const bodyEnd = html.indexOf('<script src=');
if (bodyStart < 0 || bodyEnd < 0) throw new Error('مش لاقي جسم الصفحة في index.html');
const body = html.slice(bodyStart, bodyEnd).trim();

const safe = (code, name) => {
  if (/<\/script/i.test(code)) throw new Error('الملف ' + name + ' فيه </script جوه الكود');
  return code.replace(/<!--/g, '<\\!--');
};

const parts = [];
parts.push('<title>' + title + '</title>');
if (fonts) {
  parts.push('<link rel="preconnect" href="https://fonts.googleapis.com">');
  parts.push('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
  parts.push('<link rel="stylesheet" href="' + fonts + '">');
}
parts.push('<style>\n' + css.map((f) => '/* ' + f + ' */\n' + read(f)).join('\n') + '\n</style>');
parts.push('<script>/* بيئة المعاينة: عربي من اليمين وخدمة الـ offline مقفولة */\n(function () { var h = document.documentElement; h.setAttribute("dir", "rtl"); h.setAttribute("lang", "ar-EG"); window.__ARTIFACT__ = true; })();</script>');
parts.push(body);
for (const f of scripts) parts.push('<script>/* ' + f + ' */\n' + safe(read(f), f) + '\n</script>');

let result = parts.join('\n') + '\n';
if (wrap) {
  result = '<!doctype html><html lang="ar-EG" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>\n' + result + '</body></html>\n';
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, result);
console.log('✅ ' + path.relative(process.cwd(), out) + ' — ' + (Buffer.byteLength(result) / 1024).toFixed(0) + ' KB، ' + scripts.length + ' سكريبت و' + css.length + ' ملفات CSS' + (wrap ? ' (ملفوف بهيكل كامل)' : ''));
