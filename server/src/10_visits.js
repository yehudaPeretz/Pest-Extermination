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
    if (x.id) { var old = dbOwn('Clients', x.id, u.id); c.id = old.id; c.created = old.created; } else { c.id = newId_('c'); c.created = Date.now(); }
    return dbPut('Clients', c, u.id);
  });
}
function visitNew_(u, p) {
  var c = dbOwn('Clients', p.clientId, u.id);
  return withLock_(function () {
    return dbPut('Visits', {
      id: newId_('v'), clientId: c.id, clientName: c.name, city: c.city, status: 'open', step: 1, rev: 1, created: Date.now(),
      property: { address: c.address + (c.city ? ', ' + c.city : '') }, questionnaire: {}, areas: [], findings: [], plan: null, progress: {}, products: [], execution: {}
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
    step: Math.max(1, Math.min(6, Math.round(Number(x.step)) || 1)),
    property: {
      address: str_(pr.address, 250), siteType: pick_(Object.keys(SITES), pr.siteType), totalSqm: pos_(pr.totalSqm, 1e6), inspectedSqm: pos_(pr.inspectedSqm, 1e6),
      officeSqm: pos_(pr.officeSqm, 1e6), units: pos_(pr.units, 5000), floor: str_(pr.floor, 40), authority: str_(pr.authority, 80), coords: str_(pr.coords, 60), notes: str_(pr.notes, 600)
    },
    questionnaire: {
      seen: flags_(q.seen, ['live', 'droppings', 'damage', 'smell', 'noise', 'bites', 'nest']), complaint: str_(q.complaint, 600),
      since: pick_(['days', 'weeks', 'months', 'recurring'], q.since), when: pick_(['day', 'night', 'both'], q.when), severity: pick_(['low', 'medium', 'high'], q.severity),
      neighbours: pick_(['yes', 'no', 'unknown'], q.neighbours), sanitation: pick_(['good', 'fair', 'poor'], q.sanitation), moisture: pick_(['yes', 'no'], q.moisture),
      previous: pick_(['none', 'self', 'pro'], q.previous), previousProduct: str_(q.previousProduct, 120), sensitive: flags_(q.sensitive, SENSITIVE_KEYS),
      fumigation: !!q.fumigation, processedGoods: !!q.processedGoods, notes: str_(q.notes, 600)
    },
    areas: (x.areas || []).slice(0, 40).map(function (a) { return { id: str_(a.id, 40), name: str_(a.name, 60), kind: pick_(['room', 'exterior'], a.kind) || 'room', notes: str_(a.notes, 300) }; }),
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
      recipientName: str_(ex.recipientName, 100), recipientRole: str_(ex.recipientRole, 80), followUp: str_(ex.followUp, 10)
    }
  };
}
function visitSave_(u, p) {
  var x = p.visit || {}, clean = visitClean_(x);
  return withLock_(function () {
    var v = dbOwn('Visits', x.id, u.id);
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
  return { id: v.id, clientId: v.clientId, clientName: v.clientName, city: v.city, status: v.status, step: v.step, created: v.created, updated: v.updated, address: (v.property || {}).address, pests: Object.keys(pests), logId: v.logId || null, logNo: v.logNo || null };
}
function visitPlan_(u, p) {
  var v = dbOwn('Visits', p.id, u.id);
  if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
  if (!SITES[(v.property || {}).siteType]) fail_('missing', 'יש לבחור סוג מקום בשלב הראשון', 'Choose the type of site in the first step');
  var plan = planBuild_(v, u, planContext_());
  return withLock_(function () {
    var cur = dbOwn('Visits', p.id, u.id);
    if (cur.rev !== v.rev) fail_('conflict', 'הביקור עודכן ממכשיר אחר. יש לטעון אותו מחדש', 'The visit was updated on another device. Reload it');
    // action ids follow list order, so earlier marks no longer fit a rebuilt plan
    cur.plan = plan; cur.progress = {}; cur.products = []; cur.rev++;
    return dbPut('Visits', cur);
  });
}
function visitDelete_(u, p) {
  return withLock_(function () {
    var v = dbOwn('Visits', p.id, u.id);
    if (v.status === 'closed') fail_('closed', 'ביקור עם יומן ביצוע נשמר לפי החוק ואי אפשר למחוק אותו', 'A visit with an execution log must be kept by law and cannot be deleted');
    meta_('Photos').filter(function (m) { return m.parent === v.id; }).reverse().forEach(function (m) {
      fileTrash_(readRows_('Photos', [m])[0].fileId); sheet_('Photos').deleteRow(m.row);
    });
    dbDelete('Visits', v.id);
    return { ok: true };
  });
}

function photoAdd_(u, p) {
  var v = dbOwn('Visits', p.visitId, u.id);
  if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
  var data = String(p.data || ''), thumb = String(p.thumb || '');
  if (!/^\/9j\/[A-Za-z0-9+\/=]+$/.test(data) || data.length > CONFIG.MAX_PHOTO_B64) fail_('bad_photo', 'התמונה לא תקינה או גדולה מדי', 'The photo is invalid or too large');
  if (thumb.length > 40000 || !/^\/9j\/[A-Za-z0-9+\/=]+$/.test(thumb)) thumb = '';
  if (meta_('Photos').filter(function (m) { return m.parent === v.id; }).length >= 60) fail_('too_many', 'אפשר לצרף עד 60 תמונות לביקור', 'Up to 60 photos per visit');
  var id = newId_('f'), fileId = fileSave_(id + '.jpg', 'image/jpeg', data);
  return withLock_(function () {
    return photoView_(dbPut('Photos', { id: id, areaId: str_(p.areaId, 40), fileId: fileId, thumb: thumb, takenAt: num_(p.takenAt) || Date.now(), ai: null }, u.id, v.id));
  });
}
function photoView_(f) { return { id: f.id, areaId: f.areaId, thumb: f.thumb, takenAt: f.takenAt, ai: f.ai }; }
function photoAnalyze_(u, p) {
  var f = dbOwn('Photos', p.id, u.id), v = dbOwn('Visits', dbMeta('Photos', f.id).parent, u.id);
  if (!aiOn_('photo')) fail_('ai_off', 'זיהוי אוטומטי כבוי. אפשר לסמן ממצאים ידנית', 'Automatic identification is off. Findings can be marked manually');
  var used = Number(CacheService.getScriptCache().get('ai' + u.id) || 0);
  if (used >= 200) fail_('rate', 'הגעתם למכסת הזיהויים. נסו שוב בעוד כמה שעות', 'You reached the identification limit. Try again in a few hours');
  CacheService.getScriptCache().put('ai' + u.id, String(used + 1), 21600);
  var area = (v.areas || []).filter(function (a) { return a.id === f.areaId; })[0] || {};
  var ai = aiPhoto_(fileB64_(f.fileId), 'image/jpeg', { area: area.name, areaKind: area.kind, areaNotes: area.notes, siteType: v.property.siteType, clientComplaint: v.questionnaire.complaint, seen: v.questionnaire.seen, activity: v.questionnaire.when }, p.lang);
  return withLock_(function () { var cur = dbOwn('Photos', f.id, u.id); cur.ai = ai; return photoView_(dbPut('Photos', cur)); });
}
function photoDelete_(u, p) {
  return withLock_(function () {
    var f = dbOwn('Photos', p.id, u.id), v = dbOwn('Visits', dbMeta('Photos', f.id).parent, u.id);
    if (v.status === 'closed') fail_('closed', 'הביקור כבר סגור', 'The visit is already closed');
    fileTrash_(f.fileId); dbDelete('Photos', f.id);
    return { ok: true };
  });
}
