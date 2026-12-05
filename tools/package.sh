#!/usr/bin/env bash
# بيطلّع نسختين zip في مجلد dist/:
#   cyber-sim-public.zip  للنشر على GitHub Pages (من غير حزم الصور)
#   cyber-sim-full.zip    للتشغيل عندك بس (فيها assets/faces.js و assets/devart.js لو موجودين)
# التشغيل: bash tools/package.sh
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
OUT="$ROOT/dist"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

node tools/check-publish.js

rm -rf "$OUT" && mkdir -p "$OUT" "$TMP/public/cyber-sim" "$TMP/full/cyber-sim"
EXCLUDES=(--exclude=./dist --exclude=./node_modules --exclude=./.git --exclude='*.zip')

tar "${EXCLUDES[@]}" --exclude=./assets/faces.js --exclude=./assets/devart.js -cf - . | tar -xf - -C "$TMP/public/cyber-sim"
tar "${EXCLUDES[@]}" -cf - . | tar -xf - -C "$TMP/full/cyber-sim"

cat > "$TMP/full/cyber-sim/READ-ME-FULL.txt" <<'EOF'
النسخة الكاملة من محاكي السايبر (فيها حزم الصور الاختيارية)
==========================================================

الملفين اللي زيادة عن النسخة العامة:
  assets/faces.js    صور وشوش ناس حقيقيين
  assets/devart.js   صور أجهزة وخلفيات شاشات وواجهات كيسات (فيها شخصيات وشعارات ليها حقوق)

للتشغيل عندك: افتح index.html مباشرة، أو من سيرفر محلي:
  python3 -m http.server 8080     ثم افتح http://localhost:8080

تحذير النشر:
  موقع GitHub Pages بيكون متاح لأي حد على النت (حتى لو المستودع Private، إلا في Enterprise Cloud).
  متنشرش النسخة دي على موقع عام غير لو معاك موافقة صريحة من كل شخص ظاهر وجهه، وحقوق الصور والشعارات.
  للنشر استخدم النسخة العامة (cyber-sim-public.zip) اللي مفيهاش الملفين دول.
  ملف .gitignore جوه المشروع بيمنع رفع الملفين بالغلط لو استخدمت git.
EOF

(cd "$TMP/public" && zip -r -X -9 -q "$OUT/cyber-sim-public.zip" cyber-sim)
(cd "$TMP/full" && zip -r -X -9 -q "$OUT/cyber-sim-full.zip" cyber-sim)

# النسخة العامة لازم تبقى نضيفة من الصور
if unzip -l "$OUT/cyber-sim-public.zip" | grep -E "assets/(faces|devart)\.js"; then
  echo "❌ النسخة العامة فيها حزم صور" >&2; exit 1
fi
if unzip -p "$OUT/cyber-sim-public.zip" 2>/dev/null | grep -aq "data:image"; then
  echo "❌ النسخة العامة فيها صور مدمجة" >&2; exit 1
fi

ls -la "$OUT"
