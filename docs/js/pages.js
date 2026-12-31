/* Home, clients, logs, registry, updates, account, sign-in. */
'use strict';
function withHome(root, draw) {
  if (App.home) { draw(App.home); return; }
  put(root, loading());
  api('home').then(function (d) { App.home = d; draw(d); }).catch(function (e) { if (!e.handled) put(root, empty(errText(e), btn(L('ניסיון חוזר', 'Retry'), function () { route(true); }))); });
}
var byNew = function (a, b) { return b.updated - a.updated; };
function visitRow(v) {
  return h('a', { href: '#/visit/' + v.id }, h('div', { class: 'grow' }, h('b', {}, v.clientName), h('div', { class: 'small mute' }, [v.city, v.pests.map(pestName).join(', ')].filter(Boolean).join(' · ')), isRole('admin') && App.home && ownerTag(App.home, v.ownerId)), h('div', { class: 'col tight', style: 'align-items:flex-end' }, v.status === 'closed' ? h('span', { class: 'tag ok' }, L('יומן ', 'Log ') + v.logNo) : h('span', { class: 'tag warn' }, stepName(steps()[Math.min(v.step, steps().length) - 1])), h('span', { class: 'small mute num' }, when(v.created))));
}
function logRow(g) {
  return h('a', { href: '#/log/' + g.id }, h('b', { class: 'num', style: 'min-width:34px' }, g.no), h('div', { class: 'grow' }, h('b', {}, g.client), h('div', { class: 'small mute' }, g.address), isRole('admin') && g.operator && h('span', { class: 'tag info' }, g.operator), h('div', { class: 'small mute' }, g.pests.concat(g.products).join(', '))), h('span', { class: 'small mute num' }, when(g.issued)));
}

function homePage(root) {
  withHome(root, function (d) {
    var open = d.visits.filter(function (v) { return v.status !== 'closed'; }).sort(byNew), logs = d.logs.slice().sort(function (a, b) { return b.issued - a.issued; });
    var name = (App.me.profile.name || '').split(' ')[0];
    put(root, h('div', { class: 'col', style: 'gap:22px' },
      h('div', { class: 'hero' }, h('h1', {}, name ? L('שלום ', 'Hello ') + App.me.profile.name : L('שלום', 'Hello')), h('p', {}, L('מצלמים, מאשרים את הממצאים ומקבלים תוכנית טיפול לפי הדברה משולבת.', 'Take photos, confirm the findings and get an IPM treatment plan.')), btn(L('ביקור חדש', 'New visit'), visitStart, '', 'plus')),
      App.me.role === 'admin' && !d.registry.full && h('div', { class: 'note warn row' }, h('span', { class: 'grow' }, L('מאגר התכשירים המלא עוד לא נטען.', 'The full product registry has not been loaded.')), h('a', { class: 'btn sm', href: '#/admin/monitor' }, L('לעדכון המאגר', 'Update the registry'))),
      h('section', { class: 'col' }, h('h2', {}, L('ביקורים פתוחים', 'Open visits')), open.length ? h('div', { class: 'list' }, open.slice(0, 6).map(visitRow)) : empty(L('אין ביקורים פתוחים.', 'No open visits.'))),
      (d.handed || []).length ? h('section', { class: 'col' }, h('h2', {}, L('ביקורים שהעברת', 'Visits you handed over')), h('div', { class: 'list' }, d.handed.slice(0, 10).map(function (v) { return h('div', {}, h('div', { class: 'grow' }, h('b', {}, v.clientName), h('div', { class: 'small mute' }, v.city)), ownerTag(d, v.ownerId), v.status === 'closed' && h('span', { class: 'tag ok' }, L('הסתיים', 'Done'))); }))) : null,
      logs.length ? h('section', { class: 'col' }, h('div', { class: 'row between' }, h('h2', {}, L('יומנים אחרונים', 'Recent logs')), h('a', { href: '#/logs' }, L('לכל היומנים', 'All logs'))), h('div', { class: 'list' }, logs.slice(0, 4).map(logRow))) : null));
  });
}
function visitStart(clientId) {
  var start = function (id) { return api('visits.new', { clientId: id }).then(function (v) { App.home = null; go('#/visit/' + v.id + '/1'); }); };
  if (typeof clientId === 'string') return start(clientId);
  modal(L('ביקור חדש', 'New visit'), function (close) {
    var s = { q: '' }, box = h('div', { class: 'list' }), clients = (App.home || { clients: [] }).clients;
    var draw = function () { var f = clients.filter(function (c) { return (c.name + c.phone + c.address + c.city).indexOf(s.q) >= 0; }).slice(0, 8); box.hidden = !f.length; put(box, f.map(function (c) { return h('div', {}, h('div', { class: 'grow' }, h('b', {}, c.name), h('div', { class: 'small mute' }, c.address + (c.city ? ', ' + c.city : '')), isRole('admin') && ownerTag(App.home, c.owner)), btn(L('בחירה', 'Select'), function () { return start(c.id).then(close); }, 'sm')); })); }; draw();
    return [btn(L('לקוח חדש', 'New client'), function () { close(); clientEdit(null, start); }, 'go', 'plus'), clients.length ? [field(s, 'q', L('או חיפוש לקוח קיים', 'Or find an existing client'), { change: draw }), box] : null];
  });
}
function clientEdit(c, after) {
  var x = Object.assign({}, c || {});
  modal(c ? L('פרטי לקוח', 'Client details') : L('לקוח חדש', 'New client'), function (close) {
    return [h('div', { class: 'grid' }, field(x, 'name', L('שם מלא או שם העסק', 'Full name or business'), { req: true }), field(x, 'phone', L('טלפון', 'Phone'), { req: true, type: 'tel', dir: 'ltr' }), field(x, 'address', L('רחוב ומספר', 'Street and number'), { req: true }), field(x, 'city', L('יישוב', 'City')), field(x, 'idNumber', L('ת"ז או ח"פ', 'ID or company number'), { mode: 'numeric' }), field(x, 'email', L('דוא"ל, לשליחת היומן', 'Email, for sending the log'), { type: 'email', dir: 'ltr' }), field(x, 'role', L('תפקיד המזמין', 'Client\'s role'), { placeholder: L('בעל הדירה, ועד בית, מנהל', 'Owner, house committee, manager') })), field(x, 'notes', L('הערות', 'Notes'), { area: true }),
      btn(after ? L('שמירה והתחלת ביקור', 'Save and start visit') : L('שמירה', 'Save'), function () { return api('clients.save', { client: x }).then(function (r) { App.home = null; if (after) return after(r.id).then(close); close(); route(true); }); }, 'go')];
  });
}
function searchList(root, title, items, text, row, none, action) {
  var s = { q: '' }, box = h('div', { class: 'col' }), draw = function () { var q = s.q.trim(), f = items.filter(function (i) { return text(i).indexOf(q) >= 0; }); put(box, f.length ? h('div', { class: 'list' }, f.map(row)) : empty(q ? L('אין תוצאות.', 'No results.') : none)); }; draw();
  put(root, h('div', { class: 'col' }, h('div', { class: 'row between' }, h('h1', {}, title), action), items.length > 5 ? field(s, 'q', L('חיפוש', 'Search'), { change: draw }) : null, box));
}
function clientsPage(root) {
  withHome(root, function (d) {
    searchList(root, L('לקוחות', 'Clients'), d.clients.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }), function (c) { return [c.name, c.phone, c.address, c.city, ((d.people || {})[c.owner] || {}).name].join(' '); }, function (c) { return h('a', { href: '#/client/' + c.id }, h('div', { class: 'grow' }, h('b', {}, c.name), h('div', { class: 'small mute' }, c.address + (c.city ? ', ' + c.city : '')), ownerTag(d, c.owner)), h('span', { class: 'small mute ltr' }, c.phone)); }, L('עוד אין לקוחות.', 'No clients yet.'), btn(L('לקוח חדש', 'New client'), function () { clientEdit(null); }, 'go', 'plus'));
  });
}
function clientPage(root, id) {
  withHome(root, function (d) {
    var c = d.clients.filter(function (x) { return x.id === id; })[0], vs = d.visits.filter(function (v) { return v.clientId === id; }).sort(byNew);
    if (!c) { put(root, empty(L('הלקוח לא נמצא.', 'Client not found.'))); return; }
    var same = d.clients.filter(function (x) { return (x.group || x.id) === (c.group || c.id); });
    put(root, h('div', { class: 'col' }, h('h1', {}, c.name), d.people && h('div', { class: 'row' }, h('span', { class: 'small mute' }, L('שייך למדביר: ', 'Belongs to: ')), ownerTag(d, c.owner), same.length > 1 && h('span', { class: 'small mute' }, L('עבד גם עם: ', 'Also worked with: ')), same.filter(function (x) { return x !== c; }).map(function (x) { return h('a', { href: '#/client/' + x.id }, ((d.people || {})[x.owner] || {}).name || ''); })), h('div', { class: 'card col tight' }, h('a', { href: 'tel:' + c.phone, class: 'ltr', style: 'align-self:flex-start' }, c.phone), h('p', {}, c.address + (c.city ? ', ' + c.city : '')), c.email && h('p', { class: 'ltr', style: 'align-self:flex-start' }, c.email), c.idNumber && h('p', {}, L('ת"ז או ח"פ: ', 'ID: ') + c.idNumber), c.notes && h('p', { class: 'mute' }, c.notes)), h('div', { class: 'row' }, btn(L('ביקור חדש', 'New visit'), function () { return visitStart(c.id); }, 'go', 'plus'), btn(L('עריכה', 'Edit'), function () { clientEdit(c); }), !oldServer() && !isRole('surveyor') && btn(L('גבייה', 'Charge'), function () { return billingStart(c.id); }), isRole('admin') && !oldServer() && btn(L('שיוך למדביר נוסף', 'Add another controller'), function () { return personPick(L('שיוך למדביר נוסף', 'Add another controller'), L('הלקוח יופיע ברשימה פעם אחת אצל כל מדביר.', 'The client will be listed once under each controller.'), c.id, same.map(function (x) { return x.owner; }), function (id) { return api('clients.assign', { id: c.id, userId: id }).then(function () { App.home = null; toast(L('הלקוח שויך', 'The client was assigned')); route(true); }); }); })), h('h2', {}, L('ביקורים', 'Visits')), vs.length ? h('div', { class: 'list' }, vs.map(visitRow)) : empty(L('עוד אין ביקורים.', 'No visits yet.'))));
  });
}
function visitsPage(root) { withHome(root, function (d) { searchList(root, L('ביקורים', 'Visits'), d.visits.slice().sort(byNew), function (v) { return [v.clientName, v.address, v.city, v.pests.map(pestName).join(' ')].join(' '); }, visitRow, L('עוד אין ביקורים.', 'No visits yet.'), btn(L('ביקור חדש', 'New visit'), function () { visitStart(); }, 'go', 'plus')); }); }
function logsPage(root) { withHome(root, function (d) { searchList(root, L('יומני ביצוע', 'Execution logs'), d.logs.slice().sort(function (a, b) { return b.issued - a.issued; }), function (g) { return [g.no, g.client, g.address, g.pests.join(' '), g.products.join(' '), when(g.issued)].join(' '); }, logRow, L('יומן נוצר בסוף ביקור.', 'A log is created at the end of a visit.')); }); }
function logPage(root, id) {
  put(root, loading());
  api('logs.html', { id: id }).then(function show(d) {
    // the document is rendered without scripts; same-origin is needed only to print it
    var f = h('iframe', { class: 'doc', sandbox: 'allow-same-origin allow-modals', title: L('יומן ביצוע', 'Execution log') }); f.srcdoc = d.html;
    put(root, h('div', { class: 'col' }, h('h1', {}, L('יומן ביצוע מס\' ', 'Execution log no. ') + d.no), h('div', { class: 'row' }, btn(L('הדפסה או שמירה כ-PDF', 'Print or save as PDF'), function () { f.contentWindow.focus(); f.contentWindow.print(); }, 'go'),
      d.email && btn(L('שליחה ללקוח בדוא"ל', 'Email to client'), function () { confirmBox(L('לשלוח ללקוח?', 'Send to client?'), L('היומן יישלח אל ', 'The log will be sent to ') + d.email, L('שליחה', 'Send'), function () { return api('logs.email', { id: id }).then(function () { toast(DEMO ? L('בדמו לא נשלח דוא"ל', 'The demo does not send email') : L('היומן נשלח', 'The log was sent')); }); }); }),
      d.event && d.event.date && btn(L('הביקור החוזר ליומן', 'Return visit to calendar'), function () { calendarOpen(d.event); }), d.summary && btn(L('גבייה', 'Charge'), function () { return billingStart(d.summary.clientId, d.summary.visitId); }),
      btn(L('הוספת תיקון', 'Add a correction'), function () { var x = { t: '' }; modal(L('תיקון ליומן', 'Correction'), function (close) { return [h('p', { class: 'mute' }, L('היומן המקורי לא משתנה. התיקון נוסף בסופו עם תאריך.', 'The original stays as it is. The correction is added at the end with a date.')), field(x, 't', L('התיקון', 'Correction'), { area: true, max: 600 }), btn(L('הוספה', 'Add'), function () { return api('logs.note', { id: id, text: x.t }).then(function (r) { close(); show(r); }); }, 'go')]; }); })), f));
  }).catch(function (e) { if (!e.handled) put(root, empty(errText(e))); });
}

/* ---- registry ---- */
function registryPage(root) {
  put(root, loading());
  Promise.all([api('registry.list'), labelThumbs()]).then(function (r) {
    var d = r[0];
    var s = { q: '', pest: '', only: true }, box = h('div', { class: 'col' }), pests = {}; d.purposes.forEach(function (p) { pests[p] = [p, p]; });
    var draw = function () {
      var q = s.q.trim().toLowerCase(), f = d.products.filter(function (p) { return (!q || (p.name + p.ingredients + p.regNo + p.holder).toLowerCase().indexOf(q) >= 0) && (!s.pest || p.purposes.indexOf(s.pest) >= 0) && (!s.only || (p.pro && !p.expired)); });
      put(box, h('p', { class: 'small mute' }, f.length + L(' תכשירים מתוך ', ' products of ') + d.products.length), f.length ? h('div', { class: 'list' }, f.map(function (p) { return h('div', {}, labelThumb(p), h('a', { class: 'grow lrow', href: '#/registry', onclick: function (e) { e.preventDefault(); productOpen(p); } }, h('div', { class: 'grow' }, h('b', {}, p.name), h('div', { class: 'small mute' }, h('span', { class: 'ltr' }, p.ingredients)), h('div', { class: 'small' }, p.purposes.join(', '))), h('div', { class: 'col tight', style: 'align-items:flex-end' }, p.isNew && h('span', { class: 'tag info' }, L('חדש', 'New')), p.expired ? h('span', { class: 'tag bad' }, L('פג תוקף', 'Expired')) : !p.pro ? h('span', { class: 'tag' }, L('לציבור בלבד', 'Public only')) : null, p.restrictions.some(function (r) { return r.effect === 'ban'; }) && h('span', { class: 'tag bad' }, L('מוגבל', 'Restricted')), p.label && h('span', { class: 'tag ok' }, L('יש מינון', 'Dose available'))))); })) : empty(L('אין תוצאות.', 'No results.')));
    }; draw();
    put(root, h('div', { class: 'col' }, h('h1', {}, L('מאגר התכשירים', 'Product registry')), h('p', { class: 'mute' }, d.info.full ? L('המאגר הרשמי של המשרד להגנת הסביבה, data.gov.il. עודכן ב-', 'Official registry of the Ministry of Environmental Protection, data.gov.il. Updated ') + when(d.info.at, true) : L('מוצגת דוגמה של ' + d.products.length + ' תכשירים. המאגר המלא עוד לא נטען.', 'Showing a sample of ' + d.products.length + ' products. The full registry has not been loaded.')), d.info.full && d.info.stale && h('p', { class: 'note warn' }, L('המאגר לא עודכן יותר משבוע.', 'The registry has not been updated for over a week.')),
      h('div', { class: 'grid' }, field(s, 'q', L('חיפוש לפי שם, חומר פעיל או מספר', 'Search name, active or number'), { change: draw }), field(s, 'pest', L('מזיק', 'Pest'), { options: pests, change: draw })), check(s, 'only', L('רק תכשירים בתוקף שמותרים למדבירים', 'Only valid products authorised for professionals'), draw), box));
  }).catch(function (e) { if (!e.handled) put(root, empty(errText(e))); });
}
function productOpen(p) {
  var kv = function (k, v) { return v ? h('p', {}, h('span', { class: 'mute' }, k + ': '), v) : null; };
  modal(p.name, function () {
    return [h('div', { class: 'col tight' }, kv(L('מספר רישום', 'Registration'), p.regNo), kv(L('חומר פעיל', 'Active'), h('span', { class: 'ltr' }, p.ingredients)), kv(L('צורה', 'Form'), p.formulation), kv(L('מזיקי יעד', 'Target pests'), p.purposes.join(', ')), kv(L('קהל מורשה', 'Authorised users'), p.authorized), kv(L('בתוקף עד', 'Valid until'), p.expires), kv(L('בעל הרישום', 'Holder'), p.holder)),
      p.restrictions.map(function (r) { return h('p', { class: 'note ' + (r.effect === 'ban' ? 'bad' : 'warn') }, L(r.title), r.sites.length ? ' (' + r.sites.map(function (s) { return L(META.sites[s]); }).join(', ') + ')' : '', r.url && [' ', h('a', { href: r.url, target: '_blank', rel: 'noopener' }, L('למקור', 'Source'))]); }),
      p.label ? [h('h3', {}, L('מינון מהתווית', 'Label doses')), p.label.uses.map(function (u) { return h('div', { class: 'note ok' }, h('b', {}, u.purposes.join(', ')), h('div', {}, u.dose), h('div', { class: 'small' }, [u.site, u.method, u.notes].filter(Boolean).join(' · '))); }), kv(L('כניסה חוזרת', 'Re-entry'), p.label.reentry), kv(L('עזרה ראשונה', 'First aid'), p.label.firstAid)] : h('p', { class: 'note' }, p.labelStatus === 'review' ? L('המינון ממתין לבדיקה. עד אז יש לקרוא את התווית.', 'The dose awaits review. Until then, read the label.') : L('המינון עוד לא הוזן. יש לקרוא את התווית.', 'The dose has not been entered. Read the label.')),
      h('div', { class: 'row' }, btn(L('תמונת התווית', 'Label picture'), function () { return labelOpen(p); }, '', 'image'), p.labelUrl && h('a', { class: 'btn', href: p.labelUrl, target: '_blank', rel: 'noopener' }, L('פתיחת קובץ התווית', 'Open the label file')))];
  });
}

/* ---- updates ---- */
var UPDATE_TYPES = { product_new: ['ok', 'תכשיר חדש', 'New product'], product_removed: ['bad', 'הוסר', 'Removed'], audience: ['warn', 'קהל מורשה', 'Users'], purpose: ['warn', 'מזיקי יעד', 'Target pests'], expiry: ['', 'תוקף', 'Expiry'], ingredients: ['warn', 'הרכב', 'Composition'], label: ['warn', 'תווית', 'Label'], ministry: ['info', 'המשרד', 'Ministry'], restriction: ['bad', 'הגבלה', 'Restriction'] };
function updateItem(u, extra) { var t = UPDATE_TYPES[u.type] || ['', '', '']; return h('div', { style: 'align-items:flex-start' }, h('div', { class: 'grow col tight' }, h('div', { class: 'row' }, h('span', { class: 'tag ' + t[0] }, L(t[1], t[2])), h('span', { class: 'small mute num' }, u.published || when(u.at))), h('b', {}, L(u.title)), u.detail && h('p', {}, u.detail), u.url && h('a', { href: u.url, target: '_blank', rel: 'noopener' }, L('למקור', 'Source')), extra)); }
function sourceRows(list, extra) { return h('div', { class: 'list' }, list.map(function (s) { return h('div', {}, h('div', { class: 'grow col tight' }, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, L(s.name)), h('p', { class: 'small mute' }, s.note ? L(s.note) + ', ' + when(s.at, true) : s.auto ? L('עוד לא נבדק', 'Not checked yet') : L('עוד לא נבדק. נדרשת בדיקה ידנית', 'Not checked yet. Needs a manual check'))), h('span', { class: 'tag ' + (s.ok ? 'ok' : 'warn') }, s.ok ? L('תקין', 'OK') : L('דורש בדיקה', 'Needs a check')), extra && extra(s)); })); }
function updatesPage(root) {
  put(root, loading());
  api('updates.list').then(function (d) { put(root, h('div', { class: 'col' }, h('h1', {}, L('עדכונים', 'Updates')), h('p', { class: 'mute' }, L('שינויים במאגר, בתוויות ובהנחיות המשרד', 'Changes in the registry, labels and Ministry guidelines')), d.updates.length ? h('div', { class: 'list' }, d.updates.map(function (u) { return updateItem(u); })) : empty(L('אין עדכונים מאז שהמעקב התחיל.', 'No updates since tracking began.')), h('h2', {}, L('מה נבדק ומתי', 'What is checked and when')), sourceRows(d.sources))); }).catch(function (e) { if (!e.handled) put(root, empty(errText(e))); });
}

/* ---- account and sign-in ---- */
function profileFields(x, role) {
  var box = h('div', { class: 'grid' }), wrap = h('div', { class: 'col' }, box), last = null;
  var draw = function () { last = role(); var sv = last === 'surveyor', need = last === 'operator'; put(box, field(x, 'name', L('שם מלא, כמו ברישיון', 'Full name, as on the licence'), { req: true, auto: 'name' }), field(x, 'phone', L('טלפון נייד', 'Mobile phone'), { req: true, type: 'tel', dir: 'ltr', auto: 'tel' }), field(x, 'address', L('כתובת', 'Address'), { req: true, auto: 'street-address' }), field(x, 'business', L('שם העסק', 'Business name')), !sv && [field(x, 'licenseNo', L('מספר רישיון', 'Licence number'), { req: need, mode: 'numeric' }), field(x, 'licenseType', L('סוג רישיון', 'Licence type'), { req: need, options: META.licenses }), field(x, 'licenseExpires', L('בתוקף עד', 'Valid until'), { req: need, type: 'date' })]); };
  draw();
  wrap.addEventListener('rolechange', draw);
  return wrap;
}
function profileForm(x, label, done, choose) {
  var me = App.me, r = { role: me.role === 'surveyor' ? 'surveyor' : me.role }, fields = profileFields(x, function () { return r.role; });
  return h('div', { class: 'col' }, choose && !oldServer() && me.role !== 'admin' && [chips(r, 'role', L('ההרשאה המבוקשת', 'Role requested'), { operator: META.roles.operator, surveyor: META.roles.surveyor }, { change: function () { if (!r.role) r.role = 'operator'; x.role = r.role; fields.dispatchEvent(new Event('rolechange')); } }), h('p', { class: 'small mute' }, L('סוקר מתשאל ומאבחן, בלי לתעד הדברה ובלי יומן ביצוע, ולכן לא נדרש רישיון. אם לא נבחר דבר, הבקשה היא למדביר ברישיון.', 'A surveyor questions and diagnoses, with no treatment records and no execution log, so no licence is needed. If nothing is chosen, the request is for a licensed controller.'))], fields, btn(label, function () { return api('profile.save', { profile: x }).then(function (u) { App.me = u; done(); }); }, 'go'));
}
function accountPage(root) {
  var me = App.me, s = me.subscription;
  put(root, h('div', { class: 'col' }, h('h1', {}, L('החשבון שלי', 'My account')), h('div', { class: 'row' }, h('span', { class: 'mute ltr' }, me.email), META.roles[me.role] && h('span', { class: 'tag info' }, L(META.roles[me.role]))),
    h('div', { class: 'card col' }, h('h2', {}, L('פרטים שמופיעים ביומן', 'Details shown in the log')), me.role !== 'admin' && h('p', { class: 'small mute' }, L('שינוי בשם או ברישיון מחזיר את החשבון לאישור.', 'Changing the name or licence sends the account back for approval.')), profileForm(Object.assign({}, me.profile), L('שמירה', 'Save'), function () { toast(L('נשמר', 'Saved')); if (App.me.access !== 'ok') boot(); })),
    h('div', { class: 'card col tight' }, h('h2', {}, L('מנוי', 'Subscription')), h('p', {}, L(META.plans[s.plan].name) + (s.until ? L(', בתוקף עד ', ', valid until ') + when(s.until) : '')), h('p', { class: 'small mute' }, L('תשלום באתר יתווסף בהמשך. כרגע השימוש ללא תשלום.', 'Online payment will be added later. Use is currently free.'))),
    h('div', { class: 'row' }, btn(LANG === 'he' ? 'English' : 'עברית', switchLang), h('a', { class: 'btn', href: '#/updates' }, L('עדכונים', 'Updates')), !DEMO && btn(L('יציאה', 'Sign out'), logout, 'bad'))));
}
function switchLang() { store.set('lang', LANG === 'he' ? 'en' : 'he'); location.reload(); }
function logout() { return api('auth.logout').catch(function () {}).then(function () { token = null; store.del('token'); App.me = App.home = V = null; go('#/login'); boot(); }); }
function authShell(root) { var a = [h('img', { src: 'icon.svg', alt: '' })]; for (var i = 1; i < arguments.length; i++) a.push(arguments[i]); a.push(h('div', {}, btn(LANG === 'he' ? 'English' : 'עברית', switchLang, 'link'))); put(root, pilotStrip(), h('main', { class: 'auth' }, a)); }
function loginPage(root) {
  var x = { email: '', code: '' };
  var ask = function () {
    authShell(root, h('div', { class: 'col tight' }, h('h1', {}, L('מערכת המדבירים', 'Pest Control System')), h('p', { class: 'mute' }, L('למדבירים בעלי רישיון של המשרד להגנת הסביבה', 'For controllers licensed by the Ministry of Environmental Protection'))), h('form', { class: 'col', onsubmit: function (e) { e.preventDefault(); } }, field(x, 'email', L('דוא"ל', 'Email'), { type: 'email', dir: 'ltr', auto: 'email' }), btn(L('שליחת קוד כניסה', 'Send a sign-in code'), function () { return api('auth.request', { email: x.email }).then(code); }, 'go')), h('p', { class: 'small mute' }, L('כניסה ראשונה? אותו תהליך, ואחריו פרטי הרישיון.', 'First time? Same step, then your licence details.')));
  };
  var code = function () {
    authShell(root, h('div', { class: 'col tight' }, h('h1', {}, L('הקוד נשלח', 'Code sent')), h('p', { class: 'mute' }, L('שלחנו קוד בן 6 ספרות אל ', 'We sent a 6-digit code to '), h('span', { class: 'ltr' }, x.email))), h('form', { class: 'col', onsubmit: function (e) { e.preventDefault(); } }, field(x, 'code', L('קוד', 'Code'), { mode: 'numeric', auto: 'one-time-code', dir: 'ltr', max: 6 }), btn(L('כניסה', 'Sign in'), function () { return api('auth.verify', { email: x.email, code: x.code }).then(function (r) { token = r.token; store.set('token', token); location.hash = '#/'; boot(); }); }, 'go')), btn(L('כתובת אחרת או קוד חדש', 'Another address or a new code'), ask, 'link'));
  };
  ask();
}
/** Signed in, but not (or no longer) allowed to work. */
function gatePage(root, access) {
  var me = App.me, out = btn(L('יציאה', 'Sign out'), logout, 'link');
  if (access === 'new' || access === 'license_expired' || access === 'rejected') {
    authShell(root, h('h1', {}, access === 'new' ? L('פרטי הרישיון שלך', 'Your licence details') : access === 'rejected' ? L('הבקשה לא אושרה', 'The request was not approved') : L('תוקף הרישיון פג', 'Your licence has expired')), h('p', { class: 'mute' }, access === 'new' ? L('הפרטים נבדקים מול מאגר המדבירים של המשרד, ואז מנהל המערכת מאשר את החשבון.', 'The details are checked against the Ministry\'s list, then an administrator approves the account.') : L('אפשר לעדכן את הפרטים ולשלוח שוב לאישור.', 'Update the details and send again for approval.')), profileForm(Object.assign({ role: me.role }, me.profile), L('שליחה לאישור', 'Send for approval'), boot, true), out);
    return;
  }
  var t = { pending: ['החשבון ממתין לאישור', 'Waiting for approval', 'נשלח אליך דוא"ל כשהחשבון יאושר. אם פג תוקף הרישיון, אפשר לעדכן את הפרטים.', 'We will email you when the account is approved. If your licence lapsed, you can update the details.'], blocked: ['החשבון חסום', 'Account blocked', 'לפרטים יש לפנות למנהל המערכת.', 'Contact the administrator for details.'], payment: ['המנוי הסתיים', 'Subscription ended', 'לחידוש יש לפנות למנהל המערכת.', 'Contact the administrator to renew.'] }[access] || ['אין גישה', 'No access', '', ''];
  authShell(root, h('h1', {}, L(t[0], t[1])), h('p', {}, L(t[2], t[3])), access === 'pending' ? h('div', { class: 'row' }, btn(L('בדיקה חוזרת', 'Check again'), function () { return boot(); }, 'go'), btn(L('עדכון פרטים', 'Update details'), function () { gatePage(root, 'rejected'); })) : null, out);
}
