/* التقويم: التاريخ الحقيقي، رمضان والأعياد (هجري)، الدراسة، مواعيد القفل، والجو. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const U = CS.U;

  const Cal = {};
  const DAY_MS = 86400000;
  Cal.START = Date.UTC(2026, 10, 28); // السبت 28 نوفمبر 2026

  Cal.WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  Cal.MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  Cal.day = (minute) => Math.floor(minute / 1440);
  Cal.tod = (minute) => ((minute % 1440) + 1440) % 1440;

  const cache = new Map();
  Cal.info = (day) => {
    let v = cache.get(day);
    if (v) return v;
    const date = new Date(Cal.START + day * DAY_MS);
    v = {
      date,
      y: date.getUTCFullYear(),
      m: date.getUTCMonth() + 1,
      d: date.getUTCDate(),
      wd: date.getUTCDay()
    };
    v.short = v.d + ' ' + Cal.MONTHS[v.m - 1];
    v.label = Cal.WEEKDAYS[v.wd] + ' ' + v.short;
    v.full = v.label + ' ' + v.y;
    cache.set(day, v);
    return v;
  };

  /* رقم اليوم اللي بيوافق تاريخ معيّن */
  Cal.dayFor = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Cal.START) / DAY_MS);

  Cal.timeLabel = (tod) => {
    const h = Math.floor(tod / 60) % 24;
    const m = Math.floor(tod % 60);
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + String(m).padStart(2, '0') + (h < 12 ? ' ص' : ' م');
  };

  /* ---------- الهجري ---------- */
  let hijriFmt = null;
  try {
    const f = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', { timeZone: 'UTC', day: 'numeric', month: 'numeric' });
    if (/islamic/.test(f.resolvedOptions().calendar)) hijriFmt = f;
  } catch (e) { hijriFmt = null; }

  /* بداية رمضان التقريبية لو المتصفح مش داعم التقويم الهجري */
  const RAMADAN_STARTS = [[2027, 2, 8], [2028, 1, 28], [2029, 1, 16], [2030, 1, 5], [2030, 12, 26], [2031, 12, 15], [2032, 12, 4]];

  const hijriCache = new Map();
  Cal.hijri = (day) => {
    let v = hijriCache.get(day);
    if (v) return v;
    if (hijriFmt) {
      const parts = hijriFmt.formatToParts(Cal.info(day).date);
      v = {
        m: parseInt(parts.find((p) => p.type === 'month').value, 10),
        d: parseInt(parts.find((p) => p.type === 'day').value, 10)
      };
    } else {
      v = { m: 0, d: 0 };
      for (const [y, m, d] of RAMADAN_STARTS) {
        const off = day - Cal.dayFor(y, m, d);
        if (off >= 0 && off < 30) v = { m: 9, d: off + 1 };
        else if (off >= 30 && off < 33) v = { m: 10, d: off - 29 };
        else if (off >= 98 && off < 102) v = { m: 12, d: off - 88 };
      }
    }
    hijriCache.set(day, v);
    return v;
  };

  Cal.isRamadan = (day) => Cal.hijri(day).m === 9;
  Cal.eid = (day) => {
    const h = Cal.hijri(day);
    if (h.m === 10 && h.d <= 3) return 'fitr';
    if (h.m === 12 && h.d >= 10 && h.d <= 13) return 'adha';
    return null;
  };

  const NATIONAL = { '1-7': 'عيد الميلاد المجيد', '1-25': 'عيد 25 يناير', '4-25': 'عيد تحرير سينا', '5-1': 'عيد العمال', '7-23': 'عيد ثورة يوليو', '10-6': 'عيد 6 أكتوبر' };
  Cal.holidayName = (day) => {
    const e = Cal.eid(day);
    if (e === 'fitr') return 'عيد الفطر';
    if (e === 'adha') return 'عيد الأضحى';
    const i = Cal.info(day);
    return NATIONAL[i.m + '-' + i.d] || null;
  };

  /* ---------- الدراسة (تقريبي) ---------- */
  Cal.school = (day) => {
    const { m, d } = Cal.info(day);
    const md = m * 100 + d;
    if (md >= 611 && md <= 919) return 'summer';
    if (md >= 124 && md <= 206) return 'midyear';
    if ((md >= 109 && md <= 123) || (md >= 515 && md <= 610)) return 'exams';
    return 'term';
  };
  Cal.isWeekend = (day) => { const wd = Cal.info(day).wd; return wd === 5 || wd === 6; };
  Cal.isSchoolHours = (day, tod) => {
    const s = Cal.school(day);
    if (s === 'summer' || s === 'midyear') return false;
    if (Cal.isWeekend(day) || Cal.holidayName(day)) return false;
    return tod >= 7 * 60 + 30 && tod < 13 * 60 + 30;
  };

  Cal.season = (day) => {
    const m = Cal.info(day).m;
    if (m >= 6 && m <= 9) return 'summer';
    if (m === 12 || m <= 2) return 'winter';
    if (m <= 5) return 'spring';
    return 'autumn';
  };

  /* ---------- مواعيد الغلق الرسمية ---------- */
  function lastWeekdayOfMonth(y, month, weekday) {
    const last = new Date(Date.UTC(y, month, 0));
    const back = (last.getUTCDay() - weekday + 7) % 7;
    return Date.UTC(y, month - 1, last.getUTCDate() - back);
  }
  Cal.isSummerTime = (day) => {
    const { y, date } = Cal.info(day);
    const t = date.getTime();
    return t >= lastWeekdayOfMonth(y, 4, 5) && t < lastWeekdayOfMonth(y, 10, 4);
  };

  /* ميعاد القفل بالدقايق من أول اليوم (ممكن يعدّي 1440 يعني بعد نص الليل) */
  Cal.legalClose = (day) => {
    if (Cal.isRamadan(day) || Cal.eid(day)) return 26 * 60;
    const wd = Cal.info(day).wd;
    const late = wd === 4 || wd === 5 || !!Cal.holidayName(day);
    const base = Cal.isSummerTime(day) ? 23 * 60 : 22 * 60;
    return base + (late ? 60 : 0);
  };
  Cal.OPEN_FROM = 7 * 60;
  Cal.isLegalTime = (minute) => {
    const day = Cal.day(minute);
    const tod = Cal.tod(minute);
    if (tod >= Cal.OPEN_FROM) return tod < Cal.legalClose(day);
    return tod + 1440 < Cal.legalClose(day - 1);
  };
  /* يوم الشغل: ساعات الفجر محسوبة على اليوم اللي قبلها */
  Cal.businessDay = (minute) => (Cal.tod(minute) < 5 * 60 ? Cal.day(minute) - 1 : Cal.day(minute));

  /* ---------- الجو ---------- */
  const HI = [19, 21, 24, 28, 32, 34, 35, 35, 33, 30, 25, 20];
  const LO = [10, 11, 13, 16, 19, 22, 23, 24, 22, 19, 15, 11];
  Cal.weather = (seed, day) => {
    const m = Cal.info(day).m - 1;
    const r = U.hash01(seed, day);
    const r2 = U.hash01(seed + 7, day);
    const max = Math.round(HI[m] + (r - 0.5) * 6);
    const min = Math.round(LO[m] + (r - 0.5) * 4);
    let kind = 'clear';
    if ((m <= 1 || m === 11) && r2 < 0.12) kind = 'rain';
    else if ((m === 2 || m === 3) && r2 < 0.12) kind = 'dust';
    else if (r2 < 0.28) kind = 'cloud';
    return { max, min, kind };
  };
  Cal.WEATHER_ICON = { clear: '☀️', cloud: '⛅', rain: '🌧️', dust: '🌪️', heat: '🥵' };
  Cal.WEATHER_NAME = { clear: 'صحو', cloud: 'مغيّم', rain: 'مطر', dust: 'رياح وتراب', heat: 'موجة حر' };

  Cal.outdoorTemp = (state, minute) => {
    const day = Cal.day(minute);
    const w = Cal.weather(state.seed, day);
    const tod = Cal.tod(minute);
    const k = (Math.cos(((tod - 15 * 60) / 1440) * Math.PI * 2) + 1) / 2;
    const heat = CS.Events && CS.Events.isActive(state, 'heatwave') ? 6 : 0;
    return w.min + (w.max - w.min) * k + heat;
  };

  CS.Cal = Cal;
})(typeof globalThis !== 'undefined' ? globalThis : window);
