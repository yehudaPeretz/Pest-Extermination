/*
 * Dates and small rules shared by the server and the screens: `npm run build` copies this file into docs/js/meta.js.
 * No Google services and no other server function may be used here.
 * Business days: every day except Shabbat, statutory holidays and their eves. Fridays and chol hamoed count.
 */
function hebElapsed_(y) {
  var months = Math.floor((235 * y - 234) / 19), parts = 12084 + 13753 * months, day = months * 29 + Math.floor(parts / 25920);
  return (3 * (day + 1)) % 7 < 3 ? day + 1 : day;
}
function hebDays_(y) {
  var a = hebElapsed_(y - 1), b = hebElapsed_(y), c = hebElapsed_(y + 1);
  return b + (c - b === 356 ? 2 : b - a === 382 ? 1 : 0);
}
function utcDay_(iso) { return Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5); }
function isoDay_(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
/** 1 Tishrei of a Hebrew year, as days since 1970. Anchored to 12 September 2026, 1 Tishrei 5787. */
function roshHashana_(y) { return hebDays_(y) - hebDays_(5787) + 20708; }
var HOLIDAY_YEARS = {};
/** {day number: [he, en]} for the Gregorian year. */
function holidays_(year) {
  if (HOLIDAY_YEARS[year]) return HOLIDAY_YEARS[year];
  var out = {}, put = function (d, he, en, eve) { out[d] = [he, en]; if (eve) out[d - 1] = out[d - 1] || ['ערב ' + he, 'Eve of ' + en]; };
  [year + 3760, year + 3761].forEach(function (y) {
    var r = roshHashana_(y), p = roshHashana_(y + 1) - 163, ind = p + 20, dow = (ind + 4) % 7;
    put(r, 'ראש השנה', 'Rosh Hashanah', true); put(r + 1, 'ראש השנה', 'Rosh Hashanah');
    put(r + 9, 'יום כיפור', 'Yom Kippur', true); put(r + 14, 'סוכות', 'Sukkot', true); put(r + 21, 'שמחת תורה', 'Simchat Torah', true);
    put(p, 'פסח', 'Passover', true); put(p + 6, 'שביעי של פסח', 'Seventh day of Passover', true); put(p + 50, 'שבועות', 'Shavuot', true);
    put(ind + (dow === 5 ? -1 : dow === 6 ? -2 : dow === 1 ? 1 : 0), 'יום העצמאות', 'Independence Day', true);
  });
  return (HOLIDAY_YEARS[year] = out);
}
/** Why this date is not a business day, or null. */
function dayOff(iso) {
  var n = utcDay_(iso);
  return holidays_(Number(iso.slice(0, 4)))[n] || ((n + 4) % 7 === 6 ? ['שבת', 'Shabbat'] : null);
}
function addBusinessDays(iso, days) {
  var n = utcDay_(iso), left = Math.max(0, Math.round(days));
  while (left > 0) { n++; if (!dayOff(isoDay_(n))) left--; }
  return isoDay_(n);
}
function israelDate(ms) { return new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }); }
/** The return visit: the latest interval among the chosen products, else the usual one for the pests found. */
function followUpFor(plan, products, startMs) {
  var days = 0, from = '';
  (products || []).forEach(function (q) {
    plan.chemical.forEach(function (c) { if (c.pestId === q.pestId) c.options.forEach(function (o) {
      if (o.regNo === q.regNo && Number(o.followUpDays) > days) { days = Number(o.followUpDays); from = o.name; }
    }); });
  });
  if (!days) days = plan.followUp.days;
  return { days: days, product: from, date: addBusinessDays(israelDate(startMs || Date.now()), days) };
}
/** Changes when the confirmed findings change, so an old analysis is noticed. */
function findingsBasis(findings) {
  var s = (findings || []).filter(function (f) { return f.status === 'confirmed'; }).map(function (f) { return [f.areaId, f.type, f.pestId, f.note].join('|'); }).sort().join('~'), x = 2166136261;
  for (var i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return (x >>> 0).toString(36) + '-' + s.length;
}
