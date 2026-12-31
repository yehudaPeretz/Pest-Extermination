/* Execution log, per the registrar's directive in force since 1 September 2026. Issued once, then read-only. */
var SEVERITY = { low: 'נמוכה', medium: 'בינונית', high: 'גבוהה' };

/** What is still missing before the log may be issued: [{step, text}]. */
function logMissing_(v, u, client) {
  var out = [], pr = v.property || {}, ex = v.execution || {}, plan = v.plan, prof = u.profile || {};
  var need = function (ok, step, he, en) { if (!ok) out.push({ step: step, text: [he, en] }); };
  need(prof.name && prof.phone && prof.address && prof.licenseNo && prof.licenseType, 0, 'פרטי המדביר בחשבון: שם, רישיון, טלפון וכתובת', 'Your account details: name, licence, phone and address');
  need(client.name && client.phone, 1, 'שם וטלפון של המזמין', 'Client name and phone');
  need(pr.address && pr.siteType, 1, 'כתובת וסוג מקום', 'Address and type of site');
  if (pr.siteType === 'open_area') need(pr.authority && pr.coords, 1, 'בשטח פתוח: רשות מקומית ונקודת ציון', 'Open area: local authority and coordinates');
  need((v.questionnaire || {}).severity, 2, 'רמת הנגיעות', 'Infestation level');
  need((v.findings || []).some(function (f) { return f.status === 'confirmed'; }), 4, 'ממצא מאושר אחד לפחות', 'At least one confirmed finding');
  need(plan, 6, 'תוכנית טיפול', 'Treatment plan');
  if (plan) {
    var open = plan.prevention.concat(plan.treatment).filter(function (a) { return !v.progress[a.id]; }).length;
    need(!open, 6, 'סימון של ' + open + ' פעולות מניעה וטיפול: בוצע, הונחה הלקוח או לא רלוונטי', open + ' prevention and treatment actions to mark: done, client instructed or not relevant');
    if (plan.license.covers !== true) need(ex.licenseNote, 7, 'הרישיון שלך לא תואם בוודאות לעבודה הזאת: יש לפרט באיזו סמכות היא בוצעה', 'Your licence does not clearly cover this job: state the authority under which it was done');
  }
  (v.products || []).forEach(function (p) {
    need(p.batch && p.concentration && p.dose && p.method && p.reason && p.amount, 7, 'פרטי תכשיר ' + p.regNo + ': אצווה, ריכוז, מינון, כמות, שיטת יישום ונימוק', 'Details of product ' + p.regNo + ': batch, concentration, dose, amount, method and reason');
  });
  need(ex.start && ex.end && ex.end >= ex.start, 7, 'שעת התחלה וסיום', 'Start and end time');
  need(ex.warnBefore, 7, 'האזהרות שנמסרו מראש', 'Warnings given in advance');
  need(ex.warnAfter, 7, 'אזהרות במהלך הטיפול ואחריו', 'Warnings during and after treatment');
  need(ex.summary, 7, 'תיאור הטיפול שבוצע', 'Description of the treatment');
  need(ex.recipientName, 7, 'שם מקבל היומן', 'Name of the person receiving the log');
  return out;
}
function png_(s) {
  var m = String(s || '').match(/^data:image\/png;base64,([A-Za-z0-9+\/=]{100,300000})$/);
  return m && m[1].indexOf('iVBOR') === 0 ? m[1] : null;
}
function logIssue_(actor, p) {
  var sig = p.signatures || {}, op = png_(sig.operator), rec = png_(sig.recipient), asst = png_(sig.assistant);
  var v0 = dbOwn('Visits', p.id, actor), c = dbOwn('Clients', v0.clientId, actor), u = visitOwner_(v0, actor);
  if (u.role === 'surveyor') fail_('role', 'יש להעביר את הביקור למדביר ברישיון לפני הפקת יומן', 'Hand the visit to a licensed controller before issuing a log');
  if (v0.status === 'closed') fail_('closed', 'לביקור הזה כבר הופק יומן', 'A log was already issued for this visit');
  var missing = logMissing_(v0, u, c);
  if (!op) missing.push({ step: 7, text: ['חתימת המדביר', 'Controller\'s signature'] });
  if (!rec) missing.push({ step: 7, text: ['חתימת מקבל היומן', 'Recipient\'s signature'] });
  if ((v0.execution || {}).assistant && !asst) missing.push({ step: 7, text: ['חתימת המדביר המסייע', 'Assistant\'s signature'] });
  if (missing.length) fail_('incomplete', 'חסרים פרטי חובה ביומן', 'Mandatory log details are missing', { missing: missing });

  var products = v0.products.map(function (x) {
    var pr = dbGet('Products', 'p_' + x.regNo), exp = pr && dayEnd_(pr.expires);
    var gone = !pr || !exp || exp < Date.now();
    var banned = pr && restrictionsFor_(pr, v0.property.siteType, restrictions_()).filter(function (r) { return r.effect === 'ban'; })[0];
    if (gone || banned || pr.authorized.indexOf('מדבירים') < 0) fail_('product', 'תכשיר ' + x.regNo + ' אינו מותר לשימוש לפי המאגר: ' + (banned ? banned.title[0] : 'לא רשום, פג תוקף או לא מיועד למדבירים'), 'Product ' + x.regNo + ' is not permitted by the registry: ' + (banned ? banned.title[1] : 'not registered, expired or not for professionals'));
    return { regNo: x.regNo, name: pr.name, ingredients: pr.ingredients, formulation: pr.formulation, pest: PESTS[x.pestId] ? PESTS[x.pestId].name[0] : '', reason: x.reason, batch: x.batch, concentration: x.concentration, solution: x.solution, dose: x.dose, amount: x.amount, method: x.method, areas: areaNames_(v0, x.areas) };
  });
  var files = { operator: fileSave_('sig_op.png', 'image/png', op), recipient: fileSave_('sig_rec.png', 'image/png', rec), assistant: asst ? fileSave_('sig_as.png', 'image/png', asst) : null };
  return withLock_(function () {
    var v = dbOwn('Visits', p.id, actor);
    if (v.status === 'closed' || v.rev !== v0.rev) fail_('conflict', 'הביקור השתנה בינתיים. יש לטעון אותו מחדש', 'The visit changed meanwhile. Reload it');
    return logWrite_(v, u, c, products, files);
  });
}
/** Call inside withLock_, after every check. Also used for demo data. */
function logWrite_(v, u, c, products, files) {
    var owner = dbGet('Users', u.id), counter = isDemo_(v.id) ? 'lastDemoLogNo' : 'lastLogNo', no = (owner[counter] || 0) + 1, ex = v.execution, plan = v.plan;
    var actions = function (list) { return list.map(function (a) { var s = v.progress[a.id]; return { text: a.text[0], state: { done: 'בוצע', client: 'הונחה הלקוח', na: 'לא רלוונטי' }[s.s], note: s.note }; }); };
    var log = {
      id: newId_(isDemo_(v.id) ? 'demo_g' : 'g'), no: no, visitId: v.id, clientId: c.id, issued: Date.now(),
      operator: { name: u.profile.name, business: u.profile.business, licenseNo: u.profile.licenseNo, licenseType: LICENSES[u.profile.licenseType][0], phone: u.profile.phone, email: u.email, address: u.profile.address, runBy: ex.operator },
      assistant: ex.assistant ? { name: ex.assistant, licenseNo: ex.assistantLicense } : null,
      client: { name: c.name, idNumber: c.idNumber, phone: c.phone, role: c.role, email: c.email },
      place: { address: v.property.address, type: SITES[v.property.siteType][0], totalSqm: v.property.totalSqm, inspectedSqm: v.property.inspectedSqm, authority: v.property.authority, coords: v.property.coords, notes: v.property.notes },
      start: ex.start, end: ex.end, severity: SEVERITY[v.questionnaire.severity],
      findings: v.findings.filter(function (f) { return f.status === 'confirmed'; }).map(function (f) { return { area: areaNames_(v, [f.areaId]), type: FINDING_TYPES[f.type][0], pest: PESTS[f.pestId] ? PESTS[f.pestId].name[0] : 'לא זוהה', how: f.source === 'ai' ? 'ניתוח תמונה ואישור המדביר' : 'בדיקה של המדביר', evidence: str_([f.evidence, f.note].filter(Boolean).join('. '), 250) }; }),
      prevention: actions(plan.prevention), treatment: actions(plan.treatment), products: products,
      licenseRequired: LICENSES[plan.license.required][0], licenseNote: ex.licenseNote,
      warnBefore: ex.warnBefore, warnAfter: ex.warnAfter, summary: ex.summary, followUp: ex.followUp, followUpTime: ex.followUpTime,
      recipient: { name: ex.recipientName, role: ex.recipientRole }, sig: files, notes: []
    };
    dbPut('Logs', log, u.id, v.id);
    owner[counter] = no; dbPut('Users', owner);
    v.status = 'closed'; v.logId = log.id; v.logNo = no; v.rev++; dbPut('Visits', v);
    return { logId: log.id, no: no };
}
function areaNames_(v, ids) {
  return (ids || []).map(function (id) { var a = (v.areas || []).filter(function (x) { return x.id === id; })[0]; return a ? a.name : ''; }).filter(Boolean).join(', ');
}
/** An issued log is never edited; corrections are added below it with a date. */
function logNote_(u, p) {
  var text = str_(p.text, 600);
  if (!text) fail_('missing', 'יש לכתוב את התיקון', 'Write the correction');
  withLock_(function () { var g = dbOwn('Logs', p.id, u); g.notes.push({ at: Date.now(), text: text }); dbPut('Logs', g); });
  return logHtml_(u, p);
}
function logSummary_(g) {
  return { id: g.id, ownerId: g.owner, operator: g.operator.name, no: g.no, issued: g.issued, client: g.client.name, clientId: g.clientId, visitId: g.visitId, address: g.place.address, pests: g.findings.map(function (f) { return f.pest; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), products: g.products.map(function (x) { return x.name; }) };
}
function logHtml_(u, p) {
  var g = dbOwn('Logs', p.id, u), src = {};
  Object.keys(g.sig).forEach(function (k) { if (g.sig[k]) src[k] = 'data:image/png;base64,' + fileB64_(g.sig[k]); });
  return { html: logRender_(g, src), no: g.no, email: g.client.email, summary: logSummary_(g), event: { client: g.client.name, phone: g.client.phone, email: g.client.email, address: g.place.address, date: g.followUp, time: g.followUpTime || '', operator: g.operator.name, operatorPhone: g.operator.phone, pests: logSummary_(g).pests, products: g.products.map(function (x) { return x.name; }), logNo: g.no } };
}
function logEmail_(u, p) {
  var g = dbOwn('Logs', p.id, u), to = g.client.email;
  if (isDemo_(g.id)) fail_('demo', 'זה יומן דמה, ולכן לא נשלח דוא"ל', 'This is a demo log, so no email is sent');
  if (!to) fail_('no_email', 'ללקוח אין כתובת דוא"ל. אפשר להדפיס או לשמור PDF', 'The client has no email address. Print or save a PDF instead');
  var imgs = {}, src = {};
  Object.keys(g.sig).forEach(function (k) { if (g.sig[k]) { imgs[k] = DriveApp.getFileById(g.sig[k]).getBlob(); src[k] = 'cid:' + k; } });
  MailApp.sendEmail({ to: to, subject: 'יומן ביצוע הדברה מס\' ' + g.no + ', ' + dateHe_(g.issued), htmlBody: logRender_(g, src), inlineImages: imgs, name: g.operator.business || g.operator.name, replyTo: g.operator.email });
  return { sent: true };
}
function logRender_(g, sig) {
  var e = esc_;
  var rows = function (list) { return '<table class="kv">' + list.filter(function (r) { return r[1]; }).map(function (r) { return '<tr><th>' + e(r[0]) + '</th><td>' + e(r[1]).replace(/\n/g, '<br>') + '</td></tr>'; }).join('') + '</table>'; };
  var grid = function (head, body) { return '<table class="g"><tr>' + head.map(function (h) { return '<th>' + e(h) + '</th>'; }).join('') + '</tr>' + body.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + e(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
  var h = function (t) { return '<h2>' + e(t) + '</h2>'; };
  var sign = function (k, title, name) { return '<td><div>' + e(title) + '</div>' + (sig[k] ? '<img src="' + sig[k] + '" alt="" height="60">' : '') + '<div><b>' + e(name) + '</b></div></td>'; };
  var act = function (list) { return grid(['פעולה', 'מצב', 'הערה'], list.map(function (a) { return [a.text, a.state, a.note]; })); };
  return '<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>יומן ביצוע ' + g.no + '</title><style>' +
    'body{font-family:Arial,"Noto Sans Hebrew",sans-serif;font-size:13px;line-height:1.5;color:#1a2421;max-width:800px;margin:0 auto;padding:20px;background:#fff}h1{font-size:22px;margin:0}h2{font-size:15px;margin:18px 0 6px;border-bottom:2px solid #14532d;padding-bottom:3px}' +
    'table{border-collapse:collapse;width:100%}th,td{text-align:right;vertical-align:top;padding:5px 7px}.kv th{width:150px;color:#51605a;font-weight:normal}.kv td{font-weight:bold}.g th,.g td{border:1px solid #c5cec9}.g th{background:#eef3f0}.s td{border:1px solid #c5cec9;width:33%;text-align:center}.p{border:1px solid #c5cec9;margin-bottom:8px;page-break-inside:avoid}tr{page-break-inside:avoid}.f{margin-top:18px;padding:10px;background:#eef3f0}@page{size:A4;margin:12mm}' +
    '</style></head><body><h1>יומן ביצוע הדברה מס\' ' + g.no + '</h1><div>הופק ב-' + dateTimeHe_(g.issued) + '</div>' +
    h('מדביר') + rows([['שם', g.operator.name], ['עסק', g.operator.business], ['רישיון', g.operator.licenseType + ', מס\' ' + g.operator.licenseNo], ['טלפון', g.operator.phone], ['דוא"ל', g.operator.email], ['כתובת', g.operator.address], ['מפעיל', g.operator.runBy], ['מדביר מסייע', g.assistant ? g.assistant.name + (g.assistant.licenseNo ? ', רישיון ' + g.assistant.licenseNo : '') : '']]) +
    h('מזמין') + rows([['שם', g.client.name], ['ת"ז או ח"פ', g.client.idNumber], ['טלפון', g.client.phone], ['תפקיד', g.client.role]]) +
    h('מקום ומועד') + rows([['כתובת', g.place.address], ['סוג מקום', g.place.type], ['רשות מקומית', g.place.authority], ['נקודת ציון', g.place.coords], ['שטח המבנה', g.place.totalSqm ? g.place.totalSqm + ' מ"ר' : ''], ['שטח שנבדק', g.place.inspectedSqm ? g.place.inspectedSqm + ' מ"ר' : ''], ['תיאור', g.place.notes], ['התחלה', dateTimeHe_(g.start)], ['סיום', dateTimeHe_(g.end)]]) +
    h('ממצאים. רמת נגיעות: ' + g.severity) + grid(['אזור', 'ממצא', 'מזיק', 'אופן הזיהוי', 'פירוט'], g.findings.map(function (f) { return [f.area, f.type, f.pest, f.how, f.evidence]; })) +
    h('פעולות מניעה שנשקלו') + act(g.prevention) + h('פעולות טיפול ללא תכשיר שנשקלו') + act(g.treatment) +
    h('תכשירים') + (g.products.length ? g.products.map(function (x) { return '<div class="p">' + rows([['שם מסחרי', x.name + ' (רישום ' + x.regNo + ')'], ['אצווה', x.batch], ['חומר פעיל וריכוז', x.ingredients], ['ריכוז בתכשיר', x.concentration], ['ריכוז בתמיסה', x.solution || 'מוכן לשימוש'], ['מינון', x.dose], ['כמות שנוצלה', x.amount], ['שיטת יישום', x.method], ['מזיק', x.pest], ['אזורים', x.areas], ['נימוק לבחירה', x.reason]]) + '</div>'; }).join('') : '<p>לא נעשה שימוש בתכשיר.</p>') +
    h('אזהרות ותיאור הטיפול') + rows([['אזהרות מראש', g.warnBefore], ['במהלך הטיפול ואחריו', g.warnAfter], ['הטיפול שבוצע', g.summary], ['סוג רישיון נדרש', g.licenseRequired], ['סמכות לביצוע', g.licenseNote], ['ביקורת חוזרת', g.followUp ? g.followUp.split('-').reverse().join('/') + (g.followUpTime ? ' ' + g.followUpTime : '') : '']]) +
    h('מסירה וחתימות') + '<p>היומן נמסר ל' + e(g.recipient.name) + (g.recipient.role ? ', ' + e(g.recipient.role) : '') + '.</p><table class="s"><tr>' + sign('operator', 'מדביר', g.operator.name) + (g.assistant ? sign('assistant', 'מדביר מסייע', g.assistant.name) : '') + sign('recipient', 'מקבל היומן', g.recipient.name) + '</tr></table>' +
    (g.notes.length ? h('תיקונים שנוספו אחרי ההפקה') + grid(['מועד', 'תיקון'], g.notes.map(function (n) { return [dateTimeHe_(n.at), n.text]; })) : '') +
    '<div class="f">במקרה של חשד להרעלה: מרכז ארצי למידע בהרעלות, <b>' + CONFIG.POISON_CENTER + '</b>, 24 שעות ביממה.</div></body></html>';
}
