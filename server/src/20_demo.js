/* Sample records for trying the app. Every id starts with demo_, so they can be removed without touching real records. */
var DEMO_TABLES = ['Users', 'Clients', 'Visits', 'Photos', 'Logs', 'Payments'];
function isDemo_(id) { return String(id).indexOf('demo_') === 0; }
function demoCount_() { return meta_('Clients').filter(function (m) { return isDemo_(m.id); }).length; }
function demoClear_() {
  return withLock_(function () {
    var n = 0;
    DEMO_TABLES.forEach(function (t) {
      meta_(t).filter(function (m) { return isDemo_(m.id) || isDemo_(m.owner) || isDemo_(m.parent); }).reverse().forEach(function (m) {
        var r = t === 'Photos' || t === 'Logs' ? readRows_(t, [m])[0] : null;
        if (r) [r.fileId].concat(Object.keys(r.sig || {}).map(function (k) { return r.sig[k]; })).filter(Boolean).forEach(function (id) { try { fileTrash_(id); } catch (e) { console.error('demo file: ' + e); } });
        sheet_(t).deleteRow(m.row); n++;
      });
    });
    return { removed: n, demo: 0 };
  });
}
function demoLoad_() {
  if (demoCount_()) fail_('bad', 'נתוני הדמה כבר טעונים', 'The demo data is already loaded');
  var now = Date.now(), ctx = planContext_();
  return withLock_(function () {
    var user = function (n, name, role, licenseNo, type) {
      return dbPut('Users', { id: 'demo_u' + n, email: 'demo' + n + '@demo.invalid', role: role, status: 'active', created: now, profile: { name: name, business: role === 'surveyor' ? '' : name + ' הדברות (דמה)', phone: '050-000000' + n, address: 'רחוב הדוגמה ' + n + ', חולון', licenseNo: licenseNo, licenseType: type, licenseExpires: licenseNo ? '2099-12-31' : '' }, subscription: { plan: 'trial', until: now + days_(3650) } });
    };
    var a = user(1, 'אבי דוגמה', 'operator', '900001', 'home'), b = user(2, 'רונית דוגמה', 'operator', '900002', 'structures_open'), s = user(3, 'גיל דוגמה', 'surveyor', '', '');
    var client = function (n, owner, name, address, city, group) {
      return dbPut('Clients', { id: 'demo_c' + n, group: group || null, name: name + ' (דמה)', idNumber: '', phone: '050-00001' + (10 + (group ? 1 : n)), email: 'client' + (group ? 1 : n) + '@demo.invalid', role: '', address: address, city: city, notes: '', created: now }, owner.id);
    };
    var F = function (id, area, type, pest, note) { return { id: id, areaId: area, photoId: '', type: type, pestId: pest, source: 'manual', confidence: '', evidence: '', alternatives: [], confirmBy: '', note: note || '', status: 'confirmed' }; };
    var visit = function (n, c, owner, ago, step, site, q, areas, findings) {
      var total = areas.reduce(function (x, y) { return x + y.sqm; }, 0);
      return { id: 'demo_v' + n, clientId: c.id, clientName: c.name, city: c.city, status: 'open', step: step, rev: 1, created: now - days_(ago), owner: owner.id,
        property: { address: c.address + ', ' + c.city, siteType: site, totalSqm: total + 40, inspectedSqm: total, infestedSqm: null, officeSqm: null, units: null, floor: '', authority: '', coords: '', notes: '' },
        questionnaire: { seen: q[0], complaint: q[1], since: 'weeks', when: 'night', severity: q[2], neighbours: 'unknown', sanitation: 'fair', moisture: 'yes', previous: 'none', previousProduct: '', sensitive: q[3], fumigation: false, processedGoods: false, notes: '' },
        areas: areas, findings: findings, analysis: null, plan: null, progress: {}, products: [], execution: {} };
    };
    var put = function (v) { return dbPut('Visits', v, v.owner, v.clientId); };
    var analyse = function (v) {
      var ids = []; v.findings.forEach(function (f) { if (PESTS[f.pestId] && ids.indexOf(f.pestId) < 0) ids.push(f.pestId); });
      v.analysis = { at: v.created, basis: findingsBasis(v.findings), month: Number(israelDate(v.created).slice(5, 7)), city: v.city, candidates: analysisRules_(v, v.created, {}, []).map(function (c) { return { pestId: c.pestId, level: c.level, confirmed: c.confirmed, why: c.why, ai: null }; }), seasonal: [], reports: [], entry: '', notes: [], ai: null, approved: ids, approvedAt: v.created };
      return v;
    };
    var c1 = client(1, a, 'משפחת כהן', 'הרצל 10', 'חולון'), c2 = client(2, b, 'משפחת כהן', 'הרצל 10', 'חולון', 'demo_c1'), c3 = client(3, b, 'מסעדת הים', 'שדרות ירושלים 5', 'יפו'), c4 = client(4, s, 'משפחת לוי', 'הגפן 3', 'רעננה'), c5 = client(5, a, 'ועד בית הדקל 7', 'הדקל 7', 'בת ים');
    var K = [{ id: 'a1', name: 'מטבח', kind: 'room', sqm: 12, notes: '' }, { id: 'a2', name: 'חדר אמבטיה', kind: 'room', sqm: 5, notes: '' }];
    // a finished job with a log and a sample charge
    var v1 = analyse(visit(1, c1, a, 21, 7, 'apartment', [['live', 'droppings'], 'תיקנים קטנים במטבח בלילה', 'medium', ['children']], K, [F('d1', 'a1', 'live', 'german_cockroach', 'מתחת לכיור'), F('d2', 'a1', 'droppings', 'german_cockroach')]));
    v1.plan = planBuild_(v1, a, ctx);
    v1.plan.prevention.concat(v1.plan.treatment).forEach(function (x) { v1.progress[x.id] = { s: 'done', note: '' }; });
    v1.execution = { start: v1.created, end: v1.created + 5400000, operator: '', assistant: '', assistantLicense: '', warnBefore: 'להרחיק ילדים מאזור הטיפול', warnAfter: 'לא לשטוף את אזור המלכודות', summary: 'שאיבה, איטום והצבת מלכודות ניטור. לא נעשה שימוש בתכשיר.', licenseNote: '', recipientName: c1.name, recipientRole: '', followUp: addBusinessDays(israelDate(v1.created), 14), followUpManual: false, followUpTime: '10:00' };
    put(v1); logWrite_(v1, a, c1, [], {});
    // the same client, now with another controller, up to an approved analysis
    var v2 = analyse(visit(2, c2, b, 2, 6, 'apartment', [['noise', 'droppings'], 'רעשים בתקרה', 'high', ['children', 'pets']], K, [F('d1', 'a1', 'droppings', 'house_mouse', 'מאחורי המקרר'), F('d2', 'a1', 'entry', 'house_mouse', 'פתח ליד צינור הגז')]));
    v2.plan = planBuild_(v2, b, ctx); put(v2);
    // at the analysis step
    put(visit(3, c3, b, 1, 5, 'food_business', [['live'], 'זבובים קטנים ליד הניקוז', 'medium', ['foodPrep']], [{ id: 'a1', name: 'מטבח המסעדה', kind: 'room', sqm: 45, notes: '' }, { id: 'a2', name: 'מחסן', kind: 'room', sqm: 20, notes: '' }], [F('d1', 'a1', 'live', 'drain_fly', 'סביב פתח הניקוז'), F('d2', 'a2', 'live', 'pantry_moth')]));
    // a surveyor's visit, waiting to be handed over
    put(visit(4, c4, s, 0, 5, 'house', [['live'], 'נמלים בחצר ובמטבח', 'low', ['pets']], [{ id: 'a1', name: 'מטבח', kind: 'room', sqm: 14, notes: '' }, { id: 'a2', name: 'חצר', kind: 'exterior', sqm: 60, notes: '' }], [F('d1', 'a1', 'live', 'ants'), F('d2', 'a2', 'nest', 'ants')]));
    put(visit(5, c5, a, 0, 2, 'shared_building', [['live'], 'תיקנים גדולים בחדר המדרגות', 'medium', []], [{ id: 'a1', name: 'חדר מדרגות', kind: 'room', sqm: 30, notes: '' }], []));
    return { demo: 5 };
  });
}
