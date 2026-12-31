import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const quiet = { log() {}, error() {} };
function boot() {
  const ctx = vm.createContext({ console: quiet, crypto, btoa, atob, TextEncoder, Intl, URL });
  ctx.globalThis = ctx;
  vm.runInContext(read('docs/demo/shim.js'), ctx);
  vm.runInContext(read('server/Code.gs'), ctx);
  ctx.setup();
  const s = {
    ctx, state: ctx.GasShim.state,
    raw: (action, params, token) => JSON.parse(JSON.stringify(ctx.handle({ action, params, token }))),
    ok(a, p, t) { const r = s.raw(a, p, t); assert.ok(r.ok, a + ': ' + JSON.stringify(r.error)); return r.data; },
    err(a, p, t) { const r = s.raw(a, p, t); assert.equal(r.ok, false, a + ' should fail'); return r.error; },
    login(email) {
      s.ok('auth.request', { email });
      const code = s.state.mails.at(-1).subject.match(/\d{6}/)[0];
      return s.ok('auth.verify', { email, code });
    }
  };
  return s;
}
const FUTURE = '31/12/2090';
const rec = (n, o = {}) => ({ registered_number: String(n), product: 'תכשיר ' + n, holder: 'x', formulation: 'תרכיז רחיף', expiration_date: FUTURE, active_ingredients: 'bifenthrin 10%', purpose: 'תיקנים, נמלים', authorized: 'מדבירים', label: `<a href="http://documents.sviva.gov.il/PesticideLabel_${n}.pdf">x</a>`, ...o });
const base = () => {
  const r = Array.from({ length: 60 }, (_, i) => rec(100 + i, { purpose: 'זבובים בוגרים' }));
  r[0] = rec(100, { formulation: "ג'ל", active_ingredients: 'indoxacarb 0.6%' });
  r[1] = rec(101);
  r[2] = rec(102, { active_ingredients: 'fipronil 5%' });
  r[3] = rec(103, { expiration_date: '01/01/2020' });
  r[4] = rec(104, { authorized: 'הקהל הרחב' });
  r[5] = rec(105, { active_ingredients: 'aluminium phosphide 56%', formulation: 'טבליות' });
  r[6] = rec(106, { active_ingredients: 'chlorpyrifos 20%' });
  return r;
};
const PROFILE = { name: 'דנה כהן', phone: '050-1234567', address: 'רחוב 1', licenseNo: '1234', licenseType: 'home', licenseExpires: '2090-01-01' };
function operator(s, email = 'op@example.com', profile = PROFILE) {
  const admin = s.login('admin@example.com');
  if (!s.state.props.REGISTRY_FULL) s.ok('admin.registryImport', { records: base() }, admin.token);
  const me = s.login(email);
  s.ok('profile.save', { profile }, me.token);
  s.ok('admin.userSet', { id: me.user.id, status: 'active' }, admin.token);
  return { t: me.token, admin: admin.token, id: me.user.id };
}
const finding = (o = {}) => ({ id: 'x1', areaId: 'a1', type: 'live', pestId: 'german_cockroach', source: 'manual', status: 'confirmed', ...o });
function visit(s, t, over = {}) {
  const c = s.ok('clients.save', { client: { name: 'לקוח', phone: '03-1234567', address: 'הרצל 5', city: 'חיפה', email: 'c@example.com' } }, t);
  let v = s.ok('visits.new', { clientId: c.id }, t);
  Object.assign(v.property, { siteType: 'apartment', inspectedSqm: 80 }, over.property);
  v.questionnaire = { severity: 'medium', ...over.questionnaire };
  v.areas = [{ id: 'a1', name: 'מטבח', kind: 'room' }];
  v.findings = over.findings || [finding()];
  return s.ok('visits.save', { visit: v }, t);
}

/** The findings step, the analysis, its approval and then the plan. */
function plan(s, t, { id }) {
  const v = s.ok('visits.analyze', { id }, t);
  s.ok('visits.approve', { id, pests: [...new Set(v.findings.filter(f => f.status === 'confirmed').map(f => f.pestId))] }, t);
  return s.ok('visits.plan', { id }, t);
}

test('sign-in: wrong codes are limited, codes work once', () => {
  const s = boot(), email = 'a@example.com';
  s.ok('auth.request', { email });
  const code = s.state.mails.at(-1).subject.match(/\d{6}/)[0], wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal(s.err('auth.verify', { email, code: wrong }).code, 'bad_code');
  assert.equal(s.err('auth.verify', { email, code }).code, 'bad_code');
  s.ok('auth.request', { email });
  const c2 = s.state.mails.at(-1).subject.match(/\d{6}/)[0];
  s.ok('auth.verify', { email, code: c2 });
  assert.equal(s.err('auth.verify', { email, code: c2 }).code, 'bad_code');
  for (let i = 0; i < 3; i++) s.ok('auth.request', { email });
  assert.equal(s.err('auth.request', { email }).code, 'rate');
});

test('only approved operators with a valid licence get in; admin actions stay closed', () => {
  const s = boot(), me = s.login('op@example.com');
  assert.equal(s.err('home', {}, me.token).data.access, 'new');
  assert.equal(s.err('home', {}, 'nope').code, 'auth');
  s.ok('profile.save', { profile: PROFILE }, me.token);
  assert.equal(s.err('home', {}, me.token).data.access, 'pending');
  const admin = s.login('admin@example.com');
  s.ok('admin.userSet', { id: me.user.id, status: 'active' }, admin.token);
  s.ok('home', {}, me.token);
  assert.equal(s.err('admin.users', {}, me.token).code, 'unknown');
  assert.equal(s.err('constructor', {}, me.token).code, 'unknown');
  s.ok('profile.save', { profile: { ...PROFILE, phone: '052-7654321' } }, me.token);
  s.ok('home', {}, me.token); // a new phone does not need approval
  s.ok('profile.save', { profile: { ...PROFILE, licenseType: 'fumigation' } }, me.token);
  assert.equal(s.err('home', {}, me.token).data.access, 'pending'); // a new licence type does
  s.ok('auth.logout', {}, me.token);
  assert.equal(s.err('me', {}, me.token).code, 'auth');
});

test('comparison with the licensed list', () => {
  const s = boot(), now = Date.now();
  const row = { LicenseNumber: 1234, FirstName: 'דנה', LastName: 'כהן', Telephone: '0501234567', PermitExpirationDate: '01/01/2090' };
  const c = (r, p = PROFILE) => s.ctx.licenseCompare_(p, r, now);
  assert.equal(c([row]).result, 'match'); assert.equal(c([row]).phoneOk, true);
  assert.equal(c([]).result, 'mismatch');
  assert.equal(c([{ ...row, LastName: 'לוי' }]).result, 'mismatch');
  assert.equal(c([{ ...row, Cancel_date: '01/01/2025' }]).result, 'mismatch');
  assert.equal(c([{ ...row, suspension_start_date: '01/01/2025', suspension_end_date: '' }]).result, 'mismatch');
  assert.equal(c([{ ...row, suspension_start_date: '01/01/2024', suspension_end_date: '01/02/2024' }]).result, 'match');
});

test('operators cannot reach each other\'s records', () => {
  const s = boot(), a = operator(s), b = operator(s, 'other@example.com', { ...PROFILE, licenseNo: '777' });
  const v = visit(s, a.t), ph = s.ok('photos.add', { visitId: v.id, areaId: 'a1', data: '/9j/4AAQ', thumb: '/9j/4AAQ' }, a.t);
  for (const [act, p] of [['visits.get', { id: v.id }], ['visits.plan', { id: v.id }], ['visits.delete', { id: v.id }], ['photos.get', { id: ph.id }], ['photos.delete', { id: ph.id }], ['photos.add', { visitId: v.id, data: '/9j/4AAQ' }], ['clients.save', { client: { id: v.clientId, name: 'x', phone: '031234567', address: 'y' } }], ['visits.new', { clientId: v.clientId }]])
    assert.equal(s.err(act, p, b.t).code, 'not_found', act);
  assert.equal(s.ok('home', {}, b.t).visits.length, 0);
  assert.equal(s.ok('photos.get', { id: ph.id }, a.t).data, '/9j/4AAQ');
});

test('plan: only permitted products, in IPM order, doses only from approved labels', () => {
  const s = boot(), o = operator(s), v = visit(s, o.t);
  let pl = plan(s, o.t, { id: v.id }, o.t).plan, ch = pl.chemical[0];
  assert.deepEqual(ch.options.map(x => x.regNo), ['100', '101']);
  assert.deepEqual(ch.blocked, { restricted: 2, expired: 1, audience: 1, fumigant: 1 });
  assert.equal(ch.options[0].uses.length, 0);
  assert.ok(pl.prevention.length && pl.treatment.length);
  assert.equal(pl.license.covers, true);
  const data = { uses: [{ purposes: ['תיקנים'], dose: '50 מ"ל ל-5 ליטר', mixAmount: 50, mixUnit: 'מ"ל', perLiters: 5, m2PerLiter: 20 }] };
  s.ok('admin.labelSave', { regNo: '101', data }, o.admin);
  assert.equal(plan(s, o.t, { id: v.id }, o.t).plan.chemical[0].options.find(x => x.regNo === '101').uses.length, 0);
  s.ok('admin.labelSave', { regNo: '101', data, approve: true }, o.admin);
  assert.equal(plan(s, o.t, { id: v.id }, o.t).plan.chemical[0].options.find(x => x.regNo === '101').uses[0].mixAmount, 50);
  assert.equal(s.err('visits.save', { visit: v }, o.t).code, 'conflict');
});

test('registry changes: new product, new label holds the dose, removal, audience', () => {
  const s = boot(), o = operator(s), data = { uses: [{ purposes: ['תיקנים'], dose: 'x' }] };
  s.ok('admin.labelSave', { regNo: '101', data, approve: true }, o.admin);
  const next = base().filter(r => r.registered_number !== '120').concat(rec(900, { formulation: "ג'ל" }));
  next[1].label = '<a href="https://documents.sviva.gov.il/PesticideLabel_5000.pdf">';
  next[0].authorized = 'הקהל הרחב';
  assert.equal(s.ok('admin.registryImport', { records: next }, o.admin).changes, 4);
  const v = visit(s, o.t), opts = plan(s, o.t, { id: v.id }, o.t).plan.chemical[0].options;
  assert.deepEqual(opts.map(x => x.regNo), ['900', '101']);
  assert.equal(opts[0].isNew, true); assert.equal(opts[1].uses.length, 0);
  assert.equal(s.err('admin.registryImport', { records: next.slice(0, 10) }, o.admin).code, 'partial');
  const types = s.ok('updates.list', {}, o.t).updates.map(u => u.type).sort();
  assert.deepEqual(types, ['audience', 'label', 'product_new', 'product_removed']);
});

test('a site restriction added by the administrator changes the plan', () => {
  const s = boot(), o = operator(s);
  s.ok('admin.restrictionSave', { restriction: { title: 'לא בדירות', regNo: '100', effect: 'ban', sites: ['apartment'] } }, o.admin);
  assert.deepEqual(plan(s, o.t, { id: visit(s, o.t).id }, o.t).plan.chemical[0].options.map(x => x.regNo), ['101']);
  assert.deepEqual(plan(s, o.t, { id: visit(s, o.t, { property: { siteType: 'house' } }).id }, o.t).plan.chemical[0].options.map(x => x.regNo), ['100', '101']);
});

test('licence rules', () => {
  const { ctx } = boot(), need = j => ctx.licenseFor_({ pests: ['german_cockroach'], ...j });
  assert.equal(need({ siteType: 'apartment' }).required, 'home');
  assert.equal(need({ siteType: 'office', officeSqm: 500 }).required, 'home');
  assert.equal(need({ siteType: 'office', officeSqm: 501 }).required, 'structures_open');
  assert.equal(need({ siteType: 'shared_building', units: 16 }).required, 'home');
  assert.equal(need({ siteType: 'shared_building', units: 17 }).required, 'structures_open');
  assert.equal(need({ siteType: 'food_business' }).required, 'structures_open');
  assert.equal(need({ siteType: 'apartment', pests: ['bed_bug'] }).required, 'structures_open');
  assert.equal(need({ siteType: 'apartment', processedGoods: true }).required, 'structures_open');
  assert.equal(need({ siteType: 'apartment', fumigation: true }).required, 'fumigation');
  assert.equal(need({ siteType: 'military_base' }).required, 'military');
  assert.equal(need({ siteType: 'military_base', pests: ['termites'] }).required, 'structures_open');
  assert.ok(need({ siteType: 'open_area' }).sufficient.includes('structures_insects'));
  assert.ok(!need({ siteType: 'open_area', pests: ['house_mouse'] }).sufficient.includes('structures_insects'));
});

test('execution log: refuses gaps, numbers in order, locks the visit', () => {
  const s = boot(), o = operator(s), png = 'data:image/png;base64,iVBOR' + 'A'.repeat(203);
  const fill = (no) => {
    let v = plan(s, o.t, { id: visit(s, o.t).id }, o.t);
    const e = s.err('logs.issue', { id: v.id, signatures: {} }, o.t);
    assert.equal(e.code, 'incomplete'); assert.ok(e.data.missing.length > 6);
    for (const a of [...v.plan.prevention, ...v.plan.treatment]) v.progress[a.id] = { s: 'done', note: '' };
    v.products = [{ regNo: '100', pestId: 'german_cockroach', reason: 'נגיעות', batch: 'B1', concentration: '0.6%', dose: '<b>2</b> נקודות', amount: '5 גרם', method: 'אקדח', areas: ['a1'] }];
    v.execution = { start: 1000, end: 2000, warnBefore: 'א', warnAfter: 'ב', summary: 'ג', recipientName: 'לקוח' };
    v = s.ok('visits.save', { visit: v }, o.t);
    const r = s.ok('logs.issue', { id: v.id, signatures: { operator: png, recipient: png } }, o.t);
    assert.equal(r.no, no);
    return { v, r };
  };
  fill(1);
  const { v, r } = fill(2);
  const { html } = s.ok('logs.html', { id: r.logId }, o.t);
  for (const x of ['דנה כהן', '1234', 'B1', '0.6%', '04-7771900', 'מטבח', 'data:image/png']) assert.ok(html.includes(x), x);
  assert.ok(!html.includes('<b>2</b>'));
  for (const [a, p] of [['visits.save', { visit: v }], ['visits.plan', { id: v.id }], ['visits.delete', { id: v.id }], ['logs.issue', { id: v.id, signatures: { operator: png, recipient: png } }]]) assert.equal(s.err(a, p, o.t).code, 'closed');
  s.ok('logs.email', { id: r.logId }, o.t);
  assert.equal(s.state.mails.at(-1).to, 'c@example.com');
  assert.ok(s.ok('logs.note', { id: r.logId, text: 'תיקון טעות' }, o.t).html.includes('תיקון טעות'));
});

test('a job outside the licence needs a stated authority', () => {
  const s = boot(), o = operator(s), v = plan(s, o.t, { id: visit(s, o.t, { findings: [finding({ pestId: 'bed_bug' })] }).id }, o.t);
  assert.equal(v.plan.license.covers, false);
  const m = s.err('logs.issue', { id: v.id, signatures: {} }, o.t).data.missing.map(x => x.text[1]).join();
  assert.match(m, /authority/);
});

test('photo identification: request shape, cleaning, failures', () => {
  const s = boot(), o = operator(s), v = visit(s, o.t), ph = s.ok('photos.add', { visitId: v.id, areaId: 'a1', data: '/9j/4AAQ' }, o.t);
  assert.equal(s.err('photos.analyze', { id: ph.id }, o.t).code, 'ai_off');
  s.state.props.ANTHROPIC_API_KEY = 'k';
  assert.equal(s.err('photos.analyze', { id: ph.id }, o.t).code, 'ai_off'); // a key alone turns nothing on
  s.ok('admin.engineSet', { engine: 'photo', on: true }, o.admin);
  let sent, reply, code = 200;
  s.ctx.UrlFetchApp.fetch = (url, opt) => { sent = { url, opt, body: JSON.parse(opt.payload) }; return { getResponseCode: () => code, getContentText: () => JSON.stringify(reply) }; };
  const out = { quality: 'good', qualityNote: '', summary: 's', findings: [{ type: 'droppings', pestId: 'house_mouse', confidence: 'medium', evidence: 'e', alternatives: ['house_mouse', 'brown_rat'], confirmBy: '' }, { type: 'bogus', pestId: 'x' }] };
  reply = { stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: JSON.stringify(out) }] };
  const r = s.ok('photos.analyze', { id: ph.id }, o.t);
  assert.equal(r.ai.findings.length, 1); assert.deepEqual(r.ai.findings[0].alternatives, ['brown_rat']);
  assert.equal(sent.body.model, 'claude-haiku-5-5'); assert.ok(!('fallbacks' in sent.body)); assert.ok(!sent.opt.headers['anthropic-beta']);
  assert.equal(sent.body.messages[0].content[0].source.data, '/9j/4AAQ');
  assert.equal(sent.opt.headers['x-api-key'], 'k');
  s.state.props.CLAUDE_PHOTO_MODEL = 'claude-opus-5-6'; s.ok('photos.analyze', { id: ph.id }, o.t);
  assert.equal(sent.body.model, 'claude-opus-5-6'); assert.equal(sent.body.fallbacks, 'default');
  reply = { stop_reason: 'refusal', content: [] }; assert.equal(s.err('photos.analyze', { id: ph.id }, o.t).code, 'ai_error');
  code = 401; assert.equal(s.err('photos.analyze', { id: ph.id }, o.t).code, 'ai_key');
});

test('paid engines start off, and an engine that is off sends nothing', () => {
  const s = boot(), o = operator(s); s.state.props.ANTHROPIC_API_KEY = 'k';
  const calls = [];
  s.ctx.UrlFetchApp.fetch = (url, opt) => { if (url.includes('anthropic')) calls.push(JSON.parse(opt.payload)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: 'b' + calls.length, processing_status: 'in_progress' }) }; };
  assert.deepEqual({ ...s.ok('admin.status', {}, o.admin).engines }, { photo: false, reading: false, weekly: false });
  s.ctx.weekly(); s.ctx.knowledgeSubmit_();
  assert.equal(s.err('admin.monitorNow', {}, o.admin).code, 'ai_off');
  assert.equal(s.err('admin.labelRead', { regNo: '101' }, o.admin).code, 'ai_off');
  assert.equal(calls.length, 0);
  assert.equal(s.err('admin.engineSet', { engine: 'weekly', on: true }, o.t).code, 'unknown'); // operators cannot switch
  assert.equal(s.err('admin.engineSet', { engine: 'toString', on: true }, o.admin).code, 'bad');
  assert.equal(s.ok('admin.engineSet', { engine: 'weekly', on: true }, o.admin).engines.weekly, true);
  s.ctx.weekly(); assert.equal(calls.length, 1); assert.equal(calls[0].requests[0].custom_id, 'monitor');
  assert.equal(s.err('admin.monitorNow', {}, o.admin).code, 'ai_off'); // each switch stands alone
  s.ok('admin.engineSet', { engine: 'weekly', on: false }, o.admin);
  s.ctx.weekly(); assert.equal(calls.length, 1);
});

test('label reading stays a draft until approved', () => {
  const s = boot(), o = operator(s); s.state.props.ANTHROPIC_API_KEY = 'k'; s.state.props.AI_READING = 'on';
  const label = { readable: true, uses: [{ purposes: ['תיקנים'], pest: '', site: '', method: '', dose: '10 מ"ל לליטר', mixAmount: 10, mixUnit: 'מ"ל', perLiters: 1, m2PerLiter: null, notes: '' }], allowedSites: '', reentry: '', warnings: [], firstAid: '' };
  const R = (t, bytes) => ({ getResponseCode: () => 200, getContentText: () => t, getHeaders: () => ({ ETag: 'e1' }), getBlob: () => ({ getBytes: () => bytes }) });
  s.ctx.UrlFetchApp.fetch = (url) => url.endsWith('.pdf') ? R('', [37, 80, 68, 70, 45]) : url.endsWith('/results') ? R(JSON.stringify({ result: { type: 'succeeded', message: { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(label) }] } } }) + '\n') : R(JSON.stringify({ id: 'b1', processing_status: 'ended' }));
  s.ok('admin.labelRead', { regNo: '101' }, o.admin);
  const l = s.ok('admin.labels', {}, o.admin).find(x => x.regNo === '101');
  assert.equal(l.status, 'review'); assert.equal(l.data.uses[0].mixAmount, 10);
  assert.equal(s.ok('registry.list', {}, o.t).products.find(p => p.regNo === '101').label, null);
  // the file behind an approved label changes
  s.ok('admin.labelSave', { regNo: '101', data: l.data, approve: true }, o.admin);
  s.ctx.UrlFetchApp.fetchAll = a => a.map(() => ({ getResponseCode: () => 206, getHeaders: () => ({ ETag: 'e2' }) }));
  s.ctx.labelsCheck_();
  assert.equal(s.ok('admin.labels', {}, o.admin).find(x => x.regNo === '101').status, 'review');
});

test('knowledge base uses the registry vocabulary and has both languages', () => {
  const { ctx } = boot();
  for (const p of Object.values(ctx.PESTS)) {
    for (const x of p.purposes) assert.ok(ctx.PURPOSES.includes(x), p.id + ' ' + x);
    for (const t of [p.name, ...p.signs.length === 2 ? [p.signs] : [], ...p.prevention, ...p.treat, ...p.chem]) assert.ok(t.length === 2 && t[0] && t[1], p.id);
  }
  const forms = { "ג'ל": 'gel', "פיתיון ג'ל": 'gel', 'פתיון מוכן לשימוש בלוקים': 'bait', 'פיתיון מוכן לשימוש גרגרים': 'bait', 'תרכיז רחיף': 'spray', 'תרכיז מתחלב': 'spray', 'מיקרואמולסיה': 'spray', 'תרכיז נוזלי': 'spray', 'אבקה': 'dust', 'אבקה רטיבה': 'spray', 'תרסיס': 'aerosol', '': 'other' };
  for (const [k, v] of Object.entries(forms)) assert.equal(ctx.formOf_(k).id, v, k);
});

test('little fire ant: baits only, whatever the registry offers', () => {
  const s = boot(), o = operator(s), { ctx } = s, site = { siteType: 'yard' };
  const P = (regNo, formulation) => ctx.parseProduct_({ registered_number: regNo, product: 'x' + regNo, active_ingredients: 'a', formulation, purpose: 'נמלת האש הקטנה', authorized: 'מדבירים', expiration_date: '01/01/2090' });
  const reg = { products: [P('1', 'תרכיז רחיף'), P('2', 'אבקה'), P('3', 'פתיון ג\'ל'), P('4', 'גרגרים')], labels: {}, restrictions: [], knowledge: {} };
  const c = ctx.chemicalFor_('little_fire_ant', site, {}, reg, Date.now(), { required: 'home' });
  assert.deepEqual([...c.options.map(x => x.regNo)].sort(), ['3', '4']);
  assert.equal(c.blocked.restricted, 2);
  assert.equal(ctx.formOf_('תחליב שמן במים').id, 'spray');
});

test('built-in library is valid and reaches the plan and the photo prompt without a folder or key', () => {
  const s = boot(), o = operator(s), { ctx } = s;
  const seen = new Set();
  for (const i of ctx.LIBRARY) {
    assert.ok(ctx.K_KINDS.includes(i.kind) && i.he && i.en && i.src && i.pestIds.length, i.he);
    for (const id of i.pestIds) { assert.ok(ctx.PESTS[id], id); const k = id + i.kind + i.he; assert.ok(!seen.has(k), k); seen.add(k); }
    assert.ok(!/סמ"ק|מ"ל|גרם ל|\bcc\b|\bml\b/.test(i.he + i.en), 'dose: ' + i.he);
  }
  const p = plan(s, o.t, { id: visit(s, o.t).id }, o.t).plan;
  assert.ok(p.chemical[0].notes.some(n => n[0].includes('(סיכום מקוצר - תיקנים)')) || p.treatment.some(a => a.src === 'סיכום מקוצר - תיקנים'));
  assert.ok(ctx.knowledgeForPhotos_().includes('dark smears'));
});

test('knowledge folder: read, review, then used in the plan and the photo prompt', () => {
  const s = boot(), o = operator(s), v = visit(s, o.t), ph = s.ok('photos.add', { visitId: v.id, areaId: 'a1', data: '/9j/4AAQ' }, o.t);
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const blob = b => ({ getBytes: () => b, setContentType() { return this; }, getDataAsString: () => 'x' });
  let modified = 1000;
  const file = (id, name, mime) => ({ getId: () => id, getName: () => name, getMimeType: () => mime, getSize: () => 100, getLastUpdated: () => new Date(modified), getBlob: () => blob([37, 80]), setTrashed() {} });
  let files = [file('A', 'תיקנים.pdf', 'application/pdf'), file('V', 'סרט.mp4', 'video/mp4')];
  const sub = { getName: () => 'שיעור 2', getFiles: () => iter([file('B', 'עכברים.docx', DOCX)]), getFolders: () => iter([]) };
  s.ctx.DriveApp.getFolderById = id => { if (id.startsWith('missing')) throw new Error('none'); return { getName: () => 'קורס', getFiles: () => iter(files), getFolders: () => iter([sub]) }; };
  s.ctx.DriveApp.getFileById = id => file(id, 'n', 'x');
  s.ctx.Utilities.unzip = () => [{ getName: () => 'word/document.xml', getDataAsString: () => '<w:p><w:t>עכבר &amp; חולדה</w:t></w:p>' }];
  assert.equal(s.err('admin.knowledgeFolder', { link: 'https://drive.google.com/drive/folders/missing_1234567890' }, o.admin).code, 'no_folder');
  assert.equal(s.err('admin.knowledge', {}, o.t).code, 'unknown');
  s.ok('admin.knowledgeFolder', { link: 'https://drive.google.com/drive/folders/abcdefghij1234567890?usp=sharing' }, o.admin);

  s.state.props.ANTHROPIC_API_KEY = 'k'; s.state.props.AI_READING = s.state.props.AI_PHOTO = 'on';
  const sent = [], out = { relevant: true, summary: 'סיכום', items: [['identify', 'שני פסים כהים', 'Two dark stripes'], ['prevention', 'לאטום ארונות', 'Seal cabinets'], ['chemical', 'לא ליד חום', 'Not near heat'], ['safety', 'לכסות מזון', 'Cover food'], ['bogus', 'x', 'x']].map(([kind, he, en]) => ({ pestIds: ['german_cockroach', 'nope'], kind, he, en, where: 'עמ\' 3' })) };
  const R = t => ({ getResponseCode: () => 200, getContentText: () => t, getHeaders: () => ({}) });
  s.ctx.UrlFetchApp.fetch = (url, opt) => {
    if (opt.payload) sent.push(JSON.parse(opt.payload));
    if (url.endsWith('/results')) return R(JSON.stringify({ result: { type: 'succeeded', message: { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(out) }] } } }));
    if (url.endsWith('/v1/messages')) return R(JSON.stringify({ stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: JSON.stringify({ quality: 'good', qualityNote: '', summary: '', findings: [] }) }] }));
    return R(JSON.stringify({ id: 'b', processing_status: 'ended' }));
  };
  const st = d => Object.fromEntries(d.files.map(f => [f.fileId, f.status]));
  assert.deepEqual(st(s.ok('admin.knowledgeSync', {}, o.admin)), { A: 'reading', B: 'reading', V: 'unsupported' });
  assert.ok(sent.some(b => b.requests[0].params.messages[0].content[0].source.data?.includes('עכבר & חולדה')));
  assert.deepEqual(st(s.ok('admin.knowledge', {}, o.admin)), { A: 'review', B: 'review', V: 'unsupported' });

  const getPlan = () => plan(s, o.t, { id: v.id }, o.t).plan;
  assert.ok(!JSON.stringify(getPlan()).includes('לאטום ארונות')); // nothing before approval
  const k = s.ok('admin.knowledgeGet', { id: 'k_A' }, o.admin);
  assert.equal(k.items.length, 4);
  s.ok('admin.knowledgeApprove', { id: 'k_A', items: k.items }, o.admin);
  const p = getPlan();
  assert.equal(p.prevention.find(a => a.text[0] === 'לאטום ארונות').src, 'תיקנים.pdf');
  assert.ok(p.chemical[0].notes.some(n => n[0] === 'לא ליד חום (תיקנים.pdf)'));
  assert.ok(p.safety.some(n => n[0].startsWith('לכסות מזון')));
  s.ctx.fileB64_ = () => '/9j/4AAQ';
  s.ok('photos.analyze', { id: ph.id }, o.t);
  assert.ok(sent.at(-1).system[0].text.includes('Two dark stripes'));

  modified = 2000; // a changed file is read again, and the approved text stays meanwhile
  assert.equal(st(s.ok('admin.knowledgeSync', {}, o.admin)).A, 'reading');
  assert.ok(JSON.stringify(getPlan()).includes('לאטום ארונות'));
  files = [];
  s.ok('admin.knowledgeSync', {}, o.admin);
  assert.ok(!JSON.stringify(getPlan()).includes('לאטום ארונות'));
});

test('label pictures: known files only, saved privately, flagged when the registry label changes', () => {
  const s = boot(), o = operator(s), jpg = '/9j/4AAQ';
  const p = s.ok('admin.labelImages', {}, o.admin).find(x => x.regNo === '101');
  assert.equal(p.file.source, 'ministry'); assert.equal(p.image, null);
  let got; s.ctx.UrlFetchApp.fetch = url => { got = url; return { getResponseCode: () => 200, getBlob: () => ({ getBytes: () => [37, 80, 68, 70, 45] }) }; };
  const f = s.ok('admin.labelFile', { regNo: '101' }, o.admin);
  assert.equal(got, p.file.url); assert.equal(f.url, p.file.url);
  assert.equal(s.err('admin.labelFile', { regNo: '101' }, o.t).code, 'unknown');
  assert.equal(s.err('admin.labelFile', { regNo: '99999' }, o.admin).code, 'no_label');
  assert.equal(s.err('admin.labelImageSave', { regNo: '101', url: 'https://evil.example/x.pdf', pages: [jpg], thumb: jpg }, o.admin).code, 'bad');
  assert.equal(s.err('admin.labelImageSave', { regNo: '101', url: f.url, pages: ['<svg>'], thumb: jpg }, o.admin).code, 'bad_photo');
  s.ok('admin.labelImageSave', { regNo: '101', url: f.url, pages: [jpg, jpg], thumb: jpg }, o.admin);
  const i = s.ok('labels.thumbs', {}, o.t).find(x => x.regNo === '101');
  assert.equal(i.pages, 2); assert.equal(i.changed, false); assert.ok(!('fileId' in i));
  assert.equal(s.ok('labels.page', { regNo: '101', page: 1 }, o.t).data, jpg);
  assert.equal(s.err('labels.page', { regNo: '101', page: 2 }, o.t).code, 'not_found');
  s.ctx.withLock_(() => { const x = s.ctx.dbGet('Products', 'p_101'); x.labelUrl = 'https://documents.sviva.gov.il/new.pdf'; s.ctx.dbPut('Products', x); });
  assert.equal(s.ok('labels.thumbs', {}, o.t)[0].changed, true);
  for (const u of Object.values(s.ctx.MAKER_LABELS)) assert.match(u, /^https:\/\/(rpc\.co\.il|tapazol\.co\.il|www\.rimi\.co\.il)\/.+\.pdf$/);
});

test('roles: a surveyor diagnoses only, an administrator sees all, everyone else only their own', () => {
  const s = boot(), o = operator(s), sv = s.login('surveyor@example.com');
  s.ok('profile.save', { profile: { name: 'סוקר', phone: '050-7654321', address: 'רחוב 2', role: 'surveyor' } }, sv.token);
  s.ok('admin.userSet', { id: sv.user.id, status: 'active' }, o.admin);
  const v = visit(s, sv.token), t = sv.token;
  const a = s.ok('visits.analyze', { id: v.id }, t);
  for (const [act, p] of [['visits.approve', { id: v.id, pests: ['german_cockroach'] }], ['visits.plan', { id: v.id }], ['logs.issue', { id: v.id }], ['logs.html', { id: 'x' }], ['billing.list', {}], ['billing.charge', {}]]) assert.equal(s.err(act, p, t).code, 'role', act);
  assert.equal(s.err('admin.users', {}, t).code, 'unknown');
  const saved = s.ok('visits.save', { visit: { ...a, step: 7, products: [{ regNo: '100' }], execution: { summary: 'x' } } }, t);
  assert.equal(saved.step, 5); assert.equal(saved.products.length, 0); assert.ok(!saved.execution.summary);
  assert.equal(s.err('visits.assign', { id: v.id, userId: sv.user.id }, t).code, 'bad');
  s.ok('photos.add', { visitId: v.id, areaId: 'a1', data: '/9j/4AAQ' }, t);
  s.ok('visits.assign', { id: v.id, userId: o.id }, t);
  assert.equal(s.err('visits.get', { id: v.id }, t).code, 'not_found');
  assert.equal(s.ok('home', {}, t).handed.length, 1);
  const got = s.ok('visits.get', { id: v.id }, o.t);
  assert.equal(got.photos.length, 1); assert.equal(got.visit.surveyor, 'סוקר');
  assert.ok(plan(s, o.t, { id: v.id }).plan);
  assert.equal(s.err('visits.assign', { id: v.id, userId: o.id }, o.t).code, 'role');
  const all = s.ok('home', {}, o.admin);
  assert.equal(all.clients.length, 2); // the same client, once per person
  assert.equal(new Set(all.clients.map(c => c.group || c.id)).size, 1);
  assert.equal(all.people[o.id].name, 'דנה כהן');
  s.ok('clients.save', { client: { ...all.clients[0], notes: 'x' } }, o.admin); // editing keeps the owner
  assert.equal(s.ok('home', {}, o.admin).clients.find(c => c.id === all.clients[0].id).owner, all.clients[0].owner);
});

test('the administrator\'s own licence is saved and roles can be changed, except their own', () => {
  const s = boot(), o = operator(s), me = s.ok('me', {}, o.admin);
  s.ok('profile.save', { profile: { ...PROFILE, name: 'מנהל', licenseNo: '5555' } }, o.admin);
  let list = s.ok('admin.users', {}, o.admin);
  assert.equal(list.find(x => x.id === me.id).profile.licenseNo, '5555');
  assert.equal(s.err('admin.userSave', { id: me.id, role: 'operator', profile: PROFILE }, o.admin).code, 'bad');
  s.ok('admin.userSave', { id: o.id, role: 'admin', profile: PROFILE }, o.admin);
  s.ok('admin.users', {}, o.t);
  s.ok('admin.userSave', { id: o.id, role: 'surveyor', profile: PROFILE }, o.admin);
  assert.equal(s.err('billing.list', {}, o.t).code, 'role');
});

test('analysis: needed before the plan, goes stale, limits the plan to approved pests', () => {
  const s = boot(), o = operator(s), two = [finding(), finding({ id: 'x2', pestId: 'house_mouse', type: 'droppings' })];
  let v = visit(s, o.t, { findings: two });
  assert.equal(s.err('visits.plan', { id: v.id }, o.t).code, 'analysis');
  v = s.ok('visits.analyze', { id: v.id }, o.t);
  assert.equal(v.analysis.ai, null); assert.ok(v.analysis.notes.length);
  assert.ok(v.analysis.candidates.filter(c => c.confirmed).length === 2);
  assert.equal(s.err('visits.plan', { id: v.id }, o.t).code, 'analysis');
  assert.equal(s.err('visits.approve', { id: v.id, pests: ['bed_bug'] }, o.t).code, 'no_findings');
  s.ok('visits.approve', { id: v.id, pests: ['house_mouse'] }, o.t);
  v = s.ok('visits.plan', { id: v.id }, o.t);
  assert.deepEqual(v.plan.pests.map(p => p.pestId), ['house_mouse']);
  v.findings[1].note = 'עוד סימן';
  v = s.ok('visits.save', { visit: v }, o.t);
  assert.equal(s.err('visits.plan', { id: v.id }, o.t).code, 'analysis');
});

test('Google AI: request, private details left out, grounded reports, fallback', () => {
  const s = boot(), o = operator(s); s.state.props.GEMINI_API_KEY = 'gk';
  const v = visit(s, o.t, { questionnaire: { complaint: 'לקוח בהרצל 5 ביקש חזרה ל-050-1112222 או c@example.com' }, property: { coords: '32.81234, 34.98765' } });
  s.ok('photos.add', { visitId: v.id, areaId: 'a1', data: '/9j/4AAQ' }, o.t);
  const sent = []; let code = 200;
  const R = b => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(b) });
  s.ctx.UrlFetchApp.fetch = (url, opt) => {
    const body = JSON.parse(opt.payload); sent.push({ url, opt, body });
    if (body.tools) return R({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'x' }] }, groundingMetadata: { searchEntryPoint: { renderedContent: '<b>s</b>' }, groundingChunks: [{ web: { uri: 'https://vertexaisearch.cloud.google.com/a', title: 'gov.il' } }, { web: { uri: 'javascript:1', title: 'evil' } }], groundingSupports: [{ segment: { text: 'דיווח חדש על פשפש המיטה בחיפה' }, groundingChunkIndices: [0] }, { segment: { text: 'טקסט בלי מקור תקין בכלל כאן' }, groundingChunkIndices: [1] }] } }] });
    return R({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ summary: 'סיכום', season: 'עונה', candidates: [{ pestId: 'american_cockroach', likelihood: 'medium', why: 'a', against: '', check: 'c' }, { pestId: 'nope', likelihood: 'high' }] }) }] } }] });
  };
  const a = s.ok('visits.analyze', { id: v.id }, o.t).analysis;
  assert.equal(sent.length, 2);
  assert.ok(sent[0].url.includes('gemini-2.5-flash-lite')); assert.ok(sent[1].url.includes('gemini-3.8-flash'));
  assert.equal(sent[1].opt.headers['x-goog-api-key'], 'gk'); assert.ok(!sent[1].url.includes('gk'));
  const all = JSON.stringify(sent.map(x => x.body));
  for (const secret of ['050-1112222', 'c@example.com', 'הרצל', 'לקוח ', '32.81234', '03-1234567']) assert.ok(!all.includes(secret), secret);
  assert.ok(all.includes('חיפה')); assert.ok(all.includes('32.8')); assert.ok(all.includes('/9j/4AAQ'));
  assert.equal(a.reports.length, 1); assert.equal(a.reports[0].official, true);
  assert.equal(a.candidates[0].pestId, 'german_cockroach'); assert.ok(a.candidates.some(c => c.pestId === 'american_cockroach' && c.ai));
  s.ok('admin.engineSet', { engine: 'analysisPhotos', on: false }, o.admin);
  s.ok('visits.analyze', { id: v.id }, o.t);
  assert.ok(!JSON.stringify(sent.at(-1).body).includes('/9j/')); assert.equal(sent.length, 3); // the search came from the cache
  code = 429;
  const b = s.ok('visits.analyze', { id: v.id }, o.t).analysis;
  assert.equal(b.ai, null); assert.ok(b.candidates.length); assert.match(b.notes[0][1], /quota/);
});

test('plan: size of the infested place, amounts from the label, risk and success', () => {
  const s = boot(), o = operator(s);
  s.ok('admin.labelSave', { regNo: '101', approve: true, data: { uses: [{ purposes: ['תיקנים'], dose: '50 מ"ל ל-5 ליטר', mixAmount: 50, mixUnit: 'מ"ל', perLiters: 5, m2PerLiter: 20, followUpDays: 45 }] } }, o.admin);
  let v = visit(s, o.t); v.areas[0].sqm = 30; v.property.infestedSqm = 55;
  v = s.ok('visits.save', { visit: v }, o.t);
  const p = plan(s, o.t, { id: v.id }).plan, c = p.chemical[0], x = c.options.find(y => y.regNo === '101');
  assert.deepEqual({ ...c.size }, { m2: 30, from: 'areas' });
  assert.deepEqual({ ...x.uses[0].calc }, { m2: 30, litres: 1.5, product: 15, unit: 'מ"ל' });
  assert.equal(x.followUpDays, 45); assert.equal(s.ctx.followUpFor(p, [{ regNo: '101', pestId: 'german_cockroach' }]).days, 45);
  for (const y of c.options) { assert.ok(['low', 'medium', 'high'].includes(y.risk.level) && y.risk.why.length); assert.ok(y.success.level && y.success.why.length); }
  assert.equal(c.options.find(y => y.regNo === '100').uses.length, 0); assert.ok(c.without.success);
  assert.deepEqual({ ...s.ctx.doseCalc_({ amount: 10, amountUnit: 'גרם', amountPerM2: 100 }, 30) }, { m2: 30, product: 3, unit: 'גרם', litres: null });
  assert.equal(s.ctx.doseCalc_({ mixAmount: 1, perLiters: 1 }, 30), null);
});

test('return visit in business days', () => {
  const { ctx } = boot();
  assert.equal(ctx.addBusinessDays('2026-12-31', 1), '2027-01-01'); // Friday counts
  assert.equal(ctx.addBusinessDays('2026-12-31', 2), '2027-01-03'); // Shabbat does not
  assert.equal(ctx.dayOff('2027-04-21')[0], 'ערב פסח'); assert.equal(ctx.dayOff('2027-04-22')[0], 'פסח');
  assert.equal(ctx.addBusinessDays('2027-04-20', 1), '2027-04-23');
});

test('charging and invoices are only simulated', () => {
  const s = boot(), o = operator(s), v = visit(s, o.t), mails = s.state.mails.length;
  let fetched = 0; s.ctx.UrlFetchApp.fetch = () => { fetched++; throw new Error('no'); };
  const m = s.ok('billing.charge', { clientId: v.clientId, visitId: v.id, amount: 100, method: 'card', cardNumber: '4111111111111111' }, o.t);
  assert.equal(m.total, 118); assert.equal(m.simulated, true); assert.ok(!JSON.stringify(s.state.sheets).includes('4111111111111111'));
  assert.ok(s.ok('billing.send', { id: m.id, via: 'whatsapp' }, o.t).sent.whatsapp); s.ok('billing.send', { id: m.id, via: 'email' }, o.t);
  assert.match(s.ok('billing.invoice', { id: m.id }, o.t).html, /לא מסמך מס/);
  assert.equal(fetched, 0); assert.equal(s.state.mails.length, mails);
  const b = operator(s, 'other@example.com', { ...PROFILE, licenseNo: '777' });
  assert.equal(s.err('billing.invoice', { id: m.id }, b.t).code, 'not_found'); assert.equal(s.ok('billing.list', {}, b.t).length, 0);
});

test('demo data loads and clears without touching real records', () => {
  const s = boot(), o = operator(s), v = visit(s, o.t), files = Object.keys(s.state.files).length;
  assert.equal(s.err('admin.demoLoad', {}, o.t).code, 'unknown');
  s.ok('admin.demoLoad', {}, o.admin);
  assert.equal(s.err('admin.demoLoad', {}, o.admin).code, 'bad');
  let h = s.ok('home', {}, o.admin);
  assert.equal(h.clients.length, 6); assert.equal(h.logs.length, 1);
  assert.equal(s.ok('home', {}, o.t).visits.length, 1);
  assert.match(s.ok('logs.html', { id: h.logs[0].id }, o.admin).html, /דוגמה/);
  assert.equal(s.err('logs.email', { id: h.logs[0].id }, o.admin).code, 'demo');
  assert.equal(s.err('clients.assign', { id: v.clientId, userId: 'demo_u1' }, o.admin).code, 'bad');
  s.ok('clients.assign', { id: 'demo_c3', userId: o.id }, o.admin);
  s.ok('visits.new', { clientId: 'demo_c3' }, o.admin);
  s.ok('billing.charge', { clientId: 'demo_c1', amount: 5, method: 'cash' }, o.admin);
  assert.equal(s.ok('admin.status', {}, o.admin).demo, 7);
  s.ok('admin.demoClear', {}, o.admin);
  h = s.ok('home', {}, o.admin);
  assert.deepEqual([h.clients.length, h.visits.length, h.logs.length, s.ok('billing.list', {}, o.admin).length], [1, 1, 0, 0]);
  assert.ok(!s.ok('admin.users', {}, o.admin).some(u => u.id.startsWith('demo_')));
  assert.equal(Object.keys(s.state.files).length, files);
});
