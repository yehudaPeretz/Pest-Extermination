/* Clients, visits and photos. Every read and write is limited to the signed-in operator. */
function pick_(list, v) { return list.indexOf(v) >= 0 ? v : ''; }
function flags_(v, allowed) { return (Array.isArray(v) ? v : []).filter(function (x) { return allowed.indexOf(x) >= 0; }); }
function pos_(v, max) { var n = num_(v); return n === null ? null : Math.min(n, max); }

function clientSave_(u, p) {
  var x = p.client || {}, c = {
    name: str_(x.name, 100), idNumber: digits_(x.idNumber).slice(0, 9), phone: str_(x.phone, 30), email: str_(x.email, 200).toLowerCase(),
    role: str_(x.role, 80), address: str_(x.address, 200), city: str_(x.city, 80), notes: str_(x.notes, 1000)
  };
  if (!c.name || digits_(c.phone).length < 9 || !c.address) fail_('missing', 'יש למלא שם, טלפון וכתובת', 'Name, phone and address are required');
  if (c.email && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(c.email)) fail_('bad_email', 'כתובת הדוא"ל לא תקינה', 'Invalid email address');
  return withLock_(function () {
    if (x.id) { var old = dbOwn('Clients', x.id, u); c.id = old.id; c.created = old.created; c.group = old.group || null; } else { c.id = newId_('c'); c.created = Date.now(); }
    return dbPut('Clients', c, x.id ? undefined : u.id);
  });
}
/** The same client at another operator: found by phone and name, or copied. Each operator keeps a separate record. */
function clientFor_(c, userId) {
  if (c.owner === userId) return c;
  var group = c.group || c.id;
  var same = dbFind('Clients', { owner: userId }).filter(function (x) { return (x.group || x.id) === group || (digits_(x.phone) === digits_(c.phone) && normName_(x.name) === normName_(c.name)); })[0];
  if (same) return same;
  var n = JSON.parse(JSON.stringify(c));
  n.id = newId_(isDemo_(c.id) ? 'demo_c' : 'c'); n.group = group; n.created = Date.now();
  dbPut('Clients', n, userId); n.owner = userId;
  return n;
}
/** Someone who may treat: an active licensed operator or an administrator. */
function treater_(id, record) {
  var t = dbGet('Users', String(id));
  if (!t || t.role === 'surveyor' || accessOf_(t) !== 'ok') fail_('bad', 'אפשר לשייך רק למדביר פעיל', 'Only an active controller can be assigned');
  if (isDemo_(t.id) && !isDemo_(record.id)) fail_('bad', 'אי אפשר לשייך לקוח אמיתי למדביר דמה', 'A real client cannot go to a demo controller');
  return t;
}
function clientAssign_(u, p) {
  if (u.role !== 'admin') fail_('role', 'רק Admin יכול לשייך לקוח למדביר נוסף', 'Only an administrator can assign a client to another controller');
  return withLock_(function () { var c = dbOwn('Clients', p.id, u); return clientFor_(c, treater_(p.userId, c).id); });
}
/** A surveyor hands the visit over; an administrator may move any open visit. */
function visitAssign_(u, p) {
  if (u.role === 'operator') fail_('role', 'רק סוקר או Admin יכולים להעביר ביקור', 'Only a surveyor or an administrator can hand a visit over');
  var out = withLock_(function () {
    var v = dbOwn('Visits', p.id, u), c = dbOwn('Clients', v.clientId, u), t = treater_(p.userId, c);
    if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
    if (v.owner === t.id) fail_('bad', 'הביקור כבר שייך למדביר הזה', 'The visit already belongs to this controller');
    var from = dbGet('Users', v.owner), nc = clientFor_(c, t.id);
    if (from && from.role === 'surveyor') { v.surveyorId = from.id; v.surveyor = from.profile.name; }
    v.clientId = nc.id; v.rev++;
    dbPut('Visits', v, t.id, nc.id);
    dbFind('Photos', { parent: v.id }).forEach(function (f) { dbPut('Photos', f, t.id); });
    return { user: t, visit: v };
  });
  if (!isDemo_(out.user.id)) tryMail_(out.user.email, 'ביקור חדש הועבר אליך', '<p>' + esc_(u.profile.name) + ' העביר אליך ביקור: ' + esc_(out.visit.clientName) + ', ' + esc_(out.visit.city) + '</p>' + appLink_('#/visit/' + out.visit.id));
  return { ok: true, name: out.user.profile.name };
}
function visitNew_(u, p) {
  return withLock_(function () {
    var c = clientFor_(dbOwn('Clients', p.clientId, u), u.id);
    return dbPut('Visits', {
      id: newId_(isDemo_(c.id) ? 'demo_v' : 'v'), clientId: c.id, clientName: c.name, city: c.city, status: 'open', step: 1, rev: 1, created: Date.now(),
      property: { address: c.address + (c.city ? ', ' + c.city : '') }, questionnaire: {}, areas: [], findings: [], analysis: null, plan: null, progress: {}, products: [], execution: {}
    }, u.id, c.id);
  });
}
function visitClean_(x) {
  var pr = x.property || {}, q = x.questionnaire || {}, ex = x.execution || {}, prog = {};
  Object.keys(x.progress || {}).slice(0, 80).forEach(function (k) {
    var v = x.progress[k] || {};
    if (/^[pft]\d+$/.test(k) && ['done', 'client', 'na'].indexOf(v.s) >= 0) prog[k] = { s: v.s, note: str_(v.note, 200) };
  });
  return {
    step: Math.max(1, Math.min(7, Math.round(Number(x.step)) || 1)),
    property: {
      address: str_(pr.address, 250), siteType: pick_(Object.keys(SITES), pr.siteType), totalSqm: pos_(pr.totalSqm, 1e6), inspectedSqm: pos_(pr.inspectedSqm, 1e6), infestedSqm: pos_(pr.infestedSqm, 1e6),
      officeSqm: pos_(pr.officeSqm, 1e6), units: pos_(pr.units, 5000), floor: str_(pr.floor, 40), authority: str_(pr.authority, 80), coords: str_(pr.coords, 60), notes: str_(pr.notes, 600)
    },
    questionnaire: {
      seen: flags_(q.seen, ['live', 'droppings', 'damage', 'smell', 'noise', 'bites', 'nest']), complaint: str_(q.complaint, 600),
      since: pick_(['days', 'weeks', 'months', 'recurring'], q.since), when: pick_(['day', 'night', 'both'], q.when), severity: pick_(['low', 'medium', 'high'], q.severity),
      neighbours: pick_(['yes', 'no', 'unknown'], q.neighbours), sanitation: pick_(['good', 'fair', 'poor'], q.sanitation), moisture: pick_(['yes', 'no'], q.moisture),
      previous: pick_(['none', 'self', 'pro'], q.previous), previousProduct: str_(q.previousProduct, 120), sensitive: flags_(q.sensitive, SENSITIVE_KEYS),
      fumigation: !!q.fumigation, processedGoods: !!q.processedGoods, notes: str_(q.notes, 600)
    },
    areas: (x.areas || []).slice(0, 40).map(function (a) { return { id: str_(a.id, 40), name: str_(a.name, 60), kind: pick_(['room', 'exterior'], a.kind) || 'room', sqm: pos_(a.sqm, 1e6), notes: str_(a.notes, 300) }; }),
    findings: (x.findings || []).slice(0, 80).map(function (f) {
      return {
        id: str_(f.id, 40), areaId: str_(f.areaId, 40), photoId: str_(f.photoId, 40), type: FINDING_TYPES[f.type] ? f.type : 'live', pestId: PESTS[f.pestId] ? f.pestId : 'unknown',
        source: f.source === 'ai' ? 'ai' : 'manual', confidence: pick_(['high', 'medium', 'low'], f.confidence), evidence: str_(f.evidence, 400),
        alternatives: (f.alternatives || []).filter(function (a) { return PESTS[a]; }).slice(0, 3), confirmBy: str_(f.confirmBy, 300), note: str_(f.note, 300), status: pick_(['suggested', 'confirmed', 'rejected'], f.status) || 'suggested'
      };
    }),
    progress: prog,
    products: (x.products || []).slice(0, 12).map(function (p) {
      return {
        regNo: digits_(p.regNo), pestId: PESTS[p.pestId] ? p.pestId : '', reason: str_(p.reason, 400), batch: str_(p.batch, 60), concentration: str_(p.concentration, 80), solution: str_(p.solution, 80),
        dose: str_(p.dose, 400), amount: str_(p.amount, 80), method: str_(p.method, 200), areas: (p.areas || []).slice(0, 40).map(function (a) { return str_(a, 40); }), areaM2: pos_(p.areaM2, 1e6)
      };
    }),
    execution: {
      start: num_(ex.start), end: num_(ex.end), operator: str_(ex.operator, 120), assistant: str_(ex.assistant, 120), assistantLicense: digits_(ex.assistantLicense).slice(0, 12),
      warnBefore: str_(ex.warnBefore, 1000), warnAfter: str_(ex.warnAfter, 1000), summary: str_(ex.summary, 2000), licenseNote: str_(ex.licenseNote, 400),
      recipientName: str_(ex.recipientName, 100), recipientRole: str_(ex.recipientRole, 80), followUp: /^\d{4}-\d{2}-\d{2}$/.test(ex.followUp) ? ex.followUp : '', followUpManual: !!ex.followUpManual, followUpTime: /^\d{2}:\d{2}$/.test(ex.followUpTime) ? ex.followUpTime : ''
    }
  };
}
function visitSave_(u, p) {
  var x = p.visit || {}, clean = visitClean_(x);
  if (u.role === 'surveyor') { delete clean.progress; delete clean.products; delete clean.execution; clean.step = Math.min(5, clean.step); }
  return withLock_(function () {
    var v = dbOwn('Visits', x.id, u);
    if (v.status === 'closed') fail_('closed', 'הביקור נסגר ביומן ביצוע ואי אפשר לשנות אותו', 'This visit was closed with an execution log and cannot be changed');
    if (Number(x.rev) !== v.rev) fail_('conflict', 'הביקור עודכן ממכשיר אחר. יש לטעון אותו מחדש', 'The visit was updated on another device. Reload it', { rev: v.rev });
    Object.keys(clean).forEach(function (k) { v[k] = clean[k]; });
    v.rev++;
    return dbPut('Visits', v);
  });
}
function visitSummary_(v) {
  var pests = {};
  (v.findings || []).forEach(function (f) { if (f.status === 'confirmed' && PESTS[f.pestId]) pests[f.pestId] = 1; });
  return { id: v.id, ownerId: v.owner, surveyor: v.surveyor || '', clientId: v.clientId, clientName: v.clientName, city: v.city, status: v.status, step: v.step, created: v.created, updated: v.updated, address: (v.property || {}).address, pests: Object.keys(pests), logId: v.logId || null, logNo: v.logNo || null };
}
function visitPlan_(u, p) {
  var v = dbOwn('Visits', p.id, u);
  if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
  if (!SITES[(v.property || {}).siteType]) fail_('missing', 'יש לבחור סוג מקום בשלב הראשון', 'Choose the type of site in the first step');
  if (!v.analysis || !v.analysis.approved || v.analysis.basis !== findingsBasis(v.findings)) fail_('analysis', 'יש לנתח את הממצאים ולאשר את הניתוח לפני בניית התוכנית. אם השלב לא מופיע, יש לרענן את הדף', 'Analyse the findings and approve the analysis before building the plan. If you do not see that step, refresh the page');
  var plan = planBuild_(v, visitOwner_(v, u), planContext_());
  return withLock_(function () {
    var cur = dbOwn('Visits', p.id, u);
    if (cur.rev !== v.rev) fail_('conflict', 'הביקור עודכן ממכשיר אחר. יש לטעון אותו מחדש', 'The visit was updated on another device. Reload it');
    // action ids follow list order, so earlier marks no longer fit a rebuilt plan
    cur.plan = plan; cur.progress = {}; cur.products = []; cur.rev++;
    return dbPut('Visits', cur);
  });
}
/** The person whose licence and details the job is under, also when an administrator is the one working on it. */
function visitOwner_(v, u) { return v.owner === u.id ? u : dbGet('Users', v.owner) || u; }
function visitDelete_(u, p) {
  return withLock_(function () {
    var v = dbOwn('Visits', p.id, u);
    if (v.status === 'closed') fail_('closed', 'ביקור עם יומן ביצוע נשמר לפי החוק ואי אפשר למחוק אותו', 'A visit with an execution log must be kept by law and cannot be deleted');
    meta_('Photos').filter(function (m) { return m.parent === v.id; }).reverse().forEach(function (m) {
      fileTrash_(readRows_('Photos', [m])[0].fileId); sheet_('Photos').deleteRow(m.row);
    });
    dbDelete('Visits', v.id);
    return { ok: true };
  });
}

function photoAdd_(u, p) {
  var v = dbOwn('Visits', p.visitId, u);
  if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
  var data = String(p.data || ''), thumb = String(p.thumb || '');
  if (!/^\/9j\/[A-Za-z0-9+\/=]+$/.test(data) || data.length > CONFIG.MAX_PHOTO_B64) fail_('bad_photo', 'התמונה לא תקינה או גדולה מדי', 'The photo is invalid or too large');
  if (thumb.length > 40000 || !/^\/9j\/[A-Za-z0-9+\/=]+$/.test(thumb)) thumb = '';
  if (meta_('Photos').filter(function (m) { return m.parent === v.id; }).length >= 60) fail_('too_many', 'אפשר לצרף עד 60 תמונות לביקור', 'Up to 60 photos per visit');
  var id = newId_('f'), fileId = fileSave_(id + '.jpg', 'image/jpeg', data);
  return withLock_(function () {
    return photoView_(dbPut('Photos', { id: id, areaId: str_(p.areaId, 40), fileId: fileId, thumb: thumb, takenAt: num_(p.takenAt) || Date.now(), ai: null }, v.owner, v.id));
  });
}
function photoView_(f) { return { id: f.id, areaId: f.areaId, thumb: f.thumb, takenAt: f.takenAt, ai: f.ai }; }
function photoAnalyze_(u, p) {
  var f = dbOwn('Photos', p.id, u), v = dbOwn('Visits', dbMeta('Photos', f.id).parent, u);
  if (!aiOn_('photo')) fail_('ai_off', 'זיהוי אוטומטי כבוי. אפשר לסמן ממצאים ידנית', 'Automatic identification is off. Findings can be marked manually');
  var used = Number(CacheService.getScriptCache().get('ai' + u.id) || 0);
  if (used >= 200) fail_('rate', 'הגעתם למכסת הזיהויים. נסו שוב בעוד כמה שעות', 'You reached the identification limit. Try again in a few hours');
  CacheService.getScriptCache().put('ai' + u.id, String(used + 1), 21600);
  var area = (v.areas || []).filter(function (a) { return a.id === f.areaId; })[0] || {};
  var ai = aiPhoto_(fileB64_(f.fileId), 'image/jpeg', { area: area.name, areaKind: area.kind, areaNotes: area.notes, siteType: v.property.siteType, clientComplaint: v.questionnaire.complaint, seen: v.questionnaire.seen, activity: v.questionnaire.when }, p.lang);
  return withLock_(function () { var cur = dbOwn('Photos', f.id, u); cur.ai = ai; return photoView_(dbPut('Photos', cur)); });
}
function photoDelete_(u, p) {
  return withLock_(function () {
    var f = dbOwn('Photos', p.id, u), v = dbOwn('Visits', dbMeta('Photos', f.id).parent, u);
    if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
    fileTrash_(f.fileId); dbDelete('Photos', f.id);
    return { ok: true };
  });
}
