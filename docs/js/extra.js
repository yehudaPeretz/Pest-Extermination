/* Analysis step, return visit and calendar, moving work between people, charging, demo data. */
'use strict';
/** The site is updated before the server is. An older server has no version in "me". */
function oldServer() { return !!App.me && !App.me.server; }
function isRole(r) { return !!App.me && App.me.role === r; }
var LEVELS = { high: ['גבוהה', 'High'], medium: ['בינונית', 'Medium'], low: ['נמוכה', 'Low'] };
var LEVELS_M = { high: ['גבוה', 'High'], medium: ['בינוני', 'Medium'], low: ['נמוך', 'Low'] };

/* ---- analysis ---- */
function stepAnalysis(el, v) {
  var a = v.analysis, confirmed = function (id) { return v.findings.some(function (f) { return f.status === 'confirmed' && f.pestId === id; }); };
  var run = function () { return visitFlush().then(function () { return api('visits.analyze', { id: v.id, lang: LANG }); }).then(visitTake); };
  var stale = a && a.basis !== findingsBasis(v.findings);
  if (!a) {
    var n = v.findings.filter(function (f) { return f.status !== 'rejected'; }).length;
    put(el, h('div', { class: 'card col' }, h('h2', {}, L('ניתוח הממצאים', 'Analysis of the findings')), h('p', {}, L('הניתוח משווה את הממצאים והתמונות לידע ששמור במערכת, לעונה, ליישוב ולפרסומים של המשרד להגנת הסביבה.', 'The analysis compares the findings and photos with the app\'s knowledge, the season, the town and Ministry publications.')),
      V.gemini ? h('p', { class: 'small mute' }, L('הניתוח נעשה ב-Google AI בגרסת החינם. שם הלקוח, הטלפון והכתובת לא נשלחים. היישוב, התיאורים והתמונות כן, אם מנהל המערכת לא כיבה את שליחתן, וגוגל רשאית להשתמש בהם לשיפור המוצרים שלה.', 'Uses the free tier of Google AI. The client\'s name, phone and address are not sent. The town, descriptions and photos are, unless the administrator turned photos off, and Google may use them to improve its products.')) : h('p', { class: 'note warn' }, L('Google AI עוד לא מחובר. הניתוח ייעשה לפי כללים בלבד, בלי חיפוש באינטרנט.', 'Google AI is not connected yet. The analysis will use fixed rules only, with no web search.')),
      n ? h('div', {}, btn(L('ניתוח הממצאים', 'Analyse the findings'), run, 'go')) : h('p', { class: 'note' }, L('קודם מסמנים לפחות ממצא אחד.', 'Mark at least one finding first.'))));
    return;
  }
  var pick = { pests: a.approved ? a.approved.slice() : a.candidates.filter(function (c) { return confirmed(c.pestId); }).map(function (c) { return c.pestId; }) };
  var card = function (c) {
    var ok = confirmed(c.pestId), lv = { high: 'ok', medium: 'warn', low: '' }[c.level], t = { on: pick.pests.indexOf(c.pestId) >= 0 };
    return h('div', { class: 'card col tight' },
      h('div', { class: 'row between' }, h('h3', {}, pestName(c.pestId)), h('span', { class: 'tag ' + lv }, L('סבירות ', 'Likelihood: ') + L(LEVELS[c.level]))),
      c.ai && h('p', {}, c.ai.why), c.ai && c.ai.against && h('p', { class: 'small' }, h('b', {}, L('מה לא מתאים: ', 'Against: ')), c.ai.against), c.ai && c.ai.check && h('p', { class: 'small' }, h('b', {}, L('מה לבדוק: ', 'Check: ')), c.ai.check),
      c.why.length ? h('ul', { class: 'plain small' }, c.why.map(function (w) { return h('li', {}, L(w)); })) : null,
      !c.ai && META.pests[c.pestId] && h('p', { class: 'small mute' }, L('סימני היכר: ', 'Key signs: ') + L(META.pests[c.pestId].signs)),
      ok ? (isRole('surveyor') ? h('span', { class: 'tag ok' }, L('יש ממצא מאושר', 'Has a confirmed finding')) : check(t, 'on', L('להכניס לתוכנית הטיפול', 'Include in the treatment plan'), function (on) { pick.pests = pick.pests.filter(function (x) { return x !== c.pestId; }); if (on) pick.pests.push(c.pestId); }))
        : h('div', {}, btn(L('מצאתי סימן, הוספת ממצא', 'I found a sign, add a finding'), function () { findingEdit(null, (v.areas[0] || {}).id || '', '', c.pestId); }, 'sm')));
  };
  var safe = function (r) { return /^https:\/\//.test(r.url); };
  put(el,
    stale && h('div', { class: 'note warn row' }, h('span', { class: 'grow' }, L('הממצאים השתנו מאז הניתוח.', 'The findings changed since this analysis.')), btn(L('ניתוח מחדש', 'Analyse again'), run, 'go sm')),
    a.notes.map(function (n) { return h('p', { class: 'note' }, L(n)); }),
    a.ai && h('div', { class: 'card col tight' }, h('h2', {}, L('סיכום של Google AI', 'Google AI summary')), h('p', {}, a.ai.summary), a.ai.season && h('p', {}, h('b', {}, L('עונה ומיקום: ', 'Season and place: ')), a.ai.season), h('p', { class: 'small mute' }, L('טקסט שנכתב על ידי AI ועלול לטעות. ', 'Written by AI and may be wrong. ') + a.ai.model + (a.ai.photos ? ', ' + a.ai.photos + L(' תמונות נבדקו', ' photos examined') : ''))),
    h('h2', {}, L('מזיקים אפשריים', 'Possible pests')), a.candidates.length ? a.candidates.map(card) : empty(L('אין די מידע כדי להצביע על מזיק. כדאי להוסיף ממצאים.', 'Not enough information to point to a pest. Add findings.')),
    a.reports.length ? h('div', { class: 'card col' }, h('h2', {}, L('פרסומים עדכניים', 'Recent publications')), a.reports.map(function (r) { return h('div', { class: 'col tight' }, h('p', {}, L(r.title)), h('p', { class: 'small mute row' }, h('span', { class: 'tag ' + (r.official ? 'ok' : '') }, r.official ? L('אתר ממשלתי', 'Government site') : L('מקור אחר', 'Other source')), safe(r) && h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.site || L('למקור', 'Source')))); }),
      a.entry && h('iframe', { class: 'entry', sandbox: 'allow-popups allow-popups-to-escape-sandbox', title: L('הצעות חיפוש של Google', 'Google search suggestions'), srcdoc: '<base target="_blank">' + a.entry })) : a.ai && h('p', { class: 'note' }, L('לא נמצאו פרסומים עדכניים שנוגעים למקרה.', 'No recent publications bearing on this case were found.')),
    a.seasonal.length ? h('p', { class: 'small mute' }, L('עוד מזיקים שפעילים בדרך כלל בעונה הזאת: ', 'Others usually active in this season: ') + a.seasonal.map(pestName).join(', ')) : null,
    isRole('surveyor') ? h('div', { class: 'card col' }, h('h2', {}, L('העברה למדביר', 'Hand over to a controller')), h('p', {}, L('האבחון הושלם. מדביר ברישיון יאשר אותו, יבנה תוכנית ויבצע את הטיפול.', 'The diagnosis is done. A licensed controller will approve it, build a plan and do the treatment.')), h('div', {}, btn(L('בחירת מדביר', 'Choose a controller'), visitHand, 'go')))
      : h('div', { class: 'row' }, !stale && btn(a.approved ? L('עדכון האישור ובניית תוכנית', 'Update approval and build plan') : L('אישור הניתוח ובניית תוכנית', 'Approve and build the plan'), function () {
        if (!pick.pests.length) { toast(L('יש לבחור לפחות מזיק אחד עם ממצא מאושר', 'Choose at least one pest with a confirmed finding'), true); return null; }
        var next = function () { return visitFlush().then(function () { return api('visits.approve', { id: v.id, pests: pick.pests }); }).then(function (r) { V.visit = r; return api('visits.plan', { id: v.id }); }).then(function (r) { r.step = Math.max(r.step, stepNo('plan')); visitTake(r, true); go('#/visit/' + v.id + '/' + stepNo('plan')); }); };
        if (v.plan && Object.keys(v.progress).length) { confirmBox(L('לבנות תוכנית חדשה?', 'Build a new plan?'), L('הסימונים והתכשירים שנבחרו יימחקו.', 'Marks and chosen products will be cleared.'), L('בנייה', 'Build'), next); return null; }
        return next();
      }, 'go'), !stale && btn(L('ניתוח מחדש', 'Analyse again'), run)));
}
/** A visit the server returned replaces the open one. */
function visitTake(r, quiet) { V.visit = r; V.state = 'saved'; store.del('draft_' + r.id); App.home = null; if (!quiet) redraw(); }

/* ---- moving a visit or a client to another person ---- */
/** The lists of people and clients. Returns a promise, so the button that asked shows progress and errors. */
function homeData() { return App.home ? Promise.resolve(App.home) : api('home').then(function (d) { App.home = d; return d; }); }
function isDemoId(id) { return /^demo_/.test(id); }
/** record: id of the visit or client that moves. Real records are not offered to demo people, and the server refuses it too. */
function personPick(title, text, record, except, fn) {
  return homeData().then(function (d) {
    var all = Object.keys(d.people || {}).filter(function (id) { return d.people[id].can && except.indexOf(id) < 0; }), list = all.filter(function (id) { return isDemoId(record) || !isDemoId(id); });
    modal(title, function (close) {
      return [h('p', {}, text), list.length ? h('div', { class: 'list' }, list.map(function (id) { return h('div', {}, h('b', { class: 'grow' }, d.people[id].name), btn(L('בחירה', 'Select'), function () { return fn(id).then(close); }, 'sm')); })) : empty(L('אין עדיין מדביר פעיל אחר להעביר אליו. מדביר מופיע כאן אחרי שנרשם באתר ואושר במסך הניהול.', 'There is no other active controller yet. A controller appears here after signing up and being approved in the admin screen.') + (all.length ? L(' מדבירי דמה מקבלים רק ביקורים ולקוחות של נתוני הדמה.', ' Demo controllers take only demo visits and clients.') : ''), isRole('admin') && h('a', { class: 'btn', href: '#/admin/users' }, L('למשתמשים והרשאות', 'Users and roles')))];
    });
  });
}
function visitHand() {
  return personPick(L('העברת הביקור', 'Hand over the visit'), L('הביקור, התמונות והממצאים יעברו למדביר שייבחר.', 'The visit, photos and findings will move to the controller you choose.'), V.visit.id, [V.visit.owner], function (id) {
    return visitFlush().then(function () { return api('visits.assign', { id: V.visit.id, userId: id }); }).then(function (r) { store.del('draft_' + V.visit.id); V = null; App.home = null; toast(L('הביקור הועבר אל ', 'The visit was handed to ') + r.name); go('#/visits'); });
  });
}
function ownerTag(d, id) { return d.people && d.people[id] ? h('span', { class: 'tag info' }, d.people[id].name + (d.people[id].role === 'surveyor' ? L(' (סוקר)', ' (surveyor)') : '')) : null; }

/* ---- risk, success and amounts ---- */
function scoreLine(label, s, good, words) {
  var cls = s.level === 'medium' ? 'warn' : (s.level === 'high') === good ? 'ok' : 'bad';
  return h('div', { class: 'col tight score' }, h('span', { class: 'tag ' + cls }, label + L(words[s.level])), h('span', { class: 'small' }, s.why.map(function (w) { return L(w); }).join('. ')));
}
function scores(o) { return o.risk && o.success ? h('div', { class: 'grid' }, scoreLine(L('סיכון: ', 'Risk: '), o.risk, false, LEVELS_M), scoreLine(L('סיכוי הצלחה: ', 'Chance of success: '), o.success, true, LEVELS_M)) : null; }
function amountText(c) {
  var n = function (x) { return Number(x).toLocaleString(); };
  return L('ל-' + n(c.m2) + ' מ"ר: ', 'For ' + n(c.m2) + ' m²: ') + (c.litres !== null ? n(c.litres) + L(' ליטר תמיסה, ', ' litres of mixture, ') : '') + n(c.product) + ' ' + c.unit + L(' תכשיר', ' of product');
}
function sizeText(s) {
  if (!s || !s.m2) return L('גודל האזור הנגוע לא הוזן, ולכן אין חישוב כמות. אפשר להוסיף שטח לכל אזור בשלב הצילום ולבנות מחדש.', 'The infested size was not entered, so amounts are not calculated. Add the size of each area in the photos step and rebuild.');
  return L('שטח לטיפול: ', 'Area to treat: ') + s.m2 + L(' מ"ר', ' m²') + { areas: L(', לפי האזורים שבהם נמצא המזיק', ', from the areas where the pest was found'), infested: L(', לפי השטח הנגוע שהוזן', ', from the infested size entered'), inspected: L(', לפי השטח שנבדק. כדאי להזין שטח נגוע מדויק', ', from the inspected size. Enter the exact infested size if you can') }[s.from];
}

/* ---- return visit ---- */
function followUpBox(v) {
  var x = v.execution, p = v.plan, box = h('div', { class: 'col' });
  var draw = function () {
    var f = followUpFor(p, v.products, x.start);
    if (!x.followUpManual && x.followUp !== f.date) { x.followUp = f.date; dirty(); }
    var off = x.followUp && dayOff(x.followUp);
    put(box, h('h2', {}, L('ביקור חוזר', 'Return visit')),
      h('p', { class: 'small mute' }, (f.product ? L('לפי התווית של ', 'By the label of ') + f.product : L('לפי המזיק. לתכשירים שנבחרו אין במערכת מועד מאושר מהתווית', 'By the pest. The chosen products have no approved interval in the app')) + ': ' + f.days + L(' ימי עסקים, ', ' business days, ') + when(Date.parse(f.date + 'T12:00:00')) + L('. בלי שבתות, חגים וערבי חג.', '. Shabbat, holidays and their eves are not counted.')),
      h('div', { class: 'grid' }, field(x, 'followUp', L('תאריך', 'Date'), { type: 'date', change: function () { x.followUpManual = true; dirty(); draw(); } }), field(x, 'followUpTime', L('שעה', 'Time'), { type: 'time', change: dirty })),
      off && h('p', { class: 'note warn' }, L('התאריך שנבחר אינו יום עסקים: ', 'The chosen date is not a business day: ') + L(off)),
      h('div', { class: 'row' }, btn(L('הוספה ליומן', 'Add to calendar'), function () { calendarOpen(visitEvent(v)); }, 'go', 'log'), x.followUpManual && x.followUp !== f.date && btn(L('חזרה לתאריך המחושב', 'Back to the calculated date'), function () { x.followUpManual = false; dirty(); draw(); }, 'link')));
  }; draw();
  return h('div', { class: 'card' }, box);
}
function visitEvent(v) {
  var names = [];
  v.plan.chemical.forEach(function (c) { c.options.forEach(function (o) { if (names.indexOf(o.name) < 0 && v.products.some(function (q) { return q.regNo === o.regNo; })) names.push(o.name); }); });
  return { client: v.clientName, phone: V.client.phone, email: V.client.email, address: v.property.address, date: v.execution.followUp, time: v.execution.followUpTime, operator: App.me.profile.name, operatorPhone: App.me.profile.phone, pests: v.plan.pests.map(function (p) { return p.name[0]; }), products: names, logNo: null };
}
/** Israel wall-clock time as UTC, whatever zone the device is in. */
function israelUtc(date, time) {
  var guess = Date.parse(date + 'T' + time + ':00Z'), shown = Date.parse(new Date(guess).toLocaleString('sv-SE', { timeZone: 'Asia/Jerusalem' }).replace(' ', 'T') + 'Z');
  return new Date(guess - (shown - guess));
}
function calendarOpen(e) {
  if (!e.date) { toast(L('יש לבחור תאריך לביקור החוזר', 'Choose a date for the return visit'), true); return; }
  var x = { date: e.date, time: e.time || '09:00', mins: 60 };
  var title = L('ביקור חוזר, הדברה: ', 'Pest control return visit: ') + e.client;
  var details = [L('לקוח: ', 'Client: ') + e.client, L('טלפון: ', 'Phone: ') + e.phone, e.email && L('דוא"ל: ', 'Email: ') + e.email, L('כתובת: ', 'Address: ') + e.address, e.pests.length && L('מזיקים: ', 'Pests: ') + e.pests.join(', '), e.products.length && L('תכשירים בביקור הקודם: ', 'Products last time: ') + e.products.join(', '), e.logNo && L('יומן ביצוע: ', 'Execution log: ') + e.logNo, L('מדביר: ', 'Controller: ') + e.operator + ' ' + (e.operatorPhone || ''), L('לבדוק: לכידות במלכודות, סימנים חדשים, השוואה לתמונות', 'Check: trap catches, fresh signs, compare with photos')].filter(Boolean).join('\n');
  modal(L('זימון ליומן', 'Calendar event'), function () {
    var s = function (d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); };
    var range = function () { if (!x.date || !x.time) { toast(L('יש לבחור תאריך ושעה', 'Choose a date and time'), true); return null; } var a = israelUtc(x.date, x.time); return [s(a), s(new Date(a.getTime() + (x.mins || 60) * 6e4))]; };
    return [h('h3', {}, title), h('p', { class: 'small', style: 'white-space:pre-line' }, details), h('div', { class: 'grid' }, field(x, 'date', L('תאריך', 'Date'), { type: 'date' }), field(x, 'time', L('שעה', 'Time'), { type: 'time' }), field(x, 'mins', L('משך בדקות', 'Minutes'), { type: 'number' })),
      h('div', { class: 'row' }, btn(L('Google Calendar', 'Google Calendar'), function () {
        var r = range(); if (!r) return;
        window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + r.join('/') + '&ctz=Asia/Jerusalem&location=' + encodeURIComponent(e.address) + '&details=' + encodeURIComponent(details), '_blank', 'noopener');
      }, 'go'), btn(L('קובץ לאייפון, Outlook ויומנים אחרים', 'File for iPhone, Outlook and others'), function () {
        var r = range(); if (!r) return;
        var q = function (t) { return t.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'); };
        // lines longer than 75 bytes are folded; 24 characters stay under that in Hebrew
        var fold = function (l) { return l.match(/[\s\S]{1,24}/gu).join('\r\n '); };
        var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//pest-control//HE', 'BEGIN:VEVENT', 'UID:' + uid() + '@pest-control', 'DTSTAMP:' + s(new Date()), 'DTSTART:' + r[0], 'DTEND:' + r[1], 'SUMMARY:' + q(title), 'LOCATION:' + q(e.address), 'DESCRIPTION:' + q(details), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(title), 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
        var url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })), a = h('a', { href: url, download: 'return-visit.ics' });
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      })), h('p', { class: 'small mute' }, L('האירוע נשמר ביומן שלך בלבד. הלקוח לא מקבל הזמנה.', 'The event is saved only in your own calendar. The client is not invited.'))];
  });
}

/* ---- charging: screens only ---- */
var nis = function (n) { return Number(n).toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₪'; };
function billingNote() { return h('p', { class: 'note warn' }, L('שלב הדגמה: לא מתבצע חיוב, לא מופקת חשבונית מס ולא נשלחת הודעה ללקוח.', 'Demonstration stage: nothing is charged, no tax invoice is issued and no message is sent to the client.')); }
function billingPage(root, id) {
  if (oldServer()) { put(root, empty(L('הגבייה תיפתח אחרי עדכון השרת.', 'Charging opens after the server is updated.'))); return; }
  put(root, loading());
  api('billing.list').then(function (list) {
    var m = list.filter(function (x) { return x.id === id; })[0];
    if (m) { paymentPage(root, m); return; }
    put(root, h('div', { class: 'col' }, h('div', { class: 'row between' }, h('h1', {}, L('גבייה', 'Charging')), btn(L('גבייה חדשה', 'New charge'), function () { return billingStart(); }, 'go', 'plus')), billingNote(),
      list.length ? h('div', { class: 'list' }, list.map(function (x) { return h('a', { href: '#/billing/' + x.id }, h('b', { class: 'num', style: 'min-width:34px' }, x.no), h('div', { class: 'grow' }, h('b', {}, x.client.name), h('div', { class: 'small mute' }, x.text + ' · ' + L(META.payMethods[x.method]).split(',')[0])), h('div', { class: 'col tight', style: 'align-items:flex-end' }, h('b', { class: 'num' }, nis(x.total)), h('span', { class: 'small mute num' }, when(x.at)))); })) : empty(L('עוד אין גביות.', 'No charges yet.'))));
  }).catch(function (e) { if (!e.handled) put(root, empty(errText(e))); });
}
function billingStart(clientId, visitId) {
  return homeData().then(function (d) {
    var x = { clientId: clientId || '', visitId: visitId || '', text: '', amount: null, method: '' }, clients = {}, info = h('div'), sum = h('p', { class: 'num' }), visits = h('div');
    d.clients.forEach(function (c) { var o = isRole('admin') && d.people && d.people[c.owner] ? ' · ' + d.people[c.owner].name : ''; clients[c.id] = [c.name + o, c.name + o]; });
    var drawVisits = function () { var o = {}; d.visits.forEach(function (v) { if (v.clientId === x.clientId) { var t = when(v.created) + (v.logNo ? L(', יומן ', ', log ') + v.logNo : ''); o[v.id] = [t, t]; } }); if (!o[x.visitId]) x.visitId = ''; put(visits, Object.keys(o).length ? field(x, 'visitId', L('ביקור', 'Visit'), { options: o }) : null); };
    var drawInfo = function () { put(info, x.method === 'card' && h('div', { class: 'note' }, h('b', {}, L('תשלום מאובטח בתקן PCI DSS', 'Secure payment, PCI DSS')), h('p', {}, L('בהפעלה המלאה ייפתח כאן דף התשלום של ספק הסליקה, והלקוח יזין בו את פרטי הכרטיס. המערכת לא מבקשת מספר כרטיס ולא שומרת אותו.', 'When live, the provider\'s payment page will open here and the client will type the card details there. This app never asks for or stores a card number.')))); };
    drawVisits();
    modal(L('גבייה חדשה', 'New charge'), function (close) {
      return [billingNote(), field(x, 'clientId', L('לקוח', 'Client'), { options: clients, req: true, change: drawVisits }), visits, field(x, 'text', L('תיאור', 'Description'), { placeholder: L('שירותי הדברה', 'Pest control service'), max: 200 }),
        field(x, 'amount', L('סכום לפני מע"מ, בשקלים', 'Amount before VAT, ILS'), { type: 'number', req: true, change: function () { sum.textContent = x.amount ? L('כולל 18% מע"מ: ', 'With 18% VAT: ') + nis(x.amount * 1.18) : ''; } }), sum, chips(x, 'method', L('אמצעי תשלום', 'Payment method'), Object.keys(META.payMethods).reduce(function (o, k) { o[k] = META.payMethods[k].map(function (t) { return t.split(',')[0]; }); return o; }, {}), { req: true, change: drawInfo }), info,
        btn(L('הדמיית גבייה והפקת חשבונית לדוגמה', 'Simulate the charge and a sample invoice'), function () { return api('billing.charge', x).then(function (m) { close(); go('#/billing/' + m.id); }); }, 'go')];
    });
  });
}
function paymentPage(root, m) {
  var f = h('iframe', { class: 'doc', sandbox: 'allow-same-origin allow-modals', title: L('חשבונית לדוגמה', 'Sample invoice') });
  var text = 'שלום ' + m.client.name + ', מצורפת חשבונית מס\' ' + m.no + ' על סך ' + nis(m.total) + ' עבור ' + m.text + '. תודה, ' + m.seller.name;
  var send = function (via, to, label) {
    return btn(label, function () { modal(label, function (close) { return [h('p', { class: 'note warn' }, L('הדמיה: ההודעה לא תישלח.', 'Simulation: the message will not be sent.')), h('p', {}, L('אל: ', 'To: '), h('span', { class: 'ltr' }, to || L('חסר בפרטי הלקוח', 'missing from the client details'))), h('p', { class: 'opt' }, text), to && btn(L('הדמיית שליחה', 'Simulate sending'), function () { return api('billing.send', { id: m.id, via: via }).then(function (r) { close(); toast(L('השליחה הודגמה. שום הודעה לא נשלחה', 'Sending was simulated. No message was sent')); paymentPage(root, r); }); }, 'go')]; }); });
  };
  put(root, h('div', { class: 'col' }, h('a', { href: '#/billing' }, L('לכל הגביות', 'All charges')), h('h1', {}, L('חשבונית לדוגמה מס\' ', 'Sample invoice no. ') + m.no), billingNote(),
    h('div', { class: 'row' }, send('email', m.client.email, L('שליחה בדוא"ל', 'Send by email')), send('whatsapp', m.client.phone, L('שליחה ב-WhatsApp', 'Send by WhatsApp')), btn(L('הדפסה', 'Print'), function () { f.contentWindow.focus(); f.contentWindow.print(); })),
    m.sent.email && h('p', { class: 'small mute' }, L('הדמיית דוא"ל: ', 'Email simulated: ') + when(m.sent.email, true)), m.sent.whatsapp && h('p', { class: 'small mute' }, L('הדמיית WhatsApp: ', 'WhatsApp simulated: ') + when(m.sent.whatsapp, true)), f));
  api('billing.invoice', { id: m.id }).then(function (r) { f.srcdoc = r.html; }).catch(function (e) { if (!e.handled) toast(errText(e), true); });
}

/* ---- administrator: demo data and user details ---- */
function adminDemo(el) {
  return api('admin.status').then(function draw(s) {
    var again = function (r) { App.home = null; V = null; toast(r.removed !== undefined ? L('נתוני הדמה נמחקו', 'The demo data was deleted') : L('נתוני הדמה נטענו', 'The demo data was loaded')); return adminDemo(el); };
    put(el, h('div', { class: 'card col' }, h('h2', {}, L('נתוני דמה', 'Demo data')), h('p', {}, L('2 מדבירים, סוקר, 5 רשומות לקוח וביקורים בכל שלב, כולל יומן אחד. לקוח אחד מופיע אצל שני מדבירים.', 'Two controllers, a surveyor, five client records and visits at every stage, one with a log. One client appears with both controllers.')), h('p', { class: 'small mute' }, L('המחיקה מסירה את רשומות הדמה וכל מה שנוסף להן: ביקורים, יומנים, תמונות וגביות. נתונים אמיתיים לא נמחקים.', 'Deleting removes the demo records and everything added to them: visits, logs, photos and charges. Real data is not deleted.')),
      h('div', { class: 'row' }, s.demo ? btn(L('מחיקת נתוני הדמה', 'Delete the demo data'), function () { confirmBox(L('למחוק את נתוני הדמה?', 'Delete the demo data?'), L('אי אפשר לשחזר, אבל אפשר לטעון אותם מחדש.', 'This cannot be undone, but they can be loaded again.'), L('מחיקה', 'Delete'), function () { return api('admin.demoClear').then(again); }); }, 'bad') : btn(L('טעינת נתוני דמה', 'Load demo data'), function () { return api('admin.demoLoad').then(again); }, 'go'))));
  });
}
function userEdit(u, after) {
  var x = Object.assign({}, u.profile), r = { role: u.role };
  modal(L('פרטים והרשאה', 'Details and role'), function (close) {
    return [h('p', { class: 'mute ltr', style: 'align-self:flex-start' }, u.email), chips(r, 'role', L('רמת הרשאה', 'Role'), META.roles), h('p', { class: 'small mute' }, L('Admin: רואה ומשנה הכל, ורק לו מסך ניהול. מדביר ברישיון: הכל חוץ ממסך הניהול. סוקר: תשאול ואבחון, בלי תיעוד הדברה ובלי יומן ביצוע.', 'Admin: sees and changes everything, and alone has the admin screen. Licensed controller: everything but the admin screen. Surveyor: questions and diagnosis, no treatment records and no execution log.')),
      profileFields(x, function () { return r.role; }), btn(L('שמירה', 'Save'), function () { return api('admin.userSave', { id: u.id, role: r.role, profile: x }).then(function (list) { close(); App.home = null; if (u.id === App.me.id) App.me.profile = x; toast(L('נשמר', 'Saved')); after(list); }); }, 'go')];
  });
}
